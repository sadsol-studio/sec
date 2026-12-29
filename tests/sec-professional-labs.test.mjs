import {test} from 'node:test';
import assert from 'node:assert/strict';
import {professionalLabs} from '../app/content/professional-labs.ts';
import {careerGoalIds} from '../app/progress/data.ts';
import {gradeProfessionalLab,normalizeAnswer} from '../app/practice/professional-lab.ts';
test('each profession has independent stages and evidence, bilingual prompts',()=>{
 assert.equal(professionalLabs.length,63);
 assert.deepEqual([...new Set(professionalLabs.map(l=>l.role))].sort(),[...careerGoalIds].sort());
 for(const role of careerGoalIds){const levels=professionalLabs.filter(l=>l.role===role).map(l=>l.level).sort();assert.deepEqual(levels,['advanced','foundation','intermediate'],role);}
 assert.equal(new Set(professionalLabs.map(x=>x.id)).size,professionalLabs.length);
 for(const lab of professionalLabs){
  assert.ok(lab.artifacts.length>=8);assert.ok(lab.stages.length>=3);
  assert.ok(lab.stages.flatMap(x=>x.tasks).length>=6);
  if(lab.level!=='foundation'){assert.ok(lab.artifacts.length>=9,lab.id);assert.equal(lab.stages.length,4,lab.id);assert.ok(lab.stages.flatMap(s=>s.tasks).length>=8,lab.id);}
  const ids=new Set(lab.artifacts.map(a=>a.id));assert.equal(ids.size,lab.artifacts.length);
  if(lab.level!=='foundation'){const tasks=lab.stages.flatMap(s=>s.tasks);assert.ok(tasks.some(t=>t.kind==='number'||t.kind==='evidence'));assert.equal(new Set(tasks.map(t=>t.prompt.ru)).size,tasks.length,lab.id);}
  for(const stage of lab.stages) for(const task of stage.tasks){
   const minPromptLength=lab.level==='foundation'?30:15;
   assert.ok(task.prompt.ru.trim().length>=minPromptLength&&task.prompt.en.trim().length>=minPromptLength,lab.id+'/'+task.id);
   assert.ok(task.feedback.ru.trim()&&task.feedback.en.trim(),lab.id+'/'+task.id);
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

test('lab selection keeps career and scenario independent while preserving old role links',async()=>{
 const {selectProfessionalLab,roleLabOptions}=await import('../app/practice/professional-lab.ts');
 const first={...professionalLabs[0],id:'practice-a',role:'role-one',level:'foundation'};
 const second={...first,id:'practice-b',level:'intermediate'};
 const third={...first,id:'practice-c',level:'advanced'};
 const other={...first,id:'practice-d',role:'role-two'};
 const labs=[third,other,second,first];
 assert.deepEqual(roleLabOptions(labs,'role-one').map(x=>x.id),['practice-a','practice-b','practice-c']);
 assert.equal(selectProfessionalLab(labs,'role-one',null).id,'practice-a');
 assert.equal(selectProfessionalLab(labs,'role-one','practice-c').id,'practice-c');
 assert.equal(selectProfessionalLab(labs,'role-one','practice-d').id,'practice-a');
 assert.equal(selectProfessionalLab(labs,null,'practice-b').id,'practice-b');
 assert.equal(selectProfessionalLab(labs,'role-two','unknown').id,'practice-d');
});
test('bookmarked evidence is limited to artifacts in the active lab and toggles independently',async()=>{
 const {normalizePinnedArtifacts,togglePinnedArtifact}=await import('../app/practice/professional-lab.ts');
 const lab=professionalLabs[0];const [a,b]=lab.artifacts;
 assert.deepEqual(normalizePinnedArtifacts(lab,[a.id,a.id,'unknown',b.id]),[a.id,b.id]);
 assert.deepEqual(togglePinnedArtifact(lab,[a.id],b.id),[a.id,b.id]);
 assert.deepEqual(togglePinnedArtifact(lab,[a.id],a.id),[]);
 assert.deepEqual(togglePinnedArtifact(lab,[a.id],'unknown'),[a.id]);
});
test('new scenario report rubrics do not reveal distinctive exact answer tokens before checking',()=>{
 for(const lab of professionalLabs.filter(l=>l.level!=='foundation')){
  for(const task of lab.stages.flatMap(stage=>stage.tasks)){
   const answer=task.expected.trim();
   if(answer.length<3)continue;
   const literal=answer.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   const pattern=new RegExp('(?<![A-Za-z0-9])'+literal+'(?![A-Za-z0-9])');
   for(const locale of ['ru','en'])assert.ok(!pattern.test(lab.report[locale]),lab.id+'/'+task.id+'/'+locale);
  }
 }
});
