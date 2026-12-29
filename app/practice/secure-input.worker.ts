import initSqlJs,{type Database} from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';
import {lookupName,seedNames} from './secure-input';
self.onmessage=async (event:MessageEvent<unknown>)=>{let db:Database|undefined;try{const raw=event.data;if(typeof raw!=='string'||raw.length>160)throw new Error('Invalid input');const SQL=await initSqlJs({locateFile:()=>wasmUrl});db=new SQL.Database();seedNames(db);self.postMessage({rows:lookupName(db,raw),count:db.exec('SELECT count(*) FROM people')[0].values[0][0]});}catch{self.postMessage({error:true})}finally{db?.close()}};
