# Проверяемые источники для углубления sadsol. sec

Дата: 29.12.2026. Дополнение к `docs/LECTURE_AUDIT_2026-12-29.md`, базовый аудит коммита b1f52c1, актуальная ветка при начале исследования 80f582a. Этот документ — предложения к конкретным урокам, а не сообщение о внесённых изменениях. Репозиторий не изменялся.

## Как читать и внедрять

- **Ссылка автора** означает, что конкретный YouTube ID получен непосредственно из авторской учебной страницы; **официальное описание** — индексированная публикация самого автора/организации содержит соответствующие название, ID и заявленную тему. Содержимое роликов полностью не просмотрено. Проигрывание и возможность встройки на реальных устройствах не подтверждены, прямое открытие YouTube в среде часто возвращает ошибку.
- В таблице «начало» указано только там, где само описание автора публикует соответствующую главу. Если времени нет, проверен лишь тематический раздел или название всего ролика. Не присваивать непроверенное время и не обещать, что видеоматериал целиком покрывает теорию урока.
- Для длинных лекций выделять соответствующую главу, не требовать просмотра всего ролика в пределах 26–30 минут теории. Не считать просмотр равноценным освоению навыка.
- Записи не скачивать и не копировать; использовать разрешённую встройку и авторские ссылки. Kaltura, RuTube, запись на сайте автора — отдельные внешние материалы; не преобразовывать их в фиктивные YouTube ID. Наличие бесплатной записи не подтверждает открытую лицензию на копирование или перевод.
- Материалы подобраны по защитным и фундаментальным темам, без сценариев эксплуатации, атакующих инструментов и активных внешних проверок. Практика остаётся на учебных данных и синтетических журналах.

## 1. Русскоязычная основа: Андрей Созыкин, авторский курс «Компьютерные сети»

[Актуальный учебный курс](https://asozykin.ru/courses/networks_online) и [авторский архив 2015](https://asozykin.ru/courses/networks_2015). Оба списка содержат ссылки на конкретные лекции; YouTube ID получены переходом по ссылкам автора, а не из стороннего агрегатора. Заголовки записаны согласно странице курса. Язык русский. Для записей архива использовать только фундаментальные протокольные концепции, перепроверять актуальность деталей. Страница актуального курса также содержит официальные ссылки на VK/Дзен для ряда записей. Ниже времена начала глав не указаны, поскольку авторская страница не публикует таймкоды. Каждая запись — самостоятельная лекция по названной теме, а не непроверенный временной фрагмент общего курса.

| Урок платформы | YouTube ID | Название лекции (авторская страница) | Тема и ограничение |
|---|---|---|---|
| network-layers | U9FBBlyAkug | Модель OSI | Слои и их назначение, полезно на вводном уроке. |
| network-layers | DI8KbPUMcac | Модель и стек протоколов TCP/IP | Сопоставление сетевых уровней; можно использовать вместо первого ролика или как дополнение. |
| network-layers | sHHg-Ni3eIU | Передача пакетов на сетевом и канальном уровнях | Архив: путь пакета и разграничение уровней, отдельный материал если нужен. |
| network-ipv4 | Uj1XQgRXYOc | IP-адреса, часть 1 | Архив: IPv4-адресация; подтверждено авторской ссылкой и индексом видео. |
| network-cidr | hSnXwFE0dqU | IP-адреса, часть 2 | Архив: продолжение адресации; конкретную главу CIDR ещё сверить; для однозначного тематического соответствия также есть Kurose §4.3 ниже. |
| network-ipv6 | Y4l8ScRLrf4 | Протокол IPv6 | Архив: основы IPv6. |
| network-ipv6 | KRAKAAJTxTg | Адреса IPv6 | Архив: структура адресов IPv6. Уместно в теории по адресу/префиксу. |
| network-local-link | WcdwSJrTFA0 | MAC адреса | Архив: канальные адреса, не IP. |
| network-local-link | 5hllhU_5vtY | Технология Ethernet | Архив: базовая технология канального уровня. |
| network-switching-vlan | Ig4WoXWzhNc | VLAN | Архив: специализированное видео по VLAN. |
| network-switching-vlan | bdbsPC3b09A | Коммутаторы Ethernet | Архив: дополнительно объясняет коммутаторы; не заменяет отдельный урок VLAN. |
| network-route-choice | kZqqk1tixfk | Протокол IP: маршрутизация | Архив: базовая маршрутизация. |
| network-dns-dhcp | uZJ8WVdw-Ck | Протокол DHCP | Архив: получение сетевых настроек; DNS объяснять отдельным роликом. |
| network-dns-dhcp и dns-resolver | I4QWeWH-D8o | Система доменных имен DNS | Имена и разрешение, вместо общего ролика о компьютерных сетях. |
| dns-status | m4IydNQd7BY | Протокол DNS | Протокол; покрытие конкретных кодов ответа требует просмотра. |
| dns-resolver | QvI0XPQR-74 | Типы записей DNS | Типы записей, дополнительная лекция. |
| dns-observability | bVdMHrQGd60 | Защищенные протоколы DNS | Основа защищённых DNS-протоколов, не лекция о построении логирования. |
| dns-observability | W3xblhBZYpY | Протокол DNSSEC | Тема достоверности DNS-ответов; наблюдаемость и критерии доказательств остаются отдельным блоком. |
| network-nat-path | L1JtmAiSaFQ | Трансляция сетевых адресов (NAT) | Архив: специализированная лекция по NAT, не доказательство политики безопасности. |
| transport-ports | f3HJXma4huw | Транспортный уровень | Общие понятия транспортного уровня, порты и приложения уточнить в теории. |
| transport-ports | 1zK6bbqMG2o | Протокол UDP | UDP как отдельный транспортный протокол. |
| transport-service | Y0UrDjwmDk0 | Протокол TCP | Основы TCP; логи транспортных сервисов в самостоятельной практике. |
| transport-reliability | TumJJ0LeROs | Протокол TCP: скользящее окно | Специализированная часть о передаче данных и окнах; полноту темы потери/подтверждения сверить с оригинальным материалом. |
| transport-reliability | ju3_xfbhxy0 | Установка соединения в ТСP | Отдельная тема установления соединения, не замена надёжности. |
| transport-latency | MnwPIwucFLs | Протокол TCP: управление потоком | Обзорно к управлению передачей. |
| transport-latency | HDnzeS24tdg | Протокол TCP: управление перегрузкой | Обзорно к задержкам/пропускной способности; метрики наблюдаемости отдельно. |
| http-exchange | I_ReFF3qiQ8 | Протокол HTTP | Специализированная лекция HTTP. |
| http-exchange | AMonMSmVUeI | Кэширование в HTTP | Дополнительная углублённая тема, не основная лекция о запросах. |
| api-schema | oOf3brYvzSk | HTTP API | Основы HTTP API; безопасность и валидацию контрактов разбирать отдельно. |
| tls-certificate | 0kavXRgQ2G0 | Протокол TLS. Аутентификация | Подходящая тематическая лекция по аутентификации TLS; конкретный разбор проверки цепочки сертификатов требуется сверить. |
| tls-certificate | XbFyRs2UGW4 | Протокол TLS | Общая лекция TLS. |
| tls-certificate | JZFRIDUYN1M | Установка соединения TLS | Дополнение про согласование TLS. |
| http-exchange | D33Ndt_TxtQ | Протокол HTTPS | Защищённый веб-транспорт, после HTTP и TLS. |
| network-segment-evidence | 9r6z9qggSIc | Межсетевые экраны | Архив: общие принципы межсетевых экранов, не упражнение по эксплуатации; правила текущей политики и доказательства сегментации — на учебном наборе данных. |

Другой качественный русский источник: [ТПУ — «Лекция 3 — Сетевые основы: адресация и подсети»](https://rutube.ru/video/3f640b50e456bd74bf3cbbbffc63054e/), Александр Фадеев, Инженерная школа IT и робототехники ТПУ, 19.10.2026, 01:22:31. Описание издателя перечисляет уровни OSI/TCP-IP, Ethernet/MAC, коммутацию/VLAN, IPv4/CIDR/маски и IPv6. Это длинная запись, поэтому использовать как внешнюю дополнительную лекцию с отдельно проверяемыми главами, не как обязательное целое для одного урока.

## 2. Сети, англоязычная программа и специализация по потокам

[Авторский курс Computer Networking: a Top-Down Approach](https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm), J. F. Kurose, K. W. Ross (UMass Amherst). На страницах разделов есть официальные видео, конспекты и проверочные задания. Предпочесть RU видео Созыкина для основ по выбору ученика; EN видео могут служить второй альтернативой.

| Уроки | ID / источник | Название, автор, подтверждение | Тематическая глава / время |
|---|---|---|---|
| network-ipv4, network-cidr, network-dns-dhcp | qBxDA1Uy7P8; [раздел 4 курса](https://gaia.cs.umass.edu/kurose_ross/videos/4/) | How does the Internet Protocol work - IP Network Layer, Computer Networks Ep. 4.3.1, Kurose & Ross; официальное описание YouTube | IP-заголовки, подсети, адреса, DHCP — заголовок и описание подтверждены. Время не опубликовано. |
| network-ipv4 / cidr / ipv6 / nat | sdIpLuIR1ZY, H9DivCEFuUg; [§4.3](https://gaia.cs.umass.edu/kurose_ross/videos/4/) | The Internet Protocol, часть 1 и часть 2; ссылка автора | Официальный раздел охватывает IPv4, addressing, NAT, IPv6. Авторская страница прямо связывает ID и части; по отдельной части не выводить непроверенный точный таймкод. |
| network-local-link | w_2l9bsN4cE; [раздел 6 курса](https://gaia.cs.umass.edu/kurose_ross/videos/6/) | MAC Addresses, ARP, and Ethernet - Network Link Layer, Ep. 6.4.1; официальное описание | MAC, ARP, Ethernet и LAN. Начало конкретной лекции. |
| network-switching-vlan | 7SjUycd63PY; [§6.4](https://gaia.cs.umass.edu/kurose_ross/videos/6/) | Ethernet Switches and VLANs - Network Link Layer, Ep. 6.4.3; официальное описание | L2-коммутация, обучение MAC-таблиц, VLAN. Время не опубликовано. |
| http-exchange | S9GEPaQ1lFs; [§2.2](https://gaia.cs.umass.edu/kurose_ross/videos/2/) | 2.2 The Web and HTTP (part 1); ссылка автора и совпавший индекс | HTTP, соединения, запросы/ответы и cookie согласно программе. |
| dns-resolver | 6lRcMh5Yphg; [§2.4](https://gaia.cs.umass.edu/kurose_ross/videos/2/) | 2.4 The Domain Name System (DNS), ссылка автора и совпавший индекс | Протокол DNS. Время не опубликовано. |
| network-flow-fields | 5r_FqspEI8g | Unlock traffic visibility across your network; Google Cloud, 15.07.2025, официальное описание | **5:50 (350)** — автор указывает поля потока и метаданные. |
| network-flow-volume | 5r_FqspEI8g | Та же специализированная лекция Google Cloud | **7:44 (464)** — агрегирование потоков; **8:13 (493)** — сравнение периодов. Нужны отдельные локальные задачи на неизвестные значения. |
| network-segment-evidence | 5r_FqspEI8g | Та же лекция | **8:41 (521)** и **8:52 (532)** — диагностика сети в контексте потока. Использовать только как иллюстрацию защитной наблюдаемости, не как инструкцию к проверке чужой сети. |
| network-flow-brief | 5r_FqspEI8g | Та же лекция, общий тематический пример | **10:10 (610)** — анализ сетевых потоков в описании автора. Учебный отчёт самостоятельно, не переписывать готовую презентацию. |

Обязательные чтения по flow metadata: [Google Cloud VPC Flow Logs records](https://docs.cloud.google.com/vpc/docs/about-flow-logs-records), [AWS flow log records](https://docs.aws.amazon.com/vpc/latest/userguide/flow-log-records.html). Сопоставить пять полей потока, интервал агрегации, контекст наблюдения, отсутствующие значения и ограничения выводов. Материал про диагностику адресов, NAT, сегментацию применяется только на синтетических таблицах и конфигурациях. Для http-proxy и http-privacy пока не подтверждена узкая новая видеолекция; не подменять её общей HTTP лекцией. Углублять теорию по отдельным механизмам, точный видеоматериал искать дальше.

## 3. SOC, метрики, нормализация и доказательства

| Урок | ID / источник | Название и автор | Проверенная тема и глава |
|---|---|---|---|
| soc-event-fields | FStpHl0NRM8; [Microsoft Sentinel, Module 4](https://learn.microsoft.com/en-us/azure/sentinel/skill-up-resources#module-4-data-collection) | Data Collection Scenarios, Microsoft; ID прямо найден на официальной странице и название указано в её тексте | Сбор событий, контекст, классификация источников. Точное YouTube название отдельно не подтверждено, время не подтверждено. |
| soc-utc, dfir-correlation | Cf4wu_ujhG4; [Module 9](https://learn.microsoft.com/en-us/azure/sentinel/skill-up-resources) | The Advanced SIEM Information Model (ASIM): Now Built into Microsoft Sentinel, Microsoft Security Community; ссылка HTML и официальное описание | Нормализация разнородных схем телеметрии. UTC/коррекция часов прямо не подтверждены, добавлять теорию и отдельную практику. |
| soc-investigation-scope / dfir-inventory | LgGpSJxUGoc; [Module 5](https://learn.microsoft.com/en-us/azure/sentinel/skill-up-resources#module-5-log-management) | Manage your log lifecycle with new methods for ingestion, archival, search, and restoration, Microsoft Security Community | Логирование, архив, восстановление материала. Не подтверждает методику целостности доказательств; сфера применимости — хранение и доступность. |
| soc-shift-handoff / incident-review | 0REgc2jB560; [Module 16](https://learn.microsoft.com/en-us/azure/sentinel/skill-up-resources#module-16-handling-incidents) | Decrease Your SOC’s MTTR by Integrating Microsoft Sentinel with Microsoft Teams, Microsoft Security Community; подтверждённый ID HTML и публикации | Координация аналитиков на инциденте; передачи смены и критерии отчёта — отдельно. |
| detection-metrics, purple-metrics | Lb1-iNIOLBw; [Stanford CS229 Summer 2019 — Lecture 21](https://cs229.stanford.edu/summer2019/syllabus.html) | Stanford CS229: Machine Learning, Lecture 21 - Evaluation Metrics, Anand Avati, Stanford Online. Авторские главы опубликованы на YouTube | **13:40 (820)** — матрица классификации, **15:05 TP**, **15:56 TN**, **16:28 FP**, **16:49 FN**; **20:29 (1229)** precision, **23:15 (1395)** recall, **33:48 (2028)** F-score. Применить определения к синтетическому SOC-набору. |
| detection-cost | Lb1-iNIOLBw | Та же лекция Stanford | **35:40 (2140)** — changing threshold; математическое основание выбора порога. Стоимость ошибок, риск пропуска и нагрузка аналитиков — самостоятельное задание, не заявлять, что лекция о стоимости SOC. |
| soc-shift-metrics | 0REgc2jB560 | Официальный Microsoft Sentinel webinar о снижении MTTR | Тематически только MTTR и командное взаимодействие; скорость/очереди/производительность в собственной теории, не заявлять полное покрытие. |
| soc-event-fields / cloud-audit-evidence | [RU запись Yandex Cloud](https://yandex.cloud/ru/events/784) | Сценарии сбора, хранения и анализа аудитных логов облачных сервисов, Андрей Лаврецкий, Yandex Cloud, 17.04.2023. На странице стоит «Есть запись». | Сбор журналов приложений, ОС и Kubernetes, интеграция SIEM. YouTube ID и главу не угадывать; внешний материал. |

[Google ML Crash Course: Accuracy, recall, precision](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall) — первичное чтение для метрик, в том числе дисбаланс классов, выбор метрики с учётом стоимости ошибочных решений. [Microsoft Sentinel workbooks documentation](https://learn.microsoft.com/en-us/azure/sentinel/monitor-your-data) — визуализация результатов. Для отчётов не считать iGiPpD_-10M подтверждённым названием самого видео, потому что подтверждена только подпись Workbooks training на странице модуля 13.

## 4. DFIR и инциденты: научные источники и ограничения вывода

| Урок | ID / источник | Название и автор | Подтверждённая тема, ограничения |
|---|---|---|---|
| dfir-clock-correction, dfir-gaps | _IcnEFqwHxo | MAC Times, Mac Times, and More — SANS Digital Forensics & Incident Response Summit 2017, Lee Whitfield, SANS Institute, 30.09.2017. Первичная публикация SANS. | Значение временных меток Windows/macOS и обоснованность утверждения о времени события. Не специальная лекция о UTC и не современное руководство по инструменту. Время не опубликовано. |
| dfir-integrity, dfir-custody, dfir-report | [NIST: Webinar on Digital Investigation Techniques](https://www.nist.gov/news-events/events/2022/06/webinar-digital-investigation-techniques-nist-scientific-foundation) | NIST scientific foundation review, 01.06.2022, записанный вебинар на официальной странице | Научная основа анализа цифровых доказательств и ограничения методов. Kaltura, без YouTube ID. Не утверждать, что покрыты все детали custody; отдельный источник ниже. |
| dfir-inventory | [NIST Forensics Day 2.1](https://www.nist.gov/video/forensicsnist-day-21) | Forensics@NIST Day 2.1 — официальный NIST | Программа Digital Evidence и обзор NIST Digital Evidence Program; видеозапись Kaltura, фактические начала глав не подтверждены (время программы — не смещение в видеоплеере). |
| incident-recovery / incident-review | [NIST IR recommendations SP 800-61 r3](https://csrc.nist.gov/pubs/sp/800/61/r3/final) | Официальная актуальная публикация NIST, апрель 2025 | Не видеозапись; использовать как источник теории жизненного цикла реагирования и проверки планов, а не восстанавливать старые версии в теории как актуальные. |
| purplelab-design, purplelab-summary, red-team-tabletop | I_K8zGDCgt4 | Cyber Test, Training, & Exercise (TT&E) Overview, Mike Green, Optic Cyber, 06.04.2023, собственная лекция автора | Планирование тестирования/обучения/согласованного учения и проверка планов реагирования. Без требований практической эксплуатации. Время глав не опубликовано. |
| purplelab-retest, recovery-exercise | [ISACA: Cybersecurity Incident Response Exercise Guidance](https://www.isaca.org/resources/isaca-journal/issues/2022/volume-1/cybersecurity-incident-response-exercise-guidance) | Публикация ISACA, не видео | Фасилитация, сбор наблюдений, итоговый отчет и улучшения. Для учений применять только процесс и учебные безопасные сценарии. |

Для DFIR integrity/custody обязательное дополнение: [NIST Evidence Management](https://www.nist.gov/topics/forensic-science/evidence-management), [Digital and Multimedia Evidence](https://www.nist.gov/forensic-science/digital-and-multimedia-evidence). Узкий видеоматериал по цепочке хранения с подтверждённым авторским происхождением/содержанием ещё не найден. Не считать Microsoft Defender обзором цифровой криминалистики, а анализ хронологии проводить на предоставленных синтетических артефактах.

## 5. Cloud recovery, cloud boundaries и identity

| Урок | ID / источник | Название и автор | Проверенная тема и глава |
|---|---|---|---|
| cloud-storage-classification | EDE7auxyeX8 | Azure storage and identity, AZ-900, Video 4, Microsoft Learn, Alexandra Zakharova; первичная публикация | Хранилище и идентичность/доступ. Точные главы не подтверждены. |
| cloud-network-segments | OWmC6K1O6lo | Azure architecture and networking, AZ-900, Video 3, Microsoft Learn, Alexandra Zakharova; первичная публикация | Архитектура и сети Azure. Узкая проверка сегментации должна быть в собственной практике. |
| cloud-change-acceptance / cloud-audit-evidence | dHdvHqKCPHw | Azure management and governance, AZ-900, Video 5, Microsoft Learn, Alexandra Zakharova | Общие принципы governance, compliance, management, monitoring. Критерии приёмки нужно объяснять отдельно. |
| recovery-objectives / recovery-backup-evidence / recovery-dependency | E073XISxrSU; [AWS page](https://aws.amazon.com/video/watch/173a403d06b/) | AWS re:Invent 2023 - Backup and disaster recovery strategies for increased resilience (ARC208), AWS Events | Восстановление архитектуры и данных, стратегии, RTO/RPO. Точный сегмент по зависимостям пока не подтвержден. |
| recovery-exercise | IiXFN-ka_Ts | AWS Backup Restore testing Demo, Amazon Web Services; первичный официальный ролик | Проверка восстановления EBS и валидирование восстановленного тома. Начало главы не опубликовано. |
| cloud-audit-evidence / soc-event-fields | [Yandex Cloud RU, запись](https://yandex.cloud/ru/events/784) | Андрей Лаврецкий, Сценарии сбора, хранения и анализа аудитных логов облачных сервисов | Журналы и SIEM, см. выше. |
| cloud-change-acceptance / audit-config-remediation-plan | [Yandex Cloud RU, запись](https://yandex.cloud/ru/events/1577) | Как автоматизировать безопасность облака: от комплаенса до Kubernetes, официальный вебинар Yandex Cloud, Рами Мулейс и Полина Спиридонова (источник содержит список спикеров) | Общая автоматизация контроля облака и compliance; внешний материал с вендорской спецификой. Точные главы не подтверждены. |

Чтения: [Azure architecture and services](https://learn.microsoft.com/en-us/training/paths/az-900-describe-core-azure-services/), [Azure monitoring tools](https://learn.microsoft.com/en-us/training/modules/describe-monitoring-tools-azure/), [AWS restore testing validation](https://docs.aws.amazon.com/aws-backup/latest/devguide/restore-testing-validation.html), [AWS Well-Architected: validate disaster recovery](https://docs.aws.amazon.com/wellarchitected/latest/framework/rel_planning_for_recovery_dr_tested.html). В русском варианте [Стандарт по защите облачной инфраструктуры](https://yandex.cloud/ru/docs/security/standard/all), [Разделение ответственности](https://yandex.cloud/ru/docs/security/respons), [Требования к аутентификации и управлению доступом](https://yandex.cloud/ru/docs/security/standard/authentication). Вендорские примеры не переносить без сверки на другие облачные сервисы.

[Образовательный трек Security-инженер Yandex Cloud](https://yandex.cloud/ru/training/security): бесплатное изучение теории, практика на облачных ресурсах может быть платной. Не связывать бесплатность sadsol. sec с необходимостью платного облака: использовать источники для изучения теории, собственные интерактивы и задачи — бесплатные локальные.

## 6. DevSecOps, SBOM, происхождение артефакта, секреты и проверка

| Урок | ID / источник | Название и автор | Подтверждённая тема и глава |
|---|---|---|---|
| supply-sbom | 53GSs_e0CCA | Securing the Modern Software Supply Chain: A Beginner's Guide To SLSA, SBOM, and Beyond, Yash Sharma (Meshery), Yash Pimple (Chainguard), CNCF, опубликовано в 2025 г.; первичное описание | Обзор SBOM/SLSA/Sigstore; время глав не опубликовано. |
| supply-provenance | eqv4aR6LFeg; [официальная страница OpenSSF](https://openssf.org/event/slsa-security-for-builds/) | SLSA, A Security Paradigm For Your Builds, Teja Kummarikuntla | Происхождение, аттестация и достоверность артефакта, инструменты проверки. Время главы не опубликовано. |
| supply-secret-lifecycle | eA_9WwYwXp0 | Introduction to Vault, Armon Dadgar, HashiCorp, 01.10.2025, официальный ролик | **5:41 (341)** — Secret lifecycle management; **4:43 (283)** — Centralize and secure access, **18:45 (1125)** — Auditing and policy. |
| iac-state-secrets | S4zPbj3XLTU | Terraform 1.10: Ephemeral resources & values, Elif Samedin, HashiCorp, 10.03.2025 | Защита чувствительных значений в state/plan; временные значения. Время не опубликовано. |
| iac-regression | ZFLWA1kQ3ls | Introduction to Terraform, Armon Dadgar, HashiCorp | **10:13 (613)** — Policy as code; исходный ID тематично применён в этом уроке, не переносить главу на state/secrets. |
| devsecops-secrets | eA_9WwYwXp0 | Introduction to Vault | 5:41 — жизненный цикл, 18:45 — аудит и политика; CI/CD-специфичные права и проверку оставлять в собственной теории. |
| devsecops-pipeline / supply-provenance / supply-remediation | [Yandex Cloud RU, запись](https://yandex.cloud/ru/events/837) | Как выстроить пайплайн безопасной разработки в Yandex Cloud, Мария Зубченко, Yandex Cloud | Официальная страница подтверждает обсуждение проверки образов, подписи, защиты инфраструктуры и SLSA; временной сегмент и YouTube ID не подтверждены. Дополнительный материал, не заменять локальную практику вендорской инструкцией. |
| supply-sbom / grc-control-evidence | [Linux Foundation](https://www.linuxfoundation.org/webinars/understanding-the-state-of-software-bill-of-materials-readiness) | Understanding The Role Of Software Bill Of Materials In Cybersecurity Readiness, Linux Foundation Research, SPDX/OpenChain/OpenSSF | Границы SBOM и его роль в готовности; доступность записи без регистрации не подтверждена, не обязательная часть. |

Чтения из первичных источников: [GitHub Actions Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use), [Terraform Manage sensitive data](https://developer.hashicorp.com/terraform/language/manage-sensitive-data), [Terraform state](https://developer.hashicorp.com/terraform/language/state), [HashiCorp Secure Lifecycle Management](https://www.hashicorp.com/en/lp/secure-lifecycle-management-with-hc). Для supply-remediation требуется отдельная лекция об оценке изменения зависимостей и безопасных критериях выпуска; найденный видеоматериал о SBOM/SLSA не подменяет её полностью. Аналогично container-storage-network/container-release-check требуют отдельных лекций о resource limits, томах, rollout, readiness и восстановлении; не считать их покрытыми общим «Securing Kubernetes».

## 7. GRC, риск и карта управленческих действий

| Урок | Источник | Что подтверждено |
|---|---|---|
| grc-assets / grc-control-evidence | [NIST: Implementing CSF 2.0 — The Why, What, and How](https://www.nist.gov/video/csf-20-webinar-series-implementing-csf-20-why-what-and-how) | Первичная официальная лекция NIST (Daniel Eliot, Amy Mahn, Stephen Quinn), загружена 21.03.2025; действия по внедрению CSF, коммуникация специалистов/руководства, инструменты. Kaltura; не YouTube. |
| grc-profile | [NIST CSF 2.0 — Community Profiles Webinar](https://www.nist.gov/video/nist-csf-20-community-profiles-webinar) | NCCoE, 23.04.2024; подтверждённая официальная запись о community profiles. Kaltura, глава не подтверждена. |
| grc-risk-register | [NIST IR 8286 rev.1](https://csrc.nist.gov/pubs/ir/8286/r1/final) | Официальное чтение об интеграции cybersecurity и enterprise risk management, risk registers. Видеоролик-пример: yXd9NATDTzY, Risk Registers 101: Everything You Need to Know to Get Started, собственная образовательная запись канала Study GRC от 15.01.2025; не официальная трактовка NIST. Главы автора **34:21 (2061)** Creating the Risk Register, **36:48 (2208)** Qualitative vs Quantitative Risk Assessment, **39:05 (2345)** Prioritizing Risks, **41:19 (2479)** Ownership and Monitoring. Предпочитать NIST для нормативных определений; допустим только как дополнительная лекция после проверки качества. |
| grc-control-evidence / audit-config-exceptions | [NIST CSF 2.0 Govern event](https://www.nist.gov/news-events/events/2025/10/csf-20-webinar-series-deep-dive-csf-20-govern-function-improve) | Julie Chua, Nahla Ivy, Daniel Eliot, 07.10.2025. Официальная программа о функции Govern, ответственности и интеграции с ERM. Страница содержит программу события, но отдельная запись этого вебинара не подтверждена; не утверждать, что он доступен. |

## 8. AI governance, границы полномочий и наблюдаемость

| Урок | ID / источник | Название и автор | Проверенная тема и глава |
|---|---|---|---|
| ai-data-governance | JGyf5F6kdRw; [Google SAIF](https://saif.google/secure-ai-framework) | Securing your AI inference pipeline, Sita Lakshmi Sangameswaran, Google Cloud Tech, 24.01.2025. Авторская публикация с главами | **3:20 (200)** — Trustworthy model sources, **4:10 (250)** — Model signatures & verification. Покрывает исходные модели и их проверку; учёт происхождения наборов данных пояснить отдельным чтением. |
| ai-trust-boundaries | JGyf5F6kdRw | Та же лекция Google Cloud | **5:22 (322)** — Locking down model access. Покрывает модели полномочий; не утверждать специальное покрытие всех аспектов недоверенных данных. |
| ai-evaluation | XFBsyOcTA4k; [официальная Microsoft Learn страница](https://learn.microsoft.com/en-us/shows/learn-live/microsoft-learn-ai-skills-challenge-ep06-train-a-model-and-debug-it-with-responsible-ai-dashboard) | Learn Live - Train a model and debug it with Responsible AI dashboard, Microsoft Reactor, 10.04.2024 | Оценка модели, анализ ошибок и смещений в Responsible AI dashboard, вендорский пример. Временных глав нет. |
| ai-incident-monitoring | JGyf5F6kdRw | Та же лекция Google Cloud | **8:20 (500)** — Continuous monitoring. Общая идея постоянного мониторинга; реакцию, критерии эскалации и проверку на учебных фактах раскрывать отдельно. |
| ai-data-governance / ai-incident-monitoring / ai-evaluation | [NIST AI RMF 1.0 explainer](https://www.nist.gov/video/introduction-nist-ai-risk-management-framework-ai-rmf-10-explainer-video) | Официальная поясняющая запись NIST, 2023, Kaltura | Контекст структуры AI RMF 1.0, не специализированное упражнение. |
| ai-data-governance | [Google Data Cards Playbook](https://developers.google.com/learn/pathways/data-cards-playbook), [статья исследователей Google](https://research.google/pubs/data-cards-purposeful-and-transparent-dataset-documentation-for-responsible-ai/) | Оригинальные материалы об исследовательской разработке структурированных карточек данных | Происхождение, сбор/разметка, предназначение, ограничения и жизненный цикл наборов данных. Не видеолекция; полезный полный материал для самостоятельной задачи. |

Нормативная основа: [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/), [NIST AI RMF Manage](https://airc.nist.gov/airmf-resources/playbook/manage/), [NIST AI 600-1 GAI Profile](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf). В источнике указано, что AI RMF 1.0 — соответствующая версия; появившийся позднее черновик обновления не выдавать за окончательную норму. Упоминание защитных средств в видео не означает, что нужно предоставлять рабочие инструкции обхода.

## Резюме для следующего релиза

Практически доступные для переноса поля: оригинальный ID, канонический заголовок по авторской странице, автор, язык RU/EN, источник, подтверждённый startSeconds в указанных отдельных случаях. Если нужные темы являются только обзором, прямо сформулировать вопрос к видео и самостоятельную практику, а недостающую теорию написать отдельно. Не ставить несоответствующие ролики для формального покрытия. Для оставшихся пробелов (HTTP reverse proxy, privacy/редакция логов, точные особенности CIDR в архивной лекции, DFIR custody и UTC, отдельные rollout/ресурсные лимиты Kubernetes, supply-chain dependency remediation, независимые методы приёмки/регрессии и рисков) ещё нужна предметная проверка материалов. Не объявлять данные темы полностью проверенными до реального просмотра.
