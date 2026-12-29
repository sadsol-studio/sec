import {useState} from 'react';
import {traceCode,gradeShellTrace,type TraceId} from '../practice/shell-trace';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
function read(raw:string|null){try{const x=JSON.parse(raw??'null');if(Array.isArray(x)&&x.length===2&&x.every(v=>typeof v==='string'))return x as string[]}catch{}return ['','']}
export function ShellTrace({locale,state,context,task}:{locale:Locale;state:LearningState;context:string;task:TraceId}){
 const ru=locale==='ru',id=context+'-lab',previous=exerciseProgress(state.progress,id);
 const [answer,setAnswer]=useState(()=>read(previous.draft)),[checked,setChecked]=useState(Boolean(previous.draft)),[saving,setSaving]=useState(false),[error,setError]=useState(false);
 const grade=gradeShellTrace(task,answer);
 async function check(){if(saving||answer.some(x=>!x.length))return;setSaving(true);setError(false);try{await state.updateExercise(id,{draft:JSON.stringify(answer),revealed:previous.revealed||!grade.passed,assisted:previous.assisted||(grade.passed&&previous.revealed),independent:previous.independent||(grade.passed&&!previous.revealed)});setChecked(true)}catch{setError(true)}finally{setSaving(false)}}
 return <section className="plain-panel written-practice shell-trace"><h2>{ru?'Разбор вывода Bash':'Trace Bash output'}</h2><p>{ru?'Предскажите точный вывод двух вариантов: строки, пробелы и порядок.':'Predict exact output for two variants: lines, spaces, and order.'}</p>
 {[0,1].map(i=><div className="plain-panel" key={i}><h3>{ru?'Вариант ':'Variant '}{i+1}</h3><pre><code>{traceCode(task,i)}</code></pre><label>{ru?'Вывод ':'Output '}{i+1}<textarea aria-label={(ru?'Вывод ':'Output ')+(i+1)} value={answer[i]} rows={4} spellCheck={false} disabled={saving} onChange={e=>{setAnswer(a=>a.map((v,j)=>j===i?e.target.value:v));setChecked(false)}}/></label>{checked&&<div data-verified={String(grade.rows[i].correct)}><strong>{grade.rows[i].correct?(ru?'Верно':'Correct'):(ru?'Ожидаемый вывод':'Expected output')}</strong><pre><code>{grade.rows[i].expected}</code></pre></div>}</div>)}
 <div className="security-lab-actions"><button className="button primary" disabled={saving||answer.some(x=>!x.length)} onClick={()=>void check()}>{ru?'Проверить вывод':'Check output'}</button><button className="button secondary" disabled={saving} onClick={()=>{setAnswer(['','']);setChecked(false);setError(false)}}>{ru?'Сбросить':'Reset'}</button></div>
 {checked&&<div role="status" className="security-lab-result" data-passed={grade.passed}><strong>{grade.score} / 2</strong> {grade.passed?(ru?'Оба вывода верны':'Both outputs correct'):(ru?'Сравните вывод и проследите команды по строкам.':'Compare output and trace the commands line by line.')}</div>}{error&&<p role="alert">{ru?'Не удалось сохранить результат.':'Could not save result.'}</p>}
 </section>
}
