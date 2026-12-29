# Развёртывание ml.sadsol.ru на ru-vmnano

Нужен публичный IPv4 именно российского VPS. В DNS создайте A-запись `ml` для этого IP (TTL 300 или 3600). На VPS проверьте `hostname` и `getent ahostsv4 ml.sadsol.ru`. Убедитесь, что DNS уже указывает на нужный сервер.

## Готовый релиз
Распакуйте архив на своём компьютере или перенесите архив на VPS. Ниже команды для первого запуска из уже распакованного каталога **sadsol-ml**, содержащего build/client и docs/deploy-static. Сборка и вычисления на VPS не выполняются. Если сайт/конфигурация уже существует, остановитесь и сделайте резервную копию; эти шаги для первой установки.

```bash
hostname
getent ahostsv4 ml.sadsol.ru
test -f build/client/ru/home/index.html
test -f docs/deploy-static/nginx-ml.sadsol.ru-http.conf
test ! -e /etc/nginx/sites-available/sadsol-ml
test ! -e /etc/nginx/sites-enabled/sadsol-ml
```

Если всё верно и каталог проекта распакован, выполните:

```bash
(
set -eu
[ "$(hostname)" = ru-vmnano ]
test ! -e /opt/sadsol-ml/current
test ! -L /opt/sadsol-ml/current
test ! -e /etc/nginx/sites-available/sadsol-ml
test ! -e /etc/nginx/sites-enabled/sadsol-ml
test ! -e /etc/nginx/snippets/sadsol-ml-security-headers.conf
test ! -e /etc/nginx/snippets/sadsol-ml-api.conf
sudo install -d /opt/sadsol-ml/releases /var/www/sadsol-ml-acme /etc/nginx/snippets
release="/opt/sadsol-ml/releases/$(date +%Y%m%d-%H%M%S)"
sudo install -d "$release/build"
sudo cp -a build/client "$release/build/"
sudo ln -s "$release" /opt/sadsol-ml/current
sudo install -m 0644 docs/deploy-static/security-headers.conf /etc/nginx/snippets/sadsol-ml-security-headers.conf
sudo install -m 0644 docs/deploy-static/api-guest.conf /etc/nginx/snippets/sadsol-ml-api.conf
sudo install -m 0644 docs/deploy-static/nginx-ml.sadsol.ru-http.conf /etc/nginx/sites-available/sadsol-ml
sudo ln -s /etc/nginx/sites-available/sadsol-ml /etc/nginx/sites-enabled/sadsol-ml
sudo nginx -t && sudo systemctl reload nginx
)
```

Получите отдельный сертификат через уже установленный Certbot (ACME webroot не затрагивает другие виртуальные хосты):

```bash
sudo certbot certonly --webroot -w /var/www/sadsol-ml-acme -d ml.sadsol.ru
sudo test -f /etc/letsencrypt/live/ml.sadsol.ru/fullchain.pem
sudo test -f /etc/letsencrypt/live/ml.sadsol.ru/privkey.pem
```

Только после успеха замените временный HTTP vhost:

```bash
(
set -eu
sudo test -f /etc/letsencrypt/live/ml.sadsol.ru/fullchain.pem
sudo test -f /etc/letsencrypt/live/ml.sadsol.ru/privkey.pem
sudo cp /etc/nginx/sites-available/sadsol-ml /etc/nginx/sites-available/sadsol-ml.http-backup
sudo install -m 0644 docs/deploy-static/nginx-ml.sadsol.ru.conf /etc/nginx/sites-available/sadsol-ml
if ! sudo nginx -t; then
  sudo cp /etc/nginx/sites-available/sadsol-ml.http-backup /etc/nginx/sites-available/sadsol-ml
  exit 1
fi
sudo systemctl reload nginx
)
curl -I https://ml.sadsol.ru/ru/home
curl -I https://ml.sadsol.ru/runtime/pyodide/0.29.3/pyodide.asm.wasm
curl https://ml.sadsol.ru/api/auth/status
```

При ошибке теста верните HTTP-файл из резервной копии. Не перезапускайте Nginx с невалидной конфигурацией. Все другие сайты и Telegram-сервисы остаются без изменений. Сертификат продлевается Certbot; настройте для плановых продлений reload Nginx после успешного обновления сертификата.

## Аккаунты
Сначала гостевой режим должен открываться по HTTPS. Затем см. [инструкцию отдельного API](README.md#3-опциональный-api-аккаунтов); используйте `SADSOL_APP_ORIGIN=https://ml.sadsol.ru`, отдельный service sadsol-ml, свой файл секрета, каталог SQLite и порт 4174 только на loopback. Проверьте, что порт свободен. Не копируйте секрет в HTML, архив для пользователей или чат.
