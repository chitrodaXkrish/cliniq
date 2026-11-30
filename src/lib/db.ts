import type { Pool } from "pg";
import { initializeLocalDatabase } from "./local-database.mjs";

/**
 * A lazy pg-compatible facade over the local embedded database or the
 * production PostgreSQL pool selected by the environment.
 */
export const pool = new Proxy({} as Pool, {
  get(_target, property) {
    return (...args: unknown[]) =>
      initializeLocalDatabase().then((localPool) => {
        const method = Reflect.get(localPool, property, localPool) as (...values: unknown[]) => unknown;
        return method.apply(localPool, args);
      });
  },
});

export async function databaseProblem(): Promise<string | null> {
  try {
    await pool.query("select 1");
    return null;
  } catch (error) {
    console.error(process.env.VERCEL ? "production database unavailable:" : "local database unavailable:", error);
    const detail = error instanceof Error ? error.message : "Unknown local database error";
    const databaseName = process.env.VERCEL ? "production" : "local";
    return `The ${databaseName} clinic database could not start: ${detail}`;
  }
}
