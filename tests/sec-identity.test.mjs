import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('guest, account and browser storage namespaces belong only to sadsol. sec',()=>{
 for(const f of ['app/root.tsx','app/learning-state.ts','app/progress/storage.client.ts','app/account/account-client.ts','app/personalization/review-schedule.ts','app/components/workshop-practice.tsx','app/components/challenges-lab.tsx','public/sw.js']){
 const code=read(f);assert.doesNotMatch(code,/sadsol\.(?:ml)\.|sadsol-ml/);assert.match(code,/sadsol[.-]sec/);
 }
});
test('public brand and installed icon identify the new platform',()=>{
 assert.match(read('app/components/workspace-shell.tsx'),/aria-label="sadsol\. sec"/);
 assert.match(read('app/components/workspace-shell.tsx'),/<span>sec<\/span>/);
 const m=JSON.parse(read('public/site.webmanifest'));assert.equal(m.short_name,'sadsol. sec');
 assert.ok(existsSync(new URL('../public/sec-mark.svg',import.meta.url)));assert.match(read('app/root.tsx'),/href="\/sec-mark.svg"/);
});
