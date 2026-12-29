import {useEffect,useState} from 'react';
import {loadAppliedPractice,type AppliedTask} from '../content/applied-practice.generated';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
import {gradeAppliedTask} from '../practice/applied-practice';
import './applied-practice.css';
import {recordLessonPracticeOutcome} from '../personalization/review-schedule';
type Draft={answers:Record<string,string>;checked:boolean;reviewed:boolean;revealed:boolean};
function read(task:AppliedTask,value:string|null):Draft{
 const blank={answers:{},checked:false,reviewed:false,revealed:false};
 try{const d=JSON.parse(value??'null');if(!d||typeof d!=='object')return blank;return {answers:Object.fromEntries(task.fields.filter(f=>typeof d.answers?.[f.id]==='string').map(f=>[f.id,d.answers[f.id].slice(0,f.kind==='written'?2000:300)])),checked:d.checked===true,reviewed:d.reviewed===true,revealed:d.revealed===true};}catch{return blank}
}
function AppliedTaskCard({task,locale,state,index,lessonId}:{task:AppliedTask;locale:Locale;state:LearningState;index:number;lessonId?:string}){
 const ru=locale==='ru';const prior=exerciseProgress(state.progress,task.id);
 const key='sadsol.sec.applied.v1:'+encodeURIComponent(state.accountId??'guest')+':'+task.id;
 function persistLocal(value:Draft){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
 const [draft,setDraft]=useState(()=>{try{return read(task,localStorage.getItem(key)??prior.draft)}catch{return read(task,prior.draft)}});const [busy,setBusy]=useState(false);const [error,setError]=useState(false);
 const grade=gradeAppliedTask(task,draft.answers);
 const complete=draft.checked&&grade.passed&&(!grade.hasWritten||grade.writtenPresent&&draft.reviewed);
 function change(id:string,value:string){const next={...draft,answers:{...draft.answers,[id]:value.slice(0,task.fields.find(f=>f.id===id)?.kind==='written'?2000:300)},checked:false,reviewed:false};setDraft(next);persistLocal(next);}
 async function save(check=false,overrides?:Partial<Draft>){
  if(busy||!state.ready)return;
  const next={...draft,...overrides,checked:check||overrides?.checked===true||draft.checked};
  const result=gradeAppliedTask(task,next.answers);
  if(check&&lessonId&&result.total>0)recordLessonPracticeOutcome(state.accountId,lessonId,result.passed);
  setDraft(next);persistLocal(next);setBusy(true);setError(false);
  try{
   // An objective pass is evidence from this task, not a verified free-form report.
   // Written responses are saved but are not counted as independent automatic skill evidence.
   const passed=next.checked&&result.passed&&!result.hasWritten;
   await state.updateExercise(task.id,{draft:JSON.stringify(next),revealed:prior.revealed||next.revealed,assisted:prior.assisted||(passed&&(prior.revealed||next.revealed)),independent:prior.independent||(passed&&!prior.revealed&&!next.revealed)});
  }catch{setError(true)}finally{setBusy(false)}
 }
 return <details className="applied-task"><summary><span>{index+1}. {task.title[locale]}</span><small>{task.minutes} {ru?'мин':'min'}{complete?' · ✓':''}</small></summary><div className="applied-task-body">
 <p className="applied-brief">{task.brief[locale]}</p>
 {task.fields.map(field=><div key={field.id} className="applied-input"><label htmlFor={task.id+'-'+field.id}>{field.prompt[locale]}</label>{field.kind==='written'?<textarea id={task.id+'-'+field.id} maxLength={2000} rows={4} value={draft.answers[field.id]??''} onChange={e=>change(field.id,e.target.value)} disabled={busy}/>:<input id={task.id+'-'+field.id} inputMode={field.kind==='number'?'decimal':'text'} maxLength={300} value={draft.answers[field.id]??''} onChange={e=>change(field.id,e.target.value)} disabled={busy}/>}
 {draft.checked&&field.kind!=='written'&&<p className="applied-result" data-correct={grade.results.find(r=>r.id===field.id)?.correct}>{grade.results.find(r=>r.id===field.id)?.correct?(ru?'Верно':'Correct'):(ru?'Перепроверьте':'Review')}</p>}
 {field.kind==='written'&&<details className="applied-rubric"><summary>{ru?'Критерии':'Review criteria'}</summary><p>{field.explanation[locale]}</p></details>}
 </div>)}
 <div className="applied-actions"><button className="button primary" disabled={busy||!task.fields.every(f=>f.kind==='written'||(draft.answers[f.id]??'').trim())} onClick={()=>void save(true)}>{ru?'Проверить':'Check'}</button><button className="button secondary" disabled={busy} onClick={()=>void save(false,{revealed:true})}>{ru?'Показать разбор':'Show explanation'}</button></div>
 {draft.checked&&<p className="applied-result" role="status" data-correct={grade.passed}>{grade.correct}/{grade.total} {ru?'проверяемых ответов':'checked answers'}{grade.hasWritten?(grade.writtenPresent?(ru?' · письменный вывод сохранён':' · written response saved'):(ru?' · заполните письменный вывод':' · complete written response')):''}</p>}
 {draft.revealed&&<div className="applied-solution">{task.fields.filter(f=>f.kind!=='written').map(f=><section key={f.id}><strong>{f.expected}</strong><p>{f.explanation[locale]}</p></section>)}</div>}
 {grade.hasWritten&&<label className="applied-review"><input type="checkbox" checked={draft.reviewed} disabled={!grade.writtenPresent||busy} onChange={e=>void save(false,{reviewed:e.target.checked})}/>{ru?'Сверил вывод с критериями':'Reviewed written response against criteria'}</label>}
 {error&&<p role="alert">{ru?'Не удалось сохранить. Повторите проверку.':'Could not save. Retry the check.'}</p>}
 </div></details>
}
export function AppliedPractice({tasks,locale,state,lessonId}: {tasks:AppliedTask[];locale:Locale;state:LearningState;lessonId?:string}){
 return <section className="applied-practice"><h2>{locale==='ru'?'Дополнительные практические задачи':'Additional practical tasks'}</h2><div className="applied-list">{tasks.map((task,index)=><AppliedTaskCard key={task.id+':'+(state.accountId??'guest')} task={task} locale={locale} state={state} index={index} lessonId={lessonId}/>)}</div></section>
}

export function AppliedPracticeLoader({lessonId,locale,state}:{lessonId:string;locale:Locale;state:LearningState}){
 const [tasks,setTasks]=useState<AppliedTask[]|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true;setError(false);setTasks(null);loadAppliedPractice(lessonId).then(value=>{if(active)setTasks(value)},()=>{if(active)setError(true)});return()=>{active=false}},[lessonId]);
 if(error)return <p role="alert">{locale==="ru"?"Не удалось загрузить задачи. Обновите страницу.":"Could not load tasks. Reload the page."}</p>;
 if(!tasks)return <p>{locale==="ru"?"Загрузка задач…":"Loading tasks…"}</p>;
 return <AppliedPractice tasks={tasks} locale={locale} state={state} lessonId={lessonId}/>;
}
