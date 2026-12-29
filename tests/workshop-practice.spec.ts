import {test,expect} from "@playwright/test";
test("after-theory workshop persists a self-review without claiming automatic mastery",async({page})=>{
  await page.goto("/en/courses/python-foundations/python-variables");
  const workshop=page.getByRole("region",{name:"Topic workshop"});
  await expect(workshop).toBeVisible();
  const task=workshop.locator(".workshop-task").first();
  await task.getByRole("button",{name:"Written solution"}).click();
  await task.getByRole("textbox").fill("My own experiment and result");
  await task.getByText("Review criteria and expected result",{exact:true}).click();
  await task.getByRole("checkbox",{name:"I checked my solution against the criteria"}).check();
  await expect(workshop.getByText("1/2",{exact:true})).toBeVisible();
  await page.reload();
  await workshop.locator(".workshop-task").first().getByRole("button",{name:"Written solution"}).click();
  await expect(workshop.getByRole("textbox").first()).toHaveValue("My own experiment and result");
  await expect(workshop.getByText("1/2",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:"My profile"}).click();
  await expect(page.getByText(/Verified skills: 0 of/)).toBeVisible();
});
test("Bash lessons use an actual virtual terminal instead of the Python editor",async({page})=>{
  await page.goto("/en/courses/developer-tools/developer-tools-shell");
  await expect(page.getByRole("region",{name:"Terminal simulator practice"})).toBeVisible();
  await expect(page.getByRole("textbox",{name:"Python editor", exact: true})).toHaveCount(0);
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

test("workshop Python runs a learner solution and provides a worked answer without granting mastery",async({page})=>{
 await page.goto("/en/courses/python-foundations/python-variables");
 const task=page.getByRole("region",{name:"Topic workshop"}).locator(".workshop-task").first();
 await task.getByRole("textbox",{name:"Workshop Python editor"}).fill("price=240\nitems=3\ndiscount=0.15\nprint(price*items*(1-discount))");
 await task.getByRole("button",{name:"Run code",exact:true}).click();
 await expect(task.getByTestId("workshop-code-output")).toContainText("612",{timeout:30000});
 await task.getByText("Review criteria and expected result",{exact:true}).click();
 await expect(task.locator(".workshop-rubric")).toContainText("612");
 await task.getByText("Worked Python solution",{exact:true}).click();
 await expect(task.locator(".workshop-reference pre")).toContainText("discount_amount");
 await page.reload();
 await expect(task.getByRole("textbox",{name:"Workshop Python editor"})).toHaveValue("price=240\nitems=3\ndiscount=0.15\nprint(price*items*(1-discount))");
});

test("SQL workshop executes SQL rather than exposing a Python editor",async({page})=>{
 await page.goto("/en/courses/sql-data/sql-data-schema");
 const task=page.getByRole("region",{name:"Topic workshop"}).locator(".workshop-task").first();
 await task.getByRole("button",{name:"SQL query"}).click();
 await task.getByRole("textbox",{name:"Workshop SQL editor"}).fill("CREATE TABLE x(value INTEGER); INSERT INTO x VALUES (17),(25); SELECT sum(value) AS total FROM x;");
 await task.getByRole("button",{name:"Run code",exact:true}).click();
 await expect(task.getByTestId("workshop-code-output")).toContainText("42",{timeout:15000});
 await expect(task.getByRole("button",{name:"Python code"})).toHaveCount(0);
});
