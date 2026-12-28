import { z } from "zod";
import { maxBackupBytes, progressSchema } from "../progress/data";
import { accountServices, privateJson } from "./auth.server";
import { readTextWithin } from "./request-body.server";

const requestSchema = z.strictObject({
  accountId: z.string(),
  baseRevision: z.number().int().nonnegative(),
  progress: progressSchema,
});

async function readBody(request: Request) {
  const text = await readTextWithin(request, maxBackupBytes);
  if (text === null) return null;
  try { return JSON.parse(text) as unknown; }
  catch { return null; }
}

async function handler({ request }: { request: Request }) {
  const service = await accountServices(request);
  if (!service) return privateJson({ error: "Accounts unavailable" }, 503);
  const session = await service.auth.api.getSession({ headers: request.headers });
  if (!session) return privateJson({ error: "Authentication required" }, 401);
  const accountId = session.user.id;
  const get = () => {
    const document = service.database.prepare("SELECT revision, snapshot FROM learning_progress WHERE user_id = ?").get(accountId);
    return {
      accountId,
      revision: Number(document?.revision ?? 0),
      progress: typeof document?.snapshot === "string" ? progressSchema.parse(JSON.parse(document.snapshot)) : null,
    };
  };

  if (request.method === "GET") return privateJson(get());
  if (request.method !== "PUT") return privateJson({ error: "Method not allowed" }, 405);
  if (request.headers.get("Origin") !== service.origin) return privateJson({ error: "Invalid origin" }, 403);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return privateJson({ error: "Invalid content type" }, 415);
  const body = requestSchema.safeParse(await readBody(request));
  if (!body.success) return privateJson({ error: "Invalid progress data" }, 400);
  if (body.data.accountId !== accountId) return privateJson({ error: "The active account changed" }, 403);

  const snapshot = JSON.stringify(body.data.progress);
  const previous = body.data.baseRevision;
  const updated = previous === 0
    ? service.database.prepare("INSERT OR IGNORE INTO learning_progress (user_id, revision, snapshot) VALUES (?, 1, ?)").run(accountId, snapshot)
    : service.database.prepare("UPDATE learning_progress SET revision = revision + 1, snapshot = ? WHERE user_id = ? AND revision = ?").run(snapshot, accountId, previous);
  return Number(updated.changes) === 1
    ? privateJson({ accountId, revision: previous + 1, progress: body.data.progress })
    : privateJson(get(), 409);
}

export const loader = handler;
export const action = handler;
