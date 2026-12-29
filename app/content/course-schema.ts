import { z } from "zod";

export type Locale = "en" | "ru";
const id = z.string().max(128).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const enRu = z.strictObject({ en: z.string().min(1), ru: z.string().min(1) });
const httpsUrl = z.url({ protocol: /^https$/ });
const media = z.string().regex(/^\/media\/[a-z0-9/_-]+\.[a-z0-9]+$/);

export const blockSchema = z.discriminatedUnion("type", [
  z.strictObject({ id, type: z.literal("theory"), heading: enRu, text: enRu }),
  z.strictObject({ id, type: z.literal("markdown"), text: enRu }),
  z.strictObject({ id, type: z.literal("math"), latex: z.string().max(2000) }),
  z.strictObject({ id, type: z.literal("table"), caption: enRu,
    headers: z.array(enRu).min(1).max(10), rows: z.array(z.array(enRu).min(1).max(10)).min(1).max(100),
  }).refine((table) => table.rows.every((row) => row.length === table.headers.length), "Rows must match the table header"),
  z.strictObject({ id, type: z.literal("visualization"), kind: z.enum(["gradient-descent", "vector", "probability", "confusion", "attention", "convolution", "signal", "forecast", "recommendation", "rl"]) }),
  z.strictObject({ id, type: z.literal("linear-fit"), title: enRu,
    points: z.array(z.tuple([z.number().min(-1000).max(1000), z.number().min(-1000).max(1000)])).min(2).max(100),
    weight: z.number().min(-5).max(5), bias: z.number().min(-10).max(10),
  }),
  z.strictObject({ id, type: z.literal("code"), language: z.literal("python"), code: z.string().max(16000), runtime: z.enum(["browser", "local"]).optional(), expectedOutput: z.string().max(8192).optional() }),
  z.strictObject({ id, type: z.literal("figure"), src: media, caption: enRu, alt: enRu }),
  z.strictObject({ id, type: z.literal("link"), href: httpsUrl, title: enRu }),
  z.strictObject({
    id, type: z.literal("youtube-lecture"),
    videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
    title: enRu, author: z.string().min(1).max(200),
    language: z.enum(["en", "ru"]), source: httpsUrl, variantGroup: id.optional(), startSeconds: z.number().int().nonnegative().max(14400).optional(),
  }),
  z.strictObject({
    id, type: z.literal("video"), src: media, caption: enRu,
    subtitles: z.strictObject({ en: media, ru: media }),
    transcript: z.array(z.strictObject({ time: z.number().nonnegative(), text: enRu })),
  }),
]);

export const exerciseSchema = z.strictObject({
  id,
  title: enRu,
  description: enRu,
  starter: z.string().min(1).max(16000),
  hint: enRu,
  explanation: enRu,
  solution: z.string().min(1).max(16000),
  checks: z.array(z.strictObject({ label: enRu, expression: z.string().min(1).max(500) })).min(1).max(8),
});
export type Exercise = z.infer<typeof exerciseSchema>;

export const sqlPracticeSchema = z.strictObject({
  id, title: enRu, description: enRu,
  setup: z.string().max(16000), starter: z.string().min(1).max(16000),
  hint: enRu, explanation: enRu, solution: z.string().min(1).max(16000),
  checks: z.array(z.strictObject({
    label: enRu, query: z.string().min(1).max(3000).optional(),
    columns: z.array(z.string().max(200)).max(30),
    rows: z.array(z.array(z.union([z.string().max(1000),z.number().finite(),z.null()])).max(30)).max(100),
  }).refine(v=>v.rows.every(row=>row.length===v.columns.length),"SQL rows and columns must agree")).min(1).max(8),
});
export type SqlPractice = z.infer<typeof sqlPracticeSchema>;

export const casePracticeSchema = z.strictObject({
  id, title:enRu, brief:enRu,
  artifacts:z.array(z.strictObject({id,label:enRu,content:enRu})).min(2).max(12),
  steps:z.array(z.strictObject({id,question:enRu,choices:z.array(z.strictObject({id,label:enRu})).min(2).max(6),correct:id,explanation:enRu}).refine(step=>new Set(step.choices.map(c=>c.id)).size===step.choices.length&&step.choices.some(c=>c.id===step.correct),"Case answer must reference a unique choice")).min(3).max(12),
}).refine(task=>new Set(task.steps.map(step=>step.id)).size===task.steps.length&&new Set(task.artifacts.map(artifact=>artifact.id)).size===task.artifacts.length,"Case step and artifact IDs must be unique");
export type CasePractice = z.infer<typeof casePracticeSchema>;

const lessonSchema = z.strictObject({
  id,
  kind: z.literal("practicum").optional(),
  minutes: z.number().int().positive(),
  title: enRu,
  summary: enRu,
  prerequisites: z.array(id),
  blocks: z.array(blockSchema).min(1),
  exercise: exerciseSchema.optional(),
  casePractice: casePracticeSchema.optional(),
  interactive:z.enum(["subnet","segmentation","soc-console","release-gate","secure-input","transport","tls-review","access-matrix","detection-quality","byte-model","hash-check","supply-review","risk-register","dns-cache","container-policy","dfir-timeline","config-review","network-flow","recovery-planning","iac-review","shell-quote","shell-condition","shell-loop","soc-queue","mac-lab","appsec-regression","cloud-controls"]).optional(),
  transfer: exerciseSchema.optional(),
  sqlPractice: z.array(sqlPracticeSchema).min(2).max(4).optional(),
  quiz: z.strictObject({
    question: enRu, promptCode: z.string().min(1).max(2000).optional(), choices: z.array(enRu).min(2), answer: z.number().int().nonnegative(), explanation: enRu,
  }).refine((quiz) => quiz.answer < quiz.choices.length, "The answer must match one of the choices"),
});

export const courseSchema = z.strictObject({
  id,
  direction: id,
  requires: z.array(id).default([]),
  module: id,
  modules: z.array(z.strictObject({ id, title: enRu, lessons: z.array(id).min(1) })).optional(),
  release: z.string().regex(/^\d+\.\d+\.\d+$/),
  title: enRu,
  track: enRu,
  summary: enRu,
  observations: z.array(z.tuple([z.number(), z.number()])),
  sources: z.array(z.strictObject({
    id, title: enRu, author: z.string().min(1), href: httpsUrl, usage: z.literal("reference"),
  })),
  lessons: z.array(lessonSchema).min(1),
  project: z.strictObject({
    id, title: enRu, summary: enRu, steps: z.array(enRu).min(1).max(20),
    brief: z.strictObject({data:enRu, deliverables:enRu, criteria:enRu, lessons:z.array(id).min(1).max(12)}).optional(),
    dataset: z.string().regex(/^\/datasets\/[a-z0-9_-]+\.csv$/).optional(),
    exercise: exerciseSchema.optional(),
  }).optional(),
}).superRefine((course, ctx) => {
  if (course.modules) {
    const ordered = course.modules.flatMap((module) => module.lessons);
    const uniqueModules = new Set(course.modules.map((module) => module.id));
    if (uniqueModules.size !== course.modules.length || ordered.length !== course.lessons.length || ordered.some((id, index) => id !== course.lessons[index].id)) {
      ctx.addIssue({ code: "custom", path: ["modules"], message: "Modules must have unique IDs and reference every lesson exactly once in curriculum order" });
    }
  }
  if(course.project?.brief&&(new Set(course.project.brief.lessons).size!==course.project.brief.lessons.length||course.project.brief.lessons.some(id=>!course.lessons.some(lesson=>lesson.id===id))))ctx.addIssue({code:"custom",path:["project","brief","lessons"],message:"Project references must be unique lessons within the course"});
  const earlier = new Set<string>();
  course.lessons.forEach((lesson, index) => {
    if (earlier.has(lesson.id) || lesson.prerequisites.some((prerequisite) => !earlier.has(prerequisite))) {
      ctx.addIssue({ code: "custom", path: ["lessons", index], message: "Lesson IDs must be unique and prerequisites must precede the lesson" });
    }
    earlier.add(lesson.id);
    if(lesson.sqlPractice && new Set(lesson.sqlPractice.map(task=>task.id)).size!==lesson.sqlPractice.length){ctx.addIssue({code:"custom",path:["lessons",index,"sqlPractice"],message:"SQL practice IDs must be unique"});}
    if (lesson.transfer && !lesson.exercise) ctx.addIssue({code:"custom",path:["lessons",index,"transfer"],message:"An alternative task requires a primary exercise"});
    const lectureGroups = new Map<string, Set<string>>();
    for (const block of lesson.blocks) if(block.type==="youtube-lecture"&&block.variantGroup){
      const languages=lectureGroups.get(block.variantGroup)??new Set<string>();
      if(languages.has(block.language))ctx.addIssue({code:"custom",path:["lessons",index,"blocks"],message:"Lecture variants must have distinct languages"});
      languages.add(block.language);lectureGroups.set(block.variantGroup,languages);
    }
    for(const languages of lectureGroups.values()) if(languages.size!==2)ctx.addIssue({code:"custom",path:["lessons",index,"blocks"],message:"Lecture variant groups require Russian and English alternatives"});
    if (new Set(lesson.blocks.map((block) => block.id)).size !== lesson.blocks.length) {
      ctx.addIssue({ code: "custom", path: ["lessons", index, "blocks"], message: "Block IDs must be unique within a lesson" });
    }
  });
});

export type LessonBlock = z.infer<typeof blockSchema>;
export type Course = z.infer<typeof courseSchema>;
