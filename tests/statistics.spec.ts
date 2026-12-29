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
  await expect(page.getByLabel("Weekly goal (minutes)")).toHaveValue("90");
});
