import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";

const url = process.env.MIGRATE_DATABASE_URL;
if (!url) {
  console.error("MIGRATE_DATABASE_URL is not set");
  process.exit(1);
}

const dir = path.join(process.cwd(), "src/db/migrations");

const client = new Client({ connectionString: url });
await client.connect();

await client.query(`create table if not exists schema_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
)`);

const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
const applied = new Set(
  (await client.query("select name from schema_migrations")).rows.map((r) => r.name),
);

for (const file of files) {
  if (applied.has(file)) {
    console.log(`skip ${file}`);
    continue;
  }
  const sql = await readFile(path.join(dir, file), "utf8");
  console.log(`apply ${file}`);
  await client.query("begin");
  try {
    await client.query(sql);
    await client.query("insert into schema_migrations (name) values ($1)", [file]);
    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
}

await client.end();
console.log("migrations complete");
