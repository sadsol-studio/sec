export type ClockEvidence={recorded:number;offset:number;uncertainty:number};
export type Relation='before'|'after'|'uncertain';
export function normalizeEvidence(e:ClockEvidence){
 if(![e.recorded,e.offset,e.uncertainty].every(Number.isSafeInteger)||e.uncertainty<0)throw new Error('Invalid clock evidence');
 const minute=e.recorded-e.offset;
 return {minute,earliest:minute-e.uncertainty,latest:minute+e.uncertainty};
}
export function compareEvidence(a:ClockEvidence,b:ClockEvidence):Relation{
 const x=normalizeEvidence(a),y=normalizeEvidence(b);
 return x.latest<y.earliest?'before':x.earliest>y.latest?'after':'uncertain';
}
export const timelineEvents=[
 {id:'E1',source:'Gateway',recorded:2,offset:0,uncertainty:0,label:{ru:'Запрос доступности',en:'Availability request'}},
 {id:'E2',source:'Endpoint',recorded:8,offset:3,uncertainty:2,label:{ru:'Сохранение файла',en:'File saved'}},
 {id:'E3',source:'Storage',recorded:7,offset:0,uncertainty:1,label:{ru:'Изменение записи',en:'Record changed'}},
 {id:'E4',source:'Service',recorded:6,offset:-2,uncertainty:1,label:{ru:'Событие приложения',en:'Application event'}},
 {id:'E5',source:'Gateway',recorded:15,offset:0,uncertainty:0,label:{ru:'Возврат к норме',en:'Return to normal'}},
] as const;
export const timelinePairs=[[0,1],[1,2],[3,4]] as const;
export type TimelineAnswer={minutes:string[];relations:string[]};
export function gradeTimeline(answer:TimelineAnswer){
 const minutes=timelineEvents.map((event,i)=>{const expected=normalizeEvidence(event);return {...expected,correct:answer.minutes[i]?.trim()!==''&&Number(answer.minutes[i])===expected.minute}});
 const relations=timelinePairs.map(([a,b],i)=>{const expected=compareEvidence(timelineEvents[a],timelineEvents[b]);return {expected,correct:answer.relations[i]===expected}});
 const score=[...minutes,...relations].filter(x=>x.correct).length;
 return {minutes,relations,score,passed:score===8&&answer.minutes.length===5&&answer.relations.length===3};
}
