export const detectionIds=['baseline','focused','balanced'] as const;
export type DetectionId=typeof detectionIds[number];
/** Fixed, reviewed training cases and outputs of three fictional classifiers. No live event or target processing. */
export const detectionCases=[
 {id:'Q01',label:true,baseline:true,focused:true,balanced:true},
 {id:'Q02',label:true,baseline:true,focused:true,balanced:true},
 {id:'Q03',label:true,baseline:true,focused:false,balanced:true},
 {id:'Q04',label:true,baseline:false,focused:false,balanced:true},
 {id:'Q05',label:false,baseline:true,focused:false,balanced:true},
 {id:'Q06',label:false,baseline:true,focused:false,balanced:true},
 {id:'Q07',label:false,baseline:true,focused:false,balanced:false},
 {id:'Q08',label:false,baseline:false,focused:false,balanced:false},
 {id:'Q09',label:false,baseline:false,focused:false,balanced:false},
 {id:'Q10',label:false,baseline:false,focused:false,balanced:false},
] as const;
export function scoreDetection(id:DetectionId){
 const tp=detectionCases.filter(x=>x.label&&x[id]).length,fp=detectionCases.filter(x=>!x.label&&x[id]).length,fn=detectionCases.filter(x=>x.label&&!x[id]).length,tn=detectionCases.filter(x=>!x.label&&!x[id]).length;
 return {tp,fp,fn,tn,precision:tp+fp?tp/(tp+fp):null,recall:tp+fn?tp/(tp+fn):null};
}
export function compareDetections(missedCost:number,reviewCost:number){
 if(!Number.isFinite(missedCost)||!Number.isFinite(reviewCost)||missedCost<0||reviewCost<0)throw Error('Invalid cost');
 return detectionIds.map(id=>{const score=scoreDetection(id);return{id,...score,cost:score.fn*missedCost+score.fp*reviewCost}}).sort((a,b)=>a.cost-b.cost);
}
