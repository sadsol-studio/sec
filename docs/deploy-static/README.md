# Статическое развёртывание sadsol. sec

Nginx напрямую раздаёт готовые HTML, .data, JS, CSS, датасеты, Pyodide.
Гостевой режим не требует Node.js, npm, SQLite или SMTP. Вариант с аккаунтами
запускает только небольшой API авторизации и прогресса, не сервер React Router.
Тяжёлые вычисления происходят в браузере учащегося или на его компьютере.

## 1. Машина сборки

Собирайте на своей машине, а не на небольшом VPS:

    npm ci
    npm run build:static

Команда генерирует build/client, копирует пять pinned файлов Pyodide 0.29.3,
предварительно сжимает подходящие файлы и создаёт build/api/index.mjs.
Для проверки альтернативного SSR-режима сначала используйте обычный `npm run build` без шага `prepare:static`: статические файлы Pyodide предназначены для Nginx, где задан CORS, а SSR должен обслуживать их через ресурсный маршрут.
Сжатие выполняется при сборке, а не при каждом запросе. На VPS не сборка,
а только копирование готовых файлов. Чтобы собрать без предварительного gzip:

    npm run build
    node scripts/prepare-static.mjs
    npm run build:api

## 2. Гостевой режим (вообще без Node)

Перенесите только build/client в каталог релиза, например
/opt/sadsol-sec/current/build/client. Готовая клиентская часть не требует
node_modules. Настройте DNS и существующий сертификат HTTPS для поддомена.

Скопируйте отдельные конфигурации, замените пример домена, пути сертификатов
и root реальными значениями. Не перезаписывайте конфигурации других сайтов:

- security-headers.conf в /etc/nginx/snippets/sadsol-sec-security-headers.conf
- api-guest.conf в /etc/nginx/snippets/sadsol-sec-api.conf
- nginx-site.conf в отдельный vhost /etc/nginx/sites-available/sadsol-sec

После активации отдельного vhost:

    sudo nginx -t
    sudo systemctl reload nginx

Reload выполняйте только после успешного теста; сертификаты должны существовать.
Если nginx -V подтверждает gzip_static module, можно раскомментировать
gzip_static on и gzip_vary on. Без модуля статические файлы всё равно работают.

GET /api/auth/status возвращает JSON available=false/recovery=false/session=null;
прочие API дают 503. Гостевой прогресс остаётся локальным. Никакие серверные
аккаунты и синхронизация между устройствами не работают в этом варианте.

## 3. Опциональный API аккаунтов

Помимо build/client перенесите:

- build/api/index.mjs
- deploy/api/package.json и deploy/api/package-lock.json

Разместите package.json и package-lock.json рядом с index.mjs, т.е. в
/opt/sadsol-sec/current/build/api. На VPS подготовьте **только** API зависимости:

    cd /opt/sadsol-sec/current/build/api
    npm ci --omit=dev --no-audit --no-fund

API package содержит только pinned zod, better-auth, nodemailer, @node-rs/argon2;
транзитивные зависимости в его отдельном lockfile. Node >=22.13; используйте
актуальную поддерживаемую Node 22+ с node:sqlite. Не устанавливайте frontend
node_modules на VPS, не запускайте npm run build на VPS.

В отдельном защищённом EnvironmentFile (chmod 600), вне build/client:

    NODE_ENV=production
    SADSOL_APP_ORIGIN=https://sec.example.com
    SADSOL_AUTH_SECRET=<уникальный случайный секрет длиной не менее 32>
    SADSOL_DATABASE_PATH=/var/lib/sadsol-sec/learning.sqlite
    SADSOL_API_PORT=4175

Сохраняйте прежнюю базу и секрет при миграции; не запускайте SSR и standalone
API одновременно как отдельные процессы записи/миграции одной SQLite.
Не записывайте секрет или базу в публичную директорию и не отправляйте в чат.
Для резервного копирования SQLite учитывайте WAL (sqlite online backup либо
копирование согласованной базы после остановки сервиса).

Пример systemd, замените пользователя/пути на фактические:

    [Unit]
    Description=sadsol. sec accounts API
    After=network.target
    [Service]
    Type=simple
    User=sadsol-sec
    Group=sadsol-sec
    WorkingDirectory=/opt/sadsol-sec/current
    EnvironmentFile=/etc/sadsol-sec/api.env
    ExecStart=/usr/bin/node build/api/index.mjs
    Restart=on-failure
    NoNewPrivileges=yes
    PrivateTmp=yes
    ProtectSystem=strict
    ProtectHome=yes
    StateDirectory=sadsol-sec
    UMask=0077
    [Install]
    WantedBy=multi-user.target

API слушает только 127.0.0.1:4175; при конфликте поменяйте порт в настройках
и api-loopback.conf. Замените sadsol-sec-api.conf вариантом api-loopback.conf,
выполните nginx -t и reload. Nginx ограничивает запросы по IP и размеру тела.
Standalone API повторяет ограничения (16 KiB auth, 4 MiB progress), передаёт
проверки Origin, cookies и no-store существующим обработчикам; публичный URL
строится исключительно из SADSOL_APP_ORIGIN. Forwarding-заголовкам от клиента
не доверяет. Не открывайте API-порт в интернет.

## 4. Проверка после выкладки

    curl -I https://sec.example.com/en/home
    curl -I https://sec.example.com/en/home/
    curl -I https://sec.example.com/en.data
    curl -I https://sec.example.com/ru.data
    curl -I https://sec.example.com/en/courses.data
    curl -I https://sec.example.com/runtime/pyodide/0.29.3/pyodide.asm.wasm
    curl https://sec.example.com/api/auth/status

Обычная страница и .data — 200, завершающий слэш — redirect, .data имеет
text/x-script, runtime .wasm application/wasm + CORS. Неизвестные пути — 404
(гостевые API — 503). HTML, service worker и .data revalidate; immutable
только хешированные assets и пять pinned runtime файлов. При замене релиза
переключайте весь каталог атомарно и сохраняйте прежние assets на время активных
вкладок. Проверьте навигацию, RU/EN, браузерный Python, гостевой прогресс.
В аккаунтном режиме — signup/login/logout, запись и чтение прогресса,
отсутствие кэширования и запрет неверного Origin.

В проверочном скрипте scripts/static-preview-test.mjs используется локальный
HTTP-адаптер, имитирующий выбор prerendered файлов и API proxy. Это **не**
production server и не замена nginx -t.

## 5. SEO после согласования домена
Перед переносом готовой статической сборки на сервер подготовьте robots.txt и sitemap.xml.
Генератор берёт только реально существующие публичные страницы /home, /courses, /projects
в обоих языках. Профиль, аккаунт и упражнения в sitemap не включаются.

    node scripts/prepare-seo.mjs --origin=https://sec.sadsol.ru

Замените пример на согласованный HTTPS origin. Генератор создаёт только локальные
файлы; не меняет DNS, не публикует сайт и не обращается к поисковым системам.
На этапах закрытого просмотра не размещайте сборку на публичном домене.

У платформы sec отдельный порт 4175, отдельный системный пользователь и база SQLite;
не переиспользуйте секреты и каталоги другого проекта.
