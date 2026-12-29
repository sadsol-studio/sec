import {useState} from 'react';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
import {gradeContainerPolicy,policyStarter} from '../practice/container-policy';
export function ContainerPolicy({locale,state,context}:{locale:Locale;state:LearningState;context:string}){
 const ru=locale==='ru',id=context+'-lab',previous=exerciseProgress(state.progress,id);
 const [draft,setDraft]=useState(previous.draft??JSON.stringify(policyStarter,null,2)),[checked,setChecked]=useState(Boolean(previous.draft)),[saving,setSaving]=useState(false),[error,setError]=useState(false);
 let parsed:unknown=null,syntax=true;try{parsed=JSON.parse(draft)}catch{syntax=false}
 const report=gradeContainerPolicy(parsed);
 const pass=syntax&&report.passed;
 async function check(){if(saving)return;setSaving(true);try{await state.updateExercise(id,{draft,revealed:previous.revealed||!pass,assisted:previous.assisted||(pass&&previous.revealed),independent:previous.independent||(pass&&!previous.revealed)});setChecked(true);setError(false)}catch{setError(true)}finally{setSaving(false)}}
 const status={pass:ru?'Пройдено':'Pass',fail:ru?'Нарушение':'Fail',unknown:ru?'Не проверено':'Unknown'};
 return <section className="plain-panel written-practice container-policy"><h2>{ru?'Редактор защитной конфигурации':'Workload protective configuration editor'}</h2>
 <p>{ru?'Исправьте JSON для двух контейнеров web и metrics. Локальная политика требует для каждого securityContext: runAsNonRoot=true, allowPrivilegeEscalation=false, privileged=false, readOnlyRootFilesystem=true; resources.limits.memory — положительное целое количество Mi. Проверка оценивает только эти пять требований, а не полный стандарт Kubernetes.':'Correct the JSON for both web and metrics containers. The local policy requires securityContext: runAsNonRoot=true, allowPrivilegeEscalation=false, privileged=false, readOnlyRootFilesystem=true; resources.limits.memory must be a positive integer in Mi. The check evaluates these five requirements, not the entire Kubernetes standard.'}</p>
 <label>{ru?'Конфигурация Pod (JSON)':'Pod configuration (JSON)'}<textarea aria-label={ru?'Конфигурация Pod (JSON)':'Pod configuration (JSON)'} spellCheck={false} rows={16} maxLength={16000} disabled={saving} value={draft} onChange={e=>{setDraft(e.target.value);setChecked(false)}}/></label>
 <div className="security-lab-actions"><button className="button primary" disabled={saving} onClick={()=>void check()}>{ru?'Проверить конфигурацию':'Check configuration'}</button><button className="button secondary" disabled={saving} onClick={()=>{setDraft(JSON.stringify(policyStarter,null,2));setChecked(false)}}>{ru?'Сбросить':'Reset'}</button></div>
 {checked&&<div role="status" className="security-lab-result" data-passed={pass}>{syntax&&report.valid?<><strong>{report.checks.filter(c=>c.status==='pass').length} / 10</strong> {pass?(ru?'Условия выполнены':'Requirements met'):(ru?'Конфигурация не соответствует политике':'Configuration fails policy')}<ul>{report.checks.map(c=><li key={c.container+':'+c.field}>{c.container} · {c.field}: {status[c.status]}</li>)}</ul></>:syntax?(ru?'Нужен Pod с двумя заданными контейнерами.':'Expected a Pod with the two specified containers.'):(ru?'Проверьте синтаксис JSON.':'Check JSON syntax.')}</div>}{error&&<p role="alert">{ru?'Не удалось сохранить результат.':'Could not save result.'}</p>}</section>;
}
