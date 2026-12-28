import regression from "../../content/courses/linear-regression.json" with { type: "json" };
import python from "../../content/courses/python-foundations.json" with { type: "json" };
import { courseSchema, type Course } from "./course-schema";

export function validateCatalog(manifests: unknown[]): Course[] {
  const courses = manifests.map((manifest) => courseSchema.parse(manifest));
  const courseIds = new Set<string>();
  const lessonIds = new Set<string>();
  const exerciseIds = new Set<string>();
  const projectIds = new Set<string>();
  for (const course of courses) {
    if (courseIds.has(course.id)) throw new Error(`Duplicate course ID: ${course.id}`);
    if (course.requires.some((id) => !courseIds.has(id))) {
      throw new Error(`Course prerequisites must occur earlier: ${course.id}`);
    }
    courseIds.add(course.id);
    for (const lesson of course.lessons) {
      if (lessonIds.has(lesson.id)) throw new Error(`Duplicate lesson ID: ${lesson.id}`);
      lessonIds.add(lesson.id);
      if (lesson.exercise) {
        if (exerciseIds.has(lesson.exercise.id)) throw new Error(`Duplicate exercise ID: ${lesson.exercise.id}`);
        exerciseIds.add(lesson.exercise.id);
      }
    }
    if (course.project) {
      if (projectIds.has(course.project.id)) throw new Error(`Duplicate project ID: ${course.project.id}`);
      projectIds.add(course.project.id);
      if (course.project.exercise) {
        if (exerciseIds.has(course.project.exercise.id)) throw new Error(`Duplicate exercise ID: ${course.project.exercise.id}`);
        exerciseIds.add(course.project.exercise.id);
      }
    }
  }
  if (!courses.length) throw new Error("The course catalog is empty");
  return courses;
}

export const catalog = validateCatalog([python, regression]);
export function getCourse(id: string | null | undefined) {
  return catalog.find((course) => course.id === id);
}
export function courseForLesson(id: string | null) {
  return catalog.find((course) => course.lessons.some((lesson) => lesson.id === id));
}
export function coursePath(courseId: string) {
  return `/courses/${courseId}`;
}
export function catalogLessonPath(courseId: string, lessonId: string) {
  return `${coursePath(courseId)}/${lessonId}`;
}

export function projectPath(courseId: string, projectId: string) {
  return `/projects/${courseId}/${projectId}`;
}
