import { expect, test } from "@playwright/test";

test("contributor guide describes versioned bilingual manifests and source rights", async ({ page }) => {
  await page.goto("/ru/contribute");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Внести вклад");
  await expect(page.getByText("content/courses/", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/sadsol-studio/ml");
});

test("Python lesson example executes independently of the exercise draft", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/en/courses/python-foundations/python-variables");
  await page.getByRole("button", { name: "Run example", exact: true }).click();
  await expect(page.getByTestId("example-output")).toContainText("0.4", {timeout:25000});
  await expect(page.getByTestId("example-output")).toContainText("float");
  await expect(page.getByRole("textbox", { name: "Python editor" })).toContainText("def rate");
});
