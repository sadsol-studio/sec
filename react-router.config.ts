import type { Config } from "@react-router/dev/config";
import { catalog, coursePath, catalogLessonPath, projectPath } from "./app/content/catalog";

export default {
  async prerender() {
    return ["en", "ru"].flatMap((locale) => [
      `/${locale}/home`,
      `/${locale}/courses`,
      `/${locale}/projects`,
      ...catalog.flatMap((course) => [
        `/${locale}${coursePath(course.id)}`,
        ...(course.project ? [`/${locale}${projectPath(course.id, course.project.id)}`] : []),
        ...course.lessons.map(({ id }) => `/${locale}${catalogLessonPath(course.id, id)}`),
      ]),
    ]);
  },
} satisfies Config;
