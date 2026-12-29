import { QuizPromptCode } from "../components/quiz-prompt-code";
import {useEffect,useId,useRef,useState} from "react";
import {Link,useSearchParams} from "react-router";
import {catalog,catalogLessonPath} from "../content/catalog";
import type {Locale} from "../content/course-schema";
import type {LearningState} from "../learning-state";
import {
  addReviewCard,applyReviewOutcome,dueReviewCards,emptyReviewSchedule,MAX_REVIEW_BYTES,answerMatches,weakReviewTopics,reviewQuestionsForCourse,
  mergeReviewSchedules,parseReviewSchedule,questionForReview,readLocalReviewSchedule,reviewQuestionsForLesson,
  reviewStorageKey,REVIEW_UPDATED_EVENT,seedReviewSchedule,writeLocalReviewSchedule,
  type ReviewOutcome,type ReviewRecord,type ReviewSchedule
} from "./review-schedule";
import "./review-lab.css";

type Snapshot={key:string;schedule:ReviewSchedule;storage:"persistent"|"memory"};
type Feedback={outcome:ReviewOutcome;record:ReviewRecord;advanced:boolean};
const day=86_400_000;
function dateLabel(date:number,locale:Locale){return new Intl.DateTimeFormat(locale==="ru"?"ru-RU":"en-US",{dateStyle:"medium",timeStyle:"short"}).format(date);}
function dayLabel(n:number,locale:Locale){
  if(locale==="en")return `${n} ${n===1?"day":"days"}`;
  return `${n} ${n===1?"день":n===3?"дня":"дней"}`;
}
export function ReviewLab({locale,state}:{locale:Locale,state:LearningState}){
  const ru=locale==="ru";
  const t=(en:string,rus:string)=>ru?rus:en;
  const key=reviewStorageKey(state.accountId);
  const formId=useId();
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [now,setNow]=useState(0);
  const [active,setActive]=useState<string|null>(null);
  const [selected,setSelected]=useState<number|null>(null);
  const [typed,setTyped]=useState("");
  const [filter,setFilter]=useState<"all"|"problem"|"term">("all");
  const [courseMode,setCourseMode]=useState(false);
  const [revealed,setRevealed]=useState(false);
  const [feedback,setFeedback]=useState<Feedback|null>(null);
  const [notice,setNotice]=useState("");
  const [params]=useSearchParams();
  const initialCourse=catalog.find(c=>c.id===params.get("course"))??catalog[0];
  const [courseId,setCourseId]=useState(initialCourse.id);
  const [lessonId,setLessonId]=useState(initialCourse.lessons[0].id);
  const [manualQuestion,setManualQuestion]=useState(`quiz:${initialCourse.lessons[0].id}`);
  const [manualOpen,setManualOpen]=useState(false);
  const submissionLock=useRef(false);
  const fileRef=useRef<HTMLInputElement>(null);
  const activeSnapshot=snapshot?.key===key?snapshot:null;
  const schedule=activeSnapshot?.schedule??emptyReviewSchedule;
  const ready=Boolean(state.ready&&activeSnapshot);
  const dueCards=dueReviewCards(schedule,now);
  const upcoming=schedule.records.filter(r=>r.dueAt>now).sort((a,b)=>a.dueAt-b.dueAt);
  const current=ready&&active?schedule.records.find(r=>r.id===active):undefined;
  const question=current?questionForReview(current.id):undefined;
  const selectedCourse=catalog.find(c=>c.id===courseId)??catalog[0];
  const manualQuestions=reviewQuestionsForLesson(lessonId);
  const bank=reviewQuestionsForCourse(courseId);
  const courseCards=bank.filter(q=>filter==="all"||q.kind===filter);
  const weaknesses=weakReviewTopics(schedule);
  const courseRecords=schedule.records.filter(r=>questionForReview(r.id)?.courseId===courseId);
  const courseTotal=courseRecords.reduce((acc,r)=>({correct:acc.correct+r.correct,incorrect:acc.incorrect+r.incorrect,terms:acc.terms+Number(questionForReview(r.id)?.kind==="term"&&r.recalled>0),mastered:acc.mastered+Number(r.interval>=7&&r.lastOutcome!=="incorrect"&&r.lastOutcome!=="difficult")}),{correct:0,incorrect:0,terms:0,mastered:0});
  function nextCourseCard(exclude?:string){const records=new Map(schedule.records.map(r=>[r.id,r]));return courseCards.filter(q=>q.id!==exclude).sort((a,b)=>{const rank=(id:string)=>{const r=records.get(id);return r?.lastOutcome==="incorrect"||r?.lastOutcome==="difficult"?0:!r?1:r.dueAt<=now?2:3};return rank(a.id)-rank(b.id)||(records.get(a.id)?.lastReviewedAt??0)-(records.get(b.id)?.lastReviewedAt??0)})[0];}

  function resetQuestion(id:string|null){
    setActive(id);setSelected(null);setTyped("");setRevealed(false);setFeedback(null);submissionLock.current=false;
  }
  useEffect(()=>{
    const refresh=()=>{
      setNow(Date.now());
      try{setSnapshot({key,schedule:readLocalReviewSchedule(state.accountId),storage:"persistent"});}
      catch{setSnapshot(previous=>({key,schedule:previous?.key===key?previous.schedule:emptyReviewSchedule,storage:"memory"}));}
    };
    resetQuestion(null);setNotice("");refresh();
    function onStorage(event:StorageEvent){if(event.key===key||event.key===null)refresh();}
    function onLocal(event:Event){if((event as CustomEvent<{key:string}>).detail?.key===key)refresh();}
    const tick=()=>setNow(Date.now());
    const timer=window.setInterval(tick,30000);
    window.addEventListener("storage",onStorage);window.addEventListener(REVIEW_UPDATED_EVENT,onLocal);window.addEventListener("focus",tick);
    return ()=>{window.clearInterval(timer);window.removeEventListener("storage",onStorage);window.removeEventListener(REVIEW_UPDATED_EVENT,onLocal);window.removeEventListener("focus",tick);};
  },[key,state.accountId]);

  // Existing progress only selects candidates; review outcomes remain in their own local file.
  // Keep the initial seeding independent from answer recording, with no learning-state mutations.
  useEffect(()=>{
    if(!state.ready||!activeSnapshot)return;
    const seeded=seedReviewSchedule(activeSnapshot.schedule,state.progress,Date.now());
    if(seeded===activeSnapshot.schedule)return;
    let storage=activeSnapshot.storage;
    if(storage==="persistent"){
      try {
        const latest=readLocalReviewSchedule(state.accountId);
        const merged=seedReviewSchedule(latest,state.progress,Date.now());
        if(merged!==latest)writeLocalReviewSchedule(state.accountId,merged);
        setSnapshot({key,schedule:merged,storage});
        return;
      }catch{storage="memory";}
    }
    setSnapshot({key,schedule:seeded,storage});
  },[state.ready,state.progress,activeSnapshot,key,state.accountId]);

  function commit(update:(old:ReviewSchedule)=>ReviewSchedule):ReviewSchedule|null{
    if(!ready||!activeSnapshot)return null;
    const nextNow=Date.now();setNow(nextNow);
    let storage=activeSnapshot.storage;
    let old=activeSnapshot.schedule;
    try {
      if(storage==="persistent")old=readLocalReviewSchedule(state.accountId);
    }catch{storage="memory";}
    let value:ReviewSchedule;
    try{value=update(old);}catch{
      setNotice(t("The action could not be saved. The schedule may be full or the card unavailable.","Не удалось сохранить действие. Возможно, очередь заполнена или карточка недоступна."));
      return null;
    }
    try{if(storage==="persistent")writeLocalReviewSchedule(state.accountId,value);}catch{storage="memory";}
    setSnapshot({key,schedule:value,storage});
    if(storage==="memory")setNotice(t("Saved only for this visit; export a backup before leaving.","Сохранено только на время этого посещения; экспортируйте копию перед выходом."));
    return value;
  }
  function chooseCard(id:string){
    if(!ready)return;
    if(!schedule.records.some(r=>r.id===id)){
      const result=commit(old=>addReviewCard(old,id,Date.now()));
      if(!result?.records.some(r=>r.id===id)){
        setNotice(t("The review schedule is full.","Очередь повторений заполнена.")); return;
      }
    }
    resetQuestion(id);
  }
  function answer(outcome:ReviewOutcome){
    if(!question||!current||feedback||submissionLock.current||!ready)return;
    submissionLock.current=true;
    const before=current;
    const next=commit(old=>applyReviewOutcome(old,question.id,outcome,Date.now()));
    const record=next?.records.find(r=>r.id===question.id);
    if(!record){submissionLock.current=false;return;}
    setFeedback({outcome,record,advanced:record.interval>before.interval});
  }
  function exportSchedule(){
    if(!ready)return;
    const blob=new Blob([JSON.stringify(schedule,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const anchor=document.createElement("a");
    anchor.href=url;anchor.download="sadsol-review.json";anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importSchedule(file:File){
    if(!ready)return;
    if(file.size>MAX_REVIEW_BYTES){setNotice(t("Backup exceeds 4 MiB.","Копия превышает 4 МиБ."));return;}
    const originalKey=key;
    let imported:ReviewSchedule;
    try{imported=parseReviewSchedule(await file.text());}catch{setNotice(t("Invalid or incompatible review backup.","Некорректная или несовместимая копия повторений."));return;}
    // Do not apply an asynchronously selected file to another account or an unmounted view.
    if (latestKey.current!==originalKey)return;
    if(commit(old=>mergeReviewSchedules(old,imported))){resetQuestion(null);setNotice(t("Review backup merged; skill progress unchanged.","Копия повторений объединена; прогресс навыков не изменён."));}
  }
  const latestKey=useRef(key);
  useEffect(()=>{latestKey.current=key;return ()=>{latestKey.current="";};},[key]);
  function selectCourse(id:string){
    const course=catalog.find(c=>c.id===id);
    if(course){setCourseId(id);setLessonId(course.lessons[0].id);setManualQuestion(`quiz:${course.lessons[0].id}`);}
  }

  const totals=schedule.records.reduce((acc,r)=>({correct:acc.correct+r.correct,incorrect:acc.incorrect+r.incorrect,recalled:acc.recalled+r.recalled,difficult:acc.difficult+r.difficult}),{correct:0,incorrect:0,recalled:0,difficult:0});
  const kindLabel=(id:string)=>{
    const kind=questionForReview(id)?.kind;
    return kind==="term"?t("Term","Термин"):kind==="problem"?t("Micro problem","Микрозадача"):kind==="practice"?t("Recall practice","Самооценка практики"):kind==="extra"?t("New question","Новый вопрос"):t("Lesson quiz","Квиз урока");
  };
  const reasonLabel=(r:ReviewRecord)=>{
    if(r.lastOutcome==="incorrect")return t("Previous incorrect answer","Предыдущая ошибка");
    if(r.lastOutcome==="difficult")return t("Self-rated difficult","По самооценке: сложно");
    if(r.origin==="diagnostic")return t("Diagnostic gap","Пробел диагностики");
    if(r.origin==="assisted")return t("Earlier assisted practice","Ранее практика с помощью");
    if(r.origin==="chosen")return t("Added manually","Добавлено вручную");
    return t("Consolidation","Закрепление");
  };
  return <section className="review-lab" aria-label={t("Review exercises","Задания для повторения")}>
    {!ready?<p role="status">{t("Loading local review…","Загрузка локальных повторений…")}</p>:<>
      {activeSnapshot?.storage==="memory"&&<p className="review-warning" role="alert">{t("Local storage cannot be read or written. This session can continue in memory; export a copy before leaving.","Не удаётся читать или сохранять локальное хранилище. Можно продолжить в памяти этой сессии; экспортируйте копию перед выходом.")}</p>}
      <dl className="review-stats">
        <div><dt>{t("Due now","Пора повторить")}</dt><dd data-testid="review-due">{dueCards.length}</dd></div>
        <div><dt>{t("Cards","Карточек")}</dt><dd>{schedule.records.length}</dd></div>
        <div><dt>{t("Correct answers","Верных ответов")}</dt><dd>{totals.correct}</dd></div>
        <div><dt>{t("Actual errors","Фактических ошибок")}</dt><dd>{totals.incorrect}</dd></div>
        <div><dt>{t("Self-rated recalls","Самооценки: вспомнил")}</dt><dd>{totals.recalled}</dd></div>
        <div><dt>{t("Self-rated difficult","Самооценки: сложно")}</dt><dd>{totals.difficult}</dd></div>
      </dl>
      <div className="review-actions">
        <button type="button" className="button primary" disabled={!dueCards.length||!!question&&!feedback} onClick={()=>{setCourseMode(false);chooseCard(dueCards[0].id)}}>{t("Start due review","Начать повторение")}</button>
        <button type="button" className="button secondary" aria-expanded={manualOpen} onClick={()=>setManualOpen(!manualOpen)}>{t("Choose a lesson","Выбрать урок")}</button>
      </div>
      <section className="review-course-bank">
       <h3>{t("Course cards","Карточки курса")}</h3>
       <div className="review-bank-controls"><label>{t("Course cards","Карточки курса")}<select value={courseId} onChange={e=>selectCourse(e.target.value)}>{catalog.map(c=><option key={c.id} value={c.id}>{c.title[locale]}</option>)}</select></label>
       <label>{t("Card type","Тип карточек")}<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">{t("All","Все")}</option><option value="term">{t("Terms","Термины")}</option><option value="problem">{t("Micro problems","Микрозадачи")}</option></select></label></div>
       <dl className="review-stats"><div><dt>{t("Problems","Задачи")}</dt><dd>{bank.filter(q=>q.kind==="problem").length}</dd></div><div><dt>{t("Terms","Термины")}</dt><dd>{bank.filter(q=>q.kind==="term").length}</dd></div><div><dt>{t("Reviewed","Повторено")}</dt><dd>{courseRecords.filter(r=>r.lastReviewedAt!==null).length}</dd></div><div><dt>{t("Accuracy","Точность")}</dt><dd>{courseTotal.correct+courseTotal.incorrect?Math.round(100*courseTotal.correct/(courseTotal.correct+courseTotal.incorrect))+"%":"—"}</dd></div><div><dt>{t("Errors","Ошибки")}</dt><dd>{courseTotal.incorrect}</dd></div><div><dt>{t("Terms recalled","Терминов вспомнили")}</dt><dd>{courseTotal.terms}</dd></div><div><dt>{t("Longer intervals","Закреплено (7+ дней)")}</dt><dd>{courseTotal.mastered}</dd></div></dl>
       <button className="button primary" disabled={!courseCards.length} onClick={()=>{const next=nextCourseCard();if(next){setCourseMode(true);chooseCard(next.id)}}}>{t("Practice this course","Повторять этот курс")}</button>
       </section>
      {!!weaknesses.length&&<section className="review-weak-topics"><h3>{t("Topics to strengthen","Темы, которые стоит закрепить")}</h3><ul>{weaknesses.slice(0,8).map(w=><li key={w.lessonId}><div><strong>{w.title[locale]}</strong><small>{w.errors} {t("errors","ошибок")} · {w.difficult} {t("difficult recalls","сложных повторений")}</small></div><Link to={`/${locale}${catalogLessonPath(w.courseId,w.lessonId)}`}>{t("Study again","Повторить урок")}</Link>{w.nextId&&<button className="button secondary" onClick={()=>{setCourseMode(false);chooseCard(w.nextId!)}}>{t("Try another card","Решить задачу")}</button>}</li>)}</ul></section>}
      {!schedule.records.length&&<p className="review-empty">{t("Finish a lesson or choose a question manually.","Завершите урок или выберите вопрос вручную.")}</p>}
      {manualOpen&&<fieldset className="review-chooser">
        <legend>{t("Add or review a specific question","Добавить или повторить вопрос")}</legend>
        <label>{t("Course","Курс")}<select value={courseId} onChange={event=>selectCourse(event.currentTarget.value)}>{catalog.map(c=><option key={c.id} value={c.id}>{c.title[locale]}</option>)}</select></label>
        <label>{t("Lesson","Урок")}<select value={lessonId} onChange={event=>{setLessonId(event.currentTarget.value);setManualQuestion(`quiz:${event.currentTarget.value}`);}}>{selectedCourse.lessons.map(l=><option value={l.id} key={l.id}>{l.title[locale]}</option>)}</select></label>
        <label>{t("Question type","Тип вопроса")}<select value={manualQuestion} onChange={e=>setManualQuestion(e.currentTarget.value)}>{manualQuestions.map(q=><option key={q.id} value={q.id}>{kindLabel(q.id)}{q.kind==="problem"||q.kind==="term"?" · "+q.prompt[locale].slice(0,80):""}</option>)}</select></label>
        <button type="button" className="button secondary" onClick={()=>{setCourseMode(false);chooseCard(manualQuestion)}}>{t("Open question","Открыть вопрос")}</button>
      </fieldset>}
      {current&&question&&<section className="review-question" aria-labelledby={`${formId}-question`}>
        <div className="review-meta">{question.courseTitle[locale]} · {question.lessonTitle[locale]} · {kindLabel(current.id)}</div>
        <h3 id={`${formId}-question`}>{question.prompt[locale]}</h3>
        <QuizPromptCode code={question.promptCode} locale={locale}/>
        {question.kind==="practice"||question.kind==="term"?<>
          <p>{t("Try reconstructing the solution yourself.","Попробуйте восстановить решение самостоятельно.")}</p>
          {!revealed&&!feedback?<button className="button secondary" type="button" onClick={()=>setRevealed(true)}>{t("Show explanation","Показать объяснение")}</button>:<>{question.shortAnswer&&<p className="review-explanation"><strong>{question.shortAnswer[locale]}</strong></p>}<p className="review-explanation">{question.explanation[locale]}</p>
            {!feedback&&<div className="review-actions">
              <button type="button" className="button primary" onClick={()=>answer("recalled")}>{t("I recalled before checking","Вспомнил до проверки")}</button><button type="button" className="button secondary" onClick={()=>answer("difficult")}>{t("I need more practice","Нужно потренироваться")}</button>
            </div>}
          </>}
        </>:<form onSubmit={event=>{event.preventDefault();if(question.choices){if(selected===null)return;answer(selected===question.answer?"correct":"incorrect");}else if(question.shortAnswer&&typed.trim())answer(answerMatches(typed,question.shortAnswer[locale])?"correct":"incorrect");}}>
          <fieldset disabled={Boolean(feedback)}><legend>{question.choices?t("Choose one answer","Выберите один ответ"):t("Your answer","Ваш ответ")}</legend>{!question.choices&&<input className="review-input" value={typed} onChange={e=>setTyped(e.target.value)} maxLength={300} aria-label={t("Your answer","Ваш ответ")}/>}
          {question.choices?.map((choice,index)=><label className="review-choice" key={index}><input name={`${formId}-answer`} type="radio" checked={selected===index} onChange={()=>setSelected(index)}/>{choice[locale]}</label>)}</fieldset>
          {!feedback&&<button type="submit" className="button primary" disabled={question.choices?selected===null:!typed.trim()}>{t("Check review answer","Проверить ответ повторения")}</button>}
        </form>}
        {feedback&&<div className="review-feedback" role="status">
          <strong>{feedback.outcome==="correct"?t("Correct","Верно"):feedback.outcome==="incorrect"?t("Incorrect","Неверно"):feedback.outcome==="recalled"?t("Self-rating saved: recalled","Самооценка сохранена: вспомнил"):t("Self-rating saved: difficult","Самооценка сохранена: сложно")}</strong>
          {question.kind!=="practice"&&question.kind!=="term"&&<p>{question.shortAnswer&&<strong>{question.shortAnswer[locale]} · </strong>}{question.explanation[locale]}</p>}
          <p>{t("Next review:","Следующее повторение:")} {dateLabel(feedback.record.dueAt,locale)} · {dayLabel(feedback.record.interval,locale)}.</p>
          {(feedback.outcome==="correct"||feedback.outcome==="recalled")&&!feedback.advanced&&<small>{t("Correct early repetitions keep the existing interval; the 14-day interval is the maximum.","Верное досрочное повторение сохраняет интервал; 14 дней — максимальный интервал.")}</small>}
          <div className="review-actions"><button type="button" className="button primary" disabled={courseMode?!nextCourseCard(current.id):!dueCards.some(r=>r.id!==current.id)} onClick={()=>{const next=courseMode?nextCourseCard(current.id):dueCards.find(r=>r.id!==current.id);if(next)chooseCard(next.id);}}>{courseMode?t("Next card","Следующая карточка"):t("Next due question","Следующий вопрос в срок")}</button><Link to={`/${locale}${catalogLessonPath(question.courseId,question.lessonId)}`}>{t("Revisit lesson","Вернуться к уроку")}</Link></div>
        </div>}
      </section>}
      <div className="review-queue">
        <section><h3>{t("Due queue","Очередь на сегодня")}</h3>
          {!dueCards.length?<p className="review-empty">{t("No scheduled questions are due yet.","Пока нет вопросов в срок.")}</p>:<ul>{dueCards.slice(0,8).map(r=>{const q=questionForReview(r.id);return q&&<li key={r.id}><div><strong>{q.lessonTitle[locale]}</strong><small>{kindLabel(r.id)} · {reasonLabel(r)}</small></div><button type="button" className="button secondary" onClick={()=>chooseCard(r.id)}>{t("Review","Повторить")}</button></li>})}</ul>}
          {dueCards.length>8&&<small>{t("More questions will appear as you answer the queue.","Остальные вопросы появятся по мере ответов на очередь.")}</small>}
        </section>
        <section><h3>{t("Upcoming","Предстоящие повторения")}</h3>
          {!upcoming.length?<p className="review-empty">{t("Nothing scheduled yet.","Пока ничего не запланировано.")}</p>:<ul>{upcoming.slice(0,8).map(r=>{const q=questionForReview(r.id);return q&&<li key={r.id}><div><strong>{q.lessonTitle[locale]}</strong><small>{kindLabel(r.id)} · {dateLabel(r.dueAt,locale)}</small></div><button type="button" className="button secondary" onClick={()=>chooseCard(r.id)}>{t("Review early","Повторить раньше")}</button></li>})}</ul>}
        </section>
      </div>
      <div className="review-transfer"><h3>{t("Local review backup","Локальная копия повторений")}</h3>
        <p>{t("Move review records to another browser manually. Import keeps the newer record for each question; repeated imports do not double-count answers. It does not contain or change your account progress.","Перенесите записи повторений в другой браузер вручную. Импорт сохраняет более новую запись вопроса; повторный импорт не удваивает ответы. Копия не содержит и не меняет прогресс аккаунта.")}</p>
        <div className="review-actions"><button type="button" className="button secondary" onClick={exportSchedule}>{t("Export review","Экспорт повторений")}</button><button type="button" className="button secondary" onClick={()=>fileRef.current?.click()}>{t("Import review","Импорт повторений")}</button><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={event=>{const file=event.currentTarget.files?.[0];event.currentTarget.value="";if(file)void importSchedule(file);}}/></div>
      </div>
      {notice&&<p role="status" className="review-notice">{notice}</p>}
    </>}
  </section>;
}
