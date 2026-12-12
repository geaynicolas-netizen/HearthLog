-- Hearthlog: family members are Person objects with Family member = yes (no separate family list).
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after phase2.sql).
-- Running it again is safe: a Person that already has its household details is left alone.
--
-- It copies what the old family list kept about each member onto that member's Person object:
--   role and notes          -> the properties "Role in household" and "Notes"
--   colour, health notes .. -> kept on the object (data.fam), used by the Fellowship page
--   Family member           -> yes
-- The old family rows (objects with collection = 'family') stay as a safety copy; the app no longer reads them.

update objects p
set data = p.data
  || jsonb_build_object(
       'familyId', f.id,
       'fam', f.data - 'id' - 'personId' - 'name' - 'role' - 'notes' - 'birthday',
       'meta', coalesce(p.data->'meta', '{}'::jsonb)
               || jsonb_build_object('8569cb91-b131-41b5-9442-a2dc7d160f9e', true)                       -- Family member
               || jsonb_strip_nulls(jsonb_build_object(
                    'b7e2d4c3-5c6f-4d8b-8e9f-2a3b4c5d6e72', nullif(f.data->>'role', ''),                -- Role in household
                    'c8f3e5d4-6d7a-4e9c-9fa0-3b4c5d6e7f83', nullif(f.data->>'notes', '')))              -- Notes
     )
from objects f
where f.collection = 'family'
  and p.collection = 'knowledge'
  and p.id = f.data->>'personId'
  and not p.data ? 'fam';

-- Shown after Run: every old family member and the Person it now lives on
select f.data->>'name' as family_member,
       p.title as person_object,
       case when p.id is null then 'NOT FOUND: add this person again on the Fellowship page' else 'ok' end as result
from objects f
left join objects p on p.collection = 'knowledge' and p.id = f.data->>'personId'
where f.collection = 'family';
