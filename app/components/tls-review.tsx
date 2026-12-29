import type {AssessmentReporter} from "../content/assessment-reporter";
import {useState} from 'react';
import {certificateScenarios,evaluateCertificate,type CertificateCheck} from '../practice/tls-review';
import type {Locale} from '../content/course-schema';
import './tls-review.css';
const checks:CertificateCheck[]=['name','validity','trust'];
export function TlsReview({locale,onAssess}:{locale:Locale;onAssess?:AssessmentReporter}){
 const ru=locale==='ru'; const [index,setIndex]=useState(0),[answers,setAnswers]=useState<CertificateCheck[]>([]),[decision,setDecision]=useState(''),[submitted,setSubmitted]=useState(false);
 const example=certificateScenarios[index],evaluation=evaluateCertificate(example);
 const labels={name:ru?'Имя узла не совпадает':'Hostname mismatch',validity:ru?'Срок действия не подходит':'Validity period mismatch',trust:ru?'Цепочка доверия не подтверждена':'Chain trust is not established'};
 const correct=decision===(evaluation.passed?'accept':'stop')&&checks.every(k=>answers.includes(k)===evaluation.failed.includes(k));
 return <section className="plain-panel tls-review"><h2>{ru?'Проверка сертификата':'Certificate review'}</h2><p>{ru?'Изучите четыре условные записи. Для каждой определите, выполнены ли требования к имени, сроку и цепочке доверия.':'Inspect four fictional records. For each, determine whether the name, validity and trust requirements are met.'}</p>
 <div className="tls-tabs">{certificateScenarios.map((x,i)=><button key={x.id} className="button secondary" aria-pressed={index===i} onClick={()=>{setIndex(i);setAnswers([]);setDecision('');setSubmitted(false)}}>{ru?'Запись':'Record'} {i+1}</button>)}</div>
 <dl className="tls-fields">{[[ru?'Запрошенное имя':'Requested name',example.requested],[ru?'Имена в сертификате':'Certificate names',example.names.join(', ')],[ru?'Дата проверки':'Review date',example.today],[ru?'Период действия':'Validity period',example.notBefore+' – '+example.notAfter],[ru?'Проверка цепочки':'Chain result',example.trusted?(ru?'Подтверждена':'Trusted'):(ru?'Не подтверждена':'Not trusted')]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <fieldset><legend>{ru?'Отметьте обнаруженные несоответствия':'Select the failed checks'}</legend>{checks.map(k=><label key={k}><input type="checkbox" checked={answers.includes(k)} onChange={()=>{setAnswers(a=>a.includes(k)?a.filter(x=>x!==k):[...a,k]);setSubmitted(false)}}/>{labels[k]}</label>)}</fieldset>
 <label className="tls-decision">{ru?'Решение':'Decision'}<select aria-label={ru?"Решение":"Decision"} value={decision} onChange={e=>{setDecision(e.target.value);setSubmitted(false)}}><option value="">{ru?'Выберите решение':'Choose a decision'}</option><option value="accept">{ru?'Требования выполнены':'Requirements met'}</option><option value="stop">{ru?'Остановить соединение и передать на исправление':'Stop connection and request correction'}</option></select></label>
 <button className="button primary" disabled={!decision} onClick={()=>{setSubmitted(true);onAssess?.("cert-"+(index+1),correct?"pass":"fail")}}>{ru?'Проверить решение':'Check decision'}</button>
 {submitted&&<div role="status" className="security-lab-result" data-passed={correct}><strong>{correct?(ru?'Верно':'Correct'):(ru?'Пересмотрите решение':'Review your decision')}</strong><p>{evaluation.passed?(ru?'На предоставленных данных все три требования выполнены.':'All three requirements pass on the supplied evidence.'):evaluation.failed.map(k=>labels[k]).join(' · ')}</p></div>}</section>
}
