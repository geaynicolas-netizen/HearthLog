-- Hearthlog on Supabase: what the system admin page (admin.html) needs beyond households.sql.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after households.sql). Running it again is safe.
--
-- System admins already see every household, its members (name, role) and its modules, and can rename a
-- household and turn its modules on or off (households.sql). They do not see what is inside a household.
-- This adds the email address of each member, so a system admin can tell who an account is. Only system admins
-- get an answer; for everyone else it returns nothing.

create or replace function admin_member_emails() returns table (user_id uuid, email text)
language sql stable security definer set search_path = public as $$
  select m.user_id, u.email::text
  from members m join auth.users u on u.id = m.user_id
  where is_system_admin()
$$;
revoke all on function admin_member_emails() from public, anon;
grant execute on function admin_member_emails() to authenticated;
