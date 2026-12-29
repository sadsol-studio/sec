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
test('transport lesson lets a learner change loss, predict and verify both models',async({page})=>{
 await page.goto('/ru/courses/network-transport/transport-reliability');
 await expect(page.getByRole('heading',{name:'Потеря и доставка данных',exact:true})).toBeVisible();
 await page.getByLabel('Какие номера получит адресат?').fill('1,3');await page.getByLabel('Количество повторов').fill('0');
 await page.getByRole('button',{name:'Проверить прогноз'}).click();await expect(page.locator('.transport-exercise [role=status]')).toContainText('Сравните прогноз');
 await page.getByLabel('Модель доставки').selectOption('datagram');
 await page.getByLabel('Какие номера получит адресат?').fill('1,3');await page.getByLabel('Количество повторов').fill('0');
 await page.getByRole('button',{name:'Проверить прогноз'}).click();await expect(page.locator('.transport-exercise [role=status]')).toContainText('Прогноз верен');
});
test('Linux lesson includes a working local terminal report exercise',async({page})=>{
 await page.goto('/ru/courses/linux-foundations/linux-log-filter');
 const command=page.getByLabel('Команда терминала',{exact:true});await expect(command).toBeVisible();
 for(const line of ['cat events.log','grep "^denied " events.log > denied.log','cat denied.log | wc -l > count.txt','cat count.txt']){
  await command.fill(line);await command.press('Enter');
 }
 await expect(page.locator('.terminal-pill')).toHaveText('4/4 целей');
 await expect(page.getByRole('log',{name:'Вывод терминала'})).toContainText('denied guest-02 finance');
});
test('certificate lesson distinguishes name mismatch from trust and validity',async({page})=>{
 await page.goto('/ru/courses/network-http-tls/tls-certificate');
 await expect(page.getByRole('heading',{name:'Проверка сертификата',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Запись 2',exact:true}).click();
 await page.getByLabel('Имя узла не совпадает',{exact:true}).check();
 await page.getByLabel('Решение',{exact:true}).selectOption('stop');
 await page.getByRole('button',{name:'Проверить решение',exact:true}).click();
 await expect(page.locator('.tls-review [role=status]')).toContainText('Верно');
});
test('SOC SQL executes a real local query and validates original evidence',async({page})=>{
 await page.goto('/en/courses/soc-sql/soc-sql-filter');
 const task=page.locator('.sql-task').first();await expect(task).toBeVisible();
 await task.getByRole('textbox',{name:'SQL editor'}).fill("SELECT id,actor FROM events WHERE source='auth' AND outcome='denied' ORDER BY id;");
 await task.getByRole('button',{name:'Check SQL',exact:true}).click();
 await expect(task.getByText('Passed independently',{exact:true})).toBeVisible({timeout:20000});
});
test('access matrix requires least privilege and rejects surplus permissions',async({page})=>{
 await page.goto('/ru/courses/identity-access/identity-rbac');
 const matrix=page.locator('.access-matrix');await expect(matrix).toBeVisible();
 await matrix.getByRole('button',{name:'Проверить доступ'}).click();await expect(matrix.getByRole('status')).toContainText('7 / 12');
 for(const name of ['Ученик: Чтение','Редактор: Чтение','Редактор: Черновик','Редактор: Публикация','Оператор: Аккаунты']) await matrix.getByLabel(name,{exact:true}).check();
 await matrix.getByRole('button',{name:'Проверить доступ'}).click();await expect(matrix.getByRole('status')).toContainText('12 / 12');
 await matrix.getByLabel('Ученик: Публикация',{exact:true}).check();
 await matrix.getByRole('button',{name:'Проверить доступ'}).click();await expect(matrix.getByRole('status')).toContainText('11 / 12');
});
test('detection-quality lab grades choice from reviewed confusion matrices and changing cost',async({page})=>{
 await page.goto('/ru/courses/soc-detection-quality/detection-cost');
 const lab=page.locator('.detection-quality');await expect(lab).toBeVisible();
 await lab.getByLabel('C · Сбалансированный',{exact:true}).check();
 await lab.getByRole('button',{name:'Сравнить варианты'}).click();
 await expect(lab.getByRole('status')).toContainText('Верно');
 await expect(lab.getByRole('status')).toContainText('2.');
 await lab.getByLabel('B · Узкий',{exact:true}).check();
 await lab.getByRole('button',{name:'Сравнить варианты'}).click();
 await expect(lab.getByRole('status')).toContainText('Посмотрите');
});
test('beginner byte lab checks four independent values and fits a phone',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/ru/courses/digital-foundations/digital-bits');
 const lab=page.locator('.byte-model');await expect(lab.getByRole('heading',{name:'Двоичная запись'})).toBeVisible();
 await lab.getByRole('button',{name:'Проверить',exact:true}).click();await expect(lab.getByRole('status')).toContainText('Сложите веса');
 for(const number of [13,32,173,200]){
  for(const w of [128,64,32,16,8,4,2,1]){
   const b=lab.getByRole('button',{name:'Разряд '+w,exact:true});
   if((await b.getAttribute('aria-pressed')==='true')!==Boolean(number&w))await b.click();
  }
  await lab.getByRole('button',{name:'Проверить',exact:true}).click();await expect(lab.getByRole('status')).toContainText('Верно!');
 }
 await expect(lab).toContainText('Все четыре числа собраны.');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('incident recovery case refuses an unverified mandatory check',async({page})=>{
 await page.goto('/ru/courses/soc-incident-response/incident-recovery');
 await expect(page.getByRole('heading',{name:'Восстановление и критерии допуска',exact:true})).toBeVisible();
 const lab=page.getByRole('region',{name:'Практический разбор'});
 await lab.getByLabel('3',{exact:true}).check();await lab.getByLabel('Да, три из четырёх достаточно',{exact:true}).check();await lab.getByLabel('Наблюдать и сохранять результаты',{exact:true}).check();
 await lab.getByRole('button',{name:'Проверить',exact:true}).click();await expect(lab.getByRole('status')).toContainText('2 / 3');
 await lab.getByLabel('Нет, остаётся обязательная проверка',{exact:true}).check();await lab.getByRole('button',{name:'Проверить',exact:true}).click();await expect(lab.getByRole('status')).toContainText('3 / 3');
});
test('integrity lab calculates real local SHA-256 and detects changed bytes',async({page})=>{
 await page.goto('/ru/courses/crypto-foundations/crypto-hash');
 const lab=page.locator('.hash-lab');await expect(lab.getByRole('heading',{name:'Проверка целостности'})).toBeVisible();
 await lab.getByRole('button',{name:'Вычислить SHA-256'}).click();await expect(lab.getByRole('status')).toContainText('Совпадает с эталоном');
 await lab.getByRole('combobox',{name:'Копия'}).selectOption('1');
 await lab.getByRole('button',{name:'Вычислить SHA-256'}).click();await expect(lab.getByRole('status')).toContainText('Не совпадает');
 await lab.getByRole('combobox',{name:'Копия'}).selectOption('2');
 await lab.getByRole('button',{name:'Вычислить SHA-256'}).click();await expect(lab.getByRole('status')).toContainText('Не совпадает');
 await expect(lab).toContainText('Проверено: 3 / 3');
});
test('SBOM activity detects incomplete entries and reconciles exact composition',async({page})=>{
 await page.goto('/ru/courses/devsecops-supply-chain/supply-sbom');
 const lab=page.locator('.supply-review');await expect(lab.getByRole('heading',{name:'Сверка состава сборки'})).toBeVisible();
 await lab.getByRole('button',{name:'Сверить SBOM'}).click();await expect(lab.getByRole('status')).toContainText('0 / 4');
 await lab.getByLabel('training-api версия',{exact:true}).fill('2.1.0');
 await lab.getByLabel('training-ui источник',{exact:true}).selectOption('approved-cache');
 for(const [name,version] of [['training-parser','3.0.1'],['training-render','4.2.0']]){
  await lab.getByLabel(name+' включить',{exact:true}).check();await lab.getByLabel(name+' версия',{exact:true}).fill(version);await lab.getByLabel(name+' источник',{exact:true}).selectOption('approved-cache');
 }
 await lab.getByRole('button',{name:'Сверить SBOM'}).click();await expect(lab.getByRole('status')).toContainText('4 / 4');
 await lab.getByLabel('training-render включить',{exact:true}).uncheck();await lab.getByRole('button',{name:'Сверить SBOM'}).click();await expect(lab.getByRole('status')).toContainText('3 / 4');
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('SBOM reviewed work persists across reloading and language changes',async({page})=>{
 await page.goto('/ru/courses/devsecops-supply-chain/supply-sbom');
 const lab=page.locator('.supply-review');await expect(lab).toBeVisible();
 await lab.getByLabel('training-api версия',{exact:true}).fill('2.1.0');
 await lab.getByRole('button',{name:'Сверить SBOM'}).click();
 await expect(lab.getByRole('status')).toContainText('1 / 4');
 await page.goto('/en/courses/devsecops-supply-chain/supply-sbom');
 const after=page.locator('.supply-review');
 await expect(after.getByLabel('training-api version',{exact:true})).toHaveValue('2.1.0');
 await expect(after.getByRole('status')).toContainText('1 / 4');
});
test('written task is in practice, saves bilingual draft and does not claim automatic mastery',async({page})=>{
 await page.goto('/ru/courses/grc-risk-management/grc-risk-register');
 const section=page.locator('#lesson-practice .written-practice');await expect(section).toBeVisible();
 const answer=section.getByRole('textbox',{name:'Ваше решение'});
 await answer.fill('R1 = 9; R2 = 2; R3 — требуется оценить вероятность.');
 await section.getByRole('button',{name:'Сохранить черновик',exact:true}).click();
 await expect(section.getByRole('status')).toContainText('Сохранено');
 await page.goto('/en/courses/grc-risk-management/grc-risk-register');
 const restored=page.locator('#lesson-practice .written-practice');
 await expect(restored.getByRole('textbox',{name:'Your solution'})).toHaveValue('R1 = 9; R2 = 2; R3 — требуется оценить вероятность.');
 await expect(restored).toContainText('Self-review');
 await expect(restored).not.toContainText('Passed independently');
});
test('risk register preserves unknown likelihood and grades all nine cells',async({page})=>{
 await page.goto('/ru/courses/grc-risk-management/grc-risk-register');
 const lab=page.locator('.risk-register');await expect(lab).toBeVisible();
 for(const [id,l,i,score] of [['R1','3','3','9'],['R2','2','1','2'],['R3','1','3','3']]){
  await lab.getByLabel(id+' Вероятность',{exact:true}).selectOption(l);await lab.getByLabel(id+' Воздействие',{exact:true}).selectOption(i);await lab.getByLabel(id+' Приоритет',{exact:true}).selectOption(score);
 }
 await lab.getByRole('button',{name:'Проверить реестр'}).click();await expect(lab.getByRole('status')).toContainText('7 / 9');
 await lab.getByLabel('R3 Вероятность',{exact:true}).selectOption('unknown');await lab.getByLabel('R3 Приоритет',{exact:true}).selectOption('unknown');
 await lab.getByRole('button',{name:'Проверить реестр'}).click();await expect(lab.getByRole('status')).toContainText('9 / 9');
});
test('DNS cache scenario grades exact expiration and retains a completed prediction',async({page})=>{
 await page.goto('/ru/courses/network-dns/dns-ttl');
 const lab=page.locator('.dns-cache');await expect(lab).toBeVisible();
 for(const [time,answer] of [[100,'X'],[200,'X'],[319,'Y'],[320,'Y'],[321,'Y']])await lab.getByLabel('Ответ в t='+time,{exact:true}).selectOption(String(answer));
 await lab.getByRole('button',{name:'Проверить ответы'}).click();await expect(lab.getByRole('status')).toContainText('4 / 5');
 await lab.getByLabel('Ответ в t=319',{exact:true}).selectOption('X');
 await lab.getByRole('button',{name:'Проверить ответы'}).click();await expect(lab.getByRole('status')).toContainText('5 / 5');
 await page.goto('/en/courses/network-dns/dns-ttl');
 await expect(page.locator('.dns-cache').getByRole('status')).toContainText('5 / 5');
});
test('practice catalog separates written assignments from programming and labs',async({page})=>{
 await page.goto('/ru/practice?course=grc-risk-management&type=written');
 await expect(page.getByRole('heading',{name:'Управление рисками и контролями',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Самостоятельная работа',exact:true})).toHaveCount(4);
 await expect(page.getByRole('link',{name:'Интерактивная лаборатория',exact:true})).toHaveCount(0);
 await page.getByLabel('Тип задания').selectOption('lab');
 await expect(page.getByRole('link',{name:'Интерактивная лаборатория',exact:true})).toHaveCount(1);
 await expect(page.getByRole('link',{name:'Самостоятельная работа',exact:true})).toHaveCount(0);
});
test('container policy editor checks every container, flags JSON errors and preserves reviewed config',async({page})=>{
 await page.goto('/ru/courses/devsecops-containers/container-policy');
 const lab=page.locator('.container-policy');await expect(lab).toBeVisible();
 const editor=lab.getByRole('textbox',{name:'Конфигурация Pod (JSON)'});
 const original=JSON.parse(await editor.inputValue());
 await lab.getByRole('button',{name:'Проверить конфигурацию'}).click();
 await expect(lab.getByRole('status')).toContainText('8 / 10');
 await editor.fill('{');await lab.getByRole('button',{name:'Проверить конфигурацию'}).click();await expect(lab.getByRole('status')).toContainText('Проверьте синтаксис JSON');
 original.spec.containers[0].securityContext.runAsNonRoot=true;original.spec.containers[1].securityContext.allowPrivilegeEscalation=false;
 const corrected=JSON.stringify(original,null,2);await editor.fill(corrected);await lab.getByRole('button',{name:'Проверить конфигурацию'}).click();await expect(lab.getByRole('status')).toContainText('10 / 10');
 await page.reload();await expect(lab.getByRole('textbox',{name:'Конфигурация Pod (JSON)'})).toHaveValue(corrected,{timeout:15000});
});
test('DFIR timeline compares uncertainties and saves the corrected timeline across languages',async({page})=>{
 await page.goto('/ru/courses/dfir-timeline/dfir-clock-correction');
 const lab=page.locator('.dfir-timeline');await expect(lab).toBeVisible();
 for(const [id,t] of [['E1','2'],['E2','5'],['E3','7'],['E4','8'],['E5','15']])await lab.getByLabel(id+' UTC',{exact:true}).fill(t);
 for(const [pair,relation] of [['E1 / E2','before'],['E2 / E3','before'],['E4 / E5','before']])await lab.getByLabel(pair,{exact:true}).selectOption(relation);
 await lab.getByRole('button',{name:'Проверить хронологию'}).click();await expect(lab.getByRole('status')).toContainText('7 / 8');
 await lab.getByLabel('E2 / E3',{exact:true}).selectOption('uncertain');
 await lab.getByRole('button',{name:'Проверить хронологию'}).click();await expect(lab.getByRole('status')).toContainText('8 / 8');
 await page.goto('/en/courses/dfir-timeline/dfir-clock-correction');
 await expect(page.locator('.dfir-timeline').getByRole('status')).toContainText('8 / 8');
});
test('configuration review distinguishes expired, unknown and approved exceptions',async({page})=>{
 await page.goto('/ru/courses/audit-config-review/audit-config-baseline');
 const lab=page.locator('.config-review');await expect(lab).toBeVisible();
 for(const [id,status] of [['C1','match'],['C2','drift'],['C3','match'],['C4','exception'],['C5','exception'],['C6','drift']])await lab.getByLabel(id+' Оценка',{exact:true}).selectOption(status);
 await lab.getByRole('button',{name:'Проверить контроль'}).click();await expect(lab.getByRole('status')).toContainText('4 / 6');
 await lab.getByLabel('C3 Оценка',{exact:true}).selectOption('unknown');
 await lab.getByLabel('C5 Оценка',{exact:true}).selectOption('drift');
 await lab.getByRole('button',{name:'Проверить контроль'}).click();await expect(lab.getByRole('status')).toContainText('6 / 6');
 await page.reload();await expect(lab.getByRole('status')).toContainText('6 / 6');
});
test('terminal practice without a Python exercise has a direct catalog link',async({page})=>{
 await page.goto('/ru/practice?course=linux-foundations&type=code');
 await expect(page.getByRole('link',{name:/Практика в терминале/})).toHaveCount(2);
 await page.getByRole('link',{name:/Практика в терминале:.*журнал/i}).click();
 await expect(page.locator('#terminal-practice')).toBeVisible();
});
test('flow lab grades exact filter scope, counts unknown records, and restores completed tasks',async({page})=>{
 await page.goto('/ru/courses/network-flow-analysis/network-flow-fields');
 const lab=page.locator('.network-flow');await expect(lab).toBeVisible();
 await lab.getByLabel('Конец (искл.)').fill('20');
 await lab.getByLabel('Вердикт',{exact:true}).selectOption('denied');
 await lab.getByLabel('Ваш ответ').fill('1');await lab.getByRole('button',{name:'Проверить выборку'}).click();await expect(lab.getByRole('status')).toContainText('Сверьте окно');
 await lab.getByLabel('Источник',{exact:true}).selectOption('edge');
 await lab.getByRole('button',{name:'Проверить выборку'}).click();await expect(lab.getByRole('status')).toContainText('Выборка и ответ верны');
 await lab.getByRole('button',{name:'Задача 2',exact:true}).click();await lab.getByLabel('Ваш ответ').fill('3700');await lab.getByRole('button',{name:'Проверить выборку'}).click();await expect(lab.getByRole('status')).toContainText('Выборка и ответ верны');
 await lab.getByRole('button',{name:'Задача 3',exact:true}).click();await lab.getByLabel('Вердикт',{exact:true}).selectOption('unknown');await expect(lab).toContainText('Неизвестных объёмов: 1');
 await lab.getByLabel('Ваш ответ').fill('1');await lab.getByRole('button',{name:'Проверить выборку'}).click();await expect(lab.getByRole('status')).toContainText('Выборка и ответ верны');
 await page.goto('/en/courses/network-flow-analysis/network-flow-fields');await expect(page.locator('.network-flow').getByRole('status')).toContainText('Selection and answer correct');
});
test('recovery calculates loss, elapsed time, unknown evidence and saves both languages',async({page})=>{
 await page.goto('/ru/courses/cloud-recovery/recovery-objectives');
 const lab=page.locator('.recovery-planning');await expect(lab).toBeVisible();
 await lab.getByLabel('Потеря данных, мин',{exact:true}).fill('25');
 await lab.getByLabel('Время восстановления, мин',{exact:true}).fill('35');
 await lab.getByLabel('RPO соблюдён?',{exact:true}).selectOption('yes');
 await lab.getByLabel('RTO соблюдён?',{exact:true}).selectOption('yes');
 await lab.getByRole('button',{name:'Проверить план',exact:true}).click();
 await expect(lab.getByRole('status')).toContainText('3 / 4');
 await lab.getByLabel('RPO соблюдён?',{exact:true}).selectOption('no');await lab.getByRole('button',{name:'Проверить план',exact:true}).click();await expect(lab.getByRole('status')).toContainText('4 / 4');
 await lab.getByRole('button',{name:'Сценарий 3',exact:true}).click();
 await lab.getByLabel('Потеря данных, мин Неизвестно',{exact:true}).check();
 await lab.getByLabel('Время восстановления, мин Неизвестно',{exact:true}).check();
 await lab.getByLabel('RPO соблюдён?',{exact:true}).selectOption('unknown');
 await lab.getByLabel('RTO соблюдён?',{exact:true}).selectOption('unknown');
 await lab.getByRole('button',{name:'Проверить план',exact:true}).click();await expect(lab.getByRole('status')).toContainText('4 / 4');
 await page.goto('/en/courses/cloud-recovery/recovery-objectives');await expect(page.locator('.recovery-planning').getByRole('status')).toContainText('4 / 4');
});
test('IaC plan review holds protected data and version mismatch; result persists',async({page})=>{
 await page.goto('/ru/courses/devsecops-iac/iac-plan-review');
 const lab=page.locator('.iac-review');await expect(lab).toBeVisible();
 for(const [id,status] of [['P1','ready'],['P2','hold'],['P3','hold'],['P4','ready'],['P5','hold'],['P6','ready']])await lab.getByLabel(id+' Оценка',{exact:true}).selectOption(status);
 await lab.getByRole('button',{name:'Проверить план',exact:true}).click();await expect(lab.getByRole('status')).toContainText('5 / 6');
 await lab.getByLabel('P4 Оценка',{exact:true}).selectOption('unknown');await lab.getByRole('button',{name:'Проверить план',exact:true}).click();await expect(lab.getByRole('status')).toContainText('6 / 6');
 await page.reload();await expect(lab.getByRole('status')).toContainText('6 / 6');
});
test('Bash output trace distinguishes single and double quotes across two variants',async({page})=>{
 await page.goto('/ru/courses/bash-foundations/bash-variables');
 const lab=page.locator('.shell-trace');await expect(lab).toBeVisible();
 await lab.getByLabel('Вывод 1',{exact:true}).fill('Inventory Report\nInventory Report');
 await lab.getByLabel('Вывод 2',{exact:true}).fill('Daily Log\n$label');
 await lab.getByRole('button',{name:'Проверить вывод'}).click();await expect(lab.getByRole('status')).toContainText('1 / 2');
 await lab.getByLabel('Вывод 1',{exact:true}).fill('Inventory Report\n$label');
 await lab.getByRole('button',{name:'Проверить вывод'}).click();await expect(lab.getByRole('status')).toContainText('2 / 2');
 await page.goto('/en/courses/bash-foundations/bash-variables');await expect(page.locator('.shell-trace').getByRole('status')).toContainText('2 / 2');
});
test('Bash formatting exercise is listed as terminal practice and accepts quoted paths',async({page})=>{
 await page.goto('/ru/practice?course=bash-foundations&type=code');await page.getByRole('link',{name:/Практика в терминале/}).filter({hasText:'Практика в терминале'}).first().click();
 const lab=page.locator('#terminal-practice');await expect(lab).toBeVisible();
 const command=lab.getByLabel('Команда терминала',{exact:true});
 for(const line of ['pwd','ls','mkdir "daily reports"','cd "daily reports"','printf "%s\\n%s\\n" "Inventory Report" "Status: ready" > summary.txt','cat summary.txt']){
  await command.fill(line);await command.press('Enter');
 }
 await lab.getByRole('button',{name:'Проверить цели'}).click();await expect(lab.locator('.terminal-pill')).toHaveText('4/4 целей');
});
test('SOC investigation queue retains open cases with missing evidence and escalation',async({page})=>{
 await page.goto('/ru/courses/soc-investigations/soc-queue-triage');
 const lab=page.locator('.soc-queue');await expect(lab).toBeVisible();
 for(const [id,decision] of [['Q1','escalate'],['Q2','investigate'],['Q3','close-expected'],['Q4','close-expected'],['Q5','escalate']])await lab.getByLabel(id+' Решение',{exact:true}).selectOption(decision);
 await lab.getByRole('button',{name:'Проверить решения'}).click();await expect(lab.getByRole('status')).toContainText('4 / 5');
 await lab.getByLabel('Q4 Решение',{exact:true}).selectOption('investigate');await lab.getByRole('button',{name:'Проверить решения'}).click();await expect(lab.getByRole('status')).toContainText('5 / 5');
 await page.reload();await expect(lab.getByRole('status')).toContainText('5 / 5');
});
test('HMAC lab verifies actual prepared tags locally and restores the checked result',async({page})=>{
 await page.goto('/ru/courses/crypto-applied-controls/crypto-message-mac');
 const lab=page.locator('.mac-lab');await expect(lab).toBeVisible();
 for(const [id,result] of [['M1','valid'],['M2','valid'],['M3','invalid'],['M4','valid']])await lab.getByLabel(id+' Прогноз',{exact:true}).selectOption(result);
 await lab.getByRole('button',{name:'Проверить метки'}).click();await expect(lab.getByRole('status')).toContainText('3 / 4');
 await lab.getByLabel('M2 Прогноз',{exact:true}).selectOption('invalid');await lab.getByRole('button',{name:'Проверить метки'}).click();await expect(lab.getByRole('status')).toContainText('4 / 4');
 await page.goto('/en/courses/crypto-applied-controls/crypto-message-mac');await expect(page.locator('.mac-lab').getByRole('status')).toContainText('4 / 4');
});
test('cross-discipline capstone has a coherent project and saved written exercise',async({page})=>{
 await page.goto('/ru/courses/security-capstone/capstone-final-report');
 await expect(page.getByRole('heading',{name:'Приёмка, отчёт и дорожная карта'})).toBeVisible();
 const written=page.locator('#lesson-practice .written-practice');await expect(written).toContainText('Соберите итоговый пакет Atlas');
 await page.goto('/en/projects/security-capstone/security-capstone-project');await expect(page.getByRole('heading',{name:'Atlas: end-to-end defensive project'})).toBeVisible();
 await expect(page.getByText('RPO 15, RTO 40',{exact:false})).toBeVisible();
});
test('AppSec regression matrix requires session, authorization and proof without external access',async({page})=>{
 await page.goto('/ru/courses/appsec-defensive-regression/appsec-regression-matrix');
 const lab=page.locator('.appsec-regression');await expect(lab).toBeVisible();
 for(const [id,decision] of [['A1','allow'],['A2','deny'],['A3','deny'],['A4','allow'],['A5','deny'],['A6','deny'],['A7','allow'],['A8','deny']])await lab.getByLabel(id+' Решение',{exact:true}).selectOption(decision);
 await lab.getByRole('button',{name:'Проверить матрицу'}).click();await expect(lab.getByRole('status')).toContainText('7 / 8');
 await lab.getByLabel('A7 Решение',{exact:true}).selectOption('unknown');await lab.getByRole('button',{name:'Проверить матрицу'}).click();await expect(lab.getByRole('status')).toContainText('8 / 8');
 await page.reload();await expect(lab.getByRole('status')).toContainText('8 / 8');
});
test('cloud storage review distinguishes approved public materials from unintended public data',async({page})=>{
 await page.goto('/ru/courses/cloud-boundary-controls/cloud-storage-classification');
 const lab=page.locator('.cloud-controls');await expect(lab).toBeVisible();
 for(const [id,status] of [['C1','conform'],['C2','drift'],['C3','conform'],['C4','drift'],['C5','conform'],['C6','unknown']])await lab.getByLabel(id+' Оценка',{exact:true}).selectOption(status);
 await lab.getByRole('button',{name:'Проверить хранилища'}).click();await expect(lab.getByRole('status')).toContainText('5 / 6');
 await lab.getByLabel('C3 Оценка',{exact:true}).selectOption('unknown');await lab.getByRole('button',{name:'Проверить хранилища'}).click();await expect(lab.getByRole('status')).toContainText('6 / 6');
 await page.reload();await expect(lab.getByRole('status')).toContainText('6 / 6');
});
test('subnet prediction and secure query grades become progress evidence',async({page})=>{
 await page.goto('/ru/courses/network-addressing/network-cidr');
 const lab=page.locator('.subnet-predictions');await expect(lab).toBeVisible();
 for(const [i,status] of [[1,'yes'],[2,'no'],[3,'yes']] as const)await lab.getByLabel('Прогноз '+i,{exact:true}).selectOption(status);
 await lab.getByRole('button',{name:'Проверить границы'}).click();await expect(lab.getByRole('status')).toContainText('3 / 3');
 await page.goto('/ru/courses/appsec-web-foundations/appsec-query-data');
 const query=page.locator('.secure-input-lab');await expect(query.getByRole('heading',{name:'Безопасный вывод текста'})).toHaveCount(0);
 await query.getByLabel('Ожидаемое число совпадений',{exact:true}).selectOption('1');await query.getByRole('button',{name:'Выполнить поиск'}).click();await expect(query.locator('.secure-query-result')).toContainText('Alice');
 await page.goto('/ru/profile');
 await expect(page.getByRole('link',{name:/Самостоятельная работа зачтена: Подсети и границы CIDR/})).toBeVisible();
 await expect(page.getByRole('link',{name:/Самостоятельная работа зачтена:.*SQLi/})).toBeVisible();
});
test('safe literal output predictions are assessed on prepared plain text',async({page})=>{
 await page.goto('/ru/courses/appsec-web-foundations/appsec-rendering');
 const lab=page.locator('.secure-input-lab');await expect(lab.getByRole('heading',{name:'Параметризованный запрос'})).toHaveCount(0);
 await lab.getByLabel('Ожидаемый результат',{exact:true}).selectOption('text');await lab.getByRole('button',{name:'Проверить вывод'}).click();
 await expect(lab.locator('.literal-output')).toHaveText('hello <world>');
 await expect(lab.getByRole('status')).toContainText('Текст сохранён');
 await page.goto('/ru/profile');await expect(page.getByRole('link',{name:/Самостоятельная работа зачтена:.*XSS/})).toBeVisible();
});
test('lecture fragments load only on request and preserve official chapter timestamp',async({page})=>{
 await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<p>Test iframe</p>'}));
 await page.goto('/ru/courses/cloud-recovery/recovery-objectives');
 const video=page.locator('.youtube-lecture');await expect(video.locator('iframe')).toHaveCount(0);await expect(video).toContainText('7:15');
 await expect(video.getByRole('link',{name:'Смотреть на YouTube'})).toHaveAttribute('href','https://www.youtube.com/watch?v=rmmf7-BmLHM&t=435s');
 await video.getByRole('button',{name:'Загрузить видео YouTube'}).click();
 await expect(video.locator('iframe')).toHaveAttribute('src',/start=435/);
 await expect(video.locator('iframe')).toHaveAttribute('referrerpolicy','strict-origin-when-cross-origin');
 await video.getByRole('button',{name:'Закрыть видео'}).click();await expect(video.locator('iframe')).toHaveCount(0);
});
test('audit and Purple Team capstones retain versioned evidence and explicit closure criteria',async({page})=>{
 await page.goto('/ru/projects/audit-capstone/audit-capstone-project');await expect(page.getByRole('heading',{name:'Cedar: итоговый пакет аудита'})).toBeVisible();await expect(page.getByText(/T6 не принят/)).toBeVisible();
 await page.goto('/en/projects/purple-exercise-workshop/purple-exercise-workshop-project');await expect(page.getByRole('heading',{name:'Orchard: joint defensive control exercise'})).toBeVisible();await expect(page.getByText(/precision 2\/3 both/)).toBeVisible();
});
test('lesson segmentation grades the six fictional flows and records evidence',async({page})=>{
 await page.goto('/ru/courses/network-routing/network-switching-vlan');
 await expect(page.getByRole('heading',{name:'Сегментация сети'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Принадлежность подсети'})).toHaveCount(0);
 for(const label of ['Офис → Приложение · HTTPS','Приложение → База данных · SQL','Администрирование → Приложение · Maintenance'])await page.getByLabel(label,{exact:true}).check();
 await page.getByRole('button',{name:'Проверить правила',exact:true}).click();
 await expect(page.locator('.security-lab').getByRole('status')).toContainText('6 / 6');
 await page.goto('/ru/profile');await expect(page.getByRole('link',{name:/Самостоятельная работа зачтена:.*VLAN/})).toBeVisible();
});

test('advanced SOC practice checks both independent programs and retains translated drafts',async({page})=>{
 test.setTimeout(75000);
 const en='/en/courses/soc-investigations/soc-shift-metrics',ru='/ru/courses/soc-investigations/soc-shift-metrics';
 await page.goto(en);
 const main=page.locator('.python-exercise').first();
 await expect(main.getByRole('heading',{name:'Shift latency metrics'})).toBeVisible();
 await main.getByRole('button',{name:'Run checks'}).click();
 await expect(main.locator('.feedback[role=status]')).toHaveText('0 of 4 checks passed.',{timeout:30000});
 await main.getByRole('textbox',{name:'Python editor',exact:true}).fill('def shift(delay,target):\n    known=[x for x in delay if x is not None]\n    return len(known),len(delay)-len(known),sum(x<=target for x in known),round(sum(known)/len(known),2) if known else None');
 await main.getByRole('button',{name:'Run checks'}).click();
 await expect(main.locator('.feedback[role=status]')).toHaveText('4 of 4 checks passed.',{timeout:30000});
 await page.getByText('Try an independent alternate task',{exact:true}).click();
 const alternate=page.locator('.transfer-task .python-exercise');
 await expect(alternate.getByRole('textbox',{name:'Alternate Python editor'})).toContainText('def by_priority');
 await alternate.getByRole('textbox',{name:'Alternate Python editor'}).fill('def by_priority(rows,targets):\n    result={}\n    for p,limit in targets.items():\n        known=[v for k,v in rows if k==p and v is not None]\n        unknown=sum(k==p and v is None for k,v in rows)\n        result[p]=(len(known),unknown,sum(v<=limit for v in known))\n    return result');
 await alternate.getByRole('button',{name:'Run checks'}).click();
 await expect(alternate.locator('.feedback[role=status]')).toHaveText('4 of 4 checks passed.',{timeout:30000});
 await page.goto(ru);
 await expect(page.getByRole('textbox',{name:'Редактор Python',exact:true})).toContainText('known=[x for x');
 await page.getByText('Новая самостоятельная задача',{exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Редактор новой задачи',exact:true})).toContainText('def by_priority(rows,targets)');
});

test('lesson with a case and interactive lab mounts without duplicate React keys',async({page})=>{
 const duplicateKeys:string[]=[];
 page.on('console',message=>{if(message.text().includes('Encountered two children with the same key'))duplicateKeys.push(message.text())});
 await page.goto('/en/courses/grc-risk-management/grc-risk-register');
 await expect(page.locator('.written-practice').getByRole('textbox',{name:'Your solution'})).toBeVisible();
 expect(duplicateKeys).toEqual([]);
});

test('advanced DFIR project downloads a dataset and grades a portfolio checkpoint',async({page})=>{
 test.setTimeout(60000);
 await page.goto('/en/projects/dfir-timeline/dfir-timeline-project');
 await expect(page.getByRole('heading',{name:'Normalize and correlate investigation artifacts'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Acceptance criteria'})).toBeVisible();
 const [dataset]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download CSV data'}).click()]);
 expect(dataset.suggestedFilename()).toBe('dfir-timeline-case.csv');
 const [notebook]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download project workbook'}).click()]);
 expect(notebook.suggestedFilename()).toBe('dfir-timeline-project-project.ipynb');
 const manifest=JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../content/courses/dfir-timeline.json',import.meta.url),'utf8'));
 const part=page.locator('.python-exercise');
 await part.getByRole('textbox',{name:'Python editor',exact:true}).fill(manifest.project.exercise.solution);
 await part.getByRole('button',{name:'Run checks'}).click();
 await expect(part.locator('.feedback[role=status]')).toHaveText('7 of 7 checks passed.',{timeout:30000});
});

test('bilingual network lectures select locale and switch between one embed at a time',async({page})=>{
 await page.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<p>Controlled video fixture</p>'}));
 await page.goto('/ru/courses/network-addressing/network-ipv4');
 const group=page.getByRole('group',{name:'Язык видеолекции'});
 await expect(group.getByRole('button',{name:'Русский',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.youtube-lecture')).toHaveCount(1);
 await expect(page.locator('.youtube-lecture h2')).toHaveText('IP-адреса, часть 1');
 await page.getByRole('button',{name:'Загрузить видео YouTube'}).click();
 await expect(page.locator('.youtube-lecture iframe')).toHaveAttribute('src',/Uj1XQgRXYOc/);
 await expect(page.locator('.youtube-lecture iframe')).toHaveAttribute('referrerpolicy','strict-origin-when-cross-origin');
 await group.getByRole('button',{name:'English',exact:true}).click();
 await expect(page.locator('.youtube-lecture iframe')).toHaveCount(0);
 await expect(page.locator('.youtube-lecture h2')).toContainText('IP Network Layer');
 await page.getByRole('button',{name:'Загрузить видео YouTube'}).click();
 await expect(page.locator('.youtube-lecture iframe')).toHaveAttribute('src',/qBxDA1Uy7P8/);
 await page.goto('/en/courses/network-addressing/network-ipv4');
 await expect(page.getByRole('group',{name:'Lecture language'}).getByRole('button',{name:'English',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.youtube-lecture h2')).toContainText('IP Network Layer');
 await expect(page.getByRole('heading',{name:'Compare two IPv4 addresses'})).toBeVisible();
});

test('professional lab: search artifacts, grade distinct evidence, persist completed result, reset on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ru/career-labs');
 await page.getByRole('combobox',{name:'Профессия',exact:true}).selectOption('soc-analyst');
 await page.getByPlaceholder('ID или содержимое').fill('D77');
 await expect(page.getByRole('button',{name:/E02 · Устройства/})).toBeVisible();
 await page.getByRole('button',{name:/E02 · Устройства/}).click();
 await expect(page.locator('.professional-file pre')).toContainText('D77 not registered');
 await page.getByPlaceholder('ID или содержимое').fill('');
 const fields=page.locator('.professional-tasks input');
 for(const [i,v] of ['E01,E02,E04','S38','12','20','PR-1','IR-2'].entries())await fields.nth(i).fill(v);
 await fields.nth(0).fill('E01,E02,E05');
 await page.getByLabel('Вывод и доказательства').fill('Сессия S38 неизвестного устройства требует расследования; наблюдаемое чтение 12 строк.');
 await page.getByLabel('Решение и критерии проверки').fill('Эскалировать IR-2, сохранить доказательства и проверить непрерывность телеметрии.');
 await page.getByRole('button',{name:'Проверить результат'}).click();await expect(page.getByRole('status')).toContainText('5/6');
 await expect(page.getByText('FLAG{SOC_FINANCE_SHIFT}')).toHaveCount(0);
 await fields.nth(0).fill('E04,E02,E01');
 await page.getByRole('button',{name:'Проверить результат'}).click();
 await expect(page.getByRole('status')).toContainText('FLAG{SOC_FINANCE_SHIFT}');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.reload(); await page.getByRole('combobox',{name:'Профессия',exact:true}).selectOption('soc-analyst');
 await expect(page.getByRole('status')).toContainText('FLAG{SOC_FINANCE_SHIFT}');
 await page.getByRole('link',{name:'English',exact:true}).click();
 await page.getByRole('combobox',{name:'Career',exact:true}).selectOption('soc-analyst');
 await expect(page.getByRole('status')).toContainText('FLAG{SOC_FINANCE_SHIFT}');
 await page.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(page.getByRole('status')).toHaveCount(0);
 await expect(page.locator('.professional-tasks input').first()).toHaveValue('');
});
test('career-lab deep links open professional role and allow compact selection',async({page})=>{
 await page.goto('/ru/career-labs?role=iam');
 await expect(page.getByRole('combobox',{name:'Профессия',exact:true})).toHaveValue('iam',{timeout:20000});
 await page.getByRole('combobox',{name:'Профессия',exact:true}).selectOption('dfir-analyst');
 await expect(page.getByRole('heading',{name:'Расследование по цифровым артефактам'})).toBeVisible();
 await expect(page).toHaveURL(/role=dfir-analyst/);
});
test('career workbench embeds actual network rule simulator and checks its result',async({page})=>{
 await page.goto('/ru/career-labs?role=network-security');
 await page.getByRole('button',{name:'Сегментация сети',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Сегментация сети',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Проверить правила',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('3 / 6');
 await page.getByLabel('Офис → Приложение · HTTPS',{exact:true}).check();
 await page.getByLabel('Приложение → База данных · SQL',{exact:true}).check();
 await page.getByLabel('Администрирование → Приложение · Maintenance',{exact:true}).check();
 await page.getByRole('button',{name:'Проверить правила',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('6 / 6');
});
test('additional applied practice has five lesson tasks, independent checks, and persistent bilingual drafts',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ru/courses/python-foundations/python-variables');
 await expect(page.locator('.lesson-plan-header')).toContainText(/5 задач/);
 const card=page.locator('.applied-task').filter({hasText:'Расчёт свободного объёма'});
 await expect(card).toBeVisible({timeout:20000});
 await card.locator('summary').first().click();
 const fields=card.locator('.applied-input input');
 await fields.nth(0).fill('465');await fields.nth(1).fill('170');
 await card.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(card.getByRole('status')).toContainText('1/2');
 await fields.nth(1).fill('175');await card.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(card.getByRole('status')).toContainText('2/2');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.reload();
 await page.locator('.applied-task').filter({hasText:'Расчёт свободного объёма'}).locator('summary').first().click();
 await expect(page.locator('.applied-task').filter({hasText:'Расчёт свободного объёма'}).getByRole('status')).toContainText('2/2');
 await page.getByRole('link',{name:'English',exact:true}).click();
 const enCard=page.locator('.applied-task').filter({hasText:'Free capacity calculation'});
 await expect(enCard).toBeVisible();if(!await enCard.evaluate(el=>el.hasAttribute('open')))await enCard.locator('summary').first().click();await expect(enCard.locator('input').first()).toHaveValue('465');await expect(enCard.getByRole('status')).toContainText('2/2');
});
test('additional applied written work remains separate from objective result',async({page})=>{
 await page.goto('/ru/courses/sql-data/sql-data-indexes');
 const card=page.locator('.applied-task').filter({hasText:'Составной индекс под запрос'});await card.locator('summary').first().click();
 await card.locator('.applied-input input').fill('I1');
 await card.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(card.getByRole('status')).toContainText('1/1');
 await expect(card.getByRole('status')).toContainText('заполните письменный вывод');
 await expect(card.getByRole('checkbox')).toBeDisabled();
 await card.locator('textarea').fill('Сравниваем планы запроса до и после, затем проверяем равенство результата и повторяем замеры.');
 await card.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(card.getByRole('status')).toContainText('письменный вывод сохранён');
 await card.getByRole('checkbox').check();
 await expect(card.locator('summary').first()).toContainText('✓');
});
test('three career scenarios keep separate evidence bookmarks, draft answers and deep links',async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ru/career-labs?role=network-security');
 const cards=page.locator('.professional-scenario-card');
 await expect(cards).toHaveCount(3,{timeout:20000});
 await expect(cards.nth(0)).toHaveAttribute('aria-pressed','true');
 await cards.nth(1).click();await expect(cards.nth(1)).toHaveAttribute('aria-pressed','true');
 await expect(page).toHaveURL(/role=network-security&lab=/);
 const intermediateUrl=page.url();
 const firstField=page.locator('.professional-tasks input').first();
 await firstField.fill('draft-unique');
 await page.getByRole('button',{name:'☆ Отметить',exact:true}).click();
 await expect(page.getByRole('button',{name:'★ Убрать отметку',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Сравнить',exact:true}).click();
 await page.locator('.professional-files button').nth(1).click();
 await expect(page.locator('.professional-reference pre')).toBeVisible();
 await page.getByLabel(/Только отмеченные/).check();
 await expect(page.locator('.professional-files button')).toHaveCount(1);
 await cards.nth(2).click();await expect(cards.nth(2)).toHaveAttribute('aria-pressed','true');
 await expect(firstField).toHaveValue('');
 await expect(page.getByLabel(/Только отмеченные/)).not.toBeChecked();
 await expect(page.getByRole('button',{name:'☆ Отметить',exact:true})).toBeVisible();
 await page.goto(intermediateUrl);
 await expect(firstField).toHaveValue('draft-unique',{timeout:20000});
 await expect(page.getByRole('button',{name:'★ Убрать отметку',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'English',exact:true}).click();
 await expect(cards.nth(1)).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.professional-tasks input').first()).toHaveValue('draft-unique');
 await expect(page.getByRole('button',{name:'★ Unbookmark',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('professional stage checks give bounded feedback without finishing a scenario',async({page})=>{
 await page.goto('/ru/career-labs?role=soc-analyst');
 const stages=page.locator('.professional-stage');
 await expect(stages).toHaveCount(3,{timeout:20000});
 const first=stages.nth(0),second=stages.nth(1);
 const fields=first.locator('input');
 await fields.nth(0).fill('E04,E02,E01');await fields.nth(1).fill('wrong');
 await first.getByRole('button',{name:'Проверить этап',exact:true}).click({timeout:5000});
 await expect(first.locator('.professional-stage-score')).toContainText('1/2');
 await expect(second.locator('.professional-stage-score')).toHaveCount(0);
 await expect(page.getByText(/FLAG\{/)).toHaveCount(0);
 await fields.nth(1).fill('S38');
 await expect(first.locator('.professional-stage-score')).toHaveCount(0);
 await first.getByRole('button',{name:'Проверить этап',exact:true}).click();
 await expect(first.locator('.professional-stage-score')).toContainText('2/2');
 await page.reload();
 await expect(first.locator('.professional-stage-score')).toContainText('2/2',{timeout:20000});
 await expect(second.locator('.professional-stage-score')).toHaveCount(0);
});
