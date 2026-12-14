-- Stay options vs add-ons on the pricelist, photo assignment, booking link.

alter table rate_items
  add column if not exists kind text not null default 'stay';

alter table rate_items
  add column if not exists unit_type text not null default 'villa';

update rate_items set kind = 'stay' where kind is null or kind = '';
update rate_items set unit_type = 'villa' where unit_type is null or unit_type = '';

alter table rate_items drop constraint if exists rate_items_kind_check;
alter table rate_items
  add constraint rate_items_kind_check
  check (kind in ('stay', 'addon'));

alter table rate_items drop constraint if exists rate_items_unit_type_check;
alter table rate_items
  add constraint rate_items_unit_type_check
  check (unit_type in ('villa', 'room', 'other', ''));

update rate_items set unit_type = '' where kind = 'addon';

alter table media_assets
  add column if not exists rate_item_id text references rate_items (id) on delete set null;

create index if not exists media_assets_rate_item_idx
  on media_assets (rate_item_id)
  where rate_item_id is not null;

alter table bookings
  add column if not exists rate_item_id text references rate_items (id) on delete set null;

alter table bookings
  add column if not exists addon_snapshot text not null default '[]';
