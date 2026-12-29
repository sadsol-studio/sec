import { expect, test } from "@playwright/test";

test("home is public and directs new learners into onboarding", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/home$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Machine learning from first principles");
  await page.getByRole("link", { name:"Start learning" }).click();
  await expect(page).toHaveURL(/\/en\/onboarding$/);
});

test("career diagnostic records readiness separately from skill mastery", async ({ page }) => {
  await page.goto("/en/paths");
  await page.getByRole("combobox", { name:"Career goal" }).selectOption("cv-engineer");
  await page.getByRole("button", { name:"Save career goal" }).click();
  const form = page.locator(".route-assessment");
  await expect(form.getByRole("heading", {name:"Route readiness assessment"})).toBeVisible();
  const fieldsets = form.locator("fieldset");
  for (const field of await fieldsets.all()) await field.getByRole("radio").first().check();
  await form.getByRole("button",{name:"Save readiness assessment"}).click();
  await expect(form.getByText("Assessment saved")).toBeVisible();
  await page.reload();
  await expect(form.getByText("Readiness results", {exact:true})).toBeVisible();
  await page.getByRole("link",{name:"My profile"}).click();
  await expect(page.getByText(/Verified skills: 0 of/)).toBeVisible();
});
