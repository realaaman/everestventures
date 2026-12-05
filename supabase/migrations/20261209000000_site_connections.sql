-- Publish approved articles straight to the business's own website:
-- WordPress (and WooCommerce, which runs on WordPress) and Shopify blogs.
-- Logins are stored encrypted by the app; only the server (service role) reads
-- this table, so there are no row-level security policies for members.
create table if not exists site_connections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  platform text not null check (platform in ('wordpress', 'woocommerce', 'shopify')),
  site_url text not null,          -- WordPress site, or the shop's public address
  api_host text not null,          -- WordPress origin, or the shop's myshopify.com domain
  label text,                      -- site or shop name, shown in the dashboard
  secret text not null,            -- encrypted login (application password or Shopify token)
  meta jsonb not null default '{}'::jsonb,  -- e.g. rest route style, Shopify blog id and handle
  post_status text not null default 'publish' check (post_status in ('publish', 'draft')),
  auto_push boolean not null default false,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (location_id, platform)
);
alter table site_connections enable row level security;

-- Where each article went, so a second push updates the same post.
create table if not exists external_posts (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references page_drafts(id) on delete cascade,
  connection_id uuid not null references site_connections(id) on delete cascade,
  remote_id text not null,
  url text,
  status text not null default 'publish',
  published_at timestamptz not null default now(),
  unique (draft_id, connection_id)
);
alter table external_posts enable row level security;
