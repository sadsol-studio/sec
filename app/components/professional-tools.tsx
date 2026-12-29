import {useState} from 'react';
import type {Locale} from '../content/course-schema';
import type {LearningState} from '../learning-state';
import {SocConsole} from './soc-console';
import {NetworkExercise} from './network-exercise';
import {ReleaseGate} from './release-gate';
import {SecureInputLab} from './secure-input-lab';
import {DetectionQuality} from './detection-quality';
import {AccessMatrix} from './access-matrix';
import {DfirTimeline} from './dfir-timeline';
import {AppSecRegression} from './appsec-regression';
import {RecoveryPlanning} from './recovery-planning';
import {CloudControls} from './cloud-controls';
import {RiskRegister} from './risk-register';
import {ConfigReview} from './config-review';
import {IacReview} from './iac-review';
import {NetworkFlow} from './network-flow';
import {HashLab} from './hash-lab';

const labels={
 soc:['SIEM-консоль','SIEM console'],net:['Сегментация сети','Network segmentation'],gate:['Контроль релиза','Release gate'],input:['Защитная обработка ввода','Defensive input handling'],detection:['Метрики обнаружения','Detection metrics'],access:['Матрица доступа','Access matrix'],timeline:['Хронология DFIR','DFIR timeline'],regression:['Защитная регрессия','Defensive regression'],recovery:['План восстановления','Recovery planning'],cloud:['Облачный контроль','Cloud controls'],risk:['Реестр рисков','Risk register'],config:['Конфигурация','Configuration review'],iac:['Проверка IaC','IaC review'],flow:['Анализ трафика','Flow analysis'],integrity:['Контроль целостности','Integrity checking']
} as const;
type Tool=keyof typeof labels;
const toolsByRole:Record<string,Tool[]>={
 'soc-analyst':['soc','detection'],'blue-team':['recovery','soc'],'pentest-auditor':['config','regression'],'red-team':['detection','config'],'purple-team':['detection','soc'],'dfir-analyst':['timeline','integrity'],'devsecops-engineer':['gate','iac'],'appsec-engineer':['regression','input'],'network-security':['net','flow'],'cloud-security':['cloud','iac'],'grc-analyst':['risk'],'security-engineer':['access','config'],'ai-security':['detection','access'],'threat-intelligence':['soc','detection'],'iam':['access','cloud'],'malware-analysis':['integrity','timeline'],'mobile-security':['regression','access'],'ot-ics':['net','recovery'],'vulnerability-management':['risk','config'],'security-architecture':['cloud','access'],'privacy':['access','risk']
};
export function ProfessionalTools({role,locale,state,accountId}:{role:string;locale:Locale;state?:LearningState;accountId:string|null}){
 const [chosen,setChosen]=useState<Tool|null>(null);
 const ru=locale==='ru',tools=toolsByRole[role]??[];
 const base='career-tool-'+role;
 const available=tools.filter(x=>state||['soc','net','gate','input','detection','access','integrity'].includes(x));
 if(!available.length)return null;
 const ctx=base+'-'+chosen;
 function render(){
  if(chosen==='soc')return <SocConsole locale={locale} accountId={accountId} context={ctx}/>;
  if(chosen==='net')return <NetworkExercise locale={locale}/>;
  if(chosen==='gate')return <ReleaseGate locale={locale} accountId={accountId} context={ctx}/>;
  if(chosen==='input')return <SecureInputLab locale={locale}/>;
  if(chosen==='detection')return <DetectionQuality locale={locale}/>;
  if(chosen==='access')return <AccessMatrix locale={locale}/>;
  if(chosen==='integrity')return <HashLab locale={locale}/>;
  if(!state)return null;
  switch(chosen){
   case 'timeline':return <DfirTimeline locale={locale} state={state} context={ctx}/>;
   case 'regression':return <AppSecRegression locale={locale} state={state} context={ctx}/>;
   case 'recovery':return <RecoveryPlanning locale={locale} state={state} context={ctx}/>;
   case 'cloud':return <CloudControls locale={locale} state={state} context={ctx}/>;
   case 'risk':return <RiskRegister locale={locale} state={state} context={ctx}/>;
   case 'config':return <ConfigReview locale={locale} state={state} context={ctx}/>;
   case 'iac':return <IacReview locale={locale} state={state} context={ctx}/>;
   case 'flow':return <NetworkFlow locale={locale} state={state} context={ctx}/>;
  }
 }
 return <div className="professional-tools"><section className="plain-panel"><h2>{ru?'Практические инструменты':'Practice workbenches'}</h2><div className="security-lab-filters">{available.map(x=><button key={x} className="button secondary" aria-pressed={chosen===x} onClick={()=>setChosen(v=>v===x?null:x)}>{labels[x][ru?0:1]}</button>)}</div>{chosen&&<p>{ru?'Дополнительная самостоятельная задача на другом наборе учебных данных.':'Additional independent task on a separate training dataset.'}</p>}</section>{chosen&&<div key={ctx} className="professional-tool-body">{render()}</div>}</div>
}
