# Ruler — implementation summary

See [README.md](./README.md) for setup, migrations, Vercel deployment and the API reference.

- **UI**: Today (`/dashboard`), Calendar (`/calendar`), Log (`/daily-tracking`), Insights (`/statistics`), Secret Chat (`/chat`), Settings (`/settings`), styled after the Bloom reference design (pink/lavender, light + dark).
- **No authentication**: the earlier Supabase Auth login/register flow was removed. The server uses a service-role Supabase client (`src/lib/supabase/admin.ts`); only period/log/chat/settings data is stored.
- **Engine**: `src/lib/cycle-calculations/index.ts` calculates averages, next period, fertile window, ovulation, current cycle day, phase, variability and confidence from logged history; `calendar.ts` builds calendar marks. Unit tests: `tests/cycle-calculations.test.ts` (`npm test`).
- **Database**: `supabase/migrations/20240102000000_schema_without_auth.sql` (base schema) and `supabase/migrations/20240103000000_ui_features.sql` (log fields, settings, symptom seed, chat tables + seed posts). Run both in the Supabase SQL editor.
- **APIs**: cycles, logs (upsert by date), symptoms, predictions, statistics, settings, chat (+likes/comments), export (JSON/CSV), delete all data.
- **Privacy caveat**: there is no login, so anyone with the deployment URL can access the same data. RLS is enabled with no policies; the API uses the server-only service role key.
