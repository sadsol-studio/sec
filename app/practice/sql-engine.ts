import initSqlJs, {type Database,type QueryExecResult,type SqlJsStatic} from "sql.js";
import type { SqlPractice } from "../content/course-schema";
type Result={columns:string[];rows:(string|number|null)[][]};
export type SqlResult={result:Result|null;checks:boolean[];changed:number;error?:string;truncated:boolean};
let cached:Promise<SqlJsStatic>|undefined;
const maxRows=100;
function resultOf(db:Database,query:string):{data:Result|null;truncated:boolean}{
  let last:Result|null=null,truncated=false;
  for(const stmt of db.iterateStatements(query)){
    try{
      const columns=stmt.getColumnNames(), rows:Result["rows"]=[];
      // Iterate incrementally and bound output. Non-query statements have no columns.
      while(stmt.step()){
        if(columns.length){
          if(rows.length>=maxRows){truncated=true;break;}
          rows.push(stmt.get().slice(0,30).map(value=>typeof value==="number"||value===null?value:typeof value==="string"?value.slice(0,1000):"[binary]"));
        }
      }
      if(columns.length)last={columns:columns.slice(0,30),rows};
      if(truncated)break;
    }finally{stmt.free();}
  }
  return {data:last,truncated};
}
function equal(actual:Result|null,columns:string[],rows:Result["rows"],truncated:boolean){
  if(!actual||truncated||actual.columns.length!==columns.length||actual.rows.length!==rows.length)return false;
  if(!actual.columns.every((v,i)=>v===columns[i]))return false;
  return actual.rows.every((row,i)=>row.length===rows[i].length&&row.every((v,j)=>typeof v==="number"&&typeof rows[i][j]==="number"?Math.abs(v-Number(rows[i][j]))<=1e-9:v===rows[i][j]));
}
/** Runs a task against a fresh in-memory database. The interactive caller uses a disposable worker. */
export async function runSqlTask(task:SqlPractice,statement:string,wasmUrl?:string):Promise<SqlResult>{
  if(statement.length>16000)return {result:null,checks:task.checks.map(()=>false),changed:0,error:"Query is too long.",truncated:false};
  let db:Database|undefined;
  try{
    cached??=initSqlJs(wasmUrl?{locateFile:()=>wasmUrl}:undefined);
    const SQL=await cached;
    db=new SQL.Database();
    db.run("PRAGMA foreign_keys=ON;");
    db.run(task.setup);
    const output=resultOf(db,statement);
    const changed=db.getRowsModified();
    const checks=task.checks.map(check=>{
      const checked=check.query?resultOf(db!,check.query):output;
      return equal(checked.data,check.columns,check.rows,checked.truncated);
    });
    return {result:output.data,checks,changed,truncated:output.truncated};
  }catch(cause){
    return {result:null,checks:task.checks.map(()=>false),changed:0,error:String(cause instanceof Error?cause.message:cause).slice(0,500),truncated:false};
  }finally{db?.close();}
}
