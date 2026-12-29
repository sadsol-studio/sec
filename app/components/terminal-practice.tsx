import { useEffect, useRef, useState } from "react";
import type { Locale } from "../content/course-schema";
import {
  createTerminalState, hasTerminalPractice, MAX_TERMINAL_COMMAND,
  runTerminalCommand, terminalGoals, terminalScore, type TerminalState,
} from "../practice/terminal-model";
import "./terminal-practice.css";

type Props={lessonId:string;locale:Locale;onPass?:(assisted:boolean)=>void;onHint?:()=>void;previouslyAssisted?:boolean};
type Log={id:number;cwd:string;command:string;output:string;success:boolean};
const titles={
  "developer-tools-shell":{en:"Terminal and filesystem",ru:"Терминал и файловая система"},
  "developer-tools-pipeline":{en:"Filter text with a pipeline",ru:"Фильтрация текста конвейером"},
  "developer-tools-git":{en:"Version a training project",ru:"Версионирование учебного проекта"},
};
export function TerminalPractice(props:Props){
  if(!hasTerminalPractice(props.lessonId))return null;
  return <TerminalExercise key={props.lessonId} {...props} lessonId={props.lessonId}/>;
}
function TerminalExercise({lessonId,locale,onPass,onHint,previouslyAssisted=false}:Props&{lessonId:keyof typeof titles}){
  const ru=locale==="ru",t=(en:string,r:string)=>ru?r:en;
  const [state,setState]=useState<TerminalState>(()=>createTerminalState(lessonId));
  const [line,setLine]=useState("");
  const [history,setHistory]=useState<Log[]>([]);
  const [hints,setHints]=useState<string[]>([]);
  const [usedHint,setUsedHint]=useState(previouslyAssisted);
  const [checked,setChecked]=useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const [cursor,setCursor]=useState<number|null>(null);
  const [message,setMessage]=useState("");
  const seq=useRef(0),transcript=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),submitted=useRef(false);
  const goals=terminalGoals(lessonId),score=terminalScore(state);
  useEffect(()=>{if(history.length&&transcript.current)transcript.current.scrollTop=transcript.current.scrollHeight},[history]);
  useEffect(()=>{if(previouslyAssisted)setUsedHint(true)},[previouslyAssisted]);
  function execute(){
    if(!line.trim())return;
    if(line.trim()==="clear"){
      setHistory([]);setLine("");setCursor(null);setMessage("");return;
    }
    const oldCwd=state.cwd,result=runTerminalCommand(state,line);
    setHistory(old=>[...old,{id:++seq.current,cwd:oldCwd,command:line,output:result.output,success:result.success}].slice(-40));
    setState(result.state);setLine("");setCursor(null);setChecked(false);setMessage("");
    if(confirmed&&terminalScore(result.state).passed!==goals.length)setConfirmed(false);
  }
  function reset(){
    setState(createTerminalState(lessonId));setHistory([]);setLine("");setHints([]);setChecked(false);setConfirmed(false);setCursor(null);setMessage(t("Simulator reset.","Симулятор сброшен."));submitted.current=false;input.current?.focus();
  }
  function check(){
    setChecked(true);
    if(score.passed===score.total){
      setConfirmed(true);setMessage(t("All objectives verified in the virtual environment.","Все цели проверены в виртуальной среде."));
      if(!submitted.current){submitted.current=true;onPass?.(usedHint||previouslyAssisted);}
    }else setMessage(t("Some objectives remain. Follow the checklist and hints.","Остались невыполненные цели. Используйте список и подсказки."));
  }
  function previous(direction:-1|1){
    if(!history.length)return;
    const idx=cursor===null?history.length:cursor;
    const next=Math.max(0,Math.min(history.length,idx+direction));
    setCursor(next===history.length?null:next);setLine(next===history.length?"":history[next].command);
  }
  const shortPath=(path:string)=>path.startsWith("/home/student")?"~"+path.slice("/home/student".length):path;
  return <section className="terminal-practice plain-panel" aria-label={t("Terminal simulator practice","Практика в симуляторе терминала")}>
    <header className="terminal-practice-head">
      <div><span className="terminal-label">{t("Browser training simulator","Учебный симулятор в браузере")}</span><h2>{titles[lessonId][locale]}</h2></div>
      <span className="terminal-pill">{score.passed}/{score.total} {t("objectives","целей")}</span>
    </header>
    <p>{t("Practice the commands directly below. All files and Git history exist only in this virtual simulator. No command touches your computer, a network, or a server. The supported command subset intentionally differs from a full Bash or Git installation.","Практикуйте команды прямо ниже. Все файлы и история Git существуют только в виртуальном симуляторе. Ни одна команда не обращается к вашему компьютеру, сети или серверу. Набор поддерживаемых команд намеренно отличается от полного Bash или Git.")}</p>
    <ol className="terminal-goals">
      {goals.map(goal=>{
        const did=goal.check(state),visible=hints.includes(goal.id);
        return <li key={goal.id}>
          <div><span className={"terminal-goal-indicator"+(did?" terminal-goal-done":"")} aria-label={did?t("Complete","Выполнено"):t("Incomplete","Не выполнено")}>{did?"✓":"○"}</span><span>{goal.title[locale]}</span></div>
          {!did&&<button type="button" className="terminal-hint-button" aria-expanded={visible} onClick={()=>{if(!visible){setUsedHint(true);onHint?.();}setHints(old=>visible?old.filter(x=>x!==goal.id):[...old,goal.id]);}}>{visible?t("Hide hint","Скрыть подсказку"):t("Hint","Подсказка")}</button>}
          {visible&&!did&&<p className="terminal-hint">{goal.hint[locale]}</p>}
        </li>;
      })}
    </ol>
    <div className="terminal-console">
      <div className="terminal-console-top"><span>student@lab</span><span>{t("Virtual filesystem","Виртуальная FS")}{state.repo?" · git:"+state.repo.branch:""}</span></div>
      <div className="terminal-transcript" ref={transcript} role="log" aria-live="polite" aria-label={t("Terminal output","Вывод терминала")}>
        <p className="terminal-placeholder">{t("Type help for supported commands. Enter runs the command; ↑ and ↓ browse command history. Output redirection > replaces a virtual file.","Введите help, чтобы увидеть команды. Enter запускает команду; ↑ и ↓ вызывают историю. Перенаправление > заменяет виртуальный файл.")}</p>
        {history.map(row=><div className="terminal-log-row" key={row.id}>
          <div className="terminal-command-line"><span className="terminal-prompt">{shortPath(row.cwd)} $</span> <span>{row.command}</span></div>
          {row.output&&<pre className={row.success?"terminal-output":"terminal-output terminal-error"}>{row.output}</pre>}
        </div>)}

      </div>
      <form className="terminal-input-row" onSubmit={e=>{e.preventDefault();execute();}}>
        <span className="terminal-prompt" title={state.cwd}>{shortPath(state.cwd)} $</span>
        <input ref={input} aria-label={t("Terminal command","Команда терминала")} value={line} maxLength={MAX_TERMINAL_COMMAND} autoCapitalize="off" autoComplete="off" spellCheck={false}
          onChange={e=>{setLine(e.target.value);setCursor(null)}}
          onKeyDown={e=>{if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();previous(e.key==="ArrowUp"?-1:1);}}}/>
        <button type="submit" disabled={!line.trim()}>{t("Run","Запуск")}</button>
      </form>
    </div>
    <details className="terminal-reference">
      <summary>{t("Allowed commands and syntax","Доступные команды и синтаксис")}</summary>
      <p><code>pwd · ls [-la] · mkdir [-p] NAME · cd PATH · cat FILE · printf "text\n" · echo TEXT</code></p>
      <p><code>grep "^prefix" FILE · grep -F TEXT FILE · wc -l · | · &gt;</code></p>
      <p><code>git init · git status · git add FILE · git diff [--cached] · git commit -m "message" · git log --oneline · git branch · git switch [-c] BRANCH</code></p>
      <p>{t("One command at a time unless using a text pipeline. The simulator supports literal strings, simple quoted arguments, literal/prefix grep, a simplified Git diff and clean branch switching. It does not implement shell variables, wildcards, arbitrary regex, command substitution, installations, or network commands.","Одна команда за раз, кроме текстовых конвейеров. Симулятор поддерживает буквальные строки, простые аргументы в кавычках, поиск grep по тексту или началу строки, упрощённый Git diff и переключение чистых веток. Не реализованы переменные Bash, маски файлов, произвольные регулярные выражения, подстановка команд, установка пакетов или сетевые команды.")}</p>
    </details>
    <div className="terminal-practice-actions">
      <button type="button" className="button primary" onClick={check}>{t("Check objectives","Проверить цели")}</button>
      <button type="button" className="button secondary" onClick={reset}>{t("Reset simulator","Сбросить симулятор")}</button>
      {confirmed&&<span className="terminal-pass">{usedHint||previouslyAssisted?t("✓ Verified with hints","✓ Проверено с подсказками"):t("✓ Verified independently","✓ Самостоятельно проверено")}</span>}
    </div>
    {(usedHint||previouslyAssisted)&&<p className="terminal-assisted">{t("A command hint was revealed; this attempt is assisted even after resetting the simulator.","Была раскрыта подсказка с командой; попытка считается выполненной с помощью даже после сброса симулятора.")}</p>}
    <p role="status" className={"terminal-status"+(checked&&score.passed!==score.total?" terminal-not-complete":"")}>{message}</p>
  </section>;
}
