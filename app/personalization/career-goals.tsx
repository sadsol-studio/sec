import { useState } from "react";
import { Link } from "react-router";
import { catalog, coursePath } from "../content/catalog";
import { directionIdForCourse, directions, type DirectionId } from "../content/directions";
import { evaluateSkills } from "../content/skills";
import type { Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";
import { RouteAssessment } from "./route-assessment";
import type { CareerGoal } from "../progress/data";

type GoalId = CareerGoal["id"];
const base: DirectionId[] = ["programming", "mathematics", "machine-learning"];
const goals: Record<Exclude<GoalId, "custom">, { title: string; directions: DirectionId[] }> = {
  "ml-engineer": { title: "ML Engineer", directions: [...base, "deep-learning", "ml-systems"] },
  "cv-engineer": { title: "Computer Vision Engineer", directions: [...base, "deep-learning", "computer-vision", "ml-systems"] },
  "nlp-engineer": { title: "NLP Engineer", directions: [...base, "deep-learning", "nlp-llm", "ml-systems"] },
  "llm-engineer": { title: "LLM Engineer", directions: [...base, "deep-learning", "nlp-llm", "ml-systems", "ml-research"] },
  "ai-researcher": { title: "AI Researcher", directions: [...base, "deep-learning", "ml-research"] },
  "mlops-engineer": { title: "MLOps Engineer", directions: [...base, "ml-systems"] },
};

export function CareerGoals({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const saved = state.progress.careerGoal;
  const [goal, setGoal] = useState<GoalId>(saved?.id ?? "ml-engineer");
  const [title, setTitle] = useState(saved?.id === "custom" ? saved.title : "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const route: DirectionId[] = saved && saved.id !== "custom" ? goals[saved.id].directions : base;
  const evaluated = evaluateSkills(state.progress);
  const next = route.flatMap((direction) => catalog.filter((course) => directionIdForCourse(course.direction) === direction))
    .find((course) => course.lessons.some((lesson) => !state.progress.completed.includes(lesson.id) || !state.progress.passed.includes(lesson.id) || (lesson.exercise && evaluated.some((skill) => skill.exerciseId === lesson.exercise?.id && skill.status !== "verified"))));

  return <section className="plain-panel career-goals" aria-labelledby="career-heading">
    <h2 id="career-heading">{ru ? "Профессиональная цель" : "Career goal"}</h2>
    <p>{ru ? "Выберите специализацию. Общий фундамент един, а последующие направления зависят от цели." : "Choose a specialization. The foundation is shared; later courses depend on your goal."}</p>
    <form className="study-form" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setMessage("");
      try {
        await state.saveCareerGoal(goal === "custom" ? { id: goal, title } : { id: goal });
        setMessage(ru ? "Цель сохранена" : "Goal saved");
      } catch { setMessage(ru ? "Не удалось сохранить цель" : "Could not save goal"); }
      finally { setBusy(false); }
    }}>
      <label htmlFor="career-goal">{ru ? "Профессиональная цель" : "Career goal"}</label>
      <select id="career-goal" value={goal} disabled={!state.ready || busy} onChange={(event) => {setGoal(event.target.value as GoalId); setMessage("");}}>
        {Object.entries(goals).map(([id, item]) => <option key={id} value={id}>{item.title}</option>)}
        <option value="custom">{ru ? "Собственная цель" : "Custom goal"}</option>
      </select>
      {goal === "custom" && <><label htmlFor="custom-goal">{ru ? "Ваша цель" : "Your goal"}</label><input id="custom-goal" value={title} maxLength={140} required onChange={(event) => setTitle(event.target.value)}/></>}
      <button className="button secondary" disabled={!state.ready || busy || (goal === "custom" && !title.trim())}>{ru ? "Сохранить профессиональную цель" : "Save career goal"}</button>
      <p role="status">{message}</p>
    </form>
    {saved && <div className="career-route"><h3>{ru ? "Ваш маршрут" : "Your route"} · {saved.id === "custom" ? saved.title : goals[saved.id].title}</h3>
      {saved.id === "custom" && <p>{ru ? "Сначала рекомендуем общий фундамент. Индивидуальный подбор специализаций будет расширен." : "Begin with the shared foundations. Further custom recommendations are planned."}</p>}
      <ol>{route.map((id) => {
        const direction = directions.find((item) => item.id === id)!;
        const available = catalog.filter((course) => directionIdForCourse(course.direction) === id);
        return <li key={id}><strong>{direction.title[locale]}</strong>{available.length ? <ul>{available.map((course) => <li key={course.id}><Link to={`/${locale}${coursePath(course.id)}`}>{course.title[locale]}</Link></li>)}</ul> : <small>{ru ? "Материалы готовятся" : "Materials in preparation"}</small>}</li>;
      })}</ol>
      {next && <Link className="button primary" to={`/${locale}${coursePath(next.id)}`}>{ru ? "Следующий доступный курс" : "Next available course"}: {next.title[locale]}</Link>}
    </div>}
    {saved && <RouteAssessment key={saved.id} goal={saved} route={route} locale={locale} state={state}/>}
  </section>;
}
