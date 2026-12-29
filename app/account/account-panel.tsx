import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Locale } from "../content/regression";
import type { LearningState } from "../learning-state";
import { accountRequest, broadcastSession, useAccount } from "./account-client";

type AccountState = ReturnType<typeof useAccount>;

export function AccountPanel({ locale, session, state }: { locale: Locale; session: AccountState; state: LearningState }) {
  const ru = locale === "ru";
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"sign-in" | "register" | "recover" | "delete">(search.get("register")==="1"?"register":"sign-in");
  const transferAfterRegistration = useRef(false);
  const token = search.get("token");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(()=>{
    if(!transferAfterRegistration.current||!session.account||!state.ready||state.accountId!==session.account.id)return;
    transferAfterRegistration.current=false;
    setBusy(true);
    void state.copyGuestData().then(()=>setMessage(ru?"Ваш маршрут и гостевой прогресс сохранены в аккаунте.":"Your route and guest progress are saved to your account."),()=>setError(ru?"Аккаунт создан, но перенос не завершён. Нажмите «Перенести гостевой прогресс».":"Account created but transfer did not finish. Use Copy guest progress.")).finally(()=>setBusy(false));
  },[session.account?.id,state.ready,state.accountId,state.copyGuestData,ru]);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await task();
    } catch {
      setError(ru ? "Не удалось выполнить действие. Проверьте данные и попробуйте ещё раз." : "Could not complete the request. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetSession() {
    await session.refresh();
    broadcastSession();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const name = String(values.get("name") ?? "").trim();
    void run(async () => {
      if (token) {
        await accountRequest("reset-password", { token, newPassword: password });
        setSearch({}, { replace: true });
        setMode("sign-in");
        setMessage(ru ? "Пароль обновлён. Войдите с новым паролем." : "Password updated. Sign in with your new password.");
        return;
      }
      if (mode === "recover") {
        await accountRequest("request-password-reset", { email, redirectTo: `/${locale}/account` });
        setMessage(ru ? "Если аккаунт существует, на почту придёт ссылка." : "If the account exists, you will receive a reset link.");
        return;
      }
      if (mode === "delete") {
        await accountRequest("delete-user", { password });
        setMode("sign-in");
        await resetSession();
        return;
      }
      if (mode === "register") {
        await accountRequest("sign-up/email", { name, email, password });
        if(search.get("from")==="onboarding")transferAfterRegistration.current=true;
      }
      else await accountRequest("sign-in/email", { email, password });
      await resetSession();
      if(search.get("from")==="welcome")navigate(mode==="register"?`/${locale}/onboarding`:`/${locale}`);
    });
  }

  if (!session.config) return <p className="feedback" role="status">{ru ? "Загрузка аккаунта…" : "Loading account…"}</p>;
  if (!session.config.available) return <p>{ru ? "На этом сервере доступно гостевое обучение." : "This server is available for guest learning."} <Link to={search.get("from")==="welcome"?`/${locale}/onboarding`:`/${locale}`}>{ru ? "Продолжить гостем" : "Continue as guest"}</Link></p>;

  const feedback = <>
    {message && <p className="feedback" role="status">{message}</p>}
    {error && <p className="feedback" role="alert">{error}</p>}
  </>;

  if (session.account && mode !== "delete" && !token) {
    return (
      <section className="plain-panel">
        <h2>{session.account.name}</h2>
        <p>{session.account.email}</p>
        <div className="data-actions">
          <button className="button primary" type="button" disabled={busy || !state.ready} onClick={() => void run(async () => {
            await state.synchronize();
            setMessage(ru ? "Прогресс синхронизирован." : "Progress synchronized.");
          })}>{ru ? "Синхронизировать сейчас" : "Sync now"}</button>
          <button className="button secondary" type="button" disabled={busy || !state.ready} onClick={() => void run(async () => {
            await state.copyGuestData();
            setMessage(ru ? "Гостевой прогресс перенесён." : "Guest progress copied.");
          })}>{ru ? "Перенести гостевой прогресс" : "Copy guest progress"}</button>
          <button className="button secondary" type="button" disabled={busy} onClick={() => void run(async () => {
            await accountRequest("sign-out", {});
            await resetSession();
          })}>{ru ? "Выйти" : "Sign out"}</button>
          <button className="text-button" type="button" disabled={busy} onClick={() => setMode("delete")}>{ru ? "Удалить аккаунт" : "Delete account"}</button>
        </div>
        {feedback}
      </section>
    );
  }

  const titles = {
    "sign-in": ru ? "Войти" : "Sign in",
    register: ru ? "Зарегистрироваться" : "Register",
    recover: ru ? "Отправить ссылку" : "Send recovery link",
    delete: ru ? "Подтвердить удаление" : "Confirm deletion",
  };
  return (
    <section className="plain-panel">
      {mode === "delete" && <p>{ru ? "Для удаления аккаунта и сохранённых на сервере данных введите пароль." : "Enter your password to delete your account and its server data."}</p>}
      <form className="study-form account-form" onSubmit={submit}>
        {mode === "register" && !token && <label>{ru ? "Имя" : "Name"}<input name="name" required maxLength={80} autoComplete="name" /></label>}
        {!token && mode !== "delete" && <label>{ru ? "Почта" : "Email"}<input name="email" required type="email" maxLength={254} autoComplete="email" /></label>}
        {(mode !== "recover" || token) && <label>{ru ? "Пароль" : "Password"}<input name="password" required type="password" minLength={mode === "register" || token ? 12 : undefined} maxLength={128} autoComplete={mode === "register" || token ? "new-password" : "current-password"} /></label>}
        <button type="submit" className="button primary" disabled={busy}>{token ? (ru ? "Сменить пароль" : "Set new password") : titles[mode]}</button>
      </form>
      {!token && <div className="data-actions">
        {mode === "sign-in" && <>
          <button type="button" className="text-button" onClick={() => setMode("register")}>{ru ? "Создать аккаунт" : "Create an account"}</button>
          {session.config.recovery && <button type="button" className="text-button" onClick={() => setMode("recover")}>{ru ? "Забыли пароль?" : "Forgot password?"}</button>}
          <Link className="text-button guest-link" to={search.get("from")==="welcome"?`/${locale}/onboarding`:`/${locale}`}>{ru ? "Продолжить гостем" : "Continue as guest"}</Link>
        </>}
        {mode !== "sign-in" && <button type="button" className="text-button" onClick={() => setMode("sign-in")}>{ru ? "Отмена" : "Cancel"}</button>}
      </div>}
      {feedback}
    </section>
  );
}
