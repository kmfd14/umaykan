drop index if exists bookings_external_ref_uidx;

create unique index if not exists bookings_resort_external_ref_uidx
  on bookings (resort_id, external_ref)
  where external_ref is not null and external_ref <> '';
