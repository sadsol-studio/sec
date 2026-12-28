import { mergeProgress, progressSchema, type Progress } from "./data";

export const sameData = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

function reconcileList(base: string[], local: string[], remote: string[]) {
  const removed = new Set(base.filter((item) => !local.includes(item)));
  return [...new Set([
    ...remote.filter((item) => !removed.has(item)),
    ...local.filter((item) => !base.includes(item)),
  ])];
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

  return progressSchema.parse({
    completed: reconcileList(base.completed, local.completed, remote.completed),
    passed: reconcileList(base.passed, local.passed, remote.passed),
    lastLesson: local.lastLesson === base.lastLesson ? remote.lastLesson : local.lastLesson,
    plan: sameData(local.plan, base.plan) ? remote.plan : local.plan,
    python: {
      draft: base.python.draft === local.python.draft ? remote.python.draft : local.python.draft,
      assisted: base.python.assisted === local.python.assisted ? remote.python.assisted : local.python.assisted,
      independent: base.python.independent === local.python.independent ? remote.python.independent : local.python.independent,
      revealed: base.python.revealed === local.python.revealed ? remote.python.revealed : local.python.revealed,
    },
    notes,
  });
}
