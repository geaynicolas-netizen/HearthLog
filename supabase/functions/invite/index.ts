// Hearthlog: invite a family member by email (Settings, Household, Family members, Invite).
// A household admin gives an email address; Supabase sends its "Invite user" email with a link to Hearthlog and
// the household's name and join code (the template uses {{ .Data.household_name }} and {{ .Data.household_code }}).
// The link signs the new person in; Hearthlog then asks them for a password and sends the join request, which
// waits as "pending" until an admin gives a role, as with any join.
//
// Setup (see README.md, "Invite family members"):
//   deploy this function with "Verify JWT" switched OFF, like gcal: it checks the sign-in itself.
//   Authentication, Email Templates, Invite user: the template from README.md.
//
// Call (POST, JSON body {email, redirectTo}, with the signed-in admin's Authorization header) -> {ok: true}

import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (code: string, message: string, status = 400) => json({ error: { code, message } }, status);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    // who is asking: an admin of a household
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
    if (!u.user) return fail('not_signed_in', 'Sign in to Hearthlog first.', 401);
    const { data: me } = await db.from('members').select('role,household_id,name').eq('user_id', u.user.id).maybeSingle();
    if (!me || me.role !== 'admin' || !me.household_id) return fail('not_allowed', 'Only admins of the household can invite people.', 403);
    const { data: h } = await db.from('households').select('name,join_code').eq('id', me.household_id).maybeSingle();
    if (!h || !h.join_code) return fail('no_code', 'The household has no join code. Make one in Settings, Access.');

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail('bad_email', 'That does not look like an email address.');
    // the link may only lead back to this project's own site addresses (Authentication, URL Configuration)
    const redirectTo = /^https?:\/\//.test(String(body.redirectTo || '')) ? String(body.redirectTo) : undefined;

    const { error } = await db.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: { household_name: h.name || '', household_code: h.join_code, invited_by: me.name || u.user.email || '' },
    });
    if (error) {
      const m = String(error.message || '');
      if (/already been registered|already registered|exists/i.test(m))
        return fail('exists', `This email already has a Hearthlog account. Give them the join code ${h.join_code} instead.`, 409);
      if (/rate limit/i.test(m) || error.status === 429)
        return fail('rate_limited', 'Too many emails were sent just now. Try again in an hour.', 429);
      return fail('send_failed', 'The invitation could not be sent: ' + m, 502);
    }
    return json({ ok: true });
  } catch (e) {
    return fail('error', 'Something went wrong: ' + String((e as Error).message || e), 500);
  }
});
