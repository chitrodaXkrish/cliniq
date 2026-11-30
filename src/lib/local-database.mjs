import { randomBytes, randomUUID, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { createPgConfig } from "@electric-sql/pglite/node-postgres";

const scryptAsync = promisify(scrypt);
const LOCAL_DATA_DIR = path.resolve(process.cwd(), ".local-data", "cliniq");
const accounts = [
  { email: "admin@cliniq.com", fullName: "CLINIQ Admin", password: "Admin@1234" },
  { email: "karan@cliniq.com", fullName: "Karan", password: "Admin@1234" },
];

async function passwordHash(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

async function seedAccounts(pool) {
  for (const account of accounts) {
    const hash = await passwordHash(account.password);
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("set local role cliniq_app");
      await client.query("select set_config('app.user_email', $1, true)", [account.email]);
      const existing = await client.query(
        "select id from users where lower(email) = lower($1) limit 1",
        [account.email],
      );
      if (existing.rowCount) {
        const id = existing.rows[0].id;
        await client.query("select set_config('app.user_id', $1, true)", [id]);
        await client.query(
          "update users set full_name=$2, password_hash=$3, is_active=true where id=$1",
          [id, account.fullName, hash],
        );
      } else {
        const id = randomUUID();
        await client.query("select set_config('app.user_id', $1, true)", [id]);
        await client.query(
          `insert into users (id, full_name, email, password_hash, is_active)
           values ($1,$2,$3,$4,true)
           on conflict do nothing`,
          [id, account.fullName, account.email, hash],
        );
      }
      await client.query("commit");
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}

async function migrate(pool) {
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock(hashtext('cliniq_schema_migrations'))");
    await migrateWithLock(client);
  } finally {
    await client.query("select pg_advisory_unlock(hashtext('cliniq_schema_migrations'))").catch(() => undefined);
    client.release();
  }
}

async function migrateWithLock(client) {
  await client.query(`do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'cliniq_app') then
      create role cliniq_app nologin;
    end if;
  end $$`);
  await client.query(`create table if not exists schema_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )`);

  const migrationsDir = path.join(process.cwd(), "src", "db", "migrations");
  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith(".sql")).sort();
  const applied = new Set(
    (await client.query("select name from schema_migrations")).rows.map((row) => row.name),
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    }
  }
}

async function startEmbeddedDatabase() {
  await mkdir(path.dirname(LOCAL_DATA_DIR), { recursive: true });
  const pglite = new PGlite(LOCAL_DATA_DIR, { extensions: { pgcrypto } });
  await pglite.waitReady;
  const pool = new Pool({ ...createPgConfig(pglite), max: 1, connectionTimeoutMillis: 30_000 });
  await migrate(pool);
  await seedAccounts(pool);
  return pool;
}

async function startProductionDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is missing. Configure a reachable PostgreSQL connection in the Vercel project settings.");
  }

  const migrationUrl = process.env.MIGRATE_DATABASE_URL;
  if (!migrationUrl) {
    throw new Error("MIGRATE_DATABASE_URL is missing. Configure the Supabase session-pooler URL for schema migrations.");
  }
  const runtimeProject = supabaseProjectRef(connectionString);
  const migrationProject = supabaseProjectRef(migrationUrl);
  if (runtimeProject && migrationProject && runtimeProject !== migrationProject) {
    throw new Error("DATABASE_URL and MIGRATE_DATABASE_URL point to different Supabase projects.");
  }

  const migrationPool = new Pool({
    connectionString: migrationUrl,
    max: 1,
    connectionTimeoutMillis: 10_000,
  });
  try {
    await migrate(migrationPool);
  } finally {
    await migrationPool.end();
  }

  // The migration connection may be a privileged database owner. Application
  // connections always assume the restricted role so PostgreSQL RLS applies.
  const pool = new Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 10_000,
  });
  await seedAccounts(pool);
  return pool;
}

function supabaseProjectRef(connectionString) {
  try {
    const username = new URL(connectionString).username;
    return username.startsWith("postgres.") ? username.slice("postgres.".length) : null;
  } catch {
    return null;
  }
}

export function initializeLocalDatabase() {
  if (!globalThis.__cliniqLocalDatabase) {
    globalThis.__cliniqLocalDatabase = process.env.VERCEL
      ? startProductionDatabase()
      : startEmbeddedDatabase();
  }
  return globalThis.__cliniqLocalDatabase;
}
