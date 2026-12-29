import { expect,test } from "@playwright/test";
import { readFileSync,readdirSync } from "node:fs";
import { courseWorkshops,lectureWorkshops,type LectureWorkshop } from "../app/content/lecture-workshops";
type Course={id:string;lessons:{id:string;blocks:{type:string}[];exercise?:unknown;transfer?:unknown;sqlPractice?:unknown[]}[]};
const courses=readdirSync("content/courses").filter(f=>f.endsWith(".json")).map(f=>JSON.parse(readFileSync("content/courses/"+f,"utf8")) as Course);
const older=courses.filter(c=>c.id!=="mlsecops-foundations");
test("all legacy courses and external video lessons have two or more independent workshops",()=>{
  const ids=new Set(courses.flatMap(c=>c.lessons.map(l=>l.id)));
  for(const [id,tasks] of Object.entries(lectureWorkshops)){
    expect(ids.has(id),id).toBeTruthy();
    expect(tasks.length,id).toBeGreaterThanOrEqual(2);
  }
  for(const c of older){
    expect(courseWorkshops[c.id]?.length??0,c.id).toBeGreaterThanOrEqual(2);
    for(const l of c.lessons.filter(l=>l.blocks.some(b=>b.type==="youtube-lecture"||b.type==="video"))){
      expect((lectureWorkshops[l.id]?.length??0)>=2 || Boolean(l.exercise&&l.transfer) || (l.sqlPractice?.length??0)>=2,l.id).toBe(true);
    }
  }
});
test("workshop entries are bilingual, distinct and include acceptance criteria",()=>{
  const all:LectureWorkshop[]=[...Object.values(lectureWorkshops).flat(),...Object.values(courseWorkshops).flat()];
  expect(new Set(all.map(x=>x.id)).size).toBe(all.length);
  for(const x of all){
    for(const key of ["title","prompt","hint","expected"] as const){
      expect(x[key].en.trim().length,x.id+" "+key+" en").toBeGreaterThan(4);
      expect(x[key].ru.trim().length,x.id+" "+key+" ru").toBeGreaterThan(4);
    }
    expect(["guided","independent","challenge"]).toContain(x.level);
  }
  expect(new Set(all.map(x=>x.prompt.en)).size).toBe(all.length);
});
