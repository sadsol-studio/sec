import { test, expect } from "@playwright/test";
test("first visit offers a clean bilingual onboarding and saves a beginner path", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/ru/home");
  await expect(page.getByText("Открытое образование · sadsol. ml")).toHaveCount(0);
  await expect(page.getByText("Без обязательной регистрации или оплаты")).toHaveCount(0);
  await page.getByRole("link",{name:"Начать обучение"}).click();
  await expect(page).toHaveURL(/\/ru\/onboarding$/);
  await page.getByRole("button",{name:"Выбрать направление"}).click();
  await page.getByRole("radio",{name:/Computer Vision Engineer/}).check();
  await page.getByRole("button",{name:"Далее"}).click();
  await page.getByRole("button",{name:/60 мин.*420/}).click();
  await page.getByRole("button",{name:"Я начинаю с нуля"}).click();
  await expect(page.getByRole("heading",{name:"Ваш персональный маршрут"})).toBeVisible();
  await expect(page.getByText("Computer Vision Engineer",{exact:true})).toBeVisible();
  await expect(page.getByText(/Ваш темп · 420 мин\/нед\./)).toBeVisible();
  const days=Math.ceil(routeCourses({id:"cv-engineer"}).reduce((total,course)=>total+course.lessons.reduce((sum,l)=>sum+l.minutes,0),0)*7/420);
  await expect(page.locator(".route-estimate b").first()).toHaveText(String(days));
  await expect(page.getByRole("link",{name:/Начать рекомендуемый урок/})).toHaveAttribute("href", /python-foundations/);
  await page.getByRole("button",{name:"Перейти в обзор"}).click();
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.getByRole("heading",{name:"Ваш персональный маршрут"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading",{name:"Ваш персональный маршрут"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/ru/home");
  await page.getByRole("link",{name:"Продолжить обучение"}).click();
  await expect(page).toHaveURL(/\/ru$/);
});

import { careerGoals, assessmentCandidates, assessmentFor, learningRoute, routeCourses } from "../app/personalization/career-route";
import { emptyProgress, careerGoalSchema, readinessSchema } from "../app/progress/data";
test("all career choices provide valid prerequisite-ordered programs and bounded diagnostics",()=>{
  for(const id of Object.keys(careerGoals)){
    const goal=careerGoalSchema.parse({id});
    const courses=routeCourses(goal);
    const seen=new Set<string>();
    for(const course of courses){expect(course.requires.every(dep=>seen.has(dep))).toBe(true);seen.add(course.id);}
    const candidates=assessmentCandidates(goal);
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.length).toBeLessThanOrEqual(36);
    expect(readinessSchema.safeParse(assessmentFor(goal,{})).success).toBe(true);
  }
  expect(routeCourses({id:"nlp-engineer"}).some(course=>course.id.startsWith("llm-"))).toBe(false);
  expect(routeCourses({id:"llm-engineer"}).some(course=>course.id==="llm-foundations")).toBe(true);
  expect(routeCourses({id:"mlsecops-engineer"}).some(course=>course.id==="mlsecops-foundations")).toBe(true);
});
test("knowledge changes recommended start but never awards completed or verified skills",()=>{
  const goal={id:"cv-engineer"} as const;
  const questions=assessmentCandidates(goal);
  const unsolved=assessmentFor(goal,{});
  const known=assessmentFor(goal,Object.fromEntries(questions.filter(q=>q.direction==="programming").map(q=>[q.lesson.id,q.lesson.quiz.answer])));
  expect(learningRoute(goal,unsolved,emptyProgress).next?.course.id).toBe("python-foundations");
  expect(learningRoute(goal,known,emptyProgress).next?.course.id).not.toBe("python-foundations");
  expect(learningRoute(goal,known,emptyProgress).groups.find(g=>g.id==="programming")?.quick).toBe(true);
  expect(emptyProgress.completed).toHaveLength(0);
  expect(emptyProgress.passed).toHaveLength(0);
});
test("honest assessment supports English, reduced motion and a different starting point",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/en/onboarding");
  await page.getByRole("button",{name:"Choose a direction"}).click();
  await page.getByRole("radio",{name:/Python Developer/}).check();
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await page.getByRole("button",{name:/Take the assessment/}).click();
  const questions=assessmentCandidates({id:"python-developer"});
  for(let i=0;i<questions.length;i++){
    await page.locator(".onboarding-question").getByRole("radio",{name:"I don’t know",exact:true}).check();
    await page.getByRole("button",{name:i===questions.length-1?"Get my program":"Next",exact:true}).click();
  }
  await expect(page.getByRole("heading",{name:"Your personalized route"})).toBeVisible();
  await expect(page.getByText(`0/${questions.length}`,{exact:true})).toBeVisible();
  expect(await page.locator(".onboarding-screen").evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(0.001);
});

test("registration offered from onboarding transfers the explicit guest route into new account",async({page})=>{
  await page.goto("/en/onboarding");
  await page.getByRole("button",{name:"Choose a direction"}).click();
  await page.getByRole("radio",{name:/Python Developer/}).check();
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await page.getByRole("button",{name:"I’m starting from zero"}).click();
  await page.getByRole("link",{name:"Create an account and save route"}).click();
  await page.getByRole("textbox",{name:"Name"}).fill("Test learner");
  await page.getByRole("textbox",{name:"Email"}).fill(`onboarding-${Date.now()}@example.test`);
  await page.getByLabel("Password").fill("Strong-local-test-password-123!");
  await page.getByRole("button",{name:"Register",exact:true}).click();
  await expect(page.getByText("Your route and guest progress are saved to your account.")).toBeVisible({timeout:10000});
  await page.getByRole("link",{name:"Overview",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Your personalized route"})).toBeVisible();
});

import {scheduleRoute} from "../app/personalization/route-schedule";
test("weekly plan follows remaining workload, partial time budget, and actual pace",()=>{
  const goal={id:"python-developer"} as const;
  const now=new Date(2026,11,29,12);
  const readiness={...assessmentFor(goal,{}),completedAt:new Date(2026,11,15,12).toISOString()};
  const baseline=scheduleRoute(goal,readiness,emptyProgress,210,now);
  const plan=scheduleRoute(goal,readiness,{...emptyProgress,studyDays:{"2026-12-28":60*205}},210,now);
  expect(plan.items).toHaveLength(1);
  expect(plan.items[0].partial).toBe(true);
  expect(plan.items[0].plannedMinutes).toBe(5);
  const lesson=baseline.items[0].lesson;
  const completed=scheduleRoute(goal,readiness,{...emptyProgress,completed:[lesson.id],passed:[lesson.id]},210,now);
  expect(completed.days).toBeLessThanOrEqual(baseline.days);
  expect(completed.remainingMinutes).toBe(baseline.remainingMinutes-lesson.minutes);
  expect(completed.milestones.find(g=>g.id==="programming")?.lessonsDone).toBe(1);
  expect(completed.milestones.find(g=>g.id==="programming")?.skillsVerified).toBe(0);
  expect(plan.observedWeekly).not.toBeNull();
  expect(scheduleRoute(goal,readiness,emptyProgress,420,now).days).toBeLessThan(baseline.days);
});

import {mergeProgress} from "../app/progress/data";
import {reconcileProgress} from "../app/progress/reconcile";
test("merging account and guest goals never attaches another career’s diagnostic",()=>{
  const cv={id:"cv-engineer"} as const, llm={id:"llm-engineer"} as const;
  const cvReadiness=assessmentFor(cv,{}),llmReadiness=assessmentFor(llm,{});
  const current={...emptyProgress,careerGoal:cv,readiness:null};
  const incoming={...emptyProgress,careerGoal:llm,readiness:llmReadiness};
  expect(mergeProgress(current,incoming).careerGoal?.id).toBe(cv.id);
  expect(mergeProgress(current,incoming).readiness).toBeNull();
  const base={...emptyProgress,careerGoal:cv,readiness:cvReadiness};
  const local={...base,careerGoal:llm,readiness:llmReadiness};
  const remote={...base,readiness:{...cvReadiness,completedAt:new Date(0).toISOString()}};
  const merged=reconcileProgress(base,local,remote);
  expect(merged.careerGoal?.id).toBe(llm.id);
  expect(merged.readiness?.goal).toBe(llm.id);
});

test("a fully prepared learner starts advanced work without receiving unearned mastery",()=>{
 const goal={id:"cv-engineer"} as const;
 const answers=Object.fromEntries(assessmentCandidates(goal).map(q=>[q.lesson.id,q.lesson.quiz.answer]));
 const assessed=learningRoute(goal,assessmentFor(goal,answers),emptyProgress);
 expect(assessed.groups.every(g=>g.quick)).toBe(true);
 expect(assessed.next?.course.id).toBe(assessmentCandidates(goal).filter(q=>q.direction==="computer-vision").at(-1)?.course.id);
 expect(assessed.next?.course.id).not.toBe("python-foundations");
 expect(emptyProgress.completed).toHaveLength(0);
});
