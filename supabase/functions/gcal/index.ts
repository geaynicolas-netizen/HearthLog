// Hearthlog: Google Calendar for the Supabase version.
// One Google account is connected for each household by one of its admins (table gcal_connection, one row per
// household). The Google keys stay here, in the database, and never reach a browser.
//
// Setup (see README.md, "Google Calendar"):
//   secrets GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (from Google Cloud, an OAuth client of type "Web application")
//   in Google Cloud, Authorized redirect URI:  https://<project>.supabase.co/functions/v1/gcal
//   deploy this function with "Verify JWT" switched OFF: Google's redirect back here carries no Supabase sign-in,
//   so the function checks the sign-in itself for every other call.
//
// Calls (POST, JSON body {action, ...}, with the signed-in person's Authorization header):
//   status                      -> {connected, email, canManage, calendars}   calendars = the household's choice
//   connect {returnTo}          -> {url}            admins: the Google page to open
//   calendars                   -> {items}          admins: every calendar the connected account can see
//   setCalendars {calendars}    -> {calendars}      admins: [{id, label, color, writeDefault}] to show
//   list {timeMin, timeMax, orderBy?, maxResults?, eventTypes?} -> {items}   events of the chosen calendars,
//                                                   each with calendarId; free/busy-only calendars give "Busy" blocks
//   create {event, calendarId?} -> {event}          admins and editors
//   disconnect                  -> {ok}             admins
// GET ?code=..&state=..  is where Google sends the admin back after "Allow".

import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID') || '';
const CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET') || '';
const SELF = SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/gcal';
// events: read and add events; readonly: see the list of calendars and free/busy of calendars shared that way
const SCOPE = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly';
const BASE = 'https://www.googleapis.com/calendar/v3';
const API = BASE + '/calendars/primary';

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class Fail extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}

// ---------- who is asking ----------
async function caller(req: Request) {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) throw new Fail('not_signed_in', 'Sign in to Hearthlog first.', 401);
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) throw new Fail('not_signed_in', 'Sign in to Hearthlog first.', 401);
  const { data: m, error: me } = await db.from('members').select('role,household_id').eq('user_id', data.user.id).maybeSingle();
  if (me) throw new Fail('server_error', 'The calendar server cannot read the members table (' + me.message + '). Run supabase/calendar.sql again.', 500);
  const role = m && m.role !== 'pending' ? m.role : 'none';
  if (role === 'none' || !m.household_id) throw new Fail('no_access', 'You do not have access to this household yet.', 403);
  // every household has its own connection: hh says whose
  return { id: data.user.id, role: role as string, hh: m.household_id as string };
}
type Who = { id: string; role: string; hh: string };

// ---------- Google keys ----------
async function token(hh: string): Promise<string> {
  const { data: c } = await db.from('gcal_connection').select('*').eq('household_id', hh).maybeSingle();
  if (!c || !c.refresh_token) throw new Fail(c ? 'needs_reauth' : 'server_not_connected', c ? 'Google Calendar needs to be connected again.' : 'Google Calendar is not connected yet.', 409);
  if (c.access_token && c.expires_at && new Date(c.expires_at).getTime() > Date.now() + 60_000) return c.access_token;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, refresh_token: c.refresh_token, grant_type: 'refresh_token' }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) {
    if (t.error === 'invalid_grant') {
      // the Google account took the access back (or the password changed): forget the keys, keep the calendar choice
      await db.from('gcal_connection').update({ refresh_token: '', access_token: null, expires_at: null }).eq('household_id', hh);
      throw new Fail('needs_reauth', 'Google Calendar needs to be connected again.', 409);
    }
    throw new Fail('upstream_error', 'Google did not answer. Try again in a moment.', 502);
  }
  const expires = new Date(Date.now() + (t.expires_in || 3600) * 1000).toISOString();
  await db.from('gcal_connection').update({ access_token: t.access_token, expires_at: expires }).eq('household_id', hh);
  return t.access_token;
}

async function google(hh: string, path: string, init: RequestInit = {}) {
  const r = await fetch((path.startsWith('http') ? '' : API) + path, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + (await token(hh)), 'Content-Type': 'application/json' } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fail('upstream_error', (body.error && body.error.message) || 'Google Calendar refused that.', 502);
  return body;
}

// ---------- the calls ----------
type Cal = { id: string; label: string; color: string; writeDefault?: boolean; busyOnly?: boolean };
async function chosen(hh: string): Promise<Cal[]> {
  const { data: c } = await db.from('gcal_connection').select('calendars').eq('household_id', hh).maybeSingle();
  const list = c && Array.isArray(c.calendars) ? c.calendars : [];
  return list.length ? list : [{ id: 'primary', label: 'Calendar', color: '', writeDefault: true }];
}

async function status(who: Who) {
  const { data: c } = await db.from('gcal_connection').select('email,refresh_token,calendars').eq('household_id', who.hh).maybeSingle();
  return {
    connected: !!(c && c.refresh_token), email: c ? c.email : '', canManage: who.role === 'admin',
    configured: !!(CLIENT_ID && CLIENT_SECRET), calendars: c ? await chosen(who.hh) : [],
  };
}

async function calendars(who: Who) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can choose the calendars.', 403);
  const r = await google(who.hh, BASE + '/users/me/calendarList?maxResults=250');
  return {
    items: (r.items || []).map((c: Record<string, unknown>) => ({
      id: c.id, name: c.summaryOverride || c.summary, primary: !!c.primary, accessRole: c.accessRole, color: c.backgroundColor || '',
    })),
  };
}

async function setCalendars(who: Who, list: unknown) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can choose the calendars.', 403);
  if (!Array.isArray(list)) throw new Fail('bad_request', 'No calendars given.');
  const clean: Cal[] = list.slice(0, 20).filter((c) => c && typeof c.id === 'string' && c.id).map((c) => ({
    id: c.id, label: String(c.label || '').slice(0, 40) || 'Calendar',
    color: /^#[0-9a-f]{6}$/i.test(String(c.color || '')) ? c.color : '', writeDefault: !!c.writeDefault && !c.busyOnly,
    busyOnly: !!c.busyOnly,   // shared with the household account as "See only free/busy"
  }));
  if (clean.length && !clean.some((c) => c.writeDefault)) { const w = clean.find((c) => !c.busyOnly); if (w) w.writeDefault = true; }
  const { error } = await db.from('gcal_connection').update({ calendars: clean }).eq('household_id', who.hh);
  if (error) throw new Fail('server_error', error.message, 500);
  return { calendars: clean };
}

async function connect(who: Who, returnTo: string) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can connect Google Calendar.', 403);
  if (!CLIENT_ID || !CLIENT_SECRET) throw new Fail('not_configured', 'Google Calendar is not set up on the server yet (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).', 500);
  let back: URL;
  try { back = new URL(returnTo); } catch { throw new Fail('bad_request', 'Missing return address.'); }
  if (back.protocol !== 'https:' && back.hostname !== 'localhost' && back.hostname !== '127.0.0.1') throw new Fail('bad_request', 'The return address must use https.');
  // forget presses that were never finished
  await db.from('gcal_oauth_states').delete().lt('created_at', new Date(Date.now() - 3600_000).toISOString());
  const state = crypto.randomUUID();
  await db.from('gcal_oauth_states').insert({ state, user_id: who.id, household_id: who.hh, return_to: back.toString() });
  const q = new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: SELF, response_type: 'code', scope: SCOPE,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state,
  });
  return { url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q };
}

async function list(who: Who, b: Record<string, unknown>) {
  const timeMin = String(b.timeMin || ''), timeMax = String(b.timeMax || '');
  const types = Array.isArray(b.eventTypes) ? b.eventTypes.map(String) : [];
  const q = new URLSearchParams({ singleEvents: 'true', timeMin, timeMax });
  if (b.orderBy === 'startTime') q.set('orderBy', 'startTime');
  q.set('maxResults', String(Math.min(Math.max(Number(b.maxResults) || 250, 1), 2500)));
  for (const t of types) q.append('eventTypes', t);
  const cals = await chosen(who.hh);
  const busy: Cal[] = [];
  const items: Record<string, unknown>[] = [], failed: string[] = [];
  await Promise.all(cals.map(async (c) => {
    if (types.length && c.busyOnly) return;   // birthday lists: nothing to learn from busy times
    try {
      const r = await google(who.hh, BASE + '/calendars/' + encodeURIComponent(c.id) + '/events?' + q);
      (r.items || []).forEach((e: Record<string, unknown>) => items.push(
        c.busyOnly ? { id: e.id, summary: 'Busy', start: e.start, end: e.end, eventType: 'default', calendarId: c.id, busyOnly: true } : { ...e, calendarId: c.id },
      ));
    } catch (e) {
      if (!(e instanceof Fail) || e.code !== 'upstream_error') throw e;   // not connected, keys gone ...
      busy.push(c);   // shared as "free/busy only": events cannot be read, the busy times can
    }
  }));
  // free/busy-only calendars show as "Busy" blocks (not for birthday lists)
  if (busy.length && !types.length) {
    try {
      const fb = await google(who.hh, BASE + '/freeBusy', { method: 'POST', body: JSON.stringify({ timeMin, timeMax, items: busy.map((c) => ({ id: c.id })) }) });
      for (const c of busy) {
        const cal = fb.calendars && fb.calendars[c.id];
        if (!cal || (cal.errors && cal.errors.length)) { failed.push(c.id); continue; }
        (cal.busy || []).forEach((x: { start: string; end: string }, i: number) => items.push({
          id: 'busy-' + c.id + '-' + i, summary: 'Busy', start: { dateTime: x.start }, end: { dateTime: x.end }, eventType: 'default', calendarId: c.id, busyOnly: true,
        }));
      }
    } catch (_e) { failed.push(...busy.map((c) => c.id)); }
  } else failed.push(...busy.map((c) => c.id));
  if (b.orderBy === 'startTime') {
    const at = (e: Record<string, any>) => String((e.start && (e.start.dateTime || e.start.date)) || '');
    items.sort((a, z) => (new Date(at(a)).getTime() || 0) - (new Date(at(z)).getTime() || 0));
  }
  return { items, failed };
}

async function create(who: Who, ev: Record<string, unknown>, calendarId: unknown) {
  if (who.role !== 'admin' && who.role !== 'editor') throw new Fail('not_allowed', 'Only admins and editors can add events to Google Calendar.', 403);
  if (!ev || !ev.summary || !ev.start || !ev.end) throw new Fail('bad_request', 'The event needs a name, a start and an end.');
  const body: Record<string, unknown> = { summary: ev.summary, description: ev.description || '', start: ev.start, end: ev.end };
  if (Array.isArray(ev.recurrence)) body.recurrence = ev.recurrence;
  // only into one of the household's chosen calendars (the default one when none is given)
  const cals = await chosen(who.hh);
  const target = cals.find((c) => c.id === calendarId && !c.busyOnly) || cals.find((c) => c.writeDefault) || cals.find((c) => !c.busyOnly);
  if (!target) throw new Fail('not_allowed', 'None of the chosen calendars takes new events.', 403);
  const r = await google(who.hh, BASE + '/calendars/' + encodeURIComponent(target.id) + '/events', { method: 'POST', body: JSON.stringify(body) });
  return { event: { ...r, calendarId: target.id } };
}

async function disconnect(who: Who) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can disconnect Google Calendar.', 403);
  const { data: c } = await db.from('gcal_connection').select('refresh_token').eq('household_id', who.hh).maybeSingle();
  if (c) await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(c.refresh_token), { method: 'POST' }).catch(() => {});
  await db.from('gcal_connection').delete().eq('household_id', who.hh);
  return { ok: true };
}

// ---------- Google sends the admin back here ----------
async function callback(url: URL) {
  const state = url.searchParams.get('state') || '';
  const { data: s } = await db.from('gcal_oauth_states').select('*').eq('state', state).maybeSingle();
  if (!s || !s.household_id) return new Response('This link has expired. Go back to Hearthlog and press Connect Google Calendar again.', { status: 400 });
  const hh = s.household_id as string;
  await db.from('gcal_oauth_states').delete().eq('state', state);
  const back = new URL(s.return_to);
  const go = (result: string) => { back.searchParams.set('gcal', result); return Response.redirect(back.toString(), 302); };
  if (Date.now() - new Date(s.created_at).getTime() > 3600_000) return go('expired');
  const code = url.searchParams.get('code');
  if (!code) return go('cancelled');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: CLIENT_ID, client_secret: CLIENT_SECRET, redirect_uri: SELF, grant_type: 'authorization_code' }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.refresh_token) return go('error');
  const expires = new Date(Date.now() + (t.expires_in || 3600) * 1000).toISOString();
  let email = '';
  try {
    const cal = await fetch(API, { headers: { Authorization: 'Bearer ' + t.access_token } }).then((x) => x.json());
    email = cal.id || '';
  } catch { /* the email is only shown as a label */ }
  // the calendar choice stays when the same Google account connects again; another account starts fresh
  const { data: old } = await db.from('gcal_connection').select('email').eq('household_id', hh).maybeSingle();
  const { error } = await db.from('gcal_connection').upsert({
    household_id: hh, email, refresh_token: t.refresh_token, access_token: t.access_token, expires_at: expires,
    connected_by: s.user_id, connected_at: new Date().toISOString(),
    ...(old && old.email === email ? {} : { calendars: [] }),
  }, { onConflict: 'household_id' });
  return go(error ? 'error' : 'connected');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    if (req.method === 'GET') return await callback(new URL(req.url));
    const who = await caller(req);
    const b = await req.json().catch(() => ({}));
    switch (b.action) {
      case 'status': return json(await status(who));
      case 'connect': return json(await connect(who, String(b.returnTo || '')));
      case 'list': return json(await list(who, b));
      case 'create': return json(await create(who, b.event, b.calendarId));
      case 'calendars': return json(await calendars(who));
      case 'setCalendars': return json(await setCalendars(who, b.calendars));
      case 'disconnect': return json(await disconnect(who));
      default: throw new Fail('bad_request', 'Unknown action.');
    }
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail('server_error', String((e as Error)?.message || e), 500);
    return json({ error: { code: f.code, message: f.message } }, f.status);
  }
});
