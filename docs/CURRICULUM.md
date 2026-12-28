# Учебная программа sadsol. ml — направление развития

Подход: бесплатные оригинальные объяснения на RU/EN, проверенные внешние открытые лекции со ссылкой на правообладателя, задачи с обратной связью и практические проекты. Не заявляем о переводе или переиздании сторонних лекций. На первом этапе доступны вводные Python и линейная регрессия; остальные разделы ниже — план, не опубликованные курсы.

| Направление | Темы и практический результат | Открытый учебный источник |
| --- | --- | --- |
| Python и инструменты | типы, функции, коллекции, I/O, исключения, тесты, NumPy, Pandas; обработка таблицы и воспроизводимый отчёт | [Harvard CS50P](https://cs50.harvard.edu/python/) |
| Математика для ML | линейная алгебра, производные, вероятность, статистика, градиенты; реализовать скалярное произведение и градиентный шаг | [MIT 18.06 — видеолекции Гилберта Стрэнга](https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/video_galleries/video-lectures/) |
| Классическое ML | регрессия, классификация, kNN, деревья, ансамбли, кластеризация, PCA, валидация, утечки данных и метрики; честное сравнение моделей | [mlcourse.ai — 10 тем и открытая практика](https://mlcourse.ai/), [Stanford CS229 — программа и материалы](https://cs229.stanford.edu/) |
| Deep Learning | нейроны, активации, обратное распространение, оптимизация, регуляризация, PyTorch; обучение модели на открытом наборе данных | [MIT 6.S191](https://introtodeeplearning.com/2026/), [Karpathy — Zero to Hero](https://karpathy.ai/zero-to-hero.html) |
| Computer Vision | изображения, свёртки, CNN, аугментации, classification/detection/segmentation; сравнение моделей на фиксированной валидации | [Stanford CS231n — курс и ссылки на записи предыдущих лет](https://vision.stanford.edu/teaching/cs231n/) |
| NLP | токенизация, BoW, TF-IDF, embeddings, attention, Transformers, оценка; классификатор текста и анализ ошибок | [Stanford CS224n — публичные записи прошлых выпусков](https://web.stanford.edu/class/cs224n/) |
| LLM | BPE, decoder, предобучение, fine-tuning, RAG и inference; учебные малые модели и проекты с локальными вычислениями | [Stanford CS336](https://cs336.stanford.edu/spring2025/), [Hugging Face LLM Course](https://huggingface.co/learn/llm-course/chapter1/1), [DataTalks.Club LLM Zoomcamp](https://datatalks.club/courses/llm-zoomcamp) |
| Reinforcement Learning | MDP, Bellman, Q-learning, DQN, PPO; обучение в безопасной учебной симуляции | [Berkeley CS285 — видеолекции и материалы](https://rail.eecs.berkeley.edu/deeprlcourse/) |
| Audio & Speech | FFT, спектрограммы, ASR, TTS; сравнение моделей по WER | [Stanford CS224S — программа](https://web.stanford.edu/class/cs224s/), [NPTEL — открытый курс Digital Speech Processing](https://nptel.ac.in/courses/117105145) |
| Time Series | Сезонность, прогнозирование, ARIMA, временная валидация и нейросети | [Forecasting: Principles and Practice — опубликованный учебник](https://otexts.com/fpp3/) (примеры на R, свои упражнения на Python) |
| Recommender Systems | Collaborative filtering, matrix factorization, retrieval, ranking, метрики | [Google — Recommendation Systems](https://developers.google.com/machine-learning/recommendation/) |
| ML Systems и MLOps | Мониторинг, воспроизводимость, CI/CD, serving и оптимизация | [MLOps Zoomcamp](https://datatalks.club/courses/mlops-zoomcamp), [Full Stack Deep Learning](https://fullstackdeeplearning.com/course/) |
| ML Research | Литература, гипотезы, baseline, ablation, воспроизводимость и отчёт | [CS336 — исследовательские реализации и оценка](https://cs336.stanford.edu/spring2025/); дополнительные источники и методики в разработке |

Ссылки проверены 29.12.2026. Внешние лекции преимущественно на английском; язык должен быть виден учащемуся. Собственные объяснения RU/EN не являются переводом лекций. Программа будет уточнена по расширенному ТЗ владельца.

## Политика использования материалов
- Ссылка или официальный встраиваемый плеер при доступном встраивании. Никакого скачивания, зеркалирования, перевода и озвучивания сторонней лекции без отдельного разрешения или лицензии.
- [mlcourse.ai LICENSE](https://github.com/Yorko/mlcourse.ai/blob/main/LICENSE.md): CC BY-NC-SA 4.0; отдельные Bonus Assignments защищены авторским правом и исключены. Пока не определено, допускает ли лицензия использование в портфолио студии, используем ссылки на бесплатные материалы и собственные объяснения/задачи.
- Для курса с вычислениями на GPU обозначаем нагрузку и предлагаем бесплатные CPU-упражнения либо локальную практику; не обещаем бесплатный облачный GPU.
- Уровни: базовый, углублённый, исследовательский. Цели и рекомендации должны опираться на освоенные навыки, не на просмотры.
