import { z } from "zod";
import { emptyProgress, progressSchema } from "../progress/data";
import { reconcileProgress, sameData } from "../progress/reconcile";
import { openProgressStorage } from "../progress/storage.client";

const syncReply = z.object({ accountId: z.string(), revision: z.number().int().nonnegative(), progress: progressSchema.nullable() });
const inflight = new Map<string, Promise<void>>();

async function synchronize(accountId: string) {
  const storage = await openProgressStorage(accountId);
  if (!storage.snapshot || !storage.acknowledge) throw new Error("Account storage unavailable");
  const endpoint = "/api/account/progress";

  for (let attempt = 0; attempt < 3; attempt++) {
    const local = await storage.snapshot();
    const response = await fetch(endpoint, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not read account progress");
    const remote = syncReply.parse(await response.json());
    if (remote.accountId !== accountId) throw new Error("The active account changed");
    const remoteProgress = remote.progress ?? emptyProgress;
    const merged = reconcileProgress(local.synced, local.progress, remoteProgress);

    if (sameData(merged, remoteProgress)) {
      await storage.acknowledge(local, remoteProgress, remote.revision);
      return;
    }
    const saved = await fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, baseRevision: remote.revision, progress: merged }),
    });
    if (saved.status === 409) continue;
    if (!saved.ok) throw new Error("Could not write account progress");
    const reply = syncReply.parse(await saved.json());
    if (reply.accountId !== accountId) throw new Error("The active account changed");
    await storage.acknowledge(local, reply.progress ?? emptyProgress, reply.revision);
    return;
  }
  throw new Error("Account progress changed on another device");
}

export function syncAccount(accountId: string) {
  const existing = inflight.get(accountId);
  if (existing) return existing;
  const work = synchronize(accountId).finally(() => inflight.delete(accountId));
  inflight.set(accountId, work);
  return work;
}
