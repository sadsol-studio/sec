import {useState} from 'react';
import {gradeRiskRegister,trainingRisks,type RiskAnswer,type Scale} from '../practice/risk-register';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
const fields=['likelihood','impact','priority'] as const;
type Field=typeof fields[number];
const decode=(v:string)=>v==='unknown'?null:v===''?undefined:Number(v);
function read(raw:string|null){try{const d=JSON.parse(raw??'{}');const result:Record<string,Partial<RiskAnswer>>={};for(const {id} of trainingRisks){const x=d[id];if(x&&typeof x==='object')result[id]=Object.fromEntries(fields.flatMap(k=>x[k]===null||(Number.isInteger(x[k])&&x[k]>=1&&x[k]<=(k==='priority'?9:3))?[[k,x[k]]]:[]));}return result}catch{return {}}}
export function RiskRegister({locale,state,context}:{locale:Locale;state:LearningState;context:string}){
 const ru=locale==='ru',id=context+'-lab',previous=exerciseProgress(state.progress,id);
 const [answers,setAnswers]=useState<Record<string,Partial<RiskAnswer>>>(()=>read(previous.draft)),[checked,setChecked]=useState(Boolean(previous.draft)),[saving,setSaving]=useState(false),[error,setError]=useState(false);
 const names={R1:ru?'Заявки':'Submissions',R2:ru?'Каталог':'Catalog',R3:ru?'Оплаты':'Payments'};
 const labels={likelihood:ru?'Вероятность':'Likelihood',impact:ru?'Воздействие':'Impact',priority:ru?'Приоритет':'Priority'};
 const grade=gradeRiskRegister(answers);
 const complete=trainingRisks.every(r=>fields.every(f=>answers[r.id]?.[f]!==undefined));
 function change(r:string,field:Field,v:string){setAnswers(a=>({...a,[r]:{...a[r],[field]:decode(v)}}));setChecked(false);setError(false)}
 async function verify(){if(!complete||saving)return;setSaving(true);try{await state.updateExercise(id,{draft:JSON.stringify(answers),revealed:previous.revealed||!grade.passed,assisted:previous.assisted||(grade.passed&&previous.revealed),independent:previous.independent||(grade.passed&&!previous.revealed)});setChecked(true)}catch{setError(true)}finally{setSaving(false)}}
 const display=(a:Scale|number|undefined)=>a===undefined?'':a===null?'unknown':String(a);
 return <section className="plain-panel access-matrix risk-register"><h2>{ru?'Учебный реестр рисков':'Training risk register'}</h2>
 <p>{ru?'R1: повторяющиеся отказы хранилища заявок (3), возможна потеря критичных данных (3). R2: периодические перебои каталога (2), незначительное влияние (1). R3: потеря данных оплат критична (3), вероятность не установлена. Перенесите оценки, рассчитайте L × I; для неизвестного значения не вычисляйте число.':'R1: repeated submission storage outages (3), critical data loss (3). R2: occasional catalog outage (2), minor impact (1). R3: payment data loss is critical (3), likelihood not established. Record assessments, calculate L × I; do not calculate a priority for unknown values.'}</p>
 <div className="access-table-wrapper"><table><thead><tr><th>{ru?'Риск':'Risk'}</th>{fields.map(f=><th key={f}>{labels[f]}</th>)}</tr></thead><tbody>{trainingRisks.map(r=><tr key={r.id}><th scope="row">{r.id} · {names[r.id]}</th>{fields.map(f=><td key={f}><select aria-label={r.id+' '+labels[f]} value={display(answers[r.id]?.[f])} disabled={saving} onChange={e=>change(r.id,f,e.target.value)}><option value="">—</option>{(f==='priority'?[1,2,3,4,6,9]:[1,2,3]).map(n=><option key={n} value={n}>{n}</option>)}<option value="unknown">{ru?'Неизвестно':'Unknown'}</option></select></td>)}</tr>)}</tbody></table></div>
 <div className="security-lab-actions"><button className="button primary" disabled={!complete||saving} onClick={()=>void verify()}>{ru?'Проверить реестр':'Check register'}</button><button className="button secondary" disabled={saving} onClick={()=>{setAnswers({});setChecked(false)}}>{ru?'Сбросить':'Reset'}</button></div>
 {checked&&<div role="status" className="security-lab-result" data-passed={grade.passed}><strong>{grade.score} / 9</strong><ul>{grade.results.map(x=><li key={x.id}>{x.id}: {fields.filter(f=>!x[f]).map(f=>labels[f]).join(', ')||(ru?'Верно':'Correct')}</li>)}</ul></div>}{error&&<p role="alert">{ru?'Не удалось сохранить результат.':'Could not save result.'}</p>}</section>
}
