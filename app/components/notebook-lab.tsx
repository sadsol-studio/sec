import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Locale } from "../content/course-schema";
import { PythonEditor } from "../practice/editor";
import { runPython } from "../practice/sandbox.client";
import {
  INITIAL_STATE, MAX_CELL_CHARS, MAX_CELLS, MAX_HISTORY, MAX_NOTEBOOK_CHARS,
  compatibleChartPair, downloadNotebook, executionPlan, importNotebook, loadNotebookState,
  makeRun, newCell, notebookStorageKey, persistNotebookState, validCells,
  type NotebookCell, type NotebookRun, type NotebookState,
} from "../practice/notebook-lab-model";
import { PythonPlots } from "./python-plots";
import "./notebook-lab.css";

function runName(run: NotebookRun, locale: Locale) {
  return run.title.trim() || (locale === "ru" ? "Эксперимент" : "Experiment") + " · " +
    new Date(run.date).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function SharedScaleChart({ a, b, locale }: { a: NotebookRun; b: NotebookRun; locale: Locale }) {
  const pair = compatibleChartPair(a, b);
  const ru = locale === "ru";
  if (!pair) return <p className="notebook-subtle">{ru ? "Нет совместимой пары линейных графиков или диаграмм рассеяния с одинаковыми подписями. Ниже доступны отдельные графики." : "No compatible line or scatter plots with matching labels. Individual charts remain available below."}</p>;
  const points = [...pair[0].points, ...pair[1].points];
  function bounds(index: 0 | 1) {
    let lo = Math.min(...points.map(p => p[index])), hi = Math.max(...points.map(p => p[index]));
    if (lo === hi) { const delta = Math.max(.5, Math.abs(lo) * .05); lo -= delta; hi += delta; }
    return [lo, hi];
  }
  const [x0, x1] = bounds(0), [y0, y1] = bounds(1);
  const left = 62, top = 18, width = 390, height = 178;
  const X = (x: number) => left + (x - x0) / (x1 - x0) * width;
  const Y = (y: number) => top + height - (y - y0) / (y1 - y0) * height;
  const tick = (x: number) => Number(x.toPrecision(4)).toString();
  return <figure className="notebook-overlay">
    <figcaption>{ru ? "Сравнение в едином масштабе" : "Comparison on shared axes"}: {pair[0].title}</figcaption>
    <svg role="img" aria-label={ru ? "Графики в едином масштабе" : "Charts on shared axes"} viewBox="0 0 490 242">
      {Array.from({ length: 5 }, (_, i) => {
        const x = x0 + (x1-x0)*i/4, y = y0+(y1-y0)*i/4;
        return <g key={i}>
          <line x1={left} x2={left+width} y1={Y(y)} y2={Y(y)} stroke="var(--line)" />
          <text x={left-8} y={Y(y)+3} textAnchor="end" fontSize="10" fill="var(--muted)">{tick(y)}</text>
          <text x={X(x)} y={top+height+16} textAnchor="middle" fontSize="10" fill="var(--muted)">{tick(x)}</text>
        </g>;
      })}
      {pair.map((chart, index) => {
        const color = index ? "#3787db" : "var(--text)";
        return <g key={index}>
          {chart.kind === "line" && <polyline points={chart.points.map(([x,y]) => X(x)+","+Y(y)).join(" ")}
            stroke={color} strokeWidth="2.2" strokeDasharray={index ? "6 4" : undefined} fill="none" strokeLinejoin="round" />}
          {chart.points.map(([x,y],i) => index
            ? <rect key={i} x={X(x)-2.5} y={Y(y)-2.5} width="5" height="5" fill={color}><title>{runName(b,locale)} · {x}: {y}</title></rect>
            : <circle key={i} cx={X(x)} cy={Y(y)} r="2.7" fill={color}><title>{runName(a,locale)} · {x}: {y}</title></circle>)}
        </g>;
      })}
      <text x={left+width/2} y="232" textAnchor="middle" fontSize="10" fill="var(--text)">{pair[0].xlabel || "x"}</text>
      <text x="12" y={top+height/2} textAnchor="middle" fontSize="10" fill="var(--text)" transform={`rotate(-90,12,${top+height/2})`}>{pair[0].ylabel || "y"}</text>
    </svg>
    <div className="notebook-chart-legend"><span><i className="notebook-series-a" />{runName(a,locale)}</span><span><i className="notebook-series-b" />{runName(b,locale)}</span></div>
  </figure>;
}

function Snapshot({ run, locale, compact = false }: { run: NotebookRun; locale: Locale; compact?: boolean }) {
  const ru = locale === "ru";
  return <div className="notebook-snapshot">
    {!compact && <h3>{runName(run,locale)}</h3>}
    <p className="notebook-subtle">{run.cells.length} {ru ? "ячеек в выполненном префиксе" : "cells in executed prefix"} · {new Date(run.date).toLocaleString(locale)}</p>
    {run.parameters && <p className="notebook-run-notes">{run.parameters}</p>}
    {(run.output || run.error) ? <pre className="python-output notebook-output">{[run.output,run.error].filter(Boolean).join("\n")}</pre>
      : <p className="notebook-subtle">{ru ? "Текстового вывода нет." : "No text output."}</p>}
    {run.error && <p className="notebook-error">{ru ? "Выполнение завершилось с ошибкой. Последующие ячейки могли не выполниться." : "Execution ended with an error. Later cells may not have run."}</p>}
    <PythonPlots charts={run.charts} locale={locale} />
    <details><summary>{ru ? "Снимок исходников" : "Source snapshot"}</summary>
      {run.cells.map((cell,i) => <div key={cell.id} className="notebook-source">
        <small>#{i+1} · {cell.kind}</small><pre>{cell.source}</pre>
      </div>)}
    </details>
  </div>;
}

export function NotebookLab({ locale, accountId = null, ready = true }: { locale: Locale; accountId?: string|null; ready?: boolean }) {
  if (!ready) return <p>{locale === "ru" ? "Подготовка локального пространства…" : "Preparing local workspace…"}</p>;
  return <NotebookWorkspace key={notebookStorageKey(accountId)} locale={locale} accountId={accountId}/>;
}

function NotebookWorkspace({ locale, accountId }: { locale: Locale; accountId: string|null }) {
  const ru = locale === "ru";
  const t = (en: string, r: string) => ru ? r : en;
  const [state,setState] = useState<NotebookState>(INITIAL_STATE);
  const [selected,setSelected] = useState(INITIAL_STATE.cells[1].id);
  const [ready,setReady] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [saveError,setSaveError] = useState(false);
  const [pending,setPending] = useState<{ name: string; cells: NotebookCell[] } | null>(null);
  const [left,setLeft] = useState("");
  const [right,setRight] = useState("");
  const [latest,setLatest] = useState("");
  const job = useRef<AbortController|null>(null);
  const mounted = useRef(true);
  const unreadableSaved = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const {state:s,savedError} = loadNotebookState(accountId);
    unreadableSaved.current=savedError;
    setState(s);setSaveError(savedError);setSelected(s.cells.find(c=>c.kind==="code")?.id || s.cells[0].id);
    setLatest(s.history[0]?.id || "");setLeft(s.history[0]?.id||"");setRight(s.history[1]?.id||"");setReady(true);
    return () => { mounted.current=false;job.current?.abort(); };
  }, [accountId]);
  useEffect(() => {
    if (!ready||unreadableSaved.current) return;
    try { persistNotebookState(state,accountId);setSaveError(false); }
    catch {setSaveError(true);}
  },[ready,state,accountId]);

  const index = Math.max(0,state.cells.findIndex(c=>c.id===selected));
  const plan = executionPlan(state.cells,index);
  const all = executionPlan(state.cells);
  const cellCount = state.cells.length;
  const size = state.cells.reduce((n,c)=>n+c.source.length,0);
  const valid = validCells(state.cells);
  const latestRun=state.history.find(x=>x.id===latest) || state.history[0];
  const leftRun=state.history.find(x=>x.id===left), rightRun=state.history.find(x=>x.id===right);
  const disabled=!ready||busy;
  function setCells(cells: NotebookCell[]) { setState(s=>({...s,cells})); }
  function modify(id:string,source:string) {
    setState(s=>({...s,cells:s.cells.map(c=>c.id===id?{...c,source}:c)}));
  }
  function insert(kind:NotebookCell["kind"]) {
    if (disabled||cellCount>=MAX_CELLS||!valid) return;
    const cell=newCell(kind);const next=[...state.cells];next.splice(index+1,0,cell);
    setCells(next);setSelected(cell.id);
  }
  function move(id:string,direction:-1|1) {
    const old=state.cells.findIndex(c=>c.id===id), next=old+direction;
    if (disabled||old<0||next<0||next>=cellCount) return;
    const cells=[...state.cells];[cells[old],cells[next]]=[cells[next],cells[old]];setCells(cells);
  }
  function remove(id:string) {
    if (disabled||cellCount<=1) return;
    const i=state.cells.findIndex(c=>c.id===id);const cells=state.cells.filter(c=>c.id!==id);
    setCells(cells);if(selected===id)setSelected(cells[Math.max(0,i-1)].id);
  }
  async function execute(stopIndex:number) {
    const work=executionPlan(state.cells,stopIndex);
    if(job.current||!work.permitted||!work.count||!ready)return;
    const controller=new AbortController();job.current=controller;
    const title=state.title, parameters=state.parameters;
    setBusy(true);setMessage(t("Running notebook in the browser…","Ноутбук выполняется в браузере…"));
    try {
      const result=await runPython(work.code,[],controller.signal);
      if(controller.signal.aborted||!mounted.current)return;
      const entry=makeRun(work.prefix,title,parameters,result);
      setState(s=>({...s,history:[entry,...s.history].slice(0,MAX_HISTORY)}));
      setLatest(entry.id);setLeft(entry.id);setRight(state.history[0]?.id||"");
      setMessage(result.error?t("Finished with a Python error.","Выполнение завершилось с ошибкой Python."):t("Experiment saved locally.","Эксперимент сохранён на устройстве."));
    } catch {
      if(mounted.current)setMessage(controller.signal.aborted?t("Stopped. No experiment was saved.","Остановлено. Эксперимент не сохранён."):t("Could not complete the run. Check size and execution time; the runtime may need up to 20 seconds to load.","Не удалось завершить запуск. Проверьте размер и время выполнения; загрузка среды может занять до 20 секунд."));
    } finally {
      if(job.current===controller)job.current=null;
      if(mounted.current)setBusy(false);
    }
  }
  function restore(run:NotebookRun) {
    if(disabled)return;setState(s=>({...s,cells:run.cells.map(c=>({...c})),title:run.title,parameters:run.parameters}));
    setSelected(run.cells.find(c=>c.kind==="code")?.id||run.cells[0].id);setMessage(t("Snapshot restored. Run it to create a new experiment.","Снимок восстановлен. Запустите его для нового эксперимента."));
  }
  return <section className="notebook-lab">
    <header className="notebook-head">
      <div><span className="notebook-kicker">{t("Interactive workspace","Интерактивное рабочее пространство")}</span>
        <h2>{t("Python notebook","Ноутбук Python")}</h2>
        <p>{t("Edit sequential code and notes, change parameters, run experiments and compare results. Python runs only on your device.","Редактируйте последовательные ячейки кода и заметок, меняйте параметры, запускайте эксперименты и сравнивайте результаты. Python работает только на вашем устройстве.")}</p>
      </div>
      <span className="notebook-local-tag">{t("Local execution","Локальное выполнение")}</span>
    </header>
    <aside className="notebook-info">
      <strong>{t("Fresh state for every run","Чистое состояние при каждом запуске")}</strong>
      <p>{t("Run through a cell replays every preceding code cell in order, including that cell, in one isolated Python scope. Run all replays the whole notebook. Text output and charts are cumulative for the executed prefix, not separate live-kernel outputs. A Python error stops further execution. Imported code never runs automatically.","Запуск до ячейки последовательно выполняет весь предшествующий код, включая выбранную ячейку, в одной изолированной области Python. Запуск всех выполняет весь ноутбук. Вывод и графики суммарные по выполненному префиксу, а не отдельные результаты живого ядра. Ошибка Python останавливает дальнейшее выполнение. Импортированный код не запускается автоматически.")}</p>
    </aside>
    <div className="notebook-controls">
      <div className="notebook-action-group">
        <button type="button" className="button primary" disabled={disabled||!all.permitted||!all.count} onClick={()=>void execute(cellCount-1)}>{t("Run all cells","Запустить все ячейки")}</button>
        <button type="button" className="button secondary" disabled={disabled||!plan.permitted||!plan.count} onClick={()=>void execute(index)}>{t("Run through selected cell","Запустить до выбранной ячейки")}</button>
        {busy&&<button type="button" className="button secondary" onClick={()=>job.current?.abort()}>{t("Stop","Остановить")}</button>}
      </div>
      <div className="notebook-action-group">
        <button type="button" className="button secondary" disabled={disabled||cellCount>=MAX_CELLS||!valid} onClick={()=>insert("code")}>{t("+ Code cell","+ Ячейка кода")}</button>
        <button type="button" className="button secondary" disabled={disabled||cellCount>=MAX_CELLS||!valid} onClick={()=>insert("markdown")}>{t("+ Markdown cell","+ Ячейка Markdown")}</button>
        <button type="button" className="button secondary" disabled={disabled||!valid} onClick={()=>downloadNotebook(state.cells)}>{t("Export .ipynb","Экспорт .ipynb")}</button>
        <label className="button secondary notebook-import-button" aria-disabled={disabled}>
          {t("Import .ipynb","Импорт .ipynb")}
          <input type="file" accept=".ipynb,application/json,application/x-ipynb+json" disabled={disabled} aria-label={t("Import notebook file","Импорт файла ноутбука")}
            onChange={async e=>{
              const file=e.target.files?.[0];e.target.value="";if(!file)return;
              try{const cells=await importNotebook(file);if(mounted.current){setPending({name:file.name,cells});setMessage("");}}
              catch{if(mounted.current){setPending(null);setMessage(t("Invalid or oversized notebook. Only bounded code and Markdown source cells are supported.","Некорректный или слишком большой ноутбук. Поддерживаются только ограниченные ячейки кода и Markdown."));}}
            }}/>
        </label>
      </div>
    </div>
    {pending&&<aside className="notebook-info">
      <strong>{pending.name} · {pending.cells.length} {t("cells ready to import","ячеек готовы к импорту")}</strong>
      <p>{t("Import replaces the current editable cells. History remains local. No notebook code runs until you start it.","Импорт заменит текущие редактируемые ячейки. История останется на устройстве. Код не выполняется до запуска.")}</p>
      <div className="notebook-action-group">
        <button type="button" className="button primary" disabled={disabled} onClick={()=>{setCells(pending.cells);setSelected(pending.cells.find(c=>c.kind==="code")?.id||pending.cells[0].id);setPending(null);setMessage(t("Notebook imported. It has not been executed.","Ноутбук импортирован. Код не выполнялся."));}}>{t("Import and replace cells","Импортировать и заменить ячейки")}</button>
        <button type="button" className="button secondary" onClick={()=>setPending(null)}>{t("Cancel import","Отменить импорт")}</button>
      </div>
    </aside>}
    <div className="notebook-run-meta">
      <label>{t("Experiment name (optional)","Название эксперимента (необязательно)")}<input value={state.title} maxLength={100} disabled={disabled} placeholder={t("e.g. learning rate 0.1","например, learning rate 0.1")} onChange={e=>setState(s=>({...s,title:e.target.value}))}/></label>
      <label>{t("Parameters and observations (optional)","Параметры и наблюдения (необязательно)")}<textarea value={state.parameters} maxLength={1000} disabled={disabled} rows={2} placeholder={t("What changed and why?","Что изменилось и почему?")} onChange={e=>setState(s=>({...s,parameters:e.target.value}))}/></label>
    </div>
    <p role="status" className="notebook-status">{message}</p>
    {saveError&&<div role="alert" className="notebook-error">{t("The notebook could not be saved locally. Reduce its size or export it before leaving.","Ноутбук не удалось сохранить локально. Уменьшите размер или экспортируйте его перед уходом.")}{unreadableSaved.current&&<p>{t("The previous local state could not be read. To avoid overwriting it automatically, autosave is paused.","Предыдущее локальное состояние не удалось прочитать. Чтобы не перезаписать его автоматически, автосохранение приостановлено.")} <button type="button" className="button secondary" disabled={disabled||!valid} onClick={()=>{try{persistNotebookState(state,accountId);unreadableSaved.current=false;setSaveError(false);}catch{setSaveError(true);}}}>{t("Replace unreadable local state","Заменить нечитаемое локальное состояние")}</button></p>}</div>}
    {!valid&&<p role="alert" className="notebook-error">{t("Reduce cell or notebook text to the stated limits before running or exporting.","Уменьшите текст ячейки или ноутбука до заданных ограничений перед запуском или экспортом.")}</p>}
    {valid&&!all.permitted&&<p className="notebook-subtle">{t("The complete code exceeds the execution limit. Run a shorter prefix or reduce code.","Весь код превышает лимит запуска. Выполните более короткий префикс или сократите код.")}</p>}
    <p className="notebook-subtle">{cellCount}/{MAX_CELLS} {t("cells","ячеек")} · {size}/{MAX_NOTEBOOK_CHARS} {t("characters","символов")} · {t("up to 8,000 characters per cell, 16,000 encoded characters per run, 6 charts per run; 5 s execution limit after loading","до 8 000 символов на ячейку, 16 000 закодированных символов на запуск, 6 графиков за запуск; 5 с выполнения после загрузки")}</p>
    <div className="notebook-cells">
      {state.cells.map((cell,i)=>{
        const active=selected===cell.id;
        return <article key={cell.id} className={"notebook-cell"+(active?" is-selected":"")} aria-label={t("Cell ","Ячейка ")+(i+1)}>
          <div className="notebook-cell-top">
            <button className="notebook-cell-selector" type="button" aria-pressed={active} onClick={()=>setSelected(cell.id)}>
              <strong>#{i+1}</strong><span>{cell.kind==="code"?"Python":"Markdown"}</span>
            </button>
            <div className="notebook-cell-actions">
              <button type="button" className="button secondary" disabled={disabled||!executionPlan(state.cells,i).permitted||!executionPlan(state.cells,i).count} onClick={()=>{setSelected(cell.id);void execute(i);}}>{t("Run through here","Запустить до этой")}</button>
              <button type="button" aria-label={t("Move cell up ","Переместить ячейку вверх ")+(i+1)} disabled={disabled||i===0} onClick={()=>move(cell.id,-1)}>↑</button>
              <button type="button" aria-label={t("Move cell down ","Переместить ячейку вниз ")+(i+1)} disabled={disabled||i===cellCount-1} onClick={()=>move(cell.id,1)}>↓</button>
              <button type="button" aria-label={t("Remove cell ","Удалить ячейку ")+(i+1)} disabled={disabled||cellCount===1} onClick={()=>remove(cell.id)}>×</button>
            </div>
          </div>
          {cell.kind==="code" ? ready&&<PythonEditor value={cell.source} label={t("Python cell ","Ячейка Python ")+(i+1)} onChange={source=>{setSelected(cell.id);modify(cell.id,source);}} editable={!disabled}/>
            : <><textarea className="notebook-markdown" value={cell.source} maxLength={MAX_CELL_CHARS} disabled={disabled} aria-label={t("Markdown cell ","Ячейка Markdown ")+(i+1)} rows={Math.max(3,Math.min(10,cell.source.split("\n").length+1))} onFocus={()=>setSelected(cell.id)} onChange={e=>modify(cell.id,e.target.value)}/><details className="notebook-markdown-preview"><summary>{t("Preview Markdown","Предпросмотр Markdown")}</summary><ReactMarkdown skipHtml components={{img:({alt})=><span>{alt||t("Image omitted","Изображение пропущено")}</span>,a:({children})=><span>{children}</span>}}>{cell.source}</ReactMarkdown></details></>}
          {cell.source.length>MAX_CELL_CHARS&&<p className="notebook-error">{t("This cell exceeds the size limit.","Эта ячейка превышает допустимый размер.")}</p>}
        </article>;
      })}
    </div>
    <section className="notebook-results">
      <h2>{t("Last executed result","Последний выполненный результат")}</h2>
      {latestRun?<Snapshot run={latestRun} locale={locale}/>:<p className="notebook-subtle">{t("Run cells to see cumulative output and charts here.","Запустите ячейки, чтобы увидеть здесь суммарный вывод и графики.")}</p>}
    </section>
    <section className="notebook-history">
      <div className="notebook-history-head"><div><h2>{t("Experiment history","История экспериментов")}</h2><p className="notebook-subtle">{t("Up to eight saved runs with source snapshots and results. Stored locally for this guest or account in this browser only; never synced to the server.","До восьми сохранённых запусков со снимками исходников и результатами. Хранятся отдельно для гостя или аккаунта только в этом браузере, без синхронизации на сервер.")}</p></div></div>
      {state.history.length===0?<p className="notebook-subtle">{t("No completed runs yet.","Завершённых запусков пока нет.")}</p>:<ul className="notebook-history-list">
        {state.history.map(run=><li key={run.id}><div><strong>{runName(run,locale)}</strong><small>{new Date(run.date).toLocaleString(locale)} · {run.charts.length} {t("charts","графиков")}{run.error?" · "+t("error","ошибка"):""}</small>{run.parameters&&<small>{run.parameters}</small>}</div>
          <div className="notebook-action-group">
            <button type="button" className="button secondary" onClick={()=>setLatest(run.id)}>{t("View result","Посмотреть результат")}</button>
            <button type="button" className="button secondary" disabled={disabled} onClick={()=>restore(run)}>{t("Restore source","Восстановить исходники")}</button>
          </div>
        </li>)}
      </ul>}
      {state.history.length>=2&&<div className="notebook-comparison">
        <h3>{t("Compare experiments","Сравнить эксперименты")}</h3>
        <div className="notebook-compare-select">
          <label>{t("Experiment A","Эксперимент A")}<select value={left} onChange={e=>setLeft(e.target.value)}><option value="">{t("Select","Выбрать")}</option>{state.history.map(run=><option key={run.id} value={run.id}>{runName(run,locale)}</option>)}</select></label>
          <label>{t("Experiment B","Эксперимент B")}<select value={right} onChange={e=>setRight(e.target.value)}><option value="">{t("Select","Выбрать")}</option>{state.history.map(run=><option key={run.id} value={run.id}>{runName(run,locale)}</option>)}</select></label>
        </div>
        {leftRun&&rightRun&&leftRun.id!==rightRun.id?<><SharedScaleChart a={leftRun} b={rightRun} locale={locale}/>
          <details className="notebook-diff"><summary>{t("Compare source changes","Сравнить изменения исходников")}</summary>{Array.from({length:Math.max(leftRun.cells.length,rightRun.cells.length)},(_,i)=>({i,a:leftRun.cells[i],b:rightRun.cells[i]})).filter(({a,b})=>a?.kind!==b?.kind||a?.source!==b?.source).map(({i,a,b})=><div key={i} className="notebook-diff-cell"><strong>{t("Cell","Ячейка")} #{i+1}</strong><div className="notebook-compare-grid"><pre><small>A · {a?.kind||t("absent","отсутствует")}</small>{a?.source||""}</pre><pre><small>B · {b?.kind||t("absent","отсутствует")}</small>{b?.source||""}</pre></div></div>)}
          {leftRun.cells.length===rightRun.cells.length&&leftRun.cells.every((c,i)=>c.kind===rightRun.cells[i].kind&&c.source===rightRun.cells[i].source)&&<p className="notebook-subtle">{t("No source changes in these snapshots.","Исходники этих снимков совпадают.")}</p>}</details>
          <div className="notebook-compare-grid"><Snapshot run={leftRun} locale={locale}/><Snapshot run={rightRun} locale={locale}/></div>
        </>:<p className="notebook-subtle">{t("Select two different experiments.","Выберите два разных эксперимента.")}</p>}
      </div>}
    </section>
    <details className="notebook-info"><summary>{t("Plot helpers and limits","Графики и ограничения")}</summary>
      <p><code>plot([(x,y), ...], kind="line", title="...", xlabel="...", ylabel="...")</code></p>
      <p><code>histogram(values, bins=10, title="...", xlabel="...")</code></p>
      <p>{t("The browser sandbox is intentionally limited to its available standard-library environment. Imported packages such as NumPy or Matplotlib may not be available. The .ipynb export preserves source cells and adds a local Matplotlib adapter if plotting helpers are detected; exported code is not executed. Execution snapshots and output stay in local history, not in the exported notebook.","Браузерная среда намеренно ограничена доступной стандартной библиотекой. Пакеты вроде NumPy или Matplotlib могут быть недоступны. Экспорт .ipynb сохраняет исходные ячейки и добавляет локальный адаптер Matplotlib при обнаружении встроенных графиков; экспортируемый код не запускается. Снимки выполнения и вывод остаются в локальной истории, а не в экспортируемом ноутбуке.")}</p>
    </details>
  </section>;
}
