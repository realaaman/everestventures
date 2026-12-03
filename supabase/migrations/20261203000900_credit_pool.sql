-- Credit-pool pricing: one plan per account (Starter, Pro, Growth, Agency),
-- unlimited businesses, a monthly pool of credits (1 credit = one answer from one AI),
-- a 7-day free trial, and per-business tracking settings.

alter type plan_tier add value if not exists 'starter' before 'pro';
alter type plan_tier add value if not exists 'agency';

-- How often each business is re-checked (days) and on which AIs (null = every AI we run).
alter table locations add column if not exists track_every_days smallint;
alter table locations drop constraint if exists locations_track_every_days_check;
alter table locations add constraint locations_track_every_days_check check (track_every_days is null or track_every_days in (1, 3, 7, 14, 30));
alter table locations add column if not exists engines text[];

-- Trials: the card is saved today, the first charge comes when the trial ends.
alter table subscriptions add column if not exists trial_ends_at timestamptz;
alter table billing_checkouts add column if not exists trial boolean not null default false;
alter table billing_checkouts add column if not exists charge_amount numeric(10,2); -- what the plan bills each period
