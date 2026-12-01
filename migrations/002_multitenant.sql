create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  name text not null default '',
  role text not null check (role in ('platform_admin', 'owner')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table resort add column if not exists owner_user_id text references users (id);
alter table resort add column if not exists slug text;
alter table resort add column if not exists bot_personality text not null default '';
alter table resort add column if not exists bot_presentation_notes text not null default '';
alter table resort add column if not exists webhook_secret_hash text not null default '';
alter table resort add column if not exists bot_api_key_hash text not null default '';
alter table resort add column if not exists active boolean not null default true;

create unique index if not exists resort_slug_uidx on resort (slug);

create table if not exists rate_items (
  id text primary key,
  resort_id text not null references resort (id) on delete cascade,
  name text not null,
  description text not null default '',
  capacity integer not null default 1,
  weekday_rate_centavos integer not null,
  weekend_rate_centavos integer not null,
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists media_assets (
  id text primary key,
  resort_id text not null references resort (id) on delete cascade,
  section text not null check (section in ('hero', 'room', 'facility', 'other')),
  title text not null default '',
  caption text not null default '',
  content_type text not null,
  bytes bytea not null,
  byte_size integer not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id text primary key,
  booking_id text not null unique references bookings (id) on delete cascade,
  resort_id text not null references resort (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  guest_display_name text not null,
  status text not null default 'published',
  created_at timestamptz not null default now()
);
