# Visibloom

AI visibility for local businesses. Brief: [CLAUDE.md](CLAUDE.md) · Plan: [ROADMAP.md](ROADMAP.md).

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase keys
npm run dev                  # http://localhost:3000
```

Background jobs (Inngest) in a second terminal:

```bash
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

## Database

SQL migrations live in `supabase/migrations/`. Apply them with the Supabase CLI
(`supabase db push`) or paste them into the SQL editor in order.

## Layout

- `src/app/(marketing)` — public landing page (ported design, own stylesheet)
- `src/app/(app)` — login, auth callback, dashboard (Tailwind + brand tokens)
- `src/app/api/inngest` — background job endpoint; jobs in `src/inngest/`
- `src/lib/supabase` — server, browser and service-role clients
- `src/proxy.ts` — session refresh + signed-out redirect
- `public/audio` — original music and win sound (`scripts/gen_audio.py` regenerates them)
