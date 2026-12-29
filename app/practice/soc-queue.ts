export type Triage='escalate'|'investigate'|'close-expected';
export type QueueEvidence={confirmedImpact:boolean;approvedActivity:boolean;completeEvidence:boolean};
export const queueCases=[
 {id:'Q1',title:{ru:'Ошибочная смена прав',en:'Incorrect permission change'},confirmedImpact:true,approvedActivity:false,completeEvidence:true},
 {id:'Q2',title:{ru:'Нет данных от источника',en:'Source records missing'},confirmedImpact:false,approvedActivity:false,completeEvidence:false},
 {id:'Q3',title:{ru:'Согласованный контрольный запуск',en:'Approved control run'},confirmedImpact:false,approvedActivity:true,completeEvidence:true},
 {id:'Q4',title:{ru:'Плановая работа, результат неполный',en:'Planned work, incomplete result'},confirmedImpact:false,approvedActivity:true,completeEvidence:false},
 {id:'Q5',title:{ru:'Подтверждённый сбой функции',en:'Confirmed service disruption'},confirmedImpact:true,approvedActivity:true,completeEvidence:true},
] as const;
export function deriveTriage(e:QueueEvidence):Triage{
 if(e.confirmedImpact)return 'escalate';
 if(e.approvedActivity&&e.completeEvidence)return 'close-expected';
 return 'investigate';
}
export function gradeQueue(answers:readonly string[]){
 const rows=queueCases.map((c,i)=>{const expected=deriveTriage(c);return {expected,correct:answers[i]===expected}});
 const score=rows.filter(x=>x.correct).length;return {rows,score,passed:score===queueCases.length&&answers.length===queueCases.length};
}
