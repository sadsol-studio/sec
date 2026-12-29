import { useState } from "react";
import { Link } from "react-router";
import { catalogLessonPath } from "../content/catalog";
import { directions, type DirectionId } from "../content/directions";
import type { Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";
import type { CareerGoal } from "../progress/data";
import { assessmentCandidates } from "./career-route";

export function RouteAssessment({ locale, state, route, goal }: { locale: Locale; state: LearningState; route: DirectionId[]; goal: CareerGoal }) {
  const ru = locale === "ru";
  const candidates = assessmentCandidates(goal).map(item=>({...item,direction:directions.find(d=>d.id===item.direction)!}));
  const saved = state.progress.readiness?.goal === goal.id ? state.progress.readiness : null;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const weak = saved && candidates.find(({lesson}) => saved.answers[lesson.id] === false);
  return <section className="route-assessment plain-panel">
    <h2>{ru ? "Входная диагностика маршрута" : "Route readiness assessment"}</h2>
    <p>{ru ? "До трёх вопросов по каждому направлению, от основ до продвинутого уровня. Можно ответить «Не знаю». Это ориентир, а не оценка компетентности; ответы не засчитывают навыки." : "Up to three questions per direction, from foundations to advanced topics. Choose “I don’t know” if needed. Results guide study but do not constitute skill evidence."}</p>
    {saved && <div className="plan-result"><h3>{ru ? "Результаты диагностики" : "Readiness results"}</h3>
      <p>{candidates.filter(({lesson})=>saved.answers[lesson.id]===true).length}/{candidates.filter(({lesson})=>Object.hasOwn(saved.answers,lesson.id)).length} {ru ? "верных ответов" : "correct answers"}</p>
      <ul>{route.map(id=>{const group=candidates.filter(item=>item.direction.id===id&&Object.hasOwn(saved.answers,item.lesson.id));return group.length>0?<li key={id}>{directions.find(d=>d.id===id)?.title[locale]}: {group.filter(({lesson})=>saved.answers[lesson.id]).length}/{group.length}</li>:null})}</ul>
      {weak && <Link to={`/${locale}${catalogLessonPath(weak.course.id, weak.lesson.id)}`}>{ru ? "Рекомендуемый материал для повторения" : "Recommended review"}: {weak.lesson.title[locale]}</Link>}
    </div>}
    <form className="study-form" onSubmit={async(event) => {
      event.preventDefault(); setBusy(true); setMessage("");
      try {
        await state.saveReadiness({goal:goal.id, answers:Object.fromEntries(candidates.map(({lesson})=>[lesson.id,answers[lesson.id]===lesson.quiz.answer])),completedAt:new Date().toISOString()});
        setMessage(ru ? "Диагностика сохранена" : "Assessment saved");
      } catch {setMessage(ru ? "Не удалось сохранить диагностику" : "Could not save assessment");}
      finally {setBusy(false);}
    }}>
      {candidates.map(({lesson,direction})=><fieldset key={lesson.id} disabled={!state.ready || busy}><legend>{direction.title[locale]} · {lesson.quiz.question[locale]}</legend>
        {lesson.quiz.choices.map((choice,index)=><label key={index} className="answer"><input type="radio" name={`readiness-${lesson.id}`} checked={answers[lesson.id]===index} onChange={()=>setAnswers(current=>({...current,[lesson.id]:index}))}/>{choice[locale]}</label>)}
        <label className="answer"><input type="radio" name={`readiness-${lesson.id}`} checked={answers[lesson.id]===-1} onChange={()=>setAnswers(current=>({...current,[lesson.id]:-1}))}/>{ru?"Не знаю":"I don’t know"}</label>
      </fieldset>)}
      <button type="submit" className="button secondary" disabled={busy || !state.ready || !candidates.length || candidates.some(({lesson})=>answers[lesson.id]===undefined)}>{ru ? "Сохранить диагностику" : "Save readiness assessment"}</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}
