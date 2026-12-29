import {test} from 'node:test';
import assert from 'node:assert/strict';
import {professionalLabs} from '../app/content/professional-labs.ts';
import {careerGoalIds} from '../app/progress/data.ts';
import {gradeProfessionalLab,normalizeAnswer} from '../app/practice/professional-lab.ts';
test('each profession has independent stages and evidence, bilingual prompts',()=>{
 assert.equal(professionalLabs.length,21);
 assert.deepEqual(professionalLabs.map(l=>l.role).sort(),[...careerGoalIds].sort());
 assert.equal(new Set(professionalLabs.map(x=>x.id)).size,professionalLabs.length);
 for(const lab of professionalLabs){
  assert.ok(lab.artifacts.length>=8);assert.ok(lab.stages.length>=3);
  assert.ok(lab.stages.flatMap(x=>x.tasks).length>=6);
  const ids=new Set(lab.artifacts.map(a=>a.id));assert.equal(ids.size,lab.artifacts.length);
  for(const stage of lab.stages) for(const task of stage.tasks){
   assert.ok(task.prompt.ru.length>=30&&task.prompt.en.length>=30);
   if(task.kind==='evidence') for(const id of task.expected.split(',')) assert.ok(ids.has(id.trim()));
  }
 }
});
test('exact evidence sets, insensitive to ordering and whitespace but not duplicates or unrelated evidence',()=>{
 assert.equal(normalizeAnswer('evidence',' a02, A01 '),'A01,A02');
 assert.notEqual(normalizeAnswer('evidence',' A01,A01,A02'),'A01,A02');
});
for(const lab of professionalLabs){
 test(lab.id+' graduation checks full result and rejects missing and incorrect results',()=>{
  const tasks=lab.stages.flatMap(x=>x.tasks);
  const solution=Object.fromEntries(tasks.map(x=>[x.id,x.expected]));
  const notes={finding:'A documented finding connected to the observed evidence.',next:'A documented remediation and an independent verification plan.'};
  const passed=gradeProfessionalLab(lab,solution,notes);
  assert.equal(passed.passed,true);assert.equal(passed.correct,tasks.length);
  assert.ok(passed.flag.startsWith('FLAG{'));
  assert.equal(gradeProfessionalLab(lab,solution,{finding:'',next:''}).passed,false);
  for(const task of tasks){
   assert.equal(gradeProfessionalLab(lab,{...solution,[task.id]:'wrong'},notes).passed,false);
  }
 });
}
