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
    await pool.query("begin");
    try {
      const existing = await pool.query(
        "select id from users where lower(email) = lower($1) limit 1",
        [account.email],
      );
      if (!existing.rowCount) {
        const id = randomUUID();
        await pool.query("select set_config('app.user_id', $1, true)", [id]);
        await pool.query(
          `insert into users (id, full_name, email, password_hash, is_active)
           values ($1,$2,$3,$4,true)`,
          [id, account.fullName, account.email, await passwordHash(account.password)],
        );
      }
      await pool.query("commit");
    } catch (error) {
      await pool.query("rollback").catch(() => undefined);
      throw error;
    }
  }
}

async function migrate(pool) {
  await pool.query(`do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'cliniq_app') then
      create role cliniq_app nologin;
    end if;
  end $$`);
  await pool.query(`create table if not exists schema_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )`);

  const migrationsDir = path.join(process.cwd(), "src", "db", "migrations");
  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith(".sql")).sort();
  const applied = new Set(
    (await pool.query("select name from schema_migrations")).rows.map((row) => row.name),
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    await pool.query("begin");
    try {
      await pool.query(sql);
      await pool.query("insert into schema_migrations (name) values ($1)", [file]);
      await pool.query("commit");
    } catch (error) {
      await pool.query("rollback").catch(() => undefined);
      throw error;
    }
  }
}

async function startLocalDatabase() {
  if (process.env.VERCEL) {
    throw new Error("CLINIQ is configured for local use. Run it with npm run dev on this computer.");
  }

  await mkdir(path.dirname(LOCAL_DATA_DIR), { recursive: true });
  const pglite = new PGlite(LOCAL_DATA_DIR, { extensions: { pgcrypto } });
  await pglite.waitReady;
  const pool = new Pool({ ...createPgConfig(pglite), max: 1, connectionTimeoutMillis: 30_000 });
  await migrate(pool);
  await seedAccounts(pool);
  return pool;
}

export function initializeLocalDatabase() {
  if (!globalThis.__cliniqLocalDatabase) {
    globalThis.__cliniqLocalDatabase = startLocalDatabase();
  }
  return globalThis.__cliniqLocalDatabase;
}
