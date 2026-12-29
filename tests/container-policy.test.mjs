import {test} from 'node:test';import assert from 'node:assert/strict';
import {gradeContainerPolicy,policyExample} from '../app/practice/container-policy.ts';
test('every container must satisfy all five mandatory local training rules',()=>{
 const result=gradeContainerPolicy(policyExample);
 assert.equal(result.passed,true);assert.equal(result.checks.length,10);
});
test('missing controls and one noncompliant sidecar block the whole workload',()=>{
 const bad=structuredClone(policyExample);delete bad.spec.containers[0].securityContext.runAsNonRoot;bad.spec.containers[1].securityContext.allowPrivilegeEscalation=true;
 const result=gradeContainerPolicy(bad);assert.equal(result.passed,false);
 assert.equal(result.checks.filter(x=>x.status==='unknown').length,1);assert.equal(result.checks.filter(x=>x.status==='fail').length,1);
});
test('missing pod or invalid quantity cannot pass',()=>{
 assert.equal(gradeContainerPolicy({}).passed,false);
 const bad=structuredClone(policyExample);bad.spec.containers[0].resources.limits.memory='0Mi';
 assert.equal(gradeContainerPolicy(bad).passed,false);
});
