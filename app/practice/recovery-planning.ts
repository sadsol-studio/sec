type RestorePoint={minute:number;verified:boolean};
export type RecoveryScenario={outage:number;rpo:number;rto:number;points:RestorePoint[];stages:(number|null)[]};
export const recoveryScenarios:RecoveryScenario[]=[
 {outage:120,rpo:15,rto:45,points:[{minute:80,verified:true},{minute:95,verified:true},{minute:110,verified:false},{minute:125,verified:true}],stages:[5,12,8,10]},
 {outage:180,rpo:10,rto:40,points:[{minute:160,verified:true},{minute:172,verified:true},{minute:178,verified:false}],stages:[10,20,15,10]},
 {outage:240,rpo:20,rto:60,points:[{minute:225,verified:false},{minute:245,verified:true}],stages:[10,null,12,8]},
];
export function evaluateRecovery(s:RecoveryScenario){
 if(![s.outage,s.rpo,s.rto,...s.points.map(p=>p.minute),...s.stages.filter(x=>x!==null)].every(n=>Number.isSafeInteger(n)&&n>=0)||!s.stages.length)throw new Error('Invalid recovery evidence');
 const valid=s.points.filter(p=>p.verified&&p.minute<=s.outage).map(p=>p.minute);
 const restorePoint=valid.length?Math.max(...valid):null;
 const loss=restorePoint===null?null:s.outage-restorePoint;
 const elapsed=s.stages.some(x=>x===null)?null:s.stages.reduce<number>((sum,x)=>sum+(x??0),0);
 return {restorePoint,loss,elapsed,rpoMet:loss===null?null:loss<=s.rpo,rtoMet:elapsed===null?null:elapsed<=s.rto};
}
export function gradeRecovery(index:number,answers:readonly string[]){
 const result=evaluateRecovery(recoveryScenarios[index]);
 const expected=[result.loss===null?'unknown':String(result.loss),result.elapsed===null?'unknown':String(result.elapsed),result.rpoMet===null?'unknown':result.rpoMet?'yes':'no',result.rtoMet===null?'unknown':result.rtoMet?'yes':'no'];
 const checks=expected.map((value,i)=>answers[i]?.trim()===value);
 const score=checks.filter(Boolean).length;return {result,expected,checks,score,passed:score===4&&answers.length===4};
}
