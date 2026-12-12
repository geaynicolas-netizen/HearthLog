-- Hearthlog on Supabase: removes two leftovers of the first setup that nothing uses.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run. Running it again is safe.
--   user_docs         an empty table from the first schema.sql (personal data is kept in docs)
--   touch_modified()  a helper of the old objects table, which phase2.sql replaced
-- It stops, changing nothing, if user_docs has any rows.

do $$
declare n bigint;
begin
  if to_regclass('public.user_docs') is not null then
    select count(*) into n from user_docs;
    if n > 0 then raise exception 'Table user_docs has % rows. Nothing was changed.', n; end if;
    drop table user_docs;
  end if;
end $$;
drop function if exists touch_modified();

-- what is left. Expected: categories, classes, collections, db_icons, docs, gcal_connection, gcal_oauth_states,
-- members, nacls, object_types, objects, properties, value_lists, workflows
select table_name from information_schema.tables where table_schema = 'public' order by 1;
