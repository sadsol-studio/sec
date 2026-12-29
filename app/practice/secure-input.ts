import type {Database} from 'sql.js';
export const queryTemplate='SELECT id, name FROM people WHERE name = ? ORDER BY id';
export function seedNames(db:Database){db.run('CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL)');for(const [id,name] of [[1,'Alice'],[2,"O'Connor"],[3,'A & B']] as const)db.run('INSERT INTO people(id,name) VALUES (?,?)',[id,name]);}
export function lookupName(db:Database,name:string):{id:number;name:string}[]{if(typeof name!=='string'||name.length>160)return [];const query=db.prepare(queryTemplate);try{query.bind([name]);const rows:{id:number;name:string}[]=[];while(query.step()){const row=query.getAsObject();if(typeof row.id==='number'&&typeof row.name==='string')rows.push({id:row.id,name:row.name})}return rows}finally{query.free()}}
export function gradeLiteral(input:string,output:string,elementChildren:number){return {passed:input===output&&elementChildren===0,matching:input===output,textOnly:elementChildren===0};}
