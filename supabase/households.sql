-- Hearthlog on Supabase: several households, each with its own data, and system admins.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after phase2.sql).
-- Running it again is safe: it creates nothing twice and moves nothing twice.
--
-- What it does:
--   1. New tables: households, household_modules (which modules a household may use) and system_admins.
--   2. Every shared table (structure, objects, members, calendar connection) gets the column household_id.
--      Everything that exists now moves into the first household, "Our household" (renamable in Settings, Access).
--   3. Access: everyone sees and changes only their own household. System admins see the list of households,
--      their members and modules, and change which modules a household has; they do not see what is inside.
--   4. Joining: a new account creates a household (and is its admin) or asks to join one with its join code
--      (and waits until an admin of that household gives them a role). The "first sign-in becomes admin" rule goes.
--   5. Files: new files are kept in a folder per household.
--
-- System admins are added by hand, never from the app:
--   insert into system_admins (user_id) select id from auth.users where email = '<email>' on conflict do nothing;

begin;

-- ---------- 1. households, their modules, system admins ----------
create table if not exists households (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(trim(name)) between 1 and 80),
  join_code    text not null unique,
  legacy_files boolean not null default false,   -- files saved before households existed belong to this household
  created_at   timestamptz not null default now(),
  created_by   uuid references auth.users(id) on delete set null
);
create table if not exists household_modules (
  household_id uuid not null references households(id) on delete cascade,
  module       text not null,                    -- the module's key (modules/<key>/module.json)
  added_at     timestamptz not null default now(),
  primary key (household_id, module)
);
create table if not exists system_admins (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);

-- a join code: 8 letters and digits that cannot be mixed up (no 0/O, 1/I/L)
create or replace function hl_new_code() returns text language plpgsql volatile as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    c := '';
    for i in 1..8 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from households where join_code = c);
  end loop;
  return c;
end $$;

-- ---------- 2. the household of every row ----------
alter table members add column if not exists household_id uuid references households(id) on delete cascade;

-- the household of the signed-in person, and whether they are a system admin
create or replace function my_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from members where user_id = auth.uid()
$$;
create or replace function is_system_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from system_admins where user_id = auth.uid())
$$;
-- is this user (as text, from a path) in my household?
create or replace function in_my_household(uid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id::text = uid and household_id = my_household() and my_household() is not null)
$$;

-- what exists now becomes the first household (only when there is something: a new setup starts empty)
do $$
declare h uuid;
begin
  if not exists (select 1 from households) and exists (select 1 from members) then
    insert into households (name, join_code, legacy_files) values ('Our household', hl_new_code(), true) returning id into h;
    -- it keeps every module it can use today
    insert into household_modules (household_id, module)
      select h, m from unnest(array['banking','contacts','cooking','documentation','fishing','health','housing','school','tailoring','vehicles']) m
      on conflict do nothing;
  end if;
  select id into h from households where legacy_files order by created_at limit 1;
  if h is not null then update members set household_id = h where household_id is null; end if;
  if exists (select 1 from members where household_id is null) then raise exception 'Some members have no household. Nothing was changed.'; end if;
end $$;
alter table members alter column household_id set not null;
create index if not exists members_household_idx on members (household_id);

-- the shared tables: household_id, filled in by the database for whoever writes, part of the key
do $$
declare t text; h uuid; k text;
begin
  select id into h from households where legacy_files order by created_at limit 1;
  foreach t in array array['object_types','classes','properties','value_lists','workflows','nacls','db_icons','categories','objects','collections'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'household_id') then continue; end if;
    execute format('alter table %I add column household_id uuid references households(id) on delete cascade', t);
    execute format('update %I set household_id = $1', t) using h;
    execute format('select count(*) from %I where household_id is null', t) into k;
    if k::int > 0 then raise exception 'Table % has rows but there is no household to move them to. Nothing was changed.', t; end if;
    execute format('alter table %I alter column household_id set not null', t);
    execute format('alter table %I alter column household_id set default my_household()', t);
    k := case t when 'objects' then 'household_id, collection, grp, id' when 'collections' then 'household_id, path' else 'household_id, id' end;
    execute format('alter table %1$I drop constraint if exists %1$s_pkey', t);
    execute format('alter table %1$I add constraint %1$s_pkey primary key (%2$s)', t, k);
  end loop;
end $$;

-- ---------- 3. access ----------
-- structure: everyone in the household reads, its admins change it. objects: its admins and editors change them.
do $$
declare t text;
begin
  foreach t in array array['object_types','classes','properties','value_lists','workflows','nacls','db_icons'] loop
    execute format('drop policy if exists %1$s_read on %1$I', t);
    execute format('create policy %1$s_read on %1$I for select using (household_id = my_household() and my_role() <> ''none'')', t);
    execute format('drop policy if exists %1$s_write on %1$I', t);
    execute format('create policy %1$s_write on %1$I for all using (household_id = my_household() and my_role() = ''admin'') with check (household_id = my_household() and my_role() = ''admin'')', t);
  end loop;
  foreach t in array array['categories','objects'] loop
    execute format('drop policy if exists %1$s_read on %1$I', t);
    execute format('create policy %1$s_read on %1$I for select using (household_id = my_household() and my_role() <> ''none'')', t);
    execute format('drop policy if exists %1$s_write on %1$I', t);
    execute format('create policy %1$s_write on %1$I for all using (household_id = my_household() and my_role() in (''admin'', ''editor'')) with check (household_id = my_household() and my_role() in (''admin'', ''editor''))', t);
  end loop;
end $$;
drop policy if exists collections_read on collections;
create policy collections_read on collections for select using (household_id = my_household() and my_role() <> 'none');
drop policy if exists collections_write on collections;
create policy collections_write on collections for all
  using (household_id = my_household() and ((path like 'structure/%' and my_role() = 'admin') or (path like 'objects/%' and my_role() in ('admin', 'editor'))))
  with check (household_id = my_household() and ((path like 'structure/%' and my_role() = 'admin') or (path like 'objects/%' and my_role() in ('admin', 'editor'))));

-- members: you see yourself and the people of your household (system admins: everyone).
-- Nobody adds themself directly any more: create_household() and request_join() below do it.
drop trigger if exists trg_members_first_admin on members;
drop function if exists members_first_admin();
drop policy if exists members_self_insert on members;
drop policy if exists members_read on members;
create policy members_read on members for select using (
  user_id = auth.uid() or (household_id = my_household() and my_role() <> 'none') or is_system_admin()
);
-- an admin changes the roles in their own household; anyone may change their own name (not their role or household)
create or replace function my_member_role() returns text
language sql stable security definer set search_path = public as $$
  select role from members where user_id = auth.uid()
$$;
drop policy if exists members_admin on members;
create policy members_admin on members for update
  using ((my_role() = 'admin' and household_id = my_household()) or user_id = auth.uid())
  with check (household_id = my_household() and (my_role() = 'admin' or (user_id = auth.uid() and role = my_member_role())));

-- households: members read their own; system admins read and change all of them
alter table households enable row level security;
drop policy if exists households_read on households;
create policy households_read on households for select using (id = my_household() or is_system_admin());
drop policy if exists households_sysadmin on households;
create policy households_sysadmin on households for update using (is_system_admin()) with check (is_system_admin());
alter table household_modules enable row level security;
drop policy if exists household_modules_read on household_modules;
create policy household_modules_read on household_modules for select using (household_id = my_household() or is_system_admin());
drop policy if exists household_modules_sysadmin on household_modules;
create policy household_modules_sysadmin on household_modules for all using (is_system_admin()) with check (is_system_admin());
alter table system_admins enable row level security;
drop policy if exists system_admins_self on system_admins;
create policy system_admins_self on system_admins for select using (user_id = auth.uid());
-- (no policy writes system_admins: they are added by hand in the SQL Editor)
grant select on households, household_modules, system_admins to authenticated;
grant update on households to authenticated;
grant insert, update, delete on household_modules to authenticated;
grant select, insert, update, delete on households, household_modules, system_admins to service_role;

-- docs (personal data): calendar boxes are read only within the household. The old shared documents
-- (structure/..., objects/..., kept as a safety copy since phase 2) are no longer read by anyone but system admins.
drop policy if exists docs_read on docs;
create policy docs_read on docs for select using (
  (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
  or (path like 'calendars/%' and my_role() <> 'none' and in_my_household(split_part(path, '/', 2)))
  or ((path like 'structure/%' or path like 'objects/%') and is_system_admin())
);

-- ---------- 4. joining ----------
-- the name a new member gets: the name given at sign-up, otherwise the start of the email
create or replace function hl_my_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(trim(u.raw_user_meta_data->>'name'), ''), split_part(coalesce(u.email, ''), '@', 1), '')
  from auth.users u where u.id = auth.uid()
$$;
-- someone who already has a role in a household cannot create or join another (one household per account).
-- A request that is still waiting ("pending") is replaced.
create or replace function hl_free_for_new_household() returns void
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  if auth.uid() is null then raise exception 'not_signed_in' using hint = 'Sign in first.'; end if;
  select role into r from members where user_id = auth.uid();
  if r is not null and r <> 'pending' then raise exception 'already_member' using hint = 'This account already belongs to a household.'; end if;
  delete from members where user_id = auth.uid() and role = 'pending';
end $$;

create or replace function create_household(household_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare h uuid; n text := trim(coalesce(household_name, ''));
begin
  if length(n) < 1 or length(n) > 80 then raise exception 'bad_name' using hint = 'Give the household a name (at most 80 characters).'; end if;
  perform hl_free_for_new_household();
  insert into households (name, join_code, created_by) values (n, hl_new_code(), auth.uid()) returning id into h;
  insert into members (user_id, name, role, household_id) values (auth.uid(), hl_my_name(), 'admin', h);
  -- the System modules are in every household
  insert into household_modules (household_id, module) values (h, 'contacts'), (h, 'documentation') on conflict do nothing;
  return h;
end $$;

create or replace function request_join(code text) returns text
language plpgsql security definer set search_path = public as $$
declare h households;
begin
  select * into h from households where join_code = upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g'));
  if h.id is null then raise exception 'no_such_code' using hint = 'No household has this code. Check it with the household''s admin.'; end if;
  perform hl_free_for_new_household();
  insert into members (user_id, name, role, household_id) values (auth.uid(), hl_my_name(), 'pending', h.id);
  return h.name;
end $$;

-- take back a request that is still waiting
create or replace function cancel_join() returns void
language sql security definer set search_path = public as $$
  delete from members where user_id = auth.uid() and role = 'pending'
$$;

-- household admins: a new join code (the old one stops working), and the household's name
create or replace function new_join_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if my_role() <> 'admin' then raise exception 'not_allowed' using hint = 'Only admins of the household can do this.'; end if;
  c := hl_new_code();
  update households set join_code = c where id = my_household();
  return c;
end $$;
create or replace function rename_household(household_name text) returns void
language plpgsql security definer set search_path = public as $$
declare n text := trim(coalesce(household_name, ''));
begin
  if my_role() <> 'admin' then raise exception 'not_allowed' using hint = 'Only admins of the household can do this.'; end if;
  if length(n) < 1 or length(n) > 80 then raise exception 'bad_name' using hint = 'Give the household a name (at most 80 characters).'; end if;
  update households set name = n where id = my_household();
end $$;

revoke all on function create_household(text), request_join(text), cancel_join(), new_join_code(), rename_household(text) from public, anon;
grant execute on function create_household(text), request_join(text), cancel_join(), new_join_code(), rename_household(text) to authenticated;
revoke all on function hl_free_for_new_household(), hl_my_name(), hl_new_code() from public, anon, authenticated;

-- ---------- Google Calendar: one connection per household ----------
-- (the column id stays for the first household's row, so the calendar keeps working until the gcal function is redeployed)
do $$
declare h uuid;
begin
  if to_regclass('public.gcal_connection') is null then return; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'gcal_connection' and column_name = 'household_id') then return; end if;
  select id into h from households where legacy_files order by created_at limit 1;
  alter table gcal_connection add column household_id uuid references households(id) on delete cascade;
  update gcal_connection set household_id = h;
  delete from gcal_connection where household_id is null;
  alter table gcal_connection drop constraint if exists gcal_connection_id_check;
  alter table gcal_connection drop constraint if exists gcal_connection_pkey;
  alter table gcal_connection alter column id drop default;
  alter table gcal_connection alter column id drop not null;
  alter table gcal_connection add constraint gcal_connection_id_key unique (id);
  alter table gcal_connection alter column household_id set not null;
  alter table gcal_connection add constraint gcal_connection_pkey primary key (household_id);
  alter table gcal_oauth_states add column if not exists household_id uuid references households(id) on delete cascade;
end $$;

commit;

-- ---------- 5. files: one folder per household ----------
-- New files are saved as <household id>/<random>/<name>. Files saved before households existed (<random>/<name>)
-- belong to the first household. (After the part above on purpose: if this part fails, run it again.)
create or replace function public.hl_file_mine(name text) returns boolean
language sql stable security definer set search_path = public as $$
  select my_household() is not null and (
    split_part(name, '/', 1) = my_household()::text
    or (array_length(string_to_array(name, '/'), 1) = 2 and exists (select 1 from households where id = my_household() and legacy_files))
  )
$$;
drop policy if exists hl_files_read on storage.objects;
create policy hl_files_read on storage.objects for select to authenticated
  using (bucket_id = 'files' and public.my_role() <> 'none' and public.hl_file_mine(name));
drop policy if exists hl_files_add on storage.objects;
create policy hl_files_add on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and public.my_role() in ('admin', 'editor') and split_part(name, '/', 1) = public.my_household()::text);
drop policy if exists hl_files_remove on storage.objects;
create policy hl_files_remove on storage.objects for delete to authenticated
  using (bucket_id = 'files' and public.my_role() in ('admin', 'editor') and public.hl_file_mine(name));

-- What is where now (shown after Run):
select h.name as household, h.join_code, (select count(*) from members m where m.household_id = h.id) as members,
  (select count(*) from objects o where o.household_id = h.id) as objects,
  (select count(*) from classes c where c.household_id = h.id) as classes,
  (select string_agg(module, ', ' order by module) from household_modules hm where hm.household_id = h.id) as modules
from households h order by h.created_at;
