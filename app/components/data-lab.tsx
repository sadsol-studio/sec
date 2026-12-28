import { useEffect, useRef, useState } from "react";
import type { Locale } from "../content/course-schema";
import { PythonEditor } from "../practice/editor";
import { NotebookImport } from "../practice/notebook-import";
import { saveNotebook } from "../practice/notebook";
import { runPython, type PythonResult } from "../practice/sandbox.client";
import { PythonPlots } from "./python-plots";

const SAMPLE="x,y\n1,2.1\n2,4.3\n3,5.8\n4,8.5\n5,9.7\n6,12.2\n7,13.8\n8,16.3\n";
const EXAMPLES = {
  scatter: 'import csv, io\nrows = list(csv.DictReader(io.StringIO(data_csv)))\npoints = [(float(row["x"]), float(row["y"])) for row in rows]\nprint("Rows:", len(points))\nplot(points, kind="scatter", title="Measurements", xlabel="x", ylabel="y")',
  distribution: 'import csv, io, statistics\nrows = list(csv.DictReader(io.StringIO(data_csv)))\nvalues = [float(row["y"]) for row in rows]\nprint("Mean:", statistics.mean(values))\nprint("Median:", statistics.median(values))\nhistogram(values, bins=5, title="Distribution", xlabel="y")',
  training: 'points = []\nw = 8.0\nfor step in range(15):\n    loss = (w - 2) ** 2\n    points.append((step, loss))\n    w -= 0.1 * 2 * (w - 2)\nprint("Final weight:", round(w, 4))\nplot(points, kind="line", title="Learning curve", xlabel="Iteration", ylabel="Loss")',
};
type Template = keyof typeof EXAMPLES;
const MAX_FILE_BYTES=8*1024;
function codeWithData(csv: string, code: string) {
  return "data_csv = " + JSON.stringify(csv).replaceAll("\u2028","\\u2028").replaceAll("\u2029","\\u2029") + "\n\n" + code;
}
export function DataLab({locale}:{locale:Locale}) {
  const ru=locale==="ru";
  const [template,setTemplate]=useState<Template>("scatter");
  const [csv,setCsv]=useState(SAMPLE);
  const [name,setName]=useState("");
  const [source,setSource]=useState(EXAMPLES.scatter);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<PythonResult|null>(null);
  const [message,setMessage]=useState("");
  const job=useRef<AbortController|null>(null);
  useEffect(()=>{setReady(true);return()=>job.current?.abort()},[]);
  const combined=codeWithData(csv,source);
  async function run() {
    if(job.current||combined.length>16000)return;
    const controller=new AbortController();job.current=controller;setBusy(true);setResult(null);
    setMessage(ru?"Python выполняется…":"Running Python…");
    try {
      const outcome=await runPython(combined,[],controller.signal);
      if(!controller.signal.aborted){setResult(outcome);setMessage(outcome.error?(ru?"Ошибка Python. Проверьте названия столбцов и числа.":"Python error. Check column names and numeric values."):(ru?"Эксперимент завершён.":"Experiment complete."))}
    } catch(e){setMessage(controller.signal.aborted?(ru?"Остановлено.":"Stopped."):(ru?"Не удалось выполнить код. Проверьте размер и время выполнения.":"Could not execute. Check the input size and execution time."))}
    finally {job.current=null;setBusy(false)}
  }
  return <section className="plain-panel data-lab">
    <h2>{ru?"Свободное исследование":"Free exploration"}</h2>
    <p>{ru?"Изменяйте код, передавайте небольшой CSV и изучайте численные результаты. Данные и код остаются на вашем устройстве, не сохраняются как часть прогресса и не отправляются на сервер.":"Change the code, supply a small CSV and explore numerical results. Code and data stay on your device, are not saved in learning progress and are not sent to a server."}</p>
    <label>{ru?"Шаблон эксперимента":"Experiment template"}<select aria-label={ru?"Шаблон эксперимента":"Experiment template"} value={template} disabled={!ready||busy} onChange={e=>{const key=e.target.value as Template;setTemplate(key);setSource(EXAMPLES[key]);setResult(null);}}>
      <option value="scatter">{ru?"Диаграмма рассеяния":"Scatter plot"}</option><option value="distribution">{ru?"Распределение и статистика":"Distribution and statistics"}</option><option value="training">{ru?"Градиентный спуск":"Gradient descent"}</option>
    </select></label>
    <label htmlFor="data-lab-csv">{ru?"Загрузить свой CSV":"Load your CSV"}</label><input id="data-lab-csv" type="file" accept=".csv,text/csv" disabled={!ready||busy} onChange={async e=>{
      const f=e.target.files?.[0];e.target.value="";if(!f)return;
      if(f.size>MAX_FILE_BYTES){setMessage(ru?"CSV должен занимать не более 8 КБ.":"CSV must be no larger than 8 KB.");return}
      try {const text=await f.text();if(!text.trim()||text.includes("\0"))throw new Error("invalid");setCsv(text);setName(f.name);setResult(null);setMessage("")}
      catch{setMessage(ru?"Не удалось прочитать CSV.":"Could not read the CSV.")}
    }}/>
    <p>{name?<strong>{name}</strong>:(ru?"Демо-данные: синтетические наблюдения x и y.":"Demo data: synthetic x and y observations.")}</p>
    <details><summary>{ru?"Предпросмотр CSV":"Preview CSV"}</summary><pre>{csv.split("\n").slice(0,8).join("\n").slice(0,1500)}</pre></details>
    {name&&<button className="button secondary" type="button" disabled={busy} onClick={()=>{setName("");setCsv(SAMPLE);setResult(null);}}>{ru?"Вернуть демо-данные":"Restore demo data"}</button>}
    <p>{ru?"CSV доступен в Python как строка data_csv. Названия столбцов x и y в примере можно заменить на свои.":"The CSV is available in Python as the data_csv string. Replace x and y in the example with your own column names."}</p>
    {ready&&<PythonEditor value={source} label={ru?"Редактор эксперимента":"Experiment editor"} onChange={setSource} editable={!busy}/>}
    <div className="data-actions">
      <button type="button" className="button primary" disabled={!ready||busy||combined.length>16000} onClick={()=>void run()}>{ru?"Запустить эксперимент":"Run experiment"}</button>
      {busy&&<button type="button" className="button secondary" onClick={()=>job.current?.abort()}>{ru?"Остановить":"Stop"}</button>}
      <button className="button secondary" type="button" disabled={combined.length>16000} onClick={()=>saveNotebook("sadsol-experiment.ipynb",ru?"Мой эксперимент":"My experiment",ru?"Экспорт содержит выбранные CSV-данные.":"This export contains the selected CSV data.",combined)}>{ru?"Скачать блокнот вместе с данными":"Download notebook with data"}</button>
    </div>
    {combined.length>16000&&<p role="alert">{ru?"Код вместе с CSV превышает 16 000 символов. Уменьшите набор данных.":"Code and CSV exceed 16,000 characters. Reduce the data sample."}</p>}
    <p role="status">{message}</p>
    {(result?.output||result?.error)&&<pre className="python-output">{[result.output,result.error].filter(Boolean).join("\n")}</pre>}
    {result&&<PythonPlots charts={result.charts} locale={locale}/>}
    <details><summary>{ru?"Импортировать код из блокнота":"Import code from a notebook"}</summary><NotebookImport locale={locale} onImport={setSource} disabled={busy}/></details>
    <details><summary>{ru?"Справка по графикам":"Plotting help"}</summary>
      <p><code>plot([(x,y), ...], kind="scatter", title="...", xlabel="...", ylabel="...")</code></p><p><code>kind="line"</code> · <code>kind="bar"</code></p><p><code>histogram(values, bins=10, title="...")</code></p>
      <p>{ru?"Встроенные функции sadsol. ml: до 6 графиков по 200 точек. Для полного Matplotlib скачайте блокнот и откройте его в локальном Python или Colab.":"Built-in sadsol. ml functions: up to 6 charts of 200 points. For full Matplotlib, download the notebook and open it in local Python or Colab."}</p><a href="https://colab.research.google.com/" target="_blank" rel="noreferrer">Google Colab</a>
    </details>
  </section>
}
