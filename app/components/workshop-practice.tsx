import { useEffect,useState } from "react";
import { Check, PencilSimple } from "@phosphor-icons/react";
import type { Locale } from "../content/course-schema";
import { WorkshopCodePad } from "./workshop-code-pad";
import { workshopSolutions } from "../content/workshop-solutions";
import "./workshop-practice.css";

type Localized={ru:string;en:string};
export type WorkshopTask={id:string;level:"guided"|"independent"|"challenge";title:Localized;prompt:Localized;hint:Localized;expected:Localized};
type Attempt={draft:string;code?:string;reviewed:boolean};
type Attempts=Record<string,Attempt>;
const blank:Attempt={draft:"",reviewed:false};

function WorkshopTaskView({task,index,locale,attempt,loaded,kind,onChange}:{task:WorkshopTask;index:number;locale:Locale;attempt:Attempt;loaded:boolean;kind:"python"|"sql"|null;onChange:(change:(old:Attempt)=>Attempt)=>void}){
  const ru=locale==="ru";
  const reference=workshopSolutions[task.id];
  const [mode,setMode]=useState<"text"|"code">(reference&&kind?"code":"text");
  const levels=ru?{guided:"С подсказкой",independent:"Самостоятельно",challenge:"Повышенная сложность"}:{guided:"Guided",independent:"Independent",challenge:"Challenge"};
  const code=attempt.code??reference?.starter??"";
  const criteria=task.expected[locale].split(/;\s+|(?<=[.!?])\s+(?=[А-ЯA-Z])/u).map(s=>s.trim()).filter(Boolean);
  return <article className={`workshop-task${attempt.reviewed?" reviewed":""}`}>
    <div className="workshop-task-meta"><span>{String(index+1).padStart(2,"0")} · {levels[task.level]}</span>{attempt.reviewed&&<Check weight="bold" size={18} aria-label={ru?"Сверено":"Reviewed"}/>}</div>
    <h3>{task.title[locale]}</h3><p className="workshop-prompt">{task.prompt[locale]}</p>
    {kind&&<div className="workshop-editor-modes" role="group" aria-label={ru?"Формат решения":"Solution format"}>
      <button type="button" className="button secondary" aria-pressed={mode==="text"} onClick={()=>setMode("text")}>{ru?"Письменное решение":"Written solution"}</button>
      <button type="button" className="button secondary" aria-pressed={mode==="code"} onClick={()=>setMode("code")}>{kind==="python"?(ru?"Код Python":"Python code"):(ru?"Запрос SQL":"SQL query")}</button>
    </div>}
    {mode==="code"&&kind?<WorkshopCodePad locale={locale} kind={kind} code={code} disabled={!loaded} onChange={value=>onChange(old=>({...old,code:value,reviewed:false}))}/>:<label className="workshop-draft"><PencilSimple size={15} aria-hidden="true"/>{ru?"Ваше решение или результаты эксперимента":"Your solution or experiment results"}<textarea value={attempt.draft} onChange={event=>onChange(old=>({...old,draft:event.target.value,reviewed:false}))} maxLength={8000} disabled={!loaded} rows={5} placeholder={ru?"Запишите ход решения и результаты":"Record your reasoning and results"}/></label>}
    <details className="workshop-hint"><summary>{ru?"Подсказка":"Hint"}</summary><p>{task.hint[locale]}</p></details>
    <details className="workshop-check"><summary>{ru?"Критерии проверки и ожидаемый результат":"Review criteria and expected result"}</summary>
      <ul className="workshop-rubric">{criteria.map((criterion,i)=><li key={i}>{criterion}</li>)}</ul>
      {reference&&<details className="workshop-reference"><summary>{ru?"Пример решения на Python":"Worked Python solution"}</summary><pre><code>{reference.solution}</code></pre><button type="button" className="button secondary" disabled={!loaded} onClick={()=>{onChange(old=>({...old,code:reference.solution,reviewed:false}));setMode("code");}}>{ru?"Открыть пример в редакторе":"Open solution in editor"}</button></details>}
      <label className="workshop-reviewed"><input type="checkbox" checked={attempt.reviewed} disabled={!loaded||(!attempt.draft.trim()&&!attempt.code?.trim())} onChange={e=>onChange(old=>({...old,reviewed:e.target.checked}))}/>{ru?"Я сверил своё решение с критериями":"I checked my solution against the criteria"}</label>
    </details>
  </article>
}

export function WorkshopPractice({tasks,scopeId,locale,accountId,courseLevel=false}:{tasks:readonly WorkshopTask[];scopeId:string;locale:Locale;accountId:string|null;courseLevel?:boolean}){
  const ru=locale==="ru";
  const key=`sadsol.sec.workshop.v1:${accountId??"guest"}:${scopeId}`;
  const [attempts,setAttempts]=useState<Attempts>({});
  const [loaded,setLoaded]=useState(false),[saveError,setSaveError]=useState(false);
  // Shell and Git exercises use their dedicated terminal; SQL uses SQLite, not Python.
  const kind=scopeId.startsWith("sql-data")?"sql":scopeId.startsWith("developer-tools")?null:"python";
  useEffect(()=>{
    let result:Attempts={};
    try{
      const stored=JSON.parse(localStorage.getItem(key)??"{}");
      if(stored&&typeof stored==="object")for(const task of tasks){
        const value=stored[task.id];
        if(value&&typeof value.draft==="string"&&value.draft.length<=8000&&typeof value.reviewed==="boolean")result[task.id]={draft:value.draft,reviewed:value.reviewed,code:typeof value.code==="string"&&value.code.length<=8000?value.code:undefined};
      }
    }catch{}
    setAttempts(result);setLoaded(true);
  },[key,tasks]);
  function update(id:string,change:(value:Attempt)=>Attempt){
    const updated={...attempts,[id]:change(attempts[id]??blank)};
    setAttempts(updated);
    try{localStorage.setItem(key,JSON.stringify(updated));setSaveError(false);}catch{setSaveError(true);}
  }
  const reviewed=tasks.filter(task=>attempts[task.id]?.reviewed).length;
  return <section className="workshop-practice" aria-labelledby={`workshop-${scopeId}`}>
    <div className="workshop-header"><div><h2 id={`workshop-${scopeId}`}>{ru?(courseLevel?"Практикум курса":"Практикум по теме"):(courseLevel?"Course workshop":"Topic workshop")}</h2></div><span className="workshop-count">{reviewed}/{tasks.length}</span></div>
    <progress max={Math.max(tasks.length,1)} value={reviewed} aria-label={ru?"Выполнена самопроверка":"Self-reviewed tasks"}/>
    <div className="workshop-list">{tasks.map((task,index)=><WorkshopTaskView key={task.id} task={task} index={index} locale={locale} kind={kind} attempt={attempts[task.id]??blank} loaded={loaded} onChange={change=>update(task.id,change)}/>)}</div>
    {saveError&&<p role="alert">{ru?"Не удалось сохранить черновик.":"Could not save the draft."}</p>}
  </section>;
}
