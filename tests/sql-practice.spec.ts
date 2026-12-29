import {test,expect} from "@playwright/test";
import {sqlPracticeSchema} from "../app/content/course-schema";
import {runSqlTask} from "../app/practice/sql-engine";
const task=sqlPracticeSchema.parse({
 id:"tiny-sql-test", title:{en:"Read toys",ru:"Запрос"},description:{en:"Filter and order",ru:"Отфильтруйте"},
 setup:"CREATE TABLE products(id INTEGER, price REAL); INSERT INTO products VALUES (1,2.5),(2,1),(3,2.5);",
 starter:"SELECT id, price FROM products;",hint:{en:"WHERE and ORDER BY",ru:"WHERE и ORDER BY"},explanation:{en:"Filter",ru:"Фильтр"},
 solution:"SELECT id, price FROM products WHERE price>1 ORDER BY id;",
 checks:[{label:{en:"Result",ru:"Результат"},columns:["id","price"],rows:[[1,2.5],[3,2.5]]}],
});
test("real SQLite executes a SELECT, checks explicit result and isolates each run",async()=>{
 const good=await runSqlTask(task,task.solution);
 expect(good.checks).toEqual([true]);
 const wrong=await runSqlTask(task,task.starter);
 expect(wrong.checks).toEqual([false]);
 const changed=await runSqlTask(task,"DELETE FROM products; SELECT id,price FROM products ORDER BY id;");
 expect(changed.checks).toEqual([false]);
 expect((await runSqlTask(task,task.solution)).checks).toEqual([true]);
});
test("real SQLite checks database state instead of comparing arbitrary strings",async()=>{
 const state={...task,checks:[{label:{en:"Updated",ru:"Обновлено"},query:"SELECT id, price FROM products ORDER BY id",columns:["id","price"],rows:[[1,2.5],[2,4],[3,2.5]]}]};
 expect((await runSqlTask(state,"UPDATE products SET price=4 WHERE id=2;")).checks).toEqual([true]);
 expect((await runSqlTask(state,"SELECT 4 AS price;")).checks).toEqual([false]);
});

import {catalog} from "../app/content/catalog";
test("every authored SQL practice runs in real SQLite and requires learner work",async()=>{
 const list=catalog.flatMap(c=>c.lessons.flatMap(l=>l.sqlPractice??[]));
 expect(list.length).toBeGreaterThanOrEqual(14);
 for(const task of list){
  const result=await runSqlTask(task,task.solution);
  expect(result.error,task.id).toBeUndefined();
  expect(result.checks.every(Boolean),task.id).toBe(true);
  expect((await runSqlTask(task,task.starter)).checks.every(Boolean),task.id).toBe(false);
 }
});
test("SQL practice executes through a real isolated browser worker",async({page})=>{
 const course=catalog.find(c=>c.id==="sql-data")!;
 const lesson=course.lessons.find(l=>l.sqlPractice?.length)!;
 await page.goto("/en/courses/sql-data/"+lesson.id);
 const task=page.locator(".sql-task").first();
 await task.getByRole("textbox",{name:"SQL editor"}).fill(lesson.sqlPractice![0].solution);
 await task.getByRole("button",{name:"Check SQL",exact:true}).click();
 await expect(task.getByText("Passed independently",{exact:true})).toBeVisible({timeout:12000});
 await expect(page.getByRole("textbox",{name:"Python editor",exact:true})).toHaveCount(0);
});
