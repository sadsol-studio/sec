import { catalog } from "./catalog";
import { directionIdForCourse, type DirectionId } from "./directions";
import { requiredLabEvidenceIds } from "./lesson-evidence";
import { assessPracticeEvidence } from "./evidence-status";
import { emptyExercise, exerciseProgress, type Progress } from "../progress/data";

type Localized = { en: string; ru: string };
type Skill = { id: string; direction: DirectionId; title: Localized; lessonId: string; exerciseId: string; transferId?: string; requiredEvidence: string[]; requires: string[] };
const legacy: Record<string, { id: string; title: Localized }> = {
  "python-rate": { id: "python-values", title: { en: "Numeric types and calculations", ru: "Числовые типы и вычисления" } },
  "python-label": { id: "python-decisions", title: { en: "Functions and conditions", ru: "Функции и условия" } },
  "python-mean": { id: "python-aggregation", title: { en: "Aggregating measurements", ru: "Агрегация измерений" } },
  "regression-mse": { id: "ml-mse", title: { en: "Mean squared error", ru: "Средняя квадратичная ошибка" } },
};

function buildSkills(): Skill[] {
  const entries: Skill[] = [];
  const lessonSkills = new Map<string, string[]>();
  const courseSkills = new Map<string, string[]>();
  for (const course of catalog) {
    const direction = directionIdForCourse(course.direction);
    if (!direction) throw new Error(`Unknown skill direction: ${course.direction}`);
    const required = course.requires.flatMap((id) => courseSkills.get(id) ?? []);
    const current: string[] = [];
    for (const lesson of course.lessons) {
      const prerequisites = [...new Set([...required, ...lesson.prerequisites.flatMap((id) => lessonSkills.get(id) ?? [])])];
      const exerciseId=lesson.exercise?.id??lesson.casePractice?.id;
      if (!exerciseId) {
        lessonSkills.set(lesson.id, prerequisites);
        continue;
      }
      const known = legacy[exerciseId];
      const id = known?.id ?? `${lesson.casePractice?.id??exerciseId}-skill`;
      entries.push({ id, title: known?.title ?? lesson.title, direction, lessonId: lesson.id, exerciseId, transferId: lesson.transfer?.id, requiredEvidence: [...requiredLabEvidenceIds(lesson),...(lesson.exercise&&lesson.casePractice?[lesson.casePractice.id]:[])], requires: prerequisites });
      current.push(id);
      lessonSkills.set(lesson.id, [id]);
    }
    courseSkills.set(course.id, [...new Set([...required, ...current])]);
  }
  return entries;
}

export const skills = buildSkills();

export function validateSkills(entries: Skill[]) {
  const earlier = new Set<string>();
  const lessons = new Map(catalog.flatMap((course) => course.lessons.map((lesson) => [lesson.id, lesson] as const)));
  for (const skill of entries) {
    const lesson = lessons.get(skill.lessonId);
    if (earlier.has(skill.id) || skill.requires.some((id) => !earlier.has(id)) || (lesson?.exercise?.id??lesson?.casePractice?.id) !== skill.exerciseId || lesson?.transfer?.id !== skill.transferId) {
      throw new Error(`Invalid skill graph or evidence: ${skill.id}`);
    }
    earlier.add(skill.id);
  }
}
validateSkills(skills);

export type SkillStatus = "unassessed" | "knowledge" | "assisted" | "practice" | "verified";

export function evaluateSkills(progress: Progress) {
  const passed = new Set(progress.passed);
  return skills.map((skill) => {
    const evidence = exerciseProgress(progress, skill.exerciseId);
    const alternate = skill.transferId ? exerciseProgress(progress, skill.transferId) : undefined;
    const required = skill.requiredEvidence.map(id=>exerciseProgress(progress,id));
    const status: SkillStatus=assessPracticeEvidence(passed.has(skill.lessonId),evidence,alternate??emptyExercise,required);
    return { ...skill, status };
  });
}
