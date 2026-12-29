import { expect, test } from "@playwright/test";

test("a completed lesson is available from the overview after reload", async ({ page }) => {
  await page.goto("/en/courses/linear-regression");
  await page.getByRole("link", { name: "Start course" }).click({ timeout: 4000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("From data to a prediction");
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByText("1 of 3 lessons complete")).toBeVisible();
  await expect(page.getByRole("link", { name: "Continue course" })).toHaveAttribute("href", /measure-the-error$/);
});

test("a locale switch preserves the lesson and the selected theme persists", async ({ page }) => {
  await page.goto("/en/courses/linear-regression/measure-the-error");
  await page.getByRole("link", { name: "Русский" }).click({ timeout: 4000 });
  await expect(page).toHaveURL(/\/ru\/courses\/linear-regression\/measure-the-error$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await page.getByRole("button", { name: "Открыть настройки темы" }).click();
  await page.getByRole("button", { name: "Тёмная", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("practice grades an incorrect answer and persists a successful attempt", async ({ page }) => {
  await page.goto("/en/practice");
  await page.getByRole("combobox", { name: "Practice course" }).selectOption("linear-regression");
  await page.getByRole("radio", { name: "The bias" }).check({ timeout: 4000 });
  await page.locator(".practice-course").filter({ hasText: "Linear regression" }).getByRole("button", { name: "Check answer" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "Try again" })).toBeVisible();
  await page.getByRole("radio", { name: "The feature" }).check();
  await page.locator(".practice-course").filter({ hasText: "Linear regression" }).getByRole("button", { name: "Check answer" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "Correct" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Passed", { exact: true })).toBeVisible();
});

test("mobile navigation reaches the catalog without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/en");
  await page.getByRole("button", { name: "Open navigation" }).click({ timeout: 4000 });
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Courses" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Courses");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("navigation leaves the sidebar and header fixed and never translates or scales the page",async({page})=>{
 await page.goto("/en/home");
 await page.getByRole("link",{name:"Courses",exact:true}).waitFor();
 const before=await page.locator(".sidebar").boundingBox();
 await page.getByRole("link",{name:"Courses",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Courses",exact:true})).toBeVisible();
 const after=await page.locator(".sidebar").boundingBox();
 expect(after?.x).toBe(before?.x);expect(after?.y).toBe(before?.y);expect(after?.width).toBe(before?.width);
 const transform=await page.locator("main").evaluate(el=>getComputedStyle(el).transform);
 expect(transform).toBe("none");
});
