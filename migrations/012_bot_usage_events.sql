-- Per-resort bot usage ledger for pooled LLM billing + markup.

create table if not exists bot_usage_events (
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
);

create index if not exists bot_usage_events_resort_created_idx
  on bot_usage_events (resort_id, created_at desc);

do $$
declare
  has_anon boolean;
  has_authenticated boolean;
begin
  select exists(select 1 from pg_roles where rolname = 'anon') into has_anon;
  select exists(select 1 from pg_roles where rolname = 'authenticated') into has_authenticated;

  if to_regclass('public.bot_usage_events') is not null then
    execute 'alter table public.bot_usage_events enable row level security';
    if has_anon then
      execute 'revoke all on table public.bot_usage_events from anon';
    end if;
    if has_authenticated then
      execute 'revoke all on table public.bot_usage_events from authenticated';
    end if;
  end if;
end $$;
