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
  .sb-card .ok{color:#33704f}`;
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
        <form id="sb-form" class="sb-form" style="display:grid;gap:12px" autocomplete="on">
          <label>Email<input id="sb-email" type="email" required autocomplete="email"></label>
          <label>Password<input id="sb-pass" type="password" required minlength="6" autocomplete="current-password"></label>
          <div class="row"><button class="pri" type="submit">Sign in</button><button type="button" id="sb-new">Create account</button></div>
          <div class="msg" id="sb-msg" aria-live="polite"></div>
        </form>`);
      const msg = (t, ok) => { const m = v.querySelector('#sb-msg'); m.textContent = t; m.classList.toggle('ok', !!ok); };
      const vals = () => ({email: v.querySelector('#sb-email').value.trim(), password: v.querySelector('#sb-pass').value});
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

  async function waitApproval(sb, user){
    await bodyReady();
    veil(`<h1 id="sb-h">Almost there</h1><p>You are signed in as <strong>${esc(user.email || '')}</strong>.</p>
      <p>An admin of this household needs to give you access in Settings, Access. This page opens by itself once they have.</p>
      <div class="row"><button type="button" id="sb-out">Sign out</button></div>`);
    document.getElementById('sb-out').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
    return new Promise(resolve => {
      const ch = sb.channel('me-' + user.id).on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'members', filter: 'user_id=eq.' + user.id},
        p => { if(p.new && p.new.role && p.new.role !== 'pending'){ sb.removeChannel(ch); resolve(p.new); } }).subscribe();
      const poll = setInterval(async () => {
        const {data} = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle();
        if(data && data.role !== 'pending'){ clearInterval(poll); sb.removeChannel(ch); resolve(data); }
      }, 15000);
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
  let ready = null;
  function start(){
    return ready || (ready = (async () => {
      const {createClient} = await import(LIB);
      const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}});
      let {data: {session}} = await sb.auth.getSession();
      if(!session) session = await signIn(sb);
      const user = session.user;
      let {data: me, error: e1} = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle();
      if(e1) await problem(sb, 'Could not read the members table', e1);
      if(!me){
        const {error: e2} = await sb.from('members').insert({user_id: user.id, name: (user.user_metadata && user.user_metadata.name) || (user.email || '').split('@')[0]});
        if(e2) await problem(sb, 'Could not add you to the household', e2);
        ({data: me} = await sb.from('members').select('*').eq('user_id', user.id).maybeSingle());
        if(!me) await problem(sb, 'Your account was not added to the members table', null);
      }
      if(me.role === 'pending') me = await waitApproval(sb, user);
      unveil();
      sb.auth.onAuthStateChange(ev => { if(ev === 'SIGNED_OUT') location.reload(); });
      return {sb, user, me};
    })());
  }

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
        if(roleId){ const {data} = await sb.from('members').select('role').eq('user_id', roleId).maybeSingle(); return snap(!!data, data ? {role: roleOf(data)} : null); }
        const {data, error} = await sb.from('docs').select('data').eq('path', path).maybeSingle();
        if(error) throw error;
        return snap(!!data, data ? data.data : null);
      },
      async set(value){
        const {sb} = await start();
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
            if(roleId){
              const first = await this.get(); if(alive) cb(first);
              sb.channel('role-' + roleId).on('postgres_changes', {event: '*', schema: 'public', table: 'members', filter: 'user_id=eq.' + roleId},
                p => { if(alive && p.new) cb(snap(true, {role: roleOf(p.new)})); }).subscribe();
              return;
            }
            watchDocs(sb);
            const arr = listeners.get(path) || []; arr.push(cb); listeners.set(path, arr);
            const first = await this.get(); if(alive) cb(first);
          }catch(e){ if(onError) onError(e); }
        })();
        return () => { alive = false; const arr = listeners.get(path) || []; listeners.set(path, arr.filter(x => x !== cb)); };
      }
    };
  }
  const db = {doc: docRef, collection: c => ({doc: d => docRef(c + '/' + d)})};

  // ---------- the signed-in person ----------
  const userApi = {
    async id(){ return (await start()).user.id; },
    async isOwner(){ const {me} = await start(); return me.role === 'admin'; },
    async canEdit(){ const {me} = await start(); return me.role === 'admin'; },
    async can(what){ const {me} = await start(); return what === 'data.write' ? (me.role === 'admin' || me.role === 'editor') : true; },
    async profiles(ids){
      const {sb} = await start(); const out = {};
      const {data} = await sb.from('members').select('user_id,name').in('user_id', ids || []);
      (data || []).forEach(m => { out[m.user_id] = {name: m.name}; });
      return out;
    },
    async search(){
      const {sb} = await start();
      const {data} = await sb.from('members').select('user_id,name,role').order('name');
      return (data || []).map(m => ({id: m.user_id, name: m.name + (m.role === 'pending' ? ' (waiting for access)' : '')}));
    },
    async signOut(){ const {sb} = await start(); await sb.auth.signOut(); }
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

  // Google Drive and Claude (mcp, sample) are claude.ai services: not available here yet.
  window.HEARTHLOG_HOST = 'supabase';
  window.claude = {
    use: async name => {
      if(name === 'db'){ await start(); return db; }
      if(name === 'user'){ await start(); return userApi; }
      if(name === 'downloads') return downloads;
      if(name === 'gcal'){ await start(); return gcal; }
      return null;
    }
  };
  start();   // show the sign-in screen right away
})();
