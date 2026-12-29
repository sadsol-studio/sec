import {test} from 'node:test';import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';
import {lookupName,seedNames,queryTemplate,gradeLiteral} from '../app/practice/secure-input.ts';
test('prepared lookup treats normal punctuation as literal data and leaves table unchanged',async()=>{
 const SQL=await initSqlJs();const db=new SQL.Database();try{seedNames(db);assert.deepEqual(lookupName(db,'Alice'),[{id:1,name:'Alice'}]);assert.deepEqual(lookupName(db,"O'Connor"),[{id:2,name:"O'Connor"}]);assert.deepEqual(lookupName(db,'Unknown'),[]);assert.equal(db.exec('SELECT count(*) FROM people')[0].values[0][0],3);assert.equal(queryTemplate,'SELECT id, name FROM people WHERE name = ? ORDER BY id');}finally{db.close()}
});
test('literal review check requires matching text and no interpreted child elements',()=>{
 assert.equal(gradeLiteral('hello <world>','hello <world>',0).passed,true);assert.equal(gradeLiteral('hello <world>','hello ',1).passed,false);assert.equal(gradeLiteral('A & B','A & B',1).passed,false);
});
