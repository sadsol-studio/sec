import { expect, test } from "@playwright/test";

test("projects are linked from course and list", async ({ page, request }) => {
  await page.goto("/en/projects");
  await expect(page.getByRole("link", { name: "Processing report" })).toHaveAttribute("href", "/en/projects/python-foundations/python-processing-report");
  await expect(page.getByRole("link", { name: "A line or an average?" })).toBeVisible();
  await page.goto("/en/courses/python-foundations/python-loops");
  await expect(page.getByRole("link", { name: "Go to project" })).toHaveAttribute("href", "/en/projects/python-foundations/python-processing-report");
  expect((await request.get("/en/projects/python-foundations/regression-comparison")).status()).toBe(404);
});

test("project evidence is earned through actual Python and listed in the profile", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/projects/python-foundations/python-processing-report");
  await expect(page.getByRole("heading", { level:1 })).toHaveText("Processing report");
  await page.getByRole("textbox", { name: "Python editor" }).fill("def summarize(records):\n    items = sum(i for i, _ in records)\n    seconds = sum(s for _, s in records)\n    return {'items': items, 'seconds': seconds, 'rate': items / seconds if seconds else 0}");
  await page.getByRole("button", { name: "Run checks" }).click();
  await expect(page.getByText("3 of 3 checks passed.")).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: "My profile" }).click();
  await expect(page.getByText("Verified projects: 1")).toBeVisible();
  await expect(page.getByRole("link", { name: "Processing report" })).toBeVisible();
});
