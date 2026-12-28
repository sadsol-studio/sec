import { useRef, type ReactNode } from "react";
import { BookOpen, Code, Compass, FolderOpen, GearSix, GitPullRequest, House, Flask, List, SquaresFour, Sun, UserCircle, X } from "@phosphor-icons/react";
import { Link, NavLink, useLocation } from "react-router";
import type { Locale } from "../content/regression";
import type { LearningState, Theme } from "../learning-state";

export const pages = {
  home: ["Home", "Главная", House],
  "": ["Overview", "Обзор", SquaresFour],
  courses: ["Courses", "Курсы", BookOpen],
  paths: ["Learning paths", "Маршруты", Compass],
  practice: ["Practice", "Практика", Code],
  projects: ["Projects", "Проекты", FolderOpen],
  laboratory: ["Local AI lab", "AI-лаборатория", Flask],
  contribute: ["Contribute", "Внести вклад", GitPullRequest],
  settings: ["Settings", "Настройки", GearSix],
} as const;

export function ThemeOptions({ state, ru, onSelect }: { state: LearningState; ru: boolean; onSelect?: () => void }) {
  const labels: Record<Theme, string> = ru
    ? { light: "Светлая", dark: "Тёмная", system: "Системная" }
    : { light: "Light", dark: "Dark", system: "System" };
  return (
    <div className="theme-options">
      {(["light", "dark", "system"] as const).map((theme) => (
        <button type="button" key={theme} aria-pressed={state.theme === theme} onClick={() => { state.changeTheme(theme); onSelect?.(); }}>
          {labels[theme]}
        </button>
      ))}
    </div>
  );
}

export function WorkspaceShell({ locale, context, state, accountName, children }: { locale: Locale; context: string; state: LearningState; accountName?: string; children: ReactNode }) {
  const ru = locale === "ru";
  const base = `/${locale}`;
  const { pathname, search, hash } = useLocation();
  const alternateLocale = ru ? "en" : "ru";
  const dialog = useRef<HTMLDialogElement>(null);
  const themeDetails = useRef<HTMLDetailsElement>(null);
  const themeSummary = useRef<HTMLElement>(null);
  const localePath = `/${alternateLocale}${pathname.slice(3)}${search}${hash}`;

  function sidebar() {
    return (
      <>
        <div className="sidebar-top">
          <Link className="wordmark" to={`${base}/home`} onClick={() => dialog.current?.close()} aria-label="sadsol. ml">
            <strong>sadsol.</strong><span>ml</span>
          </Link>
        </div>
        <nav className="nav-links" aria-label={ru ? "Учебное пространство" : "Workspace"}>
          {Object.entries(pages).map(([path, [en, russian, Icon]]) => (
            <NavLink key={path} to={path ? `${base}/${path}` : base} end={!path} onClick={() => dialog.current?.close()}>
              <Icon size={19} aria-hidden="true" />
              {ru ? russian : en}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink className="identity" to={`${base}/profile`} onClick={() => dialog.current?.close()}>
            <UserCircle size={30} weight="thin" aria-hidden="true" />
            <span><strong>{accountName || (ru ? "Гость" : "Guest learner")}</strong><small>{ru ? "Мой профиль" : "My profile"}</small></span>
          </NavLink>
        </div>
      </>
    );
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#main">{ru ? "К содержимому" : "Skip to content"}</a>
      <aside className="sidebar">{sidebar()}</aside>
      <dialog ref={dialog} className="mobile-nav" aria-label={ru ? "Навигация" : "Navigation"} onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
        <div className="mobile-nav-inner">
          <button className="icon-button mobile-close" type="button" onClick={() => dialog.current?.close()} aria-label={ru ? "Закрыть навигацию" : "Close navigation"}><X size={20} /></button>
          {sidebar()}
        </div>
      </dialog>
      <div className="workspace-body">
        <header className="topbar">
          <div className="top-context">
            <button className="icon-button mobile-trigger" type="button" onClick={() => dialog.current?.showModal()} aria-label={ru ? "Открыть навигацию" : "Open navigation"}><List size={22} /></button>
            <span className="breadcrumb-root">{ru ? "Обучение" : "Workspace"}</span><span className="breadcrumb-separator" aria-hidden="true">/</span>
            <span className="breadcrumb-current">{context}</span>
          </div>
          <div className="top-actions">
            <Link className="locale-switch" to={localePath} lang={alternateLocale} hrefLang={alternateLocale} aria-label={ru ? "English" : "Русский"}>
              <span aria-hidden="true">{alternateLocale.toUpperCase()}</span>
            </Link>
            <details className="theme-menu" ref={themeDetails} onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                themeSummary.current?.focus();
              }
            }}>
              <summary ref={themeSummary} className="icon-button" role="button" aria-label={ru ? "Открыть настройки темы" : "Open theme settings"}><Sun size={20} aria-hidden="true" /></summary>
              <ThemeOptions state={state} ru={ru} onSelect={() => {
                if (themeDetails.current) themeDetails.current.open = false;
                themeSummary.current?.focus();
              }} />
            </details>
          </div>
        </header>
        <main id="main" className="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
