-- Hearthlog on Supabase, phase 2: one row per object type, class, property ... and one row per object.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after docs.sql and calendar.sql).
-- Running it again is safe: it creates nothing twice and copies nothing twice.
--
-- What it does:
--   1. Removes the unused, EMPTY tables from schema.sql (it stops, changing nothing, if any of them has rows).
--   2. Creates the phase 2 tables. Each row keeps the whole record as the app saved it (column data), so
--      nothing is lost; the main fields (name, ID, class, category, created ...) are shown as their own
--      columns, so the tables can be read and filtered in Supabase's Table Editor.
--   3. Copies the shared structure and objects from the docs table into these tables, once.
--      The docs rows stay as they were, as a safety copy; the app stops writing them.
--   4. Sets up file storage (bucket "files") for files attached to objects.
-- Personal data (each person's journey, notes, settings) stays in docs: only its owner reads it.

begin;

-- Stop if households.sql has already run: this file would open every household's data to everyone.
do $$ begin
  if to_regclass('public.households') is not null then
    raise exception 'households.sql has already run: this file must not run again (it would undo the separation of households). Nothing was changed.';
  end if;
end $$;

-- ---------- 1. the unused tables from schema.sql ----------
do $$
declare t text; n bigint;
begin
  foreach t in array array['property_values','files','objects','class_properties','properties','value_list_items',
                           'value_lists','classes','categories','modules','nacls','workflows','object_types'] loop
    if to_regclass('public.' || t) is not null then
      -- a phase 2 table (created by this file before) has the column "data": leave it
      if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'data') then continue; end if;
      execute format('select count(*) from %I', t) into n;
      if n > 0 then raise exception 'Table % has % rows. Nothing was changed. Send this message to whoever set up Hearthlog.', t, n; end if;
      execute format('drop table %I cascade', t);
    end if;
  end loop;
end $$;
drop sequence if exists object_num_seq;

-- ---------- 2. phase 2 tables ----------
-- which documents exist (and the few values that are not a list, such as the next object ID)
create table if not exists collections (
  path       text primary key,                 -- structure/classes, objects/knowledge ...
  extra      jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

-- a whole number from a JSON value, or nothing (never an error)
create or replace function hl_int(v text) returns int language sql immutable as $$
  select case when v ~ '^[0-9]{1,9}$' then v::int end
$$;

-- structure: one table per list, one row per entry
do $$
declare t text;
begin
  foreach t in array array['object_types','classes','properties','value_lists','workflows','nacls','db_icons'] loop
    execute format($f$
      create table if not exists %I (
        id         text primary key,
        sort       int not null default 0,                  -- position in the app's list
        data       jsonb not null,                          -- the whole entry, as the app keeps it
        name       text generated always as (data->>'name') stored,
        num        int generated always as (hl_int(data->>'num')) stored,
        updated_at timestamptz not null default now(),
        updated_by uuid default auth.uid()
      )$f$, t);
  end loop;
end $$;
alter table classes add column if not exists object_type text generated always as (data->>'ot') stored;
alter table classes add column if not exists workflow text generated always as (data->>'wf') stored;
alter table properties add column if not exists type text generated always as (data->>'type') stored;

-- Knowledge categories
create table if not exists categories (
  id         text primary key,
  sort       int not null default 0,
  data       jsonb not null,
  name       text generated always as (data->>'name') stored,
  parent     text generated always as (data->>'parent') stored,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

-- objects: one row per object. collection says which list it belongs to in the app
-- (knowledge, family, recipes, garage, avatars, fish, contacts); grp is the profession for fish and contacts.
create table if not exists objects (
  collection text not null,
  grp        text not null default '',
  id         text not null,
  sort       int not null default 0,
  data       jsonb not null,
  num        int generated always as (hl_int(data->>'num')) stored,      -- the ID, shown as 00001
  title      text generated always as (coalesce(data->>'name', data->>'title', '')) stored,
  class      text generated always as (data->>'cls') stored,
  category   text generated always as (data->>'category') stored,
  created    text generated always as (data->>'created') stored,
  created_by text generated always as (data->>'createdBy') stored,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (collection, grp, id)
);
create index if not exists objects_class_idx on objects (class);
create index if not exists objects_num_idx on objects (num);

-- Date modified and who changed it are stamped by the database
create or replace function hl_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['collections','object_types','classes','properties','value_lists','workflows','nacls','db_icons','categories','objects'] loop
    execute format('drop trigger if exists trg_%1$s_touch on %1$I', t);
    execute format('create trigger trg_%1$s_touch before insert or update on %1$I for each row execute function hl_touch()', t);
  end loop;
end $$;

-- ---------- access ----------
-- everyone with access reads; admins change the structure; admins and editors change objects
do $$
declare t text;
begin
  foreach t in array array['object_types','classes','properties','value_lists','workflows','nacls','db_icons'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %1$s_read on %1$I', t);
    execute format('create policy %1$s_read on %1$I for select using (my_role() <> ''none'')', t);
    execute format('drop policy if exists %1$s_write on %1$I', t);
    execute format('create policy %1$s_write on %1$I for all using (my_role() = ''admin'') with check (my_role() = ''admin'')', t);
  end loop;
  foreach t in array array['categories','objects'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %1$s_read on %1$I', t);
    execute format('create policy %1$s_read on %1$I for select using (my_role() <> ''none'')', t);
    execute format('drop policy if exists %1$s_write on %1$I', t);
    execute format('create policy %1$s_write on %1$I for all using (my_role() in (''admin'', ''editor'')) with check (my_role() in (''admin'', ''editor''))', t);
  end loop;
end $$;
alter table collections enable row level security;
drop policy if exists collections_read on collections;
create policy collections_read on collections for select using (my_role() <> 'none');
drop policy if exists collections_write on collections;
create policy collections_write on collections for all
  using ((path like 'structure/%' and my_role() = 'admin') or (path like 'objects/%' and my_role() in ('admin', 'editor')))
  with check ((path like 'structure/%' and my_role() = 'admin') or (path like 'objects/%' and my_role() in ('admin', 'editor')));

grant select, insert, update, delete on collections, object_types, classes, properties, value_lists, workflows, nacls, db_icons, categories, objects to authenticated, service_role;

-- ---------- 3. copy from docs, once ----------
-- structure/<key> = {list: [...]}
do $$
declare k text; t text;
begin
  foreach k in array array['objtypes','classes','properties','valuelists','workflows','nacls','dbicons'] loop
    t := case k when 'objtypes' then 'object_types' when 'valuelists' then 'value_lists' when 'dbicons' then 'db_icons' else k end;
    if exists (select 1 from collections where path = 'structure/' || k) then continue; end if;   -- copied before
    if not exists (select 1 from docs where path = 'structure/' || k) then continue; end if;
    execute format($f$
      insert into %I (id, sort, data)
      select e->>'id', (n - 1)::int, e
      from docs d, jsonb_array_elements(coalesce(d.data->'list', '[]')) with ordinality as x(e, n)
      where d.path = %L and e ? 'id'
      on conflict (id) do nothing$f$, t, 'structure/' || k);
    insert into collections (path) values ('structure/' || k);
  end loop;
end $$;

-- objects/<name> = {v: "<the list as JSON text>"}
do $$
declare v jsonb; nm text;
begin
  -- Knowledge: {cats: [...], items: [...], numSeq: n}
  if not exists (select 1 from collections where path = 'objects/knowledge') then
    select (data->>'v')::jsonb into v from docs where path = 'objects/knowledge';
    if v is not null then
      insert into categories (id, sort, data)
        select e->>'id', (n - 1)::int, e from jsonb_array_elements(coalesce(v->'cats', '[]')) with ordinality as x(e, n)
        where e ? 'id' on conflict (id) do nothing;
      insert into objects (collection, grp, id, sort, data)
        select 'knowledge', '', e->>'id', (n - 1)::int, e from jsonb_array_elements(coalesce(v->'items', '[]')) with ordinality as x(e, n)
        where e ? 'id' on conflict do nothing;
      insert into collections (path, extra) values ('objects/knowledge', case when v ? 'numSeq' then jsonb_build_object('numSeq', v->'numSeq') else '{}' end);
    end if;
  end if;
  -- simple lists
  foreach nm in array array['family','avatars','garage','recipes'] loop
    if exists (select 1 from collections where path = 'objects/' || nm) then continue; end if;
    select (data->>'v')::jsonb into v from docs where path = 'objects/' || nm;
    if v is null then continue; end if;
    insert into objects (collection, grp, id, sort, data)
      select nm, '', e->>'id', (n - 1)::int, e from jsonb_array_elements(case when jsonb_typeof(v) = 'array' then v else '[]' end) with ordinality as x(e, n)
      where e ? 'id' on conflict do nothing;
    insert into collections (path) values ('objects/' || nm);
  end loop;
  -- lists per profession: {<profession id>: [...]}
  foreach nm in array array['fish','contacts'] loop
    if exists (select 1 from collections where path = 'objects/' || nm) then continue; end if;
    select (data->>'v')::jsonb into v from docs where path = 'objects/' || nm;
    if v is null then continue; end if;
    insert into objects (collection, grp, id, sort, data)
      select nm, g.key, e->>'id', (n - 1)::int, e
      from jsonb_each(case when jsonb_typeof(v) = 'object' then v else '{}' end) as g,
           jsonb_array_elements(case when jsonb_typeof(g.value) = 'array' then g.value else '[]' end) with ordinality as x(e, n)
      where e ? 'id' on conflict do nothing;
    insert into collections (path) values ('objects/' || nm);
  end loop;
end $$;

-- check: every entry of the docs was copied (otherwise nothing at all is changed)
do $$
declare v jsonb; nm text; src int; dst int; k text; t text;
begin
  foreach k in array array['objtypes','classes','properties','valuelists','workflows','nacls','dbicons'] loop
    t := case k when 'objtypes' then 'object_types' when 'valuelists' then 'value_lists' when 'dbicons' then 'db_icons' else k end;
    select count(distinct e->>'id') into src from docs d, jsonb_array_elements(coalesce(d.data->'list', '[]')) e where d.path = 'structure/' || k;
    execute format('select count(*) from %I', t) into dst;
    if dst < src then raise exception 'Only % of % entries of structure/% were copied. Nothing was changed.', dst, src, k; end if;
  end loop;
  select (data->>'v')::jsonb into v from docs where path = 'objects/knowledge';
  if v is not null then
    select count(distinct e->>'id') into src from jsonb_array_elements(coalesce(v->'items', '[]')) e;
    select count(*) into dst from objects where collection = 'knowledge';
    if dst < src then raise exception 'Only % of % Knowledge objects were copied. Nothing was changed.', dst, src; end if;
    if exists (select 1 from jsonb_array_elements(coalesce(v->'items', '[]')) e where not e ? 'id') then raise exception 'A Knowledge object has no id. Nothing was changed.'; end if;
  end if;
  foreach nm in array array['family','avatars','garage','recipes','fish','contacts'] loop
    select (data->>'v')::jsonb into v from docs where path = 'objects/' || nm;
    if v is null then continue; end if;
    if jsonb_typeof(v) = 'array' then
      select count(distinct e->>'id') into src from jsonb_array_elements(v) e;
    elsif jsonb_typeof(v) = 'object' then
      select count(*) into src from (select distinct g.key, e->>'id' from jsonb_each(v) g, jsonb_array_elements(case when jsonb_typeof(g.value) = 'array' then g.value else '[]' end) e) x;
    else src := 0; end if;
    select count(*) into dst from objects where collection = nm;
    if dst < src then raise exception 'Only % of % entries of objects/% were copied. Nothing was changed.', dst, src, nm; end if;
  end loop;
end $$;

-- the app no longer writes structure and objects to docs: an old, still open page gets "Could not save"
-- instead of saving where nobody reads it any more
drop policy if exists docs_insert on docs;
create policy docs_insert on docs for insert with check (
  (path like 'calendars/%' and split_part(path, '/', 2) = auth.uid()::text and my_role() <> 'none')
  or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
);
drop policy if exists docs_update on docs;
create policy docs_update on docs for update using (
  (path like 'calendars/%' and split_part(path, '/', 2) = auth.uid()::text and my_role() <> 'none')
  or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
) with check (
  (path like 'calendars/%' and split_part(path, '/', 2) = auth.uid()::text and my_role() <> 'none')
  or (path like 'data/users/%' and split_part(path, '/', 3) = auth.uid()::text and my_role() <> 'none')
);

-- live updates
do $$
declare t text;
begin
  foreach t in array array['collections','object_types','classes','properties','value_lists','workflows','nacls','db_icons','categories','objects'] loop
    begin execute format('alter publication supabase_realtime add table %I', t); exception when others then null; end;
  end loop;
end $$;

commit;

-- ---------- 4. files attached to objects (Supabase Storage, private bucket "files") ----------
-- (after the move on purpose: if this part fails, the move above is still done; run this part again)
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 20971520)          -- 20 MB per file
on conflict (id) do nothing;
drop policy if exists hl_files_read on storage.objects;
create policy hl_files_read on storage.objects for select to authenticated using (bucket_id = 'files' and public.my_role() <> 'none');
drop policy if exists hl_files_add on storage.objects;
create policy hl_files_add on storage.objects for insert to authenticated with check (bucket_id = 'files' and public.my_role() in ('admin', 'editor'));
drop policy if exists hl_files_remove on storage.objects;
create policy hl_files_remove on storage.objects for delete to authenticated using (bucket_id = 'files' and public.my_role() in ('admin', 'editor'));

-- What was copied (shown after Run):
select 'objects' as what, collection as part, count(*) as rows from objects group by collection
union all select 'categories', '', count(*) from categories
union all select 'classes', '', count(*) from classes
union all select 'object types', '', count(*) from object_types
union all select 'properties', '', count(*) from properties
order by 1, 2;
