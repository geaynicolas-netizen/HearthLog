-- Hearthlog on Supabase (Postgres): the people who may use the app, and their roles.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run. Then docs.sql, calendar.sql, phase2.sql and households.sql.
-- (The structure and object tables are made by phase2.sql.)

create extension if not exists "pgcrypto";

-- Stop if households.sql has already run: this file would open every household's data to everyone.
do $$ begin
  if to_regclass('public.households') is not null then
    raise exception 'households.sql has already run: this file must not run again (it would undo the separation of households). Nothing was changed.';
  end if;
end $$;

-- ---------- people and roles ----------
-- one row per signed-in user (Supabase Auth). role: admin, editor or viewer
create table if not exists members (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '',
  role        text not null default 'viewer' check (role in ('admin', 'editor', 'viewer')),
  person_id   uuid,                        -- the Person object of this user (set after objects exist)
  color       text default '#5d7f8a',
  created_at  timestamptz not null default now()
);

-- helper used by the access rules below
create or replace function my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from members where user_id = auth.uid()), 'none')
$$;

-- the first person to sign in becomes admin; everyone after that starts as viewer
create or replace function members_first_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from members) then new.role := 'admin'; end if;
  return new;
end $$;
drop trigger if exists trg_members_first_admin on members;
create trigger trg_members_first_admin before insert on members
  for each row execute function members_first_admin();

-- ---------- access rules ----------
-- everyone signed in sees who is a member; a new sign-in adds only its own row
-- (who may change a role is set in docs.sql)
alter table members enable row level security;
drop policy if exists members_read on members;
create policy members_read on members for select using (auth.uid() is not null);
drop policy if exists members_self_insert on members;
create policy members_self_insert on members for insert with check (user_id = auth.uid());
