// Standalone optional API process. Build with esbuild --packages=external.
// No React, route catalog, static files or UI imports.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { loader as authGet, action as authAction } from "./auth-route";
import { loader as progressGet, action as progressAction } from "./progress-route";
import { maxBackupBytes } from "../progress/data";

const port = Number(process.env.SADSOL_API_PORT || "4174");
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid SADSOL_API_PORT");
const configuredOrigin = process.env.SADSOL_APP_ORIGIN;
let origin = `http://127.0.0.1:${port}`;
if (configuredOrigin) {
  const parsed = new URL(configuredOrigin);
  if (parsed.username || parsed.password || !["http:", "https:"].includes(parsed.protocol) ||
      parsed.pathname !== "/" || parsed.search || parsed.hash) throw new Error("SADSOL_APP_ORIGIN must be an origin only");
  origin = parsed.origin;
}
if (process.env.NODE_ENV === "production" && (!configuredOrigin || !origin.startsWith("https://") ||
    !process.env.SADSOL_AUTH_SECRET || process.env.SADSOL_AUTH_SECRET.length < 32)) {
  throw new Error("Production API requires HTTPS SADSOL_APP_ORIGIN and a secret of at least 32 characters");
}

const alwaysHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
};
const strippedHeaders = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer",
  "transfer-encoding", "upgrade", "host", "content-length", "forwarded", "x-real-ip",
  "cf-connecting-ip", "true-client-ip", "x-client-ip", "x-cluster-client-ip",
]);

function fail(res: ServerResponse, status: number, detail: string, close = false) {
  if (res.headersSent || res.destroyed) return;
  if (close) res.setHeader("Connection", "close");
  res.writeHead(status, { ...alwaysHeaders, "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ error: detail }));
}

// Buffer only a small, explicitly limited request body. This prevents the
// Fetch body's cancellation from destroying the response socket prematurely.
async function readLimited(req: IncomingMessage, limit: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const length = req.headers["content-length"];
  if (length !== undefined && (!/^[0-9]+$/.test(length) || Number(length) > limit)) return null;
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const value = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += value.byteLength;
    if (total > limit) return null;
    chunks.push(value);
  }
  return new Uint8Array(Buffer.concat(chunks, total));
}

function fetchHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  // Do not trust arbitrary proxy, host, identity or CDN forwarding headers.
  // Canonical public origin is supplied exclusively by configuration.
  const connectionTokens = new Set(String(req.headers.connection || "").toLowerCase().split(",").map(s => s.trim()));
  for (let i = 0; i < req.rawHeaders.length; i += 2) {
    const name = req.rawHeaders[i].toLowerCase();
    const value = req.rawHeaders[i + 1];
    if (strippedHeaders.has(name) || name.startsWith("x-forwarded-") || connectionTokens.has(name)) continue;
    headers.append(name, value);
  }
  headers.set("host", new URL(origin).host);
  return headers;
}

async function sendFetch(res: ServerResponse, response: Response) {
  // Set-Cookie cannot be comma-folded: Expires itself contains a comma.
  for (const [name, value] of response.headers) {
    if (name.toLowerCase() === "set-cookie" || strippedHeaders.has(name.toLowerCase()) ||
        name.toLowerCase() === "connection") continue;
    res.setHeader(name, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader("Set-Cookie", cookies);
  for (const [name, value] of Object.entries(alwaysHeaders)) res.setHeader(name, value);
  res.statusCode = response.status;
  if (!response.body) { res.end(); return; }
  await pipeline(Readable.fromWeb(response.body as import("node:stream/web").ReadableStream), res);
}

async function route(req: IncomingMessage, res: ServerResponse) {
  try {
    const raw = req.url;
    if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || raw.includes("#")) {
      fail(res, 400, "Invalid request target", true); return;
    }
    const url = new URL(raw, origin);
    if (url.origin !== origin) { fail(res, 400, "Invalid request target", true); return; }
    const auth = url.pathname.startsWith("/api/auth/");
    const progress = url.pathname === "/api/account/progress";
    if (!auth && !progress) { fail(res, 404, "Not found", true); return; }
    const method = req.method || "";
    if (method !== "GET" && !(auth && method === "POST") && !(progress && method === "PUT")) {
      res.setHeader("Allow", auth ? "GET, POST" : "GET, PUT");
      fail(res, 405, "Method not allowed", true); return;
    }
    let body: Uint8Array<ArrayBuffer> | undefined;
    if (method !== "GET") {
      if (req.headers.origin !== origin) {
        fail(res, 403, "Invalid origin", true); return;
      }
      if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
        fail(res, 415, "Invalid content type", true); return;
      }
      const bytes = await readLimited(req, auth ? 16384 : maxBackupBytes);
      if (bytes === null) { fail(res, 413, "Request body too large", true); return; }
      body = bytes;
    } else if (req.headers["transfer-encoding"] || Number(req.headers["content-length"] || 0) > 0) {
      fail(res, 400, "Unexpected request body", true); return;
    }
    const request = new Request(url, { method, headers: fetchHeaders(req), ...(body ? { body } : {}) });
    const handler = auth ? (method === "GET" ? authGet : authAction)
      : (method === "GET" ? progressGet : progressAction);
    const response = await handler({ request });
    await sendFetch(res, response);
  } catch (error) {
    // Do not log cookies, passwords, payloads, snapshot content or raw URL.
    if (!res.headersSent) fail(res, 500, "Internal server error", true);
    else res.destroy();
    if (!(error instanceof Error && error.name === "AbortError")) console.error("API request failed");
  }
}

const server = createServer({
  maxHeaderSize: 16 * 1024,
  requestTimeout: 15_000,
  headersTimeout: 10_000,
  keepAliveTimeout: 5_000,
}, (req, res) => { void route(req, res); });
server.maxHeadersCount = 64;
server.maxRequestsPerSocket = 100;
server.listen(port, "127.0.0.1", () => {
  console.info(`sadsol. sec API on 127.0.0.1:${port}`);
});
function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10_000).unref();
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
