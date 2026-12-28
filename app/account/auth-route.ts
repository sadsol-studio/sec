import { accountServices, accountsAvailable, privateJson, recoveryAvailable, withoutCache } from "./auth.server";
import { readTextWithin } from "./request-body.server";

async function handler({ request }: { request: Request }) {
  const path = new URL(request.url).pathname;
  if (request.method === "GET" && path === "/api/auth/status") {
    const config = { available: accountsAvailable(request), recovery: recoveryAvailable() };
    if (!config.available || !request.headers.get("Cookie")) return privateJson({ config, session: null });
    const service = await accountServices(request);
    const response = service ? await service.auth.api.getSession({ headers: request.headers }) : null;
    const user = response?.user;
    return privateJson({ config, session: user ? { user: { id: user.id, name: user.name, email: user.email } } : null });
  }

  const service = await accountServices(request);
  if (!service) return privateJson({ error: "Accounts unavailable" }, 503);
  if (request.method === "GET") return withoutCache(await service.auth.handler(request));

  if (request.headers.get("Origin") !== service.origin) return privateJson({ error: "Invalid origin" }, 403);
  const type = request.headers.get("Content-Type")?.split(";")[0];
  if (type !== "application/json") return privateJson({ error: "Invalid content type" }, 415);
  const body = await readTextWithin(request, 16384);
  if (body === null) return privateJson({ error: "Invalid request body" }, 413);
  const bounded = new Request(request.url, { method: request.method, headers: request.headers, body });
  return withoutCache(await service.auth.handler(bounded));
}

export const loader = handler;
export const action = handler;
