import { expect, test } from "@playwright/test";

test("projects are linked from course and list", async ({ page, request }) => {
  await page.goto("/en/projects");
  await expect(page.getByRole("link", { name: "Processing report", exact: true })).toHaveAttribute("href", "/en/projects/python-foundations/python-processing-report");
  await expect(page.getByRole("link", { name: "A line or an average?" })).toBeVisible();
  await page.goto("/en/courses/python-foundations/python-tests");
  await expect(page.getByRole("link", { name: "Go to project" })).toHaveAttribute("href", "/en/projects/python-foundations/python-processing-report");
  expect((await request.get("/en/projects/python-foundations/regression-comparison")).status()).toBe(404);
});

test("project evidence is earned through actual Python and listed in the profile", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/projects/python-foundations/python-processing-report");
  await expect(page.getByRole("heading", { level:1 })).toHaveText("Processing report");
  await page.getByRole("textbox", { name: "Python editor", exact: true }).fill("def summarize(records):\n    items = sum(i for i, _ in records)\n    seconds = sum(s for _, s in records)\n    return {'items': items, 'seconds': seconds, 'rate': items / seconds if seconds else 0}");
  await page.getByRole("button", { name: "Run checks" }).click();
  const {getCourse}=await import("../app/content/catalog");
  const count=getCourse("python-foundations")!.project!.exercise!.checks.length;
  await expect(page.getByText(`${count} of ${count} checks passed.`)).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: "My profile" }).click();
  await expect(page.getByText("Project checkpoints passed: 1")).toBeVisible();
  await expect(page.getByRole("link", { name: "Processing report", exact: true })).toBeVisible();
});

test("all projects have bilingual actionable briefs and matching notebook checkpoints",async()=>{
 const {catalog}=await import("../app/content/catalog");
 const {projectNotebook}=await import("../app/practice/project-notebook");
 for(const c of catalog){
  const p=c.project!;
  expect(p.brief).toBeTruthy();
  for(const k of ["data","deliverables","criteria"] as const){
   expect(p.brief![k].ru.length).toBeGreaterThan(50);
   expect(p.brief![k].en.length).toBeGreaterThan(50);
  }
  expect(p.brief!.lessons.every(id=>c.lessons.some(l=>l.id===id))).toBe(true);
  const notebook=projectNotebook(c,"ru");
  expect(notebook.cells[0].source).toContain(p.brief!.data.ru);
  expect(notebook.cells.at(-1)?.source).toContain(p.brief!.criteria.ru);
  expect(notebook.cells.find(x=>x.id==="starter")?.source).toBe(p.exercise!.starter);
  expect(notebook.cells.filter(x=>x.cell_type==="code").every(x=>x.execution_count===null&&x.outputs?.length===0)).toBe(true);
 }
});
test("advanced project page shows input, workflow, artifacts, criteria and exports a notebook",async({page})=>{
 const {getCourse}=await import("../app/content/catalog");
 const c=getCourse("deep-training")!;
 await page.goto("/ru/projects/deep-training/"+c.project!.id);
 for(const name of ["Исходные данные","Порядок выполнения","Что сдать","Критерии проверки","Проверочный этап"])
  await expect(page.getByRole("heading",{name,exact:true})).toBeVisible();
 await expect(page.getByText(c.project!.brief!.data.ru,{exact:true})).toBeVisible();
 const downloadPromise=page.waitForEvent("download");
 await page.getByRole("button",{name:"Скачать шаблон проекта"}).click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe(c.project!.id+"-project.ipynb");
});
