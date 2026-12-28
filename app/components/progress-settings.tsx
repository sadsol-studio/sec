import { useRef, useState, type ChangeEvent } from "react";
import { ArrowDown, FileArrowUp } from "@phosphor-icons/react";
import type { Locale } from "../content/regression";
import type { LearningState } from "../learning-state";
import { createBackup, maxBackupBytes, readBackup, type ProgressBackup } from "../progress/data";

export function ProgressSettings({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const [backup, setBackup] = useState<ProgressBackup | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const selection = useRef(0);
  const confirmClear = useRef<HTMLDialogElement>(null);

  async function exportFile() {
    setError("");
    try {
      const archive = createBackup(await state.exportProgress());
      const file = new Blob([JSON.stringify(archive, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(file);
      try {
        const link = document.createElement("a");
        link.href = url;
        link.download = "sadsol-ml-progress.json";
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      setError(ru ? "Не удалось экспортировать прогресс." : "Could not export progress.");
    }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    const request = ++selection.current;
    setBackup(null);
    setMessage("");
    setError("");
    if (!file) return;
    if (file.size > maxBackupBytes) {
      setError(ru ? "Выберите файл размером до 4 МиБ." : "Choose a file no larger than 4 MiB.");
      return;
    }
    try {
      const data = await readBackup(file);
      if (request === selection.current) setBackup(data);
    } catch {
      if (request === selection.current) {
        setError(ru ? "Этот файл не является поддерживаемой копией прогресса." : "This file is not a supported progress backup.");
      }
    }
  }

  async function importFile() {
    if (!backup || working) return;
    setWorking(true);
    setError("");
    try {
      await state.importProgress(backup.progress);
      setBackup(null);
      setMessage(ru ? "Прогресс импортирован." : "Progress imported.");
    } catch {
      setError(ru ? "Не удалось объединить данные. Попробуйте файл с меньшим числом записей." : "Could not merge the data. Try a backup with fewer records.");
    } finally {
      setWorking(false);
    }
  }

  async function clearData() {
    if (working) return;
    setWorking(true);
    setMessage("");
    setError("");
    try {
      await state.clearProgress();
      selection.current += 1;
      setBackup(null);
      setMessage(ru ? "Учебные данные удалены." : "Learning data cleared.");
    } catch {
      setError(ru ? "Не удалось удалить учебные данные." : "Could not clear learning data.");
    } finally {
      confirmClear.current?.close();
      setWorking(false);
    }
  }

  return (
    <section className="plain-panel settings-block" aria-labelledby="progress-settings-heading">
      <h2 id="progress-settings-heading">{ru ? "Учебные данные" : "Learning data"}</h2>
      <p>{ru ? "Скачайте прогресс, ответы и заметки одним файлом. Чтобы объединить данные на другом устройстве, откройте этот файл там." : "Keep a copy of your progress, quiz results, and notes. Import it on another device to merge them with your work there."}</p>
      <div className="data-actions">
        <button className="button secondary" type="button" disabled={!state.ready} onClick={() => void exportFile()}>
          <ArrowDown size={17} aria-hidden="true" />{ru ? "Экспорт прогресса" : "Export progress"}
        </button>
        <label className="button secondary file-control">
          <FileArrowUp size={17} aria-hidden="true" />{ru ? "Выбрать файл импорта" : "Import a progress file"}
          <input type="file" disabled={!state.ready || working} accept=".json,application/json" onChange={(event) => void selectFile(event)} />
        </label>
      </div>
      {backup && (
        <div className="backup-preview">
          <p>{ru ? "Файл готов к импорту." : "Ready to import."}</p>
          <button className="button primary" type="button" disabled={working} onClick={() => void importFile()}>
            {ru ? "Импортировать прогресс" : "Import progress"}
          </button>
          <button className="button secondary" type="button" disabled={working} onClick={() => setBackup(null)}>
            {ru ? "Отмена" : "Cancel"}
          </button>
        </div>
      )}
      <button className="text-button clear-progress" type="button" disabled={!state.ready || working} onClick={() => confirmClear.current?.showModal()}>
        {ru ? "Удалить учебные данные" : "Clear learning data"}
      </button>
      <dialog className="confirm-dialog" ref={confirmClear} aria-labelledby="clear-progress-title" onCancel={(event) => {
        if (working) event.preventDefault();
      }}>
        <h2 id="clear-progress-title">{ru ? "Удалить учебные данные?" : "Clear learning data?"}</h2>
        <p>{ru ? "Прогресс, результаты заданий и заметки будут удалены из этого браузера." : "Progress, quiz results, and notes will be removed from this browser."}</p>
        <div className="data-actions">
          <button type="button" className="button secondary" disabled={working} onClick={() => confirmClear.current?.close()}>{ru ? "Отмена" : "Cancel"}</button>
          <button type="button" className="button primary" disabled={working} onClick={() => void clearData()}>{ru ? "Удалить данные" : "Clear data"}</button>
        </div>
      </dialog>
      {message && <p className="feedback" role="status">{message}</p>}
      {error && <p className="feedback" role="alert">{error}</p>}
    </section>
  );
}
