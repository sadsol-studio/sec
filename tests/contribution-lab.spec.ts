import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const tr = (en: string, ru:string) => ({en,ru});
const inputLesson = () => ({
  id:"sample-lesson",minutes:15,title:tr("Safe lesson","Безопасный урок"),
  summary:tr("An original example.","Авторский пример."),prerequisites:[],
  blocks:[
    {id:"preview-text",type:"markdown",text:tr('<img src="/never-load-from-draft.png">','<img src="/never-load-from-draft.png">')},
    {id:"preview-code",type:"code",language:"python",code:"raise RuntimeError('must not execute')",runtime:"browser"},
  ],
  quiz:{question:tr("What is 1+1?","Сколько 1+1?"),choices:[tr("2","2"),tr("3","3")],answer:0,explanation:tr("One plus one.","Один плюс один.")},
});
const inputCourse = () => ({
  id:"sample-course",direction:"programming",requires:[],module:"sample-module",release:"0.1.0",
  title:tr("Original course","Исходный курс"),track:tr("Python","Python"),summary:tr("A local example.","Локальный пример."),
  observations:[],sources:[],modules:[{id:"sample-module",title:tr("Module","Модуль"),lessons:["sample-lesson"]}],
  lessons:[inputLesson()],
});

test("validates, renders only text, exports proposal and invalidates review after editing", async ({page})=>{
  const attempted:string[]=[];
  page.on("request",r=>{if(r.url().includes("never-load-from-draft"))attempted.push(r.url());});
  await page.goto("/en/contribute");
  const section=page.getByRole("region",{name:"Contribution workspace"});
  const editor=section.getByRole("textbox",{name:"Contribution JSON editor"});
  await expect(editor).toBeEnabled();
  await editor.fill(JSON.stringify(inputCourse()));
  await section.getByRole("button",{name:"Validate schema"}).click();
  await expect(section.getByTestId("contribution-status")).toHaveText("Checked locally (schema)");
  await expect(section.getByText("Schema and lesson ordering valid locally.")).toBeVisible();
  await expect(section.locator(".contribution-preview pre").first()).toContainText("<img src");
  await expect(section.locator(".contribution-preview pre").filter({hasText:"raise RuntimeError"})).toBeVisible();
  await expect(section.locator(".contribution-preview img")).toHaveCount(0);
  expect(attempted).toEqual([]);
  const boxes=section.getByRole("checkbox");
  for(const box of await boxes.all()) await box.check();
  await section.getByRole("textbox",{name:"Reviewer note"}).fill("Verified locally; CI pending.");
  await section.getByRole("button",{name:"Add local review note"}).click();
  await section.getByRole("button",{name:"Mark ready for PR"}).click();
  await expect(section.getByTestId("contribution-status")).toHaveText("Ready for PR (local)");
  const pending=page.waitForEvent("download");
  await section.getByRole("button",{name:"Export change proposal"}).click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe("sample-course-change-proposal.json");
  const result=JSON.parse(await readFile((await file.path())!,"utf8"));
  expect(result.targetPath).toBe("content/courses/sample-course.json");
  expect(result.submitted).toBe(false);
  expect(result.status).toBe("ready");
  expect(result.history.some((e:{note?:string})=>e.note==="Verified locally; CI pending.")).toBe(true);
  await page.reload();
  await expect(section.getByTestId("contribution-status")).toHaveText("Ready for PR (local)");
  await editor.fill("{ broken");
  await expect(section.getByTestId("contribution-status")).toHaveText("Draft");
  await expect(section.getByRole("button",{name:"Mark ready for PR"})).toBeDisabled();
  await section.getByRole("button",{name:"Validate schema"}).click();
  await expect(section.getByText("Fix the following schema issues:")).toBeVisible();
});

test("single lesson validates full placement before ready and exports merged course",async({page})=>{
  page.on("dialog",d=>d.accept());
  await page.goto("/ru/contribute");
  const section=page.getByRole("region",{name:"Рабочее пространство вклада"});
  const editor=section.getByRole("textbox",{name:"Редактор JSON вклада"});
  await expect(editor).toBeEnabled();
  await section.getByRole("button",{name:"Новый урок"}).click();
  const appended={...inputLesson(),id:"second-lesson",prerequisites:["sample-lesson"]};
  await editor.fill(JSON.stringify(appended));
  await section.getByRole("textbox",{name:"ID целевого курса"}).fill("sample-course");
  await section.getByRole("button",{name:"Проверить схему"}).click();
  await expect(section.getByText("Структура урока валидна. Контекст и порядок в курсе не проверены.")).toBeVisible();
  for(const box of await section.getByRole("checkbox").all()) await box.check();
  await expect(section.getByRole("button",{name:"Отметить: готово к PR"})).toBeDisabled();

  await section.getByLabel("Добавить JSON целого курса для проверки").setInputFiles({
    name:"sample-course.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(inputCourse())),
  });
  await section.getByRole("button",{name:"Проверить схему"}).click();
  await expect(section.getByText("Схема и порядок уроков валидны локально.")).toBeVisible();
  for(const box of await section.getByRole("checkbox").all()) await box.check();
  await section.getByRole("button",{name:"Отметить: готово к PR"}).click();
  const pending=page.waitForEvent("download");
  await section.getByRole("button",{name:"Экспорт проверенного JSON курса"}).click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe("sample-course.json");
  const result=JSON.parse(await readFile((await file.path())!,"utf8"));
  expect(result.lessons.map((l:{id:string})=>l.id)).toEqual(["sample-lesson","second-lesson"]);
  expect(result.modules[0].lessons).toEqual(["sample-lesson","second-lesson"]);
  await editor.fill(JSON.stringify({...appended,prerequisites:["missing-lesson"]}));
  await section.getByRole("button",{name:"Проверить схему"}).click();
  await expect(section.getByText("Исправьте ошибки схемы:")).toBeVisible();
  await expect(section.getByRole("button",{name:"Экспорт проверенного JSON курса"})).toBeDisabled();
});
