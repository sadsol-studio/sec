import {test} from 'node:test';import assert from 'node:assert/strict';
import {defaultReleaseConfig,assessRelease,gradeReleaseReview} from '../app/practice/release-gate.ts';
test('mandatory release policy fails securely on unknowns and insufficient checks',()=>{
 const initial=assessRelease(defaultReleaseConfig);assert.equal(initial.allowed,false);assert.equal(initial.results.find(r=>r.id==='privileges').status,'fail');
 assert.equal(assessRelease({...defaultReleaseConfig,user:'service',publicStorage:false,reviewRequired:true,artifactMatches:false}).allowed,false);
 assert.equal(assessRelease({...defaultReleaseConfig,user:'service',publicStorage:false,reviewRequired:true,artifactMatches:true,unit:'unknown'}).allowed,false);
});
test('approved configuration allows release with all required verified controls',()=>{
 const fixed={...defaultReleaseConfig,user:'service',publicStorage:false,reviewRequired:true,artifactMatches:true};assert.equal(assessRelease(fixed).allowed,true);
 assert.equal(gradeReleaseReview(fixed,'allow').passed,true);assert.equal(gradeReleaseReview(fixed,'block').passed,false);
 assert.equal(gradeReleaseReview(defaultReleaseConfig,'allow').passed,false);
});
