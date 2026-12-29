import { courseSchema, type Course } from "../content/course-schema";

export type Kind = "course" | "lesson";
export type Status = "draft" | "checked" | "ready";
export type Event = "created" | "imported" | "extracted" | "context" | "edited" | "checked" | "failed" | "ready" | "review";
type ReviewEntry = { date: string; event: Event; note?: string };
export type Draft = {
  kind: Kind;
  text: string;
  targetCourse: string;
  context: string;
  originalLesson: string;
  status: Status;
  checks: string[];
  history: ReviewEntry[];
};
type Finding = { path: string; message: string };
export type Lesson = Course["lessons"][number];
export type Validation = { course?: Course; lesson?: Lesson; merged?: Course; issues: Finding[]; contextual: boolean };
export const MAX_LENGTH = 1_000_000;
export const STORAGE_PREFIX = "sadsol.contribution-draft.v1";
export function contributionStorageKey(accountId?: string|null): string {
  return accountId ? STORAGE_PREFIX + ".account." + encodeURIComponent(accountId) : STORAGE_PREFIX + ".guest";
}
export const CHECKS = [
  { id: "translations", en: "RU/EN wording and educational accuracy reviewed", ru: "Переводы RU/EN и учебная точность проверены" },
  { id: "rights", en: "Sources, media rights and attribution verified", ru: "Источники, права на материалы и атрибуция проверены" },
  { id: "tests", en: "Examples, exercises and expected results reviewed separately", ru: "Примеры, задания и ожидаемые результаты отдельно проверены" },
  { id: "safety", en: "No secrets, personal data, unsafe instructions or hidden execution", ru: "Нет секретов, личных данных, небезопасных инструкций и скрытого исполнения" },
  { id: "integration", en: "Prerequisites, IDs and placement reviewed; repository CI still required", ru: "Зависимости, ID и место в программе проверены; CI репозитория ещё необходим" },
] as const;
export const EVENTS: Record<Event, {en:string;ru:string}> = {
  created:{en:"Draft created",ru:"Черновик создан"}, imported:{en:"JSON imported",ru:"JSON импортирован"},
  extracted:{en:"Lesson extracted from course",ru:"Урок выделен из курса"}, context:{en:"Course context attached",ru:"Контекст курса добавлен"},
  edited:{en:"Content changed; prior review reset",ru:"Содержание изменено; прежнее ревью сброшено"},
  checked:{en:"Schema checked locally",ru:"Схема проверена локально"}, failed:{en:"Schema validation failed",ru:"Ошибки схемы"},
  ready:{en:"Marked ready for PR locally",ru:"Локально отмечено «готово к PR»"}, review:{en:"Local review updated",ru:"Локальное ревью обновлено"},
};
const pair = (en: string, ru: string) => ({ en, ru });
export const json = (value: unknown) => JSON.stringify(value, null, 2);
export const isId = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 128;
const stamp = (event: Event, note?: string): ReviewEntry => ({ date: new Date().toISOString(), event, ...(note ? { note } : {}) });
export const append = (draft: Draft, event: Event, note?: string) => [...draft.history.slice(-39), stamp(event, note)];
function templateLesson(): Lesson {
  return {
    id: "new-lesson", minutes: 20,
    title: pair("Lesson title", "Название урока"),
    summary: pair("Describe what the learner will be able to do.", "Опишите, что ученик сможет сделать."),
    prerequisites: [],
    blocks: [{
      id: "lesson-theory", type: "theory", heading: pair("Concept", "Понятие"),
      text: pair("Replace this with an original explanation and a worked example.", "Замените на авторское объяснение и разобранный пример."),
    }],
    quiz: {
      question: pair("Replace this question with a meaningful check.", "Замените вопрос содержательной проверкой."),
      choices: [pair("First choice", "Первый вариант"), pair("Second choice", "Второй вариант")],
      answer: 0, explanation: pair("Explain why the answer is correct.", "Объясните, почему ответ верен."),
    },
  };
}
function templateCourse(): Course {
  const lesson = templateLesson(), title = pair("Course title", "Название курса");
  return {
    id: "new-course", direction: "programming", requires: [], module: "new-course-module",
    modules: [{ id: "new-course-module", title, lessons: [lesson.id] }], release: "0.1.0",
    title, track: pair("Course track", "Направление курса"),
    summary: pair("Describe this course and its outcome.", "Опишите курс и его результат."),
    observations: [], sources: [], lessons: [lesson],
  };
}
export function fresh(kind: Kind, history: ReviewEntry[] = []): Draft {
  return { kind, text: json(kind === "course" ? templateCourse() : templateLesson()),
    targetCourse: "", context: "", originalLesson: "", status: "draft", checks: [],
    history: [...history.slice(-39), stamp("created")] };
}
// Vetted JSON is data only. Bound size, structural complexity and key names before Zod.
export function parse(text: string): unknown {
  if (!text.trim()) throw new Error("JSON is empty");
  if (text.length > MAX_LENGTH) throw new Error("JSON exceeds the local editor size limit");
  const data: unknown = JSON.parse(text);
  const stack: Array<[unknown, number]> = [[data, 0]];
  let count = 0;
  while (stack.length) {
    const [value, depth] = stack.pop()!;
    if (++count > 70_000 || depth > 48) throw new Error("JSON is too deeply nested or complex");
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        if (key === "__proto__" || key === "constructor" || key === "prototype")
          throw new Error("Unsupported object key: " + key);
        stack.push([child, depth + 1]);
      }
    }
  }
  return data;
}
const issue = (path: string, message: string): Finding => ({ path, message });
export function zodIssues(error: {issues: readonly {path: readonly PropertyKey[];message:string}[]}): Finding[] {
  return error.issues.slice(0, 50).map(i => issue(i.path.map(String).join(".") || "$", i.message));
}
export function validate(draft: Draft): Validation {
  const invalid = (issues: Finding[]): Validation => ({ issues, contextual: false });
  let value: unknown;
  try { value = parse(draft.text); }
  catch (err) { return invalid([issue("$", err instanceof Error ? err.message : "Invalid JSON")]); }
  if (draft.kind === "course") {
    const result = courseSchema.safeParse(value);
    return result.success ? {course: result.data, issues: [], contextual: true} : invalid(zodIssues(result.error));
  }
  const lessonResult = courseSchema.shape.lessons.element.safeParse(value);
  if (!lessonResult.success) return invalid(zodIssues(lessonResult.error));
  const lesson = lessonResult.data;
  const findings: Finding[] = [];
  if (!isId(draft.targetCourse)) findings.push(issue("targetCourse", "Specify a valid target course ID"));
  if (lesson.transfer && !lesson.exercise) findings.push(issue("transfer", "An alternative task requires a primary exercise"));
  if (new Set(lesson.blocks.map(b=>b.id)).size !== lesson.blocks.length)
    findings.push(issue("blocks", "Block IDs must be unique within the lesson"));
  if (new Set(lesson.prerequisites).size !== lesson.prerequisites.length || lesson.prerequisites.includes(lesson.id))
    findings.push(issue("prerequisites", "Prerequisites must be unique and cannot contain this lesson"));
  if (draft.originalLesson && lesson.id !== draft.originalLesson)
    findings.push(issue("id", "Keep the extracted lesson ID; rename it in a full course draft instead"));
  if (findings.length) return invalid(findings);
  // Standalone lesson validation is intentionally weaker than course-context validation.
  if (!draft.context) return { lesson, issues: [], contextual: false };
  let contextValue: unknown;
  try { contextValue = parse(draft.context); }
  catch (err) { return invalid([issue("context", err instanceof Error ? err.message : "Invalid context JSON")]); }
  const context = courseSchema.safeParse(contextValue);
  if (!context.success) return invalid(zodIssues(context.error).map(i=>issue("context."+i.path,i.message)));
  if (context.data.id !== draft.targetCourse) return invalid([issue("targetCourse", "Target ID does not match context course ID")]);
  const prior = context.data, oldIndex = prior.lessons.findIndex(l => l.id === lesson.id);
  const lessons = [...prior.lessons];
  if (oldIndex === -1) lessons.push(lesson); else lessons[oldIndex] = lesson;
  const modules = prior.modules?.map((m, i) => ({...m, lessons: oldIndex === -1 && i === prior.modules!.length-1 ? [...m.lessons, lesson.id] : [...m.lessons]}));
  const merged = courseSchema.safeParse({...prior, lessons, ...(modules ? {modules} : {})});
  // Refuse a locally valid object that would exceed the editor's own bounds after merging.
  if (!merged.success) return invalid(zodIssues(merged.error).map(i=>issue("merged."+i.path,i.message)));
  if (json(merged.data).length > MAX_LENGTH) return invalid([issue("merged", "Combined course exceeds the local editor limit")]);
  return {lesson, merged: merged.data, issues: [], contextual: true};
}
export function loadStored(storageKey: string): Draft | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw || raw.length > MAX_LENGTH * 3) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if ((d.kind !== "course" && d.kind !== "lesson") || typeof d.text !== "string" ||
      d.text.length > MAX_LENGTH || typeof d.targetCourse !== "string" || d.targetCourse.length > 128 ||
      typeof d.context !== "string" || d.context.length > MAX_LENGTH || typeof d.originalLesson !== "string" ||
      d.originalLesson.length > 128 || !Array.isArray(d.history) || !Array.isArray(d.checks)) return null;
    const history = d.history.filter(e => e && typeof e.date === "string" && typeof e.event === "string" &&
      Object.hasOwn(EVENTS, e.event) && (e.note === undefined || typeof e.note === "string"))
      .slice(-40).map(e=>({...e,date:e.date.slice(0,64),...(e.note ? {note:e.note.slice(0,1000)} : {})}));
    const checks = d.checks.filter(x=>typeof x==="string" && CHECKS.some(c=>c.id===x));
    const restored: Draft = {...fresh(d.kind), text:d.text, targetCourse:d.targetCourse, context:d.context,
      originalLesson:d.originalLesson, checks:[...new Set(checks)], history, status:"draft"};
    const valid = validate(restored);
    if (!valid.issues.length && (d.status === "checked" || d.status === "ready")) {
      restored.status = d.status === "ready" && valid.contextual && restored.checks.length === CHECKS.length ? "ready" : "checked";
    } else restored.checks = [];
    return restored;
  } catch { return null; }
}
