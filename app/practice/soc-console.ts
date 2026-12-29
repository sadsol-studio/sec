export type EventSource='auth'|'file'|'change'|'endpoint'|'collector';
export type Outcome='allowed'|'denied'|'info'|'warning';
export type SocEvent={id:string;timestamp:string;source:EventSource;actor:string;asset:string;action:string;outcome:Outcome;session:string;detail:{ru:string;en:string}};
const ev=(id:string,timestamp:string,source:EventSource,actor:string,asset:string,action:string,outcome:Outcome,session:string,ru:string,en:string):SocEvent=>({id,timestamp,source,actor,asset,action,outcome,session,detail:{ru,en}});
export const socEvents:SocEvent[]=[
 ev('A01','2026-06-12T08:12:00Z','auth','analyst-03','portal','sign-in','denied','S-101','Один отказ входа с управляемого устройства','One denied login from a managed device'),
 ev('A02','2026-06-12T11:13:00+03:00','change','helpdesk','analyst-03','approved-reset','info','S-101','Сброс пароля согласован; затем повторный вход','Approved password reset; subsequent retry'),
 ev('A03','2026-06-12T08:13:30Z','auth','analyst-03','portal','sign-in','allowed','S-101','Вход после сброса','Successful login after reset'),
 ev('E01','2026-06-12T08:20:00Z','endpoint','svc-update','workstation-05','update','info','M-15','Плановое обновление','Scheduled update'),
 ev('F01','2026-06-12T08:24:00Z','file','learner-11','class-17','read','denied','S-110','Запись другой группы недоступна','Other group record denied'),
 ev('A04','2026-06-12T08:25:00Z','auth','learner-11','portal','sign-in','allowed','S-110','Управляемое устройство','Known device'),
 ev('A05','2026-06-12T08:30:00Z','auth','instructor-02','portal','sign-in','denied','S-113','Отказ при истёкшей сессии','Denied expired session'),
 ev('A07','2026-06-12T08:41:00Z','auth','finance-07','finance','sign-in','allowed','S-117','Устройство отсутствует в инвентаре','Device absent from inventory'),
 ev('A09','2026-06-12T11:42:00+03:00','auth','finance-07','finance','session-review','warning','S-117','Вход не связан с согласованным изменением','Sign-in not linked to approved change'),
 ev('F03','2026-06-12T08:43:00Z','file','session-S117','finance-records','read','allowed','S-117','В той же сессии отмечено чтение закрытой записи','Restricted record read in the same session'),
 ev('C02','2026-06-12T08:45:00Z','change','svc-backup','archive','approved-backup','info','M-18','Резервирование согласовано на 08:45–09:00 UTC','Backup approved for 08:45–09:00 UTC'),
 ev('F04','2026-06-12T08:50:00Z','file','svc-backup','archive','read','allowed','M-18','Чтение в согласованное окно','Read in the approved window'),
 ev('H01','2026-06-12T08:55:00Z','collector','ingest','file-service','heartbeat','info','-','Последняя принятая контрольная запись','Latest received heartbeat'),
 ev('H02','2026-06-12T09:06:00Z','collector','ingest','file-service','heartbeat','warning','-','Контрольные записи не появились после 08:55','No heartbeats received after 08:55'),
];socEvents.push({...socEvents[7]}); // retransmitted copy of the same original event
export type EventFilter={source:EventSource|'all';outcome:Outcome|'all';query:string};
export function filterEvents(f:EventFilter){const seen=new Set<string>(),query=f.query.trim().toLowerCase();return socEvents.filter(e=>{if(seen.has(e.id))return false;seen.add(e.id);return(f.source==='all'||e.source===f.source)&&(f.outcome==='all'||e.outcome===f.outcome)&&(!query||[e.id,e.actor,e.asset,e.action,e.session,e.detail.ru,e.detail.en].some(s=>s.toLowerCase().includes(query)));}).sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp));}
export function groupBySource(events:SocEvent[]){return events.reduce<Record<string,number>>((acc,e)=>({...acc,[e.source]:(acc[e.source]??0)+1}),{});}
export type Priority='routine'|'review'|'urgent';
export const socCases=[{id:'case-a',title:{ru:'Отказ входа analyst-03',en:'analyst-03 denied login'},detail:{ru:'Отметьте отказ входа и согласование сброса.',en:'Mark the denied login and approved reset.'},required:['A01','A02'],priority:'review'},{id:'case-b',title:{ru:'Сессия finance-07',en:'finance-07 session'},detail:{ru:'Свяжите успешный вход, проверку устройства и чтение файла по идентификатору сессии.',en:'Link successful sign-in, device review and file read by session ID.'},required:['A07','A09','F03'],priority:'urgent'},{id:'case-c',title:{ru:'Резервирование архива',en:'Archive backup'},detail:{ru:'Найдите утверждённое окно резервирования.',en:'Find the approved backup window.'},required:['C02'],priority:'routine'}] as const;
export type Triage={priority:Record<string,Priority>;selected:string[]};
export function gradeTriage(answer:Triage){const selected=new Set(answer.selected),expected=new Set<string>(socCases.flatMap(c=>[...c.required]));const results=socCases.map(c=>({id:c.id,priorityCorrect:answer.priority[c.id]===c.priority,evidenceCorrect:c.required.every(id=>selected.has(id))}));const extraneous=answer.selected.filter(id=>!expected.has(id));const checks=results.reduce((sum,r)=>sum+Number(r.priorityCorrect)+Number(r.evidenceCorrect),0)+Number(extraneous.length===0);return {results,extraneous,correct:checks,total:7,passed:checks===7};}
