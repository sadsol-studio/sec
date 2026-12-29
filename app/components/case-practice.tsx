import {useState} from 'react';
import type {CasePractice,Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
import './security-lab.css';
function readAnswers(task:CasePractice,raw:string|null){try{const r=JSON.parse(raw??'{}');return Object.fromEntries(task.steps.flatMap(step=>step.choices.some(c=>c.id===r?.[step.id])?[[step.id,r[step.id]]]:[])) as Record<string,string>}catch{return {}}}
export function CasePracticePanel({task,locale,state,onOutcome,practicum=false}:{task:CasePractice;locale:Locale;state:LearningState;onOutcome?:(correct:boolean)=>void;practicum?:boolean}){
 const ru=locale==='ru',previous=exerciseProgress(state.progress,task.id);
 const [answers,setAnswers]=useState(()=>readAnswers(task,previous.draft));
 const [submitted,setSubmitted]=useState(Boolean(previous.draft));const [checking,setChecking]=useState(false);const [message,setMessage]=useState('');
 function downloadEvidence(){
  // Only the supplied training evidence and prompts, never grading keys.
  const payload={title:task.title[locale],assignment:task.brief[locale],artifacts:task.artifacts.map(a=>({id:a.id,label:a.label[locale],content:a.content[locale]})),questions:task.steps.map(s=>({id:s.id,question:s.question[locale]}))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=task.id+"-materials.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const correct=task.steps.filter(step=>answers[step.id]===step.correct).length;const complete=task.steps.every(step=>step.choices.some(c=>c.id===answers[step.id]));
 async function grade(){if(!complete||checking||!state.ready)return;setChecking(true);setMessage('');try{const pass=correct===task.steps.length;await state.updateExercise(task.id,{draft:JSON.stringify(answers),revealed:previous.revealed||!pass,assisted:previous.assisted||(pass&&previous.revealed),independent:previous.independent||(pass&&!previous.revealed)});setSubmitted(true);onOutcome?.(pass)}catch{setMessage(ru?'Не удалось сохранить результат.':'Could not save the result.')}finally{setChecking(false)}}
 return <section className="plain-panel security-lab-questions case-practice" aria-labelledby={`case-${task.id}`}><h2 id={`case-${task.id}`}>{task.title[locale]}</h2><p>{task.brief[locale]}</p>{practicum&&<button className="button secondary" type="button" onClick={downloadEvidence}>{ru?"Скачать материалы":"Download materials"}</button>}<div className="security-lab-evidence">{task.artifacts.map(a=><div key={a.id}><h3>{a.label[locale]}</h3><pre>{a.content[locale]}</pre></div>)}</div>{task.steps.map((s,i)=><fieldset key={s.id}><legend>{i+1}. {s.question[locale]}</legend>{s.choices.map(c=><label key={c.id}><input type="radio" name={`${task.id}-${s.id}`} checked={answers[s.id]===c.id} onChange={()=>{setAnswers(p=>({...p,[s.id]:c.id}));setSubmitted(false)}}/><span>{c.label[locale]}</span></label>)}{submitted&&<p className="security-lab-feedback" data-correct={answers[s.id]===s.correct}>{answers[s.id]===s.correct?(ru?'Верно. ':'Correct. '):(ru?'Нужно пересмотреть решение. ':'Review this decision. ')}{s.explanation[locale]}</p>}</fieldset>)}<div className="security-lab-actions"><button className="button primary" disabled={!complete||checking||!state.ready} onClick={()=>void grade()}>{ru?'Проверить':'Check'}</button><button className="button secondary" disabled={checking} onClick={()=>{setAnswers({});setSubmitted(false)}}>{ru?'Повторить':'Retry'}</button></div>{submitted&&<div role="status" className="security-lab-result" data-passed={correct===task.steps.length}><strong>{correct} / {task.steps.length}</strong>{correct===task.steps.length?(ru?'Сценарий выполнен':'Scenario complete'):(ru?'Исправьте ответы':'Revise your answers')}</div>}{message&&<p role="alert">{message}</p>}</section>
}
