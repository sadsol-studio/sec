import { expect, test } from "@playwright/test";
import { emptyProgress, progressSchema } from "../app/progress/data";

test("skill mastery requires evidence, not lesson completion or seeing the solution", async () => {
  const { evaluateSkills } = await import("../app/content/skills");
  const base = progressSchema.parse({ ...emptyProgress, completed: ["python-variables"], passed: ["python-variables"] });
  expect(evaluateSkills(base).find((skill) => skill.id === "python-values")?.status).toBe("knowledge");
  const assisted = progressSchema.parse({ ...base, exercises: { "python-rate": { draft: null, revealed: true, assisted: true, independent: false } } });
  expect(evaluateSkills(assisted).find((skill) => skill.id === "python-values")?.status).toBe("assisted");
  const independent = progressSchema.parse({ ...base, exercises: { "python-rate": { draft: null, revealed: false, assisted: false, independent: true } } });
  expect(evaluateSkills(independent).find((skill) => skill.id === "python-values")?.status).toBe("verified");
});

test("skill graph and career goals appear in the profile without fake mastery", async ({ page }) => {
  await page.goto("/ru/profile");
  await expect(page.getByRole("heading", { name: "Карта компетенций" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Радар компетенций" })).toBeVisible();
  await expect(page.getByText(/Проверено навыков: 0 из \d+/)).toBeVisible();
  await page.getByRole("link", { name: "Маршруты", exact: true }).click();
  await page.getByRole("combobox", { name: "Профессиональная цель" }).selectOption("cv-engineer");
  await page.getByRole("button", { name: "Сохранить профессиональную цель" }).click();
  await expect(page.getByText("Цель сохранена")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Профессиональная цель" })).toHaveValue("cv-engineer");
});

test("catalog search filters courses in both languages", async ({ page }) => {
  await page.goto("/ru/courses");
  await page.getByRole("searchbox", { name: "Поиск по курсам" }).fill("регрессия");
  await expect(page.getByRole("link", { name: "Линейная регрессия" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Основы Python" })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Поиск по курсам" }).fill("несуществующий курс");
  await expect(page.getByText("Ничего не найдено")).toBeVisible();
});

test("alternate independent exercise can validate a skill after learning from the first solution", async()=>{
  const {evaluateSkills}=await import("../app/content/skills");
  const {getCourse}=await import("../app/content/catalog");
  const lesson=getCourse("python-foundations")!.lessons.find(item=>item.id==="python-variables")!;
  expect(lesson).toHaveProperty("transfer");
  const transfer=(lesson as unknown as {transfer:{id:string}}).transfer;
  const base=progressSchema.parse({...emptyProgress,passed:[lesson.id],exercises:{"python-rate":{draft:null,revealed:true,assisted:true,independent:false}}});
  expect(evaluateSkills(base).find(skill=>skill.id==="python-values")?.status).toBe("assisted");
  const solved=progressSchema.parse({...base,exercises:{...base.exercises,[transfer.id]:{draft:null,revealed:false,assisted:false,independent:true}}});
  expect(evaluateSkills(solved).find(skill=>skill.id==="python-values")?.status).toBe("verified");
});

test("learner can finish a different task after revealing the main example", async ({page})=>{
  test.setTimeout(60000);
  const {getCourse}=await import("../app/content/catalog");
  const lesson=getCourse("python-foundations")!.lessons.find(l=>l.id==="python-variables")!;
  await page.goto("/en/courses/python-foundations/python-variables");
  await page.getByRole("radio",{name:lesson.quiz.choices[lesson.quiz.answer].en,exact:true}).check();
  await page.getByRole("button",{name:"Check answer"}).click();
  await expect(page.getByText("Passed",{exact:true})).toBeVisible();
  await page.getByText("Full solution",{exact:true}).click();
  await page.getByText("Try an independent alternate task",{exact:true}).click();
  const alternate=page.locator(".transfer-task");
  await alternate.getByRole("textbox",{name:"Alternate Python editor"}).fill(lesson.transfer!.solution);
  await alternate.getByRole("button",{name:"Run checks"}).click();
  await expect(alternate.getByText(`${lesson.transfer!.checks.length} of ${lesson.transfer!.checks.length} checks passed.`,{exact:true})).toBeVisible({timeout:25000});
  await page.getByRole("link",{name:"My profile"}).click();
  await expect(page.getByText(/Verified skills: 1 of/)).toBeVisible();
});
