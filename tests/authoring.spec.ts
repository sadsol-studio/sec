import { expect, test } from "@playwright/test";

test("contributor guide describes versioned bilingual manifests and source rights", async ({ page }) => {
  await page.goto("/ru/contribute");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Внести вклад");
  await expect(page.getByText("content/courses/", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/sadsol-studio/ml");
});

test("Python lesson example executes independently of the exercise draft", async ({ page }) => {
  test.setTimeout(70000);
  await page.goto("/en/courses/python-foundations/python-variables");
  await expect(page.getByRole("textbox", { name: "Python editor" })).toContainText("items = 12");
  await page.getByRole("button", { name: "Run example", exact: true }).first().click();
  await expect(page.getByTestId("example-output").first()).toContainText("2", {timeout:25000});
  await expect(page.getByTestId("example-output").first()).toContainText("Hello");
  await expect(page.getByRole("textbox", { name: "Python editor" })).toContainText("items = 12");
  const example=page.locator(".lesson-code-example").first();
  await example.getByRole("button",{name:"Edit example"}).click();
  await example.getByRole("textbox",{name:"Example code"}).fill("print(5)\nprint(\"My experiment\")");
  await example.getByRole("button",{name:"Run example"}).click();
  await expect(example.getByTestId("example-output")).toContainText("My experiment",{timeout:25000});
  await example.getByRole("button",{name:"Reset example"}).click();
  await expect(example.getByRole("textbox",{name:"Example code"})).toHaveValue('print(2)\nprint("Hello")\n');
  await expect(page.getByRole("textbox",{name:"Python editor",exact:true})).toContainText("items = 12");
});
