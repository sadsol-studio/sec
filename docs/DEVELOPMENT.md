# Development and self-hosting

## Local workspace

Install Node.js 22.13 or newer. Node 24 LTS is used in CI. The app uses a local SQLite database for accounts and IndexedDB for guest progress. Python uses the pinned Pyodide assets installed with the application and runs in the browser.

```sh
npm ci
npm run dev
```

Start a local account in the Account screen. The development server creates its SQLite database and authentication secret under `.data/` on the first account request. SQLite ships with the required Node version. The server does not need PostgreSQL.

## Verification

```sh
npx playwright install chromium
npm run check
npm test
npm run build
```

Browser tests create a separate temporary SQLite database. The Python test loads assets from the app and performs a real execution in Chromium.

## Production configuration

Build on CI or on the target host with dependency versions from the lockfile. Run the Node application behind an HTTPS reverse proxy. Preserve the incoming host and HTTPS scheme. Serve the application from its own origin.

```sh
npm ci
npm run build
npm start
```

Copy `.env.example` to a private `.env`. Set `SADSOL_APP_ORIGIN` to the HTTPS origin. Provide a random `SADSOL_AUTH_SECRET` with at least 32 characters. Preserve this value and back it up separately. Set `SADSOL_DATABASE_PATH` to a private persistent volume when using a container. Empty optional values use the documented defaults.

Set `SADSOL_SMTP_URL` and `SADSOL_MAIL_FROM` to enable password recovery. The app is usable for guests if accounts are disabled. Before inviting users, test delivery against the configured provider, validate the proxy security headers, and test restoration of the SQLite database. Use SQLite's backup API or a consistent backup taken while writes are paused. A one-host SQLite deployment suits this release.

The Python document has an opaque origin, a restrictive content security policy, a fixed list of runtime asset URLs and limited message payloads. User Python is not executed in the Node process. Browser memory limits remain browser-dependent. The application exposes no server-side Python execution.

## Offline learning (production build)
Public course, project, resource pages and public assets visited online can be cached by the versioned same-origin service worker. No account endpoint, auth/session response or progress API is stored in Cache Storage. Cache warming is limited to public content and browser assets. Offline usage is guest-first: an account can reconnect and synchronize after the network returns; private account data is not switched into guest storage. Browser storage quotas may evict content; YouTube and heavy external notebooks require their providers. Pyodide assets used previously may be cached subject to quota, but guaranteed offline Python remains a deployment/device verification item.

## Лаборатория данных и локальные модели

В практической лаборатории CSV-файл (до 8 КБ) читается только после выбора пользователя. Данные становятся строкой в изолированной среде Python; экспорт ноутбука с данными — отдельное действие. API графиков определён в `app/practice/plot_helpers.py`. Worker передаёт не HTML, а ограниченную схему чисел и подписей.

Локальная AI-лаборатория использует pinned Transformers.js и same-origin файлы ONNX WASM из сборки Vite. Модели скачиваются с Hugging Face после согласия учащегося. Поддержка WebGPU, скорость и память зависят от устройства; облачного inference API нет. Локальные голоса используются только при `localService=true`. Для проверки production в CI с обычным Chromium после сборки запускайте `SADSOL_PRODUCTION_TEST=1 npx playwright test --config playwright.production.config.ts tests/offline.spec.ts tests/advanced.spec.ts tests/plots.spec.ts`. Конфиг запускает сервер на loopback с временной SQLite БД. Для локальной проверки сервера можно указать `HOST=127.0.0.1 npm run start`.

## Развёртывание с минимальной нагрузкой

Предпочтительный вариант: [Nginx и предсобранная статическая версия](deploy-static/README.md). Для гостевого обучения Node не требуется совсем; если нужны аккаунты, запускается отдельный небольшой API. [Результаты замеров и ограничения](DEPLOY-RESOURCE-NOTES.md).
