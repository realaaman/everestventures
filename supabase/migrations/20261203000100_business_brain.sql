-- The "business brain": everything we learn about a business (its website,
-- Google profile, reviews, the owner's questionnaire answers, and market
-- research), and the sites + content generated from it.
--
-- Rule enforced in app code: only facts with confirmed_by_owner = true (or
-- sourced from the owner) may be published as claims on a site.

create type fact_source    as enum ('google', 'website', 'reviews', 'owner', 'market', 'ai_inferred');
create type intake_status  as enum ('in_progress', 'complete');
create type site_status    as enum ('draft', 'in_review', 'published', 'paused');
create type content_kind   as enum ('page', 'service_page', 'post', 'faq', 'gbp_post');
create type content_status as enum ('draft', 'approved', 'published', 'rejected');

alter table locations add column website_crawled_at timestamptz;

-- ---------------------------------------------------------------- knowledge
create table knowledge_facts (
  id                 uuid primary key default gen_random_uuid(),
  location_id        uuid not null references locations on delete cascade,
  topic              text not null,      -- 'service', 'problem_solved', 'audience', 'differentiator', 'pricing', 'area', 'credential', 'objection', ...
  statement          text not null,
  data               jsonb not null default '{}',
  source             fact_source not null,
  source_url         text,
  confidence         real not null default 0.5 check (confidence between 0 and 1),
  confirmed_by_owner boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on knowledge_facts (location_id, topic);

-- Pages we read from the business's own website (crawled politely, robots.txt respected).
create table website_pages (
  id           uuid primary key default gen_random_uuid(),
  location_id  uuid not null references locations on delete cascade,
  url          text not null,
  title        text,
  text_content text,
  has_schema   boolean,
  fetched_at   timestamptz not null default now(),
  unique (location_id, url)
);

-- ---------------------------------------------------------------- questionnaire
-- Adaptive interview: the AI pre-fills a suggested answer from what it already
-- found, the owner confirms or corrects, and later questions adapt.
create table intake_sessions (
  id           uuid primary key default gen_random_uuid(),
  location_id  uuid not null references locations on delete cascade,
  status       intake_status not null default 'in_progress',
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index on intake_sessions (location_id);

create table intake_answers (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references intake_sessions on delete cascade,
  position       smallint not null,
  section        text not null,          -- 'customers', 'problems', 'services', 'proof', 'voice', ...
  question       text not null,
  why_we_ask     text,
  ai_suggestion  text,
  answer         text,
  skipped        boolean not null default false,
  answered_at    timestamptz
);
create index on intake_answers (session_id, position);

-- ---------------------------------------------------------------- market research
-- Shared across businesses of the same category + city (it's public-market
-- data, not customer data), so it's cached once and reused.
create table market_reports (
  id          uuid primary key default gen_random_uuid(),
  category    text not null,
  city        text not null,
  region      text,
  country     text not null default 'US',
  summary     jsonb not null default '{}',  -- common mistakes, buyer fears, pricing norms, what top competitors cover
  created_at  timestamptz not null default now()
);
create index on market_reports (category, city, created_at desc);

create table market_questions (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references market_reports on delete cascade,
  text          text not null,
  cluster       text,                -- the underlying problem this question is about
  source        text not null,       -- 'search', 'people_also_ask', 'reddit', 'ai_answers', 'competitor_reviews'
  source_url    text,
  monthly_volume integer,
  created_at    timestamptz not null default now()
);
create index on market_questions (report_id);

-- ---------------------------------------------------------------- sites & content
create table site_themes (
  id           text primary key,     -- 'warm', 'clinical', 'bold', ...
  name         text not null,
  description  text,
  tokens       jsonb not null,       -- colours, fonts, radius, layout variant
  preview_url  text,
  active       boolean not null default true
);

create table sites (
  id                uuid primary key default gen_random_uuid(),
  location_id       uuid not null unique references locations on delete cascade,
  theme_id          text references site_themes,
  subdomain         text unique,     -- name.visibloom.site
  custom_domain     text unique,
  status            site_status not null default 'draft',
  published_at      timestamptz,
  created_at        timestamptz not null default now()
);

create table content_items (
  id                 uuid primary key default gen_random_uuid(),
  location_id        uuid not null references locations on delete cascade,
  site_id            uuid references sites on delete cascade,
  kind               content_kind not null,
  title              text not null,
  slug               text,
  body               jsonb not null default '{}',   -- structured blocks, rendered by the theme
  target_question_ids uuid[] not null default '{}', -- market_questions this answers
  fact_ids           uuid[] not null default '{}',  -- knowledge_facts it relies on
  status             content_status not null default 'draft',
  approved_at        timestamptz,
  published_at       timestamptz,
  created_at         timestamptz not null default now(),
  unique (site_id, slug)
);
create index on content_items (location_id, status);

-- ---------------------------------------------------------------- RLS
alter table knowledge_facts  enable row level security;
alter table website_pages    enable row level security;
alter table intake_sessions  enable row level security;
alter table intake_answers   enable row level security;
alter table market_reports   enable row level security;
alter table market_questions enable row level security;
alter table site_themes      enable row level security;
alter table sites            enable row level security;
alter table content_items    enable row level security;

create policy "members read facts" on knowledge_facts
  for select using (is_org_member(location_org(location_id)));
create policy "members confirm facts" on knowledge_facts
  for update using (is_org_member(location_org(location_id)))
  with check (is_org_member(location_org(location_id)));

create policy "members read pages" on website_pages
  for select using (is_org_member(location_org(location_id)));

create policy "members read intake" on intake_sessions
  for select using (is_org_member(location_org(location_id)));
create policy "members read answers" on intake_answers
  for select using (exists (select 1 from intake_sessions s
                            where s.id = session_id and is_org_member(location_org(s.location_id))));
create policy "members answer" on intake_answers
  for update using (exists (select 1 from intake_sessions s
                            where s.id = session_id and is_org_member(location_org(s.location_id))))
  with check (exists (select 1 from intake_sessions s
                      where s.id = session_id and is_org_member(location_org(s.location_id))));

-- Market research and themes are not private to anyone.
create policy "signed-in read market" on market_reports   for select to authenticated using (true);
create policy "signed-in read questions" on market_questions for select to authenticated using (true);
create policy "anyone reads themes" on site_themes        for select using (active);

create policy "members read sites" on sites
  for select using (is_org_member(location_org(location_id)));
create policy "admins choose theme" on sites
  for update using (is_org_member(location_org(location_id), '{owner,admin}'))
  with check (is_org_member(location_org(location_id), '{owner,admin}'));

create policy "members read content" on content_items
  for select using (is_org_member(location_org(location_id)));
create policy "admins approve content" on content_items
  for update using (is_org_member(location_org(location_id), '{owner,admin}'))
  with check (is_org_member(location_org(location_id), '{owner,admin}'));
