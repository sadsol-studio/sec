import { expect, test } from "@playwright/test";
test("visited public lesson reloads offline and no account API cached", async ({ page, context }) => {
  test.skip(process.env.SADSOL_PRODUCTION_TEST !== "1", "Requires production service worker");
  test.setTimeout(60000);
  await page.goto("/en/courses/python-foundations/python-variables");
  await expect(page.getByRole("heading",{name:"Your first Python program: variables and arithmetic"})).toBeVisible();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await expect.poll(()=>page.evaluate(async()=> {
    const keys = await caches.keys();
    const entries = await Promise.all(keys.map(async key=>(await caches.open(key)).keys()));
    return entries.flat().some(request=>request.url.replace(/\/$/,"").endsWith("/en/courses/python-foundations/python-variables"));
  }),{timeout:15000}).toBe(true);
  const entries = await page.evaluate(async()=> (await Promise.all((await caches.keys()).map(async key=>(await (await caches.open(key)).keys()).map(r=>r.url)))).flat());
  expect(entries.some(url=>url.includes("/api/"))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading",{name:"Your first Python program: variables and arithmetic"})).toBeVisible();
  await expect(page.getByText(/Offline: saved lessons/)).toBeVisible();
  await context.setOffline(false);
});
