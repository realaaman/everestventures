-- Track the report email and the opt-in onboarding sequence per lead.
alter table leads add column if not exists report_sent_at     timestamptz;
alter table leads add column if not exists onboarding_step    int not null default 0;
alter table leads add column if not exists onboarding_last_at timestamptz;
create index if not exists leads_pending_report_idx on leads (scan_id) where report_sent_at is null;
