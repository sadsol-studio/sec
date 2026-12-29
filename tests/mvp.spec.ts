import { expect, test } from "@playwright/test";

test("diagnostic recommends a lesson based on the selected goal and answers", async ({ page }) => {
  await page.goto("/en/paths");
  await page.getByLabel("Learning goal").selectOption("evaluation", { timeout: 4000 });
  await page.getByLabel("The feature").check();
  await page.getByLabel("10").check();
  await page.getByLabel("After training").check();
  await page.getByRole("button", { name: "Save learning plan" }).click();
  await expect(page.getByRole("heading", { name: "Recommended next lesson" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Measure the error" }).first()).toHaveAttribute("href", /measure-the-error$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Recommended next lesson" })).toBeVisible();
});

test("Python checks a learner solution and records independent skill evidence", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/courses/linear-regression/measure-the-error");
  await page.getByRole("textbox", { name: "Python editor", exact: true }).fill("def mean_squared_error(actual, predicted):\n    return sum((a - b) ** 2 for a, b in zip(actual, predicted)) / len(actual)\n", { timeout: 4000 });
  await page.getByRole("button", { name: "Run checks" }).click();
  await expect(page.getByText("3 of 3 checks passed.")).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: /my profile/i }).click();
  await expect(page.getByText("Verified in Python")).toBeVisible();
});

test("an account can sync completed lessons to another browser context", async ({ page, browser, baseURL }) => {
  const email = `learner-${crypto.randomUUID()}@example.test`;
  const password = "local integration passphrase";
  await page.goto("/en/account");
  await page.getByRole("button", { name: "Create an account" }).click({ timeout: 4000 });
  await page.getByLabel("Name", { exact: true }).fill("Course Learner");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.goto("/en/courses/linear-regression/from-data-to-prediction");
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
  await page.goto("/en/account");
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Progress synchronized." })).toBeVisible();

  const context = await browser.newContext({ baseURL });
  try {
    const device = await context.newPage();
    await device.goto("/en/account");
    await device.getByLabel("Email", { exact: true }).fill(email);
    await device.getByLabel("Password", { exact: true }).fill(password);
    await device.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(device.getByRole("button", { name: "Sign out" })).toBeVisible();
    await device.goto("/en");
    await expect(device.getByText("1 of 3 lessons complete")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("browser Python stops a running script on the execution deadline", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/courses/linear-regression/measure-the-error");
  const editor = page.getByRole("textbox", { name: "Python editor", exact: true });
  await editor.fill("while True:\n    pass");
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText("Time limit exceeded.")).toBeVisible({ timeout: 25000 });
  await editor.fill("print(42)");
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.locator(".python-output")).toHaveText("42", { timeout: 25000 });
});

test("full solutions and assisted practice are separate from independent evidence", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/courses/linear-regression/measure-the-error");
  await page.getByText("Full solution", { exact: true }).click();
  await page.getByRole("textbox", { name: "Python editor", exact: true }).fill("def mean_squared_error(actual, predicted):\n    return sum((a - b) ** 2 for a, b in zip(actual, predicted)) / len(actual)");
  await page.getByRole("button", { name: "Run checks" }).click();
  await expect(page.getByText("3 of 3 checks passed.")).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: /my profile/i }).click();
  await expect(page.getByText("Checks passed with the solution")).toBeVisible();
  await expect(page.getByText("Verified in Python")).toHaveCount(0);
});

test("guest requests cannot read protected account progress", async ({ request }) => {
  const response = await request.get("/api/account/progress");
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toBe("private, no-store");
});
