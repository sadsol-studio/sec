import { expect,test } from "@playwright/test";
import { challenges, challengeStarter, buildChallengeCode,parseChallengeResult,CHALLENGE_RESULT_PREFIX } from "../app/content/challenge-content";
const regression=`def make_predictions(train_x, train_y, test_x):
    from statistics import mean, pstdev
    means=[mean(row[j] for row in train_x) for j in range(len(train_x[0]))]
    scales=[pstdev(row[j] for row in train_x) or 1 for j in range(len(means))]
    def normalize(row):
        return [(v-m)/s for v,m,s in zip(row,means,scales)]
    X=[normalize(row) for row in train_x]
    weights=[0]*len(means)
    bias=mean(train_y)
    for _ in range(300):
        residuals=[sum(a*b for a,b in zip(weights,row))+bias-y for row,y in zip(X,train_y)]
        bias-=.03*mean(residuals)
        weights=[w-.03*mean(e*row[j] for e,row in zip(residuals,X)) for j,w in enumerate(weights)]
    return [sum(a*b for a,b in zip(weights,normalize(row)))+bias for row in test_x]
`;
test("bundled challenges provide independent train/test splits and bounded evaluators",()=>{
  expect(challenges.length).toBeGreaterThanOrEqual(6);
  expect(challenges.some(c=>!c.source.synthetic)).toBe(true);
  expect(challenges.some(c=>c.split==="chronological")).toBeTruthy();
  for(const c of challenges){
    expect(c.train.length).toBeGreaterThan(c.test.length);
    expect(c.train.every(row=>row.length===c.features.length+1)).toBeTruthy();
    expect(c.test.every(row=>row.length===c.features.length+1)).toBeTruthy();
    expect(buildChallengeCode(c,challengeStarter(c,"en")).length).toBeLessThan(16000);
    expect(c.source.synthetic || c.source.license==="CC BY 4.0").toBeTruthy();
  }
  expect(parseChallengeResult(CHALLENGE_RESULT_PREFIX+'{"score":1}')).toBeNull();
});
test("real browser Python evaluates baseline, improves a trained model and preserves local draft/report",async({page})=>{
  test.setTimeout(90000);
  await page.goto("/en/challenges");
  await expect(page.getByRole("heading",{name:"From data to your own model"})).toBeVisible();
  await page.getByRole("button",{name:"Evaluate on test"}).click();
  await expect(page.getByTestId("challenge-score-value")).toHaveText(challenges[0].baseline.toFixed(3),{timeout:25000});
  await page.getByRole("textbox",{name:"Challenge editor"}).fill(regression);
  await expect(page.getByText("Code has changed: this score belongs to the previous draft.")).toBeVisible();
  await page.getByRole("button",{name:"Evaluate on test"}).click();
  await expect(page.getByText("Better than baseline. Learning target met.")).toBeVisible({timeout:25000});
  await page.getByRole("textbox",{name:"My report"}).fill("Fitted standardized linear regression. MAE improved; simulated data only.");
  await page.getByRole("button",{name:/Identify grape cultivar/}).click();
  await expect(page.getByRole("heading",{name:"Identify grape cultivar"})).toBeVisible();
  await page.getByRole("button",{name:/Estimate monthly rent/}).click();
  await expect(page.getByRole("textbox",{name:"Challenge editor"})).toContainText("weights");
  await expect(page.getByRole("textbox",{name:"My report"})).toHaveValue(/linear regression/);
  await page.reload();
  await expect(page.getByRole("textbox",{name:"Challenge editor"})).toContainText("weights");
  await expect(page.getByRole("textbox",{name:"My report"})).toHaveValue(/simulated data/);
});
