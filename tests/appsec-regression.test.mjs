import {test} from 'node:test';import assert from 'node:assert/strict';
import {regressionCases,expectedDecision,gradeRegression} from '../app/practice/appsec-regression.ts';
test('authorization decisions enforce positive and negative behaviors, missing evidence remains unknown',()=>{
 assert.deepEqual(regressionCases.map(expectedDecision),['allow','deny','deny','allow','deny','deny','unknown','deny']);
 assert.equal(gradeRegression(['allow','deny','deny','allow','deny','deny','unknown','deny']).passed,true);
 assert.equal(gradeRegression(['allow','deny','deny','allow','deny','deny','allow','deny']).score,7);
});
test('expired session and explicit denied permissions cannot be overridden by other checks',()=>{
 const base={session:'valid',permission:true,method:'write',proof:true};
 assert.equal(expectedDecision(base),'allow');
 assert.equal(expectedDecision({...base,session:'expired'}),'deny');
 assert.equal(expectedDecision({...base,permission:null}),'unknown');
 assert.equal(expectedDecision({...base,proof:false}),'deny');
 assert.equal(expectedDecision({...base,permission:null,proof:false}),'deny');
 assert.equal(expectedDecision({...base,method:'read',proof:null}),'allow');
});
