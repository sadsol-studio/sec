export type TraceId='quote'|'condition'|'loop';
export const shellTraceTasks=[
 {id:'quote',inputs:['Inventory Report','Daily Log'],template:(s:string)=>"label='"+s+"'\nprintf '%s\\n' \"$label\"\nprintf '%s\\n' '$label'"},
 {id:'condition',inputs:[5,2],template:(n:number)=>"count="+n+"\nif [ \"$count\" -ge 3 ]; then\n  printf '%s\\n' ready\nelse\n  printf '%s\\n' review\nfi"},
 {id:'loop',inputs:[['alpha','beta','gamma'],['delta','echo']],template:(words:string[])=>"for item in "+words.join(' ')+"; do\n  printf 'item: %s\\n' \"$item\"\ndone"},
] as const;
export function traceCode(id:TraceId,index:number):string{
 if(index!==0&&index!==1)throw new Error('Unknown variant');
 if(id==='quote'){const t=shellTraceTasks[0];return t.template(t.inputs[index])}
 if(id==='condition'){const t=shellTraceTasks[1];return t.template(t.inputs[index])}
 const t=shellTraceTasks[2];return t.template([...t.inputs[index]]);
}
export function traceOutput(id:TraceId,index:number):string{
 if(index!==0&&index!==1)throw new Error('Unknown variant');
 if(id==='quote')return shellTraceTasks[0].inputs[index]+'\n$label\n';
 if(id==='condition')return (shellTraceTasks[1].inputs[index]>=3?'ready':'review')+'\n';
 return shellTraceTasks[2].inputs[index].map(s=>'item: '+s).join('\n')+'\n';
}
const normalize=(s:string)=>s.replace(/\r\n/g,'\n').replace(/\n$/,'');
export function gradeShellTrace(id:TraceId,answers:readonly string[]){
 const rows=[0,1].map(i=>({expected:traceOutput(id,i),correct:typeof answers[i]==='string'&&normalize(answers[i])===normalize(traceOutput(id,i))}));
 const score=rows.filter(r=>r.correct).length;return {rows,score,passed:score===2&&answers.length===2};
}
