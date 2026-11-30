# CLINIQ demo

CLINIQ is a browser-only demonstration prototype. It uses the existing clinic screens and keeps demo sessions, clinic profiles, patients, visits, prescriptions, staff, and settings in browser `localStorage`. It does not connect to Supabase, PostgreSQL, or an authentication service.

## Run

```sh
npm install
npm run dev
```

The same predefined accounts work on localhost, Vercel previews, and the production domain:

| Email | Password | First sign-in |
| --- | --- | --- |
| `admin@cliniq.com` | `Admin@1234` | Opens the doctor dashboard |
| `karan@cliniq.com` | `Admin@1234` | Starts clinic profile setup |

The clinic setup and demo records persist in the current browser profile. Clearing site data removes them. Browser-local storage is for this controlled prototype, not real patient records.
