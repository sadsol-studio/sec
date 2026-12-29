import { useEffect, useRef, useState } from "react";
import type { Locale } from "../content/course-schema";
import { saveNotebook } from "../practice/notebook";
import { PythonPlots } from "./python-plots";
import type { PythonResult } from "../practice/sandbox.client";

export function CodeExample({ id, code, locale, runtime="browser" }: { id: string; code: string; locale: Locale; runtime?: "browser"|"local" }) {
  const ru = locale === "ru";
  const [result, setResult] = useState<PythonResult | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [customCode, setCustomCode] = useState(code);
  const [editing, setEditing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const running = useRef<AbortController | null>(null);
  useEffect(() => { setMounted(true); return () => running.current?.abort(); }, []);
  async function run() {
    if (running.current) return;
    const job = new AbortController();
    running.current = job; setBusy(true); setResult(null);
    setMessage(ru ? "Python выполняется…" : "Running Python…");
    try {
      const { runPython } = await import("../practice/sandbox.client");
      const output = await runPython(customCode, [], job.signal);
      if (!job.signal.aborted) {
        setResult(output);
        setMessage(output.error ? (ru ? "Ошибка примера" : "Example error") : (ru ? "Выполнено" : "Run complete"));
      }
    } catch {
      setMessage(job.signal.aborted ? (ru ? "Выполнение остановлено" : "Execution stopped") : (ru ? "Не удалось выполнить пример. Возможно, нужны локальные пакеты." : "Could not run the example. Local Python packages may be required."));
    } finally { running.current = null; setBusy(false); }
  }
  return <div id={id} className="lesson-code-example">{editing ? <textarea className="example-editor" aria-label={ru?"Код примера":"Example code"} value={customCode} maxLength={16000} spellCheck={false} autoCapitalize="off" onChange={event=>setCustomCode(event.target.value)} disabled={busy} rows={Math.min(14,Math.max(4,customCode.split("\n").length+1))}/> : <pre><code>{customCode}</code></pre>}<div className="data-actions">
    {runtime==="browser"?<button type="button" className="button secondary" disabled={!mounted || busy} onClick={() => void run()}>{ru ? "Запустить пример" : "Run example"}</button>:<p>{ru?"Для локального Python или Colab":"For local Python or Colab"}</p>}
    {runtime==="browser" && <button type="button" className="text-button" disabled={!mounted||busy} onClick={()=>setEditing(v=>!v)}>{editing?(ru?"Свернуть редактор":"Close editor"):(ru?"Изменить пример":"Edit example")}</button>}
    {runtime==="browser" && customCode!==code && <button type="button" className="text-button" disabled={busy} onClick={()=>{setCustomCode(code);setResult(null);setMessage("");}}>{ru?"Вернуть исходный пример":"Reset example"}</button>}
    <button type="button" className="text-button" onClick={()=>saveNotebook(`sadsol-${id}.ipynb`,ru?"Учебный пример":"Learning example",runtime==="local"?(ru?"Проверьте зависимости перед запуском в локальном Python или Colab.":"Check the dependencies before running locally or in Colab.") :"",customCode)}>{ru?"Скачать блокнот":"Download notebook"}</button>
    {busy && <button type="button" className="text-button" onClick={() => running.current?.abort()}>{ru ? "Остановить пример" : "Stop example"}</button>}
  </div><p role="status">{message}</p>{result && <pre data-testid="example-output" className="python-output">{[result.output, result.error].filter(Boolean).join("\n") || (ru ? "Нет текстового вывода" : "No text output")}</pre>}{result && <PythonPlots charts={result.charts} locale={locale}/>}</div>;
}
