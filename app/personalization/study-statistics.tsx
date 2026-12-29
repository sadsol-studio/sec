import { useState, useEffect } from "react";
import { Link } from "react-router";
import { catalog, catalogLessonPath, projectPath } from "../content/catalog";
import type { Locale } from "../content/course-schema";
import { hasTerminalPractice } from "../practice/terminal-model";
import { exerciseProgress } from "../progress/data";
import { evaluateSkills } from "../content/skills";
import type { LearningState } from "../learning-state";

export function localDay(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function useStudyTimer(enabled: boolean, accountId: string | null, record: LearningState["recordStudyTime"]) {
  useEffect(() => {
    if (!enabled) return;
    let lastAction = Date.now();
    let lastTick = lastAction;
    const active = () => { lastAction = Date.now(); };
    const visibility = () => { lastTick = Date.now(); if (!document.hidden) active(); };
    function tick() {
      const now = Date.now();
      const elapsed = Math.min(30, Math.floor((now - lastTick) / 1000));
      lastTick = now;
      if (!document.hidden && now - lastAction <= 5 * 60000) record(localDay(new Date(now)), elapsed);
    }
    const timer = window.setInterval(tick, 30000);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pointerdown", active);
    window.addEventListener("keydown", active);
    window.addEventListener("scroll", active);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointerdown", active);
      window.removeEventListener("keydown", active);
      window.removeEventListener("scroll", active);
    };
  }, [enabled, accountId, record]);
}

export function StudyStatistics({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const [minutes, setMinutes] = useState(String(state.progress.weeklyMinutes ?? ""));
  const [message, setMessage] = useState("");
  useEffect(()=>{if(state.ready)setMinutes(String(state.progress.weeklyMinutes??""))},[state.ready,state.accountId,state.progress.weeklyMinutes]);
  const { studyDays, history } = state.progress;
  const totalSeconds = Object.values(studyDays).reduce((sum, value) => sum + value, 0);
  const now = new Date();
  const monday = new Date(now); monday.setDate(now.getDate() - (now.getDay() + 6) % 7);
  const week = Object.entries(studyDays).filter(([day]) => day >= localDay(monday) && day <= localDay(now)).reduce((sum,[,seconds]) => sum+seconds,0);
  const days = Array.from({length: 91}, (_,i) => {const date = new Date(now); date.setDate(now.getDate() - 90 + i); return localDay(date);});
  const projects = catalog.filter((course) => course.project?.exercise && exerciseProgress(state.progress, course.project.exercise.id).independent);
  function exerciseIds(lesson:typeof catalog[number]["lessons"][number]){
    const ids=[lesson.exercise?.id,lesson.transfer?.id,lesson.casePractice?.id,...(lesson.sqlPractice??[]).map(task=>task.id)].filter((id):id is string=>Boolean(id));
    if(lesson.interactive==="supply-review"||lesson.interactive==="risk-register"||lesson.interactive==="container-policy"||lesson.interactive==="dfir-timeline"||lesson.interactive==="config-review")ids.push(lesson.id+"-lab");
    if(hasTerminalPractice(lesson.id)&&!lesson.exercise)ids.push(lesson.id+"-terminal");
    if(lesson.interactive==="network-flow")ids.push(lesson.id+"-flow-1",lesson.id+"-flow-2",lesson.id+"-flow-3");
    if(lesson.interactive==="dns-cache")ids.push(lesson.id+"-cache-1",lesson.id+"-cache-2");
    return ids;
  }
  const exercises = [...new Set(catalog.flatMap(course=>course.lessons.flatMap(exerciseIds)))].filter(id=>exerciseProgress(state.progress,id).independent);
  const passed = catalog.flatMap((course) => course.lessons).filter((lesson) => state.progress.passed.includes(lesson.id)).length;
  const mastered = evaluateSkills(state.progress).filter((skill) => skill.status === "verified").length;
  function eventInfo(target: string) {
    for (const course of catalog) {
      const lesson = course.lessons.find((lesson) => lesson.id === target || exerciseIds(lesson).includes(target));
      if (lesson) return { title: lesson.title[locale], path: catalogLessonPath(course.id, lesson.id) };
      if (course.project?.exercise?.id === target) return { title: course.project.title[locale], path: projectPath(course.id, course.project.id) };
    }
    return null;
  }
  const kind = { lesson: ru ? "Урок пройден" : "Lesson completed", quiz: ru ? "Тест зачтён" : "Quiz passed", practice: ru ? "Самостоятельная работа зачтена" : "Independent practice passed", assisted: ru ? "Работа с разбором зачтена" : "Assisted practice passed" };
  return <section className="plain-panel study-stats">
    <h2>{ru ? "Статистика обучения" : "Learning statistics"}</h2>
    <div className="stat-grid">
      <div><strong>{Math.floor(totalSeconds/60)}</strong><span>{ru ? "Минут обучения" : "Study minutes"}</span></div>
      <div><strong>{passed}</strong><span>{ru ? "Тестов зачтено" : "Quizzes passed"}</span></div>
      <div><strong>{exercises.length}</strong><span>{ru ? "Самостоятельных задач" : "Independent exercises"}</span></div>
      <div><strong>{projects.length}</strong><span>{ru ? "Проверенных этапов проектов" : "Project checkpoints passed"}</span></div>
    </div>
    <h3>{ru ? "Календарь активности" : "Activity calendar"}</h3>
    <div className="study-calendar" role="img" aria-label={ru ? "Время обучения за последние 91 день" : "Study time for the last 91 days"}>
      {days.map(day => {const seconds = studyDays[day] ?? 0; return <span key={day} title={`${day}: ${Math.floor(seconds/60)} ${ru ? "мин" : "min"}`} style={{opacity: seconds ? Math.min(1, .22 + seconds / 3600) : 1, background: seconds ? "var(--text)" : "var(--soft)"}}/>;})}
    </div>
    <h3>{ru ? "Цель на неделю" : "Weekly study goal"}</h3>
    <form className="study-form" onSubmit={async(event) => {event.preventDefault(); try {await state.saveWeeklyMinutes(minutes === "" ? null : Number(minutes));setMessage(ru ? "Цель на неделю сохранена" : "Weekly goal saved");} catch {setMessage(ru ? "Проверьте значение" : "Check the value");}}}>
      <label htmlFor="weekly-minutes">{ru ? "Цель на неделю (минуты)" : "Weekly goal (minutes)"}</label>
      <input id="weekly-minutes" type="number" min={5} max={10080} value={minutes} onChange={(e) => {setMinutes(e.target.value);setMessage("");}} disabled={!state.ready}/>
      <button className="button secondary" disabled={!state.ready}>{ru ? "Сохранить цель на неделю" : "Save weekly goal"}</button>
      <p role="status">{message}</p>
    </form>
    {state.progress.weeklyMinutes && <p>{ru ? "На этой неделе" : "This week"}: {Math.floor(week/60)} / {state.progress.weeklyMinutes} {ru ? "мин" : "min"}</p>}
    <h3>{ru ? "Достижения" : "Achievements"}</h3>
    <ul className="achievement-list">
      {[[exercises.length > 0, ru ? "Первое самостоятельное решение" : "First independent solution"],[mastered > 0, ru ? "Первый подтверждённый навык" : "First verified skill"],[projects.length > 0, ru ? "Первый проверочный этап проекта" : "First project checkpoint passed"]].map(([earned,title]) => <li key={String(title)}><span aria-label={earned ? (ru ? "Получено" : "Earned") : (ru ? "Пока не получено" : "Not earned")}>{earned ? "✓" : "○"}</span> {title}</li>)}
    </ul>
    <h3>{ru ? "История" : "Learning history"}</h3>
    {history.length ? <ol className="history-list">{[...history].reverse().slice(0,20).map(event => {const item=eventInfo(event.target); return <li key={event.id}><time dateTime={event.at}>{new Date(event.at).toLocaleDateString(locale)}</time> {item ? <Link to={`/${locale}${item.path}`}>{kind[event.kind]}: {item.title}</Link> : <span>{kind[event.kind]}</span>}</li>;})}</ol> : <p>{ru ? "История появится после первой учебной активности." : "Your history starts with the first learning activity."}</p>}
  </section>;
}
