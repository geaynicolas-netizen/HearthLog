-- Hearthlog: recipes are Recipe objects, kept with all other objects (no separate recipe list).
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after phase2.sql).
-- Running it again is safe: a recipe that is already a Recipe object is left alone.
--
-- Each recipe of the old list becomes a Recipe object; its fields become properties of the Recipe class:
--   category, difficulty  -> "Recipe category", "Difficulty" (choices from value lists of the same names)
--   time, servings        -> "Total time (minutes)", "Servings"
--   kid friendly          -> "Kid friendly"
--   ingredients, method   -> "Ingredients", "Method" (one per line)
-- The app makes these properties itself the next time it opens. It also gives the new objects their ID numbers.
-- The old recipe rows (objects with collection = 'recipes') stay as a safety copy; the app no longer reads them.

insert into objects (collection, grp, id, sort, data)
select 'knowledge', '', r.nid,
  coalesce((select max(sort) from objects where collection = 'knowledge'), 0) + row_number() over (order by r.data->>'name'),
  jsonb_build_object(
    'id', r.nid,
    'recipeId', r.id,                                                                                   -- the old recipe, so it is moved only once
    'name', coalesce(r.data->>'name', 'Recipe'),
    'cls', 'ea688e77-82eb-45bb-b304-eea4c678c5eb',                                                      -- class Recipe
    'created', coalesce(r.data->>'created', to_char(now(), 'YYYY-MM-DD')),
    'createdBy', coalesce(r.data->>'createdBy', ''),
    'meta', jsonb_strip_nulls(jsonb_build_object(
      'b6b3ea19-f12e-4b80-8233-089c9e5219f0', case r.data->>'cat'                                        -- Recipe category
        when 'Breakfast' then '5576fd7b-89ee-44dc-95f9-ad737ff5501a' when 'Dinner' then 'c53ccf07-0936-4808-9366-7616e4d7ac5f'
        when 'Soup' then 'eae9312b-b77f-43bd-a53e-86e6be303534' when 'Baking' then 'cfdc1a6c-3807-42c6-8966-a87397a8e2a5' end,
      'a87b7ed2-7d8f-41f5-87ef-1ab654b0dfec', nullif(r.data->>'time', ''),                               -- Total time (minutes)
      '6398d011-559f-4b26-b7c5-4371604669ab', case r.data->>'level'                                      -- Difficulty
        when 'Easy' then '6063c162-e9ce-42a6-970b-f35c93c544c1' when 'Medium' then '41f3369b-e54b-4be6-abdf-1c3e2e980486'
        when 'Hard' then 'f2a53d29-bb21-408a-91a2-652082f198c5' end,
      '295c7343-903e-4db4-8340-b9e0e5feba70', coalesce(r.data->'kids' = 'true'::jsonb, false),          -- Kid friendly
      '1754bc40-6e43-420c-92f6-1ea5527dd7c5', coalesce(nullif(r.data->>'base', ''), '4'),                -- Servings
      '74e82330-b10e-4799-809c-9191d7ec993a', (select string_agg(concat_ws(' ', nullif(e->>0, ''), nullif(e->>1, ''), e->>2), E'\n' order by n)
        from jsonb_array_elements(case when jsonb_typeof(r.data->'ing') = 'array' then r.data->'ing' else '[]'::jsonb end) with ordinality as x(e, n)),   -- Ingredients
      '40903f7b-59b3-4358-bdb0-f5980d980b86', (select string_agg(s #>> '{}', E'\n' order by n)
        from jsonb_array_elements(case when jsonb_typeof(r.data->'steps') = 'array' then r.data->'steps' else '[]'::jsonb end) with ordinality as y(s, n))  -- Method
    ))
  )
from (select o.*, case when o.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then o.id else gen_random_uuid()::text end as nid
      from objects o where o.collection = 'recipes') r
where not exists (select 1 from objects k where k.collection = 'knowledge' and (k.id = r.id or k.data->>'recipeId' = r.id));

-- check: every old recipe should say "ok"
select r.data->>'name' as recipe,
       case when exists (select 1 from objects k where k.collection = 'knowledge' and (k.id = r.id or k.data->>'recipeId' = r.id)) then 'ok' else 'NOT MOVED' end as result
from objects r
where r.collection = 'recipes'
order by 1;
