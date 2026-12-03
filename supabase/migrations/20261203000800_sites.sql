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
