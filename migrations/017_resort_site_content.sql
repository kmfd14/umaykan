-- Fixed-layout public homepage content editable by admin and owner.
alter table resort add column if not exists hero_support text not null default '';
alter table resort add column if not exists about_extra text not null default '';
alter table resort add column if not exists site_facts jsonb not null default '[]'::jsonb;
alter table resort add column if not exists site_amenities jsonb not null default '[]'::jsonb;
