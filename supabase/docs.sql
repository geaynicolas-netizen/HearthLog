-- Hearthlog on Supabase, phase 1: the app's documents, stored as one row each.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after schema.sql).
-- Paths are the same ones the app used in the claude.ai database:
--   structure/<name>            object types, classes, properties ...   everyone reads, admins write
--   objects/<name>              objects (knowledge, family ...)         everyone reads, admins and editors write
--   calendars/<user id>         each person's own calendar boxes        everyone reads, only the owner writes
--   data/users/<user id>/<doc>  personal data (Journey, settings ...)   only the owner

-- Stop if households.sql has already run: this file would open every household's data to everyone.
do $$ begin
  if to_regclass('public.households') is not null then
    raise exception 'households.sql has already run: this file must not run again (it would undo the separation of households). Nothing was changed.';
  end if;
end $$;

create table if not exists docs (
  path       text primary key,
  data       jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

-- New sign-ins wait for approval: the first person becomes admin, everyone after that is "pending"
-- until an admin gives them a role in Settings, Access.
alter table members drop constraint if exists members_role_check;
alter table members add constraint members_role_check check (role in ('admin', 'editor', 'viewer', 'pending'));
alter table members alter column role set default 'pending';

create or replace function members_first_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from members) then new.role := 'admin'; else new.role := 'pending'; end if;
  return new;
end $$;

-- "pending" counts as no access
create or replace function my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case when role = 'pending' then 'none' else role end from members where user_id = auth.uid()), 'none')
$$;

-- only an admin may change someone's role; anyone may change their own name
create or replace function my_member_role() returns text
language sql stable security definer set search_path = public as $$
  select role from members where user_id = auth.uid()
$$;
drop policy if exists members_admin on members;
create policy members_admin on members for update
  using (my_role() = 'admin' or user_id = auth.uid())
  with check (my_role() = 'admin' or (user_id = auth.uid() and role = my_member_role()));

alter table docs enable row level security;

drop policy if exists docs_read on docs;
create policy docs_read on docs for select using (
  my_role() <> 'none' and (
    path like 'structure/%' or path like 'objects/%' or path like 'calendars/%'
    or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text)
  )
);

drop policy if exists docs_insert on docs;
create policy docs_insert on docs for insert with check (
  (path like 'structure/%' and my_role() = 'admin')
  or (path like 'objects/%' and my_role() in ('admin', 'editor'))
  or (path like 'calendars/%' and split_part(path, '/', 2) = auth.uid()::text and my_role() <> 'none')
  or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
);

drop policy if exists docs_update on docs;
create policy docs_update on docs for update using (
  (path like 'structure/%' and my_role() = 'admin')
  or (path like 'objects/%' and my_role() in ('admin', 'editor'))
  or (path like 'calendars/%' and split_part(path, '/', 2) = auth.uid()::text and my_role() <> 'none')
  or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
) with check (
  (path like 'structure/%' and my_role() = 'admin')
  or (path like 'objects/%' and my_role() in ('admin', 'editor'))
  or (path like 'calendars/%' and split_part(path, '/', 2) = auth.uid()::text and my_role() <> 'none')
  or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
);

-- nobody deletes documents from the app (an empty document is written instead)
drop policy if exists docs_delete on docs;

create or replace function docs_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists trg_docs_touch on docs;
create trigger trg_docs_touch before insert or update on docs for each row execute function docs_touch();

-- live updates: the tablet and phones see changes right away
do $$
begin
  begin alter publication supabase_realtime add table docs; exception when others then null; end;
  begin alter publication supabase_realtime add table members; exception when others then null; end;
end $$;

-- newer Supabase projects do not give signed-in users table permissions by default;
-- the access rules above still decide what each person may see and change
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
