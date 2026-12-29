import {test} from 'node:test';import assert from 'node:assert/strict';
import {classifyPlan,iacPlans,gradePlan} from '../app/practice/iac-review.ts';
test('plan review uses version, policy, protected data and approvals, never executes infrastructure',()=>{
 assert.deepEqual(iacPlans.map(classifyPlan),['ready','hold','hold','unknown','hold','ready']);
 assert.equal(gradePlan(['ready','hold','hold','unknown','hold','ready']).passed,true);
 assert.equal(gradePlan(['ready','ready','hold','unknown','hold','ready']).passed,false);
});
test('unknown security-relevant properties require evidence even if other checks pass',()=>{
 assert.equal(classifyPlan({...iacPlans[0],policy:null}),'unknown');
 assert.equal(classifyPlan({...iacPlans[0],approvedVersion:'old'}),'hold');
 assert.equal(classifyPlan({...iacPlans[0],action:'delete',protectedData:true}),'hold');
 assert.equal(classifyPlan({...iacPlans[0],action:'replace',protectedData:true,restoreVerified:null}),'unknown');
 assert.equal(classifyPlan({...iacPlans[0],action:'replace',protectedData:true,restoreVerified:false}),'hold');
});
