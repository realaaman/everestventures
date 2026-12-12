-- Shopify App Store install records. One row per store; the access token is stored encrypted.
-- Only the server (service role) reads or writes this table, so RLS is on with no policies.
create table if not exists public.shopify_shops (
  shop text primary key,
  access_token text,
  scopes text not null default '',
  installed_at timestamptz not null default now(),
  uninstalled_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.shopify_shops enable row level security;
