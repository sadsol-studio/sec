import { useEffect, useRef, useState } from "react";
import "./local-ai-lab.css";

type Lang = "ru" | "en";
type Task = "asr" | "en-ru" | "ru-en" | "mentor" | "tts";
type Device = "wasm" | "webgpu";
type Status = "idle" | "loading" | "ready" | "running" | "error";
type WorkerReply =
  | { kind: "progress"; progress: number }
  | { kind: "ready" }
  | { kind: "result"; text: string }
  | { kind: "error"; stage: "load" | "run"; detail: string };

const MAX_TEXT = 800;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_TIME = 30;
const LOAD_TIMEOUT = 300_000;
const INFER_TIMEOUT = 60_000;
const MODEL_INFO: Record<Exclude<Task, "tts">, { name: string; size: string }> = {
  asr: { name: "onnx-community/whisper-tiny", size: "~40–60 MB" },
  "en-ru": { name: "Xenova/opus-mt-en-ru", size: "~100–250 MB" },
  "ru-en": { name: "Xenova/opus-mt-ru-en", size: "~100–250 MB" },
  mentor: { name: "onnx-community/Qwen2.5-0.5B-Instruct", size: "~500–550 MB" },
};

async function decodeMono(file: File): Promise<Float32Array> {
  if (!file.size || file.size > MAX_AUDIO_BYTES) throw new Error("size");
  // Never pass a URL, a remote media stream or a Blob to inference.
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await file.arrayBuffer());
    if (decoded.duration > MAX_AUDIO_TIME || decoded.duration <= 0) {
      throw new Error("duration");
    }
    const samples = Math.max(1, Math.floor(decoded.duration * 16000));
    const offline = new OfflineAudioContext(1, samples, 16000);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const resampled = await offline.startRendering();
    return new Float32Array(resampled.getChannelData(0));
  } finally {
    await context.close().catch(() => undefined);
  }
}

export function LocalAILab({ lang }: { lang: Lang }) {
  const tr = (ru: string, en: string) => lang === "ru" ? ru : en;
  const [mounted,setMounted]=useState(false);
  const [task, setTask] = useState<Task>("asr");
  const [device, setDevice] = useState<Device>("wasm");
  const [gpu, setGpu] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const worker = useRef<Worker | null>(null);
  const epoch = useRef(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearDeadline() {
    if (timeout.current !== null) { clearTimeout(timeout.current); timeout.current = null; }
  }

  useEffect(() => {
    setMounted(true);
    setGpu("gpu" in navigator);
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const collect = () => setVoices(synth.getVoices().filter(voice => voice.localService === true));
    collect();
    synth.addEventListener("voiceschanged", collect);
    return () => synth.removeEventListener("voiceschanged", collect);
  }, []);

  useEffect(() => () => {
    epoch.current++;
    clearDeadline();
    worker.current?.terminate();
    worker.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  function reset() {
    epoch.current++;
    clearDeadline();
    worker.current?.terminate();
    worker.current = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setStatus("idle");
    setProgress(null);
    setError("");
    setResult("");
  }

  function onTimeout(w: Worker, stage: "load" | "run") {
    if (worker.current !== w) return;
    clearDeadline();
    epoch.current++;
    w.terminate();
    worker.current = null;
    setStatus("error");
    setError(stage === "load"
      ? tr("Загрузка прервана: превышено 300 секунд. Попробуйте снова; часть весов могла остаться в кэше.", "Loading cancelled after 300 seconds. Retry; some model weights may remain cached.")
      : tr("Вычисление прервано: превышено 60 секунд. Попробуйте короткий ввод.", "Inference cancelled after 60 seconds. Try a shorter input."));
    if (device === "webgpu") setDevice("wasm");
  }

  function load() {
    if (task === "tts" || status === "loading" || status === "running") return;
    reset();
    setStatus("loading");
    try {
      const w = new Worker(new URL("../practice/local-ai.worker.ts", import.meta.url), { type: "module" });
      worker.current = w;
      timeout.current = setTimeout(() => onTimeout(w, "load"), LOAD_TIMEOUT);
      w.onmessage = (event: MessageEvent<WorkerReply>) => {
        if (worker.current !== w) return;
        const data = event.data;
        if (data.kind === "progress") setProgress(data.progress);
        else if (data.kind === "ready") {
          clearDeadline();
          setProgress(100); setStatus("ready");
        } else if (data.kind === "result") {
          clearDeadline();
          setResult(data.text); setStatus("ready");
        } else {
          clearDeadline();
          w.terminate(); worker.current = null;
          if (device === "webgpu") setDevice("wasm");
          setStatus("error");
          setError(data.stage === "load"
            ? tr("Модель не загрузилась. Проверьте доступ к файлам модели, память и поддержку выбранного устройства; можно попробовать WASM.", "Model loading failed. Check model-file connectivity, available memory and device support; try WASM.")
            : tr("Локальное вычисление завершилось ошибкой. Загрузите модель снова и попробуйте более короткий ввод.", "Local inference failed. Reload the model and try a shorter input."));
        }
      };
      w.onerror = () => {
        if (worker.current !== w) return;
        clearDeadline();
        if (device === "webgpu") setDevice("wasm");
        w.terminate(); worker.current = null; setStatus("error");
        setError(tr("Не удалось запустить локальный Worker. Проверьте поддержку браузера.", "Unable to start the local worker. Check browser support."));
      };
      // No user text or file is sent during model loading.
      w.postMessage({ kind: "load", task, device });
    } catch {
      setStatus("error");
      setError(tr("Web Worker недоступен.", "Web Worker is unavailable."));
    }
  }

  async function run() {
    const w = worker.current;
    if (!w || status !== "ready") return;
    const ticket = epoch.current;
    setStatus("running"); setResult(""); setError("");
    timeout.current = setTimeout(() => onTimeout(w, "run"), INFER_TIMEOUT);
    try {
      if (task === "asr") {
        if (!file) throw new Error("file");
        const pcm = await decodeMono(file);
        if (epoch.current !== ticket || worker.current !== w) return;
        w.postMessage({ kind: "run", lang, audio: pcm }, [pcm.buffer]);
      } else {
        if (!text.trim() || text.length > MAX_TEXT) throw new Error("text");
        w.postMessage({ kind: "run", lang, text: text.trim() });
      }
    } catch {
      if (epoch.current !== ticket || worker.current !== w) return;
      clearDeadline();
      setStatus("ready");
      setError(tr("Не удалось обработать ввод. Для аудио требуется поддерживаемый файл до 10 МБ и 30 секунд.", "Invalid input. Audio must be a supported file up to 10 MB and 30 seconds."));
    }
  }

  function speak() {
    if (!("speechSynthesis" in window) || !text.trim()) return;
    // Never choose a cloud voice or rely on the browser's default voice.
    const voice = voices.find(v => v.lang.toLowerCase().startsWith(lang));
    if (!voice || voice.localService !== true) {
      setError(tr("Локальный голос для этого языка не установлен. Облачный голос использоваться не будет.", "No local voice for this language. A cloud voice will not be used."));
      return;
    }
    const synth = window.speechSynthesis;
    const ticket = ++epoch.current;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.trim().slice(0, MAX_TEXT));
    u.voice = voice; u.lang = voice.lang;
    u.onend = () => { if (ticket === epoch.current) setStatus("idle"); };
    u.onerror = () => {
      if (ticket !== epoch.current) return;
      setStatus("error"); setError(tr("Не удалось воспроизвести локальным голосом.", "Local voice playback failed."));
    };
    setError(""); setStatus("running"); synth.speak(u);
  }

  return (
    <section aria-labelledby="local-ai-heading" className="local-ai-lab">
      <h2 id="local-ai-heading">{tr("Локальная AI-лаборатория", "Local AI laboratory")}</h2>
      <p>{tr(
        "Экспериментальные инструменты. Модели выполняются на вашем устройстве, без обращения к API генерации. При согласии браузер загрузит публичные веса с Hugging Face; текст и аудио не передаются туда. Веса могут сохраняться в кэше браузера.",
        "Experimental tools. Models run on your device, without a hosted inference API. With your consent, the browser downloads public weights from Hugging Face; text and audio are not sent there. Weights may be stored in the browser cache."
      )}</p>
      <label>
        {tr("Инструмент", "Tool")}
        <select disabled={!mounted} value={task} onChange={e => { reset(); setTask(e.target.value as Task); setFile(null); setText(""); }}>
          <option value="asr">{tr("Распознавание речи — Whisper Tiny", "Speech recognition — Whisper Tiny")}</option>
          <option value="en-ru">{tr("Перевод EN → RU", "Translation EN → RU")}</option>
          <option value="ru-en">{tr("Перевод RU → EN", "Translation RU → EN")}</option>
          <option value="mentor">{tr("AI-наставник — Qwen 0.5B", "AI study helper — Qwen 0.5B")}</option>
          <option value="tts">{tr("Озвучивание (установленный локальный голос)", "Speech synthesis (installed local voice)")}</option>
        </select>
      </label>
      {task !== "tts" && <>
        <label>
          {tr("Устройство вычисления", "Compute device")}
          <select disabled={!mounted} value={device} onChange={e => { reset(); setDevice(e.target.value as Device); }}>
            <option value="wasm">CPU / WASM</option>
            <option value="webgpu" disabled={!gpu}>WebGPU {tr("(экспериментально)", "(experimental)")}</option>
          </select>
        </label>
        <p>{tr("При ошибке WebGPU интерфейс предложит WASM; повторная загрузка требует вашего нажатия.", "If WebGPU fails, the selection returns to WASM; loading again requires your click.")}</p>
        <p>
          <a href={"https://huggingface.co/" + MODEL_INFO[task].name} target="_blank" rel="noreferrer">{MODEL_INFO[task].name}</a>
          {" · "}{MODEL_INFO[task].size} {tr("(оценка, дополнительно нужны файлы токенизатора и runtime; расход памяти выше)", "(estimate, tokenizer and runtime files are additional; RAM usage is higher)")}
        </p>
        {(status === "idle" || status === "error") && <button className="button primary" type="button" disabled={!mounted} onClick={load}>{tr("Разрешить загрузку весов и загрузить модель", "Consent to weight download and load model")}</button>}
        {status === "loading" && <div role="status">
          {tr("Загрузка модели", "Loading model")}{progress != null && ` ${Math.floor(progress)}%`}
          <progress max={100} value={progress ?? undefined} />
        </div>}
      </>}
      {task === "asr" ? <label>
        {tr("Локальный аудиофайл, до 30 с / 10 МБ", "Local audio file, up to 30 s / 10 MB")}
        <input type="file" accept="audio/*" disabled={!mounted || status === "running"} onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </label> : <label>
        {task === "mentor" ? tr("Вопрос по ML", "ML question") : tr("Текст", "Text")} ({text.length}/{MAX_TEXT})
        <textarea rows={4} value={text} maxLength={MAX_TEXT} disabled={!mounted || status === "running"} onChange={e => setText(e.target.value)} />
      </label>}
      {task === "mentor" && <p>{tr("Модель мала и может ошибаться. Проверяйте выводы по материалам курса; наставник не получает историю обучения автоматически.", "This small model can be wrong. Verify output against course material. The helper does not receive learning history automatically.")}</p>}
      {task === "tts" ? <>
        <p>{tr("Используются только голоса с localService=true, установленные на устройстве. При отсутствии локального голоса синтез недоступен.", "Only installed voices with localService=true are used. If a local voice is missing, synthesis is unavailable.")}</p>
        <button className="button primary" type="button" disabled={!text.trim() || status === "running" || !voices.some(v => v.lang.toLowerCase().startsWith(lang))} onClick={speak}>
          {tr("Озвучить локально", "Speak locally")}
        </button>
        {!voices.some(v => v.lang.toLowerCase().startsWith(lang)) && <p role="status">{tr("Локальный голос не найден.", "No local voice found.")}</p>}
      </> : <>
        <button className="button primary" type="button" disabled={status !== "ready" || (task === "asr" ? !file : !text.trim())} onClick={() => void run()}>
          {tr("Выполнить локально", "Run locally")}
        </button>
        {status === "ready" && <p role="status">{tr("Модель готова.", "Model ready.")}</p>}
      </>}
      {(status === "loading" || status === "running" || status === "ready") && <button className="button secondary" type="button" onClick={reset}>
        {status === "ready" ? tr("Выгрузить модель из памяти", "Unload model from memory") : tr("Отменить", "Cancel")}
      </button>}
      {status === "running" && <p role="status">{tr("Локальное вычисление…", "Local processing…")}</p>}
      {error && <p role="alert">{error}</p>}
      {result && <div aria-live="polite"><h3>{tr("Результат", "Result")}</h3><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{result}</pre></div>}
    </section>
  );
}
