import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
test('SEO generator indexes bilingual public pages only, not profile or API',()=>{
 const dir=mkdtempSync(join(tmpdir(),'seo-sec-'));
 try{
  for(const p of ['en/home','ru/home','en/courses/digital-foundations','ru/courses/digital-foundations','en/projects/a/b','en/profile','ru/account','en/practice']){
   mkdirSync(join(dir,p),{recursive:true});writeFileSync(join(dir,p,'index.html'),'<!doctype html>');
  }
  const result=spawnSync(process.execPath,['scripts/prepare-seo.mjs','--origin=https://sec.example.com','--client-dir='+dir],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);const xml=readFileSync(join(dir,'sitemap.xml'),'utf8'),robots=readFileSync(join(dir,'robots.txt'),'utf8');
  assert.equal((xml.match(/<loc>/g)||[]).length,5);
  assert.match(xml,/hreflang="ru" href="https:\/\/sec.example.com\/ru\/home"/);
  assert.doesNotMatch(xml,/profile|account|practice/);
  assert.match(robots,/Disallow: \/api\//);assert.match(robots,/Sitemap: https:\/\/sec.example.com\/sitemap.xml/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
