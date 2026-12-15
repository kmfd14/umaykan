import { sql } from "@/lib/db";

let schemaReady: Promise<void> | undefined;

/**
 * Idempotent column/constraint patches so HMR-restarted PGlite and Postgres
 * that missed a migrate still pick up additive schema changes.
 */
export async function ensureSchema(): Promise<void> {
  schemaReady ??= applySchema().catch((error: unknown) => {
    schemaReady = undefined;
    throw error;
  });
  await schemaReady;
}

async function applySchema(): Promise<void> {
  const statements = [
    `alter table resort add column if not exists region_code text not null default ''`,
    `alter table resort add column if not exists region_name text not null default ''`,
    `alter table resort add column if not exists province_code text not null default ''`,
    `alter table resort add column if not exists province_name text not null default ''`,
    `alter table resort add column if not exists city_code text not null default ''`,
    `alter table resort add column if not exists city_name text not null default ''`,
    `alter table resort add column if not exists barangay_code text not null default ''`,
    `alter table resort add column if not exists barangay_name text not null default ''`,
    `alter table resort add column if not exists street_address text not null default ''`,
    `alter table resort add column if not exists terms_and_conditions text not null default ''`,
    `alter table resort add column if not exists payment_instructions text not null default ''`,
    `alter table resort add column if not exists bot_faq text not null default ''`,
    `alter table resort add column if not exists bot_scope_notes text not null default ''`,
    `alter table resort add column if not exists bot_markup_bps integer not null default 1000`,
    `alter table resort add column if not exists bot_name text not null default ''`,
    `alter table bookings add column if not exists booking_number text`,
    `alter table bookings add column if not exists terms_accepted_at timestamptz`,
    `alter table bookings add column if not exists terms_signature text not null default ''`,
    `alter table bookings add column if not exists terms_text_snapshot text not null default ''`,
    `create table if not exists bot_knowledge_files (
      id text primary key,
      resort_id text not null references resort (id) on delete cascade,
      filename text not null,
      content_type text not null,
      bytes bytea not null,
      byte_size integer not null,
      status text not null default 'stored'
        check (status in ('stored', 'indexing', 'ready', 'failed')),
      created_at timestamptz not null default now()
    )`,
    `create index if not exists bot_knowledge_files_resort_idx
      on bot_knowledge_files (resort_id, created_at desc)`,
    `create table if not exists bot_usage_events (
      id text primary key,
      resort_id text not null references resort (id) on delete cascade,
      channel text not null
        check (channel in ('sandbox', 'make', 'messenger')),
      mode text not null
        check (mode in ('llm', 'local')),
      model text not null default '',
      prompt_tokens integer not null default 0,
      completion_tokens integer not null default 0,
      provider_cost_centavos integer not null default 0,
      markup_bps integer not null default 0,
      client_charge_centavos integer not null default 0,
      billable boolean not null default true,
      created_at timestamptz not null default now()
    )`,
    `create index if not exists bot_usage_events_resort_created_idx
      on bot_usage_events (resort_id, created_at desc)`,
    `alter table rate_items add column if not exists kind text not null default 'stay'`,
    `alter table rate_items add column if not exists unit_type text not null default 'villa'`,
    `alter table rate_items add column if not exists area_sqm integer not null default 0`,
    `alter table rate_items add column if not exists units_count integer not null default 1`,
    `alter table rate_items add column if not exists extra_pax_max integer not null default 0`,
    `alter table rate_items add column if not exists extra_pax_fee_centavos integer not null default 0`,
    `alter table rate_items add column if not exists extra_bed_addon_id text`,
    `alter table rate_items add column if not exists deleted_at timestamptz`,
    `alter table media_assets add column if not exists rate_item_id text`,
    `alter table bookings add column if not exists rate_item_id text`,
    `alter table bookings add column if not exists addon_snapshot text not null default '[]'`,
    `alter table resort add column if not exists hero_support text not null default ''`,
    `alter table resort add column if not exists about_extra text not null default ''`,
    `alter table resort add column if not exists site_facts jsonb not null default '[]'::jsonb`,
    `alter table resort add column if not exists site_amenities jsonb not null default '[]'::jsonb`,
  ];

  for (const statement of statements) {
    await sql(statement);
  }

  try {
    await sql(`alter table rate_items drop constraint if exists rate_items_kind_check`);
    await sql(
      `alter table rate_items add constraint rate_items_kind_check check (kind in ('stay', 'addon'))`,
    );
  } catch {
    // Constraint may already match.
  }
  try {
    await sql(
      `alter table rate_items drop constraint if exists rate_items_unit_type_check`,
    );
    await sql(
      `alter table rate_items add constraint rate_items_unit_type_check check (unit_type in ('villa', 'room', 'other', ''))`,
    );
  } catch {
    // Constraint may already match.
  }
  await sql(`update rate_items set kind = 'stay' where coalesce(kind, '') = ''`);
  await sql(
    `update rate_items set unit_type = 'villa' where kind = 'stay' and coalesce(unit_type, '') = ''`,
  );
  await sql(`update rate_items set unit_type = '' where kind = 'addon'`);
  await sql(
    `update rate_items set units_count = 1 where coalesce(units_count, 0) < 1`,
  );
  await sql(
    `update rate_items set extra_pax_max = 0 where coalesce(extra_pax_max, 0) < 0`,
  );
  await sql(
    `update rate_items
     set extra_pax_fee_centavos = 0
     where coalesce(extra_pax_fee_centavos, 0) < 0`,
  );
  try {
    await sql(
      `alter table rate_items drop constraint if exists rate_items_units_count_check`,
    );
    await sql(
      `alter table rate_items add constraint rate_items_units_count_check check (units_count >= 1)`,
    );
  } catch {
    // Constraint may already match.
  }
  try {
    await sql(
      `alter table rate_items drop constraint if exists rate_items_extra_pax_max_check`,
    );
    await sql(
      `alter table rate_items add constraint rate_items_extra_pax_max_check check (extra_pax_max >= 0)`,
    );
  } catch {
    // Constraint may already match.
  }
  try {
    await sql(
      `alter table rate_items drop constraint if exists rate_items_extra_pax_fee_check`,
    );
    await sql(
      `alter table rate_items add constraint rate_items_extra_pax_fee_check check (extra_pax_fee_centavos >= 0)`,
    );
  } catch {
    // Constraint may already match.
  }
  try {
    await sql(
      `create index if not exists media_assets_rate_item_idx on media_assets (rate_item_id) where rate_item_id is not null`,
    );
  } catch {
    // Index may already exist.
  }

  await sql(
    `update bookings
     set booking_number = upper(substr(md5(id || ':' || coalesce(public_token, id)), 1, 8))
     where booking_number is null or booking_number = '' or length(booking_number) <> 8`,
  );

  try {
    await sql(
      `create unique index if not exists bookings_booking_number_uidx on bookings (booking_number)`,
    );
  } catch {
    // Index may already exist under another definition.
  }
}
