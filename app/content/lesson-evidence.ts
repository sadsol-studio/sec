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
 if(interactive==="secure-input"&&lesson.id==="appsec-query-data")ids.push(...[1,2,3,4].map(i=>lesson.id+"-query-"+i));
 if(interactive==="secure-input"&&lesson.id==="appsec-rendering")ids.push(...[1,2,3].map(i=>lesson.id+"-render-"+i));
 if(interactive==="hash-check")ids.push(...[1,2,3].map(i=>lesson.id+"-hash-"+i));
 if(interactive==="byte-model")ids.push(...[1,2,3,4].map(i=>lesson.id+"-byte-"+i));
 if(interactive==="tls-review")ids.push(...[1,2,3,4].map(i=>lesson.id+"-cert-"+i));
 if(interactive==="transport")ids.push(lesson.id+"-transport-reliable",lesson.id+"-transport-datagram");
 if(interactive==="release-gate")ids.push(lesson.id+"-gate-decision",lesson.id+"-gate-remediation");
 if(interactive&&["subnet","segmentation","soc-console","access-matrix","detection-quality","supply-review","risk-register","container-policy","dfir-timeline","config-review","iac-review","shell-quote","shell-condition","shell-loop","soc-queue","mac-lab","appsec-regression","cloud-controls"].includes(interactive))ids.push(lesson.id+"-lab");
 return ids;
}
export function lessonEvidenceIds(lesson:Lesson):string[]{
 return [...new Set([lesson.exercise?.id,lesson.transfer?.id,lesson.casePractice?.id,...requiredLabEvidenceIds(lesson)].filter((id):id is string=>Boolean(id)))];
}
