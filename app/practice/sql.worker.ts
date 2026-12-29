import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import {runSqlTask} from "./sql-engine";
import {sqlPracticeSchema} from "../content/course-schema";
self.onmessage=async(event:MessageEvent)=>{
  const parsed=sqlPracticeSchema.safeParse(event.data?.task);
  if(!parsed.success||typeof event.data.query!=="string")return;
  try{self.postMessage(await runSqlTask(parsed.data,event.data.query,wasmUrl));}
  catch{self.postMessage({result:null,checks:parsed.data.checks.map(()=>false),changed:0,truncated:false,error:"SQL runtime could not start."});}
};
