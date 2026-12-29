import {test} from 'node:test';
import assert from 'node:assert/strict';
import { securityLabs, evaluateLab } from '../app/content/security-labs.ts';

test('all professional priority tracks have distinct multi-stage cases',()=>{
 for(const track of ['soc','security-audit','devsecops','appsec','network','red-team','purple-team']){
  const cases=securityLabs.filter(x=>x.track===track);
  assert.ok(cases.length>=2,track);
  for(const c of cases){assert.ok(c.steps.length>=3);assert.ok(c.artifacts.length>=3);}
 }
});
test('correct evidence and decisions complete a case; wrong case or answer cannot',()=>{
 for(const c of securityLabs){
   const answers=Object.fromEntries(c.steps.map(s=>[s.id,s.correct]));
   const result=evaluateLab(c.id,answers); assert.equal(result.passed,true);assert.equal(result.correct,result.total);
   const wrong={...answers,[c.steps[0].id]:'not-an-option'}; assert.equal(evaluateLab(c.id,wrong).passed,false);
   assert.equal(evaluateLab(c.id,{}).passed,false);
   assert.equal(evaluateLab('missing',answers),null);
 }
});
test('each correct answer is a valid choice and cases are bilingual',()=>{
 const ids=new Set(); for(const c of securityLabs){assert.ok(!ids.has(c.id));ids.add(c.id);assert.ok(c.title.ru&&c.title.en&&c.brief.ru&&c.brief.en);
 for(const s of c.steps){assert.ok(s.choices.some(x=>x.id===s.correct));assert.ok(s.question.ru&&s.question.en&&s.explanation.ru&&s.explanation.en);assert.ok(s.choices.every(x=>x.label.en&&x.label.ru));}
 }
});
