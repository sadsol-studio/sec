# Черновик развёртывания sec.sadsol.ru на ru-vmnano

**Не выполнять до выпуска и согласования поддомена.** Действующий ML и остальные сайты не изменять.

Нужен публичный IPv4 именно российского VPS. В DNS создайте A-запись `sec` для этого IP (TTL 300 или 3600). На VPS проверьте `hostname` и `getent ahostsv4 sec.sadsol.ru`. Убедитесь, что DNS уже указывает на нужный сервер.

## Готовый релиз
Распакуйте архив на своём компьютере или перенесите архив на VPS. Ниже команды для первого запуска из уже распакованного каталога **sadsol-sec**, содержащего build/client и docs/deploy-static. Сборка и вычисления на VPS не выполняются. Если сайт/конфигурация уже существует, остановитесь и сделайте резервную копию; эти шаги для первой установки.

```bash
hostname
getent ahostsv4 sec.sadsol.ru
test -f build/client/ru/home/index.html
test -f docs/deploy-static/nginx-sec.sadsol.ru-http.conf
test ! -e /etc/nginx/sites-available/sadsol-sec
test ! -e /etc/nginx/sites-enabled/sadsol-sec
```

Если всё верно и каталог проекта распакован, выполните:

```bash
(
set -eu
[ "$(hostname)" = ru-vmnano ]
test ! -e /opt/sadsol-sec/current
test ! -L /opt/sadsol-sec/current
test ! -e /etc/nginx/sites-available/sadsol-sec
test ! -e /etc/nginx/sites-enabled/sadsol-sec
test ! -e /etc/nginx/snippets/sadsol-sec-security-headers.conf
test ! -e /etc/nginx/snippets/sadsol-sec-api.conf
sudo install -d /opt/sadsol-sec/releases /var/www/sadsol-sec-acme /etc/nginx/snippets
release="/opt/sadsol-sec/releases/$(date +%Y%m%d-%H%M%S)"
sudo install -d "$release/build"
sudo cp -a build/client "$release/build/"
sudo ln -s "$release" /opt/sadsol-sec/current
sudo install -m 0644 docs/deploy-static/security-headers.conf /etc/nginx/snippets/sadsol-sec-security-headers.conf
sudo install -m 0644 docs/deploy-static/api-guest.conf /etc/nginx/snippets/sadsol-sec-api.conf
sudo install -m 0644 docs/deploy-static/nginx-sec.sadsol.ru-http.conf /etc/nginx/sites-available/sadsol-sec
sudo ln -s /etc/nginx/sites-available/sadsol-sec /etc/nginx/sites-enabled/sadsol-sec
sudo nginx -t && sudo systemctl reload nginx
)
```

Получите отдельный сертификат через уже установленный Certbot (ACME webroot не затрагивает другие виртуальные хосты):

```bash
sudo certbot certonly --webroot -w /var/www/sadsol-sec-acme -d sec.sadsol.ru
sudo test -f /etc/letsencrypt/live/sec.sadsol.ru/fullchain.pem
sudo test -f /etc/letsencrypt/live/sec.sadsol.ru/privkey.pem
```

Только после успеха замените временный HTTP vhost:

```bash
(
set -eu
sudo test -f /etc/letsencrypt/live/sec.sadsol.ru/fullchain.pem
sudo test -f /etc/letsencrypt/live/sec.sadsol.ru/privkey.pem
sudo cp /etc/nginx/sites-available/sadsol-sec /etc/nginx/sites-available/sadsol-sec.http-backup
sudo install -m 0644 docs/deploy-static/nginx-sec.sadsol.ru.conf /etc/nginx/sites-available/sadsol-sec
if ! sudo nginx -t; then
  sudo cp /etc/nginx/sites-available/sadsol-sec.http-backup /etc/nginx/sites-available/sadsol-sec
  exit 1
fi
sudo systemctl reload nginx
)
curl -I https://sec.sadsol.ru/ru/home
curl -I https://sec.sadsol.ru/runtime/pyodide/0.29.3/pyodide.asm.wasm
curl https://sec.sadsol.ru/api/auth/status
```

При ошибке теста верните HTTP-файл из резервной копии. Не перезапускайте Nginx с невалидной конфигурацией. Все другие сайты и Telegram-сервисы остаются без изменений. Сертификат продлевается Certbot; настройте для плановых продлений reload Nginx после успешного обновления сертификата.

## Аккаунты
Сначала гостевой режим должен открываться по HTTPS. Затем см. [инструкцию отдельного API](README.md#3-опциональный-api-аккаунтов); используйте `SADSOL_APP_ORIGIN=https://sec.sadsol.ru`, отдельный service sadsol-sec, свой файл секрета, каталог SQLite и порт 4175 только на loopback. Проверьте, что порт свободен. Не копируйте секрет в HTML, архив для пользователей или чат.
