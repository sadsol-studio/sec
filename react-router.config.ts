import type { Config } from "@react-router/dev/config";
import { course, lessonPath } from "./app/content/regression";

export default {
  async prerender() {
    return ["en", "ru"].flatMap((locale) => [
      `/${locale}/courses`,
      ...course.lessons.map(({ id }) => `/${locale}${lessonPath(id)}`),
    ]);
  },
} satisfies Config;
