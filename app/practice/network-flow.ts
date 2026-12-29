export type FlowVerdict='allowed'|'denied'|'unknown';
export type FlowRecord={id:string;minute:number;source:'edge'|'internal';from:string;to:string;verdict:FlowVerdict;bytes:number|null};
export const flowRecords:readonly FlowRecord[]=[
 {id:'F1',minute:2,source:'edge',from:'visitor',to:'portal',verdict:'allowed',bytes:1000},
 {id:'F2',minute:5,source:'edge',from:'visitor',to:'archive',verdict:'denied',bytes:0},
 {id:'F3',minute:11,source:'internal',from:'app',to:'archive',verdict:'denied',bytes:0},
 {id:'F4',minute:15,source:'internal',from:'app',to:'archive',verdict:'unknown',bytes:null},
 {id:'F5',minute:17,source:'edge',from:'operator',to:'portal',verdict:'allowed',bytes:1200},
 {id:'F6',minute:20,source:'internal',from:'app',to:'records',verdict:'allowed',bytes:1500},
];
export function filterFlows(records:readonly FlowRecord[],f:{start:number;end:number;source:'all'|FlowRecord['source'];verdict:'all'|FlowVerdict}){
 if(!Number.isSafeInteger(f.start)||!Number.isSafeInteger(f.end)||f.start<0||f.end<=f.start)throw new Error('Invalid interval');
 return records.filter(r=>r.minute>=f.start&&r.minute<f.end&&(f.source==='all'||r.source===f.source)&&(f.verdict==='all'||r.verdict===f.verdict));
}
export function summarizeFlows(records:readonly FlowRecord[]){
 return {records:records.length,allowed:records.filter(r=>r.verdict==='allowed').length,denied:records.filter(r=>r.verdict==='denied').length,unknown:records.filter(r=>r.verdict==='unknown').length,bytesKnown:records.reduce((n,r)=>n+(r.bytes??0),0),bytesUnknown:records.filter(r=>r.bytes===null).length};
}
export type FlowFilter=Parameters<typeof filterFlows>[1];
export const flowTasks=[
 {filter:{start:0,end:20,source:'edge',verdict:'denied'},metric:'records',title:{ru:'Сколько отказов зарегистрировал edge в интервале [0, 20)?',en:'How many denials were recorded at edge in [0, 20)?'}},
 {filter:{start:0,end:21,source:'all',verdict:'all'},metric:'bytesKnown',title:{ru:'Какова сумма всех известных объёмов в байтах за [0, 21)?',en:'What is the sum of all known byte quantities in [0, 21)?'}},
 {filter:{start:0,end:21,source:'all',verdict:'unknown'},metric:'records',title:{ru:'Сколько записей с неизвестным вердиктом за [0, 21)?',en:'How many records have an unknown verdict in [0, 21)?'}},
] as const;
export function gradeFlowTask(index:number,filter:FlowFilter,answer:string){
 const task=flowTasks[index];if(!task)throw new Error('Unknown exercise');
 const scope=Object.entries(task.filter).every(([key,value])=>filter[key as keyof FlowFilter]===value);
 const expected=summarizeFlows(filterFlows(flowRecords,task.filter))[task.metric];
 return {scope,expected,passed:scope&&answer.trim()!==''&&Number(answer)===expected};
}
