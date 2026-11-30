import type { Pool } from "pg";

export function initializeLocalDatabase(): Promise<Pool>;
