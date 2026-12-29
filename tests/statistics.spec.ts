import { expect, test } from "@playwright/test";
import { emptyProgress, mergeProgress, progressSchema } from "../app/progress/data";
import { reconcileProgress } from "../app/progress/reconcile";

test("study time from two devices reconciles without overwriting independent activity", () => {
  const base = progressSchema.parse({ ...emptyProgress, studyDays: { "2026-12-29": 60 } });
  const local = progressSchema.parse({ ...emptyProgress, studyDays: { "2026-12-29": 90 } });
  const remote = progressSchema.parse({ ...emptyProgress, studyDays: { "2026-12-29": 120, "2026-12-28": 30 } });
  expect(reconcileProgress(base, local, remote)).toMatchObject({ studyDays: { "2026-12-29": 150, "2026-12-28": 30 } });
  expect(mergeProgress(local, remote)).toMatchObject({ studyDays: { "2026-12-29": 120, "2026-12-28": 30 } });
});

test("actual lesson completion creates history and weekly goal persists", async ({ page }) => {
  await page.goto("/en/courses/python-foundations/python-variables");
  await page.getByRole("button", { name: "Mark lesson complete" }).click({timeout:6000});
  await page.getByRole("link", { name: "My profile" }).click();
  await expect(page.getByRole("heading", { name: "Learning statistics" })).toBeVisible();
  await expect(page.getByText("Lesson completed: Your first Python program: variables and arithmetic")).toBeVisible();
  await page.getByLabel("Weekly goal (minutes)").fill("90");
  await page.getByRole("button", {name: "Save weekly goal"}).click();
  await expect(page.getByText("Weekly goal saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Weekly goal (minutes)")).toBeEnabled({timeout:15000});
  await expect(page.getByLabel("Weekly goal (minutes)")).toHaveValue("90");
});
test("a verified security case contributes to independent exercise count and history",async({page})=>{
 await page.goto('/ru/courses/security-foundations/security-assets');
 const section=page.getByRole('region',{name:'Разбор ситуации'});
 for(const name of ['Список записей и расписание занятий','Уточнить владельца и разрешённые действия','Доступ только по назначенной роли']) await section.getByLabel(name,{exact:true}).check();
 await section.getByRole('button',{name:'Проверить',exact:true}).click();await expect(section.getByRole('status')).toContainText('3 / 3');
 await page.goto('/ru/profile');
 const stat=page.locator('.study-stats .stat-grid>div').filter({hasText:'Самостоятельных задач'});
 await expect(stat.locator('strong')).toHaveText('1',{timeout:15000});
 await expect(page.getByRole('link',{name:'Самостоятельная работа зачтена: Активы и границы ответственности'})).toBeVisible();
});
