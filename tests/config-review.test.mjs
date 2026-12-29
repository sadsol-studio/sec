import {test} from 'node:test';import assert from 'node:assert/strict';
import {classifyConfig,gradeConfigReview,configRows} from '../app/practice/config-review.ts';
test('review distinguishes conformance, drift, unknown and unexpired scoped exception',()=>{
 const base={expected:'on',observed:'off',exception:null};
 assert.equal(classifyConfig({...base,observed:'on'},10),'match');
 assert.equal(classifyConfig(base,10),'drift');
 assert.equal(classifyConfig({...base,observed:null},10),'unknown');
 assert.equal(classifyConfig({...base,exception:{approved:true,allowed:'off',expires:11}},10),'exception');
 assert.equal(classifyConfig({...base,exception:{approved:true,allowed:'off',expires:10}},10),'drift');
 assert.equal(classifyConfig({...base,exception:{approved:true,allowed:'on',expires:11}},10),'drift');
 assert.equal(classifyConfig({...base,exception:{approved:false,allowed:'off',expires:11}},10),'drift');
});
test('all six settings must be classified from evidence',()=>{
 assert.equal(configRows.length,6);
 const correct=['match','drift','unknown','exception','drift','drift'];
 assert.equal(gradeConfigReview(correct).passed,true);
 assert.equal(gradeConfigReview(correct.slice(0,5)).passed,false);
 assert.equal(gradeConfigReview(['match','drift','match','exception','drift','drift']).score,5);
});
