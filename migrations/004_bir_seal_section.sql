alter table media_assets drop constraint if exists media_assets_section_check;

alter table media_assets
  add constraint media_assets_section_check
  check (section in ('hero', 'room', 'facility', 'other', 'bir_seal'));
