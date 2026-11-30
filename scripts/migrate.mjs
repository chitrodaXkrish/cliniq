import { initializeLocalDatabase } from "../src/lib/local-database.mjs";

await initializeLocalDatabase();
console.log("Local CLINIQ database is ready.");
