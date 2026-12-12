// Hearthlog: Google Calendar for the Supabase version.
// One Google account is connected for the whole household by an admin. The Google keys stay here,
// in the database (table gcal_connection), and never reach a browser.
//
// Setup (see README.md, "Google Calendar"):
//   secrets GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (from Google Cloud, an OAuth client of type "Web application")
//   in Google Cloud, Authorized redirect URI:  https://<project>.supabase.co/functions/v1/gcal
//   deploy this function with "Verify JWT" switched OFF: Google's redirect back here carries no Supabase sign-in,
//   so the function checks the sign-in itself for every other call.
//
// Calls (POST, JSON body {action, ...}, with the signed-in person's Authorization header):
//   status                      -> {connected, email, canManage}
//   connect {returnTo}          -> {url}            admins: the Google page to open
//   list {timeMin, timeMax, orderBy?, maxResults?, eventTypes?} -> {items}
//   create {event}              -> {event}          admins and editors
//   disconnect                  -> {ok}             admins
// GET ?code=..&state=..  is where Google sends the admin back after "Allow".

import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CLIENT_ID = Deno.env.get('GOOGLE_CLIENT_ID') || '';
const CLIENT_SECRET = Deno.env.get('GOOGLE_CLIENT_SECRET') || '';
const SELF = SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/gcal';
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary';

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
  const { data: m } = await db.from('members').select('role').eq('user_id', data.user.id).maybeSingle();
  const role = m && m.role !== 'pending' ? m.role : 'none';
  if (role === 'none') throw new Fail('no_access', 'You do not have access to this household yet.', 403);
  return { id: data.user.id, role: role as string };
}

// ---------- Google keys ----------
async function token(): Promise<string> {
  const { data: c } = await db.from('gcal_connection').select('*').eq('id', 1).maybeSingle();
  if (!c) throw new Fail('server_not_connected', 'Google Calendar is not connected yet.', 409);
  if (c.access_token && c.expires_at && new Date(c.expires_at).getTime() > Date.now() + 60_000) return c.access_token;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, refresh_token: c.refresh_token, grant_type: 'refresh_token' }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) {
    if (t.error === 'invalid_grant') {
      // the Google account took the access back (or the password changed): the connection is gone
      await db.from('gcal_connection').delete().eq('id', 1);
      throw new Fail('needs_reauth', 'Google Calendar needs to be connected again.', 409);
    }
    throw new Fail('upstream_error', 'Google did not answer. Try again in a moment.', 502);
  }
  const expires = new Date(Date.now() + (t.expires_in || 3600) * 1000).toISOString();
  await db.from('gcal_connection').update({ access_token: t.access_token, expires_at: expires }).eq('id', 1);
  return t.access_token;
}

async function google(path: string, init: RequestInit = {}) {
  const r = await fetch(API + path, { ...init, headers: { ...(init.headers || {}), Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Fail('upstream_error', (body.error && body.error.message) || 'Google Calendar refused that.', 502);
  return body;
}

// ---------- the calls ----------
async function status(who: { role: string }) {
  const { data: c } = await db.from('gcal_connection').select('email').eq('id', 1).maybeSingle();
  return { connected: !!c, email: c ? c.email : '', canManage: who.role === 'admin', configured: !!(CLIENT_ID && CLIENT_SECRET) };
}

async function connect(who: { id: string; role: string }, returnTo: string) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can connect Google Calendar.', 403);
  if (!CLIENT_ID || !CLIENT_SECRET) throw new Fail('not_configured', 'Google Calendar is not set up on the server yet (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).', 500);
  let back: URL;
  try { back = new URL(returnTo); } catch { throw new Fail('bad_request', 'Missing return address.'); }
  if (back.protocol !== 'https:' && back.hostname !== 'localhost' && back.hostname !== '127.0.0.1') throw new Fail('bad_request', 'The return address must use https.');
  // forget presses that were never finished
  await db.from('gcal_oauth_states').delete().lt('created_at', new Date(Date.now() - 3600_000).toISOString());
  const state = crypto.randomUUID();
  await db.from('gcal_oauth_states').insert({ state, user_id: who.id, return_to: back.toString() });
  const q = new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: SELF, response_type: 'code', scope: SCOPE,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state,
  });
  return { url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q };
}

async function list(b: Record<string, unknown>) {
  const q = new URLSearchParams({ singleEvents: 'true', timeMin: String(b.timeMin || ''), timeMax: String(b.timeMax || '') });
  if (b.orderBy === 'startTime') q.set('orderBy', 'startTime');
  q.set('maxResults', String(Math.min(Math.max(Number(b.maxResults) || 250, 1), 2500)));
  for (const t of Array.isArray(b.eventTypes) ? b.eventTypes : []) q.append('eventTypes', String(t));
  const r = await google('/events?' + q);
  return { items: r.items || [] };
}

async function create(who: { role: string }, ev: Record<string, unknown>) {
  if (who.role !== 'admin' && who.role !== 'editor') throw new Fail('not_allowed', 'Only admins and editors can add events to Google Calendar.', 403);
  if (!ev || !ev.summary || !ev.start || !ev.end) throw new Fail('bad_request', 'The event needs a name, a start and an end.');
  const body: Record<string, unknown> = { summary: ev.summary, description: ev.description || '', start: ev.start, end: ev.end };
  if (Array.isArray(ev.recurrence)) body.recurrence = ev.recurrence;
  return { event: await google('/events', { method: 'POST', body: JSON.stringify(body) }) };
}

async function disconnect(who: { role: string }) {
  if (who.role !== 'admin') throw new Fail('not_allowed', 'Only an admin can disconnect Google Calendar.', 403);
  const { data: c } = await db.from('gcal_connection').select('refresh_token').eq('id', 1).maybeSingle();
  if (c) await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(c.refresh_token), { method: 'POST' }).catch(() => {});
  await db.from('gcal_connection').delete().eq('id', 1);
  return { ok: true };
}

// ---------- Google sends the admin back here ----------
async function callback(url: URL) {
  const state = url.searchParams.get('state') || '';
  const { data: s } = await db.from('gcal_oauth_states').select('*').eq('state', state).maybeSingle();
  if (!s) return new Response('This link has expired. Go back to Hearthlog and press Connect Google Calendar again.', { status: 400 });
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
  const { error } = await db.from('gcal_connection').upsert({
    id: 1, email, refresh_token: t.refresh_token, access_token: t.access_token, expires_at: expires,
    connected_by: s.user_id, connected_at: new Date().toISOString(),
  });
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
      case 'list': return json(await list(b));
      case 'create': return json(await create(who, b.event));
      case 'disconnect': return json(await disconnect(who));
      default: throw new Fail('bad_request', 'Unknown action.');
    }
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail('server_error', String((e as Error)?.message || e), 500);
    return json({ error: { code: f.code, message: f.message } }, f.status);
  }
});
