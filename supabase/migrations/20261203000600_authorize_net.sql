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
