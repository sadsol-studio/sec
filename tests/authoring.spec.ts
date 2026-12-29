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
  await expect(page.getByRole("textbox", { name: "Python editor", exact: true })).toContainText("items = 12");
  await page.getByRole("button", { name: "Run example", exact: true }).first().click();
  await expect(page.getByTestId("example-output").first()).toContainText("2", {timeout:25000});
  await expect(page.getByTestId("example-output").first()).toContainText("Hello");
  await expect(page.getByRole("textbox", { name: "Python editor", exact: true })).toContainText("items = 12");
  const example=page.locator(".lesson-code-example").first();
  await example.getByRole("button",{name:"Edit example"}).click();
  await example.getByRole("textbox",{name:"Example code"}).fill("print(5)\nprint(\"My experiment\")");
  await example.getByRole("button",{name:"Run example"}).click();
  await expect(example.getByTestId("example-output")).toContainText("My experiment",{timeout:25000});
  await example.getByRole("button",{name:"Reset example"}).click();
  await expect(example.getByRole("textbox",{name:"Example code"})).toHaveValue('print(2)\nprint("Hello")\n');
  await expect(page.getByRole("textbox",{name:"Python editor",exact:true})).toContainText("items = 12");
});

test("notebook has one title and no decorative workspace labels",async({page})=>{
 await page.goto("/ru/notebook");
 await expect(page.getByRole("heading",{name:"Ноутбук Python",exact:true})).toHaveCount(1);
 await expect(page.getByText("Интерактивное рабочее пространство",{exact:true})).toHaveCount(0);
 await expect(page.getByText("Локальное выполнение",{exact:true})).toHaveCount(0);
 await expect(page.getByText("Как выполняются ячейки",{exact:true})).toBeVisible();
});

test("SQL and terminal practice have no decorative technical introduction",async({page})=>{
 await page.goto("/ru/courses/sql-data/sql-data-schema");
 await expect(page.getByRole("heading",{name:"Практикум SQL",exact:true})).toBeVisible();
 await expect(page.getByText(/Пишите настоящие SQL-запросы|Все вычисления происходят в браузере/)).toHaveCount(0);
 await page.goto("/ru/courses/developer-tools/developer-tools-shell");
 await expect(page.getByRole("region",{name:"Практика в симуляторе терминала"})).toBeVisible();
 await expect(page.getByText("Учебный симулятор в браузере",{exact:true})).toHaveCount(0);
 await page.goto("/ru/laboratory");
 await expect(page.getByText("Эксперименты с моделями непосредственно на вашем устройстве.",{exact:true})).toHaveCount(0);
});

test("profile and course do not repeat explanatory UI filler",async({page})=>{
 await page.goto("/ru/profile");
 await expect(page.getByText("Статистика обучения",{exact:true})).toBeVisible();
 await expect(page.getByText(/Время учитывается приблизительно|фоновая вкладка и длительное бездействие/)).toHaveCount(0);
 await page.goto("/en/courses/python-foundations");
 await expect(page.getByRole("heading",{name:"Python foundations",exact:true})).toHaveCount(1);
});
