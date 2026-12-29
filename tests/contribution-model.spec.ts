import { expect, test } from "@playwright/test";
import { contributionStorageKey, fresh, json, loadStored, parse, validate, CHECKS, type Draft } from "../app/components/contribution-model";

test("full schema validation and contextual lesson append",()=>{
  const original=validate(fresh("course"));
  expect(original.contextual).toBe(true);
  expect(original.issues).toEqual([]);
  const course=original.course!;
  const l={...course.lessons[0],id:"another-lesson",prerequisites:[course.lessons[0].id]};
  const draft:Draft={...fresh("lesson"),targetCourse:course.id,text:json(l)};
  expect(validate(draft)).toMatchObject({contextual:false,issues:[]});
  const merged=validate({...draft,context:json(course)});
  expect(merged.issues).toEqual([]);
  expect(merged.merged?.lessons.map(x=>x.id)).toEqual([course.lessons[0].id,l.id]);
  expect(merged.merged?.modules?.[0].lessons).toEqual([course.lessons[0].id,l.id]);
  expect(validate({...draft,text:json({...l,prerequisites:["missing-lesson"]}),context:json(course)}).issues.length).toBeGreaterThan(0);
  expect(validate({...draft,context:json(course),targetCourse:"wrong-course"}).issues.length).toBeGreaterThan(0);
});
test("rejects invalid JSON, dangerous object keys, duplicates and illegal lesson rename",()=>{
  expect(()=>parse('{"__proto__":{}}')).toThrow();
  expect(()=>parse("[".repeat(50)+"0"+"]".repeat(50))).toThrow();
  expect(()=>parse("{ broken")).toThrow();
  const course=validate(fresh("course")).course!;
  const lesson=course.lessons[0];
  const bad={...fresh("lesson"),targetCourse:course.id,text:json({...lesson,blocks:[lesson.blocks[0],lesson.blocks[0]]})};
  expect(validate(bad).issues.some(x=>x.path==="blocks")).toBe(true);
  const renamed={...fresh("lesson"),targetCourse:course.id,context:json(course),originalLesson:lesson.id,text:json({...lesson,id:"renamed"})};
  expect(validate(renamed).issues.some(x=>x.path==="id")).toBe(true);
});
test("account draft scope cannot expose another local account or guest draft",()=>{
  const guest=contributionStorageKey(null), first=contributionStorageKey("first"), second=contributionStorageKey("second");
  expect(new Set([guest,first,second,contributionStorageKey("guest")]).size).toBe(4);
  const item=(kind:"course"|"lesson",tag:string):Draft=>({...fresh(kind),history:[{date:"2026-01-01T00:00:00Z",event:"review",note:tag}]});
  const storage = new Map<string,string>([[guest,json(item("course","guest note"))],[first,json(item("course","account one"))]]);
  const previous=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:(key:string)=>storage.get(key)??null}});
  try {
    expect(loadStored(second)).toBeNull();
    expect(loadStored(first)?.history.at(-1)?.note).toBe("account one");
    expect(loadStored(guest)?.history.at(-1)?.note).toBe("guest note");
    const tampered={...fresh("course"),text:"{ bad",checks:CHECKS.map(c=>c.id),status:"ready"};
    storage.set(second,json(tampered));
    expect(loadStored(second)?.status).toBe("draft");
    expect(loadStored(second)?.checks).toEqual([]);
  } finally {
    if(previous) Object.defineProperty(globalThis,"localStorage",previous);
    else Reflect.deleteProperty(globalThis,"localStorage");
  }
});
