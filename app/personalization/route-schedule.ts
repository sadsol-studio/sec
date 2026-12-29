import { learningRoute } from "./career-route";
import { directionIdForCourse } from "../content/directions";
import { evaluateSkills } from "../content/skills";
import type { CareerGoal, Progress, ReadinessAssessment } from "../progress/data";
function localDate(date:Date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;}
function dateOffset(date:Date,days:number){const result=new Date(date);result.setDate(result.getDate()+days);return result;}
export function scheduleRoute(goal:CareerGoal,readiness:ReadinessAssessment|null,progress:Progress,weeklyMinutes:number,now=new Date()){
  const route=learningRoute(goal,readiness,progress);
  const done=new Set(progress.completed),quiz=new Set(progress.passed);
  const pending=route.courses.flatMap(course=>course.lessons.filter(lesson=>!done.has(lesson.id)||!quiz.has(lesson.id)).map(lesson=>({course,lesson})));
  const remainingMinutes=pending.reduce((sum,{lesson})=>sum+lesson.minutes,0);
  const target=Math.max(1,weeklyMinutes);
  const days=Math.ceil(remainingMinutes*7/target);
  const monday=dateOffset(now,-((now.getDay()+6)%7)), today=localDate(now);
  const sum=(from:Date)=>Object.entries(progress.studyDays).filter(([day])=>day>=localDate(from)&&day<=today).reduce((total,[,seconds])=>total+seconds,0);
  const thisWeekMinutes=Math.floor(sum(monday)/60);
  let budget=Math.max(0,target-thisWeekMinutes);
  const items: Array<(typeof pending)[number]&{plannedMinutes:number;partial:boolean}>=[];
  const nextIndex=route.next?pending.findIndex(item=>item.lesson.id===route.next?.lesson.id):-1;
  // Start with the assessed weak block; remaining familiar foundations are still in the ordered route.
  const priorityQueue=nextIndex>0?[...pending.slice(nextIndex),...pending.slice(0,nextIndex)]:pending;
  for(const item of priorityQueue){
    if(budget<=0||items.length>=12)break;
    const plannedMinutes=Math.min(budget,item.lesson.minutes);
    items.push({...item,plannedMinutes,partial:plannedMinutes<item.lesson.minutes});
    budget-=plannedMinutes;
  }
  const takenAt=readiness?new Date(readiness.completedAt):now;
  const elapsedDays=Math.max(0,Math.floor((now.getTime()-takenAt.getTime())/86400000));
  const observationDays=Math.min(14,elapsedDays);
  const recentMinutes=observationDays>=7?Math.floor(sum(dateOffset(now,-observationDays+1))/60):0;
  const observedWeekly=observationDays>=7&&recentMinutes>0?Math.round(recentMinutes*7/observationDays):null;
  const observedDays=observedWeekly&&remainingMinutes>0?Math.ceil(remainingMinutes*7/observedWeekly):null;
  const relevant=new Set(route.courses.flatMap(course=>course.lessons.map(lesson=>lesson.id)));
  const skills=evaluateSkills(progress).filter(skill=>relevant.has(skill.lessonId));
  const milestones=route.groups.map(group=>{
    const lessons=route.courses.filter(c=>directionIdForCourse(c.direction)===group.id).flatMap(course=>course.lessons);
    const requiredSkills=skills.filter(skill=>skill.direction===group.id);
    return {...group,lessonTotal:lessons.length,lessonsDone:lessons.filter(l=>done.has(l.id)&&quiz.has(l.id)).length,skillTotal:requiredSkills.length,skillsVerified:requiredSkills.filter(skill=>skill.status==="verified").length};
  });
  return {remainingMinutes,days,estimatedDate:dateOffset(now,days),thisWeekMinutes,weeklyMinutes:target,items,observedWeekly,observedDays,recentPeriod:observationDays,milestones};
}
