-- How many identical rooms/villas exist for this stay catalog row.

alter table rate_items
  add column if not exists units_count integer not null default 1;

alter table rate_items drop constraint if exists rate_items_units_count_check;
alter table rate_items
  add constraint rate_items_units_count_check check (units_count >= 1);
