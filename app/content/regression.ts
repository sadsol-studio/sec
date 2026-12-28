import { getCourse, catalogLessonPath } from "./catalog";
export type { Locale } from "./course-schema";

export const course = getCourse("linear-regression")!;
export const observations = course.observations;
export function lessonPath(id: string) { return catalogLessonPath(course.id, id); }
