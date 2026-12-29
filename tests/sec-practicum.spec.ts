import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {courseSchema} from '../app/content/course-schema';
const course=courseSchema.parse(JSON.parse(readFileSync('content/courses/security-foundations.json','utf8')));
const lesson=course.lessons.find(l=>l.kind==='practicum')!;
test('a two-hour individual case exports evidence, grades scenario decisions and restores work',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ru/courses/'+course.id+'/'+lesson.id);
 const panel=page.locator('.case-practice');
 await expect(panel).toBeVisible({timeout:90000});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await expect(page.getByText('План практикума',{exact:true})).toBeVisible();
 const download=page.waitForEvent('download');
 await panel.getByRole('button',{name:'Скачать материалы'}).click();
 const downloaded=await download;
 const path=await downloaded.path();expect(path).toBeTruthy();
 const data=JSON.parse(readFileSync(path!,'utf8'));
 expect(data.artifacts.length).toBe(lesson.casePractice!.artifacts.length);
 expect(data.questions.every((q:Record<string,unknown>)=>!('correct' in q)&&!('explanation' in q))).toBe(true);
 for(const [index,step] of lesson.casePractice!.steps.entries()){
  const choice=step.choices.find(c=>c.id===step.correct)!;
  await panel.locator('fieldset').nth(index).getByText(choice.label.ru,{exact:true}).click();
 }
 await panel.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(panel.getByRole('status')).toContainText('Сценарий выполнен');
 await page.reload();
 await expect(panel.getByRole('status')).toContainText('Сценарий выполнен',{timeout:45000});
});
test('project stage checklist persists without marking the project as completed',async({page})=>{
 await page.goto('/ru/projects/'+course.id+'/'+course.project!.id);
 const panel=page.locator('.project-workflow');
 const first=panel.getByRole('checkbox').first();
 await expect(first).toBeEnabled({timeout:45000});
 await first.check();
 await expect(panel.locator('.project-workflow-status strong')).toHaveText('1/'+course.project!.steps.length);
 await expect(first).toBeEnabled({timeout:15000});
 await page.reload();
 await expect(first).toBeChecked({timeout:45000});
});
