# Карта фактического покрытия (29 декабря, 09:47 МСК)
Пункты относятся к плану 59 курсов в `security-curriculum.md`. Это карта тем, не заявление о завершении программы или результате обучения. «Есть» означает наличие материала, «частично» — требуется отдельное углубление или практика.

| Пункты плана | Текущий материал | Оставшаяся работа |
|---|---|---|
| 1, 2, 4, 5, 6, 7, 8 | digital-foundations, linux-foundations, python-foundations, sql-data, developer-tools, security-foundations, identity-access | вычитать путь новичка, углубить ABAC и жизненный цикл; добавлены самостоятельные задачи и сохранение результатов лабораторий |
| 3 | bash-foundations (4 урока, терминал форматирования и 3 разбора вывода), developer-tools-shell/pipeline; linux-foundations | углубить сценарии с аргументами/функциями и периодическими отчётами; самостоятельные локальные задания |
| 9, 10, 11, 12 | network-addressing, network-routing, network-transport, network-http-tls, network-dns | добавлены письменные практикумы и три проверки границ CIDR; ещё нужен большой независимый проект маршрутов |
| 13, 14 | network-flow-analysis (4 урока, фильтры и три задания), интерактив сегментации, DNS-логи и SOC telemetry | более глубокие задачи сегментации и проект диагностики покрытия |
| 15, 16, 19 | audit-methodology, grc-risk-management, security-engineering-design | углубить доказательную методику и разбор итогового отчёта |
| 17, 18, 20 | appsec-web-foundations, appsec-api-security, linux-foundations, audit-config-review (4 урока, реестр контроля), audit-capstone (Cedar, 4 урока и итоговый пакет), проекты audit-methodology | дополнительные независимые варианты капстоуна |
| 21–24 | red-team-exercises, purple-team-validation, purple-exercise-workshop (Orchard, 4 урока и метрики) | больше самостоятельных вариативных tabletop-упражнений; без функций атак/эксплуатации |
| 25–27 | soc-telemetry, soc-sql, soc-detection-quality | независимая работа по нескольким эпизодам |
| 28–32 | soc-incident-response, soc-sql, soc-detection-quality, soc-investigations (4 урока, очередь и проект смены) | более крупные независимые кейсы с полноценной таблицей событий |
| 33–35 | devsecops-fundamentals, devsecops-supply-chain | углубить автоматические регрессии политик |
| 36–39 | devsecops-containers, devsecops-iac (4 урока, реестр плана), cloud-recovery (4 урока, RPO/RTO), release gate, security-engineering-design | итоговый проект DevSecOps, более глубокая автоматическая проверка политик |
| 40–46 | appsec-web-foundations, appsec-api-security, appsec-defensive-regression (4 урока и 8 контрольных случаев), security-engineering-design | глубже защита файлов, безопасный код и отказоустойчивость |
| 47 | проекты всех 3 AppSec курсов, Cedar и Atlas | отдельный расширенный учебный вариант с независимыми артефактами |
| 48, 49, 50 | crypto-foundations, crypto-applied-controls (4 урока, HMAC на Web Crypto, подписи и ключи), TLS review, supply-provenance | дополнительные практики подписи и модели безопасного шифрования |
| 51, 52 | dfir-evidence, dfir-timeline (4 урока, коррекция часов и интервалы, проект), soc-sql-timeline, incident-review | более крупный итоговый DFIR-кейс, независимые источники |
| 53, 54 | cloud-identity, cloud-recovery, devsecops-iac, cloud-boundary-controls (4 урока, 6 конфигураций, сеть и аудит) | дополнительные варианты конфигураций и контроля совместной ответственности |
| 55, 56 | grc-risk-management | углубить исключения и аудит контроля |
| 57 | security-engineering-design, security-capstone (4 урока и сквозная работа Atlas) | вариативность и более крупные специализированные проекты |
| 58 | ai-security-foundations | дополнительные проверяемые интерактивы безопасной интеграции и оценки |
| 59 | security-capstone: Atlas, сквозные документы и приёмка | расширить объём независимых артефактов и вариантов; проверить путь целиком |

Приоритет очереди: дополнительные специализированные проекты DevSecOps и DFIR, AI Security, независимые варианты заданий после разбора, педагогическая вычитка/глубина, реальные видеопроверки и независимая проверка Nginx/API перед релизом. Не создавать курсы с заглушкой ради числа 59. Объединённые темы не считать завершёнными отдельными курсами.

## Обновление, второй этап
В 13 уроках DFIR, SOC, IaC, Cloud Recovery, AI Security, AppSec, Purple Team и сквозного капстоуна появились 26 проверяемых упражнений и оригинальные разборы. Итоговые проекты DFIR timeline, DevSecOps IaC и AI Security теперь имеют данные CSV, самостоятельный отчёт и проверяемый программный этап (по 7 проверок). Проведены инвентаризация всех 208 прежних видеоблоков и 7 замен тематических источников; см. [отчёт](ADVANCED_PRACTICE_REVIEW.md). Полноценное педагогическое покрытие 59 запланированных тем остаётся целью, не подтверждённым результатом.
