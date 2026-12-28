import { catalog } from "./catalog";
import type { DirectionId } from "./directions";
import { exerciseProgress, type Progress } from "../progress/data";

type Localized = { en: string; ru: string };
type Skill = { id: string; direction: DirectionId; title: Localized; lessonId: string; exerciseId: string; requires: string[] };
export const skills: Skill[] = [
  { id: "python-values", direction: "programming", title: { en: "Numeric types and calculations", ru: "Числовые типы и вычисления" }, lessonId: "python-variables", exerciseId: "python-rate", requires: [] },
  { id: "python-decisions", direction: "programming", title: { en: "Functions and conditions", ru: "Функции и условия" }, lessonId: "python-functions", exerciseId: "python-label", requires: ["python-values"] },
  { id: "python-aggregation", direction: "programming", title: { en: "Aggregating measurements", ru: "Агрегация измерений" }, lessonId: "python-loops", exerciseId: "python-mean", requires: ["python-decisions"] },
  { id: "ml-mse", direction: "machine-learning", title: { en: "Mean squared error", ru: "Средняя квадратичная ошибка" }, lessonId: "measure-the-error", exerciseId: "regression-mse", requires: ["python-aggregation"] },
];

export function validateSkills(entries: Skill[]) {
  const earlier = new Set<string>();
  for (const skill of entries) {
    const lesson = catalog.flatMap((course) => course.lessons).find((lesson) => lesson.id === skill.lessonId);
    if (earlier.has(skill.id) || skill.requires.some((id) => !earlier.has(id)) || lesson?.exercise?.id !== skill.exerciseId) {
      throw new Error(`Invalid skill graph or evidence: ${skill.id}`);
    }
    earlier.add(skill.id);
  }
}
validateSkills(skills);

export type SkillStatus = "unassessed" | "knowledge" | "assisted" | "practice" | "verified";

export function evaluateSkills(progress: Progress) {
  return skills.map((skill) => {
    const evidence = exerciseProgress(progress, skill.exerciseId);
    const knowledge = progress.passed.includes(skill.lessonId);
    const status: SkillStatus = evidence.independent && knowledge ? "verified"
      : evidence.independent ? "practice"
        : evidence.assisted ? "assisted"
          : knowledge ? "knowledge" : "unassessed";
    return { ...skill, status };
  });
}
