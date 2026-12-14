-- Optional extra guests beyond base capacity; requires an extra-bed add-on.

alter table rate_items
  add column if not exists extra_pax_max integer not null default 0;

alter table rate_items
  add column if not exists extra_pax_fee_centavos integer not null default 0;

alter table rate_items
  add column if not exists extra_bed_addon_id text;

alter table rate_items drop constraint if exists rate_items_extra_pax_max_check;
alter table rate_items
  add constraint rate_items_extra_pax_max_check check (extra_pax_max >= 0);

alter table rate_items drop constraint if exists rate_items_extra_pax_fee_check;
alter table rate_items
  add constraint rate_items_extra_pax_fee_check check (extra_pax_fee_centavos >= 0);
