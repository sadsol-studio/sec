import {expect,test} from "@playwright/test";
test("private static assets run isolated sample without a cross-origin runtime request",async({page,request})=>{
 test.skip(process.env.SADSOL_STATIC_TEST_PRIVATE_ASSETS!=="1","Requires the private static asset emulation");
 test.setTimeout(60000);
 const asset="/runtime/pyodide/0.29.3/pyodide-lock.json";
 expect((await request.get(asset,{headers:{Origin:"null"}})).status()).toBe(403);
 expect((await request.get(asset)).status()).toBe(200);
 const requests:string[]=[];
 page.on("request",r=>{if(r.url().includes("/runtime/pyodide/")) requests.push(r.url());});
 await page.goto("/en/courses/python-foundations/python-variables");
 await page.getByRole("button",{name:"Run example",exact:true}).first().click();
 await expect(page.getByTestId("example-output").first()).toContainText("Hello",{timeout:30000});
 expect(new Set(requests.map(x=>new URL(x).pathname)).size).toBe(5);
 expect(requests.every(x=>new URL(x).origin===new URL(page.url()).origin)).toBe(true);
});
