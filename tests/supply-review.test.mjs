import {test} from 'node:test';import assert from 'node:assert/strict';
import {reviewInventory,inventory} from '../app/practice/supply-review.ts';
test('complete SBOM includes direct and transitive dependencies, pinned versions and approved origin',()=>{
 const result=reviewInventory(inventory.map(x=>({...x})));
 assert.equal(result.passed,true);
 assert.equal(result.results.length,4);
});
test('missing components, changed version and unknown origin fail separately',()=>{
 const sample=inventory.filter(x=>x.name!=='training-parser').map(x=>({...x}));
 sample[0].version='0.0.0';sample[1].origin='unknown';
 const result=reviewInventory(sample);
 assert.equal(result.passed,false);
 assert.ok(result.results.some(x=>x.status==='missing'));
 assert.ok(result.results.some(x=>x.status==='mismatch'));
 assert.ok(result.results.some(x=>x.status==='unapproved'));
});
test('unexpected components and duplicate names do not pass',()=>{
 assert.equal(reviewInventory([...inventory,{...inventory[0]}]).passed,false);
 assert.equal(reviewInventory([...inventory,{name:'extra',version:'1',origin:'approved-cache'}]).passed,false);
});
