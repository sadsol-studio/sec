import {test} from 'node:test';import assert from 'node:assert/strict';
import {scoreRisk,gradeRiskRegister,trainingRisks} from '../app/practice/risk-register.ts';
test('ordinal score never treats unknown likelihood as low or zero',()=>{
 assert.equal(scoreRisk(3,3),9);assert.equal(scoreRisk(2,1),2);assert.equal(scoreRisk(null,3),null);assert.equal(scoreRisk(3,null),null);
});
test('complete register preserves unknown and uncovered impact',()=>{
 const answers=Object.fromEntries(trainingRisks.map(r=>[r.id,{likelihood:r.likelihood,impact:r.impact,priority:scoreRisk(r.likelihood,r.impact)}]));
 assert.equal(gradeRiskRegister(answers).passed,true);
 assert.equal(gradeRiskRegister({...answers,R3:{likelihood:1,impact:3,priority:3}}).passed,false);
 assert.equal(gradeRiskRegister({...answers,R1:{likelihood:3,impact:3,priority:6}}).passed,false);
 assert.equal(gradeRiskRegister({}).passed,false);
});
