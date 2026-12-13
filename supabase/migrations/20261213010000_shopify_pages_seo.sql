-- Visibloom for Shopify: AI landing pages, AI SEO changes (with undo), and AI usage counts.
-- Only the server (service role) reads or writes these tables, so RLS is on with no policies.

create table if not exists public.shopify_pages (
  id uuid primary key default gen_random_uuid(),
  shop text not null references public.shopify_shops(shop) on delete cascade,
  slug text not null,
  product_id text not null,
  product jsonb not null,           -- snapshot used for the preview (the live page reads price and stock from the store)
  content jsonb not null,           -- the copy: headline, highlights, FAQ, ...
  accent text not null default '#F2641E',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (shop, slug)
);
create index if not exists shopify_pages_shop_idx on public.shopify_pages (shop, created_at desc);
alter table public.shopify_pages enable row level security;

create table if not exists public.shopify_seo_changes (
  id uuid primary key default gen_random_uuid(),
  shop text not null references public.shopify_shops(shop) on delete cascade,
  product_id text not null,
  before jsonb not null,            -- { title, description } as they were, for undo
  after jsonb not null,
  undone_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists shopify_seo_changes_idx on public.shopify_seo_changes (shop, product_id, created_at desc);
alter table public.shopify_seo_changes enable row level security;

create table if not exists public.shopify_ai_usage (
  id bigint generated always as identity primary key,
  shop text not null references public.shopify_shops(shop) on delete cascade,
  kind text not null check (kind in ('page', 'seo')),
  created_at timestamptz not null default now()
);
create index if not exists shopify_ai_usage_idx on public.shopify_ai_usage (shop, kind, created_at desc);
alter table public.shopify_ai_usage enable row level security;
