type CloudResource={purpose:'private'|'public';visibility:'private'|'public'|null;encryption:boolean|null;audit:boolean|null;roleBound:boolean|null};
export type CloudStatus='conform'|'drift'|'unknown';
export const cloudResources=[
 {id:'C1',name:'public-assets',purpose:'public',visibility:'public',encryption:true,audit:true,roleBound:true},
 {id:'C2',name:'private-records',purpose:'private',visibility:'public',encryption:true,audit:true,roleBound:true},
 {id:'C3',name:'private-archive',purpose:'private',visibility:'private',encryption:null,audit:true,roleBound:true},
 {id:'C4',name:'private-log',purpose:'private',visibility:'private',encryption:true,audit:false,roleBound:true},
 {id:'C5',name:'private-backup',purpose:'private',visibility:'private',encryption:true,audit:true,roleBound:true},
 {id:'C6',name:'public-docs',purpose:'public',visibility:'public',encryption:true,audit:true,roleBound:null},
] as const;
export function assessCloud(r:CloudResource):CloudStatus{
 if(r.visibility!==null&&r.visibility!==r.purpose||r.encryption===false||r.audit===false||r.roleBound===false)return 'drift';
 if(r.visibility===null||r.encryption===null||r.audit===null||r.roleBound===null)return 'unknown';
 return 'conform';
}
export function gradeCloud(answers:readonly string[]){
 const rows=cloudResources.map((r,i)=>{const expected=assessCloud(r);return {expected,correct:answers[i]===expected}});
 const score=rows.filter(r=>r.correct).length;return {rows,score,passed:score===rows.length&&answers.length===rows.length};
}
