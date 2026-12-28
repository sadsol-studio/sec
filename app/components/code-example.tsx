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
      const output = await runPython(code, [], job.signal);
      if (!job.signal.aborted) {
        setResult(output);
        setMessage(output.error ? (ru ? "Ошибка примера" : "Example error") : (ru ? "Выполнено" : "Run complete"));
      }
    } catch {
      setMessage(job.signal.aborted ? (ru ? "Выполнение остановлено" : "Execution stopped") : (ru ? "Не удалось выполнить пример. Возможно, нужны локальные пакеты." : "Could not run the example. Local Python packages may be required."));
    } finally { running.current = null; setBusy(false); }
  }
  return <div id={id} className="lesson-code-example"><pre><code>{code}</code></pre><div className="data-actions">
    {runtime==="browser"?<button type="button" className="button secondary" disabled={!mounted || busy} onClick={() => void run()}>{ru ? "Запустить пример" : "Run example"}</button>:<p>{ru?"Для локального Python или Colab":"For local Python or Colab"}</p>}
    <button type="button" className="text-button" onClick={()=>saveNotebook(`sadsol-${id}.ipynb`,ru?"Учебный пример":"Learning example",runtime==="local"?(ru?"Проверьте зависимости перед запуском в локальном Python или Colab.":"Check the dependencies before running locally or in Colab."):"",code)}>{ru?"Скачать блокнот":"Download notebook"}</button>
    {busy && <button type="button" className="text-button" onClick={() => running.current?.abort()}>{ru ? "Остановить пример" : "Stop example"}</button>}
  </div><p role="status">{message}</p>{result && <pre data-testid="example-output" className="python-output">{[result.output, result.error].filter(Boolean).join("\n") || (ru ? "Нет текстового вывода" : "No text output")}</pre>}{result && <PythonPlots charts={result.charts} locale={locale}/>}</div>;
}
