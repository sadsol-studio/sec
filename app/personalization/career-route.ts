import { catalog } from "../content/catalog";
import { directionIdForCourse, directions, type DirectionId } from "../content/directions";
import type { CareerGoal, Progress, ReadinessAssessment } from "../progress/data";
import type { Locale } from "../content/course-schema";
type GoalId = Exclude<CareerGoal["id"],"custom">;
const base: DirectionId[] = ["foundations","programming"];
export const careerGoals: Record<GoalId,{title:string; description:{ru:string;en:string}; directions:DirectionId[]}> = {
  "pentest-auditor":{title:"Pentest / Security Audit",description:{ru:"Анализ требований, доказательства и проверка защитных изменений",en:"Requirements analysis, evidence and defensive remediation checks"},directions:[...base,"network","security-audit","appsec"]},
  "red-team":{title:"Red Team",description:{ru:"Согласованные учения, моделирование угроз и оценка защиты",en:"Authorized exercises, threat modeling and defense evaluation"},directions:[...base,"network","security-audit","red-team"]},
  "soc-analyst":{title:"SOC Analyst",description:{ru:"Журналы, триаж, обнаружение и реагирование",en:"Logs, triage, detection and incident response"},directions:[...base,"network","soc","dfir"]},
  "blue-team":{title:"Blue Team",description:{ru:"Защита инфраструктуры, мониторинг и реагирование",en:"Infrastructure protection, monitoring and response"},directions:[...base,"network","soc","dfir","security-engineering"]},
  "purple-team":{title:"Purple Team",description:{ru:"Сопоставление учебных сценариев и качества обнаружения",en:"Exercise scenarios and detection quality"},directions:[...base,"network","red-team","soc","purple-team"]},
  "devsecops-engineer":{title:"DevSecOps Engineer",description:{ru:"Безопасный выпуск, CI/CD, секреты и инфраструктура",en:"Secure releases, CI/CD, secrets and infrastructure"},directions:[...base,"network","devsecops","appsec","cloud"]},
  "appsec-engineer":{title:"AppSec Engineer",description:{ru:"Защита веб-приложений, API и исходного кода",en:"Protect web apps, APIs and source code"},directions:[...base,"network","appsec","crypto"]},
  "network-security":{title:"Network Security Engineer",description:{ru:"Сети, сегментация, телеметрия и контроль потоков",en:"Networks, segmentation, telemetry and flow control"},directions:[...base,"network","soc"]},
  "dfir-analyst":{title:"DFIR Analyst",description:{ru:"Артефакты, расследование, временная линия и восстановление",en:"Artifacts, investigation, timelines and recovery"},directions:[...base,"network","soc","dfir"]},
  "cloud-security":{title:"Cloud Security Engineer",description:{ru:"IAM, облачные границы, безопасные конфигурации",en:"IAM, cloud boundaries and secure configuration"},directions:[...base,"network","cloud","devsecops"]},
  "grc-analyst":{title:"GRC Analyst",description:{ru:"Риски, политики, контроль и аудит",en:"Risk, policies, controls and audit"},directions:[...base,"grc","security-audit"]},
  "security-engineer":{title:"Security Engineer",description:{ru:"Архитектура защиты и проверка требований",en:"Secure architecture and requirements verification"},directions:[...base,"network","appsec","devsecops","crypto","security-engineering"]},
  "ai-security":{title:"AI Security Engineer",description:{ru:"Безопасная интеграция моделей и контроль данных",en:"Safe model integration and data governance"},directions:[...base,"network","appsec","ai-security"]},
  "threat-intelligence":{title:"Threat Intelligence / Hunter",description:{ru:"Корреляция событий, аналитика угроз и поиск признаков в телеметрии",en:"Telemetry correlation, threat intelligence and hunting"},directions:[...base,"network","soc","threat-intelligence"]},
  "iam":{title:"IAM Engineer",description:{ru:"Управление идентичностями, ролями, жизненным циклом учётных записей",en:"Identity, roles and account lifecycle"},directions:[...base,"network","iam","cloud"]},
  "malware-analysis":{title:"Malware Analyst / Reverse Engineering",description:{ru:"Защитный анализ файлов, метаданных и цифровых артефактов",en:"Defensive analysis of files, metadata and digital artifacts"},directions:[...base,"network","dfir","malware-analysis"]},
  "mobile-security":{title:"Mobile Security Engineer",description:{ru:"Защита мобильных приложений, хранения и доступа",en:"Mobile app, storage and access security"},directions:[...base,"network","appsec","mobile-security"]},
  "ot-ics":{title:"OT/ICS Security Engineer",description:{ru:"Инвентаризация, сегментация и надёжность промышленных систем",en:"Industrial inventories, segmentation and resilience"},directions:[...base,"network","soc","ot-ics"]},
  "vulnerability-management":{title:"Vulnerability Management",description:{ru:"Приоритеты устранения, проверка исправлений и отчётность",en:"Remediation priorities, verification and reporting"},directions:[...base,"network","security-audit","grc","vulnerability-management"]},
  "security-architecture":{title:"Security Architect",description:{ru:"Границы доверия и проектирование систем защиты",en:"Trust boundaries and secure system design"},directions:[...base,"network","appsec","security-engineering","security-architecture"]},
  "privacy":{title:"Privacy Engineer",description:{ru:"Минимизация данных, управление доступом и хранением",en:"Data minimization, access and retention controls"},directions:[...base,"iam","grc","privacy"]}
};
export function goalTitle(goal:CareerGoal){return goal.id==="custom"?goal.title:careerGoals[goal.id].title;}
export function routeDirections(goal:CareerGoal){return goal.id==="custom"?base:careerGoals[goal.id].directions;}
export function routeCourses(goal:CareerGoal){
  const route = routeDirections(goal);
  const selected = new Set(catalog.filter(course=>{
    if(!route.includes(directionIdForCourse(course.direction)!))return false;
    return true;
  }).map(course=>course.id));
  // Include explicit dependencies even if a prerequisite is outside the chosen directions.
  for(const course of [...catalog].reverse())if(selected.has(course.id))for(const prerequisite of course.requires)selected.add(prerequisite);
  return catalog.filter(course=>selected.has(course.id));
}
export function effectiveDirections(goal:CareerGoal):DirectionId[]{
  return [...new Set(routeCourses(goal).map(course=>directionIdForCourse(course.direction)).filter((id):id is DirectionId=>id!==undefined))];
}
export function assessmentCandidates(goal:CareerGoal){
  const courses=routeCourses(goal);
  return effectiveDirections(goal).flatMap(id=>{
    const available=courses.filter(course=>directionIdForCourse(course.direction)===id);
    const choices=[{course:available[0],position:0,level:"foundation" as const},{course:available[Math.floor((available.length-1)/2)],position:.5,level:"application" as const},{course:available[available.length-1],position:1,level:"advanced" as const}];
    const seen=new Set<string>();
    return choices.flatMap(({course,position,level})=>{
      if(!course)return [];
      const lesson=course.lessons[Math.floor((course.lessons.length-1)*position)];
      if(!lesson||seen.has(lesson.id))return [];
      seen.add(lesson.id);
      return [{course,lesson,direction:id,level}];
    });
  });
}
export function assessmentFor(goal:CareerGoal, answers:Record<string,number>):ReadinessAssessment{
  return {goal:goal.id,answers:Object.fromEntries(assessmentCandidates(goal).filter(({lesson})=>Object.hasOwn(answers,lesson.id)).map(({lesson})=>[lesson.id,answers[lesson.id]===lesson.quiz.answer])),completedAt:new Date().toISOString()};
}
export function learningRoute(goal:CareerGoal, readiness:ReadinessAssessment|null, progress:Progress){
  const courses=routeCourses(goal), candidates=assessmentCandidates(goal);
  const valid=readiness?.goal===goal.id?readiness:null;
  const groups=effectiveDirections(goal).map(id=>{
    const questions=candidates.filter(q=>q.direction===id);
    const answered=questions.filter(q=>valid&&Object.hasOwn(valid.answers,q.lesson.id));
    const correct=answered.filter(q=>valid?.answers[q.lesson.id]).length;
    return {id, title:directions.find(d=>d.id===id)!.title, total:questions.length, correct, answered:answered.length, quick:questions.length>0&&answered.length===questions.length&&correct===questions.length};
  });
  const remaining=courses.flatMap(course=>course.lessons.filter(lesson=>!progress.completed.includes(lesson.id)||!progress.passed.includes(lesson.id)).map(lesson=>({course,lesson})));
  const gaps=groups.filter(group=>!group.quick);
  let weak:typeof remaining[number]|undefined;
  for(const group of gaps){
    const questions=candidates.filter(q=>q.direction===group.id);
    const gap=questions.find(q=>!valid||valid.answers[q.lesson.id]!==true);
    const groupRemaining=remaining.filter(({course})=>directionIdForCourse(course.direction)===group.id);
    if(!groupRemaining.length)continue;
    const targetIndex=gap?courses.findIndex(course=>course.id===gap.course.id):-1;
    const later=groupRemaining.find(item=>courses.findIndex(course=>course.id===item.course.id)>=targetIndex);
    weak=later??groupRemaining[0];
    break;
  }
  // Assessment informs a starting point but keeps the prerequisite-ordered route visible.
  // A fully answered diagnostic should not send an advanced learner back to variables.
  // Recommend a capstone-level lesson in the chosen specialization without marking prerequisites complete.
  const focus:Partial<Record<CareerGoal["id"],DirectionId>>={"pentest-auditor": "security-audit", "red-team": "red-team", "soc-analyst": "soc", "blue-team": "soc", "purple-team": "purple-team", "devsecops-engineer": "devsecops", "appsec-engineer": "appsec", "network-security": "network", "dfir-analyst": "dfir", "cloud-security": "cloud", "grc-analyst": "grc", "security-engineer": "security-engineering", "ai-security": "ai-security", "threat-intelligence": "threat-intelligence", "iam": "iam", "malware-analysis": "malware-analysis", "mobile-security": "mobile-security", "ot-ics": "ot-ics", "vulnerability-management": "vulnerability-management", "security-architecture": "security-architecture", "privacy": "privacy"};
  const advanced=valid&&groups.every(group=>group.quick)
    ? ([...candidates].reverse().find(q=>q.direction===(focus[goal.id]??"foundations")&&q.level==="advanced")??[...candidates].reverse().find(q=>q.level==="advanced"))
    : undefined;
  const applied=advanced?remaining.find(item=>item.lesson.id===advanced.lesson.id)??remaining.find(item=>item.course.id===advanced.course.id):undefined;
  const next=weak??applied??remaining[0]??null;
  return {courses,groups,next,correct:groups.reduce((s,g)=>s+g.correct,0),total:groups.reduce((s,g)=>s+g.total,0)};
}
export function goalLabel(goal:CareerGoal,locale:Locale){return goal.id==="custom"?goal.title:careerGoals[goal.id].description[locale];}
