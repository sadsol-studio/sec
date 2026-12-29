import {test} from 'node:test';import assert from 'node:assert/strict';
import {evaluateCertificate,certificateScenarios} from '../app/practice/tls-review.ts';
test('simulated certificate review requires matching identity, date and trust',()=>{
 const r=certificateScenarios.map(s=>evaluateCertificate(s));
 assert.deepEqual(r.map(x=>x.passed),[true,false,false,false]);
 assert.deepEqual(r.map(x=>x.failed),[[],['name'],['validity'],['trust']]);
});
test('validity endpoints are accepted, and multiple failures are retained',()=>{
 const c=certificateScenarios[0];assert.equal(evaluateCertificate({...c,today:c.notAfter}).passed,true);
 assert.deepEqual(evaluateCertificate({...c,today:'2028-01-01',requested:'unknown.example',trusted:false}).failed,['name','validity','trust']);
});
