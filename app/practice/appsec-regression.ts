export type ControlEvidence={session:'valid'|'expired'|'missing'|'unknown';permission:boolean|null;method:'read'|'write';proof:boolean|null};
export type ControlDecision='allow'|'deny'|'unknown';
export const regressionCases=[
 {id:'A1',title:{ru:'Чтение своей записи',en:'Read own record'},session:'valid',permission:true,method:'read',proof:null},
 {id:'A2',title:{ru:'Чтение чужой записи',en:'Read unrelated record'},session:'valid',permission:false,method:'read',proof:null},
 {id:'A3',title:{ru:'Завершённая сессия',en:'Ended session'},session:'expired',permission:true,method:'read',proof:null},
 {id:'A4',title:{ru:'Изменение назначенной записи',en:'Update assigned record'},session:'valid',permission:true,method:'write',proof:true},
 {id:'A5',title:{ru:'Изменение без подтверждения',en:'Update without request proof'},session:'valid',permission:true,method:'write',proof:false},
 {id:'A6',title:{ru:'Изменение неназначенной записи',en:'Update unrelated record'},session:'valid',permission:false,method:'write',proof:true},
 {id:'A7',title:{ru:'Неизвестное состояние прав',en:'Unknown authorization evidence'},session:'valid',permission:null,method:'write',proof:true},
 {id:'A8',title:{ru:'Отсутствующая сессия',en:'Missing session'},session:'missing',permission:true,method:'write',proof:true},
] as const;
export function expectedDecision(e:ControlEvidence):ControlDecision{
 if(e.session==='expired'||e.session==='missing'||e.permission===false||(e.method==='write'&&e.proof===false))return 'deny';
 if(e.session==='unknown'||e.permission===null||(e.method==='write'&&e.proof===null))return 'unknown';
 return 'allow';
}
export function gradeRegression(answers:readonly string[]){
 const rows=regressionCases.map((r,i)=>{const expected=expectedDecision(r);return {expected,correct:answers[i]===expected}});
 const score=rows.filter(r=>r.correct).length;return {rows,score,passed:score===rows.length&&answers.length===rows.length};
}
