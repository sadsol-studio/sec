import type {Course} from './course-schema';
import {hasTerminalPractice} from '../practice/terminal-model';
type Lesson=Course["lessons"][number];
export function requiredLabEvidenceIds(lesson:Lesson):string[]{
 const ids=(lesson.sqlPractice??[]).map(task=>task.id);
 if(hasTerminalPractice(lesson.id)&&!lesson.exercise)ids.push(lesson.id+"-terminal");
 const interactive=lesson.interactive;
 if(interactive==="recovery-planning")ids.push(...[1,2,3].map(i=>lesson.id+"-recovery-"+i));
 if(interactive==="network-flow")ids.push(...[1,2,3].map(i=>lesson.id+"-flow-"+i));
 if(interactive==="dns-cache")ids.push(...[1,2].map(i=>lesson.id+"-cache-"+i));
 if(interactive&&["supply-review","risk-register","container-policy","dfir-timeline","config-review","iac-review","shell-quote","shell-condition","shell-loop","soc-queue","mac-lab"].includes(interactive))ids.push(lesson.id+"-lab");
 return ids;
}
export function lessonEvidenceIds(lesson:Lesson):string[]{
 return [...new Set([lesson.exercise?.id,lesson.transfer?.id,lesson.casePractice?.id,...requiredLabEvidenceIds(lesson)].filter((id):id is string=>Boolean(id)))];
}
