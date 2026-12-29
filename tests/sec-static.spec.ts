import {test,expect} from '@playwright/test';
import {catalog} from '../app/content/catalog';
test('guest static resources, bilingual public pages, SEO and API fallback are independent',async({request,page})=>{
 const status=await request.get('/api/auth/status');expect(await status.json()).toEqual({config:{available:false,recovery:false},session:null});
 expect((await request.get('/api/account/progress')).status()).toBe(503);
 expect((await request.get('/en/courses/does-not-exist')).status()).toBe(404);
 expect((await request.get('/en/courses.data')).headers()['content-type']).toBe('text/x-script');
 expect((await request.head('/runtime/pyodide/0.29.3/pyodide.asm.wasm')).headers()['content-type']).toBe('application/wasm');
 const robots=await request.get('/robots.txt');expect(robots.status()).toBe(200);expect(robots.headers()['content-type']).toContain('text/plain');expect(await robots.text()).toContain('Disallow: /api/');
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);expect(sitemap.headers()['content-type']).toContain('xml');const xml=await sitemap.text();expect(xml).toContain('/ru/courses/network-dns/dns-ttl');expect(xml).not.toContain('/ru/profile');
 await page.goto('/ru/home');await expect(page.locator('html')).toHaveAttribute('lang','ru');await page.getByRole('link',{name:'English'}).click();await expect(page.locator('html')).toHaveAttribute('lang','en');
});
test('static build executes Python and SQL locally in guest mode',async({page})=>{
 test.setTimeout(90000);const outgoing:{url:string;method:string}[]=[];page.on('request',r=>outgoing.push({url:r.url(),method:r.method()}));
 const course=catalog.find(c=>c.id==='python-foundations')!,lesson=course.lessons.find(l=>l.exercise)!;
 await page.goto('/en/courses/'+course.id+'/'+lesson.id);await page.getByRole('textbox',{name:'Python editor',exact:true}).fill(lesson.exercise!.solution);
 await page.getByRole('button',{name:'Run checks',exact:true}).click();await expect(page.getByText(lesson.exercise!.checks.length+' of '+lesson.exercise!.checks.length+' checks passed.')).toBeVisible({timeout:45000});
 const sql=catalog.find(c=>c.id==='soc-sql')!;const l=sql.lessons[0];await page.goto('/en/courses/'+sql.id+'/'+l.id);
 const task=page.locator('.sql-task').first();await task.getByRole('textbox',{name:'SQL editor'}).fill(l.sqlPractice![0].solution);
 await task.getByRole('button',{name:'Check SQL',exact:true}).click();await expect(task.getByText('Passed independently',{exact:true})).toBeVisible({timeout:20000});
 expect(outgoing.some(r=>r.url.includes('/api/')&&!['GET','HEAD'].includes(r.method))).toBe(false);
});
test('visited security lesson works offline and account endpoints never enter the SW cache',async({page,context})=>{
 test.setTimeout(60000);await page.goto('/en/courses/network-dns/dns-ttl');
 await expect(page.getByRole('heading',{name:'Caching and record lifetime'})).toBeVisible();await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await expect.poll(()=>page.evaluate(async()=>{const keys=await caches.keys();const entries=await Promise.all(keys.map(async key=>(await caches.open(key)).keys()));return entries.flat().some(req=>req.url.replace(/\/$/,'').endsWith('/en/courses/network-dns/dns-ttl'));}),{timeout:20000}).toBe(true);
 const entries=await page.evaluate(async()=>(await Promise.all((await caches.keys()).map(async key=>(await (await caches.open(key)).keys()).map(r=>r.url)))).flat());expect(entries.some(url=>url.includes('/api/'))).toBe(false);
 await context.setOffline(true);try{await page.reload();await expect(page.getByRole('heading',{name:'Caching and record lifetime'})).toBeVisible();}finally{await context.setOffline(false)}
});
