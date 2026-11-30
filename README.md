# CLINIQ

CLINIQ is a local clinic workspace. It uses an embedded PostgreSQL-compatible database stored on this computer; it does not connect to Supabase or another hosted database.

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

This local database is intended for the app running on this computer. It is not shared with other computers or serverless deployments. Back up `.local-data/cliniq/` to preserve local records.
