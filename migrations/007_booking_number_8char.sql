-- Prefer deterministic 8-char alphanumeric codes for legacy rows.
update bookings
set booking_number = upper(substr(md5(id || ':' || public_token), 1, 8))
where length(booking_number) <> 8
   or booking_number !~ '^[A-Za-z0-9]{8}$';
