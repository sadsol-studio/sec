import {test} from 'node:test';import assert from 'node:assert/strict';
import {queueCases,deriveTriage,gradeQueue} from '../app/practice/soc-queue.ts';
test('SOC queue differentiates verified impact, insufficient evidence and expected activity',()=>{
 assert.deepEqual(queueCases.map(deriveTriage),['escalate','investigate','close-expected','investigate','escalate']);
 assert.equal(gradeQueue(['escalate','investigate','close-expected','investigate','escalate']).passed,true);
 assert.equal(gradeQueue(['escalate','close-expected','close-expected','investigate','escalate']).score,4);
});
test('opening evidence gaps takes precedence over an expected activity label; confirmed impact is escalated',()=>{
 assert.equal(deriveTriage({confirmedImpact:false,approvedActivity:true,completeEvidence:false}),'investigate');
 assert.equal(deriveTriage({confirmedImpact:true,approvedActivity:true,completeEvidence:false}),'escalate');
 assert.equal(deriveTriage({confirmedImpact:false,approvedActivity:false,completeEvidence:true}),'investigate');
});
