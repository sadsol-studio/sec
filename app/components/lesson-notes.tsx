import { useState, type FormEvent } from "react";
import type { Locale } from "../content/regression";
import type { LearningState } from "../learning-state";
import { maxNoteLength, maxNotes, type LessonNote } from "../progress/data";

export function LessonNotes({ locale, state, lessonId }: { locale: Locale; state: LearningState; lessonId: string }) {
  const ru = locale === "ru";
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<LessonNote | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const notes = state.progress.notes.filter((note) => note.lessonId === lessonId);
  const limitReached = state.progress.notes.length >= maxNotes;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || working) return;
    setWorking(true);
    setError(false);
    setMessage("");
    try {
      if (editing) await state.changeNote({ ...editing, text: draft });
      else await state.addNote(lessonId, draft);
      setDraft("");
      setEditing(null);
      setMessage(ru ? "Заметка сохранена." : "Note saved.");
    } catch {
      setError(true);
    } finally {
      setWorking(false);
    }
  }

  async function remove(id: string) {
    if (working) return;
    setWorking(true);
    setError(false);
    setMessage("");
    try {
      await state.removeNote(id);
      if (editing?.id === id) {
        setEditing(null);
        setDraft("");
      }
      setMessage(ru ? "Заметка удалена." : "Note removed.");
    } catch {
      setError(true);
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="reader-section lesson-notes" aria-labelledby="lesson-notes-heading">
      <h2 id="lesson-notes-heading">{ru ? "Мои заметки" : "My notes"}</h2>
      {notes.length > 0 && (
        <ul className="notes-list">
          {notes.map((note) => <li key={note.id}>
            <p>{note.text}</p>
            <div className="note-actions">
              <button type="button" className="text-button" disabled={working} onClick={() => { setEditing(note); setDraft(note.text); }}>{ru ? "Изменить" : "Edit"}</button>
              <button type="button" className="text-button" disabled={working} onClick={() => void remove(note.id)}>{ru ? "Удалить" : "Remove"}</button>
            </div>
          </li>)}
        </ul>
      )}
      <form onSubmit={(event) => void save(event)}>
        <label htmlFor="lesson-note">{editing ? (ru ? "Изменить заметку" : "Edit note") : (ru ? "Новая заметка" : "New note")}</label>
        <textarea
          id="lesson-note"
          value={draft}
          rows={3}
          maxLength={maxNoteLength}
          onChange={(event) => setDraft(event.currentTarget.value)}
          disabled={!state.ready || working || (limitReached && !editing)}
        />
        <div className="note-actions">
          <button type="submit" className="button secondary" disabled={!state.ready || !draft.trim() || working || (limitReached && !editing)}>
            {ru ? "Сохранить заметку" : "Save note"}
          </button>
          {editing && <button type="button" className="text-button" onClick={() => { setEditing(null); setDraft(""); }}>{ru ? "Отмена" : "Cancel"}</button>}
        </div>
      </form>
      {limitReached && !editing && <p className="feedback">{ru ? "Достигнут предел заметок. Удалите одну, чтобы добавить новую." : "Your notes are full. Remove one to add another."}</p>}
      {message && <p className="feedback" role="status">{message}</p>}
      {error && <p className="feedback" role="alert">{ru ? "Не удалось сохранить изменения." : "Could not save the change."}</p>}
    </section>
  );
}
