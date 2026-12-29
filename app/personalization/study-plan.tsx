import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { course, lessonPath, type Locale } from "../content/regression";
import type { LearningState } from "../learning-state";
import type { StudyPlan } from "../progress/data";

const goals = {
  foundations: { en: "Learn the foundations", ru: "Освоить основы" },
  evaluation: { en: "Assess security risks", ru: "Научиться оценивать риски" },
  implementation: { en: "Design and verify controls", ru: "Проектировать и проверять защиту" },
} as const;

const questions=course.lessons.slice(0,3).map(lesson=>({...lesson.quiz.question,options:lesson.quiz.choices,answer:lesson.quiz.answer}));

export function recommendLesson(plan: StudyPlan) {
  const sequence = plan.goal === "evaluation" ? [1, 2] : [0, 1, 2];
  const target = plan.goal === "foundations" ? 0 : plan.goal === "evaluation" ? 1 : 2;
  return course.lessons[sequence.find((index) => !plan.diagnostic[index]) ?? target];
}

export function StudyPlanner({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const [goal, setGoal] = useState<StudyPlan["goal"]>(state.progress.plan?.goal ?? "foundations");
  const [answers, setAnswers] = useState<[number, number, number]>([-1, -1, -1]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const plan = state.progress.plan;
  const recommended = plan ? recommendLesson(plan) : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(false);
    try {
      await state.saveStudyPlan({
        goal,
        diagnostic: [answers[0] === questions[0].answer, answers[1] === questions[1].answer, answers[2] === questions[2].answer],
      });
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="plain-panel" aria-labelledby="study-planner">
      <h2 id="study-planner">{ru ? "Входная диагностика" : "Starting assessment"}</h2>
      <p>{ru ? "Диагностика проверяет начальные понятия информационной безопасности." : "This assessment checks basic information security concepts."}</p>
      {recommended && plan && <div className="plan-result">
        <h3>{ru ? "Следующий рекомендуемый урок" : "Recommended next lesson"}</h3>
        <p>{goals[plan.goal][locale]} · {plan.diagnostic.filter(Boolean).length}/3 {ru ? "верных ответов" : "correct answers"}</p>
        <Link className="button primary" to={`/${locale}${lessonPath(recommended.id)}`}>{recommended.title[locale]}</Link>
      </div>}
      <form className="study-form" onSubmit={(event) => void submit(event)}>
        <label htmlFor="study-goal">{ru ? "Учебная цель" : "Learning goal"}</label>
        <select id="study-goal" disabled={!state.ready || saving} value={goal} onChange={(event) => setGoal(event.target.value as StudyPlan["goal"])}>
          {Object.entries(goals).map(([id, title]) => <option key={id} value={id}>{title[locale]}</option>)}
        </select>
        {questions.map((question, index) => <fieldset key={question.en} disabled={!state.ready || saving}>
          <legend>{question[locale]}</legend>
          {question.options.map((option, value) => <label key={option.en} className="answer">
            <input type="radio" name={`diagnostic-${index}`} checked={answers[index] === value} onChange={() => {
              const draft: [number, number, number] = [...answers];
              draft[index] = value;
              setAnswers(draft);
            }} />
            {option[locale]}
          </label>)}
        </fieldset>)}
        <button className="button secondary" type="submit" disabled={!state.ready || saving || answers.includes(-1)}>{ru ? "Сохранить учебный план" : "Save learning plan"}</button>
        {error && <p className="feedback" role="alert">{ru ? "Не удалось сохранить план." : "Could not save your plan."}</p>}
      </form>
    </section>
  );
}
