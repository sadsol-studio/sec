import {test,expect} from "@playwright/test";
import {catalog} from "../app/content/catalog";
import {hasTerminalPractice} from "../app/practice/terminal-model";
test("every lesson has substantive bilingual instruction, sufficient planned time and both forms of practice",()=>{
 for(const course of catalog)for(const lesson of course.lessons){
   const blocks=lesson.blocks.filter(b=>b.type==="theory"||b.type==="markdown");
   expect(blocks.length,lesson.id).toBeGreaterThanOrEqual(2);
   for(const locale of ["ru","en"] as const)expect(blocks.reduce((sum,b)=>sum+b.text[locale].length,0),lesson.id+" "+locale).toBeGreaterThanOrEqual(1100);
   expect(lesson.minutes,lesson.id).toBeGreaterThanOrEqual(50);
   expect(lesson.minutes%5,lesson.id).toBe(0);
   if(lesson.sqlPractice){
     expect(lesson.sqlPractice.length,lesson.id).toBeGreaterThanOrEqual(2);
     for(const task of lesson.sqlPractice)expect(task.checks.length,task.id).toBeGreaterThanOrEqual(1);
   }else if(!hasTerminalPractice(lesson.id)){
     expect(lesson.exercise,lesson.id).toBeDefined();
     expect(lesson.transfer,lesson.id).toBeDefined();
     expect(lesson.exercise?.checks.length,lesson.id).toBeGreaterThanOrEqual(2);
     expect(lesson.transfer?.checks.length,lesson.id).toBeGreaterThanOrEqual(3);
   }
 }
});
test("Python starts without undefined function declarations and progressively introduces functions and lists",()=>{
 const course=catalog.find(c=>c.id==="python-foundations")!;
 const first=course.lessons[0];
 expect(first.id).toBe("python-variables");
 expect([first.exercise?.starter,first.exercise?.solution,first.transfer?.starter,first.transfer?.solution,...first.blocks.filter(b=>b.type==="code").map(b=>b.code)].join("\n")).not.toMatch(/\bdef\s|\breturn\s/);
 const ids=course.lessons.map(l=>l.id);
 expect(ids.indexOf("python-function-basics")).toBeGreaterThan(0);
 expect(ids.indexOf("python-function-basics")).toBeLessThan(ids.indexOf("python-functions"));
 expect(ids.indexOf("python-list-basics")).toBeGreaterThan(0);
 expect(ids.indexOf("python-list-basics")).toBeLessThan(ids.indexOf("python-loops"));
});

test("mobile lesson shows the actual 40/60 plan and respects reduced motion",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:"reduce"});
 await page.goto("/ru/courses/python-foundations/python-variables");
 await expect(page.getByRole("img",{name:"Теория 20 минут, практика 30 минут"})).toBeVisible();
 await expect(page.getByRole("navigation",{name:"Этапы занятия"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 const fill=page.locator(".lesson-time-split").first();
 expect(await fill.evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(.001);
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.reload();
 expect(await fill.evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeGreaterThan(.1);
});

test("each lesson includes a sourced video, matching bilingual studies and a practice task",()=>{
 for (const c of catalog)for(const l of c.lessons){
  const vids=l.blocks.filter(b=>b.type==="youtube-lecture");
  expect(vids.length,l.id).toBeGreaterThanOrEqual(1);
  for(const v of vids){expect(v.videoId,l.id).toMatch(/^[A-Za-z0-9_-]{11}$/);expect(v.source,l.id).toMatch(/^https:\/\//);}
  expect(Boolean(l.exercise&&l.transfer)||Boolean(l.sqlPractice?.length),l.id).toBe(true);
 }
});
