import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

const configSchema = z.object({ available: z.boolean(), recovery: z.boolean() });
const sessionSchema = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string() }),
}).nullable();

export type AccountSession = z.infer<typeof sessionSchema>;
const accountStatus = z.object({ config: configSchema, session: sessionSchema });

export function useAccount() {
  const [current, setCurrent] = useState<{
    config: z.infer<typeof configSchema> | null;
    session: AccountSession;
  }>({ config: null, session: null });

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/status", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not read session");
      setCurrent(accountStatus.parse(await response.json()));
    } catch {
      setCurrent({ config: { available: false, recovery: false }, session: null });
    }
  }, []);

  useEffect(() => {
    void refresh();
    function onStorage(event: StorageEvent) {
      if (event.key === "sadsol.sec.session") void refresh();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("online", refresh);
    return () => {window.removeEventListener("storage", onStorage); window.removeEventListener("online", refresh);};
  }, [refresh]);

  return { account: current.session?.user ?? null, config: current.config, refresh };
}

export async function accountRequest(path: string, body: object) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Account request failed");
}

export function broadcastSession() {
  try {
    localStorage.setItem("sadsol.sec.session", crypto.randomUUID());
  } catch {}
}
