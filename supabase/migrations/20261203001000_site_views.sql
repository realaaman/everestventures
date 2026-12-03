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
