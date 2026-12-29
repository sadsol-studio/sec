import { getCourse, catalogLessonPath } from "./catalog";
export type { Locale } from "./course-schema";
export const course=getCourse("security-foundations")!;
export const observations: [number,number][]=[];
export const lessonPath=(id:string)=>catalogLessonPath(course.id,id);
