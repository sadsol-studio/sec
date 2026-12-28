import manifest from "../../content/courses/linear-regression.json";
import { courseSchema } from "./course-schema";

export type { Locale } from "./course-schema";

export const course = courseSchema.parse(manifest);
export const observations = course.observations;
export function lessonPath(id: string) { return `/courses/${course.id}/${id}`; }
