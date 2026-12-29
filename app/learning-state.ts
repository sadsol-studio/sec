import { useCallback, useEffect, useRef, useState } from "react";
import { emptyProgress, addHistory, trimStudyDays, exerciseProgress, legacyExerciseId, maxNoteLength, maxNotes, mergeProgress, type CareerGoal, type ReadinessAssessment, type ProjectSubmission, type ExerciseProgress, type LessonNote, type Progress, type StudyPlan } from "./progress/data";
import { openProgressStorage, type ProgressStorage } from "./progress/storage.client";
import { syncAccount } from "./account/sync.client";

export type Theme = "light" | "dark" | "system";

export function useLearningState(accountId: string | null = null) {
  const [snapshot, setSnapshot] = useState<{ accountId: string | null; value: Progress } | null>(null);
  const saved = snapshot?.accountId === accountId ? snapshot.value : null;
  const syncTimer = useRef<number | undefined>(undefined);
  const [storageMode, setStorageMode] = useState<ProgressStorage["mode"] | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void openProgressStorage(accountId).then(async (storage) => {
      if (!active) return;
      const value = await storage.read();
      if (!active) return;
      setSnapshot({ accountId, value });
      setStorageMode(storage.mode);
      unsubscribe = storage.subscribe((value) => setSnapshot({ accountId, value }));
    }).catch(() => {
      if (active) setStorageError(true);
    });
    try {
      const theme = localStorage.getItem("sadsol.sec.theme");
      if (theme === "light" || theme === "dark") setTheme(theme);
    } catch {}
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [accountId]);

  useEffect(() => {
    if (accountId === null) return;
    const refresh = () => { void syncAccount(accountId).catch(() => {}); };
    refresh();
    const interval = window.setInterval(() => { if (!document.hidden) refresh(); }, 60000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.clearTimeout(syncTimer.current);
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [accountId]);

  const update = useCallback(async (apply: (value: Progress) => Progress) => {
    const storage = await openProgressStorage(accountId);
    await storage.update(apply);
    if (accountId !== null) {
      window.clearTimeout(syncTimer.current);
      syncTimer.current = window.setTimeout(() => { void syncAccount(accountId).catch(() => {}); }, 1500);
    }
  }, [accountId]);

  const recordActivity = useCallback((apply: (value: Progress) => Progress) => {
    void update(apply).then(() => setStorageError(false), () => setStorageError(true));
  }, [update]);

  function toggleLesson(id: string, completed: boolean) {
    recordActivity((value) => {
      const marked = value.completed.includes(id);
      if (marked === completed) return value;
      const next = {
        ...value,
        completed: completed ? [...value.completed, id] : value.completed.filter((item) => item !== id),
        lastLesson: id,
      };
      return completed ? addHistory(next, "lesson", id) : next;
    });
  }

  const visitLesson = useCallback((id: string) => {
    recordActivity((value) => value.lastLesson === id ? value : { ...value, lastLesson: id });
  }, [recordActivity]);

  function passQuiz(id: string) {
    recordActivity((value) => value.passed.includes(id) ? value : addHistory({ ...value, passed: [...value.passed, id] }, "quiz", id));
  }

  function addNote(lessonId: string, value: string) {
    const text = value.trim();
    if (!text || text.length > maxNoteLength) throw new Error("Invalid note");
    const note = { id: crypto.randomUUID(), lessonId, text };
    return update((current) => {
      if (current.notes.length >= maxNotes) throw new Error("Note limit reached");
      return { ...current, notes: [...current.notes, note] };
    });
  }

  function changeNote(note: LessonNote) {
    const text = note.text.trim();
    if (!text || text.length > maxNoteLength) throw new Error("Invalid note");
    return update((current) => ({
      ...current,
      notes: current.notes.map((item) => item.id === note.id ? { ...item, text } : item),
    }));
  }

  function removeNote(id: string) {
    return update((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }));
  }

  function importProgress(value: Progress) {
    return update((current) => mergeProgress(current, value));
  }

  async function clearProgress() {
    await update(() => emptyProgress);
    // Clear local-only assessment workspaces for this identity, preserving other
    // identities, the independent ML platform, and theme preferences.
    const identity=encodeURIComponent(accountId??"guest");
    try {
      const exact=["sadsol.sec.professional.v1:"+identity,"sadsol.sec.lab.v1:"+identity];
      const prefixes=["sadsol.sec.soc.v1:"+identity+":","sadsol.sec.gate.v1:"+identity+":","sadsol.sec.applied.v1:"+identity+":"];
      const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter((key):key is string=>key!==null);
      for(const key of keys)if(exact.includes(key)||prefixes.some(p=>key.startsWith(p)))localStorage.removeItem(key);
    } catch {}
  }

  async function exportProgress() {
    const storage = await openProgressStorage(accountId);
    return storage.read();
  }

  function saveStudyPlan(plan: StudyPlan) {
    return update((value) => ({ ...value, plan }));
  }

  function saveCareerGoal(careerGoal: CareerGoal | null) {
    return update((value) => ({ ...value, careerGoal, readiness: value.readiness?.goal === careerGoal?.id ? value.readiness : null }));
  }

  function saveOnboarding(careerGoal: CareerGoal, readiness: ReadinessAssessment, weeklyMinutes: number) {
    if (careerGoal.id !== readiness.goal) throw new Error("Mismatched career assessment");
    if (!Number.isInteger(weeklyMinutes) || weeklyMinutes<5 || weeklyMinutes>10080) throw new Error("Invalid study schedule");
    return update((value) => ({ ...value, careerGoal, readiness, weeklyMinutes }));
  }

  function saveProjectSubmission(id: string, submission: Omit<ProjectSubmission,"updatedAt">) {
    return update((value) => ({ ...value, submissions:{...value.submissions,[id]:{...submission,updatedAt:new Date().toISOString()}} }));
  }

  function saveReadiness(readiness: ReadinessAssessment) {
    return update((value) => ({ ...value, readiness }));
  }

  function saveWeeklyMinutes(weeklyMinutes: number | null) {
    return update((value) => ({ ...value, weeklyMinutes }));
  }

  const recordStudyTime = useCallback((day: string, seconds: number) => {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 60) return;
    recordActivity((value) => ({
      ...value, studyDays: trimStudyDays({ ...value.studyDays, [day]: Math.min(86400, (value.studyDays[day] ?? 0) + Math.floor(seconds)) }),
    }));
  }, [recordActivity]);

  function updateExercise(id: string, updateFields: Partial<ExerciseProgress>) {
    return update((value) => {
      const previous = exerciseProgress(value, id);
      const next = { ...previous, ...updateFields };
      const updated = id === legacyExerciseId
        ? { ...value, python: next }
        : { ...value, exercises: { ...value.exercises, [id]: next } };
      return next.independent && !previous.independent ? addHistory(updated, "practice", id)
        : next.assisted && !previous.assisted ? addHistory(updated, "assisted", id) : updated;
    });
  }

  async function synchronize() {
    if (accountId) await syncAccount(accountId);
  }

  async function copyGuestData() {
    const guest = await openProgressStorage();
    await importProgress(await guest.read());
    await synchronize();
  }

  function changeTheme(value: Theme) {
    setTheme(value);
    document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem("sadsol.sec.theme", value);
    } catch {}
  }

  return {
    accountId,
    progress: saved ?? emptyProgress,
    ready: saved !== null,
    storageMode,
    storageError,
    theme,
    toggleLesson,
    visitLesson,
    passQuiz,
    addNote,
    changeNote,
    removeNote,
    importProgress,
    clearProgress,
    exportProgress,
    saveStudyPlan,
    saveCareerGoal,
    saveOnboarding,
    saveReadiness,
    saveProjectSubmission,
    saveWeeklyMinutes,
    recordStudyTime,
    updateExercise,
    synchronize,
    copyGuestData,
    changeTheme,
  };
}

export type LearningState = ReturnType<typeof useLearningState>;
