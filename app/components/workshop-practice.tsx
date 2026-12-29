import { useEffect,useState } from "react";
import { Check, PencilSimple } from "@phosphor-icons/react";
import type { Locale } from "../content/course-schema";
import "./workshop-practice.css";
type Localized={ru:string;en:string};
export type WorkshopTask={id:string;level:"guided"|"independent"|"challenge";title:Localized;prompt:Localized;hint:Localized;expected:Localized};
type Attempt={draft:string;reviewed:boolean};
type Attempts=Record<string,Attempt>;
const blank:Attempt={draft:"",reviewed:false};
export function WorkshopPractice({tasks,scopeId,locale,accountId,courseLevel=false}:{tasks:readonly WorkshopTask[];scopeId:string;locale:Locale;accountId:string|null;courseLevel?:boolean}){
  const ru=locale==="ru";
  const key=`sadsol.ml.workshop.v1:${accountId??"guest"}:${scopeId}`;
  const [attempts,setAttempts]=useState<Attempts>({});
  const [loaded,setLoaded]=useState(false),[saveError,setSaveError]=useState(false);
  useEffect(()=>{
    let result:Attempts={};
    try{
      const stored=JSON.parse(localStorage.getItem(key)??"{}");
      if(stored&&typeof stored==="object")for(const task of tasks){
        const value=stored[task.id];
        if(value&&typeof value.draft==="string"&&value.draft.length<=8000&&typeof value.reviewed==="boolean")result[task.id]=value;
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
  const levels=ru?{guided:"С направлением",independent:"Самостоятельно",challenge:"Повышенная сложность"}:{guided:"Guided",independent:"Independent",challenge:"Challenge"};
  return <section className="workshop-practice" aria-labelledby={`workshop-${scopeId}`}>
    <div className="workshop-header"><div><h2 id={`workshop-${scopeId}`}>{ru?(courseLevel?"Практикум курса":"Практикум по теме"):(courseLevel?"Course workshop":"Topic workshop")}</h2><p>{ru?"Решите задачи самостоятельно и сравните результаты с критериями. Это ручная самопроверка; она не заменяет автопроверку кода и не начисляет подтверждённые навыки.":"Solve the tasks independently and compare with the criteria. This is manual self-review, not automatic code grading or verified skill credit."}</p></div><span className="workshop-count">{reviewed}/{tasks.length}</span></div>
    <progress max={Math.max(tasks.length,1)} value={reviewed} aria-label={ru?"Выполнена самопроверка":"Self-reviewed tasks"}/>
    <div className="workshop-list">{tasks.map((task,index)=>{
      const attempt=attempts[task.id]??blank;
      return <article key={task.id} className={`workshop-task${attempt.reviewed?" reviewed":""}`}>
        <div className="workshop-task-meta"><span>{String(index+1).padStart(2,"0")} · {levels[task.level]}</span>{attempt.reviewed&&<Check weight="bold" size={18} aria-label={ru?"Сверено":"Reviewed"}/>}</div>
        <h3>{task.title[locale]}</h3><p className="workshop-prompt">{task.prompt[locale]}</p>
        <label className="workshop-draft"><PencilSimple size={15} aria-hidden="true"/>{ru?"Ваше решение или результаты эксперимента":"Your solution or experiment results"}<textarea value={attempt.draft} onChange={event=>update(task.id,value=>({...value,draft:event.target.value,reviewed:false}))} maxLength={8000} disabled={!loaded} rows={4} placeholder={ru?"Запишите ход решения, результаты или фрагмент кода":"Record your reasoning, results or code"}/></label>
        <details className="workshop-hint"><summary>{ru?"Подсказка":"Hint"}</summary><p>{task.hint[locale]}</p></details>
        <details className="workshop-check"><summary>{ru?"Критерии проверки и ожидаемый результат":"Review criteria and expected result"}</summary><p>{task.expected[locale]}</p><label className="workshop-reviewed"><input type="checkbox" checked={attempt.reviewed} disabled={!loaded||!attempt.draft.trim()} onChange={e=>update(task.id,value=>({...value,reviewed:e.target.checked}))}/>{ru?"Я сверил своё решение с критериями":"I checked my solution against the criteria"}</label></details>
      </article>
    })}</div>
    {saveError&&<p role="alert">{ru?"Не удалось сохранить черновик на устройстве.":"Could not save the draft on this device."}</p>}
    <p className="workshop-local">{ru?"Черновики практикумов хранятся на этом устройстве.":"Workshop drafts stay on this device."}</p>
  </section>;
}
