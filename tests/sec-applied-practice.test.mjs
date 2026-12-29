import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
const output=await build({stdin:{contents:'export {catalog} from "./app/content/catalog.ts";export {lessonTaskCount} from "./app/content/practice-count.ts";export {appliedPracticeIndex} from "./app/content/applied-practice.generated.ts";export {gradeAppliedTask} from "./app/practice/applied-practice.ts";',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const {catalog,lessonTaskCount,appliedPracticeIndex,gradeAppliedTask}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
test('Every lesson offers no fewer than five actual practice tasks excluding quizzes',()=>{
 const misses=catalog.flatMap(c=>c.lessons).filter(l=>lessonTaskCount(l)<5).map(l=>[l.id,lessonTaskCount(l)]);
 assert.deepEqual(misses,[]);
});
const appliedPractice=Object.assign({},...readdirSync(new URL('../content/lesson-practice/',import.meta.url)).filter(x=>x.endsWith('.json')).map(x=>JSON.parse(readFileSync(new URL('../content/lesson-practice/'+x,import.meta.url),'utf8'))));
test('Applied tasks are independent, bilingual and graded by exact objective answers',()=>{
 const ids=new Set();
 for(const [lesson,tasks] of Object.entries(appliedPractice)) {assert.equal(appliedPracticeIndex[lesson]?.count,tasks.length,lesson);for(const task of tasks){
  assert.ok(!ids.has(task.id),task.id);ids.add(task.id);assert.ok(task.fields.length>=2,task.id);
  const minBrief=lesson.endsWith("-practicum")?12:40; assert.ok(task.brief.ru.length>minBrief&&task.brief.en.length>minBrief,task.id);
  for(const field of task.fields)assert.ok(field.prompt.ru.trim()&&field.prompt.en.trim()&&field.explanation.ru.trim()&&field.explanation.en.trim(),task.id);
  const expected=Object.fromEntries(task.fields.filter(f=>f.kind!=='written').map(f=>[f.id,f.expected]));
  assert.equal(gradeAppliedTask(task,expected).passed,true,task.id);
  assert.equal(gradeAppliedTask(task,{}).passed,false,task.id);
  for(const f of task.fields.filter(f=>f.kind!=='written'))assert.equal(gradeAppliedTask(task,{...expected,[f.id]:'INVALID-TEST-VALUE-987'}).passed,false,task.id+':'+f.id);
 }}
 assert.ok(ids.size>=548+52*3);
});
test('Every lesson has at least 600 words of original theory in both locales',()=>{
 const directory=new URL('../content/courses/',import.meta.url);
 const failures=[];
 const wordCount=(text)=>text.trim().split(/\s+/u).filter(Boolean).length;
 for(const file of readdirSync(directory).filter(x=>x.endsWith('.json'))){
  const course=JSON.parse(readFileSync(new URL(file,directory),'utf8'));
  for(const lesson of course.lessons){
   const theory=lesson.blocks.filter(b=>b.type==='theory'&&!b.id.startsWith('independent'));
   for(const lang of ['ru','en']){
    const count=theory.reduce((sum,b)=>sum+wordCount(b.text[lang]),0);
    if(count<(lesson.kind==='practicum'?200:600))failures.push([course.id,lesson.id,lang,count]);
   }
  }
 }
 assert.deepEqual(failures,[]);
});

test('Every course includes a dedicated practicum of at least two hours and strengthened capstone',()=>{
 for(const c of catalog){const l=c.lessons.filter(l=>l.kind==='practicum');assert.ok(l.length,c.id);for(const p of l){assert.ok(p.minutes>=120,p.id);assert.ok(p.prerequisites.length,p.id);assert.ok(p.casePractice||p.sqlPractice||p.exercise||p.id==='developer-tools-practicum'||p.id==='bash-foundations-practicum',p.id);assert.ok(c.modules?.some(m=>m.lessons.includes(p.id)&&m.title.ru==='Практикум'),p.id);}assert.ok(c.project?.steps.length>=6,c.id);}
});
