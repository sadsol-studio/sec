import {test} from 'node:test';import assert from 'node:assert/strict';
import {evaluateDnsCache,checkDnsPrediction} from '../app/practice/dns-cache.ts';
test('valid old record is returned until exact TTL expiration',()=>{
 const result=evaluateDnsCache(20,300,120,[100,200,319,320,321]);
 assert.deepEqual(result.map(x=>[x.time,x.answer,x.origin,x.expires]),[[100,'X','cache',320],[200,'X','cache',320],[319,'X','cache',320],[320,'Y','source',620],[321,'Y','cache',620]]);
});
test('change is observed on a refresh after expiry, not by source transition alone',()=>{
 const result=evaluateDnsCache(0,60,80,[60,80,119,120]);
 assert.deepEqual(result.map(x=>x.answer),['X','X','X','Y']);
 assert.equal(checkDnsPrediction(result,['X','X','X','Y']).passed,true);
 assert.equal(checkDnsPrediction(result,['X','Y','Y','Y']).passed,false);
});
test('out-of-order and invalid input is rejected',()=>{
 assert.throws(()=>evaluateDnsCache(20,300,120,[22,21]));
 assert.throws(()=>evaluateDnsCache(0,0,80,[10]));
 assert.throws(()=>evaluateDnsCache(20,300,120,[5]));
});
