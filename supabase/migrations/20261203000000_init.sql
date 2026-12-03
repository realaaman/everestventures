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
