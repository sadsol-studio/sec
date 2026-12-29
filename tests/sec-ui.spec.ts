import {test,expect} from '@playwright/test';
test('SOC lab can inspect evidence, fail, retry, and complete across locale change',async({page})=>{
 await page.goto('/ru/laboratory');
 await expect(page.getByRole('heading',{name:'Лаборатория',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Разбор очереди SOC',exact:true}).click();
 await expect(page.getByText('finance-07: finance file service access',{exact:false})).toBeVisible();
 await page.getByLabel('Сброс пароля analyst-03',{exact:true}).check();
 await page.getByLabel('Инвентарь устройств и журнал сессий',{exact:true}).check();
 await page.getByLabel('Открыть карточку инцидента для проверки, сохранить записи и уведомить ответственного',{exact:true}).check();
 await page.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('2 / 3');
 await page.getByLabel('Вход finance-07 с неизвестного устройства',{exact:true}).check();
 await page.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('3 / 3');
 await page.getByRole('link',{name:'English',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Laboratory',exact:true})).toBeVisible();
 await expect(page.getByLabel('finance-07 sign-in from an unknown device',{exact:true})).toBeChecked();
});
test('lab workspace fits mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/ru/laboratory');
 await expect(page.getByRole('heading',{name:'Лаборатория',exact:true})).toBeVisible();
 const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);expect(fits).toBe(true);
});
test('network exercise allows required paths and rejects prohibited ones',async({page})=>{
 await page.goto('/ru/laboratory');await page.getByRole('button',{name:'Сетевая лаборатория',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Сегментация сети'})).toBeVisible();
 await page.getByRole('button',{name:'Проверить правила',exact:true}).click();await expect(page.getByRole('status')).toContainText('3 / 6');
 await page.getByLabel('Офис → Приложение · HTTPS',{exact:true}).check();
 await page.getByLabel('Приложение → База данных · SQL',{exact:true}).check();
 await page.getByLabel('Администрирование → Приложение · Maintenance',{exact:true}).check();
 await page.getByRole('button',{name:'Проверить правила',exact:true}).click();await expect(page.getByRole('status')).toContainText('6 / 6');
});
