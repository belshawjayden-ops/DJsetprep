# DJ SetPrep

Set preparation workspace for Rekordbox DJs. Next.js (App Router) · TypeScript · Tailwind v4 · Recharts · Zod · Supabase (auth + Postgres with RLS).

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
npm test
```

No credentials needed to develop: without accounts switched on, data is stored in the browser ("browser-only mode") and seeded with a fictional sample library. See `.env.example`.

## Waitlist (Supabase)

The landing page has a waitlist form. Without Supabase keys it says the waitlist is not connected and saves nothing. To connect it:

1. Create a Supabase project (choose a UK or EU region).
2. In the SQL editor, run `supabase/migrations/0001_waitlist.sql`. It creates the `waitlist` table with Row Level Security: the public anon key can insert a signup and cannot read the list.
3. Copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings, API). Set the same two variables on your host.
4. Read signups in the Supabase dashboard (Table editor). Never expose the service role key in the browser.

## Accounts (Supabase Auth)

Signed-in users' tracks and sets live in Supabase; guests keep working in browser-only mode. Accounts stay off until you switch them on, so the steps can be done in any order without breaking the live site.

1. **Database.** In the SQL editor, run `supabase/migrations/0002_accounts.sql`. It creates `profiles`, `tracks` and `sets` with Row Level Security (each user sees only their own rows), plan limits enforced in the database (Free: 500 tracks, 3 sets), and `delete_my_account()`. Safe to run again.
2. **Auth, URL configuration.** Site URL: your production URL (e.g. `https://d-jsetprep.vercel.app`). Redirect URLs: add `https://d-jsetprep.vercel.app/auth/confirm` and `http://localhost:3000/auth/confirm`.
3. **Auth, email templates** (recommended, so links work when opened on another device):
   - Confirm signup: link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
   - Reset password: link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
   The default templates also work, but only in the browser that asked for the email.
4. **Email sending.** Supabase's built-in email is for testing and is heavily rate limited. Before real users, add custom SMTP (Auth, SMTP settings) with a provider such as Resend or Postmark, and name it in the privacy policy.
5. **Switch on.** Set `NEXT_PUBLIC_ACCOUNTS_ENABLED=true` on the host and redeploy.

Plans: `profiles.plan` can only be changed with the service role (for Stripe later). Users cannot change it themselves.

## Legal pages

`/privacy` and `/terms` are drafts with a visible draft notice. Fill the parts in square brackets and get them reviewed before launch.

## Marketing

See `marketing/README.md` for the video recorder and content rules.

## Structure

```
src/app/                  routes: / (landing), privacy, terms, (app)/dashboard|library|import|sets|account,
                          (auth)/login|signup|forgot-password|reset-password, auth/confirm (email links)
src/proxy.ts              refreshes the Supabase session cookie on app routes
src/app/actions           server actions (waitlist)
src/components/ui         design-system primitives (Button, Panel, Badge, Stat, EmptyState...)
src/components/music      KeyBadge, EnergyMeter, CamelotWheel
src/components/marketing  landing page sections
src/components/app        app shell (sidebar, topbar) and dashboard
src/lib/music             Camelot conversion (pure)
src/lib/domain            Zod schemas (source of truth for types) + selectors
src/lib/data              WorkspaceRepository: browser (local) and Supabase (cloud) implementations, store
src/lib/auth              session store, form validation, safe redirects
src/lib/supabase          browser and server clients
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
5. Harmonic engine, energy, transitions, CSV export ✅
6. Supabase auth, migrations, RLS, production readiness ✅
