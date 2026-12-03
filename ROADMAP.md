# Visibloom roadmap

Product brief: [CLAUDE.md](CLAUDE.md). This file tracks the build order and the
product decisions made since the brief.

## Product decisions (agreed)

- **Goal is AI answers first.** AI engines search the web before answering, so
  search presence is an *input* to AI visibility; Google gains follow from the same work.
- **Levers we diagnose and fix:** third-party sources AI cites · review volume,
  recency and *content* · consistent identity across listings · pages that answer
  the exact question · crawlability for AI bots · freshness.
- **Reviews:** ask *every* recent customer (no review gating — Google bans asking
  only happy customers; Yelp bans asking at all). Email only for now; SMS later.
- **Scan inputs:** Google Business link **and/or the business's own website**.
- **Business brain:** everything we learn — website, Google profile, reviews,
  owner questionnaire, market research — is stored as facts with a source and
  confidence. Only owner-confirmed facts are published as claims.
- **Site is built only after** the questionnaire and market research are done,
  in a **theme the owner chooses**, and published only after owner approval.
- **All content (site pages, SEO/GEO posts, FAQ, Google posts)** is generated from
  the real questions, problems and solutions found for that business and market.
- Engines measured with web search on, location set, 3 runs per prompt;
  Google AI Overviews via a SERP data provider.

## Milestones

- [x] **Sound** — original ambient loop + win fanfare (`scripts/gen_audio.py`).
- [x] **M0 Foundation** — Next.js + brand theme, landing ported, Supabase auth +
      schema with RLS, Inngest jobs, CI. Live at https://everestventures.vercel.app
      (email sign-in verified end to end on 2026-12-03).
- [ ] **M1 Free scan** — *built; runs on labelled sample answers until API keys are added.* find business (Google and/or website) → crawl website →
      demand-weighted prompts → ChatGPT / Gemini / Perplexity / AI Overviews in
      parallel × 3 runs → parse mentions + citations → score → live streaming
      results → shareable report.
- [ ] **M2 Diagnosis** — cited-source gaps, review-topic gaps, listing
      consistency, website/crawler audit → ranked fix list.
      *Ranked fix list built (2026-12-03): crawler access, website, schema,
      citation gaps, reviews, lost question types, dominant competitor,
      profile basics. Still to do: review-topic gaps and listing consistency,
      which need real review text and listing data.*
- [ ] **M3 Dashboard** — score over time with fix markers, prompt × engine grid,
      competitor share, fix statuses, scheduled re-scans + digest.
- [ ] **M4 Billing** — Stripe per-location plans, portal, webhooks.
- [ ] **M5 Business brain** — adaptive questionnaire (AI pre-fills answers from
      what it found; owner confirms or corrects; questions adapt), market research
      per category + city (customer questions, buyer fears, common mistakes,
      competitor coverage, pricing norms), fact review screen.
- [ ] **M6 Site builder** — theme picker with live preview on the owner's real
      content → site generated from the brain + research → owner approves →
      publish to `name.visibloom.site` / custom domain. Full schema.org markup.
- [ ] **M7 Content engine + done-for-you fixes** — posts and pages from the
      question map (prioritised by demand and by prompts we lose), Google Business
      Profile updates, review replies, review requests, directory listings,
      earned-mention targets. Everything approved by the owner before it goes out.
- [ ] **M8 Proof** — every fix timestamped; per-fix lift on targeted prompts;
      cross-customer learning on which fixes work per category.
- [ ] **M9 Agency white-label.**
- Later: social autopilot, ads upsell, SMS review requests.

## Long-lead items (start early)

- Google Business Profile API access application (weeks).
- Privacy policy, terms, GDPR DPA (before EU launch).
