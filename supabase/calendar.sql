-- Hearthlog on Supabase: the household's Google Calendar connection.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after docs.sql).
-- An admin connects one Google account for the whole household and picks which of its calendars to show
-- (its own, a shared Household or Family calendar, calendars other people shared with it). Every signed-in
-- member then sees them (the tablet too), and admins and editors can add events to them.
-- These tables are read and written only by the "gcal" edge function (service role).
-- Nobody signed in to the app can read them, so the Google keys never reach a browser.

create table if not exists gcal_connection (
  id            int primary key default 1 check (id = 1),   -- households.sql turns this into one row per household
  email         text,                                        -- the Google account that was connected
  refresh_token text not null,
  access_token  text,
  expires_at    timestamptz,
  connected_by  uuid references auth.users(id) on delete set null,
  connected_at  timestamptz not null default now(),
  calendars     jsonb not null default '[]'   -- which calendars Hearthlog shows: [{id, label, color, writeDefault}]
);
alter table gcal_connection add column if not exists calendars jsonb not null default '[]';

create table if not exists gcal_oauth_states (           -- short-lived: one row per "Connect" press
  state      text primary key,
  user_id    uuid not null,
  return_to  text not null,
  created_at timestamptz not null default now()
);

alter table gcal_connection enable row level security;
alter table gcal_oauth_states enable row level security;
-- no policies on purpose: only the edge function (service role) can use these tables
revoke all on gcal_connection from anon, authenticated;
revoke all on gcal_oauth_states from anon, authenticated;

-- newer Supabase projects do not give table permissions by default, not even to the server's own
-- role: the edge function (service_role) needs them to read members and keep the connection
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
