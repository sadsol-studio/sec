export type PlanRow={id:string;resource:string;action:'create'|'update'|'replace'|'delete'|'none';planVersion:string;approvedVersion:string|null;policy:boolean|null;protectedData:boolean;restoreVerified:boolean|null};
export type PlanStatus='ready'|'hold'|'unknown';
export const iacPlans:PlanRow[]=[
 {id:'P1',resource:'test-portal',action:'update',planVersion:'v3',approvedVersion:'v3',policy:true,protectedData:false,restoreVerified:null},
 {id:'P2',resource:'test-store',action:'delete',planVersion:'v3',approvedVersion:'v3',policy:true,protectedData:true,restoreVerified:true},
 {id:'P3',resource:'test-network',action:'update',planVersion:'v4',approvedVersion:'v3',policy:true,protectedData:false,restoreVerified:null},
 {id:'P4',resource:'test-audit',action:'create',planVersion:'v3',approvedVersion:'v3',policy:null,protectedData:false,restoreVerified:null},
 {id:'P5',resource:'test-records',action:'replace',planVersion:'v3',approvedVersion:'v3',policy:true,protectedData:true,restoreVerified:false},
 {id:'P6',resource:'test-monitor',action:'update',planVersion:'v3',approvedVersion:'v3',policy:true,protectedData:false,restoreVerified:null},
];
export function classifyPlan(p:PlanRow):PlanStatus{
 if(p.policy===false||(p.approvedVersion!==null&&p.approvedVersion!==p.planVersion)||(p.action==='delete'&&p.protectedData)||(p.action==='replace'&&p.protectedData&&p.restoreVerified===false))return 'hold';
 if(p.policy===null||p.approvedVersion===null||(p.action==='replace'&&p.protectedData&&p.restoreVerified===null))return 'unknown';
 return 'ready';
}
export function gradePlan(answers:readonly string[]){
 const rows=iacPlans.map((r,i)=>{const expected=classifyPlan(r);return {expected,correct:answers[i]===expected}});
 const score=rows.filter(x=>x.correct).length;return {rows,score,passed:score===iacPlans.length&&answers.length===iacPlans.length};
}
