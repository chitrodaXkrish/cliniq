import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __cliniqPool: Pool | undefined;
}

export const pool =
  global.__cliniqPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
  });

if (process.env.NODE_ENV !== "production") {
  global.__cliniqPool = pool;
}
