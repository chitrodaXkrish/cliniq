# CLINIQ

CLINIQ uses an embedded PostgreSQL-compatible database for local development. A production deployment on Vercel must use a reachable PostgreSQL database because the deployed site cannot access a database file on your computer.

## Run locally

```sh
npm install
npm run dev
```

Open `http://localhost:3000`. The local database starts automatically, applies the schema, and creates the two accounts on first run. Database files are stored under `.local-data/cliniq/` and are excluded from Git.

| Email | Password | First sign-in |
| --- | --- | --- |
| `admin@cliniq.com` | `Admin@1234` | Creates the CLINIQ doctor workspace and opens the full dashboard |
| `karan@cliniq.com` | `Admin@1234` | Starts at clinic profile setup |

Patients, visits, prescriptions, staff, and clinic settings are stored in the local database and remain available when the app restarts.

`npm run db:migrate` applies pending local schema migrations. `npm run db:seed` ensures the local accounts exist.

## Production deployment

Configure these Vercel environment variables with PostgreSQL connection strings before deploying:

- `DATABASE_URL`: Supabase shared transaction-pooler URL (port `6543`) for Vercel runtime requests.
- `MIGRATE_DATABASE_URL`: Supabase session-pooler URL (port `5432`) for applying schema migrations and creating the restricted `cliniq_app` role.

The app seeds both demo accounts automatically on first production startup and applies pending migrations. Use the exact pooler URLs shown by Supabase's Connect dialog; the direct `db.<project-ref>.supabase.co` address may not be reachable from Vercel. Both URLs use the database password, not the Supabase service-role or anon API key. Supabase project URL/API keys alone are not PostgreSQL connection URLs. The local database is never used on Vercel.

For local development, the database stays on this computer in `.local-data/cliniq/`; it is not shared with deployments. Back up this folder to preserve local records.
