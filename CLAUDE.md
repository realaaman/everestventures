# Visibloom — Build Spec (read me first)

You are building **Visibloom**, an AI-visibility platform for local businesses.
This file is the product brief. Build it in the phases below. Ask me before
making irreversible choices (hosting account, payment live keys, domain DNS).

## One-line pitch
When customers ask ChatGPT, Gemini, Perplexity or Google's AI for the best local
business, Visibloom makes sure it's *their* name that comes up — and builds them
a review-based website AI can quote.

## Market
USA + Europe (start USA). Sold two ways: direct to local businesses, and
white-labeled through marketing agencies (recurring per-location pricing).

## Competitive reality (don't rebuild what exists)
Serious incumbents already do visibility *tracking*: BrightLocal (Local AI
Visibility), Local Falcon, Birdeye Search AI, Uberall GEO Studio. Review-to-site
builders exist too: Brila, Wowable.
**Our wedge = the combo none of them nails:** (1) done-for-you *fixing*, not just
a dashboard, (2) a free review-built website as the acquisition hook, (3) genuinely
self-serve for a single small business. Build toward that, not toward another tracker.

---

## Tech stack (recommended — confirm with me, then proceed)
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **DB + Auth:** Supabase (Postgres, email + Google OAuth, row-level security)
- **Payments:** Stripe (Checkout + Billing portal, webhooks)
- **AI engines:** OpenAI API, Google Gemini API, Perplexity API (query in parallel)
- **Business data:** Google Places API (note: it caps reviews at ~5/place — for
  deeper review pulls, design a provider interface so we can swap in a paid
  review source later; do NOT scrape in violation of ToS)
- **Hosting:** Vercel (app) + Supabase (data). Static marketing site can be the
  included `landing.html` ported into Next.
- **Design system:** reuse the exact look from `landing.html` — palette, fonts,
  the warm cream/orange Spira style. Pull the CSS variables from it.

## Brand tokens (from the landing page — keep consistent)
cream `#EFEBE3` · cream2 `#F7F4EE` · card `#FFFFFF` · ink `#15130F` ·
muted `#6C695F` · accent `#F2641E` · accent2 `#FF7A2E` · black `#141210` ·
lilac `#E7D9F4` · good `#2E9E6B` · warn `#B26A00` · bad `#C0392B`.
Display font: Space Grotesk. Body: Inter.

---

## PHASE 1 — MVP (build this first)

### 1. Marketing site
Port `landing.html` into the app as the public homepage. Keep all interactions
(animated tour, pricing toggle, FAQ, sound toggle). See "Music" below.

### 2. Auth + accounts
Email magic-link + Google OAuth via Supabase. A user has one or more
**locations**. Store: user, org, location(s), plan.

### 3. Onboarding scan (the core demo)
- User pastes a Google Business Profile link or searches their business.
- Pull name, address, category, hours, rating, review count, sample reviews
  (Google Places API).
- Generate ~10 realistic customer prompts for their category + city
  (e.g. "best dentist near South Congress", "emergency dentist Austin").
- Query ChatGPT, Gemini, Perplexity **in parallel** with each prompt.
- Parse each answer: is the business named? ranked? which competitors are named?
  which sources are cited?
- Compute a **Visibility Score (0–100)** + per-prompt breakdown + competitor list.
- Store the scan; show it on a results page (reuse the hero scan-card design).

### 4. Dashboard
Score over time, per-prompt status, competitors winning, and a prioritized
**Fix list** (what's wrong + impact). This is the daily surface.

### 5. Billing (Stripe)
Plans: Free $0 (scan + subdomain site + monthly re-scan) · Pro $149/mo ·
Growth $299/mo. Annual = ~2 months free (Pro $124, Growth $249). Per location.
Checkout + customer portal + webhook to set plan on the account.

### 6. Review-built website generator (the hook)
From the location's reviews: generate a one-page site (hero, services, why-choose,
FAQ built from real Reddit/Quora questions for that category, reviews, contact,
map). Structured with schema.org so AI can quote it. Free tier = `name.visibloom.site`
subdomain; paid = custom domain.

## PHASE 2 — after MVP works
- Automated monthly fixes: listing sync, review-reply drafting, new content pages.
- Competitor tracking over time.
- Agency white-label: sub-accounts, agency's logo/domain, wholesale pricing,
  multi-client dashboard, branded reports.

## PHASE 3 — later
- Social autopilot (short videos from reviews/photos, scheduled posting).
- Ads upsell.

---

## Music / sound (the thing I asked for)
The landing page has a sound toggle. In this build, use a **real licensed track**:
place it at `/public/audio/ambient.mp3` (I'll supply a royalty-free track — e.g.
from Uppbeat/Epidemic Sound/Pixabay; do not commit copyrighted music). Wire the
toggle to play/pause it, looped, low volume, OFF by default (browsers block
autoplay-with-sound). Keep the soft blip on tour steps.

## Secrets I'll need to provide (put in .env.local, never commit)
OPENAI_API_KEY · GEMINI_API_KEY · PERPLEXITY_API_KEY · GOOGLE_PLACES_API_KEY ·
SUPABASE_URL · SUPABASE_ANON_KEY · SUPABASE_SERVICE_ROLE_KEY ·
STRIPE_SECRET_KEY · STRIPE_WEBHOOK_SECRET

## Build order for you (Claude Code)
1. Scaffold Next.js + Tailwind + the brand tokens; port the landing page.
2. Supabase auth + schema (users, orgs, locations, scans, fixes, subscriptions).
3. The scan pipeline (Places pull → prompt gen → parallel AI queries → score).
4. Results page + dashboard.
5. Stripe billing.
6. Review-site generator.
Commit after each step. Show me a working preview before moving on.

## Legal / trust (before launch)
- Trademark clearance for "Visibloom" on USPTO (done) + EUIPO (pending).
- Privacy policy + terms; only act on accounts the user connects; user approves
  anything posted publicly.
