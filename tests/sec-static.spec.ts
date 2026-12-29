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
test('static professional labs are available for all careers and perform local work without API mutation',async({page,request})=>{
 const r=await request.get('/ru/career-labs');expect(r.status()).toBe(200);
 const outgoing:{url:string;method:string}[]=[];page.on('request',req=>outgoing.push({url:req.url(),method:req.method()}));
 await page.goto('/ru/career-labs?role=network-security');
 const selector=page.getByRole('combobox',{name:'Профессия',exact:true});await expect(selector).toHaveValue('network-security',{timeout:20000});await expect(selector.locator('option')).toHaveCount(21);
 await page.getByRole('button',{name:'Сегментация сети',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Сегментация сети',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Проверить правила',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('3 / 6');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'CSV ↓',exact:true}).click();expect((await download).suggestedFilename()).toBe('network-segmentation-acceptance-evidence.csv');
 expect(outgoing.some(req=>req.url.includes('/api/')&&!['GET','HEAD'].includes(req.method))).toBe(false);
});
test('static build loads independent applied exercises and checks them locally',async({page})=>{
 test.setTimeout(60000);
 const outgoing:{url:string;method:string}[]=[];
 page.on('request',req=>outgoing.push({url:req.url(),method:req.method()}));
 await page.goto('/ru/courses/python-foundations/python-variables');
 await expect(page.locator('.lesson-plan-header')).toContainText('5 задач');
 const task=page.locator('.applied-task').filter({hasText:'Расчёт свободного объёма'});
 await expect(task).toBeVisible({timeout:20000});
 await task.locator('summary').click();
 const fields=task.locator('.applied-input input');
 await fields.nth(0).fill('465');await fields.nth(1).fill('175');
 await task.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(task.getByRole('status')).toContainText('2/2');
 expect(outgoing.some(req=>req.url.includes('/api/')&&!['GET','HEAD'].includes(req.method))).toBe(false);
});
test('static advanced career scenario supports stage verification and separate evidence work',async({page})=>{
 test.setTimeout(60000);
 const outgoing:{url:string;method:string}[]=[];page.on('request',req=>outgoing.push({url:req.url(),method:req.method()}));
 await page.goto('/ru/career-labs?role=network-security&lab=network-migration-evidence');
 const cards=page.locator('.professional-scenario-card');await expect(cards).toHaveCount(3,{timeout:20000});
 await expect(cards.nth(2)).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.professional-stage')).toHaveCount(4);
 await page.getByRole('button',{name:'☆ Отметить',exact:true}).click();
 await expect(page.getByRole('button',{name:'★ Убрать отметку',exact:true})).toBeVisible();
 const stage=page.locator('.professional-stage').first();
 await stage.getByRole('button',{name:'Проверить этап',exact:true}).click();
 await expect(stage.locator('.professional-stage-score')).toContainText('0/');
 await expect(page.getByText(/FLAG\{/)).toHaveCount(0);
 await cards.nth(1).click();await expect(cards.nth(1)).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:'☆ Отметить',exact:true})).toBeVisible();
 expect(outgoing.some(req=>req.url.includes('/api/')&&!['GET','HEAD'].includes(req.method))).toBe(false);
});
