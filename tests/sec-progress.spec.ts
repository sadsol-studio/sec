import { expect, test } from "@playwright/test";

const lesson = "/en/courses/digital-foundations/digital-bits";

test("guest data transfers to a fresh browser with lesson notes", async ({ page, browser, baseURL }) => {
  await page.goto(lesson);
  await page.getByRole("button", { name: "Mark lesson complete" }).click({ timeout: 6000 });
  await page.getByRole("textbox", { name: "New note" }).fill("A byte contains eight bits.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("A byte contains eight bits.")).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  const [backup] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export progress" }).click(),
  ]);
  expect(backup.suggestedFilename()).toBe("sadsol-sec-progress.json");

  const receiver = await browser.newContext({ baseURL });
  try {
    const device = await receiver.newPage();
    await device.goto("/en/settings");
    const fileInput = device.getByLabel("Import a progress file");
    await expect(fileInput).toBeEnabled();
    await fileInput.setInputFiles(await backup.path());
    await expect(device.getByText("Ready to import", { exact: false })).toBeVisible();
    await device.getByRole("button", { name: "Import progress" }).click();
    await expect(device.getByRole("status").filter({ hasText: "Progress imported." })).toBeVisible();
    await device.goto(lesson);
    await expect(device.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
    await expect(device.getByText("A byte contains eight bits.")).toBeVisible();
  } finally {
    await receiver.close();
  }
});

test("legacy guest progress survives migration into the browser database", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("legacy-fixture")) {
      localStorage.setItem("sadsol.sec.progress.v1", JSON.stringify({
        completed: ["digital-bits"], passed: [], lastLesson: null,
      }));
      sessionStorage.setItem("legacy-fixture", "1");
    }
  });
  await page.goto(lesson);
  await expect(page.getByRole("button",{name:"Mark as incomplete"})).toBeVisible({timeout:45000});
  expect(await page.evaluate(() => localStorage.getItem("sadsol.sec.progress.v1"))).toBeNull();
  await page.reload();
  await expect(page.getByRole("button",{name:"Mark as incomplete"})).toBeVisible({timeout:45000});
});

test("an invalid progress file leaves existing data untouched", async ({ page }) => {
  await page.goto(lesson);
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Import a progress file").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"formatVersion":999}'),
  });
  await expect(page.getByRole("alert")).toContainText("This file is not a supported progress backup.");
  await expect(page.getByRole("button", { name: "Import progress" })).toHaveCount(0);
  await page.goto(lesson);
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
});

test("parallel guest edits are reflected across tabs", async ({ page, context }) => {
  const other = await context.newPage();
  await Promise.all([page.goto(lesson), other.goto("/en/courses/digital-foundations/digital-hardware")]);
  await Promise.all([page, other].map((tab) => tab.getByRole("button", { name: "Mark lesson complete" }).click()));
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByText("2 of 5 lessons complete")).toBeVisible();
});

test("import preserves both versions of a changed note", async ({ page }) => {
  await page.goto(lesson);
  await page.getByRole("textbox", { name: "New note" }).fill("Original note");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Original note", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();

  const [backup] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export progress" }).click(),
  ]);
  await page.goto(lesson);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("textbox", { name: "Edit note" }).fill("Revised note");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Revised note", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Settings" }).click();
  const fileInput = page.getByLabel("Import a progress file");
  await expect(fileInput).toBeEnabled();
  await fileInput.setInputFiles(await backup.path());
  await page.getByRole("button", { name: "Import progress" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Progress imported." })).toBeVisible();
  await page.goto(lesson);

  await expect(page.getByText("Original note", { exact: true })).toBeVisible();
  await expect(page.getByText("Revised note", { exact: true })).toBeVisible();

  await page.getByText("Revised note", { exact: true }).locator("..").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Revised note", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Original note", { exact: true })).toBeVisible();
});

test("clearing guest data requires confirmation and preserves preferences", async ({ page }) => {
  await page.goto(lesson);
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
  await page.evaluate(()=>{localStorage.setItem("sadsol.sec.professional.v1:guest","{}");localStorage.setItem("sadsol.sec.professional.v1:another-account","{}")});
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await page.getByRole("button", { name: "Clear learning data", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Clear learning data?" });
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(confirmation).not.toBeVisible();

  await page.goto(lesson);
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Clear learning data", exact: true }).click();
  await confirmation.getByRole("button", { name: "Clear data", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Learning data cleared.");
  expect(await page.evaluate(()=>localStorage.getItem("sadsol.sec.professional.v1:guest"))).toBeNull();
  expect(await page.evaluate(()=>localStorage.getItem("sadsol.sec.professional.v1:another-account"))).toBe("{}");
  await page.goto(lesson);
  await expect(page.getByRole("button", { name: "Mark lesson complete" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});


test("sec never migrates or clears a colocated ML guest record", async ({page})=>{
  const foreign=JSON.stringify({completed:["from-data-to-prediction"],passed:[],lastLesson:null});
  await page.addInitScript(value=>{localStorage.setItem("sadsol.ml.progress.v1",value)},foreign);
  await page.goto(lesson);
  await expect(page.getByRole("button",{name:"Mark lesson complete"})).toBeVisible();
  await page.getByRole("button",{name:"Mark lesson complete"}).click();
  expect(await page.evaluate(()=>localStorage.getItem("sadsol.ml.progress.v1"))).toBe(foreign);
});
test("exported progress preserves a written assignment without adding an independent pass",async({page,browser,baseURL})=>{
 const route="/en/courses/grc-risk-management/grc-risk-register";
 await page.goto(route);const exercise=page.locator(".written-practice");
 await exercise.getByRole("textbox",{name:"Your solution"}).fill("R1: 9; R2: 2; R3: unknown.");
 await exercise.getByRole("button",{name:"Save draft"}).click();await expect(exercise.getByRole("status")).toContainText("Saved");
 await page.goto("/en/settings");
 const [backup]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Export progress"}).click()]);
 const receiver=await browser.newContext({baseURL});
 try{
  const target=await receiver.newPage();await target.goto("/en/settings");
  await target.getByLabel("Import a progress file").setInputFiles(await backup.path());
  await target.getByRole("button",{name:"Import progress"}).click();
  await expect(target.getByRole("status").filter({hasText:"Progress imported."})).toBeVisible();
  await target.goto(route);await expect(target.locator(".written-practice").getByRole("textbox",{name:"Your solution"})).toHaveValue("R1: 9; R2: 2; R3: unknown.");
  await expect(target.locator(".written-practice")).not.toContainText("Passed independently");
 }finally{await receiver.close()}
});
