import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { executionPlan, notebookDocument, notebookStorageKey, type NotebookCell } from "../app/practice/notebook-lab-model";

test("execution plan preserves ordered code-cell boundaries and omits Markdown", () => {
  const cells: NotebookCell[]=[
    {id:"doc",kind:"markdown",source:"print('not Python code')"},
    {id:"first",kind:"code",source:"n=2"},
    {id:"second",kind:"code",source:"print(n*3)"},
  ];
  const prefix=executionPlan(cells,1);
  expect(prefix.count).toBe(1);
  expect(prefix.code).toContain("<notebook cell 2>");
  expect(prefix.code).not.toContain("print(n*3)");
  expect(prefix.code).not.toContain("not Python code");
  expect(executionPlan(cells).code).toContain("<notebook cell 3>");
  const doc=notebookDocument(cells);
  expect(doc.cells.map(c=>c.cell_type)).toEqual(["markdown","code","code"]);
  expect(doc.cells[1]).toMatchObject({source:"n=2",execution_count:null,outputs:[]});
});
test("notebook executes a prefix, compares two real experiments, and saves history locally",async({page})=>{
  test.setTimeout(100000);
  await page.goto("/en/notebook");
  const editor=page.getByRole("textbox",{name:"Python cell 2"});
  await expect(editor).toBeVisible({timeout:10000});
  await page.getByLabel("Experiment name (optional)").fill("prefix run");
  await page.getByLabel("Parameters and observations (optional)").fill("learning rate 0.1");
  await page.getByRole("article",{name:"Cell 3",exact:true}).getByRole("button",{name:"Run through here"}).click();
  const result=page.locator(".notebook-results");
  await expect(result.locator(".notebook-output")).toContainText("Final weight:",{timeout:30000});
  await expect(result.getByRole("img",{name:"Training loss"})).toHaveCount(0);

  await page.getByLabel("Experiment name (optional)").fill("slow learning");
  await page.getByRole("button",{name:"Run all cells",exact:true}).click();
  await expect(result.getByRole("img",{name:"Training loss"})).toBeVisible({timeout:30000});
  const before=await result.locator(".notebook-output").textContent();
  await editor.fill("learning_rate = 0.2\nsteps = 15\ninitial_weight = 8.0\ntarget = 2.0");
  await page.getByLabel("Experiment name (optional)").fill("fast learning");
  await page.getByLabel("Parameters and observations (optional)").fill("learning rate 0.2");
  await page.getByRole("button",{name:"Run all cells",exact:true}).click();
  await expect(result.getByRole("heading",{name:"fast learning"})).toBeVisible({timeout:30000});
  expect(await result.locator(".notebook-output").textContent()).not.toBe(before);
  await expect(page.getByRole("img",{name:"Charts on shared axes"})).toBeVisible();
  await expect(page.locator(".notebook-compare-grid").getByText("learning rate 0.2")).toBeVisible();
  await expect(page.locator(".notebook-history-list > li")).toHaveCount(3);
  await page.reload();
  await expect(page.locator(".notebook-history-list > li")).toHaveCount(3);
  await expect(page.getByRole("textbox",{name:"Python cell 2"})).toContainText("learning_rate = 0.2");
  await expect(page.getByRole("img",{name:"Charts on shared axes"})).toBeVisible();
});
test("notebook imports explicit source only, never executes until run, exports separate cells, and cancels execution",async({page})=>{
  test.setTimeout(80000);
  await page.goto("/en/notebook");
  const notebook={nbformat:4,nbformat_minor:5,cells:[
    {cell_type:"markdown",source:["# Imported notebook"]},
    {cell_type:"code",source:["n=7\n"],outputs:[{output_type:"display_data",data:{"text/html":"<b>untrusted output</b>"}}]},
    {cell_type:"code",source:["print(n*6)\n"]},
  ]};
  await page.getByLabel("Import notebook file").setInputFiles({name:"fixture.ipynb",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(notebook))});
  await expect(page.getByText("3 cells ready to import",{exact:false})).toBeVisible();
  await expect(page.getByRole("textbox",{name:"Python cell 2"})).toContainText("learning_rate");
  await page.getByRole("button",{name:"Import and replace cells"}).click();
  await expect(page.getByRole("textbox",{name:"Markdown cell 1"})).toHaveValue("# Imported notebook");
  await expect(page.locator(".notebook-results .python-output")).toHaveCount(0);
  await expect(page.getByText("untrusted output")).toHaveCount(0);
  await page.getByRole("button",{name:"Run all cells"}).click();
  await expect(page.locator(".notebook-results .python-output")).toContainText("42",{timeout:30000});
  const event=page.waitForEvent("download");
  await page.getByRole("button",{name:"Export .ipynb"}).click();
  const download=await event;
  const path=await download.path();
  expect(path).toBeTruthy();
  const exported=JSON.parse(await readFile(path!,"utf8"));
  expect(exported.cells.map((c:{cell_type:string})=>c.cell_type)).toEqual(["markdown","code","code"]);
  expect(exported.cells[2]).toMatchObject({source:"print(n*6)\n",outputs:[],execution_count:null});

  await page.getByRole("textbox",{name:"Python cell 3"}).fill("while True:\n    pass");
  await page.getByRole("button",{name:"Run all cells"}).click();
  await page.getByRole("button",{name:"Stop",exact:true}).click();
  await expect(page.locator(".notebook-status")).toContainText("Stopped");
  await expect(page.locator(".notebook-history-list > li")).toHaveCount(1);
  await page.getByRole("textbox",{name:"Python cell 3"}).fill("print(n+1)");
  await page.getByRole("button",{name:"Run all cells"}).click();
  await expect(page.locator(".notebook-results .python-output")).toContainText("8",{timeout:30000});
});

test("notebook local storage keys isolate guests and account IDs",()=>{
  expect(notebookStorageKey()).not.toBe(notebookStorageKey("guest"));
  expect(notebookStorageKey("first")).not.toBe(notebookStorageKey("second"));
  expect(notebookStorageKey("account:a")).not.toBe(notebookStorageKey("a"));
});

test("guest and signed-in account notebook drafts are isolated on one browser",async({page})=>{
  test.setTimeout(45000);
  const email=`notebook-${crypto.randomUUID()}@example.test`;
  const password="local-only notebook passphrase";
  await page.goto("/en/notebook");
  await page.getByRole("textbox",{name:"Python cell 2"}).fill("guest_only = 12");
  await page.goto("/en/account");
  await page.getByRole("button",{name:"Create an account"}).click();
  await page.getByLabel("Name",{exact:true}).fill("Notebook local test");
  await page.getByLabel("Email",{exact:true}).fill(email);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Register"}).click();
  await expect(page.getByRole("button",{name:"Sign out"})).toBeVisible();
  await page.goto("/en/notebook");
  const editor=page.getByRole("textbox",{name:"Python cell 2"});
  await expect(editor).toContainText("learning_rate");
  await editor.fill("account_only = 21");
  await page.goto("/en/account");
  await page.getByRole("button",{name:"Sign out"}).click();
  await expect(page.getByRole("button",{name:"Sign in",exact:true})).toBeVisible();
  await page.goto("/en/notebook");
  await expect(page.getByRole("textbox",{name:"Python cell 2"})).toContainText("guest_only = 12");
});
