import {useEffect,useState} from 'react';
import {securityLabs,evaluateLab,type LabTrack,type LabResult} from '../content/security-labs';
import type {Locale} from '../content/course-schema';
import './security-lab.css';
import {NetworkExercise} from './network-exercise';
const tracks:Record<LabTrack,{ru:string;en:string}>={soc:{ru:'SOC',en:'SOC'},'security-audit':{ru:'Аудит',en:'Security audit'},devsecops:{ru:'DevSecOps',en:'DevSecOps'},appsec:{ru:'AppSec',en:'AppSec'},network:{ru:'Сети',en:'Networks'},'red-team':{ru:'Red Team',en:'Red Team'},'purple-team':{ru:'Purple Team',en:'Purple Team'}};
type State={selected:string;answers:Record<string,Record<string,string>>;submitted:Record<string,boolean>};
const empty:State={selected:securityLabs[0].id,answers:{},submitted:{}};
function load(key:string):State{
 try{const raw=JSON.parse(localStorage.getItem(key)??'null');if(!raw||!securityLabs.some(x=>x.id===raw.selected))return empty;const answers:State['answers']={},submitted:State['submitted']={};for(const lab of securityLabs){const a=raw.answers?.[lab.id];if(!a||typeof a!=='object')continue;answers[lab.id]=Object.fromEntries(lab.steps.flatMap(s=>s.choices.some(c=>c.id===a[s.id])?[[s.id,a[s.id]]]:[]));submitted[lab.id]=raw.submitted?.[lab.id]===true;}return {selected:raw.selected,answers,submitted};}catch{return empty;}
}
export function SecurityLab({locale,accountId=null}:{locale:Locale;accountId?:string|null}){return <LabWorkspace key={accountId??'guest'} locale={locale} storageKey={`sadsol.sec.lab.v1:${accountId?encodeURIComponent(accountId):'guest'}`}/>;}
function LabWorkspace({locale,storageKey}:{locale:Locale;storageKey:string}){
 const ru=locale==='ru';const [view,setView]=useState<'cases'|'network'>('cases');const [state,setState]=useState<State>(empty);const [ready,setReady]=useState(false);const [filter,setFilter]=useState<LabTrack|'all'>('all');
 useEffect(()=>{setState(load(storageKey));setReady(true)},[storageKey]);
 useEffect(()=>{if(ready)try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}},[state,ready,storageKey]);
 const lab=securityLabs.find(x=>x.id===state.selected)??securityLabs[0];const answers=state.answers[lab.id]??{};
 const result:LabResult|null=state.submitted[lab.id]?evaluateLab(lab.id,answers):null;
 const complete=lab.steps.every(s=>s.choices.some(c=>c.id===answers[s.id]));
 const choose=(id:string,value:string)=>setState(prev=>({...prev,answers:{...prev.answers,[lab.id]:{...prev.answers[lab.id],[id]:value}},submitted:{...prev.submitted,[lab.id]:false}}));
 const setSelected=(id:string)=>setState(prev=>({...prev,selected:id}));
 const reset=()=>setState(prev=>({...prev,answers:{...prev.answers,[lab.id]:{}},submitted:{...prev.submitted,[lab.id]:false}}));
 return <div className="security-lab"><div className="security-lab-filters"><button className="button secondary" aria-pressed={view==='cases'} onClick={()=>setView('cases')}>{ru?'Сценарии':'Scenarios'}</button><button className="button secondary" aria-pressed={view==='network'} onClick={()=>setView('network')}>{ru?'Сетевая лаборатория':'Network laboratory'}</button></div>{view==='network'?<NetworkExercise locale={locale}/>:<>
   <div className="security-lab-list plain-panel"><h2>{ru?'Практические сценарии':'Practical scenarios'}</h2><div className="security-lab-filters" aria-label={ru?'Направление':'Track'}><button className="button secondary" aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>{ru?'Все':'All'}</button>{Array.from(new Set(securityLabs.map(x=>x.track))).map(track=><button className="button secondary" key={track} aria-pressed={filter===track} onClick={()=>{setFilter(track);const first=securityLabs.find(x=>x.track===track);if(first&&lab.track!==track)setSelected(first.id)}}>{tracks[track][locale]}</button>)}</div>
   <div className="security-lab-cases">{securityLabs.filter(x=>filter==='all'||x.track===filter).map(c=><button key={c.id} className="security-lab-case" aria-pressed={c.id===lab.id} onClick={()=>setSelected(c.id)}>{c.title[locale]}{state.submitted[c.id]&&evaluateLab(c.id,state.answers[c.id]??{})?.passed&&<small aria-label={ru?'Выполнено':'Completed'}>✓</small>}</button>)}</div></div>
   <section className="plain-panel security-lab-brief"><h2>{lab.title[locale]}</h2><p>{lab.brief[locale]}</p><div className="security-lab-evidence">{lab.artifacts.map(artifact=><div key={artifact.id}><h3>{artifact.label[locale]}</h3><pre>{artifact.content}</pre></div>)}</div></section>
   <section className="plain-panel security-lab-questions"><h2>{ru?'Задание':'Task'}</h2>{lab.steps.map((step,index)=><fieldset key={step.id}><legend>{index+1}. {step.question[locale]}</legend>{step.choices.map(choice=><label key={choice.id}><input type="radio" name={`${lab.id}:${step.id}`} value={choice.id} checked={answers[step.id]===choice.id} onChange={()=>choose(step.id,choice.id)}/><span>{choice.label[locale]}</span></label>)}{result&&<p className="security-lab-feedback" data-correct={result.steps[index].correct}>{result.steps[index].correct?(ru?'Верно. ':'Correct. '):(ru?'Нужно пересмотреть решение. ':'Review this decision. ')}{step.explanation[locale]}</p>}</fieldset>)}<div className="security-lab-actions"><button className="button primary" disabled={!complete} onClick={()=>setState(prev=>({...prev,submitted:{...prev.submitted,[lab.id]:true}}))}>{ru?'Проверить':'Check'}</button><button className="button secondary" onClick={reset}>{ru?'Сбросить':'Reset'}</button></div>{result&&<div className="security-lab-result" role="status" data-passed={result.passed}><strong>{result.correct} / {result.total}</strong> {result.passed?(ru?'Сценарий выполнен':'Scenario complete'):(ru?'Исправьте ответы и повторите проверку':'Revise your answers and try again')}</div>}</section>
 </>}</div>;
}
