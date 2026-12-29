import { useEffect, useState } from "react";
import { courseSchema, type Locale } from "../content/course-schema";
import {
  type Kind, type Event, type Draft, type Lesson, type Validation,
  MAX_LENGTH, contributionStorageKey, CHECKS, EVENTS, json, isId, append, fresh, parse, validate, loadStored, zodIssues,
} from "./contribution-model";
import "./contribution-lab.css";

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([json(data)+"\n"], {type:"application/json"}));
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function blockPreview(block: Lesson["blocks"][number], locale: Locale): string {
  switch(block.type) {
    case "theory": return block.heading[locale] + "\n" + block.text[locale];
    case "markdown": return block.text[locale];
    case "math": return block.latex;
    case "table": return block.caption[locale] + "\n" + block.headers.map(x=>x[locale]).join(" | ");
    case "code": return block.code;
    case "link": return block.title[locale] + "\n" + block.href;
    case "youtube-lecture": return block.title[locale] + " — " + block.author + "\nYouTube ID: " + block.videoId;
    case "figure": return block.caption[locale] + "\n" + block.src;
    case "video": return block.caption[locale] + "\n" + block.src;
    case "visualization": return block.kind;
    case "linear-fit": return block.title[locale];
    default: return "";
  }
}
export function ContributionLab({ locale, accountId }: { locale: Locale; accountId?: string | null }) {
  const storageKey = contributionStorageKey(accountId);
  // Remount on identity change before displaying any other identity's data.
  return <ContributionLabInner key={storageKey} locale={locale} storageKey={storageKey}/>;
}
function ContributionLabInner({ locale, storageKey }: { locale: Locale; storageKey: string }) {
  const tr = (en:string,ru:string) => locale === "ru" ? ru : en;
  // SSR does not consult the visitor's local storage or generate dated output.
  const [draft,setDraft] = useState<Draft>(()=>({...fresh("course"), history:[]}));
  const [mounted,setMounted] = useState(false);
  const [validation,setValidation] = useState<Validation|null>(null);
  const [notice,setNotice] = useState("");
  const [storageError,setStorageError] = useState(false);
  const [note,setNote] = useState("");
  const [selectedLesson,setSelectedLesson] = useState("");
  useEffect(()=>{
    const restored=loadStored(storageKey);
    const initial=restored ?? fresh("course");
    setDraft(initial);
    if (restored?.status !== undefined && restored.status !== "draft") {
      const restoredValidation = validate(restored);
      setValidation(restoredValidation);
      setSelectedLesson(restoredValidation.course?.lessons[0]?.id ?? "");
    }
    setMounted(true);
  },[storageKey]);
  useEffect(()=>{
    if (!mounted) return;
    try {
      localStorage.setItem(storageKey, json(draft));
      setStorageError(false);
    } catch {setStorageError(true);}
  },[draft,mounted,storageKey]);
  function clearReview(next: Draft, event: Event="edited") {
    setValidation(null);setNotice("");setSelectedLesson("");
    setDraft({...next, status:"draft", checks:[], history:
      draft.status !== "draft" || event !== "edited" ? append(next,event) : next.history});
  }
  function newDraft(kind:Kind) {
    // Avoid discarding pending work invisibly: always require an explicit browser confirmation.
    if (!window.confirm(tr("Replace this local draft? Export any changes you want to keep first.","Заменить локальный черновик? Сначала экспортируйте изменения, которые хотите сохранить."))) return;
    setDraft(fresh(kind, draft.history));setValidation(null);setNotice("");setSelectedLesson("");
  }
  async function importFile(file: File | undefined, asContext: boolean) {
    if (!file) return;
    try {
      if (file.size > MAX_LENGTH) throw new Error("File is too large");
      const originalText = await file.text();
      const value = parse(originalText);
      if (asContext) {
        const result=courseSchema.safeParse(value);
        if (!result.success) {setNotice(tr("Course context is invalid: ","Контекст курса неверен: ")+zodIssues(result.error).slice(0,3).map(i=>i.path+": "+i.message).join("; "));return;}
        const contextText = json(result.data);
        clearReview({...draft,context:contextText.length > MAX_LENGTH ? originalText : contextText,targetCourse:result.data.id},"context");return;
      }
      if (!window.confirm(tr("Replace the current draft with imported JSON?","Заменить текущий черновик импортированным JSON?"))) return;
      // Invalid fields within a syntactically valid object remain editable, so users can fix errors.
      const kind:Kind = value && typeof value === "object" && Object.hasOwn(value,"lessons") ? "course" : "lesson";
      const formatted = json(value);
      clearReview({...draft,kind,text:formatted.length > MAX_LENGTH ? originalText : formatted,targetCourse:"",context:"",originalLesson:""},"imported");
    } catch (e) {setNotice(tr("Import failed: ","Не удалось импортировать: ")+(e instanceof Error ? e.message : "Invalid JSON"));}
  }
  function checkSchema() {
    const result=validate(draft);setValidation(result);setNotice("");
    setDraft(d=>({...d,status:result.issues.length ? "draft":"checked",checks:result.issues.length?[]:d.checks,history:append(d,result.issues.length?"failed":"checked")}));
    if(result.course) setSelectedLesson(result.course.lessons[0]?.id ?? "");
  }
  function extractLesson() {
    const course=validation?.course;
    const lesson=course?.lessons.find(l=>l.id===selectedLesson);
    if (!course || !lesson) return;
    clearReview({...draft,kind:"lesson",text:json(lesson),targetCourse:course.id,context:json(course),originalLesson:lesson.id},"extracted");
  }
  function toggleCheck(id:string,checked:boolean) {
    setDraft(d=>({...d,checks:checked?[...d.checks.filter(x=>x!==id),id]:d.checks.filter(x=>x!==id),
      status:"checked",history:append(d,"review")}));
  }
  function addNote() {
    if (!note.trim()) return;
    setDraft(d=>({...d,history:append(d,"review",note.trim().slice(0,1000))}));setNote("");
  }
  const valid = validation !== null && validation.issues.length===0 && (draft.status==="checked"||draft.status==="ready");
  const resultCourse = valid ? validation.course ?? validation.merged : undefined;
  const resultLesson = valid ? validation.lesson : undefined;
  const ready = valid && validation.contextual && draft.checks.length===CHECKS.length;
  const courseId = resultCourse?.id ?? draft.targetCourse;
  function markReady() {
    if(!ready) return;
    setDraft(d=>({...d,status:"ready",history:append(d,"ready")}));
  }
  function exportProposal() {
    if (!valid || !isId(courseId)) return;
    download(courseId+"-change-proposal.json", {
      format:"sadsol-course-change-v1", targetPath:"content/courses/"+courseId+".json",
      kind:draft.kind, status:draft.status, submitted:false, contextualValidation:validation.contextual,
      review:CHECKS.map(c=>({id:c.id,attestedByLocalReviewer:draft.checks.includes(c.id)})),
      history:draft.history, change:draft.kind==="course"?resultCourse:resultLesson,
      ...(draft.kind==="lesson"&&resultCourse?{mergedCourse:resultCourse}:{}),
      limitations:["Schema and local reviewer checklist only; no imported content was executed.","No GitHub request was made. Global catalog checks, tests, rights review and maintainer approval remain external."],
    });
  }
  const statusText = draft.status === "ready" ? tr("Ready for PR (local)","Готово к PR (локально)") :
    draft.status === "checked" ? tr("Checked locally (schema)","Проверено локально (схема)") : tr("Draft","Черновик");
  return <section className="contribution-lab" aria-label={tr("Contribution workspace","Рабочее пространство вклада")}>
    <header className="contribution-intro">
      <div><p className="contribution-eyebrow">{tr("Community authoring","Соавторство сообщества")}</p>
      <h2>{tr("Create and review a contribution","Создайте и проверьте вклад")}</h2>
      <p>{tr("Edit a course or a single lesson here. Drafts and review history stay in this browser, scoped to the current account or guest session; nothing is published or executed. Local storage is not encrypted; do not include private data or credentials.","Редактируйте курс или отдельный урок. Черновики и история ревью хранятся в этом браузере отдельно для текущего аккаунта или гостя; ничего не публикуется и не исполняется. Локальное хранилище не шифруется; не добавляйте личные данные и секреты.")}</p></div>
      <span className="contribution-status" data-state={draft.status} data-testid="contribution-status">{statusText}</span>
    </header>
    <div className="contribution-tools">
      <button type="button" disabled={!mounted} onClick={()=>newDraft("course")}>{tr("New course","Новый курс")}</button>
      <button type="button" disabled={!mounted} onClick={()=>newDraft("lesson")}>{tr("New lesson","Новый урок")}</button>
      <label className="contribution-import">{tr("Import JSON","Импорт JSON")}
        <input type="file" accept=".json,application/json" aria-label={tr("Import JSON","Импорт JSON")} disabled={!mounted} onChange={e=>{void importFile(e.target.files?.[0],false);e.target.value="";}}/>
      </label>
      <span className="contribution-caption">{tr("Up to 1 MB; draft autosaved locally","До 1 МБ; локальное автосохранение")}</span>
    </div>
    {storageError && <p role="alert">{tr("Local storage is unavailable or full. Export your draft before leaving.","Локальное хранилище недоступно или переполнено. Экспортируйте черновик перед уходом.")}</p>}
    {notice && <p role="alert">{notice}</p>}
    {draft.kind==="lesson" && <div className="contribution-context">
      <label>{tr("Target course ID","ID целевого курса")}<input value={draft.targetCourse} maxLength={128} onChange={e=>clearReview({...draft,targetCourse:e.target.value})} disabled={!!draft.context} placeholder="python-foundations"/></label>
      <label className="contribution-import">{tr("Attach course context JSON","Добавить JSON целого курса для проверки")}
        <input type="file" accept=".json,application/json" aria-label={tr("Attach course context JSON","Добавить JSON целого курса для проверки")} onChange={e=>{void importFile(e.target.files?.[0],true);e.target.value="";}}/>
      </label>
      {draft.context && <button type="button" onClick={()=>clearReview({...draft,context:"",originalLesson:""})}>{tr("Detach context","Отсоединить контекст")}</button>}
      <p className="contribution-caption">{draft.context ? tr("The lesson will replace its matching ID or be appended to the last module. Full course schema is rechecked.","Урок заменит совпадающий ID или добавится в последний модуль. Схема всего курса проверяется заново.") :
        tr("Attach the actual course to validate lesson placement and prerequisites before marking ready.","Добавьте фактический курс, чтобы проверить место урока и зависимости перед готовностью к PR.")}</p>
    </div>}
    <div className="contribution-grid">
      <div className="contribution-editor">
        <div className="contribution-row"><h3>{draft.kind==="course"?tr("Course JSON","JSON курса"):tr("Lesson JSON","JSON урока")}</h3>
          <span className="contribution-caption">{draft.text.length.toLocaleString(locale==="ru"?"ru-RU":"en-US")} / {MAX_LENGTH.toLocaleString(locale==="ru"?"ru-RU":"en-US")}</span>
        </div>
        <textarea aria-label={tr("Contribution JSON editor","Редактор JSON вклада")} spellCheck={false} maxLength={MAX_LENGTH}
          value={draft.text} disabled={!mounted} onChange={e=>clearReview({...draft,text:e.target.value})}/>
        <div className="contribution-tools">
          <button type="button" disabled={!mounted} onClick={checkSchema} className="contribution-primary">{tr("Validate schema","Проверить схему")}</button>
          <button type="button" onClick={()=>{try{download("local-contribution-draft.json",parse(draft.text));}catch{setNotice(tr("Correct JSON syntax before exporting.","Исправьте синтаксис JSON перед экспортом."));}}} disabled={!mounted}>{tr("Export draft JSON","Экспорт черновика JSON")}</button>
        </div>
        <p className="contribution-caption">{tr("Only structural validation runs. Code, quiz checks and media never execute or load here.","Выполняется только проверка структуры. Код, проверки заданий и медиа здесь никогда не запускаются и не загружаются.")}</p>
      </div>
      <div className="contribution-preview">
        <h3>{tr("Safe preview and diagnostics","Безопасный предпросмотр и диагностика")}</h3>
        {!validation && <p>{tr("Validate the draft to see a text-only preview.","Проверьте черновик для текстового предпросмотра.")}</p>}
        {validation && validation.issues.length>0 && <div role="alert"><p>{tr("Fix the following schema issues:","Исправьте ошибки схемы:")}</p><ul>{validation.issues.map((i,index)=><li key={index}><code>{i.path}</code>: {i.message}</li>)}</ul></div>}
        {valid && <>
          <p className="contribution-valid">{validation.contextual ? tr("Schema and lesson ordering valid locally.","Схема и порядок уроков валидны локально.") : tr("Lesson structure valid. Course context and ordering not checked.","Структура урока валидна. Контекст и порядок в курсе не проверены.")}</p>
          {validation.course && <><h4>{validation.course.title[locale]}</h4><p>{validation.course.summary[locale]}</p>
            <label>{tr("Preview lesson","Предпросмотр урока")}<select value={selectedLesson||validation.course.lessons[0]?.id} onChange={e=>setSelectedLesson(e.target.value)}>
              {validation.course.lessons.map(l=><option key={l.id} value={l.id}>{l.title[locale]}</option>)}</select></label>
            <button type="button" onClick={extractLesson} disabled={!selectedLesson}>{tr("Edit selected lesson only","Редактировать только выбранный урок")}</button></>}
          {(()=>{const l=validation.lesson??validation.course?.lessons.find(x=>x.id===(selectedLesson||validation.course?.lessons[0]?.id));return l ? <article className="contribution-lesson">
            <h4>{l.title[locale]}</h4><p>{l.summary[locale]}</p>
            <p className="contribution-caption">{l.id} · {l.minutes} {tr("min","мин")}</p>
            {l.blocks.slice(0,12).map(b=><div key={b.id} className="contribution-block"><small>{b.type}</small><pre>{blockPreview(b,locale).slice(0,1800)}</pre></div>)}
            {l.blocks.length>12&&<p>{tr("Additional blocks omitted in preview.","Остальные блоки опущены в предпросмотре.")}</p>}
            {l.exercise&&<p>{tr("Exercise: ","Задание: ")}{l.exercise.title[locale]} ({l.exercise.checks.length} {tr("checks","проверок")})</p>}
            <p><strong>{tr("Quiz: ","Вопрос: ")}</strong>{l.quiz.question[locale]}</p><ol>{l.quiz.choices.map((c,i)=><li key={i}>{c[locale]}</li>)}</ol>
          </article>:null;})()}
        </>}
      </div>
    </div>
    <section className="contribution-review">
      <h3>{tr("Local review","Локальное ревью")}</h3>
      <p>{tr("These are your attestations, not automated execution or maintainer approval. Changes invalidate the schema check and review checklist.","Отметки подтверждаете вы, это не автоматическое выполнение и не одобрение мейнтейнером. Правки сбрасывают проверку схемы и чеклист.")}</p>
      <fieldset disabled={!valid}><legend>{tr("Review checklist","Чеклист рецензии")}</legend>
        {CHECKS.map(c=><label key={c.id} className="contribution-check"><input type="checkbox" checked={draft.checks.includes(c.id)} onChange={e=>toggleCheck(c.id,e.target.checked)}/>{c[locale]}</label>)}
      </fieldset>
      <label>{tr("Reviewer note (optional)","Комментарий рецензента (необязательно)")}
        <textarea aria-label={tr("Reviewer note","Комментарий рецензента")} value={note} maxLength={1000} onChange={e=>setNote(e.target.value)} rows={2}/></label>
      <button type="button" onClick={addNote} disabled={!note.trim()}>{tr("Add local review note","Добавить локальную запись ревью")}</button>
      <div className="contribution-tools">
        <button type="button" onClick={markReady} disabled={!ready} className="contribution-primary">{tr("Mark ready for PR","Отметить: готово к PR")}</button>
        <button type="button" onClick={()=>resultCourse&&download(resultCourse.id+".json",resultCourse)} disabled={!resultCourse}>{tr("Export validated course JSON","Экспорт проверенного JSON курса")}</button>
        <button type="button" onClick={()=>resultLesson&&download(resultLesson.id+".json",resultLesson)} disabled={!resultLesson}>{tr("Export validated lesson JSON","Экспорт проверенного JSON урока")}</button>
        <button type="button" onClick={exportProposal} disabled={!valid}>{tr("Export change proposal","Экспорт предложения изменений")}</button>
      </div>
      <p className="contribution-caption">{tr("Ready for PR is only a local status. Nothing has been uploaded, published or submitted.","«Готово к PR» — только локальный статус. Ничего не загружено, не опубликовано и не отправлено.")}</p>
      <details><summary>{tr("Local review history","Локальная история ревью")} ({draft.history.length})</summary>
        <ol className="contribution-history">{draft.history.slice().reverse().map((entry,i)=><li key={i}><time dateTime={entry.date}>{entry.date.slice(0,19).replace("T"," ")} UTC</time> — {EVENTS[entry.event][locale]}{entry.note&&<p>{entry.note}</p>}</li>)}</ol>
      </details>
    </section>
    <section className="contribution-workflow">
      <h3>{tr("Open a pull request yourself","Самостоятельно откройте pull request")}</h3>
      <ol>
        <li>{tr("Fork the repository in GitHub and create a separate working branch.","Создайте fork репозитория на GitHub и отдельную рабочую ветку.")}</li>
        <li>{tr("Export the validated course JSON. Place it at ","Экспортируйте проверенный JSON курса. Поместите его в ")}<code>content/courses/{isId(courseId)?courseId:"<course-id>"}.json</code>. {tr("Keep all existing lessons and update IDs/module order as needed.","Сохраните существующие уроки и при необходимости обновите ID и порядок модулей.")}</li>
        <li>{tr("Run repository checks in your own checkout (content:sync, content:check, check, tests), inspect the diff and review sources.","Запустите проверки репозитория в собственном checkout (content:sync, content:check, check, тесты), изучите diff и источники.")}</li>
        <li>{tr("Commit and push your branch yourself, then open a PR with the proposal summary, review notes and test results. Maintainers decide whether to merge.","Самостоятельно сделайте commit и push ветки, затем откройте PR с описанием, замечаниями ревью и результатами тестов. Решение о merge принимают мейнтейнеры.")}</li>
      </ol>
      <p>{tr("No login, tokens, external uploads or automated GitHub actions are needed by this editor.","Редактор не требует входа, токенов, внешних загрузок или автоматических действий на GitHub.")}</p>
    </section>
  </section>;
}
