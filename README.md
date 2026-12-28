# sadsol. ml

**Free machine learning education · Бесплатное образование по машинному обучению**

Образовательная платформа [sadsol.](https://sadsol.ru/) от Python и математики до исследовательского ML, с оригинальными материалами на русском и английском. Никаких обязательных платежей и регистрации.

## Что внутри

- 12 направлений, 58 курсов, 373 двуязычных урока, 449 программных заданий и 58 проектов.
- 84 внешние лекции: Stanford, MIT, Berkeley и другие авторы. Встраивание YouTube выполняется только по запросу учащегося; материалы остаются у правообладателей.
- Python выполняется непосредственно в изолированной браузерной среде. Более тяжёлые задания можно экспортировать в ноутбук для локального Python или Colab.
- Лаборатория данных: собственный CSV, Python-код и реальные графики line/scatter/bar/histogram; 20 альтернативных задач после разбора.
- Карта навыков, диагностика, индивидуальные учебные цели, календарь активности, заметки и портфолио.
- Гостевое обучение, импорт и экспорт прогресса, аккаунт для синхронизации.

[Полная учебная программа](docs/CURRICULUM.md) · [Формат материалов](docs/CONTENT.md) · [Разработка и развёртывание](docs/DEVELOPMENT.md)

## Запуск

Требуются Node.js ≥22.13, npm и Python 3 для проверки контента.

```bash
npm ci
npm run content:check
npm run check
npm run dev
```

Для производственного запуска: `npm run build`, затем `npm run start`. Настройки базы, секретов и почты описаны в `.env.example` и документации разработки. Секреты не добавляются в Git.

## Вклад сообщества

Контент хранится в версионированных JSON-манифестах. При добавлении уроков нужны оригинальный материал или совместимая лицензия, обе локали, источники, практика и тесты. См. [CONTRIBUTING.md](CONTRIBUTING.md). Цель проекта — открытый исходный код; до публичной публикации владельцам нужно утвердить лицензии кода и оригинальных материалов.

## English

A free, bilingual, local-first learning platform. Learn Python, mathematics, classical ML, deep learning, computer vision, NLP and LLMs, reinforcement learning, audio, forecasting, recommender systems, ML systems and research. Practice in your browser or export notebooks for local use. Guest mode works without an account; account sync is optional. See the curriculum and development guides above.
