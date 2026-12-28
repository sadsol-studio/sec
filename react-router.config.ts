import type { Config } from "@react-router/dev/config";
import { catalog, coursePath, catalogLessonPath } from "./app/content/catalog";

export default {
  async prerender() {
    return ["en", "ru"].flatMap((locale) => [
      `/${locale}/courses`,
      ...catalog.flatMap((course) => [
        `/${locale}${coursePath(course.id)}`,
        ...course.lessons.map(({ id }) => `/${locale}${catalogLessonPath(course.id, id)}`),
      ]),
    ]);
  },
} satisfies Config;
