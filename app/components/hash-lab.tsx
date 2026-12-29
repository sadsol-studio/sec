import {useState} from "react";
import type {Locale} from "../content/course-schema";
import {hashText,compareDigest,referenceDigest} from "../practice/hash-lab";
import "./hash-lab.css";
const samples=["hello","Hello","hello\n"];
export function HashLab({locale}:{locale:Locale}){
 const ru=locale==="ru";const [index,setIndex]=useState(0);
 const [results,setResults]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 const value=samples[index];const digest=results[value];
 async function run(){setBusy(true);setError(false);try{const d=await hashText(value);setResults(r=>({...r,[value]:d}));}catch{setError(true)}finally{setBusy(false)}}
 return <section className="hash-lab">
 <h3>{ru?"Проверка целостности":"Integrity check"}</h3>
 <p>{ru?"Контрольный SHA-256":"Reference SHA-256"}</p><code>{referenceDigest}</code>
 <label>{ru?"Копия":"Copy"} <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{samples.map((v,i)=><option key={v} value={i}>{JSON.stringify(v)}</option>)}</select></label>
 <button className="button secondary" disabled={busy} onClick={()=>void run()}>{ru?"Вычислить SHA-256":"Compute SHA-256"}</button>
 {error&&<p role="alert">{ru?"Не удалось вычислить хеш.":"Unable to compute digest."}</p>}
 {digest&&<div role="status"><code>{digest}</code><p>{compareDigest(digest)?(ru?"Совпадает с эталоном":"Matches reference"):(ru?"Не совпадает":"Does not match")}</p></div>}
 <p>{ru?"Проверено":"Checked"}: {Object.keys(results).length} / 3</p>
 </section>
}
