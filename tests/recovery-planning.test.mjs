import {test} from 'node:test';import assert from 'node:assert/strict';
import {evaluateRecovery,recoveryScenarios,gradeRecovery} from '../app/practice/recovery-planning.ts';
test('RPO measures loss from outage to latest verified restore point; RTO includes all required stages',()=>{
 const r=evaluateRecovery(recoveryScenarios[0]);
 assert.deepEqual(r,{restorePoint:95,loss:25,elapsed:35,rpoMet:false,rtoMet:true});
 assert.deepEqual(evaluateRecovery(recoveryScenarios[1]),{restorePoint:172,loss:8,elapsed:55,rpoMet:true,rtoMet:false});
});
test('no verified non-future restore point is unknown, not zero loss; unknown stages prevent acceptance',()=>{
 assert.deepEqual(evaluateRecovery(recoveryScenarios[2]),{restorePoint:null,loss:null,elapsed:null,rpoMet:null,rtoMet:null});
 assert.throws(()=>evaluateRecovery({...recoveryScenarios[0],outage:-1}));
});
test('all four assessments must match and unknown may not be guessed',()=>{
 assert.equal(gradeRecovery(0,['25','35','no','yes']).passed,true);
 assert.equal(gradeRecovery(1,['8','55','yes','no']).passed,true);
 assert.equal(gradeRecovery(2,['unknown','unknown','unknown','unknown']).passed,true);
 assert.equal(gradeRecovery(2,['0','0','yes','yes']).passed,false);
});
