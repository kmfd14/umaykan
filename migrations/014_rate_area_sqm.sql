-- Floor area for stay options (rooms / villas).

alter table rate_items
  add column if not exists area_sqm integer not null default 0;
