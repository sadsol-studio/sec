import {test,expect} from "@playwright/test";
test("after-theory workshop persists a self-review without claiming automatic mastery",async({page})=>{
  await page.goto("/en/courses/python-foundations/python-variables");
  const workshop=page.getByRole("region",{name:"Topic workshop"});
  await expect(workshop).toBeVisible();
  const task=workshop.locator(".workshop-task").first();
  await task.getByRole("textbox").fill("My own experiment and result");
  await task.getByText("Review criteria and expected result",{exact:true}).click();
  await task.getByRole("checkbox",{name:"I checked my solution against the criteria"}).check();
  await expect(workshop.getByText("1/2",{exact:true})).toBeVisible();
  await page.reload();
  await expect(workshop.getByRole("textbox").first()).toHaveValue("My own experiment and result");
  await expect(workshop.getByText("1/2",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:"My profile"}).click();
  await expect(page.getByText(/Verified skills: 0 of/)).toBeVisible();
});
test("Bash lessons use an actual virtual terminal instead of the Python editor",async({page})=>{
  await page.goto("/en/courses/developer-tools/developer-tools-shell");
  await expect(page.getByRole("region",{name:"Terminal simulator practice"})).toBeVisible();
  await expect(page.getByRole("textbox",{name:"Python editor"})).toHaveCount(0);
});
test("login is discoverable at first visit and offers early registration",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/en/home");
  await page.getByRole("link",{name:"Sign in to account"}).click();
  await expect(page.getByRole("button",{name:"Sign in",exact:true})).toBeVisible();
  await page.getByRole("link",{name:"Continue as guest"}).click();
  await expect(page).toHaveURL(/\/en\/onboarding$/);
  await expect(page.locator(".welcome-auth").getByRole("link",{name:"Create an account"})).toBeVisible();
});

import {catalog} from "../app/content/catalog";
import {lectureWorkshops,courseWorkshops} from "../app/content/lecture-workshops";
import {mlsecopsWorkshops,mlsecopsCourseWorkshops} from "../app/content/mlsecops-workshops";
test("course workshops cover the whole catalog including the new MLSecOps course",()=>{
 const allCourses={...courseWorkshops,...mlsecopsCourseWorkshops};
 const allLessons={...lectureWorkshops,...mlsecopsWorkshops};
 for(const c of catalog){
    expect(allCourses[c.id]?.length??0,c.id).toBeGreaterThanOrEqual(2);
    for(const lesson of c.lessons.filter(l=>l.blocks.some(b=>b.type==="youtube-lecture"||b.type==="video")))expect((allLessons[lesson.id]?.length??0)>=2 || Boolean(lesson.exercise&&lesson.transfer) || (lesson.sqlPractice?.length??0)>=2,lesson.id).toBe(true);
 }
 expect(catalog.find(c=>c.id==="mlsecops-foundations")?.lessons.every(l=>allLessons[l.id]?.length>0)).toBe(true);
});
