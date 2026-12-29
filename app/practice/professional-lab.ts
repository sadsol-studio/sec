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


// A role-only deep link keeps the introductory case; a lab ID never crosses a role boundary.
const levelOrder={foundation:0,intermediate:1,advanced:2} as const;
export function roleLabOptions(labs:ProfessionalLab[],role:string){
 return labs.filter(l=>l.role===role).sort((a,b)=>(levelOrder[a.level]??0)-(levelOrder[b.level]??0));
}
export function selectProfessionalLab(labs:ProfessionalLab[],role:string|null,labId:string|null){
 const exact=labId?labs.find(l=>l.id===labId&&(!role||l.role===role)):undefined;
 return exact??(role?roleLabOptions(labs,role)[0]:undefined)??labs.find(l=>l.level==='foundation')??labs[0];
}
export function normalizePinnedArtifacts(lab:ProfessionalLab,value:unknown):string[]{
 if(!Array.isArray(value))return [];
 const known=new Set(lab.artifacts.map(a=>a.id));
 return [...new Set(value.filter((item):item is string=>typeof item==='string'&&known.has(item)))];
}
export function togglePinnedArtifact(lab:ProfessionalLab,pinned:unknown,id:string):string[]{
 const previous=normalizePinnedArtifacts(lab,pinned);
 if(!lab.artifacts.some(a=>a.id===id))return previous;
 return previous.includes(id)?previous.filter(x=>x!==id):[...previous,id];
}
