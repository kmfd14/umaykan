-- Display name for the resort AI booking assistant (Messenger / sandbox).
alter table resort add column if not exists bot_name text not null default '';
