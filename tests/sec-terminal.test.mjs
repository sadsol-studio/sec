import {test} from 'node:test';import assert from 'node:assert/strict';
import {createTerminalState,runTerminalCommand,terminalScore,hasTerminalPractice} from '../app/practice/terminal-model.ts';
function run(id,lines){let s=createTerminalState(id);for(const line of lines){const r=runTerminalCommand(s,line);assert.equal(r.success,true,r.output);s=r.state}return s}
test('security filesystem task validates inspection and writing a local note',()=>{
 assert.equal(hasTerminalPractice('linux-paths'),true);
 const state=run('linux-paths',['pwd','ls','mkdir reports','cd reports','printf "inventory\\n" > notes.txt','cat notes.txt']);
 assert.deepEqual(terminalScore(state),{passed:4,total:4});
});
test('log report task requires filtering original evidence instead of typing guessed output',()=>{
 assert.equal(hasTerminalPractice('linux-log-filter'),true);
 const state=run('linux-log-filter',['cat events.log','grep "^denied " events.log > denied.log','cat denied.log | wc -l > count.txt','cat count.txt']);
 assert.deepEqual(terminalScore(state),{passed:4,total:4});
 const guessed=run('linux-log-filter',['printf "2\\n" > count.txt','cat count.txt']);
 assert.ok(terminalScore(guessed).passed<4);
});
test('terminal refuses arbitrary programs and preserves virtual filesystem on error',()=>{
 const s=createTerminalState('linux-paths');
 const bad=runTerminalCommand(s,'unlisted-command');assert.equal(bad.success,false);assert.deepEqual(bad.state,s);
});
test('Bash formatting practice uses quoted path and stable printf output',()=>{
 const state=run('bash-formatting',['pwd','ls','mkdir "daily reports"','cd "daily reports"','printf "%s\\n%s\\n" "Inventory Report" "Status: ready" > "summary.txt"','cat "summary.txt"']);
 assert.deepEqual(terminalScore(state),{passed:4,total:4});
 assert.ok(terminalScore(run('bash-formatting',['mkdir daily','cd daily','echo ready > summary.txt'])).passed<4);
});
test('developer project practicum verifies actual local report and Git history',()=>{
 const state=run('developer-tools-practicum',['mkdir report','cd report','grep "^accepted " ../events.log > accepted.log','cat accepted.log | wc -l > count.txt','cat count.txt','git init','git add accepted.log','git add count.txt','git diff --cached','git commit -m "Report"','git switch -c experiment','printf "filter accepted\\n" > notes.txt','git add notes.txt','git commit -m "Notes"','git log --oneline']);
 assert.deepEqual(terminalScore(state),{passed:5,total:5});
});
test('Bash practicum filters a supplied local fixture and verifies the output count',()=>{
 const state=run('bash-foundations-practicum',['mkdir summary','grep "^FAIL " quality.log > summary/failures.txt','cat summary/failures.txt | wc -l > summary/failures-count.txt','cat summary/failures-count.txt']);
 assert.deepEqual(terminalScore(state),{passed:3,total:3});
});
