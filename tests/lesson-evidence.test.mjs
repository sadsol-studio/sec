import {test} from 'node:test';import assert from 'node:assert/strict';
import {assessPracticeEvidence} from '../app/content/evidence-status.ts';
const none={independent:false,assisted:false},ind={independent:true,assisted:false},helped={independent:false,assisted:true};
test('quiz plus case alone cannot verify a skill requiring a dedicated lab',()=>{
 assert.equal(assessPracticeEvidence(true,ind,none,[none]),'practice');
 assert.equal(assessPracticeEvidence(true,ind,none,[helped]),'verified');
 assert.equal(assessPracticeEvidence(true,helped,none,[ind]),'verified');
 assert.equal(assessPracticeEvidence(true,helped,none,[helped]),'assisted');
 assert.equal(assessPracticeEvidence(true,none,none,[ind]),'practice');
});
test('all mandatory practice pieces and the quiz must be completed, with independent evidence somewhere',()=>{
 assert.equal(assessPracticeEvidence(true,ind,none,[ind,none]),'practice');
 assert.equal(assessPracticeEvidence(false,ind,none,[ind]),'practice');
 assert.equal(assessPracticeEvidence(true,helped,ind,[ind]),'verified');
 assert.equal(assessPracticeEvidence(true,none,none,[]),'knowledge');
 assert.equal(assessPracticeEvidence(false,none,none,[]),'unassessed');
});
