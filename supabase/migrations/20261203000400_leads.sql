-- Emails collected on the free report (the visitor's ticket to see results).
-- Server-only: row-level security on with no policies, so only the service role reads/writes.
create table if not exists leads (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null check (char_length(email) <= 254),
  scan_id            uuid references scans on delete set null,
  business_name      text,
  city               text,
  marketing_consent  boolean not null default false,  -- ticked "send me tips" (opt-in)
  consent_text       text,                            -- the exact wording they agreed to
  requester_hash     text,
  unsubscribed_at    timestamptz,
  created_at         timestamptz not null default now()
);
create index if not exists leads_email_idx on leads (lower(email));
create index if not exists leads_created_idx on leads (created_at desc);
alter table leads enable row level security;
