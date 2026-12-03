-- Credits: an append-only ledger per org. Balance = sum(delta).
create table if not exists credit_ledger (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references orgs on delete cascade,
  delta       integer not null,
  reason      text not null,      -- starter | plan | renewal | pack | scan | rescan | new_business | refund | content
  ref         text unique,        -- idempotency key (e.g. scan:<id>, pack:<invoice>)
  created_at  timestamptz not null default now()
);
create index if not exists credit_ledger_org_idx on credit_ledger (org_id, created_at desc);
alter table credit_ledger enable row level security;
drop policy if exists "members read credits" on credit_ledger;
create policy "members read credits" on credit_ledger for select using (is_org_member(org_id));

create or replace function credit_balance(p_org uuid) returns integer
language sql stable as $$ select coalesce(sum(delta), 0)::integer from credit_ledger where org_id = p_org $$;

-- Spend atomically (one spender per org at a time). Raises 'insufficient_credits'.
create or replace function spend_credits(p_org uuid, p_amount integer, p_reason text, p_ref text)
returns integer language plpgsql as $$
declare bal integer;
begin
  perform pg_advisory_xact_lock(hashtext('credits:' || p_org::text));
  if p_ref is not null and exists (select 1 from credit_ledger where ref = p_ref) then
    return credit_balance(p_org);
  end if;
  bal := credit_balance(p_org);
  if bal < p_amount then
    raise exception 'insufficient_credits';
  end if;
  insert into credit_ledger (org_id, delta, reason, ref) values (p_org, -p_amount, p_reason, p_ref);
  return bal - p_amount;
end $$;

-- Add credits; a repeated ref is ignored.
create or replace function grant_credits(p_org uuid, p_amount integer, p_reason text, p_ref text)
returns integer language plpgsql as $$
begin
  insert into credit_ledger (org_id, delta, reason, ref) values (p_org, p_amount, p_reason, p_ref)
  on conflict (ref) do nothing;
  return credit_balance(p_org);
end $$;

-- Only the server (service role) may move credits.
revoke execute on function spend_credits(uuid, integer, text, text) from public, anon, authenticated;
revoke execute on function grant_credits(uuid, integer, text, text) from public, anon, authenticated;

-- Checkouts can now be credit packs too.
alter table billing_checkouts add column if not exists kind text not null default 'plan';
alter table billing_checkouts add column if not exists credits integer;
alter table billing_checkouts alter column plan drop not null;
alter table billing_checkouts alter column billing_interval drop not null;
alter table billing_checkouts alter column location_id drop not null;
