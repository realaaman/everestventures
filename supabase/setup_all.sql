-- Visibloom: full database setup for a NEW project. Paste into Supabase → SQL Editor → New query → Run.

-- ===== supabase/migrations/20261203000000_init.sql
-- Visibloom core schema (M0).
-- Access model: a user belongs to orgs through org_members; everything else
-- hangs off an org (directly or via a location). Browsers read through RLS;
-- background jobs (scans, Stripe webhooks) write with the service role.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- enums
create type org_kind      as enum ('business', 'agency');
create type member_role   as enum ('owner', 'admin', 'member');
create type plan_tier     as enum ('free', 'pro', 'growth');
create type scan_status   as enum ('queued', 'running', 'done', 'failed');
create type ai_engine     as enum ('chatgpt', 'gemini', 'perplexity', 'google_aio', 'claude', 'copilot');
create type fix_lever     as enum ('citations', 'reviews', 'listings', 'content', 'technical', 'profile');
create type fix_status    as enum ('todo', 'in_progress', 'done', 'verified', 'dismissed');

-- ---------------------------------------------------------------- people & orgs
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text,
  created_at  timestamptz not null default now()
);

create table orgs (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  kind           org_kind not null default 'business',
  parent_org_id  uuid references orgs on delete set null,   -- agency → client (M8)
  created_at     timestamptz not null default now()
);

create table org_members (
  org_id      uuid not null references orgs on delete cascade,
  user_id     uuid not null references auth.users on delete cascade,
  role        member_role not null default 'member',
  created_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index on org_members (user_id);

-- ---------------------------------------------------------------- locations
create table locations (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references orgs on delete cascade,
  google_place_id  text,
  name             text not null,
  category         text,
  address          text,
  neighborhood     text,
  city             text,
  region           text,
  country          text default 'US',
  lat              double precision,
  lng              double precision,
  phone            text,
  website          text,
  hours            jsonb,
  rating           numeric(2,1),
  review_count     integer,
  plan             plan_tier not null default 'free',
  created_at       timestamptz not null default now(),
  unique (org_id, google_place_id)
);
create index on locations (org_id);

create table subscriptions (
  id                      uuid primary key default gen_random_uuid(),
  org_id                  uuid not null references orgs on delete cascade,
  location_id             uuid references locations on delete set null,
  stripe_customer_id      text,
  stripe_subscription_id  text unique,
  plan                    plan_tier not null,
  billing_interval        text check (billing_interval in ('month', 'year')),
  status                  text not null,
  current_period_end      timestamptz,
  updated_at              timestamptz not null default now()
);
create index on subscriptions (org_id);

-- ---------------------------------------------------------------- scans
create table scans (
  id             uuid primary key default gen_random_uuid(),
  location_id    uuid not null references locations on delete cascade,
  status         scan_status not null default 'queued',
  score          smallint check (score between 0 and 100),
  engine_scores  jsonb,              -- { chatgpt: 62, gemini: 40, ... }
  runs_per_prompt smallint not null default 3,
  cost_cents     integer,
  error          text,
  created_at     timestamptz not null default now(),
  started_at     timestamptz,
  finished_at    timestamptz
);
create index on scans (location_id, created_at desc);

create table scan_prompts (
  id             uuid primary key default gen_random_uuid(),
  scan_id        uuid not null references scans on delete cascade,
  text           text not null,
  intent         text,                -- e.g. 'best', 'emergency', 'price'
  demand_weight  real not null default 1,
  position       smallint not null
);
create index on scan_prompts (scan_id);

create table scan_answers (
  id              uuid primary key default gen_random_uuid(),
  scan_id         uuid not null references scans on delete cascade,
  prompt_id       uuid not null references scan_prompts on delete cascade,
  engine          ai_engine not null,
  run_index       smallint not null default 0,
  model           text,
  raw_text        text,
  target_named    boolean,
  target_position smallint,           -- 1 = named first
  sentiment       real,               -- -1..1 about the target, when named
  latency_ms      integer,
  error           text,
  created_at      timestamptz not null default now()
);
create index on scan_answers (scan_id);
create index on scan_answers (prompt_id);

create table answer_mentions (
  id         uuid primary key default gen_random_uuid(),
  answer_id  uuid not null references scan_answers on delete cascade,
  name       text not null,
  place_id   text,
  position   smallint,
  is_target  boolean not null default false
);
create index on answer_mentions (answer_id);
create index on answer_mentions (place_id);

create table answer_citations (
  id               uuid primary key default gen_random_uuid(),
  answer_id        uuid not null references scan_answers on delete cascade,
  url              text not null,
  domain           text not null,
  title            text,
  mentions_target  boolean          -- filled by the diagnosis step (M2)
);
create index on answer_citations (answer_id);
create index on answer_citations (domain);

create table competitors (
  id           uuid primary key default gen_random_uuid(),
  location_id  uuid not null references locations on delete cascade,
  name         text not null,
  place_id     text,
  first_seen   timestamptz not null default now(),
  unique (location_id, place_id)
);

-- ---------------------------------------------------------------- fixes & proof
create table fixes (
  id                 uuid primary key default gen_random_uuid(),
  location_id        uuid not null references locations on delete cascade,
  scan_id            uuid references scans on delete set null,
  lever              fix_lever not null,
  title              text not null,
  detail             text,
  impact             smallint check (impact between 0 and 100),
  effort             text check (effort in ('low', 'medium', 'high')),
  status             fix_status not null default 'todo',
  target_prompt_ids  uuid[] not null default '{}',
  done_at            timestamptz,
  created_at         timestamptz not null default now()
);
create index on fixes (location_id, status);

-- Timeline of everything that happened to a location (fix applied, scan done,
-- review received…). Powers the "this fix → +12" proof view (M7).
create table events (
  id           bigint generated always as identity primary key,
  org_id       uuid not null references orgs on delete cascade,
  location_id  uuid references locations on delete cascade,
  type         text not null,
  payload      jsonb not null default '{}',
  created_at   timestamptz not null default now()
);
create index on events (location_id, created_at desc);

-- ---------------------------------------------------------------- access helpers
create or replace function is_org_member(target uuid, roles member_role[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from org_members m
    where m.org_id = target and m.user_id = auth.uid()
      and (roles is null or m.role = any(roles))
  );
$$;

create or replace function location_org(loc uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select org_id from locations where id = loc;
$$;

create or replace function scan_org(s uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select l.org_id from scans x join locations l on l.id = x.location_id where x.id = s;
$$;

-- ---------------------------------------------------------------- row-level security
alter table profiles          enable row level security;
alter table orgs              enable row level security;
alter table org_members       enable row level security;
alter table locations         enable row level security;
alter table subscriptions     enable row level security;
alter table scans             enable row level security;
alter table scan_prompts      enable row level security;
alter table scan_answers      enable row level security;
alter table answer_mentions   enable row level security;
alter table answer_citations  enable row level security;
alter table competitors       enable row level security;
alter table fixes             enable row level security;
alter table events            enable row level security;

create policy "own profile" on profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "members read org" on orgs
  for select using (is_org_member(id));
create policy "admins rename org" on orgs
  for update using (is_org_member(id, '{owner,admin}')) with check (is_org_member(id, '{owner,admin}'));

create policy "members see membership" on org_members
  for select using (is_org_member(org_id));
create policy "owners manage membership" on org_members
  for all using (is_org_member(org_id, '{owner}')) with check (is_org_member(org_id, '{owner}'));

create policy "members read locations" on locations
  for select using (is_org_member(org_id));
create policy "admins add locations" on locations
  for insert with check (is_org_member(org_id, '{owner,admin}'));
-- Plan changes only arrive through the Stripe webhook (service role):
-- the update policy cannot touch `plan` because it must equal the stored value.
create policy "admins edit locations" on locations
  for update using (is_org_member(org_id, '{owner,admin}'))
  with check (is_org_member(org_id, '{owner,admin}')
              and plan = (select l.plan from locations l where l.id = locations.id));
create policy "owners delete locations" on locations
  for delete using (is_org_member(org_id, '{owner}'));

create policy "members read subscriptions" on subscriptions
  for select using (is_org_member(org_id));

create policy "members read scans" on scans
  for select using (is_org_member(location_org(location_id)));
create policy "members read prompts" on scan_prompts
  for select using (is_org_member(scan_org(scan_id)));
create policy "members read answers" on scan_answers
  for select using (is_org_member(scan_org(scan_id)));
create policy "members read mentions" on answer_mentions
  for select using (exists (select 1 from scan_answers a where a.id = answer_id and is_org_member(scan_org(a.scan_id))));
create policy "members read citations" on answer_citations
  for select using (exists (select 1 from scan_answers a where a.id = answer_id and is_org_member(scan_org(a.scan_id))));
create policy "members read competitors" on competitors
  for select using (is_org_member(location_org(location_id)));

create policy "members read fixes" on fixes
  for select using (is_org_member(location_org(location_id)));
create policy "members update fix status" on fixes
  for update using (is_org_member(location_org(location_id)))
  with check (is_org_member(location_org(location_id)));

create policy "members read events" on events
  for select using (is_org_member(org_id));

-- ---------------------------------------------------------------- new user bootstrap
-- Every new sign-up gets a profile and their own business org (as owner).
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare new_org uuid;
begin
  insert into profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'));

  insert into orgs (name) values ('My business') returning id into new_org;
  insert into org_members (org_id, user_id, role) values (new_org, new.id, 'owner');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ===== supabase/migrations/20261203000100_business_brain.sql
-- The "business brain": everything we learn about a business (its website,
-- Google profile, reviews, the owner's questionnaire answers, and market
-- research), and the sites + content generated from it.
--
-- Rule enforced in app code: only facts with confirmed_by_owner = true (or
-- sourced from the owner) may be published as claims on a site.

create type fact_source    as enum ('google', 'website', 'reviews', 'owner', 'market', 'ai_inferred');
create type intake_status  as enum ('in_progress', 'complete');
create type site_status    as enum ('draft', 'in_review', 'published', 'paused');
create type content_kind   as enum ('page', 'service_page', 'post', 'faq', 'gbp_post');
create type content_status as enum ('draft', 'approved', 'published', 'rejected');

alter table locations add column website_crawled_at timestamptz;

-- ---------------------------------------------------------------- knowledge
create table knowledge_facts (
  id                 uuid primary key default gen_random_uuid(),
  location_id        uuid not null references locations on delete cascade,
  topic              text not null,      -- 'service', 'problem_solved', 'audience', 'differentiator', 'pricing', 'area', 'credential', 'objection', ...
  statement          text not null,
  data               jsonb not null default '{}',
  source             fact_source not null,
  source_url         text,
  confidence         real not null default 0.5 check (confidence between 0 and 1),
  confirmed_by_owner boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on knowledge_facts (location_id, topic);

-- Pages we read from the business's own website (crawled politely, robots.txt respected).
create table website_pages (
  id           uuid primary key default gen_random_uuid(),
  location_id  uuid not null references locations on delete cascade,
  url          text not null,
  title        text,
  text_content text,
  has_schema   boolean,
  fetched_at   timestamptz not null default now(),
  unique (location_id, url)
);

-- ---------------------------------------------------------------- questionnaire
-- Adaptive interview: the AI pre-fills a suggested answer from what it already
-- found, the owner confirms or corrects, and later questions adapt.
create table intake_sessions (
  id           uuid primary key default gen_random_uuid(),
  location_id  uuid not null references locations on delete cascade,
  status       intake_status not null default 'in_progress',
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index on intake_sessions (location_id);

create table intake_answers (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references intake_sessions on delete cascade,
  position       smallint not null,
  section        text not null,          -- 'customers', 'problems', 'services', 'proof', 'voice', ...
  question       text not null,
  why_we_ask     text,
  ai_suggestion  text,
  answer         text,
  skipped        boolean not null default false,
  answered_at    timestamptz
);
create index on intake_answers (session_id, position);

-- ---------------------------------------------------------------- market research
-- Shared across businesses of the same category + city (it's public-market
-- data, not customer data), so it's cached once and reused.
create table market_reports (
  id          uuid primary key default gen_random_uuid(),
  category    text not null,
  city        text not null,
  region      text,
  country     text not null default 'US',
  summary     jsonb not null default '{}',  -- common mistakes, buyer fears, pricing norms, what top competitors cover
  created_at  timestamptz not null default now()
);
create index on market_reports (category, city, created_at desc);

create table market_questions (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references market_reports on delete cascade,
  text          text not null,
  cluster       text,                -- the underlying problem this question is about
  source        text not null,       -- 'search', 'people_also_ask', 'reddit', 'ai_answers', 'competitor_reviews'
  source_url    text,
  monthly_volume integer,
  created_at    timestamptz not null default now()
);
create index on market_questions (report_id);

-- ---------------------------------------------------------------- sites & content
create table site_themes (
  id           text primary key,     -- 'warm', 'clinical', 'bold', ...
  name         text not null,
  description  text,
  tokens       jsonb not null,       -- colours, fonts, radius, layout variant
  preview_url  text,
  active       boolean not null default true
);

create table sites (
  id                uuid primary key default gen_random_uuid(),
  location_id       uuid not null unique references locations on delete cascade,
  theme_id          text references site_themes,
  subdomain         text unique,     -- name.visibloom.site
  custom_domain     text unique,
  status            site_status not null default 'draft',
  published_at      timestamptz,
  created_at        timestamptz not null default now()
);

create table content_items (
  id                 uuid primary key default gen_random_uuid(),
  location_id        uuid not null references locations on delete cascade,
  site_id            uuid references sites on delete cascade,
  kind               content_kind not null,
  title              text not null,
  slug               text,
  body               jsonb not null default '{}',   -- structured blocks, rendered by the theme
  target_question_ids uuid[] not null default '{}', -- market_questions this answers
  fact_ids           uuid[] not null default '{}',  -- knowledge_facts it relies on
  status             content_status not null default 'draft',
  approved_at        timestamptz,
  published_at       timestamptz,
  created_at         timestamptz not null default now(),
  unique (site_id, slug)
);
create index on content_items (location_id, status);

-- ---------------------------------------------------------------- RLS
alter table knowledge_facts  enable row level security;
alter table website_pages    enable row level security;
alter table intake_sessions  enable row level security;
alter table intake_answers   enable row level security;
alter table market_reports   enable row level security;
alter table market_questions enable row level security;
alter table site_themes      enable row level security;
alter table sites            enable row level security;
alter table content_items    enable row level security;

create policy "members read facts" on knowledge_facts
  for select using (is_org_member(location_org(location_id)));
create policy "members confirm facts" on knowledge_facts
  for update using (is_org_member(location_org(location_id)))
  with check (is_org_member(location_org(location_id)));

create policy "members read pages" on website_pages
  for select using (is_org_member(location_org(location_id)));

create policy "members read intake" on intake_sessions
  for select using (is_org_member(location_org(location_id)));
create policy "members read answers" on intake_answers
  for select using (exists (select 1 from intake_sessions s
                            where s.id = session_id and is_org_member(location_org(s.location_id))));
create policy "members answer" on intake_answers
  for update using (exists (select 1 from intake_sessions s
                            where s.id = session_id and is_org_member(location_org(s.location_id))))
  with check (exists (select 1 from intake_sessions s
                      where s.id = session_id and is_org_member(location_org(s.location_id))));

-- Market research and themes are not private to anyone.
create policy "signed-in read market" on market_reports   for select to authenticated using (true);
create policy "signed-in read questions" on market_questions for select to authenticated using (true);
create policy "anyone reads themes" on site_themes        for select using (active);

create policy "members read sites" on sites
  for select using (is_org_member(location_org(location_id)));
create policy "admins choose theme" on sites
  for update using (is_org_member(location_org(location_id), '{owner,admin}'))
  with check (is_org_member(location_org(location_id), '{owner,admin}'));

create policy "members read content" on content_items
  for select using (is_org_member(location_org(location_id)));
create policy "admins approve content" on content_items
  for update using (is_org_member(location_org(location_id), '{owner,admin}'))
  with check (is_org_member(location_org(location_id), '{owner,admin}'));

-- ===== supabase/migrations/20261203000200_free_scans.sql
-- M1: free scans without an account.
-- A visitor can scan before signing up. The location then has no org yet
-- ("unclaimed") and the report is reached through an unguessable share token.
-- When the visitor signs up, the location is claimed into their org.
-- Unclaimed rows are invisible through RLS (is_org_member(null) is false);
-- the app reads them server-side by token only.

alter table locations alter column org_id drop not null;

alter table scans
  add column share_token     text unique not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  add column requested_by    uuid references auth.users on delete set null,
  add column requester_hash  text,          -- salted hash of the requester's IP, for rate limits
  add column is_sample       boolean not null default false,  -- engines answered with sample data
  add column total_answers   integer not null default 0,      -- expected answers, for the progress bar
  add column engines         ai_engine[] not null default '{}';

create index on scans (requester_hash, created_at desc);
create index on locations (google_place_id);

-- Answers that could not be scored (e.g. Google showed no AI Overview).
alter table scan_answers add column no_answer boolean not null default false;

-- Snapshot of the business as scanned, and the finished report (one read for the results page).
alter table scans
  add column business jsonb,
  add column report   jsonb;

-- A retried job must not store the same answer twice.
create unique index scan_answers_once on scan_answers (scan_id, prompt_id, engine, run_index);
-- 20261203000300_more_engines.sql

-- 20261203000300_more_engines.sql
-- More AI engines: Grok and Google AI Mode (Claude and Copilot already exist).
alter type ai_engine add value if not exists 'grok';
alter type ai_engine add value if not exists 'google_ai_mode';

-- 20261203000400_leads.sql
-- Emails collected on the free report (the visitor's ticket to see results).
-- Server-only: row-level security on with no policies, so only the service role reads/writes.
create table if not exists leads (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null check (char_length(email) <= 254),
  scan_id            uuid references scans on delete set null,
  business_name      text,
  city               text,
  marketing_consent  boolean not null default false,  -- ticked "send me tips" (opt-in)
  consent_text       text,                            -- the exact wording they agreed to
  requester_hash     text,
  unsubscribed_at    timestamptz,
  created_at         timestamptz not null default now()
);
create index if not exists leads_email_idx on leads (lower(email));
create index if not exists leads_created_idx on leads (created_at desc);
alter table leads enable row level security;

-- Track the report email and the opt-in onboarding sequence per lead.
alter table leads add column if not exists report_sent_at     timestamptz;
alter table leads add column if not exists onboarding_step    int not null default 0;
alter table leads add column if not exists onboarding_last_at timestamptz;
create index if not exists leads_pending_report_idx on leads (scan_id) where report_sent_at is null;

-- Billing moves to Authorize.net: provider-neutral subscription columns + pending checkouts.
alter table subscriptions rename column stripe_customer_id to customer_ref;          -- Authorize.net customer profile id
alter table subscriptions rename column stripe_subscription_id to subscription_ref;  -- ARB subscription id
alter table subscriptions add column if not exists payment_profile_ref text;
alter table subscriptions add column if not exists provider text not null default 'authorize_net';
alter table subscriptions add column if not exists amount numeric(10,2);
alter table subscriptions add column if not exists created_at timestamptz not null default now();

-- One row per hosted payment page we open; the invoice number ties the payment back to it.
-- Server-only: RLS on, no policies.
create table if not exists billing_checkouts (
  id                uuid primary key default gen_random_uuid(),
  invoice           text not null unique,
  org_id            uuid not null references orgs on delete cascade,
  location_id       uuid not null references locations on delete cascade,
  user_id           uuid,
  plan              plan_tier not null,
  billing_interval  text not null check (billing_interval in ('month', 'year')),
  amount            numeric(10,2) not null,
  status            text not null default 'pending',   -- pending | subscribed | failed
  trans_id          text,
  subscription_ref  text,
  error             text,
  created_at        timestamptz not null default now(),
  completed_at      timestamptz
);
create index if not exists billing_checkouts_loc_idx on billing_checkouts (location_id, created_at desc);
alter table billing_checkouts enable row level security;

-- Credits: an append-only ledger per org. Balance = sum(delta).
create table if not exists credit_ledger (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references orgs on delete cascade,
  delta       integer not null,
  reason      text not null,      -- starter | plan | renewal | pack | scan | rescan | new_business | refund | content
  ref         text unique,        -- idempotency key (e.g. scan:<id>, pack:<invoice>)
  created_at  timestamptz not null default now()
);
create index if not exists credit_ledger_org_idx on credit_ledger (org_id, created_at desc);
alter table credit_ledger enable row level security;
drop policy if exists "members read credits" on credit_ledger;
create policy "members read credits" on credit_ledger for select using (is_org_member(org_id));

create or replace function credit_balance(p_org uuid) returns integer
language sql stable as $$ select coalesce(sum(delta), 0)::integer from credit_ledger where org_id = p_org $$;

-- Spend atomically (one spender per org at a time). Raises 'insufficient_credits'.
create or replace function spend_credits(p_org uuid, p_amount integer, p_reason text, p_ref text)
returns integer language plpgsql as $$
declare bal integer;
begin
  perform pg_advisory_xact_lock(hashtext('credits:' || p_org::text));
  if p_ref is not null and exists (select 1 from credit_ledger where ref = p_ref) then
    return credit_balance(p_org);
  end if;
  bal := credit_balance(p_org);
  if bal < p_amount then
    raise exception 'insufficient_credits';
  end if;
  insert into credit_ledger (org_id, delta, reason, ref) values (p_org, -p_amount, p_reason, p_ref);
  return bal - p_amount;
end $$;

-- Add credits; a repeated ref is ignored.
create or replace function grant_credits(p_org uuid, p_amount integer, p_reason text, p_ref text)
returns integer language plpgsql as $$
begin
  insert into credit_ledger (org_id, delta, reason, ref) values (p_org, p_amount, p_reason, p_ref)
  on conflict (ref) do nothing;
  return credit_balance(p_org);
end $$;

-- Only the server (service role) may move credits.
revoke execute on function spend_credits(uuid, integer, text, text) from public, anon, authenticated;
revoke execute on function grant_credits(uuid, integer, text, text) from public, anon, authenticated;

-- Checkouts can now be credit packs too.
alter table billing_checkouts add column if not exists kind text not null default 'plan';
alter table billing_checkouts add column if not exists credits integer;
alter table billing_checkouts alter column plan drop not null;
alter table billing_checkouts alter column billing_interval drop not null;
alter table billing_checkouts alter column location_id drop not null;
-- Review-built websites: one per location, plus the SEO automation log.
-- Replaces the early placeholder `sites` table (theme_id/subdomain), which no code
-- ever wrote to. It is only dropped when empty, so nothing can be lost.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'sites' and column_name = 'theme_id') then
    if exists (select 1 from sites) then
      raise exception 'The old sites table has rows; not replacing it. Ask before migrating them.';
    end if;
    drop table sites cascade;  -- also drops content_items.site_id's foreign key (column kept)
  end if;
end $$;

create table if not exists sites (
  id             uuid primary key default gen_random_uuid(),
  location_id    uuid not null unique references locations on delete cascade,
  org_id         uuid not null references orgs on delete cascade,
  slug           text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  template       text not null default 'atelier',
  palette        text not null default 'a',
  content        jsonb not null,                -- SiteContent (copy, services, FAQ, verbatim review picks, pages)
  published      boolean not null default false,
  published_at   timestamptz,
  custom_domain  text unique,
  domain_status  text,                           -- pending | active | error
  automation     jsonb not null default '[]'::jsonb, -- recent automation runs (newest first)
  automated_at   timestamptz,
  tracked_at     timestamptz,                    -- last scheduled tracking scan
  synced_at      timestamptz,                    -- last Google review/hours sync
  faq_at         timestamptz,                    -- last FAQ re-tune
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists sites_org_idx on sites (org_id);
alter table sites enable row level security;
drop policy if exists "members read sites" on sites;
create policy "members read sites" on sites for select using (is_org_member(org_id));
-- Writes go through the server (service role), which checks membership and plan.
-- Credit-pool pricing: one plan per account (Starter, Pro, Growth, Agency),
-- unlimited businesses, a monthly pool of credits (1 credit = one answer from one AI),
-- a 7-day free trial, and per-business tracking settings.

alter type plan_tier add value if not exists 'starter' before 'pro';
alter type plan_tier add value if not exists 'agency';

-- How often each business is re-checked (days) and on which AIs (null = every AI we run).
alter table locations add column if not exists track_every_days smallint;
alter table locations drop constraint if exists locations_track_every_days_check;
alter table locations add constraint locations_track_every_days_check check (track_every_days is null or track_every_days in (1, 3, 7, 14, 30));
alter table locations add column if not exists engines text[];

-- Trials: the card is saved today, the first charge comes when the trial ends.
alter table subscriptions add column if not exists trial_ends_at timestamptz;
alter table billing_checkouts add column if not exists trial boolean not null default false;
alter table billing_checkouts add column if not exists charge_amount numeric(10,2); -- what the plan bills each period
-- Website traffic: daily view counts per business, by where the visitor came
-- from (an AI assistant, a search engine, social, direct). No cookies, no IP
-- addresses, nothing that identifies a visitor: just counters.

create table if not exists site_views (
  location_id uuid not null references locations(id) on delete cascade,
  org_id      uuid not null references orgs(id) on delete cascade,
  day         date not null,
  property    text not null check (property in ('site', 'own')),  -- our hosted site, or their own website
  source      text not null,                                     -- e.g. ai:chatgpt, search:google, social:facebook, direct, internal
  path        text not null default '/',
  views       integer not null default 0,
  primary key (location_id, day, property, source, path)
);
create index if not exists site_views_org_day on site_views (org_id, day);

alter table site_views enable row level security;
drop policy if exists "members read views" on site_views;
create policy "members read views" on site_views for select using (is_org_member(org_id));

-- One more view. Called by the server only (service role).
create or replace function track_view(p_location uuid, p_org uuid, p_property text, p_source text, p_path text)
returns void language sql security definer set search_path = public as $$
  insert into site_views (location_id, org_id, day, property, source, path, views)
  values (p_location, p_org, (now() at time zone 'utc')::date, p_property, left(p_source, 40), left(coalesce(nullif(p_path, ''), '/'), 200), 1)
  on conflict (location_id, day, property, source, path) do update set views = site_views.views + 1;
$$;
revoke all on function track_view(uuid, uuid, text, text, text) from public, anon, authenticated;

-- When we last emailed each org its weekly report.
alter table orgs add column if not exists weekly_report_at timestamptz;

-- 20261204000000_page_drafts.sql
-- Answer pages waiting for the owner: autopilot drafts and pages the owner asked
-- for. Nothing reaches a live website until it is approved (unless the owner
-- switched on auto-publish). Businesses without a Visibloom website copy the
-- approved page onto their own site.
create table if not exists page_drafts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  source text not null check (source in ('autopilot', 'owner')),
  status text not null default 'pending' check (status in ('pending', 'published', 'approved', 'rejected')),
  prompt text not null,
  brief jsonb,                -- the owner's answers, for pages they asked for
  page jsonb not null,        -- title, answer, sections, faqs, slug
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists page_drafts_location on page_drafts (location_id, created_at desc);

alter table page_drafts enable row level security;
drop policy if exists "members read page drafts" on page_drafts;
create policy "members read page drafts" on page_drafts for select using (is_org_member(org_id));

-- Off by default: autopilot pages wait for the owner's approval.
alter table locations add column if not exists autopublish_pages boolean not null default false;

-- 20261205000000_audit_leads.sql
-- The free AI audit page (/free-ai-audit) collects the website and target
-- country with the email, before the scan exists; the scan is linked later.
alter table leads add column if not exists website text check (char_length(website) <= 300);
alter table leads add column if not exists country text check (char_length(country) <= 60);
alter table leads add column if not exists source  text check (char_length(source) <= 40);

-- 20261206000000_geo_rank_tracker.sql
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
