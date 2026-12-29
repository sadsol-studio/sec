import {test} from 'node:test';import assert from 'node:assert/strict';
import {macRecords,verifyRecord,gradeMac} from '../app/practice/mac-lab.ts';
test('WebCrypto verifies prepared synthetic message and tag pairs',async()=>{
 assert.deepEqual(await Promise.all(macRecords.map(verifyRecord)),[true,false,false,true]);
});
test('all predictions must be correct, and modified training data fails authentication',async()=>{
 assert.equal((await gradeMac(['valid','invalid','invalid','valid'])).passed,true);
 assert.equal((await gradeMac(['valid','valid','invalid','valid'])).score,3);
 const altered={...macRecords[0],message:macRecords[0].message+' '};
 assert.equal(await verifyRecord(altered),false);
});
