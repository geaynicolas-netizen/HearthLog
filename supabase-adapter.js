// Hearthlog on Supabase.
// The app was written for the claude.ai artifact runtime (window.claude.use('db'), use('user') ...).
// Outside claude.ai this file provides the same calls, backed by Supabase: sign-in, roles (table members)
// and the app's documents (table docs, one row per path, with live updates).
// Google Calendar goes through the Supabase edge function "gcal" (supabase/functions/gcal).
// Inside claude.ai it does nothing.
(function(){
  if(window.claude && window.claude.use) return;

  const SUPABASE_URL = 'https://mbezgmuqkexiexjftenv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_salfPoOAtMdoOWAilBwVpA_95K2YgQ3';   // publishable key: safe to be in the page
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

  // ---------- small sign-in screen, in the app's calm style ----------
  const css = `
  .sb-veil{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:linear-gradient(135deg,#fff0e5,#dbeef9);font-family:Georgia,'Times New Roman',serif;color:#22302a}
  .sb-card{width:min(380px,92vw);background:rgba(255,255,255,.88);border:1px solid rgba(60,90,75,.18);border-radius:18px;box-shadow:0 10px 30px rgba(40,70,55,.12);padding:26px 24px;display:grid;gap:12px}
  .sb-card h1{margin:0;font-size:1.5em;letter-spacing:.04em}
  .sb-card p{margin:0;color:#4a5a52;line-height:1.4}
  .sb-card label{display:grid;gap:4px;font-size:.92em;color:#3a4a42}
  .sb-card input{font:inherit;padding:11px 14px;border-radius:999px;border:1px solid rgba(60,90,75,.25);background:#fff;color:#22302a}
  .sb-card button{font:inherit;min-height:42px;padding:9px 16px;border-radius:999px;border:1px solid rgba(60,90,75,.25);background:#fff;color:#22302a;cursor:pointer;letter-spacing:.06em}
  .sb-card button.pri{background:#33704f;border-color:#33704f;color:#fff}
  .sb-card .row{display:flex;gap:8px;flex-wrap:wrap}
  .sb-card .msg{min-height:1.2em;font-size:.9em;color:#a2412a}
  .sb-card .ok{color:#33704f}
  .sb-card button.google{display:flex;align-items:center;justify-content:center;gap:10px}
  .sb-card button.google svg{width:18px;height:18px;flex:none}
  .sb-card .or{display:flex;align-items:center;gap:10px;color:#6a7a72;font-size:.85em}
  .sb-card .or::before,.sb-card .or::after{content:"";flex:1;border-top:1px solid rgba(60,90,75,.18)}`;
  function veil(html){
    if(!document.getElementById('sb-style')){ const st = document.createElement('style'); st.id = 'sb-style'; st.textContent = css; document.head.appendChild(st); }
    let v = document.getElementById('sb-veil');
    if(!v){ v = document.createElement('div'); v.id = 'sb-veil'; v.className = 'sb-veil'; (document.body || document.documentElement).appendChild(v); }
    v.innerHTML = '<div class="sb-card" role="dialog" aria-modal="true" aria-labelledby="sb-h">' + html + '</div>';
    return v;
  }
  const unveil = () => { const v = document.getElementById('sb-veil'); if(v) v.remove(); };
  const bodyReady = () => new Promise(r => document.body ? r() : document.addEventListener('DOMContentLoaded', r, {once: true}));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  async function signIn(sb){
    await bodyReady();
    return new Promise(resolve => {
      const v = veil(`<h1 id="sb-h">Hearthlog</h1><p>Sign in to your household.</p>
        <button type="button" class="google" id="sb-google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
        <div class="or">or with email</div>
        <form id="sb-form" class="sb-form" style="display:grid;gap:12px" autocomplete="on">
          <label>Email<input id="sb-email" type="email" required autocomplete="email"></label>
          <label>Password<input id="sb-pass" type="password" required minlength="6" autocomplete="current-password"></label>
          <div class="row"><button class="pri" type="submit">Sign in</button><button type="button" id="sb-new">Create account</button></div>
          <div class="msg" id="sb-msg" aria-live="polite"></div>
        </form>`);
      const msg = (t, ok) => { const m = v.querySelector('#sb-msg'); m.textContent = t; m.classList.toggle('ok', !!ok); };
      const vals = () => ({email: v.querySelector('#sb-email').value.trim(), password: v.querySelector('#sb-pass').value});
      // Google sign-in: Google sends the person back here, and the page starts again signed in
      v.querySelector('#sb-google').addEventListener('click', async () => {
        msg('Opening Google…', true);
        const {error} = await sb.auth.signInWithOAuth({provider: 'google', options: {redirectTo: location.origin + location.pathname}});
        if(error) msg(/not enabled|provider/i.test(error.message) ? 'Google sign-in is not set up yet. Use your email and password.' : 'Could not open Google: ' + error.message);
      });
      v.querySelector('#sb-form').addEventListener('submit', async e => {
        e.preventDefault(); msg('Signing in…', true);
        const {data, error} = await sb.auth.signInWithPassword(vals());
        if(error){ msg(error.message === 'Email not confirmed' ? 'Confirm your email first: open the link in the email you received.' : 'Could not sign in: ' + error.message); return; }
        resolve(data.session);
      });
      v.querySelector('#sb-new').addEventListener('click', async () => {
        const f = vals(); if(!f.email || f.password.length < 6){ msg('Enter an email and a password of at least 6 characters.'); return; }
        msg('Creating your account…', true);
        const {data, error} = await sb.auth.signUp({...f, options: {emailRedirectTo: location.origin + location.pathname}});
        if(error){ msg('Could not create the account: ' + error.message); return; }
        if(data.session) resolve(data.session);
        else msg('Check your email and open the confirmation link, then sign in here.', true);
      });
    });
  }

  // waits until an admin gives this account a role. With households, the request can be taken back
  // (resolves with null: the welcome screen is shown again)
  async function waitApproval(sb, user, me, hh){
    await bodyReady();
    let hname = '';
    if(hh && me && me.household_id){ const {data} = await sb.from('households').select('name').eq('id', me.household_id).maybeSingle(); hname = (data && data.name) || ''; }
    veil(`<h1 id="sb-h">Almost there</h1><p>You are signed in as <strong>${esc(user.email || '')}</strong>.</p>
      <p>${hname ? `You asked to join <strong>${esc(hname)}</strong>. An admin of that household` : 'An admin of this household'} needs to give you access in Settings, Access. This page opens by itself once they have.</p>
      <div class="row">${hh ? '<button type="button" id="sb-cancel">Cancel request</button>' : ''}<button type="button" id="sb-out">Sign out</button></div>
      <div class="msg" id="sb-msg" aria-live="polite"></div>`);
    document.getElementById('sb-out').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
    return new Promise(resolve => {
      let ch = null, poll = null;
      const done = v => { clearInterval(poll); if(ch) sb.removeChannel(ch); resolve(v); };
      ch = sb.channel('me-' + user.id).on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'members', filter: 'user_id=eq.' + user.id},
        p => { if(p.new && p.new.role && p.new.role !== 'pending') done(p.new); }).subscribe();
      poll = setInterval(async () => {
        const {data} = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle();
        if(data && data.role !== 'pending') done(data);
        else if(hh && !data) done(null);
      }, 15000);
      const cb = document.getElementById('sb-cancel');
      if(cb) cb.addEventListener('click', async () => {
        cb.disabled = true;
        const {error} = await sb.rpc('cancel_join');
        if(error){ cb.disabled = false; document.getElementById('sb-msg').textContent = 'Could not cancel the request: ' + (error.hint || error.message); return; }
        done(null);
      });
    });
  }

  // ---------- a new account: create a household or ask to join one ----------
  // Resolves with the account's new members row (admin of a new household, or "pending" in the one it asked to join).
  async function welcome(sb, user){
    await bodyReady();
    const err = e => (e && (e.hint || e.message)) || 'Something went wrong.';
    const reread = async () => (await sb.from('members').select('*').eq('user_id', user.id).maybeSingle()).data;
    return new Promise(resolve => {
      const out = v => v.querySelector('#sb-out').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
      const choose = () => {
        const v = veil(`<h1 id="sb-h">Welcome to Hearthlog</h1><p>You are signed in as <strong>${esc(user.email || '')}</strong>.</p>
          <p>Is your household new to Hearthlog, or does it already use it?</p>
          <button type="button" class="pri" id="sb-create">Create a new household</button>
          <button type="button" id="sb-join">Ask to join an existing household</button>
          <div class="row"><button type="button" id="sb-out">Sign out</button></div>`);
        v.querySelector('#sb-create').addEventListener('click', create);
        v.querySelector('#sb-join').addEventListener('click', join);
        out(v);
      };
      // someone invited by email (supabase/functions/invite): the invitation carries the household's name and code
      const meta = user.user_metadata || {};
      const invited = () => {
        const google = (user.identities || []).some(i => i.provider === 'google');
        const v = veil(`<h1 id="sb-h">Join ${esc(meta.household_name || 'the household')}</h1>
          <p>${meta.invited_by ? esc(meta.invited_by) + ' invited you' : 'You were invited'} to join <strong>${esc(meta.household_name || 'a household')}</strong> on Hearthlog. You are signed in as <strong>${esc(user.email || '')}</strong>.</p>
          <form id="sb-form" style="display:grid;gap:12px">
            ${google ? '' : `<label>Choose a password, for signing in next time<input id="sb-pass" type="password" required minlength="6" autocomplete="new-password"></label>`}
            <div class="row"><button type="button" id="sb-back">Not now</button><button class="pri" type="submit">Join ${esc(meta.household_name || 'household')}</button></div>
            <div class="msg" id="sb-msg" aria-live="polite"></div>
          </form>`);
        const msg = (t, ok) => { const m = v.querySelector('#sb-msg'); m.textContent = t; m.classList.toggle('ok', !!ok); };
        const pw = v.querySelector('#sb-pass'); if(pw) pw.focus();
        v.querySelector('#sb-back').addEventListener('click', choose);
        v.querySelector('#sb-form').addEventListener('submit', async e => {
          e.preventDefault();
          const btn = v.querySelector('button[type=submit]'); btn.disabled = true;
          if(pw){
            if(pw.value.length < 6){ btn.disabled = false; msg('The password needs at least 6 characters.'); return; }
            msg('Saving your password…', true);
            const {error} = await sb.auth.updateUser({password: pw.value});
            if(error){ btn.disabled = false; msg('Could not save the password: ' + err(error)); return; }
          }
          msg('Sending your request…', true);
          const {error} = await sb.rpc('request_join', {code: meta.household_code});
          if(error){ btn.disabled = false; msg(err(error)); return; }
          const me = await reread(); if(me) resolve(me); else { btn.disabled = false; msg('The request was sent, but your account could not be read. Reload the page.'); }
        });
      };
      const create = () => {
        const v = veil(`<h1 id="sb-h">Create a household</h1><p>You will be its admin: you can invite the others and decide what they may change.</p>
          <form id="sb-form" style="display:grid;gap:12px">
            <label>Household name<input id="sb-name" type="text" required maxlength="80" autocomplete="off" placeholder="For example: The Smiths"></label>
            <div class="row"><button type="button" id="sb-back">Cancel</button><button class="pri" type="submit">Create Household</button></div>
            <div class="msg" id="sb-msg" aria-live="polite"></div>
          </form>`);
        const msg = (t, ok) => { const m = v.querySelector('#sb-msg'); m.textContent = t; m.classList.toggle('ok', !!ok); };
        v.querySelector('#sb-name').focus();
        v.querySelector('#sb-back').addEventListener('click', choose);
        v.querySelector('#sb-form').addEventListener('submit', async e => {
          e.preventDefault();
          const name = v.querySelector('#sb-name').value.trim(); if(!name){ msg('Give the household a name.'); return; }
          const btn = v.querySelector('button[type=submit]'); btn.disabled = true; msg('Creating your household…', true);
          const {error} = await sb.rpc('create_household', {household_name: name});
          if(error){ btn.disabled = false; msg('Could not create the household: ' + err(error)); return; }
          const me = await reread(); if(me) resolve(me); else { btn.disabled = false; msg('The household was created, but your account could not be read. Reload the page.'); }
        });
      };
      const join = () => {
        const v = veil(`<h1 id="sb-h">Join a household</h1><p>Ask an admin of the household for its join code. They find it in Settings, Access.</p>
          <form id="sb-form" style="display:grid;gap:12px">
            <label>Join code<input id="sb-code" type="text" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
            <div class="row"><button type="button" id="sb-back">Cancel</button><button class="pri" type="submit">Send request</button></div>
            <div class="msg" id="sb-msg" aria-live="polite"></div>
          </form>`);
        const msg = (t, ok) => { const m = v.querySelector('#sb-msg'); m.textContent = t; m.classList.toggle('ok', !!ok); };
        v.querySelector('#sb-code').focus();
        v.querySelector('#sb-back').addEventListener('click', choose);
        v.querySelector('#sb-form').addEventListener('submit', async e => {
          e.preventDefault();
          const code = v.querySelector('#sb-code').value.trim(); if(!code){ msg('Enter the join code.'); return; }
          const btn = v.querySelector('button[type=submit]'); btn.disabled = true; msg('Sending your request…', true);
          const {error} = await sb.rpc('request_join', {code});
          if(error){ btn.disabled = false; msg(err(error)); return; }
          const me = await reread(); if(me) resolve(me); else { btn.disabled = false; msg('The request was sent, but your account could not be read. Reload the page.'); }
        });
      };
      if(meta.household_code) invited(); else choose();
    });
  }

  // a setup problem is shown as it is, instead of a waiting screen that never opens
  async function problem(sb, what, err){
    await bodyReady();
    const detail = err ? [err.message, err.code, err.details, err.hint].filter(Boolean).join(' | ') : '';
    veil(`<h1 id="sb-h">Something is not set up yet</h1><p>${esc(what)}.</p>${detail ? `<p style="font-family:ui-monospace,monospace;font-size:.85em;background:#f6f1ec;border-radius:10px;padding:8px 10px">${esc(detail)}</p>` : ''}
      <p>Send this message to whoever set up Hearthlog.</p><div class="row"><button type="button" id="sb-retry" class="pri">Try again</button><button type="button" id="sb-out">Sign out</button></div>`);
    document.getElementById('sb-retry').addEventListener('click', () => location.reload());
    document.getElementById('sb-out').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
    return new Promise(() => {});
  }
  // ---------- start: client, session, member row ----------
  // Once supabase/households.sql has run, every account belongs to one household (HH, its id) and sees only its data.
  let HH = null;
  // Once supabase/shared-structure.sql has run, the structure (object types, classes, properties ...) is one shared
  // set for every household, kept under this fixed id; only system admins change it (admin.html -> Database,
  // which opens index.html?structure: "structure mode", where nothing but the structure is read or written).
  const SHARED = '00000000-0000-4000-8000-000000000000';
  let SS = false;
  const STRUCT_MODE = !!window.HEARTHLOG_STRUCTURE;
  const ownerOf = path => path.startsWith('structure/') && SS ? SHARED : HH;
  let hhOn = null;   // promise: has households.sql run?
  const isHouseholds = sb => hhOn || (hhOn = sb.from('households').select('id').limit(1).then(({error}) => !error, () => false));
  // The app keeps copies of the structure and of each person's own data in this browser (keys hearthbook-...).
  // When a different account signs in here (or a new account starts), they are removed first. Returns true if it did.
  function forgetOtherAccount(userId, fresh){
    try{
      const last = localStorage.getItem('hearthlog-user');
      localStorage.setItem('hearthlog-user', userId);
      if(!fresh && (!last || last === userId)) return false;
      const keys = []; for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(k && k.startsWith('hearthbook-')) keys.push(k); }
      if(!keys.length) return false;
      keys.forEach(k => localStorage.removeItem(k)); sessionStorage.clear();
      return true;
    }catch(e){ return false; }
  }
  let ready = null;
  function start(){
    return ready || (ready = (async () => {
      const {createClient} = await import(LIB);
      const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}});
      let {data: {session}} = await sb.auth.getSession();
      if(!session) session = await signIn(sb);
      const user = session.user;
      const sysAdmin = async () => { const {data} = await sb.from('system_admins').select('user_id').eq('user_id', user.id).maybeSingle(); return !!data; };
      // admin.html (window.HEARTHLOG_ADMIN) and structure mode: only system admins get past the sign-in; no household is needed
      if(window.HEARTHLOG_ADMIN || STRUCT_MODE){
        if(!(await isHouseholds(sb)) || !(await sysAdmin())){
          await bodyReady();
          veil(`<h1 id="sb-h">System admins only</h1><p>You are signed in as <strong>${esc(user.email || '')}</strong>. This page is for Hearthlog's system admins.</p>
            <div class="row"><a href="./" style="align-self:center;color:#33704f">Open Hearthlog</a><button type="button" id="sb-out">Sign out</button></div>`);
          document.getElementById('sb-out').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
          return new Promise(() => {});
        }
        if(STRUCT_MODE){
          SS = !(await sb.from('households').select('shared_structure').limit(1)).error;
          if(!SS){
            await bodyReady();
            veil(`<h1 id="sb-h">One more step</h1><p>Run <strong>supabase/shared-structure.sql</strong> once in Supabase's SQL Editor, then open this page again.</p>
              <div class="row"><a href="admin.html" style="align-self:center;color:#33704f">Back to the admin page</a></div>`);
            return new Promise(() => {});
          }
          window.HEARTHLOG_STRUCT_EDIT = true;
          // copies a household account left in this browser must not mix in (and this mode's must not mix into theirs)
          if(forgetOtherAccount(user.id, false)){ location.reload(); return new Promise(() => {}); }
          unveil();
          sb.auth.onAuthStateChange(ev => { if(ev === 'SIGNED_OUT') location.reload(); });
          return {sb, user, me: {user_id: user.id, role: 'admin', name: ''}};
        }
        unveil();
        sb.auth.onAuthStateChange(ev => { if(ev === 'SIGNED_OUT') location.reload(); });
        return {sb, user, me: null};
      }
      let {data: me, error: e1} = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle();
      if(e1) await problem(sb, 'Could not read the members table', e1);
      const hh = await isHouseholds(sb);
      if(hh){
        // several households: a new account first creates one or asks to join one
        const fresh = !me;
        // a system admin without a household (the admin account) goes to the system admin page
        if(!me && await sysAdmin()){ location.replace('admin.html'); return new Promise(() => {}); }
        for(;;){
          if(!me) me = await welcome(sb, user);
          if(me.role !== 'pending') break;
          me = await waitApproval(sb, user, me, true);
          if(me) break;
        }
        HH = me.household_id;
        // this browser may still hold another account's copies (structure, profile, journey ...): they must not
        // end up in this account or household. They are the other account's copies only: its data stays in the database.
        if(forgetOtherAccount(user.id, fresh)){ location.reload(); return new Promise(() => {}); }
        const [{data: h}, {data: mods}, {data: sa}] = await Promise.all([
          sb.from('households').select('id,name,join_code').eq('id', HH).maybeSingle(),
          sb.from('household_modules').select('module').eq('household_id', HH),
          sb.from('system_admins').select('user_id').eq('user_id', user.id).maybeSingle()]);
        window.HEARTHLOG_HOUSEHOLD = {id: HH, name: (h && h.name) || '', code: (h && h.join_code) || '', modules: (mods || []).map(m => m.module), systemAdmin: !!sa};
        // the shared structure: households use it, nobody here changes it
        SS = !(await sb.from('households').select('shared_structure').eq('id', HH).maybeSingle()).error;
        window.HEARTHLOG_STRUCT_EDIT = !SS;
        unveil();
        sb.auth.onAuthStateChange(ev => { if(ev === 'SIGNED_OUT') location.reload(); });
        return {sb, user, me};
      }
      if(!me){
        const {error: e2} = await sb.from('members').insert({user_id: user.id, name: (user.user_metadata && user.user_metadata.name) || (user.email || '').split('@')[0]});
        if(e2) await problem(sb, 'Could not add you to the household', e2);
        ({data: me} = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle());
        if(!me) await problem(sb, 'Your account was not added to the members table', null);
      }
      if(me.role === 'pending') me = await waitApproval(sb, user, me, false);
      unveil();
      sb.auth.onAuthStateChange(ev => { if(ev === 'SIGNED_OUT') location.reload(); });
      return {sb, user, me};
    })());
  }

  // ---------- phase 2: shared structure and objects as table rows ----------
  // The app still reads and writes whole documents (structure/classes = {list}, objects/knowledge = {v: "..."}).
  // Once supabase/phase2.sql has run, those documents are kept as one row per entry instead: a write only
  // changes the rows that differ from what this device last knew of the database, so two people editing
  // different objects at the same time no longer overwrite each other. Before phase2.sql has run, the docs
  // table is used as in phase 1.
  const STRUCT_TABLE = {objtypes: 'object_types', classes: 'classes', properties: 'properties', valuelists: 'value_lists', workflows: 'workflows', nacls: 'nacls', dbicons: 'db_icons'};
  const TABLE_STRUCT = Object.fromEntries(Object.entries(STRUCT_TABLE).map(([k, t]) => [t, k]));
  const OBJ_LIST = ['family', 'avatars', 'garage', 'recipes'], OBJ_GROUPED = ['fish', 'contacts'];
  // structure/look: the shared look (icons and colours), kept only as the collection row's extra
  // (objects/kitchen: the household's week plans and shopping ticks, from the Cooking module)
  const EXTRA_ONLY = ['structure/look', 'structure/modules', 'objects/kitchen'];
  function p2Kind(path){
    if(EXTRA_ONLY.includes(path)) return 'extra';
    if(path.startsWith('structure/')) return STRUCT_TABLE[path.slice(10)] ? 'struct' : null;
    if(path.startsWith('objects/')){ const n = path.slice(8); return n === 'knowledge' ? 'knowledge' : OBJ_LIST.includes(n) ? 'list' : OBJ_GROUPED.includes(n) ? 'grouped' : null; }
    return null;
  }
  let p2On = null;   // promise: has phase2.sql run?
  const isPhase2 = sb => p2On || (p2On = sb.from('collections').select('path').limit(1).then(({error}) => !error, () => false));
  // the same data written in another key order is the same data
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
  // the parts of each document: [part name, table, collection]
  function p2Parts(path){
    const k = p2Kind(path), n = path.split('/')[1];
    if(k === 'struct') return [['rows', STRUCT_TABLE[n], null]];
    if(k === 'extra') return [];
    if(k === 'knowledge') return [['cats', 'categories', null], ['items', 'objects', 'knowledge']];
    return [['rows', 'objects', n]];
  }
  const P2 = new Map();   // path -> {ready, exists, extra, parts: {name: Map(key -> {sort, data, c})}, shown}
  const rowKey = r => (r.grp || '') + '\u0001' + r.id;
  async function p2Fetch(sb, table, collection, hid){
    const out = [];
    for(let from = 0; ; from += 1000){
      let q = sb.from(table).select(table === 'objects' ? 'grp,id,sort,data' : 'id,sort,data').order('sort').range(from, from + 999);
      if(collection) q = q.eq('collection', collection);
      if(hid) q = q.eq('household_id', hid);
      const {data, error} = await q; if(error) throw error;
      out.push(...data); if(data.length < 1000) return out;
    }
  }
  function p2Load(sb, path){
    let st = P2.get(path);
    if(st) return st.ready;
    st = {exists: false, extra: {}, parts: null, shown: null};
    P2.set(path, st);
    st.ready = (async () => {
      const hid = ownerOf(path);
      let cq = sb.from('collections').select('extra').eq('path', path); if(hid) cq = cq.eq('household_id', hid);
      const [{data: col, error}, ...rows] = await Promise.all([cq.maybeSingle()]
        .concat(p2Parts(path).map(([, t, c]) => p2Fetch(sb, t, c, hid))));
      if(error) throw error;
      const parts = {}; p2Parts(path).forEach(([name], i) => { const m = new Map(); rows[i].forEach(r => m.set(rowKey(r), {sort: r.sort, data: r.data, c: canon(r.data)})); parts[name] = m; }); st.parts = parts;
      // (a document kept only as extra, like structure/look, exists once its row does)
      st.exists = !!col || Object.values(st.parts).some(m => m.size > 0); st.extra = (col && col.extra) || {};
      st.shown = canon(p2Shape(path, st));
      return st;
    })();
    st.ready.catch(() => P2.delete(path));
    return st.ready;
  }
  const sorted = m => [...m.values()].sort((a, b) => a.sort - b.sort).map(r => r.data);
  // what the app expects for this document
  function p2Shape(path, st){
    const k = p2Kind(path);
    if(k === 'struct') return sorted(st.parts.rows);
    if(k === 'extra') return st.extra || {};
    if(k === 'knowledge') return {cats: sorted(st.parts.cats), items: sorted(st.parts.items), ...st.extra};
    if(k === 'list') return sorted(st.parts.rows);
    const g = {}; [...st.parts.rows.entries()].sort((a, b) => a[1].sort - b[1].sort).forEach(([key, r]) => { (g[key.split('\u0001')[0]] = g[key.split('\u0001')[0]] || []).push(r.data); });
    return g;
  }
  const p2Value = (path, st) => p2Kind(path) === 'extra' ? JSON.parse(JSON.stringify(p2Shape(path, st))) : p2Kind(path) === 'struct' ? {list: p2Shape(path, st), t: Date.now()} : {v: JSON.stringify(p2Shape(path, st)), t: Date.now()};
  // the app's document -> {part: [[key, grp, id, data], ...]} and extra
  function p2Split(path, value){
    const k = p2Kind(path), ent = (arr, grp) => (Array.isArray(arr) ? arr : []).filter(x => x && x.id != null).map(x => [(grp || '') + '\u0001' + x.id, grp || '', String(x.id), x]);
    if(k === 'struct') return {parts: {rows: ent(value && value.list)}, extra: null};
    if(k === 'extra'){ const {t, ...rest} = value || {}; return {parts: {}, extra: rest}; }
    let v = value && value.v; if(typeof v === 'string'){ try{ v = JSON.parse(v); }catch(e){ v = null; } }
    if(k === 'knowledge'){ const {cats, items, ...extra} = v || {}; return {parts: {cats: ent(cats), items: ent(items)}, extra}; }
    if(k === 'list') return {parts: {rows: ent(v)}, extra: null};
    const rows = []; Object.entries(v && typeof v === 'object' ? v : {}).forEach(([grp, arr]) => rows.push(...ent(arr, grp)));
    return {parts: {rows}, extra: null};
  }
  async function p2Write(sb, path, value){
    const st = await p2Load(sb, path), HO = ownerOf(path);
    const {parts, extra} = p2Split(path, value), undo = [];
    const jobs = [];
    for(const [name, table, collection] of p2Parts(path)){
      const base = st.parts[name], next = new Map(), ups = [], dels = [];
      (parts[name] || []).forEach(([key, grp, id, data], sort) => {
        if(next.has(key)) return;   // the same entry twice in a list: keep the first
        const c = canon(data); next.set(key, {sort, data, c});
        const b = base.get(key);
        if(!b || b.c !== c || b.sort !== sort) ups.push(Object.assign(HO ? {household_id: HO} : {}, collection ? {collection, grp, id, sort, data} : {id, sort, data}));
      });
      base.forEach((b, key) => { if(!next.has(key)) dels.push(key); });
      // what this device knows of the database changes now; it is put back if the write fails
      undo.push([base, new Map(base)]);
      next.forEach((r, key) => base.set(key, r)); dels.forEach(key => base.delete(key));
      const key = (HO ? 'household_id,' : '') + (collection ? 'collection,grp,id' : 'id');
      for(let i = 0; i < ups.length; i += 100) jobs.push(() => sb.from(table).upsert(ups.slice(i, i + 100), {onConflict: key}));
      const byGrp = {}; dels.forEach(key => { const [grp, id] = key.split('\u0001'); (byGrp[grp] = byGrp[grp] || []).push(id); });
      Object.entries(byGrp).forEach(([grp, ids]) => { for(let i = 0; i < ids.length; i += 100){ let q = sb.from(table).delete().in('id', ids.slice(i, i + 100)); if(collection) q = q.eq('collection', collection).eq('grp', grp); if(HO) q = q.eq('household_id', HO); jobs.push(() => q); } });
    }
    const oldExtra = st.extra, newExtra = extra || {};
    if(!st.exists || canon(oldExtra) !== canon(newExtra)) jobs.push(() => sb.from('collections').upsert(Object.assign(HO ? {household_id: HO} : {}, {path, extra: newExtra}), {onConflict: HO ? 'household_id,path' : 'path'}));
    st.extra = newExtra; st.exists = true;
    st.shown = canon(p2Shape(path, st));
    try{
      for(const job of jobs){ const {error} = await job(); if(error) throw error; }
    }catch(e){
      undo.forEach(([m, old]) => { m.clear(); old.forEach((v, k) => m.set(k, v)); }); st.extra = oldExtra;
      st.shown = canon(p2Shape(path, st));
      throw e;
    }
  }
  // live: a row changed on another device (or this one) -> the documents it belongs to are sent to the app again
  let p2Channel = null; const p2Due = new Map();
  function p2Deliver(path){
    clearTimeout(p2Due.get(path));
    p2Due.set(path, setTimeout(() => {
      const st = P2.get(path); if(!st || !st.parts) return;
      const c = canon(p2Shape(path, st)); if(c === st.shown) return;
      st.shown = c; const value = p2Value(path, st);
      (listeners.get(path) || []).forEach(cb => { try{ cb(snap(true, value)); }catch(e){} });
    }, 150));
  }
  function p2Watch(sb){
    if(p2Channel) return;
    p2Channel = sb.channel('phase2');
    Object.keys(TABLE_STRUCT).concat(['categories', 'objects', 'collections']).forEach(table => {
      // (no server filter: deletes are not filtered by the server; the access rules keep other households' rows away,
      // and the check below skips any that still arrive)
      p2Channel.on('postgres_changes', {event: '*', schema: 'public', table}, async p => {
        const row = p.new && Object.keys(p.new).length ? p.new : null, old = p.old || {};
        const r = row || old;
        const path = table === 'collections' ? r.path : TABLE_STRUCT[table] ? 'structure/' + TABLE_STRUCT[table] : table === 'categories' ? 'objects/knowledge' : 'objects/' + r.collection;
        if(!path) return;
        const hid = ownerOf(path);
        if(hid && r.household_id && r.household_id !== hid) return;   // another household's row (or a household's old structure copy)
        const st = P2.get(path); if(!st || !st.parts) return;   // not loaded on this device: nothing to update
        if(table === 'collections'){ if(row){ st.exists = true; st.extra = row.extra || {}; } p2Deliver(path); return; }
        const name = table === 'categories' ? 'cats' : table === 'objects' && r.collection === 'knowledge' ? 'items' : 'rows';
        const key = rowKey(r);
        if(p.eventType === 'DELETE'){ st.parts[name].delete(key); p2Deliver(path); return; }
        let data = row.data, sort = row.sort;
        if(data === undefined){   // very large rows arrive without their contents: read the row
          let q = sb.from(table).select('sort,data').eq('id', row.id); if(table === 'objects') q = q.eq('collection', row.collection).eq('grp', row.grp || ''); if(hid) q = q.eq('household_id', hid);
          const {data: one} = await q.maybeSingle(); if(!one) return; data = one.data; sort = one.sort;
        }
        st.parts[name].set(key, {sort, data, c: canon(data)});
        p2Deliver(path);
      });
    });
    p2Channel.subscribe();
  }

  // ---------- files attached to objects (phase 2: Supabase Storage, private bucket "files") ----------
  // A file is linked as "sbfile:<path>"; opening it asks for a link that works for one hour.
  const assets = {
    async upload(file){
      const {sb} = await start();
      if(STRUCT_MODE) throw new Error('No files in structure mode.');
      const name = String(file.name || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-120) || 'file';
      const path = (HH ? HH + '/' : '') + crypto.randomUUID() + '/' + name;
      const {error} = await sb.storage.from('files').upload(path, file, {contentType: file.type || 'application/octet-stream', upsert: false});
      if(error) throw error;
      return {id: path, url: 'sbfile:' + path};
    },
    async delete(id){ const {sb} = await start(); if(String(id).includes('/')) await sb.storage.from('files').remove([id]); },
    async resolve(url){
      if(!/^sbfile:/.test(url || '')) return url;
      const {sb} = await start();
      const {data, error} = await sb.storage.from('files').createSignedUrl(url.slice(7), 3600);
      if(error) throw error; return data.signedUrl;
    }
  };

  // ---------- documents (table docs) with live updates ----------
  const snap = (exists, data) => ({exists: () => exists, data: () => data});
  const listeners = new Map();   // path -> [callback]
  let docsChannel = null;
  function watchDocs(sb){
    if(docsChannel) return;
    docsChannel = sb.channel('docs').on('postgres_changes', {event: '*', schema: 'public', table: 'docs'}, p => {
      const row = p.new && p.new.path ? p.new : null; if(!row) return;
      (listeners.get(row.path) || []).forEach(cb => { try{ cb(snap(true, row.data)); }catch(e){} });
    }).subscribe();
  }
  // roles/<id> live in the members table (the role an admin gave each person)
  const roleOf = m => m && ['admin', 'editor', 'viewer'].includes(m.role) ? m.role : '';
  function docRef(path){
    const roleId = path.startsWith('roles/') ? path.slice(6) : null;
    return {
      async get(){
        const {sb} = await start();
        if(STRUCT_MODE && !isShared(path)) return snap(false, null);   // structure mode reads nothing else
        if(p2Kind(path) && await isPhase2(sb)){ const st = await p2Load(sb, path); return snap(st.exists, st.exists ? p2Value(path, st) : null); }
        if(roleId){ const {data} = await sb.from('members').select('role').eq('user_id', roleId).maybeSingle(); return snap(!!data, data ? {role: roleOf(data)} : null); }
        const {data, error} = await sb.from('docs').select('data').eq('path', path).maybeSingle();
        if(error) throw error;
        return snap(!!data, data ? data.data : null);
      },
      async set(value){
        const {sb} = await start();
        if(STRUCT_MODE && !isShared(path)) return;   // and writes nothing else
        if(p2Kind(path) && await isPhase2(sb)) return p2Write(sb, path, value);
        if(roleId){
          const role = value && value.role ? value.role : 'pending';
          const {error} = await sb.from('members').update({role}).eq('user_id', roleId);
          if(error) throw error; return;
        }
        const {error} = await sb.from('docs').upsert({path, data: value}, {onConflict: 'path'});
        if(error) throw error;
      },
      onSnapshot(cb, onError){
        let alive = true;
        (async () => {
          try{
            const {sb} = await start();
            if(STRUCT_MODE && !isShared(path)){ if(alive) cb(snap(false, null)); return; }
            if(roleId){
              const first = await this.get(); if(alive) cb(first);
              sb.channel('role-' + roleId).on('postgres_changes', {event: '*', schema: 'public', table: 'members', filter: 'user_id=eq.' + roleId},
                p => { if(alive && p.new) cb(snap(true, {role: roleOf(p.new)})); }).subscribe();
              return;
            }
            if(p2Kind(path) && await isPhase2(sb)) p2Watch(sb); else watchDocs(sb);
            const arr = listeners.get(path) || []; arr.push(cb); listeners.set(path, arr);
            const first = await this.get(); if(alive) cb(first);
          }catch(e){ if(onError) onError(e); }
        })();
        return () => { alive = false; const arr = listeners.get(path) || []; listeners.set(path, arr.filter(x => x !== cb)); };
      }
    };
  }
  // what structure mode may read and write: the structure and the shared look
  function isShared(path){ const k = p2Kind(path); return k === 'struct' || (k === 'extra' && path.startsWith('structure/')); }
  const db = {doc: docRef, collection: c => ({doc: d => docRef(c + '/' + d)})};

  // ---------- the signed-in person ----------
  const userApi = {
    async id(){ return (await start()).user.id; },
    async isOwner(){ const {me} = await start(); return me.role === 'admin'; },
    async canEdit(){ const {me} = await start(); return me.role === 'admin'; },
    async can(what){ const {me} = await start(); return what === 'data.write' ? (me.role === 'admin' || me.role === 'editor') : true; },
    async profiles(ids){
      const {sb} = await start(); const out = {};
      if(STRUCT_MODE) return out;
      let q = sb.from('members').select('user_id,name').in('user_id', ids || []); if(HH) q = q.eq('household_id', HH);
      const {data} = await q;
      (data || []).forEach(m => { out[m.user_id] = {name: m.name}; });
      return out;
    },
    async search(){
      const {sb} = await start();
      if(STRUCT_MODE) return [];
      let q = sb.from('members').select('user_id,name,role').order('name'); if(HH) q = q.eq('household_id', HH);
      const {data} = await q;
      return (data || []).map(m => ({id: m.user_id, name: m.name + (m.role === 'pending' ? ' (waiting for access)' : '')}));
    },
    async signOut(){ const {sb} = await start(); await sb.auth.signOut(); },
    // the household (null before households.sql has run): {id, name, code, modules, systemAdmin}
    async household(){ await start(); return window.HEARTHLOG_HOUSEHOLD || null; },
    // household admins: turn a module on (true) or off for the whole household (supabase/household-modules.sql)
    async setModule(key, on){
      const {sb} = await start(); const h = window.HEARTHLOG_HOUSEHOLD; if(!h || !HH) throw new Error('No household.');
      const {error} = on ? await sb.from('household_modules').upsert({household_id: HH, module: key}, {onConflict: 'household_id,module', ignoreDuplicates: true})
                         : await sb.from('household_modules').delete().eq('household_id', HH).eq('module', key);
      if(error) throw new Error(/row-level security|permission/i.test(error.message || '') ? 'Run supabase/household-modules.sql in the SQL Editor first, so household admins may change modules.' : (error.hint || error.message));
      const set = new Set(h.modules || []); if(on) set.add(key); else set.delete(key); h.modules = [...set];
      return h.modules;
    },
    async newJoinCode(){
      const {sb} = await start(); const {data, error} = await sb.rpc('new_join_code'); if(error) throw new Error(error.hint || error.message);
      if(window.HEARTHLOG_HOUSEHOLD) window.HEARTHLOG_HOUSEHOLD.code = data; return data;
    },
    async renameHousehold(name){
      const {sb} = await start(); const {error} = await sb.rpc('rename_household', {household_name: name}); if(error) throw new Error(error.hint || error.message);
      if(window.HEARTHLOG_HOUSEHOLD) window.HEARTHLOG_HOUSEHOLD.name = String(name).trim();
    }
  };

  // ---------- file downloads ----------
  const downloads = {
    async save({filename, data}){
      const blob = data instanceof Blob ? data : new Blob([typeof data === 'string' ? data : JSON.stringify(data)], {type: 'application/octet-stream'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename || 'download';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  };

  // ---------- Google Calendar (edge function "gcal", one household connection) ----------
  // callTool('Google Calendar', 'list_events' | 'create_event', input) takes the same input as the claude.ai
  // connector, so the calendar code in index.html works unchanged. Errors carry .code and a .hint to show.
  const HINTS = {
    server_not_connected: 'Google Calendar is not connected yet. An admin can connect it on the Calendar page.',
    needs_reauth: 'Google Calendar needs to be connected again. An admin can do it on the Calendar page.',
    not_allowed: 'Only admins and editors can add events to Google Calendar.',
    not_configured: 'Google Calendar is not set up on the server yet. See README, Google Calendar.',
    upstream_error: 'Google Calendar did not answer. Try again in a moment.',
    network: 'Could not reach Google Calendar. Check the connection and try again.'
  };
  async function gcalCall(body){
    const {sb} = await start();
    const {data: {session}} = await sb.auth.getSession();
    let r, out;
    try{
      r = await fetch(SUPABASE_URL + '/functions/v1/gcal', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + (session ? session.access_token : '')}, body: JSON.stringify(body)});
      out = await r.json().catch(() => ({}));
    }catch(e){ r = null; }
    if(!r || r.status === 404){ const e = new Error('Google Calendar is not set up on the server yet.'); e.code = r ? 'not_configured' : 'network'; e.hint = HINTS[e.code]; throw e; }
    if(!r.ok || out.error){
      const er = out.error || {}, e = new Error(er.message || 'Google Calendar refused that.');
      e.code = er.code || 'upstream_error'; e.hint = HINTS[e.code] || er.message || HINTS.upstream_error; throw e;
    }
    return out;
  }
  // household admins: invite someone by email (supabase/functions/invite)
  const invite = {
    send: async email => {
      const {sb} = await start();
      const {data: {session}} = await sb.auth.getSession();
      let r, out = {};
      try{
        r = await fetch(SUPABASE_URL + '/functions/v1/invite', {method: 'POST', headers: {'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + (session ? session.access_token : '')}, body: JSON.stringify({email, redirectTo: location.origin + location.pathname})});
        out = await r.json().catch(() => ({}));
      }catch(e){ r = null; }
      if(!r) throw new Error('Could not reach the server. Check the connection, or the invite function is not set up yet (see README, Invite family members).');
      if(r.status === 404) throw new Error('Inviting is not set up on the server yet (see README, Invite family members).');
      if(!r.ok || out.error) throw new Error((out.error && out.error.message) || 'The invitation could not be sent.');
      return true;
    }
  };
  // "2026-12-01T00:00:00" (local time, as the app sends it) -> exact moment for Google
  const moment = s => { const d = new Date(String(s || '')); return isNaN(d) ? '' : d.toISOString(); };
  const tz = () => { try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Helsinki'; }catch(e){ return 'Europe/Helsinki'; } };
  const gcal = {
    status: () => gcalCall({action: 'status'}),
    async connect(){
      const back = location.origin + location.pathname;
      const {url} = await gcalCall({action: 'connect', returnTo: back});
      location.href = url;
    },
    disconnect: () => gcalCall({action: 'disconnect'}),
    // the person's own Google Calendar (shown only to them), and an admin making their own account the household's
    async myConnect(){
      const {url} = await gcalCall({action: 'myConnect', returnTo: location.origin + location.pathname});
      location.href = url;
    },
    myDisconnect: () => gcalCall({action: 'myDisconnect'}),
    useMine: () => gcalCall({action: 'useMine'}),
    // every calendar the household account can see, and the household's choice of which to show
    calendars: async () => (await gcalCall({action: 'calendars'})).items || [],
    setCalendars: async list => (await gcalCall({action: 'setCalendars', calendars: list})).calendars || [],
    async callTool(server, tool, input){
      if(server !== 'Google Calendar'){ const e = new Error(server + ' is not available here.'); e.code = 'server_not_connected'; throw e; }
      input = input || {};
      if(tool === 'list_events'){
        const out = await gcalCall({action: 'list', timeMin: moment(input.startTime), timeMax: moment(input.endTime), orderBy: input.orderBy, maxResults: input.pageSize,
          eventTypes: (input.eventType || []).map(t => String(t).toLowerCase())});
        let items = (out.items || []).map(e => ({...e, eventType: String(e.eventType || 'default').toUpperCase()}));
        // the same birthday can sit in several calendars: keep one
        if((input.eventType || []).length){ const seen = new Set(); items = items.filter(e => { const k = (e.summary || '') + '|' + ((e.start && (e.start.date || e.start.dateTime)) || '').slice(0, 10); if(seen.has(k)) return false; seen.add(k); return true; }); }
        return {payload: {items}};
      }
      if(tool === 'create_event'){
        const day = s => String(s || '').slice(0, 10);
        const ev = {summary: input.summary, description: input.description || ''};
        if(input.allDay){ ev.start = {date: day(input.startTime)}; ev.end = {date: day(input.endTime)}; }
        else{ ev.start = {dateTime: input.startTime, timeZone: tz()}; ev.end = {dateTime: input.endTime, timeZone: tz()}; }
        if(Array.isArray(input.recurrenceData)) ev.recurrence = input.recurrenceData;
        return {payload: (await gcalCall({action: 'create', event: ev, calendarId: input.calendarId || ''})).event};
      }
      const e = new Error('Not available here.'); e.code = 'not_in_manifest'; throw e;
    }
  };

  // Google Drive and Claude (mcp, sample) are claude.ai services and are not used outside claude.ai.
  window.HEARTHLOG_HOST = 'supabase';
  window.claude = {
    use: async name => {
      if(name === 'db'){ await start(); return db; }
      if(name === 'user'){ await start(); return userApi; }
      if(name === 'downloads') return downloads;
      if(name === 'gcal'){ await start(); return STRUCT_MODE ? null : gcal; }
      if(name === 'invite'){ await start(); return STRUCT_MODE || !HH ? null : invite; }
      if(name === 'assets'){ const {sb} = await start(); if(STRUCT_MODE) return null; return await isPhase2(sb) ? assets : null; }
      return null;
    }
  };
  window.HEARTHLOG_READY = start();   // show the sign-in screen right away; index.html starts the app once this is done
})();
