import {useState} from 'react';
import type {LessonBlock,Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {exerciseProgress} from '../progress/data';
type Prompt=Extract<LessonBlock,{type:'theory'}>;
export function isWrittenPrompt(block:LessonBlock):block is Prompt{
 return block.type==='theory'&&['independent','independent-work','independent-practice'].includes(block.id);
}
export function WrittenPractice({prompt,lessonId,locale,state}:{prompt:Prompt;lessonId:string;locale:Locale;state:LearningState}){
 const ru=locale==='ru',id=lessonId+'-written';
 const previous=exerciseProgress(state.progress,id);
 const [draft,setDraft]=useState(previous.draft??''),[saving,setSaving]=useState(false),[message,setMessage]=useState<'saved'|'failed'|null>(null);
 async function save(){if(saving||!state.ready)return;setSaving(true);setMessage(null);try{await state.updateExercise(id,{draft});setMessage('saved')}catch{setMessage('failed')}finally{setSaving(false)}}
 return <section className="plain-panel written-practice" aria-label={prompt.heading[locale]}><h2>{prompt.heading[locale]}</h2><p>{prompt.text[locale]}</p>
 <label>{ru?'Ваше решение':'Your solution'}<textarea rows={8} maxLength={16000} value={draft} disabled={saving} onChange={e=>{setDraft(e.target.value);setMessage(null)}} placeholder={ru?'Запишите ход работы и выводы':'Record your work and conclusions'}/></label>
 <div className="security-lab-actions"><button type="button" className="button primary" disabled={!state.ready||saving} onClick={()=>void save()}>{ru?'Сохранить черновик':'Save draft'}</button>{message&&<span role="status">{message==='saved'?(ru?'Сохранено':'Saved'):(ru?'Не удалось сохранить':'Could not save')}</span>}</div>
 <details><summary>{ru?'Самопроверка':'Self-review'}</summary><ul><li>{ru?'Все требуемые материалы и решения представлены.':'All requested materials and decisions are present.'}</li><li>{ru?'Выводы опираются на условия задачи и доказательства.':'Conclusions follow the task requirements and evidence.'}</li><li>{ru?'Неизвестное отделено от подтверждённого; критерии задания соблюдены.':'Unknowns are separated from verified facts; task criteria are met.'}</li></ul></details>
 </section>
}
