import { QuizPromptCode } from "./quiz-prompt-code";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { Locale } from "../content/regression";
import { course } from "../content/regression";

type Lesson = (typeof course.lessons)[number];

export function Quiz({ lesson, locale, passed, onPass, onOutcome, disabled=false }: { lesson: Lesson; locale: Locale; passed: boolean; onPass: () => void; onOutcome?: (correct:boolean)=>void; disabled?: boolean }) {
  const id = useId();
  const [mounted,setMounted]=useState(false);
  useEffect(()=>setMounted(true),[]);
  const [answer, setAnswer] = useState<number | null>(null);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const ru = locale === "ru";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (answer === null || disabled || !mounted) return;
    const correct = answer === lesson.quiz.answer;
    onOutcome?.(correct);
    if (correct) {
      setResult("right");
      onPass();
    } else {
      setResult("wrong");
    }
  }

  return (
    <form className="quiz" onSubmit={submit}>
      {passed && <span className="quiz-passed">{ru ? "Зачтено" : "Passed"}</span>}
      <fieldset disabled={disabled || !mounted}>
        <legend>{lesson.quiz.question[locale]}</legend>
        <QuizPromptCode code={lesson.quiz.promptCode} locale={locale}/>
        {lesson.quiz.choices.map((choice, index) => (
          <label className="answer" key={index}>
            <input type="radio" name={id} checked={answer === index} onChange={() => { setAnswer(index); setResult(null); }} />
            {choice[locale]}
          </label>
        ))}
      </fieldset>
      <button className="button secondary" type="submit" disabled={answer === null || disabled || !mounted}>{ru ? "Проверить ответ" : "Check answer"}</button>
      <div role="status" className="quiz-feedback" data-result={result??undefined}>
        {result === "right" && <>{ru ? "Верно." : "Correct."} {lesson.quiz.explanation[locale]}</>}
        {result === "wrong" && (ru ? "Попробуйте ещё раз." : "Try again.")}
      </div>
    </form>
  );
}
