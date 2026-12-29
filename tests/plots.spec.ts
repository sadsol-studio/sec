import {expect,test} from "@playwright/test";
test("Python returns real line, bar and histogram data to the browser", async({page})=>{
  test.setTimeout(45000);
  await page.goto("/en/courses/python-foundations/python-variables");
  await page.getByRole("textbox",{name:"Python editor", exact: true}).fill('plot([(0, 9), (1, 4), (2, 1)], kind="line", title="Loss curve", xlabel="Step", ylabel="Loss")\nplot([(1, 3), (2, 5)], kind="bar", title="Counts")\nhistogram([0, 0.4, 1.8, 2], bins=2, title="Distribution")');
  await page.locator("[aria-labelledby=python-exercise-heading]").getByRole("button",{name:"Run code",exact:true}).click();
  await expect(page.getByRole("img",{name:"Loss curve"})).toBeVisible({timeout:25000});
  await expect(page.getByRole("img",{name:"Counts"})).toBeVisible();
  await expect(page.getByRole("img",{name:"Distribution"})).toBeVisible();
  const tables=page.locator(".python-plot");
  await expect(tables).toHaveCount(3);
  await tables.first().getByText("Data points").click();
  await expect(tables.first().getByRole("row").last()).toContainText("1");
});

test("free data laboratory imports a local CSV and runs a plot on its rows",async({page})=>{
  test.setTimeout(45000);
  await page.goto("/en/data-lab");
  await expect(page.getByRole("heading",{name:"Data laboratory"})).toBeVisible({timeout:6000});
  await expect(page.getByLabel("Load your CSV")).toBeEnabled();
  await page.getByLabel("Load your CSV").setInputFiles({name:"points.csv",mimeType:"text/csv",buffer:Buffer.from("x,y\n1,5\n2,9\n")});
  await expect(page.getByText("points.csv")).toBeVisible();
  await page.getByRole("button",{name:"Run experiment"}).click();
  await expect(page.getByRole("img",{name:"Measurements"})).toBeVisible({timeout:25000});
  await page.getByText("Data points").click();
  await expect(page.getByRole("row").last()).toContainText("9");
});
