import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, Circle, Clock, Compass, } from "@phosphor-icons/react";
import { data, Link, redirect, useLoaderData, useSearchParams } from "react-router";
import type { Route } from "./+types/workspace";
import { lessonPath, type Locale } from "../content/regression";
import { catalog, getCourse, courseForLesson, coursePath, catalogLessonPath, projectPath } from "../content/catalog";
import type { Course } from "../content/course-schema";
import type {AssessmentReporter} from "../content/assessment-reporter";
import { downloadProjectNotebook } from "../practice/project-notebook";
import { directions, directionIdForCourse } from "../content/directions";
import { SkillProfile } from "../personalization/skill-profile";
import { StudyStatistics, useStudyTimer } from "../personalization/study-statistics";
import { CareerGoals } from "../personalization/career-goals";
import { Onboarding, PersonalRoute } from "../personalization/onboarding";
import { hasTerminalPractice } from "../practice/terminal-model";
import { lectureWorkshops, courseWorkshops } from "../content/lecture-workshops";
import { WorkshopPractice } from "../components/workshop-practice";
import {appliedPracticeIndex} from "../content/applied-practice.generated";
import {AppliedPracticeLoader} from "../components/applied-practice";
import {lessonTaskCount} from "../content/practice-count";
const lessonWorkshop = (id:string)=>lectureWorkshops[id];
const getCourseWorkshop = (id:string)=>courseWorkshops[id];
const SqlPracticeLab = lazy(() => import("../components/sql-practice").then(({SqlPracticeLab})=>({default:SqlPracticeLab})));
const TerminalPractice = lazy(() => import("../components/terminal-practice").then(({TerminalPractice})=>({default:TerminalPractice})));
import { learningRoute, routeCourses } from "../personalization/career-route";
import { recordLessonQuizOutcome, recordLessonPracticeOutcome } from "../personalization/review-schedule";
import { exerciseProgress } from "../progress/data";
import { useLearningState, type LearningState } from "../learning-state";
import { Quiz } from "../components/quiz";
import { CasePracticePanel } from "../components/case-practice";
import { NetworkExercise } from "../components/network-exercise";
import { SocConsole } from "../components/soc-console";
import { ReleaseGate } from "../components/release-gate";
import { HashLab } from "../components/hash-lab";
import { ByteModel } from "../components/byte-model";
import { DetectionQuality } from "../components/detection-quality";
import { ContainerPolicy } from "../components/container-policy";
import { RiskRegister } from "../components/risk-register";
import { CloudControls } from "../components/cloud-controls";
import { AppSecRegression } from "../components/appsec-regression";
import { MacLab } from "../components/mac-lab";
import { SocQueue } from "../components/soc-queue";
import { ShellTrace } from "../components/shell-trace";
import { IacReview } from "../components/iac-review";
import { RecoveryPlanning } from "../components/recovery-planning";
import { NetworkFlow } from "../components/network-flow";
import { ConfigReview } from "../components/config-review";
import { DfirTimeline } from "../components/dfir-timeline";
import { DnsCache } from "../components/dns-cache";
import { WrittenPractice,isWrittenPrompt } from "../components/written-practice";
import { SupplyReview } from "../components/supply-review";
import { AccessMatrix } from "../components/access-matrix";
import { TlsReview } from "../components/tls-review";
import { TransportExercise } from "../components/transport-exercise";
import { SecureInputLab } from "../components/secure-input-lab";
import { ProjectReflection } from "../components/project-reflection";
import { ProjectWorkflow } from "../components/project-workflow";
import { LessonNotes } from "../components/lesson-notes";
import { LessonBlocks } from "../components/lesson-blocks";
import { ProgressSettings } from "../components/progress-settings";
import { AccountPanel } from "../account/account-panel";
import { useAccount } from "../account/account-client";
import { recommendLesson, StudyPlanner } from "../personalization/study-plan";

const NotebookLab = lazy(() => import("../components/notebook-lab").then(({ NotebookLab }) => ({ default: NotebookLab })));
const PracticumVerifier = lazy(() => import("../components/practicum-verifier").then(x=>({default:x.PracticumVerifier})));
const ReviewLab = lazy(() => import("../personalization/review-lab").then(({ ReviewLab }) => ({ default: ReviewLab })));
const ContributionLab = lazy(() => import("../components/contribution-lab").then(({ ContributionLab }) => ({ default: ContributionLab })));
const DataLab = lazy(() => import("../components/data-lab").then(({ DataLab }) => ({ default: DataLab })));
const ProfessionalLabWorkspace = lazy(() => import('../components/professional-lab').then(({ProfessionalLabWorkspace})=>({default:ProfessionalLabWorkspace})));
const SecurityLab = lazy(() => import("../components/security-lab").then(({ SecurityLab }) => ({ default: SecurityLab })));
const PythonExercise = lazy(() => import("../practice/exercise").then(({ PythonExercise }) => ({ default: PythonExercise })));
import { pages, ThemeOptions, WorkspaceShell } from "../components/workspace-shell";

type Page = keyof typeof pages | "profile" | "course" | "lesson" | "project" | "account" | "data-lab" | "notebook" | "challenges" | "career-labs" | "onboarding";
type Lesson = Course["lessons"][number];

export function loader({ request }: Route.LoaderArgs): { locale: Locale; page: Page; courseId: string | null; lessonId: string | null } {
  const { pathname } = new URL(request.url);
  if (pathname === "/") throw redirect("/en/home");
  const [locale, section = "", courseId, lessonId, extra] = pathname.replace(/^\/|\/$/g, "").split("/");
  if ((locale !== "en" && locale !== "ru") || extra) throw data(null, { status: 404 });

  if (section === "projects" && courseId && lessonId) {
    const selected = getCourse(courseId);
    if (!selected || selected.project?.id !== lessonId) throw data(null, { status: 404 });
    return { locale, page: "project", courseId, lessonId: null };
  }

  if (section === "courses" && courseId) {
    const selected = getCourse(courseId);
    if (!selected || (lessonId && !selected.lessons.some((lesson) => lesson.id === lessonId))) throw data(null, { status: 404 });
    if (lessonId) return { locale, page: "lesson", courseId, lessonId };
    return { locale, page: "course", courseId, lessonId: null };
  }

  if (courseId || !(Object.hasOwn(pages, section) || section === "profile" || section === "account" || ["data-lab","notebook","challenges","career-labs","onboarding"].includes(section))) throw data(null, { status: 404 });
  return { locale, page: section as Exclude<Page, "lesson" | "course" | "project">, courseId: null, lessonId: null };
}

function pageTitle(page: Page, locale: Locale, courseId?: string | null, lessonId?: string | null) {
  const selected = getCourse(courseId);
  if (page === "lesson") return selected?.lessons.find(({ id }) => id === lessonId)?.title[locale] ?? selected?.title[locale] ?? pages.courses[locale === "ru" ? 1 : 0];
  if (page === "project") return selected?.project?.title[locale] ?? pages.projects[locale === "ru" ? 1 : 0];
  if (page === "course") return selected?.title[locale] ?? pages.courses[locale === "ru" ? 1 : 0];
  if (page === "onboarding") return locale === "ru" ? "Знакомство" : "Getting started";
  if (page === "notebook") return locale === "ru" ? "Ноутбук Python" : "Python notebook";
  if (page === "career-labs") return locale === "ru" ? "Лаборатории по профессиям" : "Career labs";
  if (page === "challenges") return locale === "ru" ? "Лабораторные сценарии" : "Lab scenarios";
  if (page === "data-lab") return locale === "ru" ? "Лаборатория данных" : "Data laboratory";
  if (page === "account") return locale === "ru" ? "Аккаунт" : "Account";
  if (page === "profile") return locale === "ru" ? "Профиль" : "Profile";
  return pages[page][locale === "ru" ? 1 : 0];
}

export function meta({ data: value }: Route.MetaArgs) {
  if (!value) return [{ title: "sadsol. sec" }, { name: "robots", content: "noindex" }];
  const title = pageTitle(value.page, value.locale, value.courseId, value.lessonId);
  return [
    { title: `${title} · sadsol. sec` },
    ...(value.page === "profile" || value.page === "account" || value.page === "settings" || value.page === "" ? [{ name: "robots", content: "noindex" }] : []),
  ];
}

function PageIntro({ title, subtitle }: { title: string; subtitle?: string }) {
  return <div className="page-intro"><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>;
}

function LessonList({ course, locale, state, ids }: { course: Course; locale: Locale; state: LearningState; ids?: string[] }) {
  const ru = locale === "ru";
  return (
    <ol className="lesson-list">
      {course.lessons.filter((lesson) => !ids || ids.includes(lesson.id)).map((lesson) => {
        const done = state.progress.completed.includes(lesson.id);
        return (
          <li key={lesson.id}>
            <Link to={`/${locale}${catalogLessonPath(course.id, lesson.id)}`}>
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

function ModuleOutline({ course, locale, state }: { course: Course; locale: Locale; state: LearningState }) {
  return course.modules ? <>{course.modules.map((module) => <section className="course-module" key={module.id}><h3>{module.title[locale]}</h3><LessonList course={course} locale={locale} state={state} ids={module.lessons}/></section>)}</> : <LessonList course={course} locale={locale} state={state}/>;
}

function CourseProgress({ course, locale, state }: { course: Course; locale: Locale; state: LearningState }) {
  const progressId = useId();
  const total = course.lessons.length;
  const completed = course.lessons.filter(({ id }) => state.progress.completed.includes(id)).length;
  const label = locale === "ru" ? `Пройдено ${completed} из ${total} уроков` : `${completed} of ${total} lessons complete`;
  return (
    <div className="course-progress">
      <div className="progress-heading"><label htmlFor={progressId}>{label}</label><strong>{Math.round(completed / total * 100)}%</strong></div>
      <progress id={progressId} value={completed} max={total} />
    </div>
  );
}

function Spotlight({ course, locale, state, detail = false }: { course: Course; locale: Locale; state: LearningState; detail?: boolean }) {
  const ru = locale === "ru";
  const { completed, lastLesson } = state.progress;
  const incomplete = course.lessons.filter(({ id }) => !completed.includes(id));
  const next = incomplete.find(({ id }) => id === lastLesson) ?? incomplete[0] ?? course.lessons[0];
  const minutes = course.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
  const label = !incomplete.length ? (ru ? "Повторить курс" : "Review course")
    : incomplete.length < course.lessons.length || course.lessons.some(({ id }) => id === lastLesson) ? (ru ? "Продолжить курс" : "Continue course")
      : (ru ? "Начать курс" : "Start course");

  return (
    <section className="spotlight" aria-labelledby={`course-feature-${course.id}`}>
      <div className="spotlight-copy">
        <div className="course-track"><BookOpen size={16} aria-hidden="true" />{course.track[locale]}</div>
        {detail?<h1 id={`course-feature-${course.id}`}>{course.title[locale]}</h1>:<h2 id={`course-feature-${course.id}`}>{course.title[locale]}</h2>}
        <p>{course.summary[locale]}</p>
        <div className="spotlight-bottom">
          <Link className="button spotlight-button" to={`/${locale}${catalogLessonPath(course.id, next.id)}`}>{label}<ArrowRight size={17} aria-hidden="true" /></Link>
          <span className="course-duration"><Clock size={16} aria-hidden="true" />{minutes} {ru ? "мин" : "min"}</span>
        </div>
      </div>
      {<div className="spotlight-syllabus"><ol>{course.lessons.slice(0, 4).map((lesson) => <li key={lesson.id}>{lesson.title[locale]}</li>)}</ol></div>}
    </section>
  );
}

function Overview({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const personal = state.progress.careerGoal && state.progress.readiness?.goal === state.progress.careerGoal.id ? learningRoute(state.progress.careerGoal,state.progress.readiness,state.progress) : null;
  const course = courseForLesson(state.progress.lastLesson) ?? personal?.next?.course ?? catalog.find((candidate) => candidate.lessons.some(({ id }) => state.progress.completed.includes(id))) ?? catalog[0];
  return (
    <>
      <PageIntro title={ru ? "Обзор" : "Overview"} />
      {state.progress.careerGoal && state.progress.readiness?.goal === state.progress.careerGoal.id && <PersonalRoute locale={locale} state={state} goal={state.progress.careerGoal} assessment={state.progress.readiness} compact/>}
      {state.ready&&!state.progress.careerGoal&&<p><Link className="button secondary" to={`/${locale}/onboarding`}>{ru?"Подобрать персональную программу":"Personalize my learning program"}<ArrowRight size={17}/></Link></p>}
      <Spotlight course={course} locale={locale} state={state} />
      <div className="overview-grid">
        <section className="lesson-panel">
          <div className="section-heading"><h2>{ru ? "Уроки курса" : "Course lessons"}</h2><Link to={`/${locale}/courses`}>{ru ? "Все курсы" : "All courses"}<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
          <LessonList course={course} locale={locale} state={state} />
        </section>
        <aside className="overview-side">
          <section className="progress-panel">
            <div className="section-heading"><h2>{ru ? "Мой прогресс" : "Your progress"}</h2></div>
            <CourseProgress course={course} locale={locale} state={state} />
            {state.storageMode==="memory"&&<div role="alert" className="progress-foot">{ru?"Прогресс не сохранится после закрытия страницы":"Progress will not survive closing this page"}</div>}
          </section>
          {state.progress.plan && <Link className="path-link" to={`/${locale}${lessonPath(recommendLesson(state.progress.plan).id)}`}>
            <Compass size={23} aria-hidden="true" />
            <span><strong>{ru ? "По учебному плану" : "From your study plan"}</strong><small>{recommendLesson(state.progress.plan).title[locale]}</small></span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>}
          <Link className="path-link" to={`/${locale}/review`}><Clock size={23} aria-hidden="true"/><span><strong>{ru?"Повторение":"Review"}</strong><small>{ru?"Закрепите знания по расписанию":"Keep skills fresh on your schedule"}</small></span><ArrowUpRight size={17} aria-hidden="true"/></Link>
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

function LessonPage({ course, locale, state, lesson }: { course: Course; locale: Locale; state: LearningState; lesson: Lesson }) {
  const ru = locale === "ru";
  const reported=useRef(new Set<string>());
  const reportAssessment:AssessmentReporter=(part,result)=>{
    if(!state.ready)return;
    const id=lesson.id+"-"+part,key=(state.accountId??"guest")+":"+id;
    const previous=exerciseProgress(state.progress,id);
    if(result==="fail"||result==="reveal"){
      reported.current.add(key);
      void state.updateExercise(id,{revealed:true}).catch(()=>{});
    }else{
      const guided=previous.revealed||reported.current.has(key);
      void state.updateExercise(id,guided?{assisted:true}:{independent:true}).catch(()=>{});
    }
  };

  const [showTransfer,setShowTransfer]=useState(false);
  const terminal=hasTerminalPractice(lesson.id);
  const terminalId=lesson.exercise?.id??lesson.id+"-terminal";
  const sql=Boolean(lesson.sqlPractice?.length);
  const theoryMinutes=Math.round(lesson.minutes*(lesson.kind==="practicum" ? .15 : .4)),practiceMinutes=lesson.minutes-theoryMinutes;
  const isVideo=(block:Lesson["blocks"][number])=>block.type==="youtube-lecture"||block.type==="video";
  const isGuide=(block:Lesson["blocks"][number])=>block.type==="markdown"&&/(video-(?:study|practice|focus|guide)|lecture-guide)/.test(block.id);
  const videoBlocks=lesson.blocks.filter(isVideo),guideBlocks=lesson.blocks.filter(isGuide);
  const hasVideo=videoBlocks.length>0;
  const writtenPrompts=lesson.blocks.filter(isWrittenPrompt);
  const readingBlocks=lesson.blocks.filter(block=>!isVideo(block)&&!isGuide(block)&&!isWrittenPrompt(block));
  const tasks=lessonWorkshop(lesson.id);
  const done = state.progress.completed.includes(lesson.id);
  const finalProgress=exerciseProgress(state.progress,lesson.id+"-final");
  const finalPassed=finalProgress.independent||finalProgress.assisted;
  const hasPassed=(id:string)=>{const p=exerciseProgress(state.progress,id);return p.independent||p.assisted;};
  const finalPrerequisites=(!lesson.casePractice||hasPassed(lesson.casePractice.id))&&(!sql||(lesson.sqlPractice??[]).every(task=>hasPassed(task.id)))&&(!terminal||hasPassed(terminalId));
  const next = course.lessons[course.lessons.findIndex(({ id }) => id === lesson.id) + 1];

  return (
    <div className="reader-layout">
      <article className="reader">
        <Link className="back-link" to={`/${locale}${coursePath(course.id)}`}><ArrowLeft size={16} />{course.title[locale]}</Link>
        <PageIntro title={lesson.title[locale]} subtitle={lesson.summary[locale]} />
        <Link className="back-link" to={`/${locale}/review?course=${course.id}`}>{ru?"Карточки этого курса":"Review course cards"}<ArrowUpRight size={15}/></Link>
        <section className="lesson-plan" aria-label={ru?"План занятия":"Lesson plan"}>
          <div className="lesson-plan-header"><strong>{lesson.kind==="practicum"?(ru?"План практикума":"Practicum plan"):(ru?"План занятия":"Lesson plan")}</strong><span>{lessonTaskCount(lesson)} {ru?"задач":"tasks"} · {lesson.minutes} {ru?"минут":"minutes"}</span></div>
          <div className="lesson-time-split" style={{gridTemplateColumns:`${theoryMinutes}fr ${practiceMinutes}fr`}} role="img" aria-label={ru?`Теория ${theoryMinutes} минут, практика ${practiceMinutes} минут`:`Theory ${theoryMinutes} minutes, practice ${practiceMinutes} minutes`}><div/><div/></div>
          <div className="lesson-time-labels"><span>{lesson.kind==="practicum"?(ru?"Разбор задачи":"Assignment briefing"):(ru?"Теория":"Theory")} · {theoryMinutes} {ru?"мин":"min"}</span><span>{ru?"Практика и проверка":"Practice and checks"} · {practiceMinutes} {ru?"мин":"min"}</span></div>
          <nav className="lesson-phase-links" aria-label={ru?"Этапы занятия":"Lesson stages"}>{hasVideo&&<a href="#lesson-video">{ru?"Видео":"Video"}</a>}<a href="#lesson-theory">{lesson.kind==="practicum"?(ru?"Задание":"Assignment"):(ru?"Теория":"Theory")}</a><a href="#lesson-practice">{ru?"Практика":"Practice"}</a><a href="#lesson-check">{ru?"Проверка":"Check"}</a></nav>
        </section>
        {hasVideo&&<section id="lesson-video" className="lesson-phase lesson-video-phase" aria-label={ru?"Видеолекции к уроку":"Lesson videos"}><LessonBlocks blocks={[...guideBlocks,...videoBlocks]} locale={locale}/></section>}
        <div id="lesson-theory" className="lesson-phase"><LessonBlocks blocks={hasVideo?readingBlocks:lesson.blocks.filter(block=>!isWrittenPrompt(block))} locale={locale} /></div>
        <section id="lesson-practice" className="lesson-practice-phase" aria-label={ru?"Практическая часть":"Hands-on practice"}>
        {lesson.interactive&&state.ready&&(lesson.interactive==="soc-console"?<SocConsole onAssess={reportAssessment} locale={locale} accountId={state.accountId} context={lesson.id}/>:lesson.interactive==="release-gate"?<ReleaseGate onAssess={reportAssessment} locale={locale} accountId={state.accountId} context={lesson.id}/>:lesson.interactive==="secure-input"?<SecureInputLab locale={locale} onAssess={reportAssessment} mode={lesson.id==="appsec-query-data"?"query":lesson.id==="appsec-rendering"?"render":"all"}/>:lesson.interactive==="transport"?<TransportExercise onAssess={reportAssessment} locale={locale}/>:lesson.interactive==="tls-review"?<TlsReview onAssess={reportAssessment} locale={locale}/>:lesson.interactive==="access-matrix"?<AccessMatrix onAssess={reportAssessment} locale={locale}/>:lesson.interactive==="detection-quality"?<DetectionQuality onAssess={reportAssessment} locale={locale}/>:lesson.interactive==="byte-model"?<ByteModel onAssess={reportAssessment} locale={locale}/>:lesson.interactive==="hash-check"?<HashLab onAssess={reportAssessment} locale={locale}/>:lesson.interactive==="shell-quote"||lesson.interactive==="shell-condition"||lesson.interactive==="shell-loop"?<ShellTrace key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id} task={lesson.interactive==="shell-quote"?"quote":lesson.interactive==="shell-condition"?"condition":"loop"}/>:lesson.interactive==="cloud-controls"?<CloudControls key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="appsec-regression"?<AppSecRegression key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="mac-lab"?<MacLab key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="soc-queue"?<SocQueue key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="iac-review"?<IacReview key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="recovery-planning"?<RecoveryPlanning key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="network-flow"?<NetworkFlow key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="config-review"?<ConfigReview key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="dfir-timeline"?<DfirTimeline key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="container-policy"?<ContainerPolicy key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="risk-register"?<RiskRegister key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="dns-cache"?<DnsCache key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:lesson.interactive==="supply-review"?<SupplyReview key={`${state.accountId??"guest"}:${lesson.id}`} locale={locale} state={state} context={lesson.id}/>:<NetworkExercise onAssess={reportAssessment} locale={locale} mode={lesson.interactive}/>)}
        {lesson.casePractice&&state.ready&&<CasePracticePanel key={`case:${state.accountId??"guest"}:${lesson.casePractice.id}`} task={lesson.casePractice} locale={locale} state={state} practicum={lesson.kind==="practicum"} onOutcome={correct=>recordLessonPracticeOutcome(state.accountId,lesson.id,correct)}/>}
        {sql&&lesson.sqlPractice&&<Suspense fallback={<p>{ru?"Загрузка SQLite…":"Loading SQLite…"}</p>}>{state.ready&&<SqlPracticeLab key={`${state.accountId??"guest"}:${lesson.id}`} tasks={lesson.sqlPractice} locale={locale} state={state} legacyId={lesson.exercise?.id} onOutcome={correct=>recordLessonPracticeOutcome(state.accountId,lesson.id,correct)}/>}</Suspense>}
        {terminal && <section id="terminal-practice"><Suspense fallback={<p>{ru?"Загрузка терминала…":"Loading terminal…"}</p>}>{state.ready&&<TerminalPractice key={`${state.accountId??"guest"}:${lesson.id}`} lessonId={lesson.id} locale={locale} previouslyAssisted={exerciseProgress(state.progress,terminalId).revealed} onHint={()=>{void state.updateExercise(terminalId,{revealed:true}).catch(()=>{});}} onPass={(assisted)=>{void state.updateExercise(terminalId,assisted?{assisted:true}:{independent:true}).catch(()=>{});recordLessonPracticeOutcome(state.accountId,lesson.id,true);}}/>}</Suspense></section>}
        {lesson.kind==="practicum"&&state.ready&&<Suspense fallback={null}><PracticumVerifier key={lesson.id+state.accountId} courseId={course.id} lessonId={lesson.id} locale={locale} state={state} prerequisites={finalPrerequisites}/></Suspense>}
        {!terminal && !sql && lesson.exercise && <Suspense fallback={<p>{ru ? "Загрузка редактора…" : "Loading editor…"}</p>}><PythonExercise key={`${state.accountId ?? "guest"}:${lesson.exercise.id}`} exercise={lesson.exercise} locale={locale} state={state} onOutcome={correct=>recordLessonPracticeOutcome(state.accountId,lesson.id,correct)}/></Suspense>}
        {!terminal && !sql && lesson.transfer && <details className="transfer-task" onToggle={event=>setShowTransfer(event.currentTarget.open)}><summary>{ru?"Новая самостоятельная задача":"Try an independent alternate task"}</summary><p>{ru?"Решите новую задачу без подсказок.":"If you studied the solution, try this different problem. An independent pass provides evidence for the same skill."}</p>{showTransfer&&<Suspense fallback={<p>{ru?"Загрузка…":"Loading…"}</p>}><PythonExercise alternate key={lesson.transfer.id} exercise={lesson.transfer} locale={locale} state={state} onOutcome={correct=>recordLessonPracticeOutcome(state.accountId,lesson.id,correct)}/></Suspense>}</details>}
        {state.ready&&writtenPrompts.map(prompt=><WrittenPractice key={`${state.accountId??"guest"}:${lesson.id}:${prompt.id}`} prompt={prompt} lessonId={lesson.id} locale={locale} state={state}/>)}
        {tasks&&tasks.length>0&&state.ready&&<WorkshopPractice key={`workshop:${state.accountId??"guest"}:${lesson.id}`} tasks={tasks} scopeId={lesson.id} locale={locale} accountId={state.accountId}/>}
        {appliedPracticeIndex[lesson.id]?.count>0&&state.ready&&<AppliedPracticeLoader key={lesson.id+":"+(state.accountId??"guest")} lessonId={lesson.id} locale={locale} state={state}/>}
        </section>
        <section id="lesson-check" className="reader-section"><h2>{ru ? "Проверьте себя" : "Check your understanding"}</h2>
          <Quiz disabled={!state.ready} key={lesson.id} lesson={lesson} locale={locale} passed={state.progress.passed.includes(lesson.id)} onPass={() => state.passQuiz(lesson.id)} onOutcome={correct=>recordLessonQuizOutcome(state.accountId,lesson.id,correct)} />
        </section>
        <div className="reader-actions">
          {lesson.kind==="practicum"&&!finalPassed&&!done&&<a href="#lesson-practice">{ru?"Сначала пройдите итоговую проверку":"Complete the final assessment first"}</a>}
          <button className="button primary" type="button" disabled={!state.ready||lesson.kind==="practicum"&&!finalPassed&&!done} onClick={() => state.toggleLesson(lesson.id, !done)}>{done ? (ru ? "Отметить как непройденный" : "Mark as incomplete") : (ru ? "Отметить урок пройденным" : "Mark lesson complete")}</button>
          <Link to={`/${locale}${next ? catalogLessonPath(course.id, next.id) : course.project ? projectPath(course.id, course.project.id) : coursePath(course.id)}`} className="button secondary">
            {next ? (ru ? "Следующий урок" : "Next lesson") : (course.project ? (ru ? "К проекту" : "Go to project") : (ru ? "К курсу" : "Back to course"))}<ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {course.sources.map((source) => <p className="source" key={source.id}>{ru ? "Источник" : "Reference"} <a href={source.href}>{source.title[locale]}<ArrowUpRight size={13} /></a></p>)}
        <LessonNotes key={lesson.id} locale={locale} state={state} lessonId={lesson.id} />
      </article>
      <aside className="reader-outline"><h2>{ru ? "Содержание курса" : "Course outline"}</h2><ModuleOutline course={course} locale={locale} state={state} /></aside>
    </div>
  );
}

function CatalogPage({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState("all");
  const search = query.trim().toLocaleLowerCase(locale);
  const filtered = catalog.filter((course) => (direction === "all" || directionIdForCourse(course.direction) === direction) &&
    [course.title.en, course.title.ru, course.summary.en, course.summary.ru, course.track.en, course.track.ru, ...course.lessons.flatMap((lesson) => [lesson.title.en, lesson.title.ru])].some((value) => value.toLocaleLowerCase(locale).includes(search)));
  return <>
    <PageIntro title={ru ? "Курсы" : "Courses"} />
    <div className="catalog-controls">
      <label>{ru ? "Поиск по курсам" : "Search courses"}<input type="search" disabled={!state.ready} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ru ? "Название или тема" : "Title or topic"}/></label>
      <label>{ru ? "Направление" : "Direction"}<select disabled={!state.ready} value={direction} onChange={(event) => setDirection(event.target.value)}><option value="all">{ru ? "Все направления" : "All directions"}</option>
        {directions.filter((item) => catalog.some((course) => directionIdForCourse(course.direction) === item.id)).map((item) => <option key={item.id} value={item.id}>{item.title[locale]}</option>)}</select></label>
    </div>
    {filtered.length === 0 && <p role="status">{ru ? "Ничего не найдено" : "No courses found"}</p>}
    <div className="catalog-grid">{filtered.map((course) => <article key={course.id} className="catalog-card">
      <div className="catalog-meta"><span>{String(catalog.indexOf(course) + 1).padStart(2, "0")} · {course.track[locale]}</span><span>{course.lessons.length} {ru ? (course.lessons.length % 100 >= 11 && course.lessons.length % 100 <= 14 ? "уроков" : course.lessons.length % 10 === 1 ? "урок" : course.lessons.length % 10 >= 2 && course.lessons.length % 10 <= 4 ? "урока" : "уроков") : course.lessons.length === 1 ? "lesson" : "lessons"}</span></div>
      <h2><Link to={`/${locale}${coursePath(course.id)}`}>{course.title[locale]}<ArrowUpRight size={19} aria-hidden="true"/></Link></h2>
      <p>{course.summary[locale]}</p>
      <CourseProgress course={course} locale={locale} state={state}/>
    </article>)}</div>
  </>;
}

function CoursePage({ course, locale, state }: { course: Course; locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const personalCourses = state.progress.careerGoal ? routeCourses(state.progress.careerGoal) : [];
  const sequence = personalCourses.some(item=>item.id===course.id) ? personalCourses : catalog;
  const nextCourse = sequence[sequence.findIndex((item) => item.id === course.id) + 1];
  return <>
    <Link className="back-link" to={`/${locale}/courses`}><ArrowLeft size={16}/>{ru ? "Все курсы" : "All courses"}</Link>
    <Spotlight course={course} locale={locale} state={state} detail/>
    <section className="course-learning-balance plain-panel"><h2>{ru?"Формат курса":"Course format"}</h2><div className="lesson-time-split" style={{gridTemplateColumns:`${course.lessons.reduce((s,l)=>s+Math.round(l.minutes*(l.kind==="practicum" ? .15 : .4)),0)}fr ${course.lessons.reduce((s,l)=>s+l.minutes-Math.round(l.minutes*(l.kind==="practicum" ? .15 : .4)),0)}fr`}} aria-hidden="true"><div/><div/></div><div className="lesson-time-labels"><span>{ru?"Теория":"Theory"} · {course.lessons.reduce((s,l)=>s+Math.round(l.minutes*(l.kind==="practicum" ? .15 : .4)),0)} {ru?"мин":"min"}</span><span>{ru?"Практика":"Practice"} · {course.lessons.reduce((s,l)=>s+l.minutes-Math.round(l.minutes*(l.kind==="practicum" ? .15 : .4)),0)} {ru?"мин":"min"}</span></div></section>
    {course.requires.length > 0 && <section className="plain-panel"><h2>{ru ? "Рекомендуемые знания" : "Recommended prior knowledge"}</h2>{course.requires.map((id) => <p key={id}><Link to={`/${locale}${coursePath(id)}`}>{getCourse(id)?.title[locale]}</Link></p>)}</section>}
    <section className="wide-lessons"><h2>{ru ? "Содержание курса" : "Course outline"}</h2><ModuleOutline course={course} locale={locale} state={state}/></section>
    {(getCourseWorkshop(course.id)?.length??0)>0 && state.ready && <WorkshopPractice key={`${state.accountId??"guest"}:${course.id}`} tasks={getCourseWorkshop(course.id)!} scopeId={course.id} courseLevel locale={locale} accountId={state.accountId}/>}
    {course.lessons.some(lesson=>lessonWorkshop(lesson.id)?.length)&&<section className="plain-panel"><h2>{ru?"Практикумы по урокам":"Lesson workshops"}</h2><ul>{course.lessons.filter(lesson=>lessonWorkshop(lesson.id)?.length).map(lesson=><li key={lesson.id}><Link to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#workshop-${lesson.id}`}>{lesson.title[locale]}</Link> · {lessonWorkshop(lesson.id)?.length}</li>)}</ul></section>}
    <section className="plain-panel"><h2>{ru ? "Материалы курса" : "Course resources"}</h2>{course.sources.map((source) => <p key={source.id}><a href={source.href} target="_blank" rel="noreferrer">{source.title[locale]}</a> · {source.author}</p>)}</section>
    {course.project && <p><Link className="button secondary" to={`/${locale}${projectPath(course.id, course.project.id)}`}>{ru ? "Итоговый проект" : "Final project"}: {course.project.title[locale]}</Link></p>}
    {nextCourse && <Link className="button secondary" to={`/${locale}${coursePath(nextCourse.id)}`}>{ru ? "Следующий курс" : "Next course"}: {nextCourse.title[locale]} <ArrowRight size={16}/></Link>}
  </>;
}

function PracticePage({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const [search,setSearch] = useSearchParams();
  const kind = ["all","quiz","code","lab","written","project"].includes(search.get("type") ?? "") ? search.get("type")! : "all";
  const course = getCourse(search.get("course")) ?? courseForLesson(state.progress.lastLesson) ?? catalog[0];
  const setCourseId = (courseId: string) => setSearch(previous => { const next = new URLSearchParams(previous); next.set("course",courseId); return next; },{replace:true});
  const setKind = (kind: string) => setSearch(previous => { const next = new URLSearchParams(previous); next.set("type",kind); return next; },{replace:true});
  return <><PageIntro title={ru ? "Практика" : "Practice"}/>
  <div className="practice-tools">
    {[["data-lab",ru?"Данные и графики":"Data and plots",ru?"Работайте с собственным CSV":"Work with your CSV"],
      ["notebook",ru?"Ноутбук Python":"Python notebook",ru?"Ячейки, эксперименты и графики":"Cells, experiments and graphs"],
      ["career-labs",ru?"Лаборатории по профессиям":"Career labs",ru?"Рабочие задачи по специализациям":"Work scenarios by career"],
      ["challenges",ru?"Лабораторные сценарии":"Lab scenarios",ru?"Анализ учебных инцидентов и контрольных требований":"Analyze training incidents and control requirements"],
      ["review",ru?"Умное повторение":"Smart review",ru?"Возвращайтесь к трудным темам":"Revisit difficult topics"]].map(([path,title,description])=>
      <Link key={path} className="practice-tool" to={`/${locale}/${path}`}><div><strong>{title}</strong><small>{description}</small></div><ArrowUpRight aria-hidden="true" size={17}/></Link>)}
  </div>
  <div className="catalog-controls">
    <label>{ru ? "Курс для практики" : "Practice course"}<select value={course.id} onChange={event=>setCourseId(event.target.value)}>{catalog.map(item=><option key={item.id} value={item.id}>{item.title[locale]}</option>)}</select></label>
    <label>{ru ? "Тип задания" : "Task type"}<select value={kind} onChange={event=>setKind(event.target.value)}><option value="all">{ru?"Все задания":"All tasks"}</option><option value="quiz">{ru?"Тесты":"Quizzes"}</option><option value="code">{ru?"Код, SQL и терминал":"Code, SQL and terminal"}</option><option value="lab">{ru?"Лаборатории и кейсы":"Labs and cases"}</option><option value="written">{ru?"Письменные задания":"Written assignments"}</option><option value="project">{ru?"Проект":"Project"}</option></select></label>
  </div>
  <section key={course.id} className="practice-course"><h2>{course.title[locale]}</h2>
    {kind !== "project" && <div className="practice-list">{course.lessons.filter(lesson=>kind==="code"?Boolean(lesson.exercise||lesson.sqlPractice?.length||hasTerminalPractice(lesson.id)):kind==="lab"?Boolean(lesson.casePractice||lesson.interactive||appliedPracticeIndex[lesson.id]?.count):kind==="written"?lesson.blocks.some(isWrittenPrompt):true).map(lesson=><section className="plain-panel" key={lesson.id}><h3>{lesson.title[locale]}</h3>
      {(kind==="all"||kind==="quiz") && <Quiz disabled={!state.ready} lesson={lesson} locale={locale} passed={state.progress.passed.includes(lesson.id)} onPass={()=>state.passQuiz(lesson.id)} onOutcome={correct=>recordLessonQuizOutcome(state.accountId,lesson.id,correct)}/>}
      {(kind==="all"||kind==="code") && (lesson.exercise||lesson.sqlPractice?.length||hasTerminalPractice(lesson.id)) && <p><Link className="button secondary" to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#${lesson.sqlPractice?.length?"sql-practice-heading":hasTerminalPractice(lesson.id)?"terminal-practice":"python-exercise-heading"}`}>{lesson.sqlPractice?.length?(ru?"Практика SQL":"SQL practice"):hasTerminalPractice(lesson.id)?(ru?"Практика в терминале":"Terminal practice"):(ru?"Практика Python":"Python practice")}: {lesson.sqlPractice?.length||hasTerminalPractice(lesson.id)?lesson.title[locale]:lesson.exercise?.title[locale]??lesson.title[locale]}</Link></p>}
      {(kind==="all"||kind==="lab")&&lesson.casePractice&&<p><Link className="button secondary" to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#lesson-practice`}>{ru?"Разбор ситуации":"Case study"}: {lesson.casePractice.title[locale]}</Link></p>}
      {(kind==="all"||kind==="lab")&&appliedPracticeIndex[lesson.id]?.count>0&&<p><Link className="button secondary" to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#lesson-practice`}>{ru?"Дополнительные задачи":"Additional tasks"} · {appliedPracticeIndex[lesson.id].count}</Link></p>}
      {(kind==="all"||kind==="lab")&&lesson.interactive&&<p><Link className="button secondary" to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#lesson-practice`}>{ru?"Интерактивная лаборатория":"Interactive lab"}</Link></p>}
      {(kind==="all"||kind==="written")&&lesson.blocks.some(isWrittenPrompt)&&<p><Link className="button secondary" to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#lesson-practice`}>{ru?"Самостоятельная работа":"Independent practice"}</Link></p>}
      {kind==="all" && lessonWorkshop(lesson.id)?.length>0 && <p><Link className="button secondary" to={`/${locale}${catalogLessonPath(course.id,lesson.id)}#workshop-${lesson.id}`}>{ru?"Практикум":"Workshop"} · {lessonWorkshop(lesson.id)?.length}</Link></p>}
    </section>)}</div>}
    {kind === "code" && !course.lessons.some((lesson)=>lesson.exercise||lesson.sqlPractice?.length||hasTerminalPractice(lesson.id)) && <p>{ru?"В этом курсе нет браузерных задач.":"No browser coding tasks in this course."}</p>}
    {kind==="lab"&&!course.lessons.some(l=>l.casePractice||l.interactive)&&<p>{ru?"В этом курсе нет лабораторий.":"No labs in this course."}</p>}
    {kind==="written"&&!course.lessons.some(l=>l.blocks.some(isWrittenPrompt))&&<p>{ru?"В этом курсе нет отдельных письменных заданий.":"No separate written assignments in this course."}</p>}
    {(kind==="all"||kind==="project") && (course.project ? <Link className="button secondary" to={`/${locale}${projectPath(course.id,course.project.id)}`}>{ru?"Итоговый проект":"Final project"}: {course.project.title[locale]}</Link> : <p>{ru?"Проект ещё готовится.":"Project in preparation."}</p>)}
  </section></>;
}

function ProjectsPage({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const projects = catalog.filter((course) => course.project);
  return <><PageIntro title={ru ? "Проекты" : "Projects"}/>
    <div className="catalog-grid">{projects.map((course) => {
      const project = course.project!;
      const completed = project.exercise && exerciseProgress(state.progress, project.exercise.id).independent;
      return <article className="catalog-card" key={project.id}><div className="catalog-meta"><span>{course.title[locale]}</span><span>{completed ? (ru ? "Проверочный этап пройден" : "Checkpoint passed") : (ru ? "Доступен" : "Available")}</span></div><h2><Link to={`/${locale}${projectPath(course.id, project.id)}`}>{project.title[locale]}</Link></h2><p>{project.summary[locale]}</p></article>;
    })}</div>
  </>;
}

function ProjectPage({ course, locale, state }: { course: Course; locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const project = course.project!;
  return <article className="reader">
    <Link className="back-link" to={`/${locale}/projects`}><ArrowLeft size={16}/>{ru ? "Все проекты" : "All projects"}</Link>
    <PageIntro title={project.title[locale]} subtitle={project.summary[locale]}/>
    <section className="plain-panel project">
      {project.brief&&<><h2>{ru?"Исходные данные":"Input data"}</h2>{project.brief.data[locale].split(/\n+/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}
        <h3>{ru?"Примеры и лабораторные по теме":"Related examples and labs"}</h3>
        <ul className="project-lab-links">{project.brief.lessons.map(id=>{const lesson=course.lessons.find(l=>l.id===id);return lesson?<li key={id}><Link to={`/${locale}${catalogLessonPath(course.id,id)}`}>{lesson.title[locale]} <ArrowUpRight size={14}/></Link></li>:null;})}</ul></>}
      <h2>{ru ? "Порядок выполнения" : "Project workflow"}</h2><ProjectWorkflow key={project.id+":"+(state.accountId??"guest")} project={project} locale={locale} state={state}/>
      {project.brief&&<><h2>{ru?"Что сдать":"Deliverables"}</h2>{project.brief.deliverables[locale].split(/\n+/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}<h2>{ru?"Критерии проверки":"Acceptance criteria"}</h2>{project.brief.criteria[locale].split(/\n+/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}</>}
      {project.brief&&<button type="button" className="button secondary" onClick={()=>downloadProjectNotebook(course,locale)}>{ru?"Скачать шаблон проекта":"Download project workbook"}<ArrowDown size={17}/></button>}
      {project.dataset && <a className="button secondary" href={project.dataset} download>{ru ? "Скачать данные CSV" : "Download CSV data"}<ArrowDown size={17}/></a>}
    </section>
    {project.exercise&&<h2 className="project-checkpoint">{ru?"Проверочный этап":"Autograded checkpoint"}</h2>}
    {project.exercise ? <Suspense fallback={<p>{ru ? "Загрузка редактора…" : "Loading editor…"}</p>}><PythonExercise key={`${state.accountId ?? "guest"}:${project.exercise.id}`} exercise={project.exercise} locale={locale} state={state}/></Suspense> : <p>{ru ? "Проект выполняется локально. Автоматическая проверка пока недоступна." : "Complete this project locally. Automated grading is not available yet."}</p>}
    <ProjectReflection key={`${project.id}:${state.accountId ?? "guest"}:${state.ready}`} id={project.id} locale={locale} state={state}/>
    <Link className="button secondary" to={`/${locale}${coursePath(course.id)}`}>{course.title[locale]}</Link>
  </article>;
}

function RemainingPage({ page, locale, state, session }: { page: Exclude<Page, "" | "lesson" | "course" | "project">; locale: Locale; state: LearningState; session: ReturnType<typeof useAccount> }) {
  const ru = locale === "ru";
  switch (page) {
    case "home":
      return <div className="public-home">
        <h1>{ru ? "Информационная безопасность с нуля" : "Information security from first principles"}</h1>
        <p>{ru ? "Освойте основы безопасности, сети, программирование, SOC, аудит и безопасную разработку. Видеолекции, теория и практические сценарии. Учитесь бесплатно, в своём темпе." : "Learn security foundations, networks, programming, SOC, security audit and secure engineering through videos, theory and practical exercises. Study for free at your own pace."}</p>
        <div className="data-actions"><Link className="button primary" to={state.progress.careerGoal && state.progress.readiness?.goal === state.progress.careerGoal.id ? `/${locale}` : `/${locale}/onboarding`}>{state.progress.careerGoal && state.progress.readiness?.goal === state.progress.careerGoal.id ? (ru?"Продолжить обучение":"Continue learning") : (ru?"Начать обучение":"Start learning")}<ArrowRight size={17}/></Link><Link className="button secondary" to={`/${locale}/courses`}>{ru ? "Каталог курсов" : "Course catalog"}</Link></div>
        <div className="home-counts"><div><strong>{catalog.length}</strong><span>{ru ? "доступных курсов" : "available courses"}</span></div><div><strong>{catalog.reduce((sum,c)=>sum+c.lessons.length,0)}</strong><span>{ru ? "уроков" : "lessons"}</span></div><div><strong>RU / EN</strong><span>{ru ? "единый прогресс" : "shared progress"}</span></div></div>
        <section className="plain-panel"><h2>{ru ? "Учебные направления" : "Learning directions"}</h2><div className="home-directions">{directions.map((direction)=>{
          const count=catalog.filter((course)=>directionIdForCourse(course.direction)===direction.id).length;
          return <article key={direction.id}><strong>{direction.title[locale]}</strong><small>{count ? (ru ? `Курсов: ${count}` : `${count} courses`) : (ru ? "В разработке" : "In development")}</small></article>;
        })}</div></section>

      </div>;
    case "onboarding":
      return state.ready ? <Onboarding key={state.accountId??"guest"} locale={locale} state={state} accountsAvailable={session.config?.available===true}/> : <p className="plain-panel">{ru?"Подготовка учебного пространства…":"Preparing your workspace…"}</p>;
    case "account":
      return <><PageIntro title={pageTitle(page, locale)} /><AccountPanel locale={locale} session={session} state={state} /></>;
    case "courses":
      return <CatalogPage locale={locale} state={state} />;
    case "paths":
      return <><PageIntro title={pageTitle(page, locale)} /><div className="onboarding-path-link"><Link className="button primary" to={`/${locale}/onboarding`}>{state.progress.careerGoal&&state.progress.readiness?.goal===state.progress.careerGoal.id?(ru?"Изменить цель и темп":"Change goal and pace"):(ru?"Подобрать программу":"Personalize my program")}<ArrowRight size={17}/></Link></div>{state.progress.careerGoal && state.progress.readiness?.goal === state.progress.careerGoal.id && <PersonalRoute locale={locale} state={state} goal={state.progress.careerGoal} assessment={state.progress.readiness} allowRetake/>}{!(state.progress.careerGoal&&state.progress.readiness?.goal===state.progress.careerGoal.id)&&<><CareerGoals key={`career:${state.accountId ?? "guest"}:${state.ready}`} locale={locale} state={state} /><StudyPlanner key={`${state.accountId ?? "guest"}:${state.ready}`} locale={locale} state={state} /><section className="plain-panel"><h2>{ru?"Все направления":"All directions"}</h2>{directions.map(direction=>{
        const courses=catalog.filter(item=>directionIdForCourse(item.direction)===direction.id);
        return <details className="skill-axis" key={direction.id}><summary><strong>{direction.title[locale]}</strong><span>{courses.length}</span></summary>{courses.length ? <ul>{courses.map(item=><li key={item.id}><Link to={`/${locale}${coursePath(item.id)}`}>{item.title[locale]}</Link></li>)}</ul> : <p>{ru?"Материалы готовятся":"Materials in preparation"}</p>}</details>;
      })}</section></>}</>;
    case "practice":
      return <PracticePage locale={locale} state={state}/>;
    case "projects":
      return <ProjectsPage locale={locale} state={state}/>;
    case "review":
      return <><PageIntro title={pageTitle(page,locale)}/><Suspense fallback={<p>{ru?"Загрузка…":"Loading…"}</p>}><ReviewLab locale={locale} state={state}/></Suspense></>;
    case "notebook":
      return <><PageIntro title={pageTitle(page,locale)}/><Suspense fallback={<p>{ru?"Загрузка…":"Loading…"}</p>}>{state.ready ? <NotebookLab key={state.accountId??"guest"} locale={locale} accountId={state.accountId}/> : <p>{ru?"Подготовка локального пространства…":"Preparing local workspace…"}</p>}</Suspense></>;
    case "career-labs":
      return <><PageIntro title={pageTitle(page,locale)}/><Suspense fallback={<p>{ru?"Загрузка…":"Loading…"}</p>}>{state.ready&&<ProfessionalLabWorkspace key={state.accountId??"guest"} locale={locale} accountId={state.accountId} initialRole={state.progress.careerGoal?.id} state={state}/>}</Suspense></>;
    case "challenges":
      return <><PageIntro title={pageTitle(page,locale)}/><Suspense fallback={<p>{ru?"Загрузка…":"Loading…"}</p>}>{state.ready&&<SecurityLab locale={locale} accountId={state.accountId} learningState={state}/>}</Suspense></>;
    case "data-lab":
      return <><PageIntro title={pageTitle(page,locale)}/><Suspense fallback={<p>{ru?"Загрузка редактора…":"Loading editor…"}</p>}><DataLab locale={locale}/></Suspense></>;
    case "laboratory":
      return <><PageIntro title={pageTitle(page, locale)}/><Suspense fallback={<p>{ru?"Загрузка…":"Loading…"}</p>}>{state.ready&&<SecurityLab locale={locale} accountId={state.accountId} learningState={state}/>}</Suspense></>;
    case "contribute":
      return <><PageIntro title={pageTitle(page, locale)} />
        <Suspense fallback={<p>{ru?"Загрузка редактора…":"Loading editor…"}</p>}>{state.ready ? <ContributionLab key={state.accountId??"guest"} locale={locale} accountId={state.accountId}/> : <p>{ru?"Подготовка локального пространства…":"Preparing local workspace…"}</p>}</Suspense>
        <section className="plain-panel"><h2>{ru ? "Как добавить курс" : "Add a course"}</h2><ol>
          <li>{ru ? "Создайте JSON-манифест в " : "Create a JSON manifest in "}<code>content/courses/</code>{ru ? " по существующему шаблону." : " using an existing course as the template."}</li>
          <li>{ru ? "Указывайте постоянные ID, обе локали, зависимость уроков, исходные материалы, квизы, упражнения и проект." : "Provide stable IDs, both languages, prerequisites, sources, quizzes, exercises, and a project."}</li>
          <li>{ru ? "Проверьте авторство, лицензию и право встраивания внешних лекций. Не копируйте закрытые материалы." : "Verify attribution, licenses and permission to embed third-party lectures. Do not copy restricted materials."}</li>
          <li><code>npm run content:sync</code> · <code>npm run check</code> · <code>npm test</code> · <code>npm run build</code></li>
        </ol><p>{ru ? "Вклад будет приниматься через GitHub после открытия репозитория. До публикации проверяются переводы, точность и работоспособность задач." : "Contributions will use GitHub after the repository is made public. Translations, accuracy, and exercise behavior require review before publication."}</p>
        <a href="https://sadsol.ru/" className="button secondary" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16}/></a></section></>;
    case "settings":
      return <><PageIntro title={pageTitle(page, locale)} /><section className="plain-panel settings-block"><h2>{ru ? "Тема" : "Theme"}</h2><ThemeOptions state={state} ru={ru} /></section><section className="plain-panel settings-block"><h2>{ru ? "Язык" : "Language"}</h2><div className="settings-languages"><Link className="button secondary" to="/en/settings" lang="en" aria-current={ru ? undefined : "page"}>English</Link><Link className="button secondary" to="/ru/settings" lang="ru" aria-current={ru ? "page" : undefined}>Русский</Link></div></section><ProgressSettings locale={locale} state={state} /><Link className="button secondary" to={`/${locale}/account`}>{ru ? "Настройки аккаунта" : "Account settings"}</Link></>;
    case "profile":
      return <><PageIntro title={pageTitle(page, locale)} />
      <SkillProfile locale={locale} state={state} /><StudyStatistics key={`statistics:${state.accountId ?? "guest"}:${state.ready}`} locale={locale} state={state}/>
      <section className="plain-panel"><h2>{ru ? "Прогресс по направлениям" : "Progress by direction"}</h2>{directions.map(direction => {
        const courses = catalog.filter(course => directionIdForCourse(course.direction) === direction.id);
        const total = courses.reduce((n,c) => n+c.lessons.length, 0);
        const completed = courses.reduce((n,c) => n+c.lessons.filter(l => state.progress.completed.includes(l.id)).length, 0);
        return <details className="skill-axis" key={direction.id}><summary><strong>{direction.title[locale]}</strong><span>{completed}/{total}</span></summary>{courses.map(course => <section key={course.id} className="profile-panel"><h3><Link to={`/${locale}${coursePath(course.id)}`}>{course.title[locale]}</Link></h3><CourseProgress course={course} locale={locale} state={state}/><p>{ru ? "Проверочных заданий зачтено" : "Practice questions passed"} <strong>{course.lessons.filter(({id})=>state.progress.passed.includes(id)).length}</strong></p></section>)}</details>;
      })}</section>
      <section className="plain-panel"><h2>{ru ? "Проекты" : "Projects"}</h2>
        <p>{ru ? "Проверено этапов проектов" : "Project checkpoints passed"}: {catalog.filter((course) => course.project?.exercise && exerciseProgress(state.progress, course.project.exercise.id).independent).length}</p>
        <p>{ru?"Самостоятельно отмечено проектов":"Self-reported projects"}: {catalog.filter(course=>course.project&&state.progress.submissions[course.project.id]?.completed).length}</p>
        <ul>{catalog.filter(course=>course.project&&((course.project.exercise&&exerciseProgress(state.progress,course.project.exercise.id).independent)||state.progress.submissions[course.project.id]?.completed)).map((course) => {
          const project=course.project!;const submission=state.progress.submissions[project.id];
          return <li key={course.id}><Link to={`/${locale}${projectPath(course.id, project.id)}`}>{project.title[locale]}</Link>
            {submission?.link && <p><a href={submission.link} rel="noreferrer" target="_blank">{ru?"Мой материал":"My artifact"}</a></p>}</li>;
        })}</ul>
      </section><section className="plain-panel"><h2>{ru ? "Навыки" : "Skills"}</h2>
        {catalog.flatMap((course) => course.lessons).flatMap((lesson) => [lesson.exercise,lesson.transfer].filter((exercise): exercise is NonNullable<typeof exercise> => Boolean(exercise))).filter((exercise) => {
          const evidence = exerciseProgress(state.progress, exercise.id);
          return evidence.draft !== null || evidence.independent || evidence.assisted;
        }).map((exercise) => {
          const evidence = exerciseProgress(state.progress, exercise.id);
          return <div className="exercise-skill" key={exercise.id}><p>{exercise.id === "regression-mse" ? (ru ? "Измерение ошибки модели" : "Measuring model error") : exercise.title[locale]}</p>
            <p>{evidence.independent ? (ru ? "Подтверждено в Python" : "Verified in Python") : evidence.assisted
              ? (ru ? "Проверка пройдена с разбором" : "Checks passed with the solution") : (ru ? "Подтверждение после практики" : "Evidence from Python practice")}</p></div>;
        })}
      </section>
      <Link className="button secondary" to={`/${locale}/account`}>{session.account ? (ru ? "Мой аккаунт" : "My account") : (ru ? "Войти или создать аккаунт" : "Sign in or create an account")}</Link></>;
  }
}

export default function Workspace() {
  const { locale, page, courseId, lessonId } = useLoaderData<typeof loader>();
  const session = useAccount();
  const learning = useLearningState(session.account?.id ?? null);
  const state = { ...learning, ready: learning.ready && session.config !== null };
  const { visitLesson } = state;
  useStudyTimer(state.ready && (page === "lesson" || page === "project"), state.accountId, state.recordStudyTime);

  useEffect(() => {
    if (lessonId && session.config && state.ready) visitLesson(lessonId);
  }, [lessonId, visitLesson, session.config, state.ready]);

  const course = getCourse(courseId);
  const lesson = course?.lessons.find(({ id }) => id === lessonId);
  return (
    <WorkspaceShell locale={locale} context={pageTitle(page === "lesson" || page === "course" ? "courses" : page === "project" ? "projects" : page, locale)} state={state} accountName={session.account?.name}>
      {state.storageError && <p className="feedback storage-error" role="alert">{locale === "ru" ? "Браузер не сохранил прогресс." : "The browser could not save your progress."}</p>}
      {page === "" ? <Overview locale={locale} state={state} />
        : page === "course" && course ? <CoursePage course={course} locale={locale} state={state} />
        : page === "project" && course?.project ? <ProjectPage course={course} locale={locale} state={state} />
        : page === "lesson" && lesson && course ? <LessonPage key={lesson.id} course={course} locale={locale} state={state} lesson={lesson} />
        : page !== "lesson" && page !== "course" && page !== "project" ? <RemainingPage page={page} locale={locale} state={state} session={session} /> : null}
    </WorkspaceShell>
  );
}
