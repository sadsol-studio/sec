import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blockSchema,courseSchema} from '../app/content/course-schema.ts';
test('language variants are explicit and bilingual network lessons have a single lecture group',()=>{
 const c=courseSchema.parse(JSON.parse(readFileSync(new URL('../content/courses/network-addressing.json',import.meta.url),'utf8')));
 const lesson=c.lessons.find(l=>l.id==='network-ipv4');
 const alternatives=lesson.blocks.filter(b=>b.type==='youtube-lecture'&&b.variantGroup==='main-lecture');
 assert.equal(alternatives.length,2);
 assert.deepEqual(alternatives.map(b=>b.language).sort(),['en','ru']);
 assert.equal(alternatives.find(b=>b.language==='ru').videoId,'Uj1XQgRXYOc');
 assert.equal(alternatives.find(b=>b.language==='en').videoId,'qBxDA1Uy7P8');
});
test('standalone videos stay independent from a language variant',()=>{
 const b={id:'v',type:'youtube-lecture',title:{en:'Video',ru:'Видео'},author:'Author',language:'en',videoId:'00000000000',source:'https://example.com'};
 assert.ok(blockSchema.safeParse(b).success);
 assert.ok(blockSchema.safeParse({...b,variantGroup:'main-lecture'}).success);
 assert.ok(!blockSchema.safeParse({...b,variantGroup:'invalid group'}).success);
});
