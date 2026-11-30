import { initializeLocalDatabase } from "../src/lib/local-database.mjs";

await initializeLocalDatabase();
console.log("Local CLINIQ accounts are ready.");
