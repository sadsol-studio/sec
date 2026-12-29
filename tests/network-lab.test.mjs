import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseIPv4,inSubnet,decideFlow,gradePolicy,defaultRules,requiredFlows} from '../app/practice/network-lab.ts';
test('IPv4 membership handles boundaries and rejects malformed values',()=>{
 assert.equal(parseIPv4('192.0.2.10'),3221225994);assert.equal(parseIPv4('999.0.0.1'),null);
 assert.equal(inSubnet('192.0.2.63','192.0.2.0/26'),true);assert.equal(inSubnet('192.0.2.64','192.0.2.0/26'),false);assert.equal(inSubnet('192.0.2.1','bad'),false);
 assert.equal(inSubnet('203.0.113.1','0.0.0.0/0'),true);assert.equal(inSubnet('192.0.2.1','192.0.2.1/32'),true);assert.equal(inSubnet('192.0.2.2','192.0.2.1/32'),false);
});
test('network policy is deny by default, exact and ordered',()=>{
 const f=requiredFlows[0];assert.equal(decideFlow([],f).allowed,false);assert.equal(decideFlow(defaultRules,f).allowed,true);
 assert.equal(decideFlow([{...defaultRules[0],action:'deny'},...defaultRules],f).allowed,false);
 assert.equal(decideFlow(defaultRules,{source:'office',destination:'database',service:'sql'}).allowed,false);
});
test('least privilege requires both allowed and blocked flows',()=>{
 assert.equal(gradePolicy(defaultRules).passed,true);assert.equal(gradePolicy([]).passed,false);
 assert.equal(gradePolicy([...defaultRules,{source:'office',destination:'database',service:'sql',action:'allow'}]).passed,false);
});
