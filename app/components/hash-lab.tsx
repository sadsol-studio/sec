import type {AssessmentReporter} from "../content/assessment-reporter";
import {useState} from "react";
import type {Locale} from "../content/course-schema";
import {hashText,compareDigest,referenceDigest} from "../practice/hash-lab";
import "./hash-lab.css";
const samples=["hello","Hello","hello\n"];
export function HashLab({locale,onAssess}:{locale:Locale;onAssess?:AssessmentReporter}){
 const ru=locale==="ru";const [index,setIndex]=useState(0);
 const [results,setResults]=useState<Record<string,string>>({});
 const [predicted,setPredicted]=useState<Record<number,string>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 const value=samples[index];const digest=results[value];
 async function run(){setBusy(true);setError(false);try{const d=await hashText(value);setResults(r=>({...r,[value]:d}));if(onAssess){const guess=predicted[index];onAssess("hash-"+(index+1),!guess?"reveal":guess===(compareDigest(d)?"match":"different")?"pass":"fail")}}catch{setError(true)}finally{setBusy(false)}}
 return <section className="hash-lab">
 <h3>{ru?"Проверка целостности":"Integrity check"}</h3>
 <p>{ru?"Контрольный SHA-256":"Reference SHA-256"}</p><code>{referenceDigest}</code>
 <label>{ru?"Копия":"Copy"} <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{samples.map((v,i)=><option key={v} value={i}>{JSON.stringify(v)}</option>)}</select></label>
 {onAssess&&<label>{ru?"Прогноз совпадения":"Match prediction"}<select aria-label={ru?"Прогноз совпадения":"Match prediction"} value={predicted[index]??""} disabled={busy} onChange={e=>setPredicted(p=>({...p,[index]:e.target.value}))}><option value="">{ru?"Выберите":"Choose"}</option><option value="match">{ru?"Совпадает":"Matches"}</option><option value="different">{ru?"Не совпадает":"Different"}</option></select></label>}
 <button className="button secondary" disabled={busy} onClick={()=>void run()}>{ru?"Вычислить SHA-256":"Compute SHA-256"}</button>
 {error&&<p role="alert">{ru?"Не удалось вычислить хеш.":"Unable to compute digest."}</p>}
 {digest&&<div role="status"><code>{digest}</code><p>{compareDigest(digest)?(ru?"Совпадает с эталоном":"Matches reference"):(ru?"Не совпадает":"Does not match")}</p></div>}
 <p>{ru?"Проверено":"Checked"}: {Object.keys(results).length} / 3</p>
 </section>
}
