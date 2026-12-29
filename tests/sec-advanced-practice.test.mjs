import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {courseSchema} from '../app/content/course-schema.ts';
const idMap={
 'dfir-timeline':['dfir-correlation','dfir-gaps'],
 'soc-investigations':['soc-shift-metrics','soc-shift-handoff'],
 'devsecops-iac':['iac-regression'],
 'cloud-recovery':['recovery-backup-evidence','recovery-dependency'],
 'ai-security-foundations':['ai-trust-boundaries','ai-evaluation'],
 'purple-exercise-workshop':['purplelab-retest'],
 'appsec-defensive-regression':['appsec-upload-controls','appsec-remediation-acceptance'],
 'security-capstone':['capstone-final-report'],
};
for(const [course,ids] of Object.entries(idMap)){
 const c=courseSchema.parse(JSON.parse(readFileSync(new URL(`../content/courses/${course}.json`,import.meta.url),'utf8')));
 for(const id of ids) test(`${id}: самостоятельная расчётная задача и повторная практика`,()=>{
  const l=c.lessons.find(v=>v.id===id);
  const theory=l.blocks.filter(b=>b.type==="theory"&&!b.id.startsWith("independent"));
  for (const locale of ["ru","en"]) assert.ok(theory.reduce((n,b)=>n+b.text[locale].trim().split(/\s+/).length,0)>=225,id+" / "+locale);
  assert.ok(l.exercise,id);assert.ok(l.transfer,id);
  assert.notEqual(l.exercise.id,l.transfer.id);
  assert.notEqual(l.exercise.description.ru,l.transfer.description.ru);
  for(const task of [l.exercise,l.transfer]){
   assert.ok(task.checks.length>=4,task.id);
   assert.ok(task.description.ru.length>=180&&task.description.en.length>=180,task.id);
   assert.ok(task.hint.ru&&task.explanation.en,task.id);
   assert.notEqual(task.starter,task.solution,task.id);
  }
  assert.notEqual(l.exercise.starter,l.transfer.starter);
  assert.notEqual(l.exercise.solution,l.transfer.solution);
  assert.notDeepEqual(l.exercise.checks.map(x=>x.expression),l.transfer.checks.map(x=>x.expression));
 });
}

test('advanced skills retain prior case identities and require both case evidence and code evidence',async()=>{
 const {build}=await import('esbuild');
 const output=await build({stdin:{contents:'export {skills} from "./app/content/skills.ts";',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
 const {skills}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
 const skill=skills.find(s=>s.lessonId==='ai-evaluation');
 assert.equal(skill.id,'ai-evaluation-case-skill');
 assert.equal(skill.exerciseId,'ai-evaluation-workbench');
 assert.ok(skill.requiredEvidence.includes('ai-evaluation-case'));
});

for(const id of ['dfir-timeline','devsecops-iac','ai-security-foundations'])test(id+' substantial capstone includes a browser-graded checkpoint',()=>{
 const c=courseSchema.parse(JSON.parse(readFileSync(new URL('../content/courses/'+id+'.json',import.meta.url),'utf8')));
 const p=c.project;
 assert.ok(p.exercise);assert.ok(p.exercise.checks.length>=7);
 assert.ok(readFileSync(new URL("../public"+p.dataset,import.meta.url),"utf8").split("\n").length>=9);
 assert.ok(p.brief.data.ru.length>=300&&p.brief.data.en.length>=300);
 assert.ok(p.brief.deliverables.ru.length>=180&&p.brief.deliverables.en.length>=180);
 assert.ok(p.brief.criteria.ru.length>=180&&p.brief.criteria.en.length>=180);
});
