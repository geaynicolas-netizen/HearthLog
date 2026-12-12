-- Hearthlog: household admins may turn their household's modules on and off.
-- Run once in the Supabase SQL Editor, after households.sql. Safe to run again.
--
-- Before: only system admins (admin page, Households) chose a household's modules.
-- After:  a household's admins can also do it, for their own household only, from Settings, Professions
--         (the switch next to each module). System admins keep their rights. Contacts and Documentation
--         (System modules) are always on in the app whatever this table says.

drop policy if exists household_modules_admin on household_modules;
create policy household_modules_admin on household_modules for all
  using (household_id = my_household() and my_role() = 'admin')
  with check (household_id = my_household() and my_role() = 'admin');

select 'household admins can now turn modules on and off' as done;
