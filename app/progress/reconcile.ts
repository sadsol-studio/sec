import { emptyExercise, mergeProgress, mergeHistory, trimStudyDays, progressSchema, type ExerciseProgress, type Progress } from "./data";

export const sameData = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

function reconcileList(base: string[], local: string[], remote: string[]) {
  const removed = new Set(base.filter((item) => !local.includes(item)));
  return [...new Set([
    ...remote.filter((item) => !removed.has(item)),
    ...local.filter((item) => !base.includes(item)),
  ])];
}

function reconcileExercise(base: ExerciseProgress, local: ExerciseProgress, remote: ExerciseProgress): ExerciseProgress {
  return {
    draft: base.draft === local.draft ? remote.draft : local.draft,
    assisted: base.assisted === local.assisted ? remote.assisted : local.assisted,
    independent: base.independent === local.independent ? remote.independent : local.independent,
    revealed: base.revealed === local.revealed ? remote.revealed : local.revealed,
  };
}

function reconcileExercises(base: Progress["exercises"], local: Progress["exercises"], remote: Progress["exercises"]): Progress["exercises"] {
  const results: Progress["exercises"] = {};
  for (const id of new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])) {
    if (sameData(base[id], local[id])) {
      if (remote[id]) results[id] = remote[id];
      continue;
    }
    if (!local[id]) {
      if (remote[id] && !sameData(base[id], remote[id])) results[id] = remote[id];
      continue;
    }
    results[id] = reconcileExercise(base[id] ?? emptyExercise, local[id], remote[id] ?? emptyExercise);
  }
  return results;
}

function reconcileStudyDays(base: Progress["studyDays"], local: Progress["studyDays"], remote: Progress["studyDays"]) {
  const result: Progress["studyDays"] = {};
  for (const day of new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])) {
    if (base[day] === local[day]) {
      if (remote[day] !== undefined) result[day] = remote[day];
    } else if (local[day] === undefined) {
      if (remote[day] !== undefined && remote[day] !== base[day]) result[day] = remote[day];
    } else if (remote[day] === undefined || remote[day] === base[day]) {
      result[day] = local[day];
    } else {
      result[day] = Math.min(86400, Math.max(0, remote[day] + local[day] - (base[day] ?? 0)));
    }
  }
  return trimStudyDays(result);
}

export function reconcileProgress(base: Progress, local: Progress, remote: Progress): Progress {
  if (sameData(base, local)) return remote;
  if (sameData(base, remote)) return local;
  const localNotes = new Map(local.notes.map((note) => [note.id, note]));
  const unchangedRemotely = new Set(base.notes
    .filter((note) => sameData(note, remote.notes.find((item) => item.id === note.id)))
    .map((note) => note.id));
  const removedLocally = new Set(base.notes.filter((note) => !localNotes.has(note.id)).map((note) => note.id));
  const editedLocally = local.notes.filter((note) => !sameData(note, base.notes.find((item) => item.id === note.id)));
  const editedIds = new Set(editedLocally.map((note) => note.id));
  const keptNotes = remote.notes.filter((note) => !unchangedRemotely.has(note.id) || (
    !removedLocally.has(note.id) && !editedIds.has(note.id)
  ));
  const notes = mergeProgress({ ...remote, notes: keptNotes }, { ...remote, notes: editedLocally }).notes;

  const careerGoal = sameData(local.careerGoal,base.careerGoal)?remote.careerGoal:local.careerGoal;
  const preferred = sameData(local.readiness,base.readiness)?remote.readiness:local.readiness;
  const readiness = [preferred,local.readiness,remote.readiness].find(entry=>entry&&entry.goal===careerGoal?.id)??null;
  return progressSchema.parse({
    completed: reconcileList(base.completed, local.completed, remote.completed),
    passed: reconcileList(base.passed, local.passed, remote.passed),
    lastLesson: local.lastLesson === base.lastLesson ? remote.lastLesson : local.lastLesson,
    plan: sameData(local.plan, base.plan) ? remote.plan : local.plan,
    careerGoal,
    readiness,
    weeklyMinutes: base.weeklyMinutes === local.weeklyMinutes ? remote.weeklyMinutes : local.weeklyMinutes,
    studyDays: reconcileStudyDays(base.studyDays, local.studyDays, remote.studyDays),
    submissions: Object.fromEntries([...new Set([...Object.keys(base.submissions),...Object.keys(local.submissions),...Object.keys(remote.submissions)])].flatMap(id=>{
      const b=base.submissions[id], l=local.submissions[id], r=remote.submissions[id];
      const chosen=sameData(l,b)?r:sameData(r,b)?l:!l?r:!r?l:l.updatedAt>=r.updatedAt?l:r;
      return chosen ? [[id,chosen]] : [];
    })),
    history: mergeHistory(
      remote.history.filter((event) => !base.history.some((baseEvent) => baseEvent.id === event.id) || local.history.some((localEvent) => localEvent.id === event.id)),
      local.history.filter((event) => !base.history.some((baseEvent) => baseEvent.id === event.id)),
    ),
    python: reconcileExercise(base.python, local.python, remote.python),
    exercises: reconcileExercises(base.exercises, local.exercises, remote.exercises),
    notes,
  });
}
