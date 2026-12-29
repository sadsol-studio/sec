import {useEffect,useRef,useState,lazy,Suspense} from "react";
import type {Locale} from "../content/course-schema";
import type {LearningState} from "../learning-state";
import {loadPracticumVerifier} from "../content/practicum-verifiers";
import {evaluateReport,parsePredictionCsv,makeNotebook,verifierPassed,type LocalVerifier,type RuleResult,type Verifier} from "../practice/practicum-verifier";
import {gradeAppliedTask} from "../practice/applied-practice";
import {exerciseProgress} from "../progress/data";
import {recordLessonPracticeOutcome} from "../personalization/review-schedule";
import "./practicum-verifier.css";
const PythonExercise=lazy(()=>import("../practice/exercise").then(x=>({default:x.PythonExercise})));
function download(filename:string,data:unknown){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function LocalCheck({v,locale,state}:{v:LocalVerifier;locale:Locale;state:LearningState}){
 const ru=locale==="ru",id=v.lessonId+"-final";
 const [report,setReport]=useState<unknown>(null),[csv,setCsv]=useState<ReturnType<typeof parsePredictionCsv>|null>(null),[checks,setChecks]=useState<RuleResult[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const active=useRef(true);useEffect(()=>{active.current=true;return()=>{active.current=false}},[]);
 async function read(file:File,kind:"json"|"csv"){setError("");setChecks([]);if(kind==="json")setReport(null);else setCsv(null);try{if(file.size>4_000_000)throw Error();const text=await file.text();if(!active.current)return;if(kind==="json"){const parsed=JSON.parse(text);evaluateReport(v,parsed);setReport(parsed);}else if(v.csv)setCsv(parsePredictionCsv(text,v.csv));}catch{if(active.current)setError(ru?"Некорректный файл результата.":"Invalid result file.");}}
 async function verify(){
  if(!report||v.csv&&!csv||busy)return;
  setBusy(true);setError("");
  try{
   const result=evaluateReport(v,report);
   if(v.csv&&csv){
    const raw=report as {results:Record<string,unknown>;evidence:Record<string,unknown>};
    const rule=v.rules.find(r=>("metric" in r&&r.metric===v.csv!.ruleId));
    const score=raw.results[v.csv.ruleId];
    const equal=typeof score==="number"&&Math.abs(score-csv.metric)<=Math.max(1e-6,Math.abs(score)*1e-12);
    let consistent=equal;
    if(rule&&(rule.kind==="mse"||rule.kind==="accuracy")){
     const a=raw.evidence[rule.actual],b=raw.evidence[rule.predicted];
     const match=(x:unknown,y:unknown)=>typeof x==="number"&&typeof y==="number"?Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(x)):String(x)===String(y);
     const ids=raw.evidence.test_ids;
     consistent=equal&&Array.isArray(a)&&Array.isArray(b)&&a.length===csv.actual.length&&b.length===csv.predictions.length&&a.every((x,i)=>match(x,csv.actual[i]))&&b.every((x,i)=>match(x,csv.predictions[i]))&&(!Array.isArray(ids)||ids.length===csv.ids.length&&ids.every((x,i)=>String(x)===csv.ids[i]));
    }
    result.push({id:"csv-result",label:{ru:"CSV: метрика пересчитана",en:"CSV metric recalculated"},passed:consistent,actual:String(csv.metric)});
   }
   setChecks(result);
   const passed=result.every(x=>x.passed);
   recordLessonPracticeOutcome(state.accountId,v.lessonId,passed);
   if(passed)await state.updateExercise(id,{independent:true,draft:JSON.stringify(result)});
  }catch{setError(ru?"Не удалось проверить или сохранить результат.":"Could not validate or save the result.");}finally{setBusy(false);}
 }
 return <>
  <div className="practicum-actions"><button className="button primary" onClick={()=>download(v.lessonId+".ipynb",makeNotebook(v,locale))}>{ru?"Скачать ноутбук с проверкой":"Download notebook with checks"}</button><a className="button secondary" href="https://colab.research.google.com/" target="_blank" rel="noreferrer">Colab ↗</a></div>
  <ol className="practicum-steps"><li>{ru?"Реализуйте решение в ноутбуке.":"Implement the solution in the notebook."}</li><li>{ru?"Запустите проверочную ячейку.":"Run the validation cell."}</li><li>{ru?"Загрузите сформированные файлы результата.":"Upload the generated result files."}</li></ol>
  <label className="practicum-upload">{ru?"Результат проверки (JSON)":"Validation result (JSON)"}<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f,"json");}}/></label>
  {v.csv&&<label className="practicum-upload">{ru?"Предсказания (CSV)":"Predictions (CSV)"}<input type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f,"csv");}}/><small>{[v.csv.idColumn,v.csv.actualColumn,v.csv.predictedColumn].join(", ")}</small></label>}
  <button className="button primary" disabled={!state.ready||!report||!!v.csv&&!csv||busy} onClick={()=>void verify()}>{ru?"Проверить итог практикума":"Check practicum result"}</button>
  {error&&<p role="alert">{error}</p>}
  {!!checks.length&&<ul className="practicum-results" role="status">{checks.map(c=><li key={c.id} data-outcome={c.passed?"pass":"fail"}>{c.passed?"✓":"×"} {c.label[locale]} {c.actual!==undefined&&<small>{c.actual}</small>}</li>)}</ul>}
 </>;
}
function CaseCheck({v,locale,state,prerequisites}:{v:Extract<Verifier,{mode:"case"}>;locale:Locale;state:LearningState;prerequisites:boolean}){
 const ru=locale==="ru",saved=exerciseProgress(state.progress,v.task.id);
 const [answers,setAnswers]=useState<Record<string,string>>(()=>{try{return JSON.parse(saved.draft??"{}").answers??{}}catch{return{}}});
 const [grade,setGrade]=useState<ReturnType<typeof gradeAppliedTask>|null>(null),[reviewed,setReviewed]=useState(false),[error,setError]=useState(false);
 async function check(){const result=gradeAppliedTask(v.task,answers);setGrade(result);recordLessonPracticeOutcome(state.accountId,v.lessonId,result.passed);try{await state.updateExercise(v.task.id,{draft:JSON.stringify({answers}),independent:prerequisites&&result.passed&&result.writtenPresent&&(!result.hasWritten||reviewed)});setError(false)}catch{setError(true)}}
 return <><p>{v.task.brief[locale]}</p>{v.task.fields.map(f=><label className="practicum-upload" key={f.id}>{f.prompt[locale]}{f.kind==="written"?<textarea maxLength={2000} value={answers[f.id]??""} onChange={e=>{setAnswers({...answers,[f.id]:e.target.value});setGrade(null);setReviewed(false)}}/>:<input maxLength={300} value={answers[f.id]??""} onChange={e=>{setAnswers({...answers,[f.id]:e.target.value});setGrade(null)}}/>}{grade&&f.kind!=="written"&&<small>{grade.results.find(x=>x.id===f.id)?.correct?"✓":"×"}</small>}{f.kind==="written"&&<small>{f.explanation[locale]}</small>}</label>)}{v.task.fields.some(f=>f.kind==="written")&&<label><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>{ru?"Проверил письменный отчёт по критериям":"Reviewed written report against the rubric"}</label>}
 {!prerequisites&&<p>{ru?"Сначала выполните основную работу в лаборатории.":"Complete the main lab first."}</p>}
 <button className="button primary" disabled={!state.ready||!prerequisites} onClick={()=>void check()}>{ru?"Проверить итог":"Check final result"}</button>
 {grade&&<p role="status">{grade.correct}/{grade.total} {ru?"проверок":"checks"}{grade.hasWritten&&!grade.writtenPresent&&(ru?" · Допишите отчёт":" · Complete report")}</p>}{error&&<p role="alert">{ru?"Не сохранено":"Not saved"}</p>}
 </>;
}
export function PracticumVerifier({courseId,lessonId,locale,state,prerequisites=true}:{courseId:string;lessonId:string;locale:Locale;state:LearningState;prerequisites?:boolean}){
 const [v,setV]=useState<Verifier|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{let live=true;setV(null);setFailed(false);loadPracticumVerifier(courseId).then(x=>{if(live){setV(x);setFailed(!x)}},()=>{if(live)setFailed(true)});return()=>{live=false}},[courseId]);
 const ru=locale==="ru";const passed=verifierPassed(exerciseProgress(state.progress,lessonId+"-final"));
 return <section className="practicum-verifier" aria-label={ru?"Итоговая проверка практикума":"Final practicum assessment"}><div className="practicum-head"><h2>{ru?"Итоговая проверка практикума":"Final practicum assessment"}</h2><span>{passed?(ru?"✓ Пройдено":"✓ Passed"):(ru?"Не пройдено":"Not passed")}</span></div>
 {failed?<p role="alert">{ru?"Не удалось загрузить проверку.":"Could not load assessment."}</p>:!v?<p>{ru?"Загрузка…":"Loading…"}</p>:<>
 <p>{v.instructions[locale]}</p>
 {v.mode==="browser"?<Suspense fallback={null}><PythonExercise alternate exercise={v.exercise} locale={locale} state={state} onOutcome={correct=>recordLessonPracticeOutcome(state.accountId,lessonId,correct)}/></Suspense>:v.mode==="local"?<LocalCheck key={v.lessonId+state.accountId} v={v} locale={locale} state={state}/>:<CaseCheck key={v.lessonId+state.accountId} v={v} locale={locale} state={state} prerequisites={prerequisites}/>}
 </>}
 </section>
}
