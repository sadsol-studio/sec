import type { Config } from "@react-router/dev/config";
import { catalog, coursePath, catalogLessonPath, projectPath } from "./app/content/catalog";

export default {
  routeDiscovery: { mode: "initial" },
  async prerender() {
    return ["en", "ru"].flatMap((locale) => [
      ...["", "/home","/onboarding","/courses","/projects","/paths","/practice","/review","/notebook","/challenges","/career-labs","/data-lab","/laboratory","/contribute","/settings","/profile","/account"].map(path=>`/${locale}${path}`),
      ...catalog.flatMap((course) => [
        `/${locale}${coursePath(course.id)}`,
        ...(course.project ? [`/${locale}${projectPath(course.id, course.project.id)}`] : []),
        ...course.lessons.map(({ id }) => `/${locale}${catalogLessonPath(course.id, id)}`),
      ]),
    ]);
  },
} satisfies Config;
