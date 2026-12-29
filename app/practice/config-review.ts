export type ReviewStatus='match'|'drift'|'unknown'|'exception';
export type ConfigEvidence={expected:string;observed:string|null;exception:{approved:boolean;allowed:string;expires:number}|null};
export function classifyConfig(e:ConfigEvidence,day:number):ReviewStatus{
 if(e.observed===null)return 'unknown';
 if(e.observed===e.expected)return 'match';
 if(e.exception?.approved&&e.exception.allowed===e.observed&&e.exception.expires>day)return 'exception';
 return 'drift';
}
export const configRows=[
 {id:'C1',title:{ru:'Многофакторная защита администраторов',en:'MFA for administrators'},expected:'on',observed:'on',exception:null},
 {id:'C2',title:{ru:'Журналирование изменений',en:'Change logging'},expected:'on',observed:'off',exception:null},
 {id:'C3',title:{ru:'Проверка восстановления',en:'Restore verification'},expected:'passed',observed:null,exception:null},
 {id:'C4',title:{ru:'Интервал хранения тестовых журналов',en:'Test log retention'},expected:'30 d',observed:'14 d',exception:{approved:true,allowed:'14 d',expires:20}},
 {id:'C5',title:{ru:'Режим тестовой диагностики',en:'Test diagnostics mode'},expected:'off',observed:'on',exception:{approved:true,allowed:'on',expires:10}},
 {id:'C6',title:{ru:'Контроль доступа к артефактам',en:'Artifact access review'},expected:'on',observed:'off',exception:{approved:false,allowed:'off',expires:30}},
] as const;
export function gradeConfigReview(answers:readonly string[]){
 const rows=configRows.map((r,i)=>{const expected=classifyConfig(r,10);return {expected,correct:expected===answers[i]}});
 const score=rows.filter(x=>x.correct).length;
 return {rows,score,passed:score===configRows.length&&answers.length===configRows.length};
}
