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
test('standalone deployment has a separate API port, nginx zone, paths and domain',()=>{
 assert.match(read('app/account/api-server.ts'),/SADSOL_API_PORT\s*\|\|\s*"4175"/);
 const site=read('docs/deploy-static/nginx-sec.sadsol.ru.conf'),api=read('docs/deploy-static/api-loopback.conf');
 assert.match(site,/server_name sec\.sadsol\.ru;/);assert.match(site,/zone=sadsol_sec_api:/);
 assert.match(site,/root \/opt\/sadsol-sec\/current\/build\/client;/);assert.match(api,/127\.0\.0\.1:4175/);
 assert.doesNotMatch(site+api,/ml\.sadsol\.ru|sadsol[_-]ml|127\.0\.0\.1:4174/);
});
