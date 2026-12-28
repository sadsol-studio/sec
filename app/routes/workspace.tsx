import { lazy, Suspense, useEffect } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, Circle, Clock, Compass, FolderOpen } from "@phosphor-icons/react";
import { data, Link, redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/workspace";
import { course, lessonPath, type Locale } from "../content/regression";
import { useLearningState, type LearningState } from "../learning-state";
import { Quiz } from "../components/quiz";
import { RegressionPlot } from "../components/regression-plot";
import { LessonNotes } from "../components/lesson-notes";
import { LessonBlocks } from "../components/lesson-blocks";
import { ProgressSettings } from "../components/progress-settings";
import { AccountPanel } from "../account/account-panel";
import { useAccount } from "../account/account-client";
import { recommendLesson, StudyPlanner } from "../personalization/study-plan";

const PythonExercise = lazy(() => import("../practice/exercise").then(({ PythonExercise }) => ({ default: PythonExercise })));
import { pages, ThemeOptions, WorkspaceShell } from "../components/workspace-shell";

type Page = keyof typeof pages | "profile" | "lesson" | "account";
type Lesson = (typeof course.lessons)[number];

export function loader({ request }: Route.LoaderArgs): { locale: Locale; page: Page; lessonId: string | null } {
  const { pathname } = new URL(request.url);
  if (pathname === "/") throw redirect("/en");
  const [locale, section = "", courseId, lessonId, extra] = pathname.replace(/^\/|\/$/g, "").split("/");
  if ((locale !== "en" && locale !== "ru") || extra) throw data(null, { status: 404 });

  if (section === "courses" && courseId === course.id && lessonId) {
    if (!course.lessons.some((lesson) => lesson.id === lessonId)) throw data(null, { status: 404 });
    return { locale, page: "lesson" as const, lessonId };
  }

  if (courseId || !(Object.hasOwn(pages, section) || section === "profile" || section === "account")) throw data(null, { status: 404 });
  return { locale, page: section as Exclude<Page, "lesson">, lessonId: null };
}

function pageTitle(page: Page, locale: Locale, lessonId?: string | null) {
  if (page === "lesson") return course.lessons.find(({ id }) => id === lessonId)?.title[locale] ?? course.title[locale];
  if (page === "account") return locale === "ru" ? "Аккаунт" : "Account";
  if (page === "profile") return locale === "ru" ? "Профиль" : "Profile";
  return pages[page][locale === "ru" ? 1 : 0];
}

export function meta({ data: value }: Route.MetaArgs) {
  if (!value) return [{ title: "sadsol. ml" }, { name: "robots", content: "noindex" }];
  const title = pageTitle(value.page, value.locale, value.lessonId);
  return [
    { title: `${title} · sadsol. ml` },
    ...(value.page === "profile" || value.page === "account" || value.page === "settings" || value.page === "" ? [{ name: "robots", content: "noindex" }] : []),
  ];
}

function PageIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="page-intro"><h1>{title}</h1><p>{subtitle}</p></div>;
}

function LessonList({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  return (
    <ol className="lesson-list">
      {course.lessons.map((lesson) => {
        const done = state.progress.completed.includes(lesson.id);
        return (
          <li key={lesson.id}>
            <Link to={`/${locale}${lessonPath(lesson.id)}`}>
              <span className="lesson-status" aria-label={done ? (ru ? "Пройден" : "Completed") : undefined}>
                {done ? <Check size={17} weight="bold" /> : <Circle size={15} />}
              </span>
              <span className="lesson-row-text"><strong>{lesson.title[locale]}</strong><small>{lesson.summary[locale]}</small></span>
              <span className="lesson-time">{lesson.minutes} {ru ? "мин" : "min"}</span>
              <ArrowUpRight className="row-arrow" size={16} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function CourseProgress({ locale, state }: { locale: Locale; state: LearningState }) {
  const total = course.lessons.length;
  const completed = course.lessons.filter(({ id }) => state.progress.completed.includes(id)).length;
  const label = locale === "ru" ? `Пройдено ${completed} из ${total} уроков` : `${completed} of ${total} lessons complete`;
  return (
    <div className="course-progress">
      <div className="progress-heading"><label htmlFor="course-progress">{label}</label><strong>{Math.round(completed / total * 100)}%</strong></div>
      <progress id="course-progress" value={completed} max={total} />
    </div>
  );
}

function Spotlight({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const { completed, lastLesson } = state.progress;
  const incomplete = course.lessons.filter(({ id }) => !completed.includes(id));
  const next = incomplete.find(({ id }) => id === lastLesson) ?? incomplete[0] ?? course.lessons[0];
  const minutes = course.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
  const label = !incomplete.length ? (ru ? "Повторить курс" : "Review course")
    : lastLesson || completed.length ? (ru ? "Продолжить курс" : "Continue course")
      : (ru ? "Начать курс" : "Start course");

  return (
    <section className="spotlight" aria-labelledby="course-feature">
      <div className="spotlight-copy">
        <div className="course-track"><BookOpen size={16} aria-hidden="true" />{course.track[locale]}</div>
        <h2 id="course-feature">{course.title[locale]}</h2>
        <p>{course.summary[locale]}</p>
        <div className="spotlight-bottom">
          <Link className="button spotlight-button" to={`/${locale}${lessonPath(next.id)}`}>{label}<ArrowRight size={17} aria-hidden="true" /></Link>
          <span className="course-duration"><Clock size={16} aria-hidden="true" />{minutes} {ru ? "мин" : "min"}</span>
        </div>
      </div>
      <RegressionPlot locale={locale} />
    </section>
  );
}

function Overview({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  return (
    <>
      <PageIntro title={ru ? "Обзор" : "Overview"} subtitle={ru ? "Продолжите обучение с того места, где остановились." : "Pick up where you left off, or start with the foundations."} />
      <Spotlight locale={locale} state={state} />
      <div className="overview-grid">
        <section className="lesson-panel">
          <div className="section-heading"><h2>{ru ? "Уроки курса" : "Course lessons"}</h2><Link to={`/${locale}/courses`}>{ru ? "Все курсы" : "All courses"}<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
          <LessonList locale={locale} state={state} />
        </section>
        <aside className="overview-side">
          <section className="progress-panel">
            <div className="section-heading"><h2>{ru ? "Мой прогресс" : "Your progress"}</h2></div>
            <CourseProgress locale={locale} state={state} />
            <div className="progress-foot">{state.storageMode === "memory"
              ? (ru ? "Доступно до закрытия страницы" : "Available until you close this page")
              : (ru ? "Сохраняется в этом браузере" : "Saved in this browser")}</div>
          </section>
          {state.progress.plan && <Link className="path-link" to={`/${locale}${lessonPath(recommendLesson(state.progress.plan).id)}`}>
            <Compass size={23} aria-hidden="true" />
            <span><strong>{ru ? "По учебному плану" : "From your study plan"}</strong><small>{recommendLesson(state.progress.plan).title[locale]}</small></span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>}
          <Link className="path-link" to={`/${locale}/paths`}>
            <Compass size={23} aria-hidden="true" />
            <span><strong>{course.track[locale]}</strong><small>{ru ? "Открыть маршрут" : "View learning path"}</small></span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </>
  );
}

function LessonPage({ locale, state, lesson }: { locale: Locale; state: LearningState; lesson: Lesson }) {
  const ru = locale === "ru";
  const done = state.progress.completed.includes(lesson.id);
  const next = course.lessons[course.lessons.findIndex(({ id }) => id === lesson.id) + 1];

  return (
    <div className="reader-layout">
      <article className="reader">
        <Link className="back-link" to={`/${locale}/courses`}><ArrowLeft size={16} />{course.title[locale]}</Link>
        <PageIntro title={lesson.title[locale]} subtitle={lesson.summary[locale]} />
        <LessonBlocks blocks={lesson.blocks} locale={locale} />
        <section className="reader-section"><h2>{ru ? "Проверьте себя" : "Check your understanding"}</h2>
          <Quiz key={lesson.id} lesson={lesson} locale={locale} passed={state.progress.passed.includes(lesson.id)} onPass={() => state.passQuiz(lesson.id)} />
        </section>
        <div className="reader-actions">
          <button className="button primary" type="button" disabled={!state.ready} onClick={() => state.toggleLesson(lesson.id, !done)}>{done ? (ru ? "Отметить как непройденный" : "Mark as incomplete") : (ru ? "Отметить урок пройденным" : "Mark lesson complete")}</button>
          <Link to={`/${locale}${next ? lessonPath(next.id) : "/projects"}`} className="button secondary">
            {next ? (ru ? "Следующий урок" : "Next lesson") : (ru ? "К проекту" : "Go to project")}<ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {course.sources.map((source) => <p className="source" key={source.id}>{ru ? "Источник" : "Reference"} <a href={source.href}>{source.title[locale]}<ArrowUpRight size={13} /></a></p>)}
        {lesson.id === "measure-the-error" && <Suspense fallback={<p>{ru ? "Загрузка редактора…" : "Loading editor…"}</p>}><PythonExercise key={state.accountId ?? "guest"} locale={locale} state={state} /></Suspense>}
        <LessonNotes key={lesson.id} locale={locale} state={state} lessonId={lesson.id} />
      </article>
      <aside className="reader-outline"><h2>{ru ? "Содержание курса" : "Course outline"}</h2><LessonList locale={locale} state={state} /></aside>
    </div>
  );
}

function RemainingPage({ page, locale, state, session }: { page: Exclude<Page, "" | "lesson">; locale: Locale; state: LearningState; session: ReturnType<typeof useAccount> }) {
  const ru = locale === "ru";
  switch (page) {
    case "account":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Войдите, чтобы продолжить обучение на другом устройстве." : "Sign in to continue on another device."} /><AccountPanel locale={locale} session={session} state={state} /></>;
    case "courses":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Откройте урок и учитесь в своём темпе." : "Open a lesson and study at your own pace."} /><Spotlight locale={locale} state={state} /><section className="wide-lessons"><h2>{ru ? "Содержание курса" : "Course outline"}</h2><LessonList locale={locale} state={state} /></section></>;
    case "paths":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Изучайте темы последовательно или переходите к знакомым задачам." : "Follow a sequence of topics or jump to the part you need."} /><StudyPlanner key={`${state.accountId ?? "guest"}:${state.ready}`} locale={locale} state={state} /><section className="plain-panel"><h2>{course.track[locale]}</h2><p>{course.summary[locale]}</p><LessonList locale={locale} state={state} /></section></>;
    case "practice":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Короткие задания по линейной регрессии с проверкой ответа." : "Short questions on linear regression, with feedback after each answer."} /><div className="practice-list">{course.lessons.map((lesson) => <section key={lesson.id} className="plain-panel"><h2>{lesson.title[locale]}</h2><Quiz lesson={lesson} locale={locale} passed={state.progress.passed.includes(lesson.id)} onPass={() => state.passQuiz(lesson.id)} /></section>)}</div><Link className="button secondary" to={`/${locale}${lessonPath("measure-the-error")}#python-exercise-heading`}>{ru ? "Практика Python" : "Python practice"}</Link></>;
    case "projects":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Примените материал курса к самостоятельной задаче." : "Put the ideas from the course to work on an independent task."} /><article className="plain-panel project"><div className="project-icon"><FolderOpen size={24} aria-hidden="true" /></div><h2>{ru ? "Модель или среднее?" : "A line or an average?"}</h2><p>{ru ? "Сравните линейную модель с константным прогнозом на небольшом наборе данных." : "Compare a linear model with a constant baseline on a small dataset."}</p><ol>
        <li>{ru ? "Возьмите первые семь строк для обучения, последние три оставьте для проверки." : "Use the first seven rows for training and hold out the last three for testing."}</li>
        <li>{ru ? "Обучите линейную модель и вычислите среднее обучающих целевых значений для базового прогноза." : "Fit a linear model and compute the mean training target as your baseline prediction."}</li>
        <li>{ru ? "Посчитайте MSE обоих прогнозов на отложенных строках и объясните разницу." : "Compare their MSE on the held-out rows and explain the difference."}</li>
      </ol><a className="button secondary" href="/datasets/regression.csv" download>{ru ? "Скачать данные CSV" : "Download CSV data"}<ArrowDown size={17} /></a></article></>;
    case "settings":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Настройте учебное пространство и управляйте прогрессом." : "Manage the look of your workspace and your learning data."} /><section className="plain-panel settings-block"><h2>{ru ? "Тема" : "Theme"}</h2><ThemeOptions state={state} ru={ru} /></section><section className="plain-panel settings-block"><h2>{ru ? "Язык" : "Language"}</h2><div className="settings-languages"><Link className="button secondary" to="/en/settings" lang="en" aria-current={ru ? undefined : "page"}>English</Link><Link className="button secondary" to="/ru/settings" lang="ru" aria-current={ru ? "page" : undefined}>Русский</Link></div></section><ProgressSettings locale={locale} state={state} /><Link className="button secondary" to={`/${locale}/account`}>{ru ? "Настройки аккаунта" : "Account settings"}</Link></>;
    case "profile":
      return <><PageIntro title={pageTitle(page, locale)} subtitle={ru ? "Прогресс и результаты практики." : "Your progress and practice results."} /><section className="plain-panel profile-panel"><h2>{course.title[locale]}</h2><CourseProgress locale={locale} state={state} /><p>{ru ? "Проверочных заданий зачтено" : "Practice questions passed"} <strong>{course.lessons.filter(({ id }) => state.progress.passed.includes(id)).length}</strong></p></section>
      <section className="plain-panel"><h2>{ru ? "Навыки" : "Skills"}</h2>
        <p>{ru ? "Измерение ошибки модели" : "Measuring model error"}</p>
        <p>{state.progress.python.independent ? (ru ? "Подтверждено в Python" : "Verified in Python") : state.progress.python.assisted
          ? (ru ? "Проверка пройдена с разбором" : "Checks passed with the solution") : (ru ? "Подтверждение после практики" : "Evidence from Python practice")}</p>
      </section>
      <Link className="button secondary" to={`/${locale}/account`}>{session.account ? (ru ? "Мой аккаунт" : "My account") : (ru ? "Войти или создать аккаунт" : "Sign in or create an account")}</Link></>;
  }
}

export default function Workspace() {
  const { locale, page, lessonId } = useLoaderData<typeof loader>();
  const session = useAccount();
  const learning = useLearningState(session.account?.id ?? null);
  const state = { ...learning, ready: learning.ready && session.config !== null };
  const { visitLesson } = state;

  useEffect(() => {
    if (lessonId && session.config && state.ready) visitLesson(lessonId);
  }, [lessonId, visitLesson, session.config, state.ready]);

  const lesson = course.lessons.find(({ id }) => id === lessonId);
  return (
    <WorkspaceShell locale={locale} context={pageTitle(page === "lesson" ? "courses" : page, locale)} state={state} accountName={session.account?.name}>
      {state.storageError && <p className="feedback storage-error" role="alert">{locale === "ru" ? "Браузер не сохранил прогресс." : "The browser could not save your progress."}</p>}
      {page === "" ? <Overview locale={locale} state={state} />
        : page === "lesson" && lesson ? <LessonPage locale={locale} state={state} lesson={lesson} />
        : page !== "lesson" ? <RemainingPage page={page} locale={locale} state={state} session={session} /> : null}
    </WorkspaceShell>
  );
}
