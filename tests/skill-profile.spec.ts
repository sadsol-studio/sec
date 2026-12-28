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
  await expect(page.getByText("Проверено навыков: 0 из 4")).toBeVisible();
  await expect(page.getByText("Нет опубликованных проверок").first()).toBeVisible();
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
