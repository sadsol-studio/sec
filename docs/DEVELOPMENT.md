# Разработка и самостоятельное размещение sadsol. sec

Требуется Node.js ≥ 22.13 и npm. Для локальной разработки:

    npm ci
    npm run content:sync
    npm run dev

Проверки:

    npm run check
    npm run content:check
    node --test tests/*.test.mjs
    npx playwright install chromium
    npx playwright test --config playwright.sec.config.ts

Сборка локально, без нагрузки на рабочий VPS:

    npm run build
    node scripts/prepare-seo.mjs --origin=https://sec.example.com
    npm run prepare:static
    npm run build:api

Используйте только утверждённый домен при финальной генерации SEO. `build/client` — публичная статика; отдельное `build/api` предназначено только для аккаунтов и прогресса, не для выполнения учебных команд. Гостевой режим не требует API. Python/Pyodide и SQLite работают в браузере. Учебный терминал — ограниченная виртуальная файловая система, трассировки Bash — фиксированные программы и прогнозы; сервер не исполняет пользовательские сценарии.

Посещённые публичные страницы могут быть доступны офлайн после загрузки. Сервис-воркер не кэширует API аккаунта и прогресса. Внешние лекции остаются зависимыми от источника и сети.

Детали самостоятельного размещения: [deploy-static](deploy-static/README.md). Не изменяйте рабочую ML-платформу; sec использует отдельный порт, БД, cookie и домен. Текущая работа не опубликована, реальное развёртывание требует проверки и согласования.
