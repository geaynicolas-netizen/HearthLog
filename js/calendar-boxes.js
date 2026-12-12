// Hearthlog: Calendar side boxes: upcoming events, birthdays, sports.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- calendar side boxes: events, birthdays, sports ----------
  const EV_KEY = 'hearthbook-events-v1';
  function loadEv(){
    try{
      const raw = localStorage.getItem(EV_KEY);
      if(raw) return JSON.parse(raw);
    }catch(e){}
    return {events: [], birthdays: [], sports: []};
  }
  let EV = loadEv();
  function saveEv(){
    if(EV_VIEW) return;
    try{ localStorage.setItem(EV_KEY, JSON.stringify(EV)); }catch(e){}
  }
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtDate = d => `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  function nextBirthday(iso){
    const b = parseISO(iso), t = startOfDay(new Date());
    let d = new Date(t.getFullYear(), b.getMonth(), b.getDate());
    if(d < t) d = new Date(t.getFullYear() + 1, b.getMonth(), b.getDate());
    return d;
  }

  // birthdays of contacts: every Person (Contacts page and Knowledge) with a Birthday whose cake toggle is on
  // two birthday names are the same person when the first name of one appears (as a word start) in the other
  function bdSameName(a, b){
    const toks = n => String(n || '').toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(t => t.length > 1);
    const ta = toks(a), tb = toks(b); if(!ta.length || !tb.length) return false;
    return ta.some(t => t.startsWith(tb[0])) || tb.some(t => t.startsWith(ta[0]));
  }
  function contactBirthdays(){
    const people = [].concat(...P.map(p => p.contacts || []), K.items.filter(i => i.cls === GID.cls.person));
    return people.map(c => { const v = String((c.meta || {})[GID.prop.birthday] || c.birthday || ''), on = (c.meta || {})[GID.prop.showTl]; return /^\d{4}-\d{2}-\d{2}$/.test(v) && on !== false && on !== 'no' ? {id: c.id, name: c.name || '', date: v, c: true} : null; }).filter(Boolean);
  }
  // the sample events, birthdays and sports events the app started with are dropped
  (() => {
    const SAMPLES = ['Family dinner|2026-12-11', 'Dentist|2026-12-14', 'Parent evening|2026-12-17', 'Sister|2000-12-14', 'Dad|2000-12-21', 'Best friend|2000-01-02', 'Kids football match|2026-12-12', 'Swim meet|2026-12-19'];
    let ch = false;
    ['events', 'birthdays', 'sports'].forEach(k => { const n = (EV[k] || []).length; EV[k] = (EV[k] || []).filter(b => !SAMPLES.includes(b.name + '|' + b.date)); if(EV[k].length !== n) ch = true; });
    if(ch) saveEv();
  })();
  function renderSide(){
    const today = startOfDay(new Date());
    const fill = (kind, listId) => {
      let rows = kind === 'birthdays'
        ? EV.birthdays.concat(contactBirthdays().filter(cb => !EV.birthdays.some(b => b.name.trim().toLowerCase() === cb.name.trim().toLowerCase() && b.date.slice(5) === cb.date.slice(5)))).map(it => ({it, d: nextBirthday(it.date)}))
        : EV[kind].map(it => ({it, d: parseISO(it.date)})).filter(r => r.d >= today);
      const synced = EV_VIEW ? false : kind === 'events' ? GC.sideOk : kind === 'birthdays' ? GC.bdOk : false;
      if(synced){
        rows = rows.filter(r => !GC_SEEDS.has(`${r.it.name}|${r.it.date}`));
        (kind === 'events' ? GC.up.filter(r => gcShown(r.it)) : GC.bd).forEach(r => rows.push(r));
      }
      // one row per birthday: the same first name on the same day is a duplicate (contacts, Google Calendar and added ones alike)
      // the same day plus a matching first name is a duplicate, also when written "Anna's birthday", "Annan syntymäpäivä" or "Birthday: Anna Smith"
      if(kind === 'birthdays'){
        const same = bdSameName;
        const kept = [];
        rows.sort((a, b) => (b.it.c ? 1 : 0) - (a.it.c ? 1 : 0)).forEach(r => { const day = (r.d.getMonth() + 1) + '-' + r.d.getDate(); if(!kept.some(k => k.day === day && same(k.r.it.name, r.it.name))) kept.push({day, r}); });
        rows = kept.map(k => k.r);
      }
      rows.sort((a, b) => a.d - b.d);
      rows = rows.slice(0, 5);
      document.getElementById(listId).innerHTML = rows.length
        ? rows.map(({it, d}) => `<li class="${it.g ? 'g' : ''}"><span class="side-date">${fmtDate(d)}</span><span class="side-name">${esc(it.name)}</span>${it.time ? `<span class="muted small">${esc(it.time)}</span>` : ''}${it.c ? '<span class="icon" aria-hidden="true"></span>' : `<button class="icon item-del" type="button" data-del-ev="${kind}:${it.id}" aria-label="Remove ${esc(it.name)}">&times;</button>`}</li>`).join('')
        : '<li><span class="muted small">Nothing coming up.</span></li>';
    };
    fill('events', 'list-events');
    fill('birthdays', 'list-birthdays');
    fill('sports', 'list-sports');
    paintMarks();
  }

  const evDlg = document.getElementById('evDlg');
  const evName = document.getElementById('evName');
  const evDate = document.getElementById('evDate');
  const evTime = document.getElementById('evTime');
  const EV_TITLES = {events: 'Add Event', birthdays: 'Add Birthday', sports: 'Add Sports Event'};
  let evKind = 'events';

  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => {
    evKind = b.dataset.add;
    document.getElementById('evDlgTitle').textContent = EV_TITLES[evKind];
    evName.value = '';
    evDate.value = new Date().toLocaleDateString('en-CA');
    evTime.value = '';
    document.getElementById('evTimeWrap').hidden = evKind === 'birthdays';
    // which household Google calendar the event goes to (when there is more than one that takes events)
    { const w = document.getElementById('evCalWrap'), sel = document.getElementById('evCal');
      const can = GC_SB && GC.on ? GC.cals.filter(c => !c.busyOnly) : [];
      w.hidden = can.length < 2;
      const pick = (gcCalOf(GC.filter) && !gcCalOf(GC.filter).busyOnly && GC.filter) || ((can.find(c => c.writeDefault) || can[0] || {}).id) || '';
      sel.innerHTML = can.map(c => `<option value="${esc(c.id)}"${c.id === pick ? ' selected' : ''}>${esc(c.label || 'Calendar')}</option>`).join(''); }
    evDlg.showModal();
    evName.focus();
  }));
  document.getElementById('evCancel').addEventListener('click', () => evDlg.close());
  document.getElementById('evForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = evName.value.trim();
    if(!name || !evDate.value){ evName.focus(); return; }
    const item = {id: uid(), name, date: evDate.value};
    if(evKind !== 'birthdays' && evTime.value) item.time = evTime.value;
    EV[evKind].push(item);
    saveEv();
    evDlg.close();
    renderSide();
    const evCalWrap = document.getElementById('evCalWrap');
    gcCreateFor(evKind, item, evCalWrap.hidden ? '' : document.getElementById('evCal').value);
  });
  // an event added here is also created in Google Calendar
  async function gcCreateFor(kind, item, calendarId){
    const say = t => { const el = document.getElementById('gcalStatus'); if(el){ el.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { try{ gcStatus(); }catch(e){} }, 6000); } };
    try{
      const mcp = await getMcp();
      if(!mcp){ return; }
      const input = {summary: item.name, description: 'Added from Hearthlog'};
      if(calendarId) input.calendarId = calendarId;
      if(kind !== 'birthdays' && item.time){
        const [h, m] = item.time.split(':').map(Number), end = pad2((h + 1) % 24) + ':' + pad2(m);
        input.startTime = item.date + 'T' + item.time + ':00'; input.endTime = (h + 1 >= 24 ? isoDay(addDays(dayFromISO(item.date), 1)) : item.date) + 'T' + end + ':00';
      }else{
        input.allDay = true; input.startTime = item.date + 'T00:00:00'; input.endTime = isoDay(addDays(dayFromISO(item.date), 1)) + 'T00:00:00';
        if(kind === 'birthdays') input.recurrenceData = ['RRULE:FREQ=YEARLY'];
      }
      say('Adding to Google Calendar…');
      await mcp.callTool('Google Calendar', 'create_event', input);
      say('Added to Google Calendar.');
      CW.ok = false; try{ loadWeekGcal(); }catch(e){}
      if(GC.on){ GC.range = ''; try{ gcLoad(); }catch(e){} }
    }catch(e){
      const c = e && e.code;
      say(e && e.hint ? 'Saved here only. ' + e.hint : c === 'server_not_connected' || c === 'selection_required' ? 'Saved here only: Google Calendar is not connected.' : c === 'needs_reauth' ? 'Saved here only: reconnect Google Calendar in claude.ai Settings, Connectors.' : c === 'approval_required' || c === 'consent_required' || c === 'not_in_manifest' ? 'Saved here only: allow Hearthlog to add events to Google Calendar, then add it again.' : 'Saved here only: Google Calendar did not accept the event.');
    }
  }
  document.querySelector('.cal-extras').addEventListener('click', e => {
    const b = e.target.closest('[data-del-ev]');
    if(!b) return;
    const [kind, id] = b.dataset.delEv.split(':');
    EV[kind] = EV[kind].filter(x => x.id !== id);
    saveEv();
    renderSide();
  });
  sideReady = true;
  renderSide();
  gcNotes();
  if(GC.on) gcLoadSide();

  // ---- Settings > Backup: export everything to one file, and import it (used to move to Supabase) ----
  (function(){
    const say = t => { const m = document.getElementById('xpMsg'); if(m) m.textContent = t; };
    const STRUCT = ['objtypes', 'classes', 'properties', 'valuelists', 'workflows', 'nacls', 'dbicons'];
    const exportBtn = document.getElementById('xpSave'), pick = document.getElementById('xpPick'), file = document.getElementById('xpFile'), go = document.getElementById('xpGo');
    if(!exportBtn) return;
    const read = async path => { const sn = await SH.db.doc(path).get(); if(!sn) return null; const ex = typeof sn.exists === 'function' ? sn.exists() : sn.exists !== false; return ex ? (typeof sn.data === 'function' ? sn.data() : sn.data) : null; };
    exportBtn.addEventListener('click', async () => {
      if(!SH.db){ say('The shared database is not connected, so there is nothing to export.'); return; }
      say('Collecting everything…');
      try{
        const docs = {};
        for(const k of STRUCT){ const d = await read('structure/' + k); if(d) docs['structure/' + k] = d; }
        for(const n of OB_NAMES){ const d = await read('objects/' + n); if(d) docs['objects/' + n] = d; }
        if(SH.myId){
          const c = await read('calendars/' + SH.myId); if(c) docs['calendars/' + SH.myId] = c;
          for(const k of PERSONAL_KEYS){ const d = await read('data/users/' + SH.myId + '/' + docName(k)); if(d) docs['data/users/' + SH.myId + '/' + docName(k)] = d; }
        }
        const out = {app: 'hearthlog-export', version: 1, t: new Date().toISOString(), from: SH.myId || '', docs};
        const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
        if(!dl){ say('Saving files is not available here.'); return; }
        await dl.save({filename: 'hearthlog-export-' + new Date().toISOString().slice(0, 10) + '.json', data: new Blob([JSON.stringify(out)], {type: 'application/json'})});
        say('Exported ' + Object.keys(docs).length + ' documents.');
      }catch(e){ say('The export did not finish: ' + ((e && e.message) || 'unknown error') + '.'); }
    });
    let pending = null;
    pick.addEventListener('click', () => { if(SH.role !== 'admin'){ say('Only an admin can import.'); return; } file.value = ''; file.click(); });
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0]; if(!f) return;
      try{
        const o = JSON.parse(await f.text());
        if(!o || o.app !== 'hearthlog-export' || !o.docs){ say('That is not a Hearthlog export file.'); return; }
        pending = o; go.hidden = false;
        say('The file holds ' + Object.keys(o.docs).length + ' documents from ' + String(o.t || '').slice(0, 10) + '. Importing replaces what is here now. Click "Yes, replace everything" to go on.');
      }catch(e){ say('Could not read that file.'); }
    });
    go.addEventListener('click', async () => {
      if(!pending || SH.role !== 'admin' || !SH.db) return;
      go.hidden = true; say('Importing…');
      // the export's account id becomes this account's id, so your Person object and your own data stay yours
      const from = pending.from || '', to = SH.myId || '';
      const swap = v => from && to && from !== to ? JSON.parse(JSON.stringify(v).split(from).join(to)) : v;
      let n = 0, failed = 0;
      for(const [p0, d] of Object.entries(pending.docs)){
        if(p0.startsWith('roles/')) continue;
        const path = from && to ? p0.split(from).join(to) : p0;
        try{
          const val = swap(d); await SH.db.doc(path).set(val); n++;
          const m = /^data\/users\/[^/]+\/(.+)$/.exec(path);
          if(m && val && typeof val.v === 'string'){ try{ localStorage.setItem('hearthbook-' + m[1], val.v); }catch(e){} }
          if(path.startsWith('calendars/') && val && typeof val.v === 'string'){ try{ localStorage.setItem(CAL_KEY, val.v); }catch(e){} }
        }catch(e){ failed++; }
      }
      pending = null;
      say('Imported ' + n + ' documents' + (failed ? ', ' + failed + ' could not be written' : '') + '. Reloading…');
      setTimeout(() => location.reload(), 1200);
    });
  })();
