-- Answer pages waiting for the owner: autopilot drafts and pages the owner asked
-- for. Nothing reaches a live website until it is approved (unless the owner
-- switched on auto-publish). Businesses without a Visibloom website copy the
-- approved page onto their own site.
create table if not exists page_drafts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  source text not null check (source in ('autopilot', 'owner')),
  status text not null default 'pending' check (status in ('pending', 'published', 'approved', 'rejected')),
  prompt text not null,
  brief jsonb,                -- the owner's answers, for pages they asked for
  page jsonb not null,        -- title, answer, sections, faqs, slug
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists page_drafts_location on page_drafts (location_id, created_at desc);

alter table page_drafts enable row level security;
drop policy if exists "members read page drafts" on page_drafts;
create policy "members read page drafts" on page_drafts for select using (is_org_member(org_id));

-- Off by default: autopilot pages wait for the owner's approval.
alter table locations add column if not exists autopublish_pages boolean not null default false;
