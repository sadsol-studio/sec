import {test} from 'node:test';import assert from 'node:assert/strict';
import {socEvents,filterEvents,groupBySource,gradeTriage} from '../app/practice/soc-console.ts';
test('filters operate on local synthetic data and sort by normalized event time',()=>{
 const result=filterEvents({source:'auth',outcome:'denied',query:''});assert.ok(result.length>=2);assert.ok(result.every(e=>e.source==='auth'&&e.outcome==='denied'));assert.deepEqual(result.map(e=>Date.parse(e.timestamp)),result.map(e=>Date.parse(e.timestamp)).sort((a,b)=>a-b));
 assert.equal(filterEvents({source:'all',outcome:'all',query:'no such record'}).length,0);
 assert.equal(filterEvents({source:'all',outcome:'all',query:'FINANCE-07'}).length,2);
});
test('counts reflect filtered event source and do not count synthetic duplicates twice',()=>{
 const all=filterEvents({source:'all',outcome:'all',query:''});assert.equal(new Set(all.map(e=>e.id)).size,all.length);assert.ok(socEvents.length>all.length);assert.equal(Object.values(groupBySource(all)).reduce((s,n)=>s+n,0),all.length);
});
test('triage requires supported evidence and appropriate priorities',()=>{
 assert.equal(gradeTriage({priority:{},selected:[]}).passed,false);
 const correct={priority:{'case-a':'review','case-b':'urgent','case-c':'routine'},selected:['A01','A02','A01','A02','A07','A09','F03','C02']};assert.equal(gradeTriage(correct).passed,true);
 assert.equal(gradeTriage({...correct,selected:['A01','A02','A07','A09','F03']}).passed,false);
 assert.equal(gradeTriage({...correct,priority:{...correct.priority,'case-b':'routine'}}).passed,false);
});
