import {test} from 'node:test';import assert from 'node:assert/strict';
import {normalizeEvidence,compareEvidence,gradeTimeline,timelineEvents,timelinePairs} from '../app/practice/dfir-timeline.ts';
test('clock offset is subtracted and uncertainty does not prove order',()=>{
 assert.deepEqual(normalizeEvidence({recorded:125,offset:5,uncertainty:2}),{minute:120,earliest:118,latest:122});
 assert.equal(compareEvidence({recorded:125,offset:5,uncertainty:2},{recorded:121,offset:0,uncertainty:0}),'uncertain');
 assert.equal(compareEvidence({recorded:125,offset:5,uncertainty:2},{recorded:123,offset:0,uncertainty:0}),'before');
 assert.equal(compareEvidence({recorded:124,offset:0,uncertainty:0},{recorded:125,offset:5,uncertainty:2}),'after');
});
test('fictional case requires all UTC corrections and interval comparisons',()=>{
 const correct={minutes:['2','5','7','8','15'],relations:['before','uncertain','before']};
 assert.equal(gradeTimeline(correct).passed,true);
 assert.equal(gradeTimeline({...correct,minutes:['2','8','7','8','15']}).score,7);
 assert.equal(gradeTimeline({...correct,relations:['before','before','before']}).passed,false);
 assert.equal(gradeTimeline({minutes:[],relations:[]}).score,0);
 assert.equal(timelineEvents.length+timelinePairs.length,8);
});
test('invalid evidence is rejected rather than assigned a default timestamp',()=>{
 assert.throws(()=>normalizeEvidence({recorded:NaN,offset:0,uncertainty:0}));
 assert.throws(()=>normalizeEvidence({recorded:2,offset:0,uncertainty:-1}));
});
