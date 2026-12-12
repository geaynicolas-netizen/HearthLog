// Hearthlog: Google Calendar: connection, calendars, month / week / day views.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- Google Calendar connection ----------
  const GC = {mcp: null, on: false, state: 'idle', msg: '', events: [], range: '', pending: '', up: [], bd: [], sideOk: false, bdOk: false, email: '', canManage: false, cals: [], filter: '',
    house: false, mine: {connected: false, email: ''}, canUseMine: false};
  // Supabase version: the household calendar (GC.house, everyone sees it) and, for each person, their own Google
  // Calendar (GC.mine, only they see it; its calendars come with mine: true)
  // Supabase version: one Google Calendar for the whole household, connected by an admin (see supabase-adapter.js)
  const GC_SB = window.HEARTHLOG_HOST === 'supabase';
  if(!GC_SB){ try{ GC.on = localStorage.getItem('hearthbook-gcal-on') === '1'; }catch(e){} }
  try{ GC.filter = localStorage.getItem('hearthbook-gcal-filter') || ''; }catch(e){}
  // the household's calendars (Supabase version): label, colour, and a filter to show one of them
  const GC_PALETTE = ['#7fb69a', '#8fb3d9', '#e0a982', '#c39bd3', '#e3c66f', '#e59a9a'];
  const gcCalOf = id => GC.cals.find(c => c.id === id) || null;
  const gcColor = id => { const i = GC.cals.findIndex(c => c.id === id), c = GC.cals[i]; return (c && c.color) || GC_PALETTE[(i < 0 ? 0 : i) % GC_PALETTE.length]; };
  const gcTint = (hex, a) => { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''); return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : ''; };
  const gcShown = ev => !GC.filter || !ev.cal || ev.cal === GC.filter;
  function gcSetCals(list){
    GC.cals = Array.isArray(list) ? list : [];
    if(GC.filter && !gcCalOf(GC.filter)) GC.filter = '';
  }
  function gcPaintCals(){
    const box = document.getElementById('gcalCals'); if(!box) return;
    box.hidden = !(GC_SB && GC.on && GC.cals.length > 1);
    if(box.hidden){ box.innerHTML = ''; return; }
    const chip = (id, label, color) => `<button type="button" class="gcal-cal" data-gc-filter="${esc(id)}" aria-pressed="${GC.filter === id}">${color ? `<span class="gcal-dot" style="background:${esc(color)}"></span>` : ''}${esc(label)}</button>`;
    box.innerHTML = chip('', 'Everyone', '') + GC.cals.map(c => chip(c.id, c.label || 'Calendar', gcColor(c.id))).join('');
  }
  const pad2 = n => String(n).padStart(2, '0');
  const isoDay = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const dayFromISO = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };

  async function getMcp(){
    if(GC.mcp !== null) return GC.mcp;
    try{ GC.mcp = (window.claude && await window.claude.use(GC_SB ? 'gcal' : 'mcp')) || false; }catch(e){ GC.mcp = false; }
    return GC.mcp;
  }
  async function gcalList(input){
    const mcp = await getMcp();
    if(!mcp) throw new Error('unavailable');
    let res;
    if(typeof mcp.callTool === 'function'){
      res = await mcp.callTool('Google Calendar', 'list_events', input);
    }else{
      const srv = await mcp.server('Google Calendar');
      res = await srv.list_events(input);
    }
    let p = res && res.payload !== undefined ? res.payload : res;
    if(typeof p === 'string'){ try{ p = JSON.parse(p); }catch(e){ p = {}; } }
    return p;
  }
  function gcNorm(p){
    if(p && Array.isArray(p.content)){
      const t = p.content.map(c => c.text || '').join('');
      try{ p = JSON.parse(t); }catch(e){}
    }
    const arr = Array.isArray(p) ? p : ((p && (p.items || p.events)) || []);
    return arr.map(e => {
      const s = e.start || {}, en = e.end || {};
      const start = s.dateTime || s.date || e.startTime || '';
      if(!start) return null;
      return {
        id: e.id || (start + (e.summary || '')),
        name: e.summary || e.title || '(No title)',
        allDay: (!!s.date && !s.dateTime) || start.length <= 10,
        start,
        end: en.dateTime || en.date || '',
        type: e.eventType || 'DEFAULT',
        cal: e.calendarId || '',
        busy: !!e.busyOnly
      };
    }).filter(Boolean);
  }
  function gcDays(ev){
    if(!ev.allDay) return [isoDay(new Date(ev.start))];
    const out = [], s = dayFromISO(ev.start), e = ev.end ? dayFromISO(ev.end) : addDays(s, 1);
    for(let d = s, n = 0; d < e && n < 31; d = addDays(d, 1), n++) out.push(isoDay(d));
    return out.length ? out : [isoDay(s)];
  }
  function gcTimeOf(ev){
    if(ev.allDay) return '';
    const d = new Date(ev.start);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function gcRange(){
    if(view === 'month'){ const s = mondayOf(new Date(anchor.getFullYear(), anchor.getMonth(), 1)); return [s, addDays(s, 42)]; }
    if(view === 'week'){ const s = mondayOf(anchor); return [s, addDays(s, 7)]; }
    return [anchor, addDays(anchor, 1)];
  }
  function gcStatus(){
    const el = document.getElementById('gcalStatus'), btn = document.getElementById('gcalConnect');
    if(!el) return;
    const text = {
      idle: 'Not connected',
      loading: 'Loading from Google Calendar...',
      ok: 'Synced with Google Calendar' + (GC.email ? ' (' + GC.email + ')' : ''),
      error: GC.msg || 'Could not reach Google Calendar. Check the connection and try again.',
      na: 'Google Calendar is not available in this view.'
    };
    el.textContent = GC.on || GC.state !== 'idle' ? text[GC.state] : text.idle;
    // with only their own calendar on, an admin can still connect the household's
    const houseOff = GC_SB && GC.on && !GC.house;
    btn.textContent = houseOff ? 'Connect household calendar' : 'Connect Google Calendar'; btn.hidden = houseOff ? !GC.canManage : !!GC.on;
    { const d = document.getElementById('gcalDisconnect'); if(d) d.hidden = !(GC_SB && GC.house && GC.canManage); }
    { const pk = document.getElementById('gcalPick'); if(pk) pk.hidden = !(GC_SB && GC.house && GC.canManage); }
    { const m = document.getElementById('gcalMine'); if(m) m.hidden = !GC_SB || GC.mine.connected || GC.state === 'na'; }
    { const m = document.getElementById('gcalMineOff'); if(m){ m.hidden = !(GC_SB && GC.mine.connected); m.title = GC.mine.email ? 'Your own calendar: ' + GC.mine.email : ''; } }
    { const u = document.getElementById('gcalUseMine'); if(u) u.hidden = !(GC_SB && GC.canUseMine); }
    gcPaintCals();
    { const r = document.getElementById('gcalRefresh'); if(r){ r.hidden = !GC.on; r.classList.toggle('spin', GC.state === 'loading'); r.onclick = () => gcConnect(); } }
  }
  function gcFail(err){
    if(err && err.message === 'unavailable'){ GC.state = 'na'; return; }
    GC.state = 'error';
    GC.msg = (err && err.hint) || '';
  }
  async function gcLoad(){
    if(!GC.on) return;
    const [from, to] = gcRange();
    const key = `${isoDay(from)}/${isoDay(to)}`;
    if(GC.pending === key || (GC.range === key && GC.state === 'ok')) return;
    GC.pending = key;
    GC.state = 'loading'; gcStatus();
    try{
      const p = await gcalList({startTime: `${isoDay(from)}T00:00:00`, endTime: `${isoDay(to)}T00:00:00`, orderBy: 'startTime', pageSize: 250});
      GC.events = gcNorm(p); GC.range = key; GC.state = 'ok';
    }catch(err){ gcFail(err); }
    GC.pending = '';
    gcStatus();
    paintGcal();
    const [f2, t2] = gcRange();
    if(`${isoDay(f2)}/${isoDay(t2)}` !== key) gcLoad();
  }
  function paintGcal(){
    document.querySelectorAll('.evchip, .allday-strip').forEach(n => n.remove());
    if(!GC.events.length) return;
    const by = {};
    GC.events.filter(gcShown).forEach(ev => gcDays(ev).forEach(k => (by[k] = by[k] || []).push(ev)));
    const mk = ev => {
      const c = document.createElement('div');
      c.className = 'evchip';
      const t = gcTimeOf(ev);
      c.textContent = (t ? t + ' ' : '') + ev.name;
      const cal = ev.cal && gcCalOf(ev.cal);
      c.title = c.textContent + (cal && GC.cals.length > 1 ? ' · ' + (cal.label || 'Calendar') : '');
      if(cal && GC.cals.length > 1){ const col = gcColor(ev.cal); c.style.borderLeftColor = col; c.style.background = gcTint(col, .2) || ''; }
      if(ev.busy) c.style.fontStyle = 'italic';
      return c;
    };
    if(view === 'day'){
      const list = by[isoDay(anchor)] || [];
      const all = list.filter(e => e.allDay);
      if(all.length){
        const strip = document.createElement('div');
        strip.className = 'allday-strip';
        all.forEach(e => strip.appendChild(mk(e)));
        const hours = calBody.querySelector('.hours');
        if(hours) hours.before(strip);
      }
      list.filter(e => !e.allDay).forEach(e => {
        const cell = calBody.querySelector(`i[data-h="${new Date(e.start).getHours()}"]`);
        if(cell) cell.appendChild(mk(e));
      });
      return;
    }
    const max = view === 'month' ? 3 : 20;
    calBody.querySelectorAll('[data-date]').forEach(cell => {
      const list = by[cell.dataset.date] || [];
      list.slice(0, max).forEach(e => cell.appendChild(mk(e)));
      if(list.length > max){
        const m = document.createElement('div');
        m.className = 'evchip more';
        m.textContent = `+${list.length - max} more`;
        cell.appendChild(m);
      }
    });
  }
  function gcNotes(){
    const set = (id, text) => { const n = document.querySelector(`#${id} ~ .side-note`); if(n) n.textContent = text; };
    if(GC.sideOk) set('list-events', 'Synced from Google Calendar, plus events you add here.');
    if(GC.bdOk) set('list-birthdays', 'Contacts with the birthday toggle on, Google Calendar and birthdays added here.');
  }
  async function gcLoadSide(){
    if(!GC.on) return;
    const t = startOfDay(new Date()), end = addDays(t, 60);
    const base = {startTime: `${isoDay(t)}T00:00:00`, endTime: `${isoDay(end)}T00:00:00`, pageSize: 50};
    const [up, bd] = await Promise.allSettled([
      gcalList({...base, orderBy: 'startTime'}),
      gcalList({...base, eventType: ['BIRTHDAY']})
    ]);
    if(up.status === 'fulfilled'){
      GC.up = gcNorm(up.value).filter(e => e.type !== 'BIRTHDAY').map(e => ({
        it: {id: e.id, name: e.name, time: gcTimeOf(e), g: true, cal: e.cal},
        d: e.allDay ? dayFromISO(e.start) : startOfDay(new Date(e.start))
      })).filter(r => r.d >= t);
      GC.sideOk = true;
    }
    if(bd.status === 'fulfilled'){
      GC.bd = gcNorm(bd.value).map(e => ({
        it: {id: e.id, name: e.name, time: '', g: true, date: e.start.slice(0, 10)},
        d: e.allDay ? nextBirthday(e.start.slice(0, 10)) : startOfDay(new Date(e.start))
      }));
      GC.bdOk = true;
    }
    gcNotes();
    renderSide();
  }
  function gcTakeStatus(st){
    GC.canManage = !!st.canManage; GC.email = st.email || ''; gcSetCals(st.calendars);
    GC.house = !!st.connected; GC.mine = st.mine || {connected: false, email: ''}; GC.canUseMine = !!st.canUseMine;
  }
  async function gcConnect(e){
    if(GC_SB){
      // the household connection: an admin connects it once with Google; everyone else just uses it.
      // (Only the Connect button opens Google; refreshing with only one's own calendar on just reloads.)
      const pressed = !!(e && e.currentTarget && e.currentTarget.id === 'gcalConnect');
      const g = await getMcp();
      let st = null;
      try{ st = g && await g.status(); }catch(e){ gcFail(e); gcStatus(); return; }
      if(!st){ GC.state = 'na'; gcStatus(); return; }
      gcTakeStatus(st);
      if(!st.connected && (pressed || !GC.mine.connected)){
        if(st.canManage){
          GC.state = 'loading'; gcStatus(); document.getElementById('gcalStatus').textContent = 'Opening Google…';
          try{ await g.connect(); }catch(e){ gcFail(e); gcStatus(); }
          return;
        }
        GC.state = 'error'; GC.msg = 'Google Calendar is not connected yet. Ask an admin to connect it here.'; gcStatus(); return;
      }
    }
    GC.on = true;
    try{ localStorage.setItem('hearthbook-gcal-on', '1'); }catch(e){}
    GC.range = '';
    GC.state = 'loading'; gcStatus();
    await Promise.all([gcLoad(), gcLoadSide()]);
  }
  document.getElementById('gcalConnect').addEventListener('click', gcConnect);
  gcStatus();
  if(GC_SB){
    // back from Google after "Connect", or a normal start: use the household connection if there is one
    const back = new URLSearchParams(location.search).get('gcal');
    if(back){ try{ const u = new URL(location.href); u.searchParams.delete('gcal'); history.replaceState(null, '', u.toString()); }catch(e){} }
    (async () => {
      const g = await getMcp(); if(!g) return;
      let st; try{ st = await g.status(); }catch(e){ return; }
      gcTakeStatus(st);
      if(st.connected || GC.mine.connected){
        GC.on = true; GC.range = ''; gcStatus(); await Promise.all([gcLoad(), gcLoadSide()]); CW.ok = false; try{ loadWeekGcal(); }catch(e){}
        const fresh = GC.cals.length <= 1 && (!GC.cals[0] || GC.cals[0].id === 'primary');
        if(back === 'connected' && GC.canManage && fresh && GC.house) gcOpenPicker();
      }
      else if(back && back !== 'connected' && back !== 'mine'){ GC.state = 'error'; GC.msg = back === 'cancelled' ? 'Google Calendar was not connected: the Google page was closed or not allowed.' : 'Google Calendar could not be connected. Try again.'; }
      gcStatus();
    })();
    document.getElementById('gcalCals').addEventListener('click', e => {
      const b = e.target.closest('[data-gc-filter]'); if(!b) return;
      GC.filter = b.dataset.gcFilter;
      try{ localStorage.setItem('hearthbook-gcal-filter', GC.filter); }catch(e){}
      gcPaintCals(); paintGcal(); renderSide();
    });
    const cd = document.getElementById('gcCalDlg'), cl = document.getElementById('gcCalList'), cm = document.getElementById('gcCalMsg');
    let pickAll = [];
    const roleText = r => r === 'owner' ? '' : r === 'writer' ? 'Shared with you' : r === 'reader' ? 'Read only' : r === 'freeBusyReader' ? 'Busy times only' : '';
    function paintPick(){
      if(!pickAll.length){ cl.innerHTML = '<p class="dlg-hint">This Google account has no calendars.</p>'; return; }
      cl.innerHTML = pickAll.map((c, i) => {
        const cur = GC.cals.find(x => !x.mine && (x.id === c.id || (c.primary && x.id === 'primary'))), on = !!cur, canWrite = c.accessRole === 'owner' || c.accessRole === 'writer';
        const def = cur && cur.writeDefault && canWrite;
        return `<div class="gc-row" data-i="${i}"${on ? '' : ' data-off'}>
          <input type="checkbox" class="gc-on" id="gcOn${i}" ${on ? 'checked' : ''} aria-label="Show ${esc(c.name || 'calendar')}">
          <label class="gc-name" for="gcOn${i}"><span class="gcal-dot" style="background:${esc(c.color || GC_PALETTE[i % GC_PALETTE.length])}"></span>${esc(c.name || 'Calendar')}${c.primary ? ' <span class="muted small">(main)</span>' : ''}${roleText(c.accessRole) ? ` <span class="muted small">${roleText(c.accessRole)}</span>` : ''}</label>
          <div class="gc-more">
            <label class="gc-def" style="gap:8px">Whose <input class="txt gc-label" type="text" maxlength="40" value="${esc(cur && cur.label && cur.label !== 'Calendar' ? cur.label : (c.name && !/@/.test(c.name) ? c.name : ''))}" aria-label="Whose calendar ${esc(c.name || '')} is" placeholder="Name or Household"></label>
            ${canWrite ? `<label class="gc-def"><input type="radio" name="gcDef" class="gc-defin" ${def ? 'checked' : ''}> New events here</label>` : ''}
          </div></div>`;
      }).join('');
      if(!cl.querySelector('.gc-defin:checked')){ const f = [...cl.querySelectorAll('.gc-row:not([data-off]) .gc-defin')][0]; if(f) f.checked = true; }
    }
    cl.addEventListener('change', e => {
      if(!e.target.classList.contains('gc-on')) return;
      const row = e.target.closest('.gc-row'); row.toggleAttribute('data-off', !e.target.checked);
      const d = row.querySelector('.gc-defin'); if(d && !e.target.checked && d.checked){ d.checked = false; const f = cl.querySelector('.gc-row:not([data-off]) .gc-defin'); if(f) f.checked = true; }
    });
    async function gcOpenPicker(){
      cm.textContent = ''; cl.innerHTML = '<p class="dlg-hint">Loading…</p>'; cd.showModal();
      try{ const g = await getMcp(); pickAll = await g.calendars(); paintPick(); }
      catch(e){ cl.innerHTML = ''; cm.textContent = (e && e.hint) || 'Could not load the calendars.'; }
    }
    window.gcOpenPicker = gcOpenPicker;
    document.getElementById('gcalPick').addEventListener('click', gcOpenPicker);
    document.getElementById('gcCalCancel').addEventListener('click', () => cd.close());
    document.getElementById('gcCalForm').addEventListener('submit', async e => {
      e.preventDefault();
      const list = [...cl.querySelectorAll('.gc-row')].filter(r => !r.hasAttribute('data-off')).map(r => {
        const c = pickAll[+r.dataset.i], d = r.querySelector('.gc-defin');
        return {id: c.id, label: r.querySelector('.gc-label').value.trim() || c.name || 'Calendar', color: c.color || '', writeDefault: !!(d && d.checked), busyOnly: c.accessRole === 'freeBusyReader'};
      });
      if(!list.length){ cm.textContent = 'Choose at least one calendar.'; return; }
      const save = document.getElementById('gcCalSave'); save.disabled = true; cm.textContent = 'Saving…';
      try{
        const g = await getMcp(); await g.setCalendars(list);
        cd.close();
        await gcReload();   // the household's calendars and the person's own, as the server now has them
      }catch(err){ cm.textContent = (err && err.hint) || 'Could not save the calendars.'; }
      finally{ save.disabled = false; }
    });
    // a question in the app's own dialog; resolves true when the person presses the action
    const ad = document.getElementById('gcAskDlg');
    const ask = (title, what, ok) => new Promise(res => {
      document.getElementById('gcAskTitle').textContent = title; document.getElementById('gcAskWhat').textContent = what;
      const okb = document.getElementById('gcAskOk'), cb = document.getElementById('gcAskCancel');
      okb.textContent = ok;
      const done = v => { okb.onclick = cb.onclick = ad.onclose = null; if(ad.open) ad.close(); res(v); };
      okb.onclick = () => done(true); cb.onclick = () => done(false); ad.onclose = () => done(false);
      ad.showModal();
    });
    const gcReload = async () => {
      const g = await getMcp(); let st; try{ st = await g.status(); }catch(e){ gcFail(e); gcStatus(); return; }
      gcTakeStatus(st); GC.on = GC.house || GC.mine.connected; GC.range = ''; GC.events = []; GC.up = []; GC.bd = [];
      if(GC.on){ GC.state = 'loading'; gcStatus(); await Promise.all([gcLoad(), gcLoadSide()]); } else { GC.state = 'idle'; paintGcal(); renderSide(); }
      CW.ok = false; try{ loadWeekGcal(); }catch(e){}
      gcStatus();
    };
    // the person's own Google Calendar: Google suggests the account they signed in with
    document.getElementById('gcalMine').addEventListener('click', async () => {
      document.getElementById('gcalStatus').textContent = 'Opening Google…';
      try{ const g = await getMcp(); await g.myConnect(); }catch(e){ gcFail(e); gcStatus(); }
    });
    document.getElementById('gcalMineOff').addEventListener('click', async () => {
      if(!await ask('Hide your own calendar?', 'Hearthlog stops showing ' + (GC.mine.email || 'your own Google Calendar') + ' to you. Nothing is deleted in Google Calendar, and the household calendar stays. You can show it again later.', 'Hide')) return;
      try{ const g = await getMcp(); await g.myDisconnect(); }catch(e){ gcFail(e); gcStatus(); return; }
      if(GC.filter && (gcCalOf(GC.filter) || {}).mine) GC.filter = '';
      await gcReload();
    });
    // an admin who uses their own Google Calendar can make that account the household's, then choose which of its calendars everyone sees
    document.getElementById('gcalUseMine').addEventListener('click', async () => {
      const what = GC.house
        ? 'The household calendar changes from ' + (GC.email || 'the connected Google account') + ' to your account ' + (GC.mine.email || '') + '. Next, you choose which of your calendars everyone in the household sees; the others stay only yours.'
        : 'Your account ' + (GC.mine.email || '') + ' becomes the household calendar. Next, you choose which of your calendars everyone in the household sees; the others stay only yours.';
      if(!await ask('Use your Google account for the household?', what, 'Use my account')) return;
      try{ const g = await getMcp(); await g.useMine(); }catch(e){ gcFail(e); gcStatus(); return; }
      await gcReload();
      gcOpenPicker();
    });
    const dd = document.getElementById('gcDisDlg');
    document.getElementById('gcalDisconnect').addEventListener('click', () => {
      document.getElementById('gcDisWhat').textContent = 'Hearthlog stops reading ' + (GC.email || 'the household Google Calendar') + ' on every device. Nothing is deleted in Google Calendar. An admin can connect it again later.';
      dd.showModal();
    });
    document.getElementById('gcDisCancel').addEventListener('click', () => dd.close());
    document.getElementById('gcDisOk').addEventListener('click', async () => {
      dd.close();
      try{ const g = await getMcp(); await g.disconnect(); }catch(e){ gcFail(e); gcStatus(); return; }
      GC.on = false; GC.state = 'idle'; GC.email = ''; GC.events = []; GC.up = []; GC.bd = []; GC.range = ''; GC.sideOk = GC.bdOk = false; GC.cals = []; GC.filter = '';
      CW.gcal = []; CW.ok = false;
      gcStatus(); paintGcal(); renderSide(); try{ renderCharWeek(); }catch(e){}
      if(GC.mine.connected) await gcReload();   // their own calendar still shows
    });
  }

  // ---------- calendar ----------
  const DOW = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const calBody = document.getElementById('calBody');
  // tapping (or clicking) a calendar icon shows which events it stands for; another tap anywhere closes it
  (() => {
    let pop = null;
    const close = () => { if(pop){ pop.remove(); pop = null; } };
    const open = m => {
      const same = pop && pop._for === m; close(); if(same) return;
      pop = document.createElement('div'); pop.className = 'dmark-pop'; pop.setAttribute('role', 'status'); pop.textContent = m.dataset.tip || m.title; pop._for = m;
      document.body.appendChild(pop);
      const r = m.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      pop.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
      pop.style.top = (r.bottom + 6 + h > window.innerHeight ? r.top - h - 6 : r.bottom + 6) + 'px';
    };
    calBody.addEventListener('click', e => { const m = e.target.closest('.dmark'); if(!m) return; e.stopPropagation(); open(m); });
    calBody.addEventListener('keydown', e => { const m = e.target.closest && e.target.closest('.dmark'); if(m && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); open(m); } });
    document.addEventListener('click', e => { if(pop && !e.target.closest('.dmark')) close(); });
    window.addEventListener('scroll', close, true); window.addEventListener('resize', close);
  })();
  const calTitle = document.getElementById('calTitle');
  const viewBtns = [...document.querySelectorAll('[data-view]')];
  let view = 'month';
  let anchor = startOfDay(new Date());

  function startOfDay(d){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function sameDay(a, b){ return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function mondayOf(d){ return addDays(d, -((d.getDay() + 6) % 7)); }

  function renderMonth(){
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = mondayOf(first);
    const today = startOfDay(new Date());
    calTitle.textContent = `${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`;
    let html = '<div class="grid">';
    DOW.forEach(d => html += `<div class="dow">${d}</div>`);
    for(let i = 0; i < 42; i++){
      const d = addDays(start, i);
      const cls = ['cell'];
      if(d.getMonth() !== anchor.getMonth()) cls.push('out');
      if(sameDay(d, today)) cls.push('today');
      html += `<div class="${cls.join(' ')}" data-date="${isoDay(d)}" aria-label="${d.getDate()} ${MONTHS[d.getMonth()]}"><span class="daynum">${d.getDate()}</span></div>`;
    }
    calBody.innerHTML = html + '</div>';
  }

  function renderWeek(){
    const start = mondayOf(anchor);
    const end = addDays(start, 6);
    const today = startOfDay(new Date());
    calTitle.textContent = start.getMonth() === end.getMonth()
      ? `${start.getDate()} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`
      : `${start.getDate()} ${MONTHS[start.getMonth()].slice(0,3)} – ${end.getDate()} ${MONTHS[end.getMonth()].slice(0,3)} ${end.getFullYear()}`;
    let html = '<div class="grid">';
    for(let i = 0; i < 7; i++){
      const d = addDays(start, i);
      const on = sameDay(d, today);
      html += `<div class="dow wk-head">${DOW[i]}<br><span class="daynum" style="${on ? 'background:var(--accent);color:#fff;' : ''}">${d.getDate()}</span></div>`;
    }
    for(let i = 0; i < 7; i++){
      const d = addDays(start, i);
      html += `<div class="cell wk${sameDay(d, today) ? ' today' : ''}" data-date="${isoDay(d)}" aria-label="${DOW[i]} ${d.getDate()} ${MONTHS[d.getMonth()]}"></div>`;
    }
    calBody.innerHTML = html + '</div>';
  }

  function renderDay(){
    const today = startOfDay(new Date());
    calTitle.textContent = `${WEEKDAYS[anchor.getDay()]}, ${anchor.getDate()} ${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`;
    let rows = '';
    for(let h = 0; h < 24; h++){
      rows += `<div class="hour"><span>${String(h).padStart(2,'0')}:00</span><i data-h="${h}"></i></div>`;
    }
    calBody.innerHTML = `<div class="day-head"><span>${esc(calTitle.textContent)}</span><span class="tag">${sameDay(anchor, today) ? 'Today' : ''}</span></div>
      <div class="hours">${rows}</div>`;
  }

  function renderCal(){
    if(view === 'month') renderMonth();
    else if(view === 'week') renderWeek();
    else renderDay();
    paintGcal();
    paintMarks();
    gcLoad();
    viewBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  }

  function step(n){
    if(view === 'day') anchor = addDays(anchor, n);
    else if(view === 'week') anchor = addDays(anchor, 7 * n);
    else anchor = new Date(anchor.getFullYear(), anchor.getMonth() + n, 1);
    renderCal();
  }

  document.getElementById('calPrev').addEventListener('click', () => step(-1));
  document.getElementById('calNext').addEventListener('click', () => step(1));
  document.getElementById('calToday').addEventListener('click', () => { anchor = startOfDay(new Date()); renderCal(); });
  viewBtns.forEach(b => b.addEventListener('click', () => { view = b.dataset.view; renderCal(); }));

  renderCal();
  render();

  // ---------- professions ----------
  const PKEY = 'hearthbook-professions-v1';
  const PALETTE = ['#33704f', '#3d6e8f', '#b5552b', '#b8892a', '#7a4a9a', '#6b4a2b', '#5d7f8a', '#a2573f'];

  function loadP(){
    try{
      const raw = localStorage.getItem(PKEY);
      if(raw){
        const arr = JSON.parse(raw);
        arr.forEach(p => { delete p.main; }); // there is no primary profession any more
        arr.forEach(p => { ['fish', 'contacts'].forEach(k => { if(p[k] && p[k].length){ (OB.legacy[k] = OB.legacy[k] || {})[p.id] = p[k]; } p[k] = []; }); });
        return arr;
      }
    }catch(e){}
    return [];
  }
  let P = loadP();
