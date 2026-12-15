# DJ SetPrep

Set preparation workspace for Rekordbox DJs. Next.js (App Router) · TypeScript · Tailwind v4 · Recharts · Zod · Supabase (stage 6).

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
npm test
```

No credentials needed for stages 1 to 5: data is stored in the browser ("local mode") and seeded with a fictional sample library. See `.env.example` for later stages.

## Waitlist (Supabase)

The landing page has a waitlist form. Without Supabase keys it says the waitlist is not connected and saves nothing. To connect it:

1. Create a Supabase project (choose a UK or EU region).
2. In the SQL editor, run `supabase/migrations/0001_waitlist.sql`. It creates the `waitlist` table with Row Level Security: the public anon key can insert a signup and cannot read the list.
3. Copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings, API). Set the same two variables on your host.
4. Read signups in the Supabase dashboard (Table editor). Never expose the service role key in the browser.

## Legal pages

`/privacy` and `/terms` are drafts with a visible draft notice. Fill the parts in square brackets and get them reviewed before launch.

## Marketing

See `marketing/README.md` for the video recorder and content rules.

## Structure

```
src/app/                  routes: / (landing), privacy, terms, (app)/dashboard|library|import|sets, (auth)/login|signup
src/app/actions           server actions (waitlist)
src/components/ui         design-system primitives (Button, Panel, Badge, Stat, EmptyState...)
src/components/music      KeyBadge, EnergyMeter, CamelotWheel
src/components/marketing  landing page sections
src/components/app        app shell (sidebar, topbar) and dashboard
src/lib/music             Camelot conversion (pure)
src/lib/domain            Zod schemas (source of truth for types) + selectors
src/lib/data              WorkspaceRepository interface, local implementation, store
src/lib/billing           plan definitions and entitlements (Stripe-ready, not live)
src/lib/waitlist          waitlist validation (Zod)
supabase/migrations       SQL migrations with RLS
marketing/                video recorder and content rules
```

## Build stages

1. Design system, landing, app shell, dashboard ✅
2. Music library ✅
3. Rekordbox XML import ✅
4. Set builder ✅
5. Harmonic engine, energy, transitions, CSV export
6. Supabase auth, migrations, RLS
