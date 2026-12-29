import type {AppliedTask} from '../content/applied-practice.generated';
import {normalizeAnswer} from './professional-lab';
export function gradeAppliedTask(task:AppliedTask,answers:Record<string,string>){
 const objective=task.fields.filter(f=>f.kind!=='written');
 const results=objective.map(f=>({id:f.id,correct:normalizeAnswer(f.kind as 'number'|'text'|'evidence',answers[f.id]??'')===normalizeAnswer(f.kind as 'number'|'text'|'evidence',f.expected??'')}));
 const correct=results.filter(r=>r.correct).length;
 const written=task.fields.filter(f=>f.kind==='written');
 return {results,correct,total:objective.length,passed:objective.length>0&&correct===objective.length,writtenPresent:written.every(f=>(answers[f.id]??'').trim().length>=20),hasWritten:written.length>0};
}
