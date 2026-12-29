import { useState } from "react";
import { Link } from "react-router";
import { coursePath } from "../content/catalog";
import { directionIdForCourse, directions, type DirectionId } from "../content/directions";
import { evaluateSkills } from "../content/skills";
import type { Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";
import { RouteAssessment } from "./route-assessment";
import type { CareerGoal } from "../progress/data";

type GoalId = CareerGoal["id"];
import { careerGoals as goals, goalTitle, effectiveDirections, routeCourses, learningRoute } from "./career-route";

export function CareerGoals({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const saved = state.progress.careerGoal;
  const personalized=Boolean(saved&&state.progress.readiness?.goal===saved.id);
  const [goal, setGoal] = useState<GoalId>(saved?.id ?? "soc-analyst");
  const [title, setTitle] = useState(saved?.id === "custom" ? saved.title : "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const route: DirectionId[] = saved ? effectiveDirections(saved) : effectiveDirections({id:"soc-analyst"});
  const evaluated = evaluateSkills(state.progress);
  const selectedCourses = routeCourses(saved ?? {id:"soc-analyst"});
  const nextByProgress = selectedCourses
    .find((course) => course.lessons.some((lesson) => !state.progress.completed.includes(lesson.id) || !state.progress.passed.includes(lesson.id) || (lesson.exercise && evaluated.some((skill) => skill.exerciseId === lesson.exercise?.id && skill.status !== "verified"))));

  const suggested = saved ? learningRoute(saved,state.progress.readiness,state.progress).next?.course : null;
  const next = suggested ?? nextByProgress;

  return <section className="plain-panel career-goals" aria-labelledby="career-heading">
    <h2 id="career-heading">{ru ? "Профессиональная цель" : "Career goal"}</h2>
    <form className="study-form" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setMessage("");
      try {
        await state.saveCareerGoal(goal === "custom" ? { id: goal, title } : { id: goal });
        setMessage(ru ? "Цель сохранена" : "Goal saved");
      } catch { setMessage(ru ? "Не удалось сохранить цель" : "Could not save goal"); }
      finally { setBusy(false); }
    }}>
      <label className="sr-only" htmlFor="career-goal">{ru ? "Профессиональная цель" : "Career goal"}</label>
      <select id="career-goal" value={goal} disabled={!state.ready || busy} onChange={(event) => {setGoal(event.target.value as GoalId); setMessage("");}}>
        {Object.entries(goals).map(([id, item]) => <option key={id} value={id}>{item.title}</option>)}
        <option value="custom">{ru ? "Собственная цель" : "Custom goal"}</option>
      </select>
      {goal === "custom" && <><label htmlFor="custom-goal">{ru ? "Ваша цель" : "Your goal"}</label><input id="custom-goal" value={title} maxLength={140} required onChange={(event) => setTitle(event.target.value)}/></>}
      <button className="button secondary" disabled={!state.ready || busy || (goal === "custom" && !title.trim())}>{ru ? "Сохранить профессиональную цель" : "Save career goal"}</button>
      <p role="status">{message}</p>
    </form>
    {saved&&!personalized && <div className="career-route"><h3>{ru ? "Ваш маршрут" : "Your route"} · {goalTitle(saved)}</h3>
      {saved.id === "custom" && <p>{ru ? "Сначала рекомендуем общий фундамент. Индивидуальный подбор специализаций будет расширен." : "Begin with the shared foundations. Further custom recommendations are planned."}</p>}
      <ol>{route.map((id) => {
        const direction = directions.find((item) => item.id === id)!;
        const available = selectedCourses.filter((course) => directionIdForCourse(course.direction) === id);
        return <li key={id}><strong>{direction.title[locale]}</strong>{available.length ? <ul>{available.map((course) => <li key={course.id}><Link to={`/${locale}${coursePath(course.id)}`}>{course.title[locale]}</Link></li>)}</ul> : <small>{ru ? "Материалы готовятся" : "Materials in preparation"}</small>}</li>;
      })}</ol>
      {next && <Link className="button primary" to={`/${locale}${coursePath(next.id)}`}>{ru ? "Следующий доступный курс" : "Next available course"}: {next.title[locale]}</Link>}
    </div>}
    {saved&&!personalized && <RouteAssessment key={saved.id} goal={saved} locale={locale} state={state}/>}
  </section>;
}
