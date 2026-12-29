import { useEffect,useRef,useState } from "react";
import type { Locale,SqlPractice } from "../content/course-schema";
import type { PythonResult } from "../practice/sandbox.client";
import type { SqlResult } from "../practice/sql-engine";
import { PythonPlots } from "./python-plots";

const sqlContext:SqlPractice={id:"workshop-sql-scratch",title:{en:"SQL",ru:"SQL"},description:{en:"Practice database",ru:"Учебная база"},setup:"",starter:"SELECT 1;",hint:{en:"Write your own query",ru:"Напишите свой запрос"},explanation:{en:"Review results manually",ru:"Сверьте результат вручную"},solution:"SELECT 1;",checks:[{label:{en:"No automatic grade",ru:"Без автоматической оценки"},columns:["1"],rows:[[1]]}]};

export function WorkshopCodePad({locale,kind,code,onChange,disabled}:{locale:Locale;kind:"python"|"sql";code:string;onChange:(code:string)=>void;disabled:boolean}){
 const ru=locale==="ru";
 const [python,setPython]=useState<PythonResult|null>(null),[sql,setSql]=useState<SqlResult|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const controller=useRef<AbortController|null>(null),worker=useRef<Worker|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 function finish(){worker.current?.terminate();worker.current=null;if(timer.current!==null)clearTimeout(timer.current);timer.current=null;setBusy(false);}
 useEffect(()=>()=>{controller.current?.abort();worker.current?.terminate();if(timer.current!==null)clearTimeout(timer.current);},[]);
 async function execute(){
  if(busy||!code.trim())return;
  setBusy(true);setNotice("");setPython(null);setSql(null);
  if(kind==="python"){
   const task=new AbortController();controller.current=task;
   try{const {runPython}=await import("../practice/sandbox.client");const result=await runPython(code,[],task.signal);if(!task.signal.aborted)setPython(result);}
   catch{if(!task.signal.aborted)setNotice(ru?"Не удалось выполнить код. Проверьте загрузку Python и время выполнения.":"Python execution failed. Check runtime loading and execution time.");}
   finally{if(controller.current===task){controller.current=null;setBusy(false)}}
   return;
  }
  try{
   const active=new Worker(new URL("../practice/sql.worker.ts",import.meta.url),{type:"module"});worker.current=active;
   active.onmessage=e=>{setSql(e.data as SqlResult);finish()};
   active.onerror=()=>{setNotice(ru?"Не удалось запустить SQLite.":"Could not start SQLite.");finish()};
   timer.current=setTimeout(()=>{setNotice(ru?"Запрос остановлен: превышено время.":"Query stopped: time limit.");finish()},6500);
   active.postMessage({task:sqlContext,query:code});
  }catch{setNotice(ru?"Не удалось запустить SQLite.":"Could not start SQLite.");finish()}
 }
 return <div className="workshop-code-pad">
   <label>{kind==="python"?(ru?"Редактор Python в практикуме":"Workshop Python editor"):(ru?"Редактор SQL в практикуме":"Workshop SQL editor")}
    <textarea aria-label={kind==="python"?(ru?"Редактор Python в практикуме":"Workshop Python editor"):(ru?"Редактор SQL в практикуме":"Workshop SQL editor")} rows={7} maxLength={8000} spellCheck={false} autoCapitalize="off" value={code} disabled={disabled||busy} onChange={e=>onChange(e.target.value)} placeholder={kind==="python"?"print(...)":"CREATE TABLE ...;\nSELECT ...;"}/>
   </label>
   {kind==="sql"&&<p className="workshop-code-note">{ru?"База начинается пустой при каждом запуске. Добавьте CREATE TABLE, INSERT и запросы в одном редакторе.":"The database starts empty on each run. Write CREATE TABLE, INSERT and queries in the same editor."}</p>}
   <div className="data-actions"><button type="button" className="button secondary" onClick={()=>void execute()} disabled={disabled||busy||!code.trim()}>{busy?(ru?"Выполняется…":"Running…"):(ru?"Выполнить код":"Run code")}</button>
   {busy&&<button type="button" className="button secondary" onClick={()=>{controller.current?.abort();finish();setNotice(ru?"Выполнение остановлено.":"Execution stopped.");}}>{ru?"Остановить":"Stop"}</button>}</div>
   {notice&&<p role="status">{notice}</p>}
   {python&&<><pre data-testid="workshop-code-output" className="python-output">{python.output||python.error?[python.output,python.error].filter(Boolean).join("\n"):(ru?"Нет текстового вывода":"No text output")}</pre><PythonPlots charts={python.charts} locale={locale}/></>}
   {sql&&<div className="sql-feedback" role="status">{sql.error?<pre data-testid="workshop-code-output">{sql.error}</pre>:sql.result?<div className="sql-table-wrap"><table data-testid="workshop-code-output"><thead><tr>{sql.result.columns.map((c,i)=><th key={i}>{c}</th>)}</tr></thead><tbody>{sql.result.rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v===null?"NULL":String(v)}</td>)}</tr>)}</tbody></table></div>:<p data-testid="workshop-code-output">{ru?"Команды выполнены; результат не содержит таблицы.":"Statements executed; no table returned."}</p>}</div>}
 </div>
}
