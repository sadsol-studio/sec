import { expect, test } from "@playwright/test";
import { emptyProgress, progressSchema, mergeProgress } from "../app/progress/data";
import { reconcileProgress } from "../app/progress/reconcile";

const empty = { draft: null, revealed: false, assisted: false, independent: false };
const mean = { ...empty, draft: "def mean(values): return sum(values)/len(values)", independent: true };
const label = { ...empty, draft: "def predict_label(x): return int(x >= 0.5)" };

test("legacy progress retains the old MSE evidence and defaults other exercises", () => {
  const { ...legacy } = emptyProgress;
  const parsed = progressSchema.parse({ ...legacy, python: { ...empty, independent: true } });
  expect(parsed.python.independent).toBe(true);
  expect(parsed).toHaveProperty("exercises", {});
});

test("separate exercise drafts survive import and concurrent sync", () => {
  const first = progressSchema.parse({ ...emptyProgress, exercises: { "python-mean": mean } });
  const second = progressSchema.parse({ ...emptyProgress, exercises: { "python-label": label } });
  expect(mergeProgress(first, second)).toMatchObject({ exercises: { "python-mean": mean, "python-label": label } });
  expect(reconcileProgress(emptyProgress, first, second)).toMatchObject({ exercises: { "python-mean": mean, "python-label": label } });
});

test("actual Python exercise checks the learner's mean function and saves a separate draft", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/courses/python-foundations/python-loops");
  await expect(page.getByRole("heading", { name: "Implement the mean" })).toBeVisible({ timeout: 6000 });
  await page.getByRole("textbox", { name: "Python editor", exact: true }).fill(mean.draft!);
  await page.getByRole("button", { name: "Run checks" }).click();
  await expect(page.getByText("3 of 3 checks passed.")).toBeVisible({ timeout: 25000 });
  await page.goto("/en/courses/linear-regression/measure-the-error");
  await expect(page.getByRole("textbox", { name: "Python editor", exact: true })).toContainText("mean_squared_error");
  await page.goto("/en/courses/python-foundations/python-loops");
  await expect(page.getByRole("textbox", { name: "Python editor", exact: true })).toContainText("sum(values)");
  await page.getByRole("link", { name: "My profile" }).click();
  await expect(page.locator(".exercise-skill").filter({ hasText: "Implement the mean" })).toContainText("Verified in Python");
});
