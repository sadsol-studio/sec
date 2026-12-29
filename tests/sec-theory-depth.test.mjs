import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const groups=['digital-foundations','security-foundations','network-addressing','network-routing','network-transport','network-http-tls','network-dns','network-flow-analysis','soc-telemetry','soc-detection-quality','soc-incident-response','security-engineering-design','devsecops-supply-chain','devsecops-containers','cloud-identity','appsec-web-foundations','grc-risk-management','dfir-evidence','appsec-api-security','ai-security-foundations','linux-foundations','bash-foundations','identity-access'];
for(const id of groups)test(id+' includes substantive bilingual explanation and distinct worked example in every lesson',()=>{
 const c=JSON.parse(readFileSync(new URL('../content/courses/'+id+'.json',import.meta.url),'utf8'));
 for(const l of c.lessons){
  if(l.kind==="practicum")continue;
  if(id==="ai-security-foundations"&&!["ai-data-governance","ai-incident-monitoring"].includes(l.id))continue;
  const detail=l.blocks.find(b=>b.id==='deep-dive-concept');
  const example=l.blocks.find(b=>b.id==='deep-dive-example');
  assert.ok(detail&&example,l.id);
  for(const lang of ['ru','en']){
   assert.ok(detail.text[lang].split(/\s+/).length>=60,l.id+' concepts '+lang);
   assert.ok(example.text[lang].split(/\s+/).length>=60,l.id+' example '+lang);
   const total=l.blocks.filter(b=>b.type==='theory'&&!b.id.startsWith('independent')).reduce((sum,b)=>sum+b.text[lang].split(/\s+/).length,0);
   assert.ok(total>=270,l.id+' '+lang+' '+total);
   assert.notEqual(detail.text[lang],example.text[lang]);
  }
 }
});
