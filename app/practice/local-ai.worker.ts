// This worker has no remote inference client. It downloads only public model
// files after an explicit load message, then permits only local inference.
import type {
  AutomaticSpeechRecognitionPipeline, TextGenerationPipeline, TranslationPipeline,
} from "@huggingface/transformers";
import asyncWasmURL from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url";
import asyncMjsURL from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url";
import syncWasmURL from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import syncMjsURL from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";

type Task = "asr" | "en-ru" | "ru-en" | "mentor";
type Device = "wasm" | "webgpu";
type Lang = "ru" | "en";

type Load = { kind: "load"; task: Task; device: Device };
type Run = { kind: "run"; text?: string; audio?: Float32Array; lang: Lang };
type Message = Load | Run;

type Model =
  | { task: "asr"; pipe: AutomaticSpeechRecognitionPipeline }
  | { task: "mentor"; pipe: TextGenerationPipeline }
  | { task: "en-ru" | "ru-en"; pipe: TranslationPipeline };

const MODELS = {
  asr: "onnx-community/whisper-tiny",
  "en-ru": "Xenova/opus-mt-en-ru",
  "ru-en": "Xenova/opus-mt-ru-en",
  mentor: "onnx-community/Qwen2.5-0.5B-Instruct",
} as const;

const MAX_AUDIO_SAMPLES = 30 * 16000;
const MAX_TEXT = 800;
let model: Model | undefined;
let busy = false;
let canFetchWeights = false;
let loadStarted = false;

// The application creates a new worker for each model/device selection.
// Prevent changes or downloads after a model has been loaded.
self.onmessage = async (event: MessageEvent<Message>) => {
  const data = event.data;
  if (busy) return;
  busy = true;
  try {
    if (data.kind === "load") {
      if (loadStarted || !Object.hasOwn(MODELS, data.task) || !["wasm", "webgpu"].includes(data.device)) {
        throw new Error("Invalid model request");
      }
      loadStarted = true;
      canFetchWeights = true;
      // Dynamic import is intentionally delayed until consent.
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      env.allowRemoteModels = true;
      env.useBrowserCache = true;
      // Transformers.js 4.4.0 defaults to jsDelivr for ORT 1.31.1.
      // Use Vite-emitted, same-origin assets instead (no additional CDN).
      const wasm = env.backends.onnx.wasm;
      if (wasm) {
        const current = wasm.wasmPaths;
        const hasAsyncify = typeof current === "object" &&
          typeof current.mjs === "string" && current.mjs.includes(".asyncify.");
        wasm.wasmPaths = {
          mjs: new URL(hasAsyncify ? asyncMjsURL : syncMjsURL, self.location.href).href,
          wasm: new URL(hasAsyncify ? asyncWasmURL : syncWasmURL, self.location.href).href,
        };
        wasm.numThreads = 1;
        wasm.proxy = false;
      }
      // The worker never passes user audio or text to env.fetch.
      // Model loaders may only request static public resource files during load.
      env.fetch = (input: string | URL, init?: RequestInit) => {
        const url = new URL(input, self.location.href);
        const method = (init?.method ?? "GET").toUpperCase();
        const modelPath = "/" + MODELS[data.task] + "/resolve/";
        if (!canFetchWeights || !["GET", "HEAD"].includes(method) ||
            init?.body != null || url.origin !== "https://huggingface.co" ||
            !url.pathname.startsWith(modelPath)) {
          throw new Error("Network access is restricted to public model weights during loading");
        }
        return fetch(url, { ...init, credentials: "omit", referrerPolicy: "no-referrer" });
      };
      const options = {
        device: data.device,
        dtype: "q8" as const,
        progress_callback: (progress: { status: string; progress?: number }) => {
          if (progress.status === "progress_total" && Number.isFinite(progress.progress)) {
            self.postMessage({ kind: "progress", progress: Math.max(0, Math.min(100, progress.progress!)) });
          }
        },
      };
      if (data.task === "asr") {
        model = { task: "asr", pipe: await pipeline("automatic-speech-recognition", MODELS.asr, options) };
      } else if (data.task === "mentor") {
        model = { task: "mentor", pipe: await pipeline("text-generation", MODELS.mentor, options) };
      } else {
        model = { task: data.task, pipe: await pipeline("translation", MODELS[data.task], options) };
      }
      canFetchWeights = false;
      env.allowRemoteModels = false;
      self.postMessage({ kind: "ready" });
    } else if (data.kind === "run") {
      if (!model) throw new Error("Model has not been loaded");
      let result: string;
      if (model.task === "asr") {
        if (!(data.audio instanceof Float32Array) || data.audio.length === 0 ||
            data.audio.length > MAX_AUDIO_SAMPLES) {
          throw new Error("Invalid audio: expected mono 16 kHz, at most 30 seconds");
        }
        const output = await model.pipe(data.audio, { task: "transcribe", max_new_tokens: 256 });
        result = output.text;
      } else {
        const text = data.text?.trim();
        if (!text || text.length > MAX_TEXT) throw new Error("Invalid text length");
        if (model.task === "mentor") {
          const system = data.lang === "ru"
            ? "Ты учебный помощник по машинному обучению. Дай краткое, проверяемое объяснение на русском языке, укажи неуверенность. Не выдумывай источники."
            : "You are a machine learning study helper. Give a concise, verifiable explanation in English; acknowledge uncertainty. Do not invent sources.";
          const output = await model.pipe([
            { role: "system", content: system },
            { role: "user", content: text },
          ], { max_new_tokens: 160, do_sample: false });
          const generated = output[0]?.generated_text?.at(-1)?.content;
          result = typeof generated === "string" ? generated : "";
        } else {
          const output = await model.pipe(text, { max_new_tokens: 256 });
          result = output[0]?.translation_text ?? "";
        }
      }
      self.postMessage({ kind: "result", text: result });
    }
  } catch (error: unknown) {
    canFetchWeights = false;
    // Never echo user input or network response payloads in error output.
    const detail = error instanceof Error ? error.name : "Error";
    self.postMessage({ kind: "error", stage: data.kind, detail });
  } finally {
    busy = false;
  }
};
