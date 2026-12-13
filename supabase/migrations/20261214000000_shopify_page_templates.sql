-- Landing page templates (Showcase 3D, Product page, Advertorial, Listicle) and AI edit usage.
alter table public.shopify_pages
  add column if not exists template text not null default 'showcase'
  check (template in ('showcase', 'product', 'advertorial', 'listicle'));

alter table public.shopify_ai_usage drop constraint if exists shopify_ai_usage_kind_check;
alter table public.shopify_ai_usage add constraint shopify_ai_usage_kind_check check (kind in ('page', 'seo', 'edit'));
