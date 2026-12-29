import {test} from 'node:test';import assert from 'node:assert/strict';
import {scoreDetection,compareDetections,detectionCases} from '../app/practice/detection-quality.ts';
test('confusion matrix uses reviewed labels, including false negatives',()=>{
 const a=scoreDetection('baseline'); assert.deepEqual(a,{tp:3,fp:3,fn:1,tn:3,precision:.5,recall:.75});
 const b=scoreDetection('focused');assert.deepEqual(b,{tp:2,fp:0,fn:2,tn:6,precision:1,recall:.5});
});
test('cost comparison includes both missed findings and unnecessary reviews',()=>{
 assert.deepEqual(compareDetections(4,1).map(x=>[x.id,x.cost]),[['balanced',2],['baseline',7],['focused',8]]);
});
test('dataset is a fixed fictional collection with distinct IDs',()=>{assert.equal(new Set(detectionCases.map(x=>x.id)).size,10)});
