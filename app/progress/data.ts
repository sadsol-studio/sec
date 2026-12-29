import { z } from "zod";

export const maxNotes = 100;
export const maxNoteLength = 4000;
export const maxBackupBytes = 4 * 1024 * 1024;

const lessonId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,127}$/);
const note = z.strictObject({
  id: z.uuid(),
  importedFrom: z.uuid().optional(),
  lessonId,
  text: z.string().trim().min(1).max(maxNoteLength),
});

export const goalSchema = z.enum(["foundations", "evaluation", "implementation"]);
export const careerGoalIds = ["pentest-auditor", "red-team", "soc-analyst", "blue-team", "purple-team", "devsecops-engineer", "appsec-engineer", "network-security", "dfir-analyst", "cloud-security", "grc-analyst", "security-engineer", "ai-security", "threat-intelligence", "iam", "malware-analysis", "mobile-security", "ot-ics", "vulnerability-management", "security-architecture", "privacy"] as const;
export const careerGoalSchema = z.discriminatedUnion("id", [
  z.strictObject({ id: z.enum(careerGoalIds) }),
  z.strictObject({ id: z.literal("custom"), title: z.string().trim().min(1).max(140) }),
]);
export type CareerGoal = z.infer<typeof careerGoalSchema>;
export const readinessSchema = z.strictObject({
  goal: z.enum([...careerGoalIds, "custom"]),
  answers: z.record(lessonId, z.boolean()).refine((answers) => Object.keys(answers).length <= 36),
  completedAt: z.iso.datetime(),
});
export type ReadinessAssessment = z.infer<typeof readinessSchema>;

export const planSchema = z.strictObject({
  goal: goalSchema,
  diagnostic: z.tuple([z.boolean(), z.boolean(), z.boolean()]),
});
export type StudyPlan = z.infer<typeof planSchema>;

export const exerciseProgressSchema = z.strictObject({
  draft: z.string().max(16000).nullable(),
  revealed: z.boolean(),
  assisted: z.boolean(),
  independent: z.boolean(),
});
export const emptyExercise = { draft: null, revealed: false, assisted: false, independent: false };

const studyDaysSchema = z.record(z.iso.date(), z.number().int().min(0).max(86400)).refine((days) => Object.keys(days).length <= 730);
const submissionSchema = z.strictObject({
  reflection: z.string().max(4000),
  link: z.url({protocol:/^https$/}).max(500).nullable(),
  completed: z.boolean(),
  updatedAt: z.iso.datetime(),
});
export type ProjectSubmission = z.infer<typeof submissionSchema>;
const historyEventSchema = z.strictObject({ id: z.uuid(), at: z.iso.datetime(), kind: z.enum(["lesson", "quiz", "practice", "assisted"]), target: lessonId });

export const progressSchema = z.strictObject({
  completed: z.array(lessonId).max(2000),
  passed: z.array(lessonId).max(2000),
  lastLesson: lessonId.nullable(),
  plan: planSchema.nullable().default(null),
  careerGoal: careerGoalSchema.nullable().default(null),
  readiness: readinessSchema.nullable().default(null),
  weeklyMinutes: z.number().int().min(5).max(10080).nullable().default(null),
  studyDays: studyDaysSchema.default({}),
  submissions: z.record(lessonId,submissionSchema).refine(submissions=>Object.keys(submissions).length<=500 && new TextEncoder().encode(JSON.stringify(submissions)).length<=500000).default({}),
  history: z.array(historyEventSchema).max(250).refine((events) => new Set(events.map(({ id }) => id)).size === events.length).default([]),
  python: exerciseProgressSchema.default(emptyExercise),
  exercises: z.record(lessonId, exerciseProgressSchema).refine(
    (exercises) => Object.keys(exercises).length <= 2500 && new TextEncoder().encode(JSON.stringify(exercises)).length <= 2_300_000,
    "Exercises exceed the local progress limit",
  ).default({}),
  notes: z.array(note).max(maxNotes).refine(
    (notes) => new Set(notes.map(({ id }) => id)).size === notes.length,
  ),
});

export const backupSchema = z.strictObject({
  formatVersion: z.union([z.literal(1), z.literal(2)]),
  exportedAt: z.iso.datetime(),
  progress: progressSchema,
});

export type ExerciseProgress = z.infer<typeof exerciseProgressSchema>;
export type Progress = z.infer<typeof progressSchema>;
export type LessonNote = z.infer<typeof note>;
export type ProgressBackup = z.infer<typeof backupSchema>;

export const emptyProgress: Progress = { completed: [], passed: [], lastLesson: null, notes: [], plan: null, careerGoal: null, readiness: null, weeklyMinutes: null, studyDays: {}, submissions: {}, history: [], python: emptyExercise, exercises: {} };

function legacyIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => lessonId.safeParse(id).success))].slice(0, 2000);
}

export function readLegacyProgress(raw: string | null): Progress {
  try {
    const record = JSON.parse(raw ?? "null");
    if (!record || !Array.isArray(record.completed) || !Array.isArray(record.passed)) return emptyProgress;
    const lastLesson = lessonId.safeParse(record.lastLesson);
    return {
      ...emptyProgress,
      completed: legacyIds(record.completed),
      passed: legacyIds(record.passed),
      lastLesson: lastLesson.success ? lastLesson.data : null,
      notes: [],
    };
  } catch {
    return emptyProgress;
  }
}

export function mergeExerciseProgress(current: ExerciseProgress, incoming: ExerciseProgress): ExerciseProgress {
  return {
    draft: current.draft ?? incoming.draft,
    independent: current.independent || incoming.independent,
    assisted: current.assisted || incoming.assisted,
    revealed: current.revealed || incoming.revealed,
  };
}

export const legacyExerciseId = "regression-mse";
export function exerciseProgress(progress: Progress, id: string): ExerciseProgress {
  return id === legacyExerciseId ? progress.python : progress.exercises[id] ?? emptyExercise;
}

export type HistoryEvent = z.infer<typeof historyEventSchema>;

export function mergeHistory(current: HistoryEvent[], incoming: HistoryEvent[]) {
  return [...new Map([...incoming, ...current].map((event) => [event.id, event])).values()]
    .sort((a,b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)).slice(-250);
}

export function addHistory(progress: Progress, kind: HistoryEvent["kind"], target: string): Progress {
  return { ...progress, history: mergeHistory(progress.history, [{ id: crypto.randomUUID(), at: new Date().toISOString(), kind, target }]) };
}

export function trimStudyDays(days: Progress["studyDays"]) {
  return Object.fromEntries(Object.entries(days).sort(([a],[b]) => a.localeCompare(b)).slice(-730));
}

function mergeStudyDays(current: Progress["studyDays"], incoming: Progress["studyDays"]) {
  return trimStudyDays(Object.fromEntries([...new Set([...Object.keys(current), ...Object.keys(incoming)])].map((day) => [
    day, Math.max(current[day] ?? 0, incoming[day] ?? 0),
  ])));
}

export function mergeProgress(current: Progress, incoming: Progress): Progress {
  const notes = [...current.notes];
  const ids = new Set(notes.map(({ id }) => id));
  for (const incomingNote of incoming.notes) {
    const origin = incomingNote.importedFrom ?? incomingNote.id;
    const existing = notes.some((note) => (
      (note.importedFrom ?? note.id) === origin && note.lessonId === incomingNote.lessonId && note.text === incomingNote.text
    ));
    if (existing) continue;
    const note = ids.has(incomingNote.id)
      ? { ...incomingNote, id: crypto.randomUUID(), importedFrom: origin }
      : incomingNote;
    ids.add(note.id);
    notes.push(note);
  }
  const careerGoal = current.careerGoal ?? incoming.careerGoal;
  const readiness = [current.readiness,incoming.readiness].find(entry=>entry && entry.goal===careerGoal?.id)??null;
  return progressSchema.parse({
    completed: [...new Set([...current.completed, ...incoming.completed])],
    passed: [...new Set([...current.passed, ...incoming.passed])],
    lastLesson: current.lastLesson ?? incoming.lastLesson,
    plan: current.plan ?? incoming.plan,
    careerGoal,
    readiness,
    weeklyMinutes: current.weeklyMinutes ?? incoming.weeklyMinutes,
    studyDays: mergeStudyDays(current.studyDays, incoming.studyDays),
    submissions: Object.fromEntries([...new Set([...Object.keys(current.submissions), ...Object.keys(incoming.submissions)])].map(id=>{
      const a=current.submissions[id], b=incoming.submissions[id];
      return [id, !a ? b : !b ? a : a.updatedAt >= b.updatedAt ? a : b];
    })) ,
    history: mergeHistory(current.history, incoming.history),
    python: mergeExerciseProgress(current.python, incoming.python),
    exercises: Object.fromEntries([...new Set([...Object.keys(current.exercises), ...Object.keys(incoming.exercises)])].map((id) => [
      id,
      mergeExerciseProgress(current.exercises[id] ?? emptyExercise, incoming.exercises[id] ?? emptyExercise),
    ])),
    notes,
  });
}

export function createBackup(progress: Progress): ProgressBackup {
  return { formatVersion: 2, exportedAt: new Date().toISOString(), progress };
}

export async function readBackup(file: File): Promise<ProgressBackup> {
  if (file.size > maxBackupBytes) throw new Error("Backup exceeds size limit");
  return backupSchema.parse(JSON.parse(await file.text()));
}
