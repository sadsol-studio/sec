import {test} from 'node:test';import assert from 'node:assert/strict';
import {filterFlows,summarizeFlows,flowRecords} from '../app/practice/network-flow.ts';
test('flow filters use inclusive start and exclusive end and preserve unknown',()=>{
 assert.deepEqual(filterFlows(flowRecords,{start:5,end:15,source:'all',verdict:'denied'}).map(x=>x.id),['F2','F3']);
 assert.deepEqual(filterFlows(flowRecords,{start:0,end:20,source:'edge',verdict:'all'}).map(x=>x.id),['F1','F2','F5']);
 assert.deepEqual(filterFlows(flowRecords,{start:0,end:20,source:'all',verdict:'unknown'}).map(x=>x.id),['F4']);
});
test('summary reports bytes separately from observed permitted/denied counts',()=>{
 assert.deepEqual(summarizeFlows(flowRecords),{records:6,allowed:3,denied:2,unknown:1,bytesKnown:3700,bytesUnknown:1});
 assert.throws(()=>filterFlows(flowRecords,{start:20,end:10,source:'all',verdict:'all'}));
});
test('training questions verify the selected scope and the response',async()=>{
 const {gradeFlowTask}=await import('../app/practice/network-flow.ts');
 assert.equal(gradeFlowTask(0,{start:0,end:20,source:'edge',verdict:'denied'},'1').passed,true);
 assert.equal(gradeFlowTask(0,{start:0,end:20,source:'all',verdict:'denied'},'1').passed,false);
 assert.equal(gradeFlowTask(1,{start:0,end:21,source:'all',verdict:'all'},'3700').passed,true);
 assert.equal(gradeFlowTask(2,{start:0,end:21,source:'all',verdict:'unknown'},'').passed,false);
});
