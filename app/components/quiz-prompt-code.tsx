import type { Locale } from "../content/course-schema";

/** Read-only question stimulus; whitespace and line order are part of the question. */
export function QuizPromptCode({code,locale}:{code?:string;locale:Locale}) {
  return code ? <pre className="quiz-prompt-code" aria-label={locale==="ru"?"Код или формула задания":"Question code or formula"}><code>{code}</code></pre> : null;
}
