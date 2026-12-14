-- Soft-delete for rate items (rooms, villas, add-ons).
alter table rate_items
  add column if not exists deleted_at timestamptz;

create index if not exists rate_items_resort_active_idx
  on rate_items (resort_id, active)
  where deleted_at is null;
