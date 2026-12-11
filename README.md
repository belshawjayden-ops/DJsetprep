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

## Structure

```
src/app/                  routes: / (landing), (app)/dashboard|library|import|sets, (auth)/login|signup
src/components/ui         design-system primitives (Button, Panel, Badge, Stat, EmptyState...)
src/components/music      KeyBadge, EnergyMeter, CamelotWheel
src/components/marketing  landing page sections
src/components/app        app shell (sidebar, topbar) and dashboard
src/lib/music             Camelot conversion (pure)
src/lib/domain            Zod schemas (source of truth for types) + selectors
src/lib/data              WorkspaceRepository interface, local implementation, store
src/lib/billing           plan definitions and entitlements (Stripe-ready, not live)
```

## Build stages

1. Design system, landing, app shell, dashboard ✅
2. Music library ✅
3. Rekordbox XML import ✅
4. Set builder
5. Harmonic engine, energy, transitions, CSV export
6. Supabase auth, migrations, RLS
