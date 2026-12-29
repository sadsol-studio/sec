import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runSqlTask} from '../app/practice/sql-engine.ts';
test('SOC SQL course has ten distinct hands-on exercises including dedicated practicum with executable solutions and incomplete starters',async()=>{
 const c=JSON.parse(readFileSync(new URL('../content/courses/soc-sql.json',import.meta.url),'utf8'));
 const tasks=c.lessons.flatMap(l=>l.sqlPractice??[]);assert.equal(tasks.length,10);
 for(const t of tasks){
  const result=await runSqlTask(t,t.solution);assert.equal(result.error,undefined,t.id);assert.ok(result.checks.every(Boolean),t.id);
  const starter=await runSqlTask(t,t.starter);assert.ok(!starter.checks.every(Boolean),t.id);
 }
});
