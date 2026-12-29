import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=(course,lesson)=>JSON.parse(readFileSync(new URL('../content/courses/'+course+'.json',import.meta.url))).lessons.find(l=>l.id===lesson);
const selections=[
 ['cloud-boundary-controls','cloud-storage-classification','EDE7auxyeX8'],
 ['cloud-boundary-controls','cloud-network-segments','OWmC6K1O6lo'],
 ['cloud-boundary-controls','cloud-change-acceptance','dHdvHqKCPHw'],
 ['soc-telemetry','soc-event-fields','FStpHl0NRM8'],
 ['soc-investigations','soc-shift-handoff','0REgc2jB560'],
 ['dfir-evidence','dfir-inventory','LgGpSJxUGoc'],
 ['devsecops-iac','iac-state-secrets','S4zPbj3XLTU'],
];
for(const [c,l,v] of selections)test(l+' uses a more specific verified lecture',()=>{
 const lesson=get(c,l);
 assert.equal(lesson?.blocks.find(b=>b.type==='youtube-lecture')?.videoId,v);
 assert.ok(lesson.blocks.some(b=>b.id==='video-focus'&&b.text.ru!==lesson.summary.ru));
});
test('confirmed chapters of long videos have correct start markers',()=>{
 assert.equal(get('algorithms-data-structures','algorithms-data-structures-stack-queue').blocks.find(b=>b.type==='youtube-lecture').startSeconds,3506);
 assert.equal(get('developer-tools','developer-tools-notebooks').blocks.find(b=>b.type==='youtube-lecture').startSeconds,233);
});
test('SQL and rendering classes explicitly have topical defensive reading rather than passing off a general DevSecOps video as specific',()=>{
 for(const id of ['appsec-query-data','appsec-rendering']){
 const lesson=get('appsec-web-foundations',id);
 assert.match(lesson.blocks.find(b=>b.id==='video-focus').text.ru,/обзор/i);
 assert.ok(lesson.blocks.some(b=>b.type==='link'&&b.href.startsWith('https://devguide.owasp.org/')));
 }
});
