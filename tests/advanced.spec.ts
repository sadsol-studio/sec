import { expect, test } from "@playwright/test";

test("all ten interactive experiments mount in their matching lessons", async ({page})=>{
  test.setTimeout(90000);
  const examples=[
    ["optimization","optimization-gd"],
    ["linear-algebra","linear-algebra-vectors"],
    ["probability","probability-distribution-families"],
    ["ml-foundations","ml-foundations-classification"],
    ["nlp-transformers","nlp-transformers-attention"],
    ["vision-classification","vision-classification-conv"],
    ["audio-signal-processing","audio-signal-processing-sampling"],
    ["time-series-foundations","time-series-foundations-baseline"],
    ["recommendation-foundations","recommendation-foundations-similarity"],
    ["rl-tabular","rl-tabular-value-iteration"],
  ];
  for (const [course,lesson] of examples) {
    await page.goto(`/en/courses/${course}/${lesson}`);
    const viz=page.locator("#interactive-experiment");
    await expect(viz).toBeVisible();
    await expect(viz.getByRole("group",{name:"Experiment controls and results"})).toBeEnabled();
    await expect(viz.locator(".lv-results")).toBeVisible();
  }
});

test("gradient descent displays mathematically updated results", async({page})=>{
  await page.goto("/en/courses/optimization/optimization-gd");
  const viz=page.locator("#interactive-experiment");
  const rate=viz.getByRole("slider",{name:/Learning rate/});
  await expect(rate).toBeEnabled();
  await rate.fill("0.5");
  await expect(viz.getByLabel(/Quadratic loss; final weight 0/)).toBeVisible();
  await expect(viz.locator(".lv-results")).toContainText("Convergence factor");
});

test("local AI does not contact model hosts before consent", async({page})=>{
  const external: string[]=[];
  page.on("request",req=>{if(/huggingface\.co|jsdelivr\.net/.test(req.url())) external.push(req.url())});
  await page.goto("/ru/laboratory");
  await expect(page.getByRole("heading",{name:"AI-лаборатория",exact:true})).toBeVisible();
  await page.getByRole("combobox",{name:"Инструмент",exact:true}).selectOption("ru-en");
  await page.getByRole("textbox").fill("Что такое градиент?");
  await expect(page.getByRole("button",{name:"Выполнить локально"})).toBeDisabled();
  expect(external).toEqual([]);
  await page.getByRole("combobox",{name:"Инструмент",exact:true}).selectOption("tts");
  await expect(page.getByText(/Используются только голоса/)).toBeVisible();
  expect(external).toEqual([]);
});
