import { useEffect, useRef, useState } from "react";
import type { LearningState } from "../learning-state";
import type { Exercise, Locale } from "../content/course-schema";
import { exerciseProgress } from "../progress/data";
import { PythonEditor } from "./editor";
import { NotebookImport } from "./notebook-import";
import { saveNotebook } from "./notebook";
import { runPython, type PythonResult } from "./sandbox.client";

import { PythonPlots } from "../components/python-plots";

export function PythonExercise({ exercise, locale, state, alternate=false, onOutcome }: { exercise: Exercise; locale: Locale; state: LearningState; alternate?:boolean; onOutcome?: (correct:boolean)=>void }) {
  const ru = locale === "ru";
  const { starter, solution, checks } = exercise;
  const title = exercise.title[locale];
  const description = exercise.description[locale];
  const saved = exerciseProgress(state.progress, exercise.id);
  const [draft, setDraft] = useState<string | null>(null);
  const [result, setResult] = useState<PythonResult | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [shownSolution, setShownSolution] = useState(false);
  const running = useRef<AbortController | null>(null);
  useEffect(() => { setDraft(null); setShownSolution(false); }, [state.accountId]);
  const source = draft ?? saved.draft ?? starter;
  useEffect(() => () => {
    running.current?.abort();
  }, []);

  function change(code: string) {
    setDraft(code);
    void state.updateExercise(exercise.id, { draft: code }).catch(() => setMessage(ru ? "Код не сохранён." : "Could not save code."));
  }

  function reveal() {
    setShownSolution(true);
    void state.updateExercise(exercise.id, { revealed: true }).catch(() => setMessage(ru ? "Действие не сохранено." : "Could not record this action."));
  }

  async function execute(check: boolean) {
    if (running.current) return;
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    setResult(null);
    setMessage(ru ? "Python выполняется…" : "Running Python…");
    try {
      const outcome = await runPython(source, check ? checks.map(({ expression }) => expression) : [], controller.signal);
      setResult(outcome);
      const passed = outcome.checks.filter(Boolean).length;
      if (check && !outcome.error && outcome.checks.length === checks.length) {
        if (!controller.signal.aborted) onOutcome?.(passed===checks.length);
        if (passed === checks.length) {
          await state.updateExercise(exercise.id, shownSolution || saved.revealed ? { assisted: true } : { independent: true });
        }
        setMessage(ru ? `Пройдено ${passed} из ${checks.length} проверок.` : `${passed} of ${checks.length} checks passed.`);
      } else {
        setMessage(outcome.error ? (ru ? "Ошибка Python." : "Python reported an error.") : (ru ? "Выполнение завершено." : "Run complete."));
      }
    } catch (error) {
      if (controller.signal.aborted) setMessage(ru ? "Выполнение остановлено." : "Execution stopped.");
      else if (error instanceof Error && error.message === "limit") setMessage(ru ? "Превышен лимит времени." : "Time limit exceeded.");
      else setMessage(ru ? "Не удалось выполнить или сохранить результат." : "Could not run Python or save the result.");
    } finally {
      running.current = null;
      setBusy(false);
    }
  }

  const headingId = alternate ? "python-transfer-heading" : "python-exercise-heading";
  return <section className="reader-section python-exercise" aria-labelledby={headingId}>
    <h2 id={headingId}>{title}</h2>
    <p>{description}</p>
    {state.ready && <PythonEditor value={source} label={alternate ? (ru?"Редактор новой задачи":"Alternate Python editor") : (ru ? "Редактор Python" : "Python editor")} onChange={change} editable={!busy} />}
    <div className="data-actions">
      <button className="button primary" type="button" disabled={!state.ready || busy} onClick={() => void execute(true)}>{ru ? "Запустить проверку" : "Run checks"}</button>
      <button className="button secondary" type="button" disabled={!state.ready || busy} onClick={() => void execute(false)}>{ru ? "Запустить код" : "Run code"}</button>
      {busy && <button className="button secondary" type="button" onClick={() => running.current?.abort()}>{ru ? "Остановить" : "Stop"}</button>}
      <button className="text-button" type="button" disabled={!state.ready || busy} onClick={() => change(starter)}>{ru ? "Сбросить код" : "Reset code"}</button>
    </div>
    <p className="feedback" role="status">{message}</p>
    {result?.checks.length ? <ul className="python-checks">{result.checks.map((passed, index) => <li key={index} data-outcome={passed?"pass":"fail"} style={{"--check-index":index} as React.CSSProperties}>{passed ? (ru ? "Пройдено" : "Pass") : (ru ? "Ошибка" : "Fail")} · {checks[index].label[locale]}</li>)}</ul> : null}
    {(result?.output || result?.error) && <pre className="python-output">{[result.output, result.error].filter(Boolean).join("\n")}</pre>}
    {result && <PythonPlots charts={result.charts} locale={locale}/>}
    <div className="python-resources">
      {state.ready && <NotebookImport locale={locale} onImport={change} disabled={busy}/>}
      <details><summary>{ru ? "Подсказка" : "Hint"}</summary><p>{exercise.hint[locale]}</p></details>
      {state.ready && <details onToggle={(event) => { if (event.currentTarget.open && !shownSolution) reveal(); }}><summary>{ru ? "Полное решение" : "Full solution"}</summary>
        <p>{exercise.explanation[locale]}</p><pre>{solution}</pre>
      </details>}
      <div className="data-actions">
        <button className="text-button" type="button" onClick={() => saveNotebook(`sadsol-${exercise.id}.ipynb`,title,description,source,exercise.checks.map(({expression})=>expression))}>{ru ? "Скачать Jupyter Notebook" : "Download Jupyter Notebook"}</button>
        <a className="text-button guest-link" href="https://colab.research.google.com/" target="_blank" rel="noreferrer">{ru ? "Открыть Colab для импорта" : "Open Colab to import"}</a>
      </div>
    </div>
  </section>;
}
