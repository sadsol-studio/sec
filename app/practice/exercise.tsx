import { useEffect, useRef, useState } from "react";
import type { LearningState } from "../learning-state";
import type { Locale } from "../content/regression";
import { PythonEditor } from "./editor";
import { runPython, type PythonResult } from "./sandbox.client";

const starter = "def mean_squared_error(actual, predicted):\n    # Replace this line with your implementation.\n    return 0\n";
const solution = "def mean_squared_error(actual, predicted):\n    errors = [(a - b) ** 2 for a, b in zip(actual, predicted)]\n    return sum(errors) / len(errors)\n";
const checks = [
  { en: "Exact predictions have zero error.", ru: "У точных предсказаний ошибка равна нулю." },
  { en: "Residuals with opposite signs both count.", ru: "Остатки разных знаков учитываются одинаково." },
  { en: "The mean can be fractional.", ru: "Среднее может быть дробным." },
];

function downloadNotebook(source: string, title: string, description: string) {
  const notebook = { nbformat: 4, nbformat_minor: 5, metadata: { kernelspec: { display_name: "Python 3", language: "python", name: "python3" } }, cells: [
    { cell_type: "markdown", id: "exercise", metadata: {}, source: `# ${title}\n\n${description}` },
    { cell_type: "code", id: "solution", metadata: {}, source, execution_count: null, outputs: [] },
    { cell_type: "code", id: "checks", metadata: {}, source: "assert mean_squared_error([1, 2], [1, 2]) == 0\nassert mean_squared_error([1, 3], [2, 0]) == 5\nassert mean_squared_error([0, 0, 0, 0], [1, 1, 1, 0]) == 0.75", execution_count: null, outputs: [] },
  ] };
  const url = URL.createObjectURL(new Blob([JSON.stringify(notebook, null, 2)], { type: "application/x-ipynb+json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "sadsol-linear-regression.ipynb";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ResultPlot({ points, locale }: { points: PythonResult["points"]; locale: Locale }) {
  const x = points.map(([value]) => value);
  const y = points.map(([, value]) => value);
  const left = Math.min(...x);
  const bottom = Math.min(...y);
  const width = Math.max(...x) - left || 1;
  const height = Math.max(...y) - bottom || 1;
  return <figure className="python-plot">
    <figcaption>{locale === "ru" ? "График результата" : "Result plot"}</figcaption>
    <div className="python-plot-area" aria-hidden="true">{points.map(([a, b], index) =>
      <i key={index} style={{ left: `${5 + ((a - left) / width) * 90}%`, bottom: `${5 + ((b - bottom) / height) * 90}%` }} />
    )}</div>
    <details><summary>{locale === "ru" ? "Таблица точек" : "Data points"}</summary>
      <table><thead><tr><th scope="col">x</th><th scope="col">y</th></tr></thead>
        <tbody>{points.map(([a, b], index) => <tr key={index}><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table>
    </details>
  </figure>;
}

export function PythonExercise({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const title = ru ? "Напишите функцию MSE" : "Implement mean squared error";
  const description = ru
    ? "Функция принимает два непустых списка одинаковой длины. Верните среднее квадратов разностей между значениями и предсказаниями."
    : "Your function takes two nonempty lists of equal length. Return the mean of the squared differences between actual values and predictions.";
  const [draft, setDraft] = useState<string | null>(null);
  const [result, setResult] = useState<PythonResult | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [shownSolution, setShownSolution] = useState(false);
  const running = useRef<AbortController | null>(null);
  useEffect(() => { setDraft(null); setShownSolution(false); }, [state.accountId]);
  const source = draft ?? state.progress.python.draft ?? starter;
  useEffect(() => () => {
    running.current?.abort();
  }, []);

  function change(code: string) {
    setDraft(code);
    void state.updatePython({ draft: code }).catch(() => setMessage(ru ? "Код не сохранён." : "Could not save code."));
  }

  function reveal() {
    setShownSolution(true);
    void state.updatePython({ revealed: true }).catch(() => setMessage(ru ? "Действие не сохранено." : "Could not record this action."));
  }

  async function execute(check: boolean) {
    if (running.current) return;
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    setResult(null);
    setMessage(ru ? "Python выполняется…" : "Running Python…");
    try {
      const outcome = await runPython(source, check, controller.signal);
      setResult(outcome);
      const passed = outcome.checks.filter(Boolean).length;
      if (check && !outcome.error && outcome.checks.length === 3) {
        if (passed === 3) {
          await state.updatePython(shownSolution || state.progress.python.revealed ? { assisted: true } : { independent: true });
        }
        setMessage(ru ? `Пройдено ${passed} из 3 проверок.` : `${passed} of 3 checks passed.`);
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

  return <section className="reader-section python-exercise" aria-labelledby="python-exercise-heading">
    <h2 id="python-exercise-heading">{title}</h2>
    <p>{description}</p>
    {state.ready && <PythonEditor value={source} label={ru ? "Редактор Python" : "Python editor"} onChange={change} editable={!busy} />}
    <div className="data-actions">
      <button className="button primary" type="button" disabled={!state.ready || busy} onClick={() => void execute(true)}>{ru ? "Запустить проверку" : "Run checks"}</button>
      <button className="button secondary" type="button" disabled={!state.ready || busy} onClick={() => void execute(false)}>{ru ? "Запустить код" : "Run code"}</button>
      {busy && <button className="button secondary" type="button" onClick={() => running.current?.abort()}>{ru ? "Остановить" : "Stop"}</button>}
      <button className="text-button" type="button" disabled={!state.ready || busy} onClick={() => change(starter)}>{ru ? "Сбросить код" : "Reset code"}</button>
    </div>
    <p className="feedback" role="status">{message}</p>
    {result?.checks.length ? <ul className="python-checks">{result.checks.map((passed, index) => <li key={index}>{passed ? (ru ? "Пройдено" : "Pass") : (ru ? "Ошибка" : "Fail")} · {checks[index][locale]}</li>)}</ul> : null}
    {(result?.output || result?.error) && <pre className="python-output">{[result.output, result.error].filter(Boolean).join("\n")}</pre>}
    {result?.points.length ? <ResultPlot points={result.points} locale={locale} /> : null}
    <div className="python-resources">
      <details><summary>{ru ? "Подсказка" : "Hint"}</summary><p>{ru ? "Используйте zip, чтобы объединить пары значений. Сначала вычислите квадраты отклонений, затем среднее." : "Use zip to pair values. Square the residuals, then average them."}</p></details>
      {state.ready && <details onToggle={(event) => { if (event.currentTarget.open && !shownSolution) reveal(); }}><summary>{ru ? "Полное решение" : "Full solution"}</summary>
        <p>{ru ? "Список errors хранит квадраты остатков. Деление суммы на число пар даёт среднее." : "The errors list holds squared residuals. Dividing their sum by the number of pairs gives the mean."}</p><pre>{solution}</pre>
      </details>}
      <div className="data-actions">
        <button className="text-button" type="button" onClick={() => downloadNotebook(source, title, description)}>{ru ? "Скачать Jupyter Notebook" : "Download Jupyter Notebook"}</button>
        <a className="text-button guest-link" href="https://colab.research.google.com/" target="_blank" rel="noreferrer">{ru ? "Открыть Colab для импорта" : "Open Colab to import"}</a>
      </div>
    </div>
  </section>;
}
