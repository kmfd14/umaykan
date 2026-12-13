-- Bot knowledge fields + staged PDF/Excel uploads for Admin sandbox (RAG later).

alter table resort add column if not exists bot_faq text not null default '';
alter table resort add column if not exists bot_scope_notes text not null default '';
alter table resort add column if not exists bot_markup_bps integer not null default 1000;

create table if not exists bot_knowledge_files (
  id text primary key,
  resort_id text not null references resort (id) on delete cascade,
  filename text not null,
  content_type text not null,
  bytes bytea not null,
  byte_size integer not null,
  status text not null default 'stored'
    check (status in ('stored', 'indexing', 'ready', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists bot_knowledge_files_resort_idx
  on bot_knowledge_files (resort_id, created_at desc);

-- Lock down Data API roles when present (Supabase).
do $$
declare
  has_anon boolean;
  has_authenticated boolean;
begin
  select exists(select 1 from pg_roles where rolname = 'anon') into has_anon;
  select exists(select 1 from pg_roles where rolname = 'authenticated') into has_authenticated;

  if to_regclass('public.bot_knowledge_files') is not null then
    execute 'alter table public.bot_knowledge_files enable row level security';
    if has_anon then
      execute 'revoke all on table public.bot_knowledge_files from anon';
    end if;
    if has_authenticated then
      execute 'revoke all on table public.bot_knowledge_files from authenticated';
    end if;
  end if;
end $$;
