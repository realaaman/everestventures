-- Pricing v2 (Starter / Pro / Growth) and the growth tools: keyword research,
-- content gaps, authority (backlink) opportunities, Google profile help and
-- white-label reports. Server (service role) only: RLS on, no policies.

-- Admin overrides for prices, allowances and features (one row; empty = defaults in code).
create table if not exists pricing_settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);
insert into pricing_settings (id) values (1) on conflict (id) do nothing;

-- Every keyword search, content-gap check, authority run or profile check:
-- what was asked, what came back, and what it used of the month's allowance.
create table if not exists growth_runs (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references orgs(id) on delete cascade,
  location_id uuid references locations(id) on delete cascade,
  kind        text not null check (kind in ('keywords', 'content_gap', 'authority', 'outreach', 'gbp')),
  input       jsonb not null default '{}',
  result      jsonb,
  authority_used int not null default 0 check (authority_used >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists growth_runs_org_kind on growth_runs (org_id, kind, created_at desc);
create index if not exists growth_runs_location on growth_runs (location_id, kind, created_at desc);

-- Monthly add-ons bought on top of a plan ($29/month each).
create table if not exists plan_addons (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references orgs(id) on delete cascade,
  addon      text not null check (addon in ('articles', 'prompts', 'authority')),
  quantity   int not null default 1 check (quantity between 1 and 20),
  status     text not null default 'active' check (status in ('active', 'canceling', 'canceled')),
  price      numeric(10,2) not null,
  invoice    text,
  current_period_end date,
  created_at timestamptz not null default now()
);
create index if not exists plan_addons_org on plan_addons (org_id, status);

-- White-label report branding (Growth).
alter table orgs add column if not exists brand_name text check (char_length(brand_name) <= 80);
alter table orgs add column if not exists brand_logo_url text check (char_length(brand_logo_url) <= 500);
alter table orgs add column if not exists brand_color text check (brand_color ~ '^#[0-9a-fA-F]{6}$');
alter table orgs add column if not exists brand_website text check (char_length(brand_website) <= 200);

alter table pricing_settings enable row level security;
alter table growth_runs enable row level security;
alter table plan_addons enable row level security;

-- Add-ons are their own monthly subscriptions; checkouts remember which add-on.
alter table plan_addons add column if not exists subscription_ref text;
alter table billing_checkouts add column if not exists addon text check (addon in ('articles', 'prompts', 'authority'));
