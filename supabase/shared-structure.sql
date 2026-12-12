-- Hearthlog on Supabase: one shared structure for every household, changed only by system admins.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after households.sql).
-- Running it again is safe: it copies nothing twice and deletes nothing.
--
-- What it does:
--   1. A hidden "shared structure" holder (a households row with a fixed id, no people, no join code anyone can use).
--   2. The first household's object types, classes, properties, value lists, workflows, NACLs and icons are copied
--      to the holder: from now on every household uses that one structure. The household's own copies stay as a
--      safety copy and are no longer read.
--   3. A class now belongs to a module (cooking, fishing ...) instead of to someone's profession.
--   4. Access: everyone with a role in a household reads the shared structure; only system admins change it
--      (on the system admin page, Structure). Household admins no longer change the structure.
--   5. The look (icons and colours) is shared too, changed on the system admin page, Page Assets. It starts as the
--      icons and colours the first household's admins chose (each key from whoever changed it last).

begin;

-- ---------- 1. the holder ----------
alter table households add column if not exists shared_structure boolean not null default false;
create or replace function hl_shared() returns uuid language sql immutable as $$ select '00000000-0000-4000-8000-000000000000'::uuid $$;
grant execute on function hl_shared() to authenticated, service_role;
insert into households (id, name, join_code, shared_structure)
  values (hl_shared(), 'Shared structure', 'SHARED-STRUCTURE', true)   -- a code request_join can never match (it has a dash)
  on conflict (id) do update set shared_structure = true;

-- nobody can join it
create or replace function request_join(code text) returns text
language plpgsql security definer set search_path = public as $$
declare h households;
begin
  select * into h from households where not shared_structure and join_code = upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g'));
  if h.id is null then raise exception 'no_such_code' using hint = 'No household has this code. Check it with the household''s admin.'; end if;
  perform hl_free_for_new_household();
  insert into members (user_id, name, role, household_id) values (auth.uid(), hl_my_name(), 'pending', h.id);
  return h.name;
end $$;
revoke all on function request_join(text) from public, anon;
grant execute on function request_join(text) to authenticated;

-- system admins see every household except the holder (it is not a household)
drop policy if exists households_read on households;
create policy households_read on households for select using (id = my_household() or (is_system_admin() and not shared_structure));

-- ---------- 2. copy the first household's structure (only into an empty holder) ----------
do $$
declare t text; src uuid; n int;
begin
  select id into src from households where legacy_files and not shared_structure order by created_at limit 1;
  if src is null then select id into src from households where not shared_structure order by created_at limit 1; end if;
  if src is null then return; end if;   -- a new setup: the structure is made the first time a system admin opens Database
  foreach t in array array['object_types','classes','properties','value_lists','workflows','nacls','db_icons'] loop
    execute format('select count(*) from %I where household_id = $1', t) into n using hl_shared();
    if n > 0 then continue; end if;
    execute format('insert into %1$I (household_id, id, sort, data) select $1, id, sort, data from %1$I where household_id = $2', t) using hl_shared(), src;
  end loop;
  insert into collections (household_id, path, extra)
    select hl_shared(), path, extra from collections where household_id = src and path like 'structure/%'
    on conflict do nothing;
end $$;

-- ---------- 3. a class belongs to a module, not to a profession ----------
-- (professions are each person's own; the module they show is the same everywhere). The module keys are the
-- folders in modules/ when this was written.
create or replace function hl_try_jsonb(s text) returns jsonb language plpgsql immutable as $$
begin return s::jsonb; exception when others then return null; end $$;
with prof as (
  select distinct on (p->>'id') p->>'id' as pid, p->>'module' as mkey
  from docs d, jsonb_array_elements(case when jsonb_typeof(hl_try_jsonb(d.data->>'v')) = 'array' then hl_try_jsonb(d.data->>'v') else '[]'::jsonb end) p
  where d.path like 'data/users/%/professions-v1' and p->>'module' = any(array['banking','contacts','cooking','documentation','fishing','health','housing','school','tailoring','vehicles'])
)
update classes c set data = case
    when pr.mkey is not null then jsonb_set(c.data - 'moduleName', '{module}', to_jsonb(pr.mkey))
    when lower(coalesce(c.data->>'moduleName', '')) = any(array['banking','contacts','cooking','documentation','fishing','health','housing','school','tailoring','vehicles']) then jsonb_set(c.data - 'moduleName', '{module}', to_jsonb(lower(c.data->>'moduleName')))
    else c.data - 'module' - 'moduleName' end
  from classes c2 left join prof pr on pr.pid = c2.data->>'module'
  where c.household_id = hl_shared() and c2.household_id = c.household_id and c2.id = c.id
    and coalesce(c.data->>'module', '') <> '' and not (c.data->>'module' = any(array['banking','contacts','cooking','documentation','fishing','health','housing','school','tailoring','vehicles']));

-- ---------- 5. the shared look: icons and colours (only when there is none yet) ----------
do $$
declare src uuid; look jsonb := '{}'; k text; f text; v jsonb;
begin
  if exists (select 1 from collections where household_id = hl_shared() and path = 'structure/look') then return; end if;
  select id into src from households where legacy_files and not shared_structure order by created_at limit 1;
  if src is null then return; end if;
  foreach k in array array['colours:colours-v1', 'buttons:buttoncolours-v1', 'icons:icons-v1', 'iconsRemoved:icons-removed-v1'] loop
    f := split_part(k, ':', 2);
    select hl_try_jsonb(d.data->>'v') into v from docs d join members m on d.path = 'data/users/' || m.user_id || '/' || f
      where m.household_id = src and m.role = 'admin' and hl_try_jsonb(d.data->>'v') is not null
      order by d.updated_at desc limit 1;
    if v is not null then look := look || jsonb_build_object(split_part(k, ':', 1), v); end if;
  end loop;
  insert into collections (household_id, path, extra) values (hl_shared(), 'structure/look', look) on conflict do nothing;
end $$;

-- ---------- 4. access ----------
-- the structure: everyone with a role reads the shared copy (and their household's old copy); only system admins change it
do $$
declare t text;
begin
  foreach t in array array['object_types','classes','properties','value_lists','workflows','nacls','db_icons'] loop
    execute format('drop policy if exists %1$s_read on %1$I', t);
    execute format('create policy %1$s_read on %1$I for select using ((household_id = hl_shared() and (my_role() <> ''none'' or is_system_admin())) or (household_id = my_household() and my_role() <> ''none''))', t);
    execute format('drop policy if exists %1$s_write on %1$I', t);
    execute format('create policy %1$s_write on %1$I for all using (household_id = hl_shared() and is_system_admin()) with check (household_id = hl_shared() and is_system_admin())', t);
  end loop;
end $$;
drop policy if exists collections_read on collections;
create policy collections_read on collections for select using (
  (household_id = my_household() and my_role() <> 'none')
  or (household_id = hl_shared() and path like 'structure/%' and (my_role() <> 'none' or is_system_admin()))
);
drop policy if exists collections_write on collections;
create policy collections_write on collections for all
  using ((household_id = my_household() and path like 'objects/%' and my_role() in ('admin', 'editor'))
      or (household_id = hl_shared() and path like 'structure/%' and is_system_admin()))
  with check ((household_id = my_household() and path like 'objects/%' and my_role() in ('admin', 'editor'))
      or (household_id = hl_shared() and path like 'structure/%' and is_system_admin()));

commit;

-- What is shared now (shown after Run):
select (select count(*) from object_types where household_id = hl_shared()) as object_types,
  (select count(*) from classes where household_id = hl_shared()) as classes,
  (select count(*) from properties where household_id = hl_shared()) as properties,
  (select count(*) from value_lists where household_id = hl_shared()) as value_lists,
  (select count(*) from workflows where household_id = hl_shared()) as workflows,
  (select string_agg(distinct data->>'module', ', ') from classes where household_id = hl_shared()) as class_modules;
