import fs from 'node:fs';
import path from 'node:path';
const check=process.argv.includes('--check'),partial=process.argv.includes('--partial');
const files=fs.readdirSync('content/courses').filter(x=>x.endsWith('.json')).sort();
const loc=(o)=>o&&typeof o.ru==='string'&&o.ru.trim()&&typeof o.en==='string'&&o.en.trim();
let cardCount=0,problemCount=0,termCount=0,verifiers=0;
const imports=[],names=[],seen=new Set();
for(const file of files){
 const course=JSON.parse(fs.readFileSync(path.join('content/courses',file),'utf8')),bank=path.join('content/review-cards',file),vf=path.join('content/practicum-verifiers',file);
 if(!fs.existsSync(bank)||!fs.existsSync(vf)){if(!partial)throw Error('Missing review bank or verifier for '+course.id);}
 if(fs.existsSync(bank)){
  const cards=JSON.parse(fs.readFileSync(bank,'utf8')),problems=cards.filter(c=>c.kind==='problem'),terms=cards.filter(c=>c.kind==='term');
  if(problems.length<50||!terms.length)throw Error('Insufficient cards '+course.id);
  const prompts=new Set();
  for(const c of cards){
   if(!/^[a-z0-9-]+$/.test(c.id)||seen.has(c.id)||!course.lessons.some(l=>l.id===c.lessonId)||!['term','problem'].includes(c.kind)||![c.prompt,c.answer,c.explanation].every(loc))throw Error('Invalid card '+c.id);
   if(prompts.has(c.prompt.ru))throw Error('Duplicate prompt '+c.id);prompts.add(c.prompt.ru);seen.add(c.id);
   if(c.choices&&(!Array.isArray(c.choices)||c.choices.length<3||c.choices.length>5||!c.choices.every(loc)||c.choices.filter(x=>x.en===c.answer.en&&x.ru===c.answer.ru).length!==1))throw Error('Bad choices '+c.id);
  }
  const name='bank'+imports.length;imports.push(`import ${name} from "../../content/review-cards/${file}" with { type: "json" };`);names.push(name);
  cardCount+=cards.length;problemCount+=problems.length;termCount+=terms.length;
 }
 if(fs.existsSync(vf)){
  const v=JSON.parse(fs.readFileSync(vf,'utf8'));
  if(!course.lessons.some(l=>l.kind==='practicum'&&l.id===v.lessonId)||![v.title,v.instructions].every(loc)||!['browser','local','case'].includes(v.mode))throw Error('Invalid verifier '+course.id);
  if(v.mode==='browser'&&(v.exercise?.id!==v.lessonId+'-final'||v.exercise.checks?.length<4||v.exercise.checks?.length>8||v.exercise.starter===v.exercise.solution))throw Error('Browser verifier '+course.id);
  if(v.mode==='local'&&(!v.starter||!v.validator||v.rules?.length<4||v.rules?.length>8||new Set(v.rules.map(r=>r.id)).size!==v.rules.length||v.rules.some(r=>!loc(r.label))))throw Error('Local verifier '+course.id);
  if(v.mode==='case'&&(v.task?.id!==v.lessonId+'-final'||v.task.fields.filter(f=>f.kind!=='written').length<3||!v.task.fields.some(f=>f.kind==='written')))throw Error('Case verifier '+course.id);
  verifiers++;
 }
}
const result=imports.join('\n')+'\nexport const reviewCardBanks=['+names.join(',')+'];\n';
const f='app/content/review-cards.generated.ts';if(check){if(fs.readFileSync(f,'utf8')!==result)throw Error('Review cards generated index stale');}else fs.writeFileSync(f,result);
console.log(JSON.stringify({courses:files.length,verifiers,cardCount,problemCount,termCount}));
