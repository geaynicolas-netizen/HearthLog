-- Hearthlog on Supabase (Postgres)
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Model: Object type -> Class -> Property (M-Files style). Values are stored per object and property.

create extension if not exists "pgcrypto";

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

-- ---------- structure ----------
create table if not exists object_types (
  id          uuid primary key default gen_random_uuid(),
  num         serial unique,               -- running ID 1, 2, 3 ...
  name        text not null,
  allow_files boolean not null default false,
  builtin     boolean not null default false,
  icon        text,
  created_at  timestamptz not null default now()
);

create table if not exists workflows (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  states      jsonb not null default '[]',  -- [{id, name}], transitions kept with the states
  created_at  timestamptz not null default now()
);

create table if not exists nacls (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  rules       jsonb not null default '[]',
  created_at  timestamptz not null default now()
);

create table if not exists modules (            -- professions (Cooking, Documentation ...)
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  focus       text default '',
  icon        text,
  required    boolean not null default false,
  sort        int not null default 0,
  settings    jsonb not null default '{}',
  created_at  timestamptz not null default now()
);

create table if not exists categories (          -- Knowledge page tree
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  parent_id   uuid references categories(id) on delete set null
);

create table if not exists classes (
  id             uuid primary key default gen_random_uuid(),
  num            serial unique,
  name           text not null,
  object_type_id uuid not null references object_types(id) on delete restrict,
  workflow_id    uuid references workflows(id) on delete set null,
  nacl_id        uuid references nacls(id) on delete set null,
  module_id      uuid references modules(id) on delete set null,
  category_id    uuid references categories(id) on delete set null,
  no_category    boolean not null default false,
  builtin        boolean not null default false,
  created_at     timestamptz not null default now()
);

create table if not exists value_lists (
  id          uuid primary key default gen_random_uuid(),
  name        text not null
);
create table if not exists value_list_items (
  id            uuid primary key default gen_random_uuid(),
  value_list_id uuid not null references value_lists(id) on delete cascade,
  name          text not null,
  sort          int not null default 0
);

create table if not exists properties (
  id            uuid primary key default gen_random_uuid(),
  num           serial unique,
  name          text not null,
  type          text not null check (type in ('text', 'number', 'date', 'check', 'list', 'object', 'checklist', 'files')),
  multi         boolean not null default false,
  value_list_id uuid references value_lists(id) on delete restrict,   -- for type list
  object_class  uuid references classes(id) on delete set null,       -- for type object
  builtin       boolean not null default false,
  created_at    timestamptz not null default now()
);

-- a property is shown on a class's metadata card only when it is linked here
create table if not exists class_properties (
  class_id    uuid not null references classes(id) on delete cascade,
  property_id uuid not null references properties(id) on delete cascade,
  required    boolean not null default false,
  hidden      boolean not null default false,
  sort        int not null default 0,
  primary key (class_id, property_id)
);

-- ---------- objects ----------
create sequence if not exists object_num_seq start 1;

create table if not exists objects (
  id          uuid primary key default gen_random_uuid(),
  num         int not null unique default nextval('object_num_seq'),   -- the 5-digit ID (shown as 00001)
  class_id    uuid references classes(id) on delete restrict,
  title       text not null default '',
  category_id uuid references categories(id) on delete set null,
  state_id    text,                                  -- workflow state
  created_at  timestamptz not null default now(),
  modified_at timestamptz not null default now(),
  created_by  uuid references objects(id) on delete set null,    -- the creator's Person object
  extra       jsonb not null default '{}'            -- page-specific data (recipe steps, journey link ...)
);
create index if not exists objects_class_idx on objects(class_id);
create index if not exists objects_title_idx on objects using gin (to_tsvector('simple', title));

-- one row per object and property; value is JSON so every property type fits
create table if not exists property_values (
  object_id   uuid not null references objects(id) on delete cascade,
  property_id uuid not null references properties(id) on delete cascade,
  value       jsonb,
  primary key (object_id, property_id)
);
create index if not exists pv_property_idx on property_values(property_id);

-- files attached to objects (the file itself lives in Supabase Storage, bucket "files")
create table if not exists files (
  id          uuid primary key default gen_random_uuid(),
  object_id   uuid not null references objects(id) on delete cascade,
  name        text not null,
  mime        text,
  size        bigint,
  path        text not null,
  created_at  timestamptz not null default now()
);

-- Date modified is stamped automatically
create or replace function touch_modified() returns trigger language plpgsql as $$
begin new.modified_at := now(); return new; end $$;
drop trigger if exists trg_objects_touch on objects;
create trigger trg_objects_touch before update on objects for each row execute function touch_modified();

-- ---------- personal data (Journey, settings, page assets) ----------
create table if not exists user_docs (
  user_id    uuid not null references auth.users(id) on delete cascade,
  doc        text not null,
  data       jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, doc)
);

-- ---------- access rules ----------
-- structure: everyone signed in can read, only admins change it
-- objects:   everyone signed in can read, admins and editors change them
-- personal:  only the owner
do $$
declare t text;
begin
  foreach t in array array['object_types','workflows','nacls','modules','categories','classes','value_lists','value_list_items','properties','class_properties'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists read_%1$s on %1$I', t);
    execute format('create policy read_%1$s on %1$I for select using (my_role() <> ''none'')', t);
    execute format('drop policy if exists write_%1$s on %1$I', t);
    execute format('create policy write_%1$s on %1$I for all using (my_role() = ''admin'') with check (my_role() = ''admin'')', t);
  end loop;
  foreach t in array array['objects','property_values','files'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists read_%1$s on %1$I', t);
    execute format('create policy read_%1$s on %1$I for select using (my_role() <> ''none'')', t);
    execute format('drop policy if exists write_%1$s on %1$I', t);
    execute format('create policy write_%1$s on %1$I for all using (my_role() in (''admin'',''editor'')) with check (my_role() in (''admin'',''editor''))', t);
  end loop;
end $$;

alter table members enable row level security;
drop policy if exists members_read on members;
create policy members_read on members for select using (auth.uid() is not null);
drop policy if exists members_self_insert on members;
create policy members_self_insert on members for insert with check (user_id = auth.uid());
drop policy if exists members_admin on members;
create policy members_admin on members for update using (my_role() = 'admin' or user_id = auth.uid())
  with check (my_role() = 'admin' or (user_id = auth.uid() and role = (select role from members where user_id = auth.uid())));

alter table user_docs enable row level security;
drop policy if exists user_docs_own on user_docs;
create policy user_docs_own on user_docs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- live updates for the tablet: stream changes of the shared tables
do $$
begin
  begin
    alter publication supabase_realtime add table objects, property_values, classes, properties, class_properties, object_types, value_lists, value_list_items, categories, modules;
  exception when others then null;
  end;
end $$;
