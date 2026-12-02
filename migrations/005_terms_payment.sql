alter table resort add column if not exists terms_and_conditions text not null default '';
alter table resort add column if not exists payment_instructions text not null default '';

alter table media_assets drop constraint if exists media_assets_section_check;

alter table media_assets
  add constraint media_assets_section_check
  check (section in ('hero', 'room', 'facility', 'other', 'bir_seal', 'payment_qr'));
