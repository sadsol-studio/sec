import { useEffect, useRef, useState } from "react";
import type { Locale } from "../content/course-schema";
import { challenges, challengeStarter, buildChallengeCode, parseChallengeResult, metricName, CHALLENGE_RESULT_PREFIX, type ChallengeScore } from "../content/challenge-content";
import { PythonEditor } from "../practice/editor";
import { saveNotebook } from "../practice/notebook";
import type { PythonResult } from "../practice/sandbox.client";
import { PythonPlots } from "./python-plots";
import "./challenges-lab.css";

type Draft = { code:string; report:string; score?:ChallengeScore; output?:string; scoredCode?:string };
const STORAGE_PREFIX="sadsol-ml-challenges-v1:";
function readDrafts(storageKey:string):Record<string,Draft> {
  try {
    const value:unknown=JSON.parse(localStorage.getItem(storageKey)??"{}");
    if(!value||typeof value!=="object")return {};
    const records=value as Record<string,Partial<Draft>>;
    const valid:Record<string,Draft>={};
    for(const {id} of challenges) {
      const item=records[id];
      if(!item||typeof item.code!=="string"||item.code.length>16000||typeof item.report!=="string")continue;
      const score=item.score===undefined?null:parseChallengeResult(CHALLENGE_RESULT_PREFIX+JSON.stringify(item.score));
      valid[id]={code:item.code,report:item.report.slice(0,4000),...(score&&typeof item.scoredCode==="string"&&item.scoredCode.length<=16000?{score,scoredCode:item.scoredCode,output:typeof item.output==="string"?item.output.slice(0,8192):""}:{})};
    }
    return valid;
  }catch{return {};}
}
function formatMetric(value:number):string {return value.toFixed(3);}

export function ChallengesLab({locale,accountId=null}:{locale:Locale;accountId?:string|null}) {
  const storageKey=STORAGE_PREFIX+(accountId===null?"guest":"account:"+encodeURIComponent(accountId));
  return <ChallengesWorkspace key={storageKey} locale={locale} storageKey={storageKey}/>;
}

function ChallengesWorkspace({locale,storageKey}:{locale:Locale;storageKey:string}) {
  const ru=locale==="ru";
  const [selected,setSelected]=useState(challenges[0].id);
  const challenge=challenges.find(c=>c.id===selected)??challenges[0];
  const [drafts,setDrafts]=useState<Record<string,Draft>>({});
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [storageError,setStorageError]=useState(false);
  const [lastRun,setLastRun]=useState<PythonResult|null>(null);
  const running=useRef<AbortController|null>(null);
  useEffect(()=>{setDrafts(readDrafts(storageKey));setReady(true);return()=>running.current?.abort()},[storageKey]);
  useEffect(()=>{
    if(!ready)return;
    try{localStorage.setItem(storageKey,JSON.stringify(drafts));setStorageError(false)}
    catch{setStorageError(true)}
  },[drafts,ready,storageKey]);
  const draft=drafts[challenge.id]??{code:challengeStarter(challenge,locale),report:""};
  const combined=buildChallengeCode(challenge,draft.code);
  const result=lastRun;
  const score=draft.score;
  const current=score&&draft.scoredCode===draft.code;
  function patch(p:Partial<Draft>) {
    setDrafts(previous=>({...previous,[challenge.id]:{...(previous[challenge.id]??{code:challengeStarter(challenge,locale),report:""}),...p}}));
  }
  async function run() {
    if(running.current||combined.length>16000)return;
    const controller=new AbortController();running.current=controller;setBusy(true);setMessage(ru?"Выполняется Python…":"Running Python…");setLastRun(null);
    try{
      const {runPython}=await import("../practice/sandbox.client");
      const outcome=await runPython(combined,[],controller.signal);
      if(controller.signal.aborted)return;
      setLastRun(outcome);
      const parsed=outcome.error?null:parseChallengeResult(outcome.output);
      if(!parsed){
        setMessage(outcome.error?(ru?"Ошибка Python. Исправьте код и повторите.":"Python error. Fix the code and try again."):(ru?"Оценка не получена. Не печатайте большой объём вывода и проверьте функцию.":"No score returned. Avoid excessive stdout and check your function."));
      }else{
        const output=outcome.output.split("\n").filter(s=>!s.startsWith(CHALLENGE_RESULT_PREFIX)).join("\n").slice(0,8192);
        patch({score:parsed,scoredCode:draft.code,output});
        setMessage(ru?"Оценка вычислена локально.":"Score computed locally.");
      }
    }catch(error){
      setMessage(controller.signal.aborted?(ru?"Выполнение остановлено.":"Execution stopped."):error instanceof Error&&error.message==="limit"?(ru?"Превышен лимит времени Python.":"Python time limit exceeded."):(ru?"Не удалось запустить локальную среду Python.":"Could not start the local Python runtime."));
    }finally{running.current=null;setBusy(false)}
  }
  const output=result?.output.split("\n").filter(s=>!s.startsWith(CHALLENGE_RESULT_PREFIX)).join("\n")??draft.output??"";
  return <section className="challenges-lab" aria-label={ru?"Практика ML":"ML challenges"}>
    <div className="challenge-intro plain-panel">
      <p className="challenge-kicker">{ru?"7 уровней · Python на устройстве":"7 levels · On-device Python"}</p>
      <h2>{ru?"От данных к собственной модели":"From data to your own model"}</h2>
      <p>{ru?"Это самостоятельные учебные задачи: изучите train, реализуйте алгоритм, сравните с простой моделью, один раз измерьте test и составьте отчёт об ошибках. Все наборы уже в приложении; код исполняется в браузере, без серверного обучения.":"These are independent learning challenges: study train data, implement an algorithm, compare it with a simple baseline, measure test performance once, and write an error report. All datasets are bundled; Python runs in the browser, not on a server."}</p>
      <p className="challenge-notice">{ru?"Метрики не являются сертификатом: test-метки находятся в клиентском учебном оценщике. Повторные попытки помогают учиться, но после просмотра test это уже не независимая оценка. Черновики и отчёты хранятся в localStorage этого браузера отдельно для гостя и каждого аккаунта; с сервером не синхронизируются.":"Scores are not certification: test labels are bundled in the client-side educational evaluator. Repeat attempts can help you learn, but after inspecting test results the same test is no longer independent. Drafts and reports are stored in this browser’s localStorage, scoped to the guest or each account, and are not synced."}</p>
    </div>
    <div className="challenge-layout">
      <nav className="challenge-list plain-panel" aria-label={ru?"Список задач":"Challenge list"}>
        {challenges.map(c=><button type="button" key={c.id} className={"challenge-choice"+(challenge.id===c.id?" selected":"")} aria-pressed={challenge.id===c.id} disabled={busy} onClick={()=>{setSelected(c.id);setMessage("");setLastRun(null);}}>
          <span className="challenge-level">{String(c.level).padStart(2,"0")}</span>
          <span><strong>{c.title[locale]}</strong><small>{metricName(c.metric)} · {c.source.synthetic?(ru?"Синтетика":"Synthetic"):(ru?"Реальные данные":"Real data")}</small></span>
          {drafts[c.id]?.score?.passed&&drafts[c.id].scoredCode===drafts[c.id].code&&<span aria-label={ru?"Учебная цель достигнута":"Learning target met"}>✓</span>}
        </button>)}
      </nav>
      <div className="challenge-main">
        <article className="plain-panel challenge-panel">
          <p className="challenge-kicker">{ru?"Уровень":"Level"} {challenge.level} / {challenges.length} · {metricName(challenge.metric)} {challenge.metric==="mae"?"↓":"↑"}</p>
          <h2>{challenge.title[locale]}</h2><p>{challenge.summary[locale]}</p>
          <div className="challenge-metrics">
            <div><small>{ru?"Train / test":"Train / test"}</small><strong>{challenge.train.length} / {challenge.test.length}</strong></div>
            <div><small>{ru?"Baseline на test":"Test baseline"}</small><strong>{formatMetric(challenge.baseline)}</strong></div>
            <div><small>{ru?"Учебная цель":"Learning target"}</small><strong>{challenge.metric==="mae"?"≤":"≥"} {formatMetric(challenge.goal)}</strong></div>
          </div>
          <dl className="challenge-facts">
            <dt>{ru?"Целевая величина":"Target"}</dt><dd>{challenge.target[locale]}</dd>
            <dt>{ru?"Разбиение":"Split"}</dt><dd>{challenge.split==="chronological"?(ru?"Хронологическое, будущие даты — test":"Chronological, latest dates held out"):challenge.split==="stratified"?(ru?"Фиксированное стратифицированное":"Fixed stratified"):(ru?"Фиксированное случайное":"Fixed random")}</dd>
            <dt>{ru?"Правило baseline":"Baseline rule"}</dt><dd>{challenge.metric==="mae"?(ru?"Медиана target по train":"Train-target median"):challenge.metric==="f1"?(ru?"Все прогнозы положительные":"All-positive prediction"):(ru?"Самый частый обучающий класс (при равенстве меньший)":"Most frequent training class (lower label on tie)")}</dd>
            <dt>{ru?"Происхождение":"Provenance"}</dt><dd>{challenge.source.url?<a href={challenge.source.url} target="_blank" rel="noreferrer">{challenge.source.label}</a>:challenge.source.label} · {challenge.source.synthetic?(ru?"Открытый учебный пример на синтетических данных":"Synthetic educational example"):challenge.source.license}</dd>
          </dl>
          <details><summary>{ru?"Посмотреть первые 5 train-строк":"Preview first 5 training rows"}</summary><div className="challenge-table-wrap"><table className="challenge-table"><thead><tr>{challenge.features.map(f=><th key={f} scope="col">{f}</th>)}<th scope="col">y</th></tr></thead><tbody>{challenge.train.slice(0,5).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??"None"}</td>)}</tr>)}</tbody></table></div></details>
          <p><strong>{ru?"Порядок работы":"Workflow"}</strong></p>
          <ol><li>{ru?"Изучите обучающие признаки и значения цели. Выделите внутреннюю валидацию из train; не меняйте модель по test.":"Explore training features and labels. Use a validation subset of train; do not tune against test."}</li><li>{ru?"Начальный код возвращает baseline. Реализуйте свою модель в make_predictions; доступны train_x, train_y, test_x и features.":"The starter code is a baseline. Implement your model in make_predictions; train_x, train_y, test_x and features are available."}</li><li>{ru?"После фиксации модели нажмите «Оценить на test» и напишите отчёт. Используйте чистый Python, без загрузки пакетов.":"Freeze the model, click Evaluate on test, and write your report. Use standard Python without installing packages."}</li></ol>
          <details><summary>{ru?"Подсказка по алгоритму":"Algorithm hint"}</summary><p>{challenge.advice[locale]}</p></details>
        </article>
        <section className="plain-panel challenge-panel" aria-label={ru?"Среда решения":"Challenge workspace"}>
          <h3>{ru?"Рабочее пространство Python":"Python workspace"}</h3><p>{ru?"Вводите только код модели. Установленные данные и проверка будут добавлены автоматически.":"Enter only the model code. The bundled data and evaluator are added automatically."}</p>
          {ready&&<PythonEditor key={challenge.id} value={draft.code} label={ru?"Редактор задачи":"Challenge editor"} onChange={code=>{patch({code});setLastRun(null);setMessage("")}} editable={!busy}/>}
          <div className="data-actions">
            <button type="button" className="button primary" disabled={!ready||busy||combined.length>16000} onClick={()=>void run()}>{ru?"Оценить на test":"Evaluate on test"}</button>
            {busy&&<button type="button" className="button secondary" onClick={()=>running.current?.abort()}>{ru?"Остановить":"Stop"}</button>}
            <button type="button" className="text-button" disabled={!ready||busy} onClick={()=>{patch({code:challengeStarter(challenge,locale)});setLastRun(null);setMessage("")}}>{ru?"Вернуть baseline":"Restore baseline"}</button>
            <button type="button" className="text-button" disabled={!ready||combined.length>16000} onClick={()=>saveNotebook("sadsol-challenge-"+challenge.id+".ipynb",challenge.title[locale],challenge.summary[locale]+"\n\n"+challenge.source.label,combined)}>{ru?"Скачать эксперимент":"Download experiment"}</button>
          </div>
          {combined.length>16000&&<p role="alert">{ru?"Код вместе с данными превышает лимит 16 000 символов. Сократите код.":"Code plus bundled data exceeds 16,000 characters. Shorten the code."}</p>}
          {storageError&&<p role="alert">{ru?"Браузер не сохранил черновик. Скачайте эксперимент вручную.":"The browser could not save the draft. Download the experiment manually."}</p>}
          <p role="status" className="feedback">{message}</p>
          {(output||result?.error)&&<pre className="python-output" data-testid="challenge-output">{[output,result?.error].filter(Boolean).join("\n")}</pre>}
          {result&&<PythonPlots charts={result.charts} locale={locale}/>}
          {score&&<div className="challenge-score" data-testid="challenge-score">
            <h3>{ru?"Последний вычисленный результат":"Last computed score"}</h3>
            {!current&&<p className="challenge-notice">{ru?"Код изменился: результат относится к предыдущему черновику.":"Code has changed: this score belongs to the previous draft."}</p>}
            <div className="challenge-metrics"><div><small>{ru?"Ваш результат":"Your score"}</small><strong data-testid="challenge-score-value">{formatMetric(score.score)}</strong></div><div><small>{ru?"Baseline":"Baseline"}</small><strong>{formatMetric(score.baseline)}</strong></div><div><small>{ru?"Строк test":"Test rows"}</small><strong>{score.n}</strong></div></div>
            <p className="feedback">{score.beatsBaseline?(ru?"Лучше baseline.":"Better than baseline."):(ru?"Baseline ещё не улучшен.":"Baseline not improved yet.")} {score.passed?(ru?"Учебная цель достигнута.":"Learning target met."):(ru?"Учебная цель пока не достигнута.":"Learning target not yet met.")}</p>
            {score.confusion&&challenge.classes&&<details open><summary>{ru?"Матрица ошибок: строки — факт, столбцы — прогноз":"Confusion matrix: actual rows, predicted columns"}</summary><div className="challenge-table-wrap"><table className="challenge-table"><thead><tr><th scope="col">y / ŷ</th>{challenge.classes.map(c=><th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{score.confusion.map((r,i)=><tr key={i}><th scope="row">{challenge.classes?.[i]}</th>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></details>}
            <details open><summary>{ru?"Примеры ошибок на test":"Examples of test errors"}</summary>{score.errors.length?<div className="challenge-table-wrap"><table className="challenge-table"><thead><tr><th>{ru?"Индекс test":"Test index"}</th><th>{ru?"Факт":"Actual"}</th><th>{ru?"Прогноз":"Predicted"}</th></tr></thead><tbody>{score.errors.map(e=><tr key={e.index}><td>{e.index}</td><td>{Number(e.actual.toFixed(3))}</td><td>{Number(e.predicted.toFixed(3))}</td></tr>)}</tbody></table></div>:<p>{ru?"В этом наборе точных несовпадений нет. Это не гарантия качества на новых данных.":"No exact mismatches in this test set. This is not a guarantee on new data."}</p>}<p>{challenge.errors[locale]}</p></details>
          </div>}
        </section>
        <section className="plain-panel challenge-panel">
          <h3>{ru?"Самостоятельный отчёт":"Independent report"}</h3><p>{ru?"Запишите алгоритм и параметры, стратегию валидации, baseline, итоговую метрику, несколько ошибок и ограничения. Не указывайте личные данные. Локальное сохранение отчёта не подтверждает навык автоматически.":"Record algorithm and parameters, validation strategy, baseline, final metric, several errors, and limitations. Do not include private data. Saving a local report does not automatically verify skills."}</p>
          <label htmlFor="challenge-report">{ru?"Мой отчёт":"My report"}</label>
          <textarea id="challenge-report" rows={7} maxLength={4000} value={draft.report} disabled={!ready} onChange={e=>patch({report:e.target.value})} placeholder={ru?"Метод, оценка, ошибки, ограничения…":"Method, evaluation, errors, limits…"}/>
          <small>{draft.report.length}/4000 · {storageError?(ru?"Не сохранено":"Not saved"):(ru?"Локальный черновик":"Local draft")}</small>
        </section>
      </div>
    </div>
  </section>
}
