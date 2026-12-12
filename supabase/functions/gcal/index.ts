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
//   status                      -> {connected, email, canManage, calendars, mine, canUseMine}
//                                   calendars = the household's choice, then the person's own ({mine: true});
//                                   mine = {connected, email} of the person's own Google account
//   connect {returnTo}          -> {url}            admins: the Google page to open
//   calendars                   -> {items}          admins: every calendar the connected account can see
//   setCalendars {calendars}    -> {calendars}      admins: [{id, label, color, writeDefault}] to show
//   list {timeMin, timeMax, orderBy?, maxResults?, eventTypes?} -> {items}   events of the chosen calendars,
//                                                   each with calendarId; free/busy-only calendars give "Busy" blocks
//   create {event, calendarId?} -> {event}          admins and editors
//   disconnect                  -> {ok}             admins
//   myConnect {returnTo}        -> {url}            anyone with access: connect their own Google Calendar
//   myDisconnect                -> {ok}             stop showing their own calendar
//   useMine                     -> {ok}             admins: their own Google account becomes the household's
// GET ?code=..&state=..  is where Google sends the person back after "Allow".
// list shows the household's calendars to everyone, and a person's own calendars only to them (each event of
// those has mine: true; a calendar that is also a household calendar is shown once, as the household's).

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
  return { id: data.user.id, role: role as string, hh: m.household_id as string, email: data.user.email || '' };
}
type Who = { id: string; role: string; hh: string; email: string };
// where a Google key is kept: the household's connection, or one person's own
type Src = { table: 'gcal_connection' | 'gcal_personal'; col: 'household_id' | 'user_id'; key: string };
const HH = (hh: string): Src => ({ table: 'gcal_connection', col: 'household_id', key: hh });
const ME = (id: string): Src => ({ table: 'gcal_personal', col: 'user_id', key: id });

// ---------- Google keys ----------
async function token(src: Src): Promise<string> {
  const { data: c } = await db.from(src.table).select('*').eq(src.col, src.key).maybeSingle();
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
      await db.from(src.table).update({ refresh_token: '', access_token: null, expires_at: null }).eq(src.col, src.key);
      throw new Fail('needs_reauth', 'Google Calendar needs to be connected again.', 409);
    }
    throw new Fail('upstream_error', 'Google did not answer. Try again in a moment.', 502);
  }
  const expires = new Date(Date.now() + (t.expires_in || 3600) * 1000).toISOString();
  await db.from(src.table).update({ access_token: t.access_token, expires_at: expires }).eq(src.col, src.key);
  return t.access_token;
}

async function google(src: Src, path: string, init: RequestInit = {}) {
  const r = await fetch((path.startsWith('http') ? '' : API) + path, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + (await token(src)), 'Content-Type': 'application/json' } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fail('upstream_error', (body.error && body.error.message) || 'Google Calendar refused that.', 502);
  return body;
}

// ---------- the calls ----------
type Cal = { id: string; label: string; color: string; writeDefault?: boolean; busyOnly?: boolean; mine?: boolean };
async function chosen(hh: string): Promise<Cal[]> {
  const { data: c } = await db.from('gcal_connection').select('calendars').eq('household_id', hh).maybeSingle();
  const list = c && Array.isArray(c.calendars) ? c.calendars : [];
  return list.length ? list : [{ id: 'primary', label: 'Calendar', color: '', writeDefault: true }];
}

async function status(who: Who) {
  const { data: c } = await db.from('gcal_connection').select('email,refresh_token,calendars').eq('household_id', who.hh).maybeSingle();
  const house = c ? await chosen(who.hh) : [];
  const me = await mine(who);
  return {
    connected: !!(c && c.refresh_token), email: c ? c.email : '', canManage: who.role === 'admin',
    configured: !!(CLIENT_ID && CLIENT_SECRET), calendars: house.concat(myCals(me, c && c.refresh_token ? house : [], c ? c.email || '' : '')),
    mine: { connected: !!(me && me.refresh_token), email: me ? me.email : '' },
    // an admin who connected their own Google account can make it the household's
    canUseMine: who.role === 'admin' && !!(me && me.refresh_token) && !(c && c.refresh_token && c.email === me.email),
  };
}

// ---------- a person's own Google Calendar ----------
async function mine(who: Who) {
  const { data } = await db.from('gcal_personal').select('email,refresh_token,calendars').eq('user_id', who.id).maybeSingle();
  return data as { email: string; refresh_token: string; calendars: Cal[] } | null;
}
// the person's own calendars, without those the household already shows
function myCals(me: { refresh_token: string; calendars: Cal[] } | null, house: Cal[], houseEmail = ''): Cal[] {
  if (!me || !me.refresh_token) return [];
  const taken = new Set(house.map((c) => c.id));
  if (taken.has('primary') && houseEmail) taken.add(houseEmail);   // "primary" of the household account is that account's main calendar
  return (Array.isArray(me.calendars) ? me.calendars : []).filter((c) => c && c.id && !taken.has(c.id)).map((c) => ({ ...c, mine: true }));
}
// a Google key is taken back from Google only when nothing else uses it (the household may use an admin's own key)
async function revokeIfUnused(refresh: string) {
  if (!refresh) return;
  const [{ count: a }, { count: b }] = await Promise.all([
    db.from('gcal_connection').select('household_id', { count: 'exact', head: true }).eq('refresh_token', refresh),
    db.from('gcal_personal').select('user_id', { count: 'exact', head: true }).eq('refresh_token', refresh)]);
  if ((a || 0) + (b || 0) > 0) return;
  await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(refresh), { method: 'POST' }).catch(() => {});
}
async function myDisconnect(who: Who) {
  const me = await mine(who);
  await db.from('gcal_personal').delete().eq('user_id', who.id);
  if (me) await revokeIfUnused(me.refresh_token);
  return { ok: true };
}
async function useMine(who: Who) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can choose the household calendar.', 403);
  const { data: me } = await db.from('gcal_personal').select('*').eq('user_id', who.id).maybeSingle();
  if (!me || !me.refresh_token) throw new Fail('server_not_connected', 'Connect your own Google Calendar first.', 409);
  const { data: old } = await db.from('gcal_connection').select('email,refresh_token').eq('household_id', who.hh).maybeSingle();
  const { error } = await db.from('gcal_connection').upsert({
    household_id: who.hh, email: me.email, refresh_token: me.refresh_token, access_token: me.access_token, expires_at: me.expires_at,
    connected_by: who.id, connected_at: new Date().toISOString(),
    ...(old && old.email === me.email ? {} : { calendars: [] }),
  }, { onConflict: 'household_id' });
  if (error) throw new Fail('server_error', error.message, 500);
  if (old && old.refresh_token && old.refresh_token !== me.refresh_token) await revokeIfUnused(old.refresh_token);
  return { ok: true };
}

async function calendars(who: Who) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can choose the calendars.', 403);
  const r = await google(HH(who.hh), BASE + '/users/me/calendarList?maxResults=250');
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
  return await startGoogle(who, returnTo, 'household');
}
// the person's own calendar: Google suggests the account they signed in with
async function myConnect(who: Who, returnTo: string) {
  return await startGoogle(who, returnTo, 'mine');
}
async function startGoogle(who: Who, returnTo: string, kind: 'household' | 'mine') {
  if (!CLIENT_ID || !CLIENT_SECRET) throw new Fail('not_configured', 'Google Calendar is not set up on the server yet (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).', 500);
  let back: URL;
  try { back = new URL(returnTo); } catch { throw new Fail('bad_request', 'Missing return address.'); }
  if (back.protocol !== 'https:' && back.hostname !== 'localhost' && back.hostname !== '127.0.0.1') throw new Fail('bad_request', 'The return address must use https.');
  // forget presses that were never finished
  await db.from('gcal_oauth_states').delete().lt('created_at', new Date(Date.now() - 3600_000).toISOString());
  const state = crypto.randomUUID();
  await db.from('gcal_oauth_states').insert({ state, user_id: who.id, household_id: who.hh, kind, return_to: back.toString() });
  const q = new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: SELF, response_type: 'code', scope: SCOPE,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state,
  });
  if (kind === 'mine' && who.email) q.set('login_hint', who.email);
  return { url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q };
}

async function list(who: Who, b: Record<string, unknown>) {
  const timeMin = String(b.timeMin || ''), timeMax = String(b.timeMax || '');
  const types = Array.isArray(b.eventTypes) ? b.eventTypes.map(String) : [];
  const q = new URLSearchParams({ singleEvents: 'true', timeMin, timeMax });
  if (b.orderBy === 'startTime') q.set('orderBy', 'startTime');
  q.set('maxResults', String(Math.min(Math.max(Number(b.maxResults) || 250, 1), 2500)));
  for (const t of types) q.append('eventTypes', t);
  // the household's calendars (if connected) and the person's own (shown only to them)
  const { data: hc } = await db.from('gcal_connection').select('refresh_token,email').eq('household_id', who.hh).maybeSingle();
  const cals = hc && hc.refresh_token ? await chosen(who.hh) : [];
  const own = myCals(await mine(who), cals, (hc && hc.email) || '');
  if (!cals.length && !own.length) {
    throw hc ? new Fail('needs_reauth', 'Google Calendar needs to be connected again.', 409) : new Fail('server_not_connected', 'Google Calendar is not connected yet.', 409);
  }
  const busy: Cal[] = [];
  const items: Record<string, unknown>[] = [], failed: string[] = [];
  await Promise.all(cals.map(async (c) => {
    if (types.length && c.busyOnly) return;   // birthday lists: nothing to learn from busy times
    try {
      const r = await google(HH(who.hh), BASE + '/calendars/' + encodeURIComponent(c.id) + '/events?' + q);
      (r.items || []).forEach((e: Record<string, unknown>) => items.push(
        c.busyOnly ? { id: e.id, summary: 'Busy', start: e.start, end: e.end, eventType: 'default', calendarId: c.id, busyOnly: true } : { ...e, calendarId: c.id },
      ));
    } catch (e) {
      if (!(e instanceof Fail) || e.code !== 'upstream_error') throw e;   // not connected, keys gone ...
      busy.push(c);   // shared as "free/busy only": events cannot be read, the busy times can
    }
  }).concat(own.map(async (c) => {
    // the person's own calendars: a problem with them never hides the household's events
    try {
      const r = await google(ME(who.id), BASE + '/calendars/' + encodeURIComponent(c.id) + '/events?' + q);
      (r.items || []).forEach((e: Record<string, unknown>) => items.push({ ...e, calendarId: c.id, mine: true }));
    } catch (_e) { failed.push(c.id); }
  })));
  // free/busy-only calendars show as "Busy" blocks (not for birthday lists)
  if (busy.length && !types.length) {
    try {
      const fb = await google(HH(who.hh), BASE + '/freeBusy', { method: 'POST', body: JSON.stringify({ timeMin, timeMax, items: busy.map((c) => ({ id: c.id })) }) });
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
  const r = await google(HH(who.hh), BASE + '/calendars/' + encodeURIComponent(target.id) + '/events', { method: 'POST', body: JSON.stringify(body) });
  return { event: { ...r, calendarId: target.id } };
}

async function disconnect(who: Who) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can disconnect Google Calendar.', 403);
  const { data: c } = await db.from('gcal_connection').select('refresh_token').eq('household_id', who.hh).maybeSingle();
  await db.from('gcal_connection').delete().eq('household_id', who.hh);
  if (c) await revokeIfUnused(c.refresh_token);   // not when it is also an admin's own calendar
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
  if (s.kind === 'mine') {
    // the person's own calendars: the ones they show in Google Calendar (their main one is "My calendar")
    let cals: Cal[] = [];
    try {
      const l = await fetch(BASE + '/users/me/calendarList?maxResults=250', { headers: { Authorization: 'Bearer ' + t.access_token } }).then((x) => x.json());
      cals = (l.items || []).filter((c: Record<string, any>) => c.selected !== false && ['owner', 'writer', 'reader'].includes(c.accessRole)).slice(0, 20)
        .map((c: Record<string, any>) => ({ id: String(c.id), label: c.primary ? 'My calendar' : String(c.summaryOverride || c.summary || 'Calendar').slice(0, 40), color: /^#[0-9a-f]{6}$/i.test(c.backgroundColor || '') ? c.backgroundColor : '' }));
    } catch { /* then only the main calendar */ }
    if (!cals.length) cals = [{ id: email || 'primary', label: 'My calendar', color: '' }];
    const { data: prev } = await db.from('gcal_personal').select('refresh_token').eq('user_id', s.user_id).maybeSingle();
    const { error: pe } = await db.from('gcal_personal').upsert({
      user_id: s.user_id, email, refresh_token: t.refresh_token, access_token: t.access_token, expires_at: expires,
      connected_at: new Date().toISOString(), calendars: cals,
    }, { onConflict: 'user_id' });
    if (!pe && prev && prev.refresh_token && prev.refresh_token !== t.refresh_token) await revokeIfUnused(prev.refresh_token);
    return go(pe ? 'error' : 'mine');
  }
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
      case 'myConnect': return json(await myConnect(who, String(b.returnTo || '')));
      case 'myDisconnect': return json(await myDisconnect(who));
      case 'useMine': return json(await useMine(who));
      default: throw new Fail('bad_request', 'Unknown action.');
    }
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail('server_error', String((e as Error)?.message || e), 500);
    return json({ error: { code: f.code, message: f.message } }, f.status);
  }
});
