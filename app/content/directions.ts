import type { Locale } from "./course-schema";

export const directions = [
  { id: "programming", title: { en: "Programming", ru: "Программирование" }, short: { en: "Python", ru: "Python" } },
  { id: "mathematics", title: { en: "Mathematics", ru: "Математика" }, short: { en: "Math", ru: "Матем." } },
  { id: "machine-learning", title: { en: "Classical ML", ru: "Классическое ML" }, short: { en: "ML", ru: "ML" } },
  { id: "deep-learning", title: { en: "Deep Learning", ru: "Глубокое обучение" }, short: { en: "DL", ru: "DL" } },
  { id: "computer-vision", title: { en: "Computer Vision", ru: "Компьютерное зрение" }, short: { en: "CV", ru: "CV" } },
  { id: "nlp-llm", title: { en: "NLP & LLM", ru: "NLP и LLM" }, short: { en: "NLP", ru: "NLP" } },
  { id: "reinforcement-learning", title: { en: "Reinforcement Learning", ru: "Обучение с подкреплением" }, short: { en: "RL", ru: "RL" } },
  { id: "audio-speech", title: { en: "Audio & Speech", ru: "Аудио и речь" }, short: { en: "Audio", ru: "Аудио" } },
  { id: "time-series", title: { en: "Time Series", ru: "Временные ряды" }, short: { en: "Time", ru: "Ряды" } },
  { id: "recommendation", title: { en: "Recommender Systems", ru: "Рекомендательные системы" }, short: { en: "RecSys", ru: "RecSys" } },
  { id: "ml-systems", title: { en: "ML Systems & MLOps", ru: "ML Systems и MLOps" }, short: { en: "Systems", ru: "MLOps" } },
  { id: "ml-research", title: { en: "ML Research", ru: "Исследования ML" }, short: { en: "Research", ru: "Наука" } },
] as const;
export type DirectionId = (typeof directions)[number]["id"];

export function directionIdForCourse(id: string): DirectionId | undefined {
  // The original manifest used this direction ID. Keep it stable.
  const normalized = id === "ml-foundations" ? "machine-learning" : id;
  return directions.find((direction) => direction.id === normalized)?.id;
}

export function directionName(id: string, locale: Locale) {
  return directions.find((direction) => direction.id === directionIdForCourse(id))?.title[locale] ?? id;
}
