import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulateTransport,gradeTransport} from '../app/practice/transport-lab.ts';
test('reliable delivery repeats the missing item and restores complete ordered output',()=>{
 const out=simulateTransport('reliable',2);
 assert.deepEqual(out.received,[1,2,3]);assert.equal(out.frames.filter(f=>f.kind==='retry').length,1);
 assert.ok(out.frames.some(f=>f.kind==='lost'&&f.sequence===2));
});
test('datagram delivery does not automatically repeat a missing item',()=>{
 const out=simulateTransport('datagram',2);
 assert.deepEqual(out.received,[1,3]);assert.equal(out.frames.filter(f=>f.kind==='retry').length,0);
});
test('no loss does not require a retransmission',()=>{
 for(const mode of ['reliable','datagram']){const out=simulateTransport(mode,0);assert.deepEqual(out.received,[1,2,3]);assert.ok(out.frames.every(f=>f.kind!=='retry'));}
});
test('student must predict both missing items and retries',()=>{
 assert.equal(gradeTransport('reliable',2,'1,2,3','1'),true);
 assert.equal(gradeTransport('datagram',2,'1,3','0'),true);
 assert.equal(gradeTransport('datagram',2,'1,2,3','0'),false);
 assert.equal(gradeTransport('reliable',2,'1,2,3',''),false);
});
