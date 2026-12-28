import { useState } from "react";
import type { Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";

export function ProjectReflection({ id, locale, state }: { id: string; locale: Locale; state: LearningState }) {
  const ru=locale==="ru";
  const saved=state.progress.submissions[id];
  const [reflection,setReflection]=useState(saved?.reflection??"");
  const [link,setLink]=useState(saved?.link??"");
  const [completed,setCompleted]=useState(saved?.completed??false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  return <section className="reader-section">
    <h2>{ru?"Отчёт о локальном проекте":"Local project reflection"}</h2>
    <p>{ru?"Объясните, что получилось, какие метрики использовали и что можно улучшить. Сведения остаются в вашем прогрессе; самостоятельная отметка не является автоматическим зачётом. Не вставляйте ключи, пароли или конфиденциальные данные.":"Explain what you built, how you evaluated it and what could be improved. This stays in your progress. A self-report does not confer automatic verification. Do not paste secrets or confidential data."}</p>
    <form className="study-form" onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage("");try{
      await state.saveProjectSubmission(id,{reflection:reflection.trim(),link:link.trim()||null,completed});
      setMessage(ru?"Отчёт о проекте сохранён":"Project reflection saved");
    }catch{setMessage(ru?"Не удалось сохранить отчёт. Используйте публичную HTTPS-ссылку или оставьте поле пустым.":"Could not save the reflection. Use an HTTPS link or leave it blank.");}finally{setBusy(false);}}}>
      <label htmlFor="project-notes">{ru?"Отчёт о проекте":"Project notes"}</label>
      <textarea id="project-notes" rows={6} maxLength={4000} value={reflection} onChange={e=>setReflection(e.target.value)} disabled={!state.ready||busy}/>
      <label htmlFor="project-link">{ru?"Ссылка на проект":"Project link"}</label>
      <input id="project-link" type="url" placeholder="https://" maxLength={500} value={link} onChange={e=>setLink(e.target.value)} disabled={!state.ready||busy}/>
      <label className="answer"><input type="checkbox" checked={completed} onChange={e=>setCompleted(e.target.checked)} disabled={!state.ready||busy}/>{ru?"Отметить локальную работу завершённой":"Mark local work complete"}</label>
      <button type="submit" className="button secondary" disabled={!state.ready||busy}>{ru?"Сохранить отчёт":"Save project reflection"}</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}
