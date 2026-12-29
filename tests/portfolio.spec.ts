import { expect, test } from "@playwright/test";

test("self-reported local project is saved but not marked verified", async ({ page }) => {
  await page.goto("/en/projects/python-foundations/python-processing-report");
  await page.getByLabel("Project notes").fill("I checked the sample data locally.");
  await page.getByLabel("Project link").fill("https://example.com/my-learning-report");
  await page.getByLabel("Mark local work complete").check();
  await page.getByRole("button", {name:"Save project reflection"}).click();
  await expect(page.getByText("Project reflection saved")).toBeVisible();
  await page.getByRole("link", {name:"My profile"}).click();
  await expect(page.getByText("Project checkpoints passed: 0", {exact:true})).toBeVisible();
  await expect(page.getByText("Self-reported projects: 1", {exact:true})).toBeVisible();
  await page.getByRole("link", {name:"Processing report",exact:true}).click();
  await expect(page.getByLabel("Project notes")).toHaveValue("I checked the sample data locally.");
});
