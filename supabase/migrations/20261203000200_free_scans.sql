-- M1: free scans without an account.
-- A visitor can scan before signing up. The location then has no org yet
-- ("unclaimed") and the report is reached through an unguessable share token.
-- When the visitor signs up, the location is claimed into their org.
-- Unclaimed rows are invisible through RLS (is_org_member(null) is false);
-- the app reads them server-side by token only.

alter table locations alter column org_id drop not null;

alter table scans
  add column share_token     text unique not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  add column requested_by    uuid references auth.users on delete set null,
  add column requester_hash  text,          -- salted hash of the requester's IP, for rate limits
  add column is_sample       boolean not null default false,  -- engines answered with sample data
  add column total_answers   integer not null default 0,      -- expected answers, for the progress bar
  add column engines         ai_engine[] not null default '{}';

create index on scans (requester_hash, created_at desc);
create index on locations (google_place_id);

-- Answers that could not be scored (e.g. Google showed no AI Overview).
alter table scan_answers add column no_answer boolean not null default false;

-- Snapshot of the business as scanned, and the finished report (one read for the results page).
alter table scans
  add column business jsonb,
  add column report   jsonb;

-- A retried job must not store the same answer twice.
create unique index scan_answers_once on scan_answers (scan_id, prompt_id, engine, run_index);
