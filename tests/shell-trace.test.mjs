import {test} from 'node:test';import assert from 'node:assert/strict';
import {shellTraceTasks,traceOutput,gradeShellTrace} from '../app/practice/shell-trace.ts';
test('fixed Bash data examples distinguish quoted variable, numeric condition and loop order',()=>{
 assert.equal(traceOutput('quote',0),'Inventory Report\n$label\n');
 assert.equal(traceOutput('quote',1),'Daily Log\n$label\n');
 assert.equal(traceOutput('condition',0),'ready\n');
 assert.equal(traceOutput('condition',1),'review\n');
 assert.equal(traceOutput('loop',0),'item: alpha\nitem: beta\nitem: gamma\n');
 assert.equal(traceOutput('loop',1),'item: delta\nitem: echo\n');
});
test('all two variant predictions are checked; newline portability does not hide mismatch',()=>{
 for(const task of shellTraceTasks)assert.equal(gradeShellTrace(task.id,[traceOutput(task.id,0),traceOutput(task.id,1)]).passed,true);
 assert.equal(gradeShellTrace('quote',['Inventory Report\nInventory Report\n','Daily Log\n$label']).score,1);
 assert.equal(gradeShellTrace('loop',['item: alpha','item: delta\nitem: echo']).score,1);
});
test('fixed examples match Bash output exactly',async()=>{
 const {spawnSync}=await import('node:child_process');
 const {traceCode}=await import('../app/practice/shell-trace.ts');
 for(const task of shellTraceTasks)for(let i=0;i<2;i++){
  const result=spawnSync('/bin/bash',['--noprofile','--norc','-c',traceCode(task.id,i)],{encoding:'utf8',env:{PATH:'/usr/bin'},timeout:1000});
  assert.equal(result.status,0);assert.equal(result.stdout,traceOutput(task.id,i));
 }
});
