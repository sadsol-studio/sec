import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Algorithm, hash, verify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import nodemailer from "nodemailer";

if (existsSync(".env")) process.loadEnvFile();

const privateHeaders = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
export const recoveryAvailable = () => Boolean(process.env.SADSOL_SMTP_URL && process.env.SADSOL_MAIL_FROM);

export function accountOrigin(request: Request) {
  const configured = process.env.SADSOL_APP_ORIGIN;
  if (configured) {
    const url = new URL(configured);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return null;
    return url.origin;
  }
  if (process.env.NODE_ENV === "production") return null;
  const url = new URL(request.url);
  return ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ? url.origin : null;
}

function localSecret(path: string) {
  const secretPath = `${path}.secret`;
  try {
    writeFileSync(secretPath, randomBytes(32).toString("base64url"), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return readFileSync(secretPath, "utf8");
}

async function startAuth(origin: string, configuredSecret: string | undefined) {
  const dbPath = resolve(process.env.SADSOL_DATABASE_PATH || ".data/sec-learning.sqlite");
  mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
  const secret = configuredSecret ?? localSecret(dbPath);
  const database = new DatabaseSync(dbPath);
  database.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL");
  const argon = { algorithm: Algorithm.Argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };
  const options = {
    database,
    baseURL: origin,
    secret,
    trustedOrigins: [origin],
    rateLimit: { enabled: true, max: 100, window: 60 },
    advanced: { cookiePrefix: "sadsol-sec", useSecureCookies: origin.startsWith("https:") },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      password: {
        hash: (password: string) => hash(password, argon),
        verify: ({ hash: digest, password }: { hash: string; password: string }) => verify(digest, password),
      },
      ...(recoveryAvailable() ? {
        async sendResetPassword({ user, url }: { user: { email: string }; url: string }) {
          await nodemailer.createTransport(process.env.SADSOL_SMTP_URL!).sendMail({
            from: process.env.SADSOL_MAIL_FROM,
            to: user.email,
            subject: "sadsol. sec password reset",
            text: `Reset your sadsol. sec password / Восстановление пароля: ${url}`,
          });
        },
      } : {}),
    },
    user: { deleteUser: { enabled: true } },
  };
  try {
    const migrations = await getMigrations(options);
    await migrations.runMigrations();
    database.exec(`CREATE TABLE IF NOT EXISTS learning_progress (
      user_id TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL,
      snapshot TEXT NOT NULL
    )`);
    return { auth: betterAuth(options), database, origin };
  } catch (error) {
    database.close();
    throw error;
  }
}

const instances = new Map<string, ReturnType<typeof startAuth>>();
let migrationQueue: Promise<unknown> = Promise.resolve();

export function accountsAvailable(request: Request) {
  const secret = process.env.SADSOL_AUTH_SECRET;
  return Boolean(accountOrigin(request) && (process.env.NODE_ENV !== "production" || (secret && secret.length >= 32)));
}

export async function accountServices(request: Request) {
  const origin = accountOrigin(request);
  const secret = process.env.SADSOL_AUTH_SECRET || undefined;
  if (!origin || !accountsAvailable(request)) return null;
  const existing = instances.get(origin);
  if (existing) return existing;
  const started = migrationQueue.then(() => startAuth(origin, secret)).catch((error: unknown) => {
    instances.delete(origin);
    throw error;
  });
  migrationQueue = started.catch(() => {});
  instances.set(origin, started);
  return started;
}

export function privateJson(data: unknown, status = 200) {
  return Response.json(data, { status, headers: privateHeaders });
}

export function withoutCache(response: Response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(privateHeaders)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}
