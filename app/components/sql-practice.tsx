import {useEffect,useRef,useState} from "react";
import type {Locale,SqlPractice} from "../content/course-schema";
import {exerciseProgress} from "../progress/data";
import type {LearningState} from "../learning-state";
import type {SqlResult} from "../practice/sql-engine";
import "./sql-practice.css";
export function SqlTask({task,locale,state,onPass}:{task:SqlPractice;locale:Locale;state:LearningState;onPass?:(assisted:boolean)=>void}){
  const ru=locale==="ru", evidence=exerciseProgress(state.progress,task.id);
  const [query,setQuery]=useState(evidence.draft??task.starter),[result,setResult]=useState<SqlResult|null>(null),[checking,setChecking]=useState(false),[busy,setBusy]=useState(false),[revealed,setRevealed]=useState(evidence.revealed);
  const worker=useRef<Worker|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const finish=()=>{worker.current?.terminate();worker.current=null;if(timer.current!==null)clearTimeout(timer.current);timer.current=null;setBusy(false);};
  useEffect(()=>()=>{worker.current?.terminate();if(timer.current!==null)clearTimeout(timer.current);},[]);
  function saveDraft(value:string){setQuery(value);void state.updateExercise(task.id,{draft:value}).catch(()=>{});}
  function run(check:boolean){
    if(busy||!state.ready)return;
    setBusy(true);setChecking(check);setResult(null);
    let current:Worker;
    try{current=new Worker(new URL("../practice/sql.worker.ts",import.meta.url),{type:"module"});}
    catch{setResult({result:null,checks:[],changed:0,truncated:false,error:ru?"Не удалось открыть SQL-среду.":"Could not start SQL environment."});setBusy(false);return;}
    worker.current=current;
    current.onmessage=event=>{
      const data=event.data as SqlResult;setResult(data);finish();
      if(check&&!data.error&&data.checks.length===task.checks.length&&data.checks.every(Boolean)){
        const assisted=revealed||evidence.revealed;void state.updateExercise(task.id,assisted?{assisted:true}:{independent:true}).catch(()=>{});onPass?.(assisted);
      }
    };
    current.onerror=()=>{setResult({result:null,checks:[],changed:0,truncated:false,error:ru?"SQL-среда не ответила.":"SQL environment failed."});finish();};
    timer.current=setTimeout(()=>{setResult({result:null,checks:[],changed:0,truncated:false,error:ru?"Запрос остановлен: превышено время выполнения.":"Query stopped: execution deadline."});finish();},6500);
    current.postMessage({task,query});
  }
  return <article className="sql-task plain-panel">
    <h3>{task.title[locale]}</h3><p className="sql-description">{task.description[locale]}</p>
    <details><summary>{ru?"Учебная база и исходные данные":"Training database and initial data"}</summary><pre><code>{task.setup}</code></pre></details>
    <label className="sql-editor-label">{ru?"Редактор SQL":"SQL editor"}<textarea aria-label={ru?"Редактор SQL":"SQL editor"} value={query} maxLength={16000} rows={7} spellCheck={false} autoCapitalize="off" onChange={event=>saveDraft(event.target.value)} /></label>
    <div className="data-actions"><button className="button secondary" disabled={!state.ready||busy} onClick={()=>run(false)}>{ru?"Выполнить запрос":"Run query"}</button><button className="button primary" disabled={!state.ready||busy} onClick={()=>run(true)}>{ru?"Проверить SQL":"Check SQL"}</button>{busy&&<button className="button secondary" onClick={finish}>{ru?"Остановить":"Stop"}</button>}<button className="button secondary" disabled={busy} onClick={()=>{saveDraft(task.starter);setResult(null);}}>{ru?"Сбросить редактор":"Reset editor"}</button></div>
    {busy&&<p role="status" className="sql-feedback">{ru?"Запрос выполняется в SQLite…":"Running query in SQLite…"}</p>}
    {result&&<div className="sql-feedback" role="status">{result.error?<p>{result.error}</p>:<><p>{ru?"Запрос выполнен":"Query executed"}{result.truncated?ru?" (вывод ограничен)":" (output limited)":""}</p>{result.result?<div className="sql-table-wrap"><table><thead><tr>{result.result.columns.map((name,i)=><th key={i}>{name}</th>)}</tr></thead><tbody>{result.result.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell===null?"NULL":String(cell)}</td>)}</tr>)}</tbody></table></div>:<p>{ru?"Запрос не возвращает таблицу.":"Query returned no table."}</p>}{checking&&<ul>{task.checks.map((check,i)=><li key={i}>{result.checks[i]?"✓":"○"} {check.label[locale]}</li>)}</ul>}</>}</div>}
    <details><summary>{ru?"Подсказка":"Hint"}</summary><p>{task.hint[locale]}</p></details><details onToggle={event=>{if(event.currentTarget.open&&!revealed){setRevealed(true);void state.updateExercise(task.id,{revealed:true}).catch(()=>{});}}}><summary>{ru?"Разобрать решение":"Full solution"}</summary><pre><code>{task.solution}</code></pre><p>{task.explanation[locale]}</p></details>
    {evidence.independent&&<p className="sql-pass">{ru?"Самостоятельно зачтено":"Passed independently"}</p>}{evidence.assisted&&!evidence.independent&&<p className="sql-pass">{ru?"Зачтено с разбором":"Passed with solution"}</p>}
  </article>;
}
export function SqlPracticeLab({tasks,locale,state,legacyId}:{tasks:SqlPractice[];locale:Locale;state:LearningState;legacyId?:string}){
 const ru=locale==="ru";
 return <section className="sql-practice" aria-labelledby="sql-practice-heading"><h2 id="sql-practice-heading">{ru?"Практикум SQL в SQLite":"SQLite SQL workshop"}</h2><p>{ru?"Пишите настоящие SQL-запросы к учебной базе. Каждый запуск начинает работу с исходных таблиц. Все вычисления происходят в браузере.":"Write real SQL against a training database. Each run starts from the original tables. All computation stays in the browser."}</p>{tasks.map(task=><SqlTask key={task.id} task={task} locale={locale} state={state} onPass={assisted=>{if(!legacyId)return;const others=tasks.filter(t=>t.id!==task.id).map(t=>exerciseProgress(state.progress,t.id));if(others.every(other=>other.independent||other.assisted)){const independent=!assisted&&others.every(other=>other.independent);void state.updateExercise(legacyId,independent?{independent:true}:{assisted:true}).catch(()=>{});}}}/>)}</section>;
}
