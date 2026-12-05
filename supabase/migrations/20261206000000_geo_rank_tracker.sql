-- GEO Rank Tracker: one free (or paid) analysis of how AI answers specific
-- customer prompts. Raw AI answers are kept apart from the derived results, so
-- a scoring change never rewrites the evidence. Service role only (no policies):
-- reports are reached through their unguessable share token.
create table if not exists geo_analyses (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  expires_at timestamptz not null default now() + interval '90 days',
  revoked boolean not null default false,
  requester_hash text not null,
  user_id uuid references auth.users(id) on delete set null,
  org_id uuid references orgs(id) on delete set null,
  lead_id uuid references leads(id) on delete set null,
  email text check (char_length(email) <= 254),
  cache_key text,               -- domain + prompts + engines + country + language
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  stage int not null default 0, -- 1..9, see src/lib/geo/stages.ts
  progress jsonb not null default '{}'::jsonb,
  config jsonb not null,        -- what was asked: domain, prompts, engines, country, language, runs
  business jsonb,               -- what we read from the website
  site jsonb,                   -- technical findings
  result jsonb,                 -- derived report (methodology versioned inside)
  error text,
  report_sent_at timestamptz
);
create index if not exists geo_analyses_requester on geo_analyses (requester_hash, created_at desc);
create index if not exists geo_analyses_cache on geo_analyses (cache_key, created_at desc) where status = 'done';
alter table geo_analyses enable row level security;

-- Every AI answer, as collected. variant 0 is the prompt as submitted; 1.. are
-- same-intent rewordings. run separates repeated asks of the same wording.
create table if not exists geo_responses (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references geo_analyses(id) on delete cascade,
  created_at timestamptz not null default now(),
  prompt_index int not null,
  variant int not null,
  run int not null,
  engine text not null,
  prompt text not null,
  model text,
  text text,
  citations jsonb not null default '[]'::jsonb,
  no_answer boolean not null default false,
  error text,
  latency_ms int,
  parsed jsonb,                 -- named, position, brands, recommended, sentiment
  unique (analysis_id, prompt_index, variant, run, engine)
);
create index if not exists geo_responses_analysis on geo_responses (analysis_id);
alter table geo_responses enable row level security;
