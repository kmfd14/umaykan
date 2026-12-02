-- Server-side app uses the Postgres connection (service role / pooler).
-- Lock down the Data API (anon / authenticated) when those roles exist (Supabase).
-- Safe to re-run; no-ops on local PGlite where those roles are absent.

do $$
declare
  t text;
  has_anon boolean;
  has_authenticated boolean;
begin
  select exists(select 1 from pg_roles where rolname = 'anon') into has_anon;
  select exists(select 1 from pg_roles where rolname = 'authenticated') into has_authenticated;

  foreach t in array array[
    'resort',
    'bookings',
    'ledger_entries',
    'users',
    'sessions',
    'rate_items',
    'media_assets',
    'reviews',
    'schema_migrations'
  ]
  loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('alter table public.%I enable row level security', t);
      if has_anon then
        execute format('revoke all on table public.%I from anon', t);
      end if;
      if has_authenticated then
        execute format('revoke all on table public.%I from authenticated', t);
      end if;
    end if;
  end loop;
end $$;
