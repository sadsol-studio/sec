import {test} from 'node:test';import assert from 'node:assert/strict';
import {gradeAccess,requiredAccess,accessChecks} from '../app/practice/access-matrix.ts';
test('matrix checks both required access and denied access',()=>{
 assert.equal(gradeAccess(requiredAccess).passed,true);
 assert.equal(gradeAccess([]).passed,false);
 assert.equal(gradeAccess(accessChecks.map(c=>c.id)).passed,false);
});
test('incomplete permissions and overprivileged policies fail independently',()=>{
 assert.equal(gradeAccess(requiredAccess.filter(p=>p!=='learner:read')).results.find(x=>x.id==='learner:read').correct,false);
 assert.equal(gradeAccess([...requiredAccess,'learner:publish']).results.find(x=>x.id==='learner:publish').correct,false);
});
