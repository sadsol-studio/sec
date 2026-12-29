import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import {courseSchema} from '../app/content/course-schema.ts';
const roots=new URL('../content/courses/',import.meta.url);const courses=readdirSync(roots).filter(x=>x.endsWith('.json')).map(x=>courseSchema.parse(JSON.parse(readFileSync(new URL(x,roots),'utf8'))));
const inherited=new Set(['python-foundations','developer-tools','algorithms-data-structures','sql-data']);
test('active catalog contains security-specific content and only explicitly retained general courses',()=>{
 const allowed=['foundations','programming','network','security-audit','red-team','soc','purple-team','devsecops','appsec','crypto','dfir','cloud','grc','security-engineering','ai-security','threat-intelligence','iam','malware-analysis','mobile-security','ot-ics','vulnerability-management','security-architecture','privacy'];
 assert.ok(courses.length>=11);assert.ok(courses.some(c=>c.id==='security-foundations'));assert.ok(courses.every(c=>allowed.includes(c.direction)));assert.ok(courses.every(c=>!c.id.startsWith('ml-')&&c.id!=='linear-regression'));
 const ids=new Set(courses.map(c=>c.id));assert.ok(courses.every(c=>c.requires.every(id=>ids.has(id))));
});
test('every newly written published candidate has bilingual theory, case and project; no placeholders',()=>{
 for(const c of courses.filter(c=>!inherited.has(c.id))){assert.ok(c.lessons.length>=4,c.id);assert.ok(c.project?.brief,c.id);for(const l of c.lessons){if(l.kind==="practicum")continue;assert.ok(l.blocks.some(b=>b.type==='youtube-lecture'||b.type==='video'),l.id);const sections=l.blocks.filter(b=>b.type==='theory'&&!b.id.startsWith('independent'));assert.ok(sections.length>=3,l.id);assert.ok(sections.reduce((n,b)=>n+b.text.ru.length,0)>=750,l.id);assert.ok(sections.reduce((n,b)=>n+b.text.en.length,0)>=750,l.id);assert.ok(l.casePractice?.steps.length>=3,l.id);assert.ok(l.casePractice.artifacts.every(a=>a.label.ru&&a.content.ru&&a.content.en),l.id);assert.ok(l.minutes>=40,l.id);}}
});
test('general courses no longer expose inherited ML-specific text and examples',()=>{
 for(const c of courses.filter(c=>inherited.has(c.id))){
  assert.doesNotMatch(JSON.stringify(c),/\bML\b|ml-lab|ml-demo|machine learning|машинн\w* обуч/iu,c.id);
 }
});

test('prioritized audit, AppSec, Red and Purple lessons include independently written practical tasks',()=>{
 const ids=['appsec-web-foundations','audit-methodology','red-team-exercises','purple-team-validation','audit-config-review','dfir-timeline','network-flow-analysis'];
 for(const c of courses.filter(c=>ids.includes(c.id)))for(const l of c.lessons){if(l.kind==="practicum")continue;const p=l.blocks.find(b=>b.type==='theory'&&b.id==='independent-practice');assert.ok(p,l.id);assert.ok(p.text.ru.length>230&&p.text.en.length>230,l.id);}
});
test('specialized lessons have independent written tasks or multiple local SQL tasks',()=>{
 for(const c of courses.filter(c=>!inherited.has(c.id)))for(const l of c.lessons){
  if(l.kind==="practicum")continue;
  const written=l.blocks.some(b=>b.type==='theory'&&b.id.startsWith('independent')&&b.text.ru.length>160&&b.text.en.length>160);
  assert.ok(written||(l.sqlPractice?.length??0)>=2,c.id+'/'+l.id);
 }
});
