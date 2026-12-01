create table if not exists resort (
  id text primary key,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  location_label text not null default '',
  facebook_url text not null default '',
  contact_phone text not null default '',
  hero_image_url text not null default '',
  currency text not null default 'PHP',
  timezone text not null default 'Asia/Manila',
  owner_sub text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists bookings (
  id text primary key,
  resort_id text not null references resort (id),
  public_token text not null unique,
  status text not null,
  guest_name text not null,
  guest_phone text not null default '',
  guest_facebook_name text not null default '',
  check_in date not null,
  check_out date not null,
  guests_count integer not null default 1,
  unit_label text not null default 'Whole villa',
  total_amount_centavos integer not null default 0,
  deposit_amount_centavos integer not null default 0,
  notes text not null default '',
  source text not null default 'manual',
  external_ref text,
  board_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists bookings_external_ref_uidx
  on bookings (external_ref)
  where external_ref is not null and external_ref <> '';

create index if not exists bookings_resort_status_idx on bookings (resort_id, status);
create index if not exists bookings_check_in_idx on bookings (check_in);

create table if not exists ledger_entries (
  id text primary key,
  booking_id text not null references bookings (id) on delete cascade,
  kind text not null,
  label text not null default '',
  amount_centavos integer not null,
  status text not null default 'cleared',
  paid_at timestamptz,
  method text not null default 'other',
  created_at timestamptz not null default now()
);

create index if not exists ledger_booking_idx on ledger_entries (booking_id);
