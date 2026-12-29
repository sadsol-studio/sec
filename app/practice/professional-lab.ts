import type {ProfessionalLab,TaskKind} from '../content/professional-labs';
export function normalizeAnswer(kind:TaskKind,value:string):string {
 const s=value.trim();
 if(kind==='evidence')return s.split(/[,;\s]+/).filter(Boolean).map(x=>x.toUpperCase()).sort().join(',');
 if(kind==='number') {const v=s.replace(',','.');return /^[-+]?\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?String(Number(v)):'!invalid';}
 return s.toLocaleUpperCase().replace(/\s+/g,' ');
}
export function gradeProfessionalLab(lab:ProfessionalLab,answers:Record<string,string>,notes:{finding:string;next:string}){
 const results=lab.stages.flatMap(stage=>stage.tasks.map(task=>({id:task.id,correct:normalizeAnswer(task.kind,answers[task.id]??'')===normalizeAnswer(task.kind,task.expected)})));
 const correct=results.filter(x=>x.correct).length;
 // Free-form report is saved as evidence of work, not automatically graded for semantics.
 const reportPresent=notes.finding.trim().length>=30&&notes.next.trim().length>=30;
 const passed=correct===results.length&&reportPresent;
 return {results,correct,total:results.length,reportPresent,passed,flag:passed?'FLAG{'+lab.id.toUpperCase().replaceAll('-','_')+'}':null};
}
