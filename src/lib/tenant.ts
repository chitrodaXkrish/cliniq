import type { PoolClient } from "pg";
import { pool } from "./db";

export async function run<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

/**
 * Runs a query inside a transaction that carries the tenant context.
 * app.clinic_id / app.user_id are consumed by the RLS policies, so anything
 * this callback does is physically confined to that clinic.
 */
export async function withTenant<T>(
  ctx: { clinicId: string; userId: string },
  fn: (c: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("set local role cliniq_app");
    await client.query("select set_config('app.clinic_id', $1, true)", [ctx.clinicId]);
    await client.query("select set_config('app.user_id', $1, true)", [ctx.userId]);
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

/** For pre-tenant reads: only the caller's own clinic_members rows are visible. */
export async function withUser<T>(userId: string, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("set local role cliniq_app");
    await client.query("select set_config('app.user_id', $1, true)", [userId]);
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}
