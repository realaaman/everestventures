-- Strategy-call booking (our own scheduler, instead of Calendly).
-- Only the server (service role) reads and writes these tables; RLS is on with
-- no policies, so browsers can't touch them directly.

-- One row of settings: when calls can be booked.
create table if not exists booking_settings (
  id            int primary key default 1 check (id = 1),
  timezone      text not null default 'America/New_York',
  slot_minutes  int  not null default 30 check (slot_minutes between 10 and 180),
  buffer_minutes int not null default 0 check (buffer_minutes between 0 and 120),
  min_notice_hours int not null default 12 check (min_notice_hours between 0 and 336),
  days_ahead    int  not null default 30 check (days_ahead between 1 and 180),
  -- {"mon":[["09:00","17:00"]], "tue":[...], ...}; a missing day means closed.
  weekly        jsonb not null default '{"mon":[["09:00","17:00"]],"tue":[["09:00","17:00"]],"wed":[["09:00","17:00"]],"thu":[["09:00","17:00"]],"fri":[["09:00","17:00"]]}',
  meeting_url   text check (char_length(meeting_url) <= 500),   -- default video link until Google Meet is connected
  host_name     text not null default 'The Visibloom team' check (char_length(host_name) <= 80),
  notify_email  text check (char_length(notify_email) <= 200),  -- who gets told about new bookings
  title         text not null default 'Visibloom strategy call' check (char_length(title) <= 120),
  description   text not null default 'A 30-minute call to look at how your business shows up on Google and in AI answers, and what to fix first.' check (char_length(description) <= 600),
  updated_at    timestamptz not null default now()
);
insert into booking_settings (id) values (1) on conflict (id) do nothing;

create table if not exists bookings (
  id          uuid primary key default gen_random_uuid(),
  token       text not null unique,                       -- the guest's manage link
  name        text not null check (char_length(name) between 1 and 120),
  email       text not null check (char_length(email) between 3 and 200),
  website     text check (char_length(website) <= 300),
  phone       text check (char_length(phone) <= 40),
  notes       text check (char_length(notes) <= 2000),
  guest_tz    text check (char_length(guest_tz) <= 60),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  status      text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  meet_url    text check (char_length(meet_url) <= 500),
  internal_notes text check (char_length(internal_notes) <= 4000),
  sequence    int not null default 0,                     -- calendar invite revision
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);
-- No two confirmed calls at the same start time.
create unique index if not exists bookings_one_per_slot on bookings (starts_at) where status = 'confirmed';
create index if not exists bookings_starts_at on bookings (starts_at);

-- Time blocked off by hand from the calendar (holidays, other meetings).
create table if not exists booking_blocks (
  id         uuid primary key default gen_random_uuid(),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  label      text check (char_length(label) <= 120),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists booking_blocks_starts_at on booking_blocks (starts_at);

alter table booking_settings enable row level security;
alter table bookings enable row level security;
alter table booking_blocks enable row level security;
