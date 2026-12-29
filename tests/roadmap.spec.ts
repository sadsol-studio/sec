import { expect, test } from "@playwright/test";
import { assessmentCandidates } from "../app/personalization/career-route";

test("home is public and directs new learners into onboarding", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/home$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Machine learning from first principles");
  await page.getByRole("link", { name:"Start learning" }).click();
  await expect(page).toHaveURL(/\/en\/onboarding$/);
});

test("career diagnostic is performed once and can be retaken without duplicating its form on the route", async ({ page }) => {
  await page.goto("/en/paths");
  await page.getByRole("combobox", { name:"Career goal" }).selectOption("python-developer");
  await page.getByRole("button", { name:"Save career goal" }).click();
  await page.getByRole("link",{name:"Take the assessment",exact:true}).click();
  await expect(page).toHaveURL(/onboarding\?assessment=1$/);
  const questions=assessmentCandidates({id:"python-developer"});
  await expect(page.getByRole("heading",{name:"Let’s assess your knowledge"})).toBeVisible();
  await expect(page.locator(".quiz-prompt-code")).toHaveText("x = 5\ny = x * 2\nx = 7\nprint(y)");
  for(let i=0;i<questions.length;i++){
    const {lesson}=questions[i];
    await page.locator(".onboarding-question").getByRole("radio",{name:lesson.quiz.choices[lesson.quiz.answer].en,exact:true}).check();
    await page.getByRole("button",{name:i===questions.length-1?"Get my program":"Next",exact:true}).click();
  }
  await expect(page.getByRole("heading",{name:"Your personalized route"})).toBeVisible();
  await page.getByRole("link",{name:"Return to route"}).click();
  await expect(page).toHaveURL(/\/en\/paths$/);
  await expect(page.getByRole("heading",{name:"Your personalized route"})).toBeVisible();
  await expect(page.locator(".onboarding-question,.route-assessment-summary fieldset")).toHaveCount(0);
  await expect(page.getByRole("link",{name:"Retake assessment"})).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".route-metrics").getByText(`${questions.length}/${questions.length}`,{exact:true})).toBeVisible();
  await page.getByRole("link",{name:"Retake assessment"}).click();
  await expect(page.locator(".onboarding-question")).toBeVisible();
  await page.getByRole("button",{name:"Back",exact:true}).click();
  await expect(page).toHaveURL(/\/en\/paths$/);
  await page.getByRole("link",{name:"My profile"}).click();
  await expect(page.getByText(/Verified skills: 0 of/)).toBeVisible();
});

test("Russian diagnostic presents executable code on separate lines and does not reveal answers",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/ru/onboarding");
  await page.getByRole("button",{name:"Выбрать направление"}).click();
  await page.getByRole("radio",{name:/ML Engineer/}).first().check();
  await page.getByRole("button",{name:"Далее",exact:true}).click();
  await page.getByRole("button",{name:/Пройти диагностику/}).click();
  await expect(page.locator(".onboarding-question legend")).toContainText("Какое число появится в консоли");
  await expect(page.locator(".onboarding-question pre")).toHaveText("x = 5\ny = x * 2\nx = 7\nprint(y)");
  await expect(page.locator(".onboarding-question input:checked")).toHaveCount(0);
  await expect(page.getByRole("radio",{name:"Не знаю",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
