alter table bookings add column if not exists booking_number text;

update bookings
set booking_number = upper(replace(id, 'bk_', 'BL'))
where booking_number is null or booking_number = '';

alter table bookings alter column booking_number set not null;

create unique index if not exists bookings_booking_number_uidx
  on bookings (booking_number);
