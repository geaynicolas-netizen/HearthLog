// Hearthlog: shared database, sign-in roles and live updates.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- shared database and roles ----------
  const ROLE_TEXT = {
    admin: ['Admin', 'You can change object types, classes and properties, and everything else.'],
    editor: ['Editor', 'You can add and edit objects. You cannot change object types, classes or properties.'],
    viewer: ['Viewer', 'You can read everything but not change it.']
  };
  function lockDlg(dlg){
    const lock = !canStruct();
    dlg.querySelectorAll('input,select,textarea').forEach(e => { e.disabled = lock; });
    let n = dlg.querySelector('.lock-note');
    if(lock){
      if(!n){ n = document.createElement('p'); n.className = 'dlg-hint lock-note'; const f = dlg.querySelector('form'); (f || dlg).insertBefore(n, (f || dlg).firstChild); }
      n.textContent = SH.role === 'admin' ? 'You can look but not change this: object types, classes and properties are the same for every household and are changed by Hearthlog\'s system admin.'
        : 'You can look but not change this. Your role is ' + SH.role + (SH.isOwner ? '' : ', and only admins can change object types, classes and properties') + '. See Settings, Access.';
    } else if(n) n.remove();
  }
  function sharedPaintAccess(){
    const r = ROLE_TEXT[SH.role] || ROLE_TEXT.viewer, box = document.getElementById('accessBody'); if(!box) return;
    box.innerHTML = '';
    const row = (label, valueNode, hint) => {
      const d = document.createElement('div'); d.className = 'row';
      const l = document.createElement('div'); const a = document.createElement('div'); a.className = 'row-label'; a.textContent = label; l.appendChild(a);
      if(hint){ const h = document.createElement('div'); h.className = 'row-hint'; h.textContent = hint; l.appendChild(h); }
      const e = document.createElement('div'); e.className = 'row-end'; e.appendChild(valueNode); d.append(l, e); box.appendChild(d);
    };
    const nm = document.createElement('span'); nm.textContent = SH.name || 'You';
    if(window.HEARTHLOG_HOST === 'supabase'){
      const out = document.createElement('button'); out.type = 'button'; out.className = 'nb'; out.textContent = 'Sign out'; out.style.marginLeft = '10px';
      out.addEventListener('click', async () => { try{ const u = await window.claude.use('user'); await u.signOut(); }catch(e){} location.reload(); });
      const w = document.createElement('span'); w.append(nm, out); row('Signed in as', w, 'With your Hearthlog email and password.');
    }else row('Signed in as', nm, 'Through your claude.ai account. There is no separate password.');
    const hh = window.HEARTHLOG_HOUSEHOLD;
    if(hh){ // the household this account belongs to; its admins rename it and see the join code new people need
      const admin = SH.role === 'admin';
      const msg = t => { const m = box.querySelector('#hhMsg'); if(m) m.textContent = t; };
      if(admin){
        const w = document.createElement('form'); w.style.display = 'flex'; w.style.gap = '8px'; w.style.flexWrap = 'wrap'; w.style.justifyContent = 'flex-end';
        const inp = document.createElement('input'); inp.className = 'txt'; inp.type = 'text'; inp.maxLength = 80; inp.value = hh.name; inp.setAttribute('aria-label', 'Household name'); inp.style.width = 'auto';
        const sv = document.createElement('button'); sv.type = 'submit'; sv.className = 'nb'; sv.textContent = 'Save';
        w.append(inp, sv);
        w.addEventListener('submit', async e => {
          e.preventDefault(); const n = inp.value.trim(); if(!n){ msg('Give the household a name.'); return; }
          try{ const u = await window.claude.use('user'); await u.renameHousehold(n); msg('Saved.'); }catch(er){ msg('Could not rename the household: ' + er.message); }
        });
        row('Household', w, 'The household this account belongs to.');
        const cw = document.createElement('span'); cw.style.display = 'inline-flex'; cw.style.gap = '10px'; cw.style.alignItems = 'center';
        const code = document.createElement('code'); code.className = 'role-chip'; code.style.letterSpacing = '.12em'; code.textContent = hh.code || '–';
        const nc = document.createElement('button'); nc.type = 'button'; nc.className = 'nb'; nc.textContent = 'New code'; nc.style.whiteSpace = 'nowrap';
        nc.addEventListener('click', async () => {
          try{ const u = await window.claude.use('user'); code.textContent = await u.newJoinCode(); msg('A new code was made. The old one no longer works.'); }catch(er){ msg('Could not make a new code: ' + er.message); }
        });
        cw.append(code, nc);
        row('Join code', cw, 'Someone new creates an account, chooses "Ask to join an existing household" and types this code. They can use the app once you give them a role below.');
        const m = document.createElement('p'); m.id = 'hhMsg'; m.className = 'row-hint'; m.setAttribute('aria-live', 'polite'); box.appendChild(m);
      }else{ const n = document.createElement('span'); n.textContent = hh.name; row('Household', n, 'The household this account belongs to.'); }
    }
    const chip = document.createElement('span'); chip.className = 'role-chip'; chip.textContent = r[0]; row('Your role', chip, r[1]);
    const mine = SH.myId && K.items.find(i => i.userId === SH.myId);
    if(mine){ const pn = document.createElement('span'); pn.textContent = mine.name; row('Your Person object', pn, 'An object of class Person, linked to your account.'); }
    const st = document.createElement('span'); st.textContent = SH.status; row('Shared database', st);
    if(SH.db){ const ps = document.createElement('span'); ps.textContent = SH.personal || 'Checking…'; row('Your profile', ps, 'Household, professions, journey, calendar and personal settings are kept under your account.'); }
    if(SH.db){
      const h = document.createElement('h4'); h.className = 'icon-group-title'; h.style.marginTop = '18px'; h.textContent = 'Known users'; box.appendChild(h);
      const list = document.createElement('div');
      const people = SH.people || [];
      if(SH.people === null){ const q = document.createElement('p'); q.className = 'row-hint'; q.textContent = 'Loading…'; list.appendChild(q); }
      else if(!people.length){ const q = document.createElement('p'); q.className = 'row-hint'; q.textContent = window.HEARTHLOG_HOST === 'supabase' ? 'No other people yet. They join with the household\'s join code (admins see it above).' : 'No other people yet. Invite people from the share menu in claude.ai.'; list.appendChild(q); }
      people.forEach(u => {
        const d = document.createElement('div'); d.className = 'row';
        const l = document.createElement('div'); const a = document.createElement('div'); a.className = 'row-label'; a.textContent = u.name || 'Unnamed user'; l.appendChild(a); d.appendChild(l);
        const e = document.createElement('div'); e.className = 'row-end'; e.style.gap = '10px';
        if(u.id === SH.myId){ const c = document.createElement('span'); c.className = 'role-chip'; c.textContent = 'You'; e.appendChild(c); }
        const roleNow = u.id === SH.myId ? SH.role : (SH.roles[u.id] || '');
        if(SH.role === 'admin' && u.id !== SH.myId){
          const sel = document.createElement('select'); sel.className = 'txt'; sel.style.minWidth = '0'; sel.style.width = 'auto'; sel.setAttribute('aria-label', 'Role of ' + (u.name || 'user'));
          [['', 'Not set'], ['admin', 'Admin'], ['editor', 'Editor'], ['viewer', 'Viewer']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); });
          sel.value = roleNow; sel.addEventListener('change', () => setRoleFor(u.id, sel.value)); e.appendChild(sel);
        }else{
          const rc = document.createElement('span'); rc.className = 'role-chip'; rc.textContent = roleNow ? (ROLE_TEXT[roleNow] || [roleNow])[0] : 'Not set'; e.appendChild(rc);
        }
        d.appendChild(e); list.appendChild(d);
      });
      box.appendChild(list);
    }
    const note = document.createElement('p'); note.className = 'row-hint'; note.textContent = window.HEARTHLOG_HOST === 'supabase' ? 'Viewers can read, Editors can also write objects, Admins can also change the structure and give people their role. "Not set" means no access.' : 'Viewers can read, Editors can also write objects, Admins can also change the structure. People are invited, and given a sharing level, from the share menu in claude.ai. A role you set here can only lower what someone can do in the app; it cannot raise it above their sharing level.'; box.appendChild(note);
  }
  const snapData = sn => { try{ if(!sn) return null; if(typeof sn.exists === 'function' ? !sn.exists() : sn.exists === false) return null; const d = typeof sn.data === 'function' ? sn.data() : sn.data; return d && Array.isArray(d.list) ? d : null; }catch(e){ return null; } };
  function applyShared(key, list){
    SH.applying = true;
    list = JSON.parse(JSON.stringify(list));
    try{
      if(key === 'objtypes'){ OBJ_TYPES = list; saveObjTypes(); }
      else if(key === 'nacls'){ NACLS = list; saveNacls(); }
      else if(key === 'dbicons'){ DBICONS = list; saveDbIcons(); }
      else if(key === 'classes'){ CLASSES = list; ensureClassWf(); saveClasses(); }
      else if(key === 'valuelists'){ VLISTS = list; saveVL(); try{ memFromItems(); renderMembers(); }catch(e){} }
      else if(key === 'workflows'){ WFLOWS = list.length ? list : WFLOWS; saveWF(); if(ensureClassWf()) saveClasses(); }
      else if(key === 'properties'){ let added = renameShow(list); if(!list.some(f => f.id === GID.prop.relatedTo)){ added = true; list = list.concat([{...REL_PROP}]); } if(!list.some(f => f.id === GID.prop.birthday)){ added = true; list = list.concat([{...BDAY_PROP}]); } FAM_PROPS.forEach(fp => { if(!list.some(f => f.id === fp.id)){ added = true; list = list.concat([{...fp}]); } }); META = list;
        saveMeta(); if(added && canStruct() && SH.db) setTimeout(() => dbPush('properties', META), 0); }
    }finally{ SH.applying = false; }
    SH.gotS = SH.gotS || {}; SH.gotS[key] = true; ensureNoteStructure();
    try{ paintClasses(); paintMetaSettings(); paintValueLists(); paintWorkflows(); render(); }catch(e){}
    try{ paintDb(); }catch(e){}
    try{ copyPropValues(); }catch(e){}
  }
  const PERSONAL_KEYS = ['hearthbook-journey-shopping-v1', 'hearthbook-journey-notes-v1', 'hearthbook-char-v1', 'hearthbook-char-photo-v1', 'hearthbook-weight-v1', 'hearthbook-slots-v1', 'hearthbook-professions-v1', 'hearthbook-settings-v1', 'hearthbook-colours-v1', 'hearthbook-buttoncolours-v1', 'hearthbook-bg-grad-v1', 'hearthbook-backgrounds-v1', 'hearthbook-icons-v1', 'hearthbook-icons-removed-v1', 'hearthbook-journey-v1', 'hearthbook-journey-log-v1'];
  const CAL_KEY = 'hearthbook-events-v1';
  const docName = k => k.replace('hearthbook-', '');
  const snapVal = sn => { try{ if(!sn) return null; if(typeof sn.exists === 'function' ? !sn.exists() : sn.exists === false) return null; const d = typeof sn.data === 'function' ? sn.data() : sn.data; return d && typeof d.v === 'string' ? d.v : null; }catch(e){ return null; } };
  async function personalSync(user, db){
    let id = null;
    try{ id = user ? await user.id() : null; }catch(e){}
    loadPeople(user, id);
    const acc = document.querySelector('[data-cat="access"]'); if(acc) acc.addEventListener('click', () => loadPeople(user, id));
    if(!id){ SH.personal = 'Not signed in: your profile stays in this browser only.'; sharedPaintAccess(); return; }
    const refOf = k => k === CAL_KEY ? db.doc('calendars/' + id) : db.collection('data/users/' + id).doc(docName(k));
    const all = PERSONAL_KEYS.filter(k => !(lookShared() && LOOK_KEYS.includes(k))).concat([CAL_KEY]);
    let changed = false, failed = false;
    for(const k of all){
      try{
        const remote = snapVal(await refOf(k).get()), local = localStorage.getItem(k);
        if(remote !== null){ if(remote !== local){ localStorage.setItem(k, remote); changed = true; } }
        else if(local !== null){ await refOf(k).set({v: local, t: Date.now()}); }
      }catch(e){ failed = true; }
    }
    if(changed){
      let ok = false; try{ if(!sessionStorage.getItem('hb-pulled')){ sessionStorage.setItem('hb-pulled', '1'); ok = true; } }catch(e){}
      if(ok){ SH.personal = 'Loading your saved profile…'; location.reload(); return; }
    }
    SH.personal = failed ? 'Could not reach your account storage. Changes stay in this browser for now.' : 'Saved to your account.';
    sharedPaintAccess();
    // from here on, every change to a personal key is saved to the account
    const timers = {}, orig = Storage.prototype.setItem, tracked = new Set(all);
    const push = k => {
      const v = localStorage.getItem(k); if(v === null) return;
      refOf(k).set({v, t: Date.now()}).then(() => { SH.personal = 'Saved to your account.'; sharedPaintAccess(); }).catch(() => { SH.personal = 'Could not save to your account. This change stays in this browser.'; sharedPaintAccess(); });
    };
    Storage.prototype.setItem = function(k, v){
      orig.apply(this, arguments);
      try{ if(this === localStorage && tracked.has(k) && !(k === CAL_KEY && EV_VIEW)){ clearTimeout(timers[k]); timers[k] = setTimeout(() => push(k), 900); } }catch(e){}
    };
    SH.personalReady = true; try{ window.__jnSync && window.__jnSync(); }catch(e){} try{ window.__jsSync && window.__jsSync(); }catch(e){} try{ window.__jrSync && window.__jrSync(); }catch(e){}
    calendarPicker(user, db, id);
  }
  async function loadPeople(user, myId){
    SH.myId = myId || '';
    let hits = [];
    try{ if(user && user.search){ const r = await user.search(''); hits = Array.isArray(r) ? r : (r && (r.hits || r.results)) || []; } }catch(e){}
    const people = hits.filter(h => h && h.id).map(h => ({id: h.id, name: h.name || ''}));
    if(myId && !people.some(u => u.id === myId)) people.unshift({id: myId, name: SH.name || ''});
    const blank = people.filter(u => !u.name).map(u => u.id);
    if(blank.length && user && user.profiles){ try{ const ps = await user.profiles(blank); blank.forEach(id => { const u = people.find(x => x.id === id); if(u && ps && ps[id] && ps[id].name) u.name = ps[id].name; }); }catch(e){} }
    people.sort((a, b) => (a.id === myId ? -1 : b.id === myId ? 1 : (a.name || '').localeCompare(b.name || '')));
    SH.people = people; ensureUserPersons(people); sharedPaintAccess(); loadRoles();
  }
  // every account has a Person object (class Person), found again by the account id
  function ensureUserPersons(people){
    if(window.HEARTHLOG_STRUCTURE) return;   // structure mode has no household and no objects
    let added = false;
    people.forEach(u => {
      if(!u.id) return;
      const found = K.items.find(i => i.userId === u.id);
      if(found){ if(found.autoName && u.name && found.name !== u.name){ found.name = u.name; added = true; } return; }
      K.items.push(stampNew({id: guid(), name: u.name || 'User', category: (personCat() || {}).id || null, cls: GID.cls.person, userId: u.id, autoName: true, meta: {}}));
      added = true;
    });
    if(added){ try{ save(); render(); paintClasses(); }catch(e){} }
  }
  async function calendarPicker(user, db, myId){
    if(!user || !user.search) return;
    let hits = [];
    try{ const r = await user.search(''); hits = Array.isArray(r) ? r : (r && (r.hits || r.results)) || []; }catch(e){}
    hits = hits.filter(h => h && h.id && h.id !== myId);
    if(!hits.length) return;
    const sel = document.getElementById('calWho'), wrap = document.getElementById('calWhoWrap');
    sel.innerHTML = '<option value="">My calendar</option>' + hits.map(h => `<option value="${esc(h.id)}">${esc(h.name || 'Family member')}</option>`).join('');
    wrap.hidden = false;
    sel.addEventListener('change', async () => {
      const id = sel.value;
      if(!id){ if(EV_MINE) EV = EV_MINE; EV_VIEW = false; }
      else{
        if(!EV_VIEW) EV_MINE = EV;
        let theirs = {events: [], birthdays: [], sports: []};
        try{ const v = snapVal(await db.doc('calendars/' + id).get()); if(v){ const o = JSON.parse(v); if(o && o.events) theirs = o; } }catch(e){}
        EV = theirs; EV_VIEW = true;
      }
      document.body.classList.toggle('cal-readonly', EV_VIEW);
      try{ renderSide(); renderCal(); }catch(e){}
    });
  }
  const RANK = {viewer: 0, editor: 1, admin: 2};
  // the role in use is the sharing level or the role an admin assigned, whichever is lower (the owner is never lowered)
  function applyRole(){
    const a = SH.assigned;
    SH.role = !SH.isOwner && RANK[a] !== undefined && RANK[a] < RANK[SH.realRole] ? a : SH.realRole;
    document.body.classList.toggle('no-struct', !canStruct());
    document.body.classList.toggle('admin-ok', SH.role === 'admin');
    if(SH.role !== 'admin'){ const cur = document.querySelector('.cat[aria-pressed="true"]'); if(cur && cur.classList.contains('cat-admin')) showCat('character'); }
    sharedPaintAccess();
    try{ paintProfSettings(); }catch(e){}   // admins get the household switches
  }
  async function loadRoles(){
    if(!SH.db || !SH.people) return;
    await Promise.all(SH.people.map(async u => { try{ const sn = await SH.db.doc('roles/' + u.id).get(); const d = snapRole(sn); SH.roles[u.id] = d; }catch(e){} }));
    sharedPaintAccess();
  }
  const snapRole = sn => { try{ if(!sn) return ''; if(typeof sn.exists === 'function' ? !sn.exists() : sn.exists === false) return ''; const d = typeof sn.data === 'function' ? sn.data() : sn.data; return d && RANK[d.role] !== undefined ? d.role : ''; }catch(e){ return ''; } };
  async function setRoleFor(id, role){
    try{ await SH.db.doc('roles/' + id).set({role: role || '', t: Date.now()}); SH.roles[id] = role || ''; if(id === SH.myId){ SH.assigned = role || ''; applyRole(); } else sharedPaintAccess(); }
    catch(e){ SH.status = 'Could not change that role.'; sharedPaintAccess(); }
  }
  // ---------- the look: icons and colours ----------
  // Once the structure is shared, the look is shared too: one document (structure/look) that every household uses
  // and only system admins change (admin page, Page Assets). Before that, each person keeps their own.
  const LOOK_KEYS = ['hearthbook-colours-v1', 'hearthbook-buttoncolours-v1', 'hearthbook-icons-v1', 'hearthbook-icons-removed-v1'];
  function lookShared(){ return window.HEARTHLOG_STRUCT_EDIT === false || !!window.HEARTHLOG_STRUCTURE; }
  function applyLook(d){
    SH.applyingLook = true;
    try{
      const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      COLV = obj(d.colours); BTV = obj(d.buttons);
      SYNCED = Array.isArray(d.icons) ? d.icons.filter(x => x && x.name !== 'Edit household name') : [];
      ICO_REMOVED = Array.isArray(d.iconsRemoved) ? d.iconsRemoved : [];
      try{ localStorage.setItem(LOOK_KEYS[0], JSON.stringify(COLV)); localStorage.setItem(LOOK_KEYS[1], JSON.stringify(BTV)); localStorage.setItem(LOOK_KEYS[2], JSON.stringify(SYNCED)); localStorage.setItem(LOOK_KEYS[3], JSON.stringify(ICO_REMOVED)); }catch(e){}
      try{ applyCols(); applyBt(); paintCols(); }catch(e){}
      try{ renderIcons(); renderProf(); paintProfSettings(); renderSlots(); paintSlotSettings(); }catch(e){}
    }finally{ SH.applyingLook = false; }
  }
  // the system admin's change is saved for every household (never before the shared look has been read)
  function lookPush(){
    if(!lookShared() || !canStruct() || !SH.db || !SH.gotLook || SH.applyingLook) return;
    try{ SH.db.doc('structure/look').set({colours: COLV, buttons: BTV, icons: SYNCED, iconsRemoved: ICO_REMOVED, t: Date.now()}).catch(() => { SH.status = 'Could not save the look.'; sharedPaintAccess(); }); }catch(e){}
  }
  function lookListen(db){
    if(!lookShared()) return;
    try{
      db.doc('structure/look').onSnapshot(sn => {
        let d = null; try{ if(sn && (typeof sn.exists === 'function' ? sn.exists() : sn.exists !== false)) d = typeof sn.data === 'function' ? sn.data() : sn.data; }catch(e){}
        const first = !SH.gotLook; SH.gotLook = true;
        if(d) applyLook(d); else if(first) lookPush();
      });
    }catch(e){}
  }
  // ---------- modules: how each one looks, the same for every household (admin page, Modules) ----------
  function modsPush(){
    if(!modsShared() || !canStruct() || !SH.db || !SH.gotMods) return;
    try{ SH.db.doc('structure/modules').set({mods: MODDEF, locked: MODLOCK, t: Date.now()}).catch(() => { SH.status = 'Could not save the modules.'; sharedPaintAccess(); }); }catch(e){}
  }
  function modsListen(db){
    if(!modsShared()) return;
    try{
      db.doc('structure/modules').onSnapshot(sn => {
        let d = null; try{ if(sn && (typeof sn.exists === 'function' ? sn.exists() : sn.exists !== false)) d = typeof sn.data === 'function' ? sn.data() : sn.data; }catch(e){}
        SH.gotMods = true;
        MODDEF = d && d.mods && typeof d.mods === 'object' ? d.mods : {};
        MODLOCK = d && Array.isArray(d.locked) ? d.locked : [];
        try{ renderProf(); paintProfSettings(); }catch(e){}
      });
    }catch(e){}
  }
  async function sharedInit(){
    sharedPaintAccess();
    let user = null, db = null;
    try{ user = window.claude && claude.use ? await claude.use('user') : null; }catch(e){}
    try{ db = window.claude && claude.use ? await claude.use('db') : null; }catch(e){}
    if(!db){ document.body.classList.add('admin-ok'); SH.status = 'Local mode: the shared database is not available.'; sharedPaintAccess(); return; }
    try{
      const owner = user ? await user.isOwner() : false, edit = user ? await user.canEdit() : false, write = user ? await user.can('data.write') : null;
      SH.isOwner = !!owner;
      SH.realRole = owner || edit ? 'admin' : write === false ? 'viewer' : 'editor';
      SH.role = SH.realRole;
      if(user){ try{ const id = await user.id(); const ps = await user.profiles([id]); SH.name = (ps && ps[id] && ps[id].name) || ''; }catch(e){} }
    }catch(e){ SH.realRole = 'viewer'; SH.role = 'viewer'; }
    SH.db = db; applyRole(); SH.status = 'Connected. Object types, classes and properties are shared.';
    sharedPaintAccess();
    personalSync(user, db);
    lookListen(db); modsListen(db);
    obListen(db);
    DB_HOOKS.forEach(h => { try{ h(db, user); }catch(e){} });
    (async () => { try{ const id = user ? await user.id() : null; if(!id) return; SH.myId = id; db.doc('roles/' + id).onSnapshot(sn => { SH.assigned = snapRole(sn); SH.roles[id] = SH.assigned; applyRole(); }); }catch(e){} })();
    ['objtypes', 'classes', 'properties', 'valuelists', 'workflows', 'nacls', 'dbicons'].forEach(key => {
      let first = true;
      try{
        db.doc('structure/' + key).onSnapshot(sn => {
          const d = snapData(sn);
          if(d){ applyShared(key, d.list); }
          else if(first && canStruct()){ SH.gotS = SH.gotS || {}; SH.gotS[key] = true; dbPush(key, key === 'objtypes' ? OBJ_TYPES : key === 'classes' ? CLASSES : key === 'valuelists' ? VLISTS : key === 'workflows' ? WFLOWS : key === 'nacls' ? NACLS : key === 'dbicons' ? DBICONS : META, true); ensureNoteStructure(); }
          first = false;
        }, () => { SH.status = 'Could not read the shared database.'; sharedPaintAccess(); });
      }catch(e){}
    });
  }
  // ---------- Journey: Notes ----------
  (function journeyNotes(){
    const panel = document.getElementById('panel-journey'), menu = panel && panel.querySelector('.jr-menu'), wrap = panel && panel.querySelector('.jr-wrap');
    if(!menu || !wrap) return;
    const KEY = 'hearthbook-journey-notes-v1';
    ensureNoteStructure();
    // Notes are objects of class Note (object type Document) in the shared database. Notes kept in the older personal list move over once.
    let NOTES = [];
    const NC = GID.cls.note, memOfPerson = pid => { try{ return (MEM.find(m => m.personId === pid) || {}).id || ''; }catch(e){ return ''; } };
    // the note's owner is whoever created it; fields show only when their property is on the Note class and not hidden there
    const noteHas = pid => { const f = META.find(x => x.id === pid), k = CLASSES.find(x => x.id === NC); return !!(f && (f.clsShow || []).includes(NC) && !(k && (k.hide || []).includes(pid))); };
    const toNote = it => { const m = it.meta || {}; return {id: it.id, title: it.untitled ? '' : (it.name || ''), text: m[NOTE_P.text] || '', due: m[noteDueId()] || '', owner: memOfPerson(it.createdBy), t: it.t || 0}; };
    const loadNotes = () => { NOTES = K.items.filter(i => i.cls === NC).map(toNote); };
    const writeNote = (n) => {
      let it = K.items.find(i => i.id === n.id);
      if(!it){ it = stampNew({id: n.id, cls: NC, meta: {}}); K.items.push(it); }
      it.cls = NC; it.name = n.title || 'Untitled note'; if(n.title) delete it.untitled; else it.untitled = true;
      it.meta = it.meta || {}; it.meta[NOTE_P.text] = n.text || '';
      const d = noteDueId(); if(n.due) it.meta[d] = n.due; else delete it.meta[d];
      it.t = n.t || Date.now();
    };
    const saveNotes = () => {
      const keep = new Set(NOTES.map(n => n.id));
      K.items = K.items.filter(i => i.cls !== NC || keep.has(i.id));
      NOTES.forEach(writeNote); save(); try{ render(); paintDb(); }catch(e){}
    };
    function migrate(){
      try{
        if(SH.db && (!SH.personalReady || !OB.first.knowledge || SH.role === 'viewer')) return;
        const old = JSON.parse(localStorage.getItem(KEY) || '[]'); if(!Array.isArray(old) || !old.length) return;
        let moved = 0;
        old.filter(x => x && x.id).forEach(n => { if(!K.items.some(i => i.id === n.id)){ writeNote(n); moved++; } });
        if(moved) save();
        localStorage.setItem(KEY, '[]');
      }catch(e){}
    }
    window.__jnSync = () => { migrate(); if(!document.getElementById('jrNotes').hidden) paint(); };
    menu.insertAdjacentHTML('beforeend', '<button class="jr-item" type="button" id="jrNotesBtn" data-jr-notes="1" aria-pressed="false">Notes</button>');
    wrap.insertAdjacentHTML('beforeend', `<section class="jr-notes" id="jrNotes" hidden><div class="sec-head"><h2 class="jr-title">Notes</h2><button class="nb primary" type="button" id="jrNoteAdd">Create Note</button></div><div class="jn-grid" id="jnGrid"></div></section>
      <dialog id="jnDlg" aria-labelledby="jnDlgTitle"><form id="jnForm" autocomplete="off"><h3 id="jnDlgTitle" class="pane-title" style="margin:0">Note</h3>
        <label class="field"><span class="row-label">Title</span><input class="txt" id="jnTitle" type="text" maxlength="80" placeholder="Untitled note"></label>
        <label class="field" id="jnDueWrap"><span class="row-label">Due date</span><input class="txt" id="jnDue" type="date"></label>
        <label class="field" id="jnTextWrap"><span class="row-label">Note</span><textarea class="txt" id="jnText" rows="8" maxlength="5000" placeholder="Write your note…" style="border-radius:16px;resize:vertical"></textarea></label>
        <p class="dlg-hint" id="jnStamp"></p>
        <div class="dlg-foot"><button class="nb" type="button" id="jnDelete" hidden>Remove</button><button class="nb" type="button" id="jnCancel">Cancel</button><button class="nb primary" type="submit">Save</button></div></form></dialog>`);
    const st = document.createElement('style');
    // on hover a note tilts 3 degrees, to the left or the right (random per note, stable)
    const noteTilt = id => { let h = 0; for(const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 2 ? 3 : -3; };
    st.textContent = '.jn-card{transition:transform .2s ease,box-shadow .2s ease}.jn-card:hover,.jn-card:focus-visible{transform:rotate(var(--rot,3deg))}.jr-item{display:flex;align-items:center;gap:10px}.jr-ico{flex:none;opacity:.85}.jr-item[aria-pressed="true"] .jr-ico{opacity:1}.jr-notes[hidden]{display:none}.jr-notes{min-width:0}.jn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-top:10px}.jn-card{display:flex;flex-direction:column;gap:6px;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:14px 16px;border-radius:18px;border:1px solid rgba(60,90,75,.2);background:linear-gradient(135deg,rgba(251,227,211,.7),rgba(255,255,255,.8));box-shadow:0 4px 14px rgba(40,70,55,.1);min-height:120px;max-height:220px;overflow:hidden}.jn-card:hover{box-shadow:0 6px 18px rgba(40,70,55,.18)}.jn-card h3{margin:0;font-size:1rem;overflow-wrap:anywhere}.jn-card p{margin:0;font-size:.9rem;color:#46564d;white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}.jn-card small{margin-top:auto;color:#5a6b62}.jn-card{position:relative}.jn-del{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.7);color:#5a6b62;cursor:pointer;font-size:16px;line-height:1;opacity:0;transition:opacity .15s}.jn-card:hover .jn-del,.jn-card:focus-within .jn-del{opacity:1}.jn-del:hover{background:#fbe3d3;color:#a2573f}@media(hover:none){.jn-del{opacity:1}}.jn-card h3{padding-right:28px}@keyframes jnBye{0%{transform:scale(1) rotate(0);opacity:1}25%{transform:scale(1.06) rotate(-3deg);opacity:1}100%{transform:scale(.05) rotate(25deg) translateY(-30px);opacity:0}}.jn-gone{animation:jnBye .6s cubic-bezier(.5,-.2,.7,.4) forwards;pointer-events:none}.jn-puff{position:absolute;left:50%;top:50%;font-size:2rem;transform:translate(-50%,-50%);animation:jnPuff .6s ease-out forwards}@keyframes jnPuff{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}60%{opacity:1;transform:translate(-50%,-50%) scale(1.4)}100%{opacity:0;transform:translate(-50%,-90%) scale(1.8)}}.jn-due{font-weight:600;color:#33704f}.jn-due.over{color:#a2573f}';
    document.head.appendChild(st);
    const grid = document.getElementById('jnGrid'), dlg = document.getElementById('jnDlg');
    let editing = null;
    const fmt = t => { try{ return new Date(t).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); }catch(e){ return ''; } };
    const fmtD = v => { const [y, m, d] = String(v).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); };
    function paint(){
      loadNotes();
      grid.innerHTML = NOTES.length ? NOTES.slice().sort((a, b) => (b.t || 0) - (a.t || 0)).map(n => `<div class="jn-card" role="button" tabindex="0" data-jn="${esc(n.id)}" style="--rot:${noteTilt(n.id)}deg"><button type="button" class="jn-del" data-jn-del="${esc(n.id)}" aria-label="Remove note ${esc(n.title || 'Untitled note')}" title="Remove note">&times;</button><h3>${esc(n.title || 'Untitled note')}</h3><p>${esc(n.text || '')}</p><small>${ownerAv(n.owner, 22)} ${n.due ? `<span class="jn-due${n.due < new Date().toLocaleDateString('en-CA') ? ' over' : ''}">Due ${esc(fmtD(n.due))}</span> · ` : ''}${esc(fmt(n.t))}</small></div>`).join('') : '<p class="muted">No notes yet. Use Create Note to add one.</p>';
    }
    function open(n){
      editing = n || null;
      document.getElementById('jnDlgTitle').textContent = n ? 'Edit note' : 'Create Note';
      document.getElementById('jnTitle').value = n ? n.title || '' : ''; document.getElementById('jnText').value = n ? n.text || '' : ''; document.getElementById('jnDue').value = n ? n.due || '' : ''; document.getElementById('jnDueWrap').hidden = !noteHas(noteDueId()); document.getElementById('jnTextWrap').hidden = !noteHas(NOTE_P.text);
      document.getElementById('jnStamp').textContent = n ? 'Last changed ' + fmt(n.t) : '';
      document.getElementById('jnDelete').hidden = !n;
      dlg.showModal(); document.getElementById(n ? 'jnText' : 'jnTitle').focus();
    }
    function show(on){
      wrap.querySelector('.jr-body').hidden = on; document.getElementById('jrNotes').hidden = !on;
      document.getElementById('jrNotesBtn').setAttribute('aria-pressed', String(on));
      if(on){ menu.querySelectorAll('.jr-item[data-jr]').forEach(x => x.setAttribute('aria-pressed', 'false')); paint(); }
    }
    menu.addEventListener('click', e => { const b = e.target.closest('.jr-item'); if(!b) return; show(!!b.dataset.jrNotes); }, true);
    // a small icon in front of each Journey category
    const ICO = {
      'to-do': '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.5l2.7 2.7L16.2 9"/>',
      'daily': '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
      'weekly': '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2"/>',
      'monthly': '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.2"/>',
      'yearly': '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/><path d="M12 8v4l2.5 1.5"/>',
      'notes': '<path d="M6 3.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14.5 3.5V8H19M8.5 12.5h7M8.5 16h5"/>'
    };
    menu.querySelectorAll('.jr-item').forEach(b => { const k = b.textContent.trim().toLowerCase(); if(ICO[k] && !b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', `<svg class="jr-ico" viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`); });
    document.getElementById('jnDue').addEventListener('click', e => { if(e.target.showPicker){ try{ e.target.showPicker(); }catch(err){} } });
    document.getElementById('jrNoteAdd').addEventListener('click', () => open(null));
    // deleting a note plays a short animation: the card spins, shrinks and fades away, then the others slide into its place
    function remove(id, afterClose){
      const card = grid.querySelector(`[data-jn="${CSS.escape(id)}"]`), finish = () => { NOTES = NOTES.filter(x => x.id !== id); saveNotes(); paint(); };
      if(!card || matchMedia('(prefers-reduced-motion: reduce)').matches){ finish(); return; }
      card.classList.add('jn-gone');
      const puff = document.createElement('span'); puff.className = 'jn-puff'; puff.textContent = '✨'; card.appendChild(puff);
      setTimeout(finish, 620);
    }
    grid.addEventListener('click', e => {
      const d = e.target.closest('[data-jn-del]'); if(d){ e.stopPropagation(); remove(d.dataset.jnDel); return; }
      const c = e.target.closest('[data-jn]'); if(c && !c.classList.contains('jn-gone')) open(NOTES.find(x => x.id === c.dataset.jn));
    });
    grid.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('.jn-card')){ e.preventDefault(); open(NOTES.find(x => x.id === e.target.dataset.jn)); } });
    document.getElementById('jnCancel').addEventListener('click', () => dlg.close());
    document.getElementById('jnDelete').addEventListener('click', () => { const id = editing && editing.id; dlg.close(); if(id) setTimeout(() => remove(id), 150); });
    document.getElementById('jnForm').addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('jnTitle').value.trim(), text = noteHas(NOTE_P.text) ? document.getElementById('jnText').value : (editing ? editing.text || '' : '');
      if(!title && !text.trim()) return;
      const due = noteHas(noteDueId()) ? (document.getElementById('jnDue').value || '') : (editing ? editing.due || '' : ''), owner = '';
      if(editing){ editing.title = title; editing.text = text; editing.due = due; if(owner) editing.owner = owner; else delete editing.owner; editing.t = Date.now(); } else NOTES.push({id: guid(), title, text, due, ...(owner ? {owner} : {}), t: Date.now()});
      saveNotes(); paint(); dlg.close();
    });
  })();
