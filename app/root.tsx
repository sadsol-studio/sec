import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse, useLocation, useRouteError } from "react-router";
import { useEffect, useState, type ReactNode } from "react";
import "@fontsource-variable/inter";
import "./styles.css";

const initializeTheme = `try {const value = localStorage.getItem("sadsol.sec.theme"); if (value === "dark" || value === "light") document.documentElement.dataset.theme = value;} catch {}`;

export function headers() {
  return {
    "Content-Security-Policy": "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
}

export function Layout({ children }: { children: ReactNode }) {
  const locale = useLocation().pathname.split("/")[1] === "ru" ? "ru" : "en";
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <link rel="icon" type="image/svg+xml" href="/sec-mark.svg" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#181818" />
        <Links />
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

function OfflineStatus() {
  const [online, setOnline] = useState(true);
  const locale = useLocation().pathname.startsWith("/ru") ? "ru" : "en";
  useEffect(() => {
    const changed = () => setOnline(navigator.onLine);
    changed();
    window.addEventListener("online", changed);
    window.addEventListener("offline", changed);
    return () => {window.removeEventListener("online", changed); window.removeEventListener("offline", changed);};
  }, []);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let active = true;
    void navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(registration => {
      if (!active) return;
      const resources = performance.getEntriesByType("resource").map(entry => entry.name);
      registration.active?.postMessage({kind: "cache-public", urls: [location.href, "/en/courses", "/ru/courses", ...resources.filter(url => new URL(url,location.origin).origin === location.origin)]});
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return online ? null : <p className="offline-status" role="status">{locale === "ru" ? "Нет соединения: доступны сохранённые уроки и гостевой прогресс. Синхронизация аккаунта и внешние видео приостановлены." : "Offline: saved lessons and guest progress are available. Account sync and external videos are paused."}</p>;
}

export default function Root() {
  return <><OfflineStatus/><Outlet/></>;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const ru = useLocation().pathname.startsWith("/ru");
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="error-view">
      <h1>{missing ? (ru ? "Страница не найдена" : "Page not found") : (ru ? "Не удалось открыть страницу" : "Unable to open this page")}</h1>
      <a className="button primary" href={ru ? "/ru" : "/en"}>{ru ? "Вернуться к обзору" : "Back to overview"}</a>
    </main>
  );
}
