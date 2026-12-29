import {expect,test} from "@playwright/test";
import {emptyProgress,progressSchema} from "../app/progress/data";
import {getCourse} from "../app/content/catalog";
import {
  addReviewCard,applyReviewOutcome,dueReviewCards,emptyReviewSchedule,mergeReviewSchedules,
  parseReviewSchedule,questionForReview,recordLessonQuizOutcome,recordLessonPracticeOutcome,
  reviewStorageKey,seedReviewSchedule,MAX_REVIEW_BYTES
} from "../app/personalization/review-schedule";
const day=86400000;
const start=Date.UTC(2026,11,29,12);

test("mistake resets to 1 day, due recalls advance 3/7/14 and early success does not advance",()=>{
  const id="quiz:python-variables";
  let s=addReviewCard(emptyReviewSchedule,id,start);
  expect(dueReviewCards(s,start)).toHaveLength(1);
  s=applyReviewOutcome(s,id,"incorrect",start);
  expect(s.records[0]).toMatchObject({interval:1,dueAt:start+day,incorrect:1,correct:0});
  expect(dueReviewCards(s,start).some(r=>r.id===id)).toBe(false);
  expect(dueReviewCards(s,start).some(r=>r.id!==id&&questionForReview(r.id)?.lessonId==="python-variables")).toBe(true);
  s=applyReviewOutcome(s,id,"correct",start+day/2);
  expect(s.records[0]).toMatchObject({interval:1,dueAt:start+day,correct:1});
  s=applyReviewOutcome(s,id,"correct",start+day);
  expect(s.records[0]).toMatchObject({interval:3,dueAt:start+4*day,correct:2});
  s=applyReviewOutcome(s,id,"correct",start+4*day);
  expect(s.records[0]).toMatchObject({interval:7,dueAt:start+11*day});
  s=applyReviewOutcome(s,id,"correct",start+11*day);
  expect(s.records[0]).toMatchObject({interval:14,dueAt:start+25*day});
  s=applyReviewOutcome(s,id,"incorrect",start+12*day);
  expect(s.records[0]).toMatchObject({interval:1,dueAt:start+13*day,incorrect:2});
});
test("seed respects evidence without declaring incomplete lessons incorrect or changing skill progress",()=>{
  const lesson=getCourse("python-foundations")!.lessons.find(l=>l.id==="python-variables")!;
  const progress=progressSchema.parse({...emptyProgress,completed:[lesson.id],exercises:{[lesson.exercise!.id]:{draft:"",revealed:true,assisted:true,independent:false}}});
  const before=JSON.stringify(progress);
  const s=seedReviewSchedule(emptyReviewSchedule,progress,start);
  expect(s.records.map(r=>r.id)).toEqual(expect.arrayContaining(["quiz:python-variables","extra:python-variables","practice:python-variables"]));
  expect(s.records.every(r=>r.correct===0&&r.incorrect===0&&r.lastOutcome===null)).toBeTruthy();
  expect(seedReviewSchedule(s,progress,start)).toBe(s);
  expect(JSON.stringify(progress)).toBe(before);
  const rated=applyReviewOutcome(s,"practice:python-variables","recalled",start);
  expect(rated.records.find(r=>r.id==="practice:python-variables")).toMatchObject({recalled:1,correct:0,interval:3});
  expect(()=>applyReviewOutcome(rated,"practice:python-variables","correct",start)).toThrow();
  expect(JSON.stringify(progress)).toBe(before);
});
test("local records are bounded, validated, account-scoped and backup merge never doubles evidence",()=>{
  const id="quiz:python-variables";
  const s=applyReviewOutcome(addReviewCard(emptyReviewSchedule,id,start),id,"correct",start);
  expect(parseReviewSchedule(JSON.stringify(s))).toEqual(s);
  expect(mergeReviewSchedules(s,s)).toEqual(s);
  expect(mergeReviewSchedules(s,addReviewCard(emptyReviewSchedule,id,start+2*day))).toEqual(s);
  expect(()=>parseReviewSchedule("x".repeat(MAX_REVIEW_BYTES+1))).toThrow();
  expect(()=>parseReviewSchedule(JSON.stringify({version:1,records:[{...s.records[0],id:"quiz:unknown"}]}))).toThrow();
  expect(reviewStorageKey(null)).not.toBe(reviewStorageKey("guest"));
  expect(reviewStorageKey("account:a")).not.toBe(reviewStorageKey("a"));
  // Source-quiz hook is deliberately synchronous and no-throw when window is unavailable.
  expect(recordLessonQuizOutcome(null,"python-variables",false)).toBe(false);
  expect(recordLessonPracticeOutcome(null,"python-variables",false)).toBe(false);
});
test("source hooks isolate guest and two accounts, recording objective checks without double merging",()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,"window");
  const storage=new Map<string,string>();
  const fakeWindow={localStorage:{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>storage.set(key,value)},dispatchEvent:()=>true};
  Object.defineProperty(globalThis,"window",{value:fakeWindow,configurable:true});
  try {
    expect(recordLessonQuizOutcome(null,"python-variables",false)).toBe(true);
    expect(recordLessonQuizOutcome("account-a","python-variables",true)).toBe(true);
    expect(recordLessonPracticeOutcome("account-b","python-variables",false)).toBe(true);
    const a=parseReviewSchedule(storage.get(reviewStorageKey("account-a"))!);
    const b=parseReviewSchedule(storage.get(reviewStorageKey("account-b"))!);
    const guest=parseReviewSchedule(storage.get(reviewStorageKey(null))!);
    expect(a.records).toHaveLength(1);expect(a.records[0]).toMatchObject({id:"quiz:python-variables",correct:1,incorrect:0});
    expect(b.records).toHaveLength(1);expect(b.records[0]).toMatchObject({id:"practice:python-variables",correct:0,incorrect:1,recalled:0,difficult:0});
    expect(guest.records).toHaveLength(1);expect(guest.records[0]).toMatchObject({id:"quiz:python-variables",correct:0,incorrect:1});
    expect(mergeReviewSchedules(a,a)).toEqual(a);
    fakeWindow.localStorage.setItem=()=>{throw new Error("Quota exceeded");};
    expect(recordLessonQuizOutcome("account-a","python-variables",false)).toBe(false);
    expect(parseReviewSchedule(storage.get(reviewStorageKey("account-a"))!)).toEqual(a);
  }finally{if(descriptor)Object.defineProperty(globalThis,"window",descriptor);else Reflect.deleteProperty(globalThis,"window");}
});
test("supplementary questions are actually independent and available",()=>{
  const original=questionForReview("quiz:python-variables")!;
  const extra=questionForReview("extra:python-variables")!;
  expect(extra.prompt.en).not.toBe(original.prompt.en);
  expect(extra.answer).toBe(1);
});
test("guest review records a real mistake, persists and does not award mastery",async({page})=>{
  test.setTimeout(90000);
  await page.clock.setFixedTime(new Date(start));
  await page.goto("/en/review");
  await expect(page.getByRole("heading",{name:"Review",exact:true}).last()).toBeVisible();
  await page.getByRole("button",{name:"Choose a lesson"}).click();
  await page.getByRole("combobox",{name:"Course",exact:true}).selectOption("python-foundations");
  await page.getByRole("combobox",{name:"Lesson",exact:true}).selectOption("python-variables");
  await page.getByRole("combobox",{name:"Question type",exact:true}).selectOption("extra:python-variables");
  await page.getByRole("button",{name:"Open question"}).click();
  await page.getByRole("radio",{name:"20",exact:true}).check();
  await page.getByRole("button",{name:"Check review answer"}).click();
  await expect(page.getByText("Incorrect",{exact:true})).toBeVisible();
  await expect(page.getByTestId("review-due")).toHaveText("1");
  const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??"null"),reviewStorageKey(null));
  expect(stored.records.find((r:{id:string})=>r.id==="extra:python-variables")).toMatchObject({incorrect:1,interval:1,dueAt:start+day});
  await page.reload();
  await expect(page.getByText("Actual errors",{exact:true})).toBeVisible();
  await expect(page.getByTestId("review-due")).toHaveText("1");
  await page.clock.setFixedTime(new Date(start+day));
  await page.reload();
  await expect(page.getByTestId("review-due")).toHaveText("2");
  await page.getByRole("button",{name:"Start due review"}).click();
  await page.getByRole("radio",{name:"14",exact:true}).check();
  await page.getByRole("button",{name:"Check review answer"}).click();
  await expect(page.getByText("Correct",{exact:true})).toBeVisible();
  const updated=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??"null"),reviewStorageKey(null));
  expect(updated.records.find((r:{id:string})=>r.id==="extra:python-variables")).toMatchObject({incorrect:1,correct:1,interval:3,dueAt:start+4*day});
  await page.goto("/en/profile");
  await expect(page.getByText(/Verified skills: 0 of/)).toBeVisible();
});
test("real lesson quiz errors enter review without marking an incorrect answer as a pass",async({page})=>{
  test.setTimeout(90000);
  await page.clock.setFixedTime(new Date(start));
  const lesson=getCourse("python-foundations")!.lessons.find(l=>l.id==="python-variables")!;
  await page.goto("/en/courses/python-foundations/python-variables");
  const wrong=lesson.quiz.choices.findIndex((_,i)=>i!==lesson.quiz.answer);
  await page.getByRole("radio",{name:lesson.quiz.choices[wrong].en,exact:true}).check();
  await page.getByRole("button",{name:"Check answer"}).click();
  await expect.poll(()=>page.evaluate(key=>{
    const s=JSON.parse(localStorage.getItem(key)??"null");return s?.records?.find((r:{id:string})=>r.id==="quiz:python-variables")?.incorrect;
  },reviewStorageKey(null))).toBe(1);
  await page.goto("/en/review");
  await expect(page.getByText("Previous incorrect answer",{exact:false})).toHaveCount(0); // The wrong card is scheduled after one day.
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??"null"),reviewStorageKey(null));
  expect(saved.records.find((r:{id:string})=>r.id==="quiz:python-variables")).toMatchObject({incorrect:1,interval:1});
  await page.goto("/en/profile");
  await expect(page.getByText(/Verified skills: 0 of/)).toBeVisible();
});
