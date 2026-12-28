// Trusted, reviewed curriculum only. Do not execute unreviewed contributions on Node.
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadPyodide } from "pyodide";
const helper = readFileSync("app/practice/plot_helpers.py","utf8");
const py = await loadPyodide({indexURL:resolve("node_modules/pyodide"),jsglobals:Object.create(null),stdout:()=>{},stderr:()=>{}});
let passed=0, failed=0, checkedExpressions=0;
for(const file of readdirSync("content/courses").filter(file=>file.endsWith(".json")).sort()){
  const course=JSON.parse(readFileSync("content/courses/"+file,"utf8"));
  for(const item of [...course.lessons,...(course.project?[course.project]:[])]){
    const tasks=[...(item.blocks??[]).filter(b=>b.type==="code"&&b.runtime!=="local").map(b=>({id:b.id,code:b.code,checks:[]})),...[item.exercise,item.transfer].filter(Boolean).map(e=>({id:e.id,code:e.solution,checks:e.checks}))];
    for(const task of tasks){
      const scope=py.runPython("dict(__name__='__main__')");
      try{
        py.runPython(helper,{globals:scope});
        const value=py.runPython(task.code,{globals:scope});
        if(value && typeof value.destroy==="function") value.destroy();
        for(const check of task.checks){
          checkedExpressions++;
          if(py.runPython("bool("+check.expression+")",{globals:scope})!==true) throw Error("check failed: "+check.label.en);
        }
        // Verify Python chart serialization and bounds are supported by this runtime.
        py.runPython("__import__('json').dumps(__sadsol_charts, allow_nan=False)",{globals:scope});
        passed++;
      } catch(e) {
        failed++;
        console.error(course.id+"/"+item.id+"/"+task.id+": "+String(e).slice(0,400));
      } finally{scope.destroy()}
    }
  }
}
console.log(`Pinned Pyodide ${py.version}: ${passed} executions passed; ${checkedExpressions} checks evaluated; ${failed} failures.`);
process.exitCode=failed?1:0;
