import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse, useLocation, useRouteError } from "react-router";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "./styles.css";

const initializeTheme = `try {const value = localStorage.getItem("sadsol.ml.theme"); if (value === "dark" || value === "light") document.documentElement.dataset.theme = value;} catch {}`;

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

export default function Root() {
  return <Outlet />;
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
