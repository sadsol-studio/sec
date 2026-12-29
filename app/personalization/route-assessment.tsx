import { Link } from "react-router";
import { ArrowRight } from "@phosphor-icons/react";
import { catalogLessonPath } from "../content/catalog";
import type { Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";
import type { CareerGoal } from "../progress/data";
import { learningRoute } from "./career-route";

export function RouteAssessment({ locale, state, goal }: { locale: Locale; state: LearningState; goal: CareerGoal }) {
  const ru = locale === "ru";
  const saved = state.progress.readiness?.goal === goal.id ? state.progress.readiness : null;
  const model = learningRoute(goal,saved,state.progress);
  const answered = model.groups.reduce((sum,g)=>sum+g.answered,0);
  return <section className="route-assessment-summary" aria-labelledby="route-assessment-heading">
    <div className="route-assessment-header">
      <div>
        <h3 id="route-assessment-heading">{ru ? "Ваш уровень" : "Your readiness"}</h3>
        <p>{saved?(answered?(ru?"По результатам последней диагностики":"Based on your latest assessment"):(ru?"Выбрано обучение с нуля":"Starting from zero")):(ru?"Определите, с чего лучше начать.":"Find the right starting point.")}</p>
      </div>
      {saved&&answered>0&&<strong className="route-assessment-score">{model.correct}<span>/{answered}</span></strong>}
    </div>
    {saved&&answered>0&&<div className="route-assessment-directions">
      {model.groups.filter(g=>g.answered).map(g=><div className="route-assessment-direction" key={g.id}>
        <div><span>{g.title[locale]}</span><strong>{g.correct}/{g.answered}</strong></div>
        <progress aria-label={g.title[locale]} value={g.correct} max={g.answered}/>
      </div>)}
    </div>}
    {saved&&model.next&&<div className="route-assessment-recommendation">
      <small>{ru?"Рекомендуем продолжить здесь":"Recommended next lesson"}</small>
      <Link to={`/${locale}${catalogLessonPath(model.next.course.id,model.next.lesson.id)}`}>{model.next.lesson.title[locale]} <ArrowRight size={16}/></Link>
    </div>}
    <Link className="button secondary" to={`/${locale}/onboarding?assessment=1`}>{saved?(ru?"Пройти диагностику заново":"Retake assessment"):(ru?"Пройти диагностику":"Take the assessment")}</Link>
  </section>;
}
