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
test('security curriculum starts with foundations and exposes security careers not ML',async({page})=>{
 await page.goto('/ru/home');await expect(page.getByRole('heading',{name:'Информационная безопасность с нуля',exact:true})).toBeVisible();
 await page.goto('/en/courses');await expect(page.getByRole('link',{name:'Security foundations'})).toBeVisible();await expect(page.getByRole('link',{name:'Linear regression'})).toHaveCount(0);
 await page.goto('/ru/paths');await expect(page.getByRole('option',{name:'SOC Analyst'})).toBeAttached();await expect(page.getByRole('option',{name:'Red Team'})).toBeAttached();await expect(page.getByRole('option',{name:'ML Engineer'})).toHaveCount(0);
});
test('intro lesson has a full case, saves evidence only after grading',async({page})=>{
 await page.goto('/ru/courses/security-foundations/security-assets');await expect(page.getByRole('heading',{name:'Активы и границы ответственности'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Разбор ситуации'})).toBeVisible();
 const section=page.getByRole('region',{name:'Разбор ситуации'});await expect(section.getByRole('button',{name:'Проверить',exact:true})).toBeDisabled();
 await section.getByLabel('Список записей и расписание занятий',{exact:true}).check();await section.getByLabel('Уточнить владельца и разрешённые действия',{exact:true}).check();await section.getByLabel('Доступ только по назначенной роли',{exact:true}).check();
 await section.getByRole('button',{name:'Проверить',exact:true}).click();await expect(section.getByRole('status')).toContainText('3 / 3');
 await page.reload();await expect(section.getByRole('status')).toContainText('3 / 3');
});
test('a subnet lesson embeds the calculator and validates boundary membership',async({page})=>{
 await page.goto('/ru/courses/network-addressing/network-cidr');
 await expect(page.getByRole('heading',{name:'Подсети и границы CIDR'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Принадлежность подсети'})).toBeVisible();
 await page.getByLabel('Адрес',{exact:true}).fill('192.0.2.63');await page.getByLabel('Подсеть',{exact:true}).fill('192.0.2.0/26');await page.getByRole('button',{name:'Вычислить'}).click();await expect(page.locator('.security-lab-result[role=status]')).toContainText('Принадлежит');
 await page.getByLabel('Адрес',{exact:true}).fill('192.0.2.64');await page.getByRole('button',{name:'Вычислить'}).click();await expect(page.locator('.security-lab-result[role=status]')).toContainText('Не принадлежит');
});
test('SOC console filters synthetic records and grades triage with evidence',async({page})=>{
 await page.goto('/ru/laboratory');await page.getByRole('button',{name:'SOC-консоль',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Журнал событий'})).toBeVisible();
 await page.getByLabel('Поиск событий').fill('finance-07');await expect(page.locator('.soc-event-row')).toHaveCount(2);await page.getByLabel('Поиск событий').fill('');
 for(const id of ['A01','A02','A07','A09','F03','C02'])await page.getByLabel(`Выбрать ${id}`,{exact:true}).check();
 await page.getByLabel('Приоритет: Отказ входа analyst-03',{exact:true}).selectOption('review');await page.getByLabel('Приоритет: Сессия finance-07',{exact:true}).selectOption('urgent');await page.getByLabel('Приоритет: Резервирование архива',{exact:true}).selectOption('routine');
 await page.getByRole('button',{name:'Проверить триаж'}).click();await expect(page.locator('.soc-grade[role=status]')).toContainText('7 / 7');
});
test('DevSecOps gate distinguishes blocked release and verified protective configuration',async({page})=>{
 await page.goto('/ru/laboratory');await page.getByRole('button',{name:'DevSecOps-лаборатория',exact:true}).click();
 await page.getByRole('combobox',{name:'Решение о выпуске',exact:true}).selectOption('block');await page.getByRole('button',{name:'Проверить выпуск'}).click();await expect(page.locator('.release-gate-result[role=status]')).toContainText('Выпуск заблокирован');
 await page.getByRole('combobox',{name:'Пользователь службы',exact:true}).selectOption('service');await page.getByRole('combobox',{name:'Публичное хранилище',exact:true}).selectOption('no');await page.getByRole('combobox',{name:'Обязательное ревью',exact:true}).selectOption('yes');await page.getByRole('combobox',{name:'Артефакт совпадает с проверенным',exact:true}).selectOption('yes');await page.getByRole('combobox',{name:'Решение о выпуске',exact:true}).selectOption('allow');await page.getByRole('button',{name:'Проверить выпуск'}).click();await expect(page.locator('.release-gate-result[role=status]')).toContainText('7 / 7');await expect(page.locator('.release-gate-result[role=status]')).toContainText('Выпуск разрешён');
});
test('AppSec lab safely preserves bound query values and literal output',async({page})=>{
 await page.goto('/ru/laboratory');await page.getByRole('button',{name:'AppSec-лаборатория',exact:true}).click();await page.getByLabel('Имя для поиска',{exact:true}).fill("O'Connor");await page.getByRole('button',{name:'Выполнить поиск'}).click();await expect(page.locator('.secure-query-result')).toContainText("O'Connor",{timeout:20000});await expect(page.locator('.secure-query-result')).toContainText('3');
 await page.getByLabel('Текст заметки',{exact:true}).fill('hello <world>');await page.getByRole('button',{name:'Проверить вывод'}).click();await expect(page.locator('.literal-output')).toHaveText('hello <world>');await expect(page.locator('.literal-output world')).toHaveCount(0);await expect(page.locator('.literal-check[role=status]')).toContainText('Текст сохранён');
});
