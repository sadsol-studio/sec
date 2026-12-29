import {test} from 'node:test';import assert from 'node:assert/strict';
import {cloudResources,assessCloud,gradeCloud} from '../app/practice/cloud-controls.ts';
test('public content differs from protected data, evidence gaps remain separate',()=>{
 assert.deepEqual(cloudResources.map(assessCloud),['conform','drift','unknown','drift','conform','unknown']);
 assert.equal(gradeCloud(['conform','drift','unknown','drift','conform','unknown']).passed,true);
 assert.equal(gradeCloud(['conform','drift','conform','drift','conform','unknown']).score,5);
});
test('known mismatch remains drift even if another control is unknown',()=>{
 const r={purpose:'private',visibility:'public',encryption:null,audit:null,roleBound:true};
 assert.equal(assessCloud(r),'drift');
 assert.equal(assessCloud({...r,visibility:'private'}),'unknown');
 assert.equal(assessCloud({...r,visibility:'private',encryption:true,audit:true}),'conform');
});
