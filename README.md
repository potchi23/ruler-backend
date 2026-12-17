# Ruler — cycle tracker

A gentle period and cycle tracking app: Today overview, calendar, daily symptom log, insights, an anonymous community chat and privacy settings. Mobile-first UI with a soft pink / lavender theme and a light + dark mode.

> ⚠️ Everything in the app is an **estimate** based on logged history. It is not medical advice and must not be used as contraception.

## Features

| Screen | Route | What it does |
| --- | --- | --- |
| Today | `/dashboard` | Greeting, week strip, cycle ring (phase, cycle day), next-period estimate, reminders, daily insight |
| Calendar | `/calendar` | Month view with logged periods, predicted periods, fertile window and ovulation estimate; lets you add, edit and delete period dates by tapping **Edit period dates** |
| Log | `/daily-tracking` | Daily log for any date: moods, symptoms (incl. custom), flow, discharge & sex, water, sleep, workout, notes |
| Insights | `/statistics` | Average cycle / period length, last cycles bar chart with variability, symptom patterns, CSV export, short articles |
| Secret Chat | `/chat` | Anonymous community posts with categories, likes and comments |
| Settings | `/settings` | Display name, PIN lock, anonymous (discreet) mode, period / pill / water reminders, pregnancy mode, dark theme, copy a partner summary, JSON export, delete all data |

## Tech stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS v4 + CSS design tokens (`src/app/globals.css`)
- Supabase (PostgreSQL) accessed **server-side only** through Route Handlers
- Zod validation, Jest + ts-jest for the cycle engine tests

## Getting started

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project and run the migrations

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** and run the migration files **in order**:
   1. `supabase/migrations/20240102000000_schema_without_auth.sql`
   2. `supabase/migrations/20240103000000_ui_features.sql`

   ⚠️ Migration `..._schema_without_auth.sql` **drops** the old Ruler tables if they exist. Run it only once on a fresh project (or when you are happy to lose old data).

### 3. Environment variables

Get the values from **Project Settings → API** (or the project's "Connect" dialog):

| Variable | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local` and Vercel | Project URL, e.g. `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | `.env.local` and Vercel | Server-only secret. Use the **service_role** key (or the new `sb_secret_…` secret key). Never prefix it with `NEXT_PUBLIC_`. |

`SUPABASE_URL` and `SUPABASE_SECRET_KEY` are also accepted as fallbacks.

Create `.env.local` (see `.env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 4. Run

```bash
npm run dev      # http://localhost:3000
npm test         # cycle engine + calendar tests
npm run build    # production build
```

## Deploying to Vercel

1. Push the repo to GitHub and import it in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in **Project → Settings → Environment Variables** (Production).
3. Deploy. No local filesystem, no background workers — only Route Handlers.

### Troubleshooting

- **API returns 500 / logs show `PGRST205` ("Could not find the table …")** → run both migrations in the Supabase SQL Editor.
- **`Expected 3 parts in JWT; got 1` or 401 from Supabase REST** → the service key is wrong, revoked or is not the server key. Copy the **service_role** key again from Project Settings → API; the publishable/anon key cannot be used by the server because RLS is enabled with no policies.
- **Pages show "Something went wrong"** → check the env vars are set for the right environment and redeploy.

## API

All routes are JSON (except the export download). No authentication — see the caveat below.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/cycles` | List logged cycles (newest first) |
| `POST` | `/api/cycles` | Add a period `{ start_date, end_date?, notes? }` |
| `GET` / `PATCH` / `DELETE` | `/api/cycles/[id]` | Read / edit / delete one period |
| `GET` | `/api/logs?date=YYYY-MM-DD` | One log with `symptom_ids` (or `data: null`) |
| `GET` | `/api/logs` | List all logs |
| `POST` | `/api/logs` | Save (upsert) a day’s log, including `symptom_ids` |
| `GET` / `PATCH` / `DELETE` | `/api/logs/[id]` | Read / edit / delete one log |
| `POST` | `/api/logs/[id]/symptoms` | Attach a symptom `{ symptom_id, severity? }` |
| `GET` / `POST` | `/api/symptoms` | Symptom catalogue / add custom symptom |
| `GET` | `/api/predictions?date=YYYY-MM-DD` | Cycle estimates (averages, next period, fertile window, ovulation, phase) |
| `GET` | `/api/statistics` | Averages, variability, recent cycle lengths, symptom patterns |
| `GET` / `PATCH` | `/api/settings` | Read / update preferences |
| `GET` / `POST` | `/api/chat?category=` | List / create anonymous posts |
| `POST` | `/api/chat/[id]/like` | Like a post |
| `GET` / `POST` | `/api/chat/[id]/comments` | List / add comments |
| `GET` | `/api/export?format=json\|csv` | Download all data (JSON) or daily logs (CSV) |
| `DELETE` | `/api/data` | Delete all logs, cycles, chat and reset settings |

## Project structure

```
src/
  app/
    layout.tsx, globals.css      # design tokens, theme script, app shell
    dashboard/                   # Today
    calendar/                    # Calendar + period editor sheet
    daily-tracking/              # Log
    statistics/                  # Insights
    chat/                        # Secret Chat
    settings/                    # Settings
    api/                         # Route Handlers (cycles, logs, symptoms, predictions,
                                 # statistics, settings, chat, export, data)
  components/                    # AppProviders, TabBar, CycleRing, WeekStrip, PeriodSheet, Sheet, Toggle, …
  lib/
    cycle-calculations/          # pure calculation engine + calendar marks
    supabase/admin.ts            # server-only Supabase client (service role key)
    validation/                  # Zod schemas
    client/                      # fetch helper, pin, theme, alias, download, toast
    format.ts, content/          # date formatting, articles
  types/                         # shared TypeScript types
supabase/migrations/             # SQL schema + seed data
tests/                           # Jest unit tests for the engine and calendar marks
```

## Privacy & security notes

- **There is no login.** The app is single-tenant: every visitor to the deployment sees and edits the same data. The API uses the Supabase service role key on the server, which bypasses Row Level Security. Do not put sensitive data on a public URL until you add access control.
- RLS is enabled on every table with no policies, so the anon/publishable key cannot read or write data directly from a browser.
- The service role key is only read in `src/lib/supabase/admin.ts` (server-only).
- **PIN lock** hashes a 4-digit PIN with SHA-256 and stores it in `localStorage`; it only covers the UI in that browser and is not real authentication.
- Reminders (period / pill / water) are in-app banners shown on the Today screen, not push notifications.
