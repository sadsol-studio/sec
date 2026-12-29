import {useState} from 'react';
import {evaluateDnsCache,checkDnsPrediction} from '../practice/dns-cache';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
const scenarios=[
 {received:20,ttl:300,change:120,queries:[100,200,319,320,321]},
 {received:0,ttl:60,change:80,queries:[60,80,119,120]},
];
function read(raw:string|null,count:number){try{const x=JSON.parse(raw??'null');if(Array.isArray(x)&&x.length===count&&x.every(v=>v==='X'||v==='Y'||v===''))return x as string[]}catch{}return Array<string>(count).fill('')}
export function DnsCache({locale,state,context}:{locale:Locale;state:LearningState;context:string}){
 const [scenario,setScenario]=useState(0);
 return <section className="plain-panel access-matrix dns-cache"><h2>{locale==='ru'?'Время жизни DNS-записи':'DNS cache lifetime'}</h2><div className="security-lab-actions">{scenarios.map((_,i)=><button key={i} type="button" className={scenario===i?'button primary':'button secondary'} aria-pressed={scenario===i} onClick={()=>setScenario(i)}>{locale==='ru'?'Сценарий ':'Scenario '}{i+1}</button>)}</div><Scenario key={state.accountId+':'+scenario} locale={locale} state={state} context={context} index={scenario}/></section>;
}
function Scenario({locale,state,context,index}:{locale:Locale;state:LearningState;context:string;index:number}){
 const ru=locale==='ru',s=scenarios[index],expected=evaluateDnsCache(s.received,s.ttl,s.change,s.queries),id=context+'-cache-'+(index+1),previous=exerciseProgress(state.progress,id);
 const [predicted,setPredicted]=useState(()=>read(previous.draft,s.queries.length)),[checked,setChecked]=useState(Boolean(previous.draft)),[saving,setSaving]=useState(false),[error,setError]=useState(false);
 const grade=checkDnsPrediction(expected,predicted);
 async function check(){if(saving||predicted.some(x=>!x))return;setSaving(true);try{await state.updateExercise(id,{draft:JSON.stringify(predicted),revealed:previous.revealed||!grade.passed,assisted:previous.assisted||(grade.passed&&previous.revealed),independent:previous.independent||(grade.passed&&!previous.revealed)});setChecked(true)}catch{setError(true)}finally{setSaving(false)}}
 return <><p>{ru?<>При t={s.received} резолвер получил X с TTL={s.ttl} с. В момент t={s.change} авторитетный источник изменил X на Y. Модель обновляет запись при первом запросе после истечения TTL; обновлённая запись получает тот же TTL. Выберите ответы для всех запросов.</>:<>At t={s.received} the resolver received X with a TTL of {s.ttl}s. At t={s.change} the authoritative source changed X to Y. The model refreshes upon the first query at or after expiry; the new answer has the same TTL. Predict each answer.</>}</p>
 <div className="access-table-wrapper"><table><thead><tr><th>{ru?'Время, с':'Time, s'}</th><th>{ru?'Ваш ответ':'Prediction'}</th>{checked&&<><th>{ru?'Ответ модели':'Model answer'}</th><th>{ru?'Откуда':'Origin'}</th><th>{ru?'Истекает':'Expires'}</th></>}</tr></thead><tbody>{s.queries.map((t,i)=><tr key={t}><th scope="row">{t}</th><td><select aria-label={(ru?'Ответ в t=':'Answer at t=')+t} value={predicted[i]} disabled={saving} onChange={e=>{setPredicted(p=>p.map((v,j)=>j===i?e.target.value:v));setChecked(false)}}><option value="">—</option><option>X</option><option>Y</option></select></td>{checked&&<><td data-verified={String(grade.results[i].correct)}>{expected[i].answer}</td><td>{expected[i].origin==='cache'?(ru?'Кеш':'Cache'):(ru?'Источник':'Source')}</td><td>{expected[i].expires}</td></>}</tr>)}</tbody></table></div>
 <div className="security-lab-actions"><button className="button primary" disabled={saving||predicted.some(x=>!x)} onClick={()=>void check()}>{ru?'Проверить ответы':'Check answers'}</button><button className="button secondary" disabled={saving} onClick={()=>{setPredicted(Array(s.queries.length).fill(''));setChecked(false);setError(false)}}>{ru?'Сбросить':'Reset'}</button></div>
 {checked&&<div role="status" className="security-lab-result" data-passed={grade.passed}><strong>{grade.results.filter(r=>r.correct).length} / {s.queries.length}</strong> {grade.passed?(ru?'Все ответы верны':'All answers correct'):(ru?'Сверьте момент истечения кеша и обновления.':'Compare cache expiry and refresh timing.')}</div>}{error&&<p role="alert">{ru?'Не удалось сохранить результат.':'Could not save result.'}</p>}
 </>;
}
