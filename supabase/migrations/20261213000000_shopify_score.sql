-- The store's most recent AI visibility scan (one free scan per store every 30 days).
alter table public.shopify_shops
  add column if not exists last_scan_token text,
  add column if not exists last_scan_at timestamptz;
