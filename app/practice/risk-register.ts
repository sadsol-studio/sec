export type Scale=1|2|3|null;
export type RiskAnswer={likelihood:Scale;impact:Scale;priority:number|null};
export const trainingRisks=[
 {id:'R1',likelihood:3,impact:3},{id:'R2',likelihood:2,impact:1},{id:'R3',likelihood:null,impact:3}
] as const;
export function scoreRisk(likelihood:Scale,impact:Scale):number|null{
 if(likelihood===null||impact===null||![1,2,3].includes(likelihood)||![1,2,3].includes(impact))return null;
 return likelihood*impact;
}
export function gradeRiskRegister(answers:Record<string,Partial<RiskAnswer>>){
 const results=trainingRisks.map(r=>{const a=answers[r.id];return {id:r.id,likelihood:a?.likelihood===r.likelihood,impact:a?.impact===r.impact,priority:a?.priority===scoreRisk(r.likelihood,r.impact)};});
 const score=results.reduce((n,x)=>n+Number(x.likelihood)+Number(x.impact)+Number(x.priority),0);
 return {results,score,passed:score===results.length*3};
}
