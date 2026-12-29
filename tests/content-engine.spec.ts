import { expect, test } from "@playwright/test";

test("course outline groups lessons into modules", async ({ page }) => {
  await page.goto("/ru/courses/python-foundations");
  await expect(page.getByRole("heading", { name: "Значения и управление" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Обработка данных" })).toBeVisible();
  await expect(page.locator(".wide-lessons").getByRole("link", { name: /Списки и циклы/ })).toHaveCount(1);
  await expect(page.getByRole("link", {name:"Списки и циклы",exact:true})).toHaveAttribute("href", /#workshop-python-loops$/);
});

test("linear model visualization recomputes the loss when weight changes", async ({ page }) => {
  await page.goto("/en/courses/linear-regression/fit-the-line");
  const weight = page.getByLabel("Weight (w)");
  const mse = page.getByTestId("linear-mse");
  await expect(mse).toBeVisible();
  const initial = await mse.innerText();
  await weight.fill("3");
  await expect(mse).not.toHaveText(initial);
  await page.getByRole("button", { name: "Reset parameters" }).click();
  await expect(mse).toHaveText(initial);
});

test("lesson tables are semantic and localized", async ({ page }) => {
  await page.goto("/ru/courses/python-foundations/python-variables");
  await expect(page.getByRole("table", { name: "Основные типы Python" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Тип" })).toBeVisible();
});
