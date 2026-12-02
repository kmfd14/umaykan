alter table bookings add column if not exists terms_accepted_at timestamptz;
alter table bookings add column if not exists terms_signature text not null default '';
alter table bookings add column if not exists terms_text_snapshot text not null default '';
