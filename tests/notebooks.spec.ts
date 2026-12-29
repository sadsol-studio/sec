import { expect, test } from "@playwright/test";

test("notebook import previews code and never executes automatically", async ({ page }) => {
  await page.goto("/en/courses/python-foundations/python-variables");
  const editor=page.getByRole("textbox",{name:"Python editor", exact: true});
  await expect(editor).toContainText("items = 12");
  const notebook={nbformat:4,nbformat_minor:5,cells:[{cell_type:"markdown",source:["# My notebook"]},{cell_type:"code",source:["print(123)\n"]}]};
  await page.getByLabel("Import Jupyter Notebook").setInputFiles({name:"learning.ipynb",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(notebook))});
  await expect(page.getByText("1 code cell ready")).toBeVisible();
  await expect(editor).toContainText("items = 12");
  await page.getByRole("button",{name:"Import notebook code"}).click();
  await expect(editor).toContainText("print(123)");
  await expect(page.locator(".python-exercise .python-output")).toHaveCount(0);
});
