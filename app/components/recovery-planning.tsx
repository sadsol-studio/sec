import {useState} from 'react';
import {recoveryScenarios,gradeRecovery} from '../practice/recovery-planning';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
function read(raw:string|null){try{const x=JSON.parse(raw??'null');if(Array.isArray(x)&&x.length===4&&x.every(v=>typeof v==='string'))return x as string[]}catch{}return ['','','','']}
export function RecoveryPlanning({locale,state,context}:{locale:Locale;state:LearningState;context:string}){
 const ru=locale==='ru',[index,setIndex]=useState(0);
 return <section className="plain-panel access-matrix recovery-planning"><h2>{ru?'План восстановления':'Recovery planning'}</h2><div className="security-lab-actions">{recoveryScenarios.map((_,i)=><button key={i} className={i===index?'button primary':'button secondary'} aria-pressed={i===index} onClick={()=>setIndex(i)}>{ru?'Сценарий ':'Scenario '}{i+1}</button>)}</div><RecoveryTask key={index} index={index} state={state} locale={locale} context={context}/></section>
}
function RecoveryTask({locale,state,context,index}:{locale:Locale;state:LearningState;context:string;index:number}){
 const ru=locale==='ru',s=recoveryScenarios[index],id=context+'-recovery-'+(index+1),previous=exerciseProgress(state.progress,id);
 const [answer,setAnswer]=useState(()=>read(previous.draft)),[checked,setChecked]=useState(Boolean(previous.draft)),[saving,setSaving]=useState(false),[error,setError]=useState(false);
 const grade=gradeRecovery(index,answer);
 const labels=[ru?'Потеря данных, мин':'Data loss, min',ru?'Время восстановления, мин':'Recovery time, min',ru?'RPO соблюдён?':'RPO met?',ru?'RTO соблюдён?':'RTO met?'];
 const display=(v:string)=>v==='unknown'?(ru?'Неизвестно':'Unknown'):v==='yes'?(ru?'Да':'Yes'):v==='no'?(ru?'Нет':'No'):v;
 function change(i:number,v:string){setAnswer(a=>a.map((x,j)=>j===i?v:x));setChecked(false)}
 async function check(){if(saving||answer.some(x=>!x.trim()))return;setSaving(true);setError(false);try{await state.updateExercise(id,{draft:JSON.stringify(answer),revealed:previous.revealed||!grade.passed,assisted:previous.assisted||(grade.passed&&previous.revealed),independent:previous.independent||(grade.passed&&!previous.revealed)});setChecked(true)}catch{setError(true)}finally{setSaving(false)}}
 return <><p>{ru?'Сбой произошёл на минуте':'Outage at minute'} <strong>{s.outage}</strong>. RPO ≤ {s.rpo} {ru?'мин':'min'}, RTO ≤ {s.rto} {ru?'мин':'min'}.</p>
 <div className="access-table-wrapper"><table><thead><tr><th>{ru?'Точка данных (минута)':'Data point (minute)'}</th><th>{ru?'Проверена':'Verified'}</th></tr></thead><tbody>{s.points.map(p=><tr key={p.minute}><th scope="row">{p.minute}</th><td>{p.verified?(ru?'Да':'Yes'):(ru?'Нет':'No')}</td></tr>)}</tbody></table></div>
 <div className="access-table-wrapper"><table><thead><tr><th>{ru?'Последовательный этап':'Sequential stage'}</th><th>{ru?'Длительность, мин':'Duration, min'}</th></tr></thead><tbody>{s.stages.map((n,i)=><tr key={i}><th scope="row">{(ru?['Обнаружение','Восстановление','Проверка данных','Проверка сервиса']:['Detection','Restore','Data verification','Service verification'])[i]}</th><td>{n??(ru?'Неизвестно':'Unknown')}</td></tr>)}</tbody></table></div>
 <div className="access-table-wrapper"><table><thead><tr><th>{ru?'Оценка':'Assessment'}</th><th>{ru?'Ваш ответ':'Your answer'}</th>{checked&&<th>{ru?'Ожидаемый результат':'Expected'}</th>}</tr></thead><tbody>{labels.map((l,i)=><tr key={i}><th scope="row">{l}</th><td>{i<2?<><input aria-label={l} type="text" value={answer[i]==='unknown'?'':answer[i]} disabled={saving||answer[i]==='unknown'} onChange={e=>change(i,e.target.value)} inputMode="numeric"/><label><input type="checkbox" aria-label={l+' '+display('unknown')} checked={answer[i]==='unknown'} disabled={saving} onChange={e=>change(i,e.target.checked?'unknown':'')}/>{display('unknown')}</label></>:<select aria-label={l} value={answer[i]} disabled={saving} onChange={e=>change(i,e.target.value)}><option value="">—</option>{['yes','no','unknown'].map(v=><option key={v} value={v}>{display(v)}</option>)}</select>}</td>{checked&&<td data-verified={String(grade.checks[i])}>{display(grade.expected[i])}</td>}</tr>)}</tbody></table></div>
 <div className="security-lab-actions"><button className="button primary" disabled={saving||answer.some(x=>!x.trim())} onClick={()=>void check()}>{ru?'Проверить план':'Check plan'}</button><button className="button secondary" disabled={saving} onClick={()=>{setAnswer(['','','','']);setChecked(false);setError(false)}}>{ru?'Сбросить':'Reset'}</button></div>
 {checked&&<div className="security-lab-result" role="status" data-passed={grade.passed}><strong>{grade.score} / 4</strong> {grade.passed?(ru?'Оценка подтверждена':'Assessment verified'):(ru?'Сверьте восстановимую точку и длительность всех этапов.':'Compare the recoverable point and all stage durations.')}</div>}{error&&<p role="alert">{ru?'Не удалось сохранить результат.':'Could not save result.'}</p>}
 </>
}
