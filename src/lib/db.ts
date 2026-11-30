import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __cliniqPool: Pool | undefined;
}

export const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);

export const pool =
  global.__cliniqPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 8_000,
  });

if (process.env.NODE_ENV !== "production") {
  global.__cliniqPool = pool;
}

const unreachableCodes = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EAI_AGAIN",
  "28P01",
  "28000",
  "3D000",
  "57P03",
  "53300",
]);

export function isConnectionError(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === "string" && unreachableCodes.has(code);
}

/**
 * Why the database cannot be used right now, or null when it answers.
 * Server actions call this first so a missing or unreachable database comes
 * back as a message on the form instead of an opaque 500.
 */
export async function databaseProblem(): Promise<string | null> {
  if (!isDatabaseConfigured) {
    return "Sign-in is unavailable: this deployment has no database. If you run it, set DATABASE_URL to a reachable Postgres URL and redeploy.";
  }
  try {
    await pool.query("select 1");
    return null;
  } catch (err) {
    if (!isConnectionError(err)) return null;
    console.error("database unreachable:", (err as { message?: string }).message);
    return "Sign-in is unavailable: the clinic database cannot be reached from this deployment. If you run it, check that DATABASE_URL points at a Postgres this server can reach.";
  }
}
