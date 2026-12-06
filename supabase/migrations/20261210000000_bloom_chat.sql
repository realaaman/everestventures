-- Bloom live chat: visitor conversations, messages from Bloom and from the team,
-- and the team's availability switch. Only the server (service role) reads or
-- writes these tables, so row-level security is on with no member policies.

create table if not exists bloom_conversations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null,                 -- sha256 of the visitor's secret token
  email text,                               -- optional, given by the visitor
  status text not null default 'bot' check (status in ('bot', 'waiting', 'live', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bloom_messages (
  id bigserial primary key,
  conversation_id uuid not null references bloom_conversations(id) on delete cascade,
  role text not null check (role in ('visitor', 'bloom', 'staff')),
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists bloom_messages_conv_idx on bloom_messages (conversation_id, id);
create index if not exists bloom_conversations_status_idx on bloom_conversations (status, updated_at desc);

create table if not exists bloom_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into bloom_settings (key, value) values ('availability', '{"online": null}') on conflict (key) do nothing;

alter table bloom_conversations enable row level security;
alter table bloom_messages enable row level security;
alter table bloom_settings enable row level security;
