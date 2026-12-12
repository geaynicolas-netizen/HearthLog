-- Hearthlog on Supabase: each person's own Google Calendar, next to the household calendar.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run (after households.sql).
-- Running it again is safe.
--
-- Anyone with access can press "Show my Google Calendar" on the Calendar page and connect their own Google account.
-- Their calendars then show only to them, on top of the household calendar everyone sees.
-- Like the household connection, these keys are read and written only by the "gcal" edge function:
-- nobody signed in to the app can read this table, so the Google keys never reach a browser.

create table if not exists gcal_personal (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  email         text,                                 -- the Google account that was connected
  refresh_token text not null,
  access_token  text,
  expires_at    timestamptz,
  connected_at  timestamptz not null default now(),
  calendars     jsonb not null default '[]'           -- the calendars shown: [{id, label, color}]
);
alter table gcal_personal enable row level security;
-- no policies on purpose: only the edge function (service role) can use this table
revoke all on gcal_personal from anon, authenticated;
grant select, insert, update, delete on gcal_personal to service_role;

-- a "Connect" press is either for the household or for the person's own calendar
alter table gcal_oauth_states add column if not exists kind text not null default 'household';
