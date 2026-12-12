// Hearthlog: profession order, profession dialog and delete.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // Unlock the secondary professions to drag them into a new order; locking again saves it.
  const LOCK_SHUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const LOCK_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>';
  let profUnlocked = false, dragId = null;
  function moveSecondary(fromId, toId, after){
    const slots = P.map((p, i) => p.main ? -1 : i).filter(i => i >= 0);
    const order = slots.map(i => P[i]);
    const from = order.findIndex(p => p.id === fromId); if(from < 0) return;
    const [item] = order.splice(from, 1);
    let to = order.findIndex(p => p.id === toId); if(to < 0){ order.splice(from, 0, item); return; }
    order.splice(after ? to + 1 : to, 0, item);
    slots.forEach((idx, k) => { P[idx] = order[k]; });
  }
  (function(){
    const grid = document.getElementById('profGrid');
    grid.addEventListener('click', e => {
      if(!e.target.closest('#profLock')) return;
      e.stopPropagation();
      if(profUnlocked) saveP();
      profUnlocked = !profUnlocked;
      renderProf();
    }, true);
    grid.addEventListener('dragstart', e => {
      const a = e.target.closest('.prof-sec'); if(!a || !profUnlocked) return;
      dragId = a.dataset.dragId; a.classList.add('dragging');
      try{ e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); }catch(err){}
    });
    grid.addEventListener('dragover', e => { if(profUnlocked && dragId && e.target.closest('.prof-sec')) e.preventDefault(); });
    grid.addEventListener('drop', e => {
      const t = e.target.closest('.prof-sec'); if(!t || !profUnlocked || !dragId) return;
      e.preventDefault();
      const r = t.getBoundingClientRect();
      const after = r.width < grid.clientWidth * 0.7 ? (e.clientX - r.left) > r.width / 2 : (e.clientY - r.top) > r.height / 2;
      if(t.dataset.dragId !== dragId) moveSecondary(dragId, t.dataset.dragId, after);
      dragId = null; renderProf();
    });
    grid.addEventListener('dragend', () => { dragId = null; grid.querySelectorAll('.dragging').forEach(a => a.classList.remove('dragging')); });
  })();

  const pDlg = document.getElementById('profDlg');
  const pForm = document.getElementById('profForm');
  const pName = document.getElementById('pName');
  const pSkill = document.getElementById('pSkill');
  const pCap = document.getElementById('pCap');
  const pFocus = document.getElementById('pFocus');
  let pEditId = null;
  const ICON_KEYS = [['cook', 'Cooking'], ['fish', 'Fishing'], ['work', 'Work'], ['other', 'Other']];
  var ICO_REMOVED = []; try{ const r = JSON.parse(localStorage.getItem('hearthbook-icons-removed-v1') || '[]'); if(Array.isArray(r)) ICO_REMOVED = r; }catch(e){}
  const iconKey = nm => { const n = (nm || '').toLowerCase(); return (ICON_KEYS.find(k => k[0] !== 'other' && n.includes(k[0])) || ['other'])[0]; };
  // Content icons: the subject gets a subtle pastel (its light and shaded greys); the cloud, rings and plus signs stay grey
  const ICO_PASTEL = {peach: ['#fcdcca', '#f2bca0'], blue: ['#d3eaf8', '#a3cde9'], green: ['#d9f0d4', '#acd7a5'], lilac: ['#e8dff8', '#cab8ec'], yellow: ['#fdf1bd', '#f0da82'], pink: ['#fcd6e1', '#f2adc3']};
  function pastelFor(name){
    const n = String(name || '').toLowerCase();
    const kw = [[/heart|love|health|care|family|baby/, 'pink'], [/car|bus|train|bike|travel|water|fish|swim|boat|rain|sea/, 'blue'], [/house|home|cook|kitchen|food|bread|pizza|cake/, 'peach'], [/work|plant|garden|tree|leaf|forest|bank|money|school|book/, 'green'], [/star|sun|light|music|game|toy|party|gift/, 'yellow']];
    for(const [re, c] of kw) if(re.test(n)) return ICO_PASTEL[c];
    if(n === 'other' || n === 'other professions') return ICO_PASTEL.lilac;
    const keys = Object.keys(ICO_PASTEL); let h = 0; for(const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return ICO_PASTEL[keys[h % keys.length]];
  }
  function tintIcon(svg, name){
    const [lo, mid] = pastelFor(name);
    return String(svg || '').replace(/fill="#f0f0f0"/gi, `fill="${lo}"`).replace(/fill="#c2c2c2"/gi, `fill="${mid}"`);
  }
  function iconSVG(name){ return tintIcon(iconSVGraw(name), name); }
  function profSvg(p){
    if(p.icon && p.icon.startsWith('gen:')){
      try{ const g = SYNCED.find(x => x.id === p.icon.slice(4)); if(g) return tintIcon(g.svg, g.name); }catch(e){}
      return iconSVG(iconKey(p.name));
    }
    return iconSVG(p.icon || p.name);
  }
  let pIconSel = 'other';
  function paintPIcons(){
    let gens = []; try{ gens = SYNCED.filter(isGen); }catch(e){}
    const all = ICON_KEYS.filter(([k]) => !ICO_REMOVED.includes(k)).map(([k, label]) => [k, label, iconSVG(k)]).concat(gens.map(g => ['gen:' + g.id, g.name, tintIcon(g.svg, g.name)]));
    document.getElementById('pIcons').innerHTML = all.map(([k, label, svg]) => `<button type="button" role="radio" aria-checked="${k === pIconSel}" aria-label="${esc(label)}" title="${esc(label)}" data-picon="${esc(k)}">${svg}</button>`).join('');
  }
  document.getElementById('pIcons').addEventListener('click', e => {
    const b = e.target.closest('[data-picon]'); if(!b) return;
    pIconSel = b.dataset.picon; paintPIcons();
  });

  // Background draft for the open profession dialog. Saved on the profession; shown only on its page.
  let pBgDraft = {a: '#fbe3d3', b: '#d3e5f1', img: null};
  function paintPBg(){
    document.getElementById('pBgA').value = pBgDraft.a; document.getElementById('pBgB').value = pBgDraft.b;
    document.getElementById('pBgName').textContent = pBgDraft.img ? 'Picture set' : 'No picture';
    const op = pBgDraft.opacity ?? 20, ope = document.getElementById('pBgOp');
    ope.value = op; ope.disabled = !pBgDraft.img; document.getElementById('pBgOpVal').textContent = op + '%';
    const sw = document.getElementById('pBgSwatch');
    sw.style.background = pBgDraft.img ? bgPicCss(pBgDraft) : `linear-gradient(135deg, ${pBgDraft.a}, ${pBgDraft.b})`;
    if(pBgDraft.img){ sw.style.backgroundSize = 'cover'; sw.style.backgroundPosition = 'center'; }
  }
  ['pBgA', 'pBgB'].forEach(id => document.getElementById(id).addEventListener('input', () => {
    pBgDraft = {...pBgDraft, a: document.getElementById('pBgA').value, b: document.getElementById('pBgB').value};
    paintPBg();
  }));
  document.getElementById('pBgOp').addEventListener('input', e => { pBgDraft = {...pBgDraft, opacity: +e.target.value}; paintPBg(); });
  document.getElementById('pBgPick').addEventListener('click', () => document.getElementById('pBgFile').click());
  document.getElementById('pBgClear').addEventListener('click', () => { pBgDraft = {...pBgDraft, img: null}; paintPBg(); });
  document.getElementById('pBgFile').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0]; e.target.value = ''; if(!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        pBgDraft = {...pBgDraft, img: c.toDataURL('image/jpeg', 0.8)}; paintPBg();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  // Sets the page background to the open secondary profession's own one, or back to the main background.
  function syncPageBg(){
    let o = null;
    try{
      const onProf = document.getElementById('panel-professions').classList.contains('active');
      const p = onProf && profOpenId && P.find(x => x.id === profOpenId);
      if(p && !p.main && p.bg) o = p.bg;
    }catch(e){}
    BG_OVERRIDE = o; applyBg();
    // Secondary background pictures sit above the main one, so hide them while the profession's own background shows.
    const bl = document.getElementById('bgLayers'); if(bl) bl.style.display = o ? 'none' : '';
  }
  let pWhere = null;
  // admin page, Modules: the same dialog edits a module's shared name, focus, icon and background
  let pEditMod = null;
  const modFields = on => { document.getElementById('pMod').closest('.field').hidden = on; };
  function openModDef(key){
    const m = moduleInfo(key); if(!m || !window.HEARTHLOG_STRUCTURE) return;
    const d = modDef(key);
    pEditMod = key; pEditId = null; pWhere = null;
    document.getElementById('profTitle').textContent = 'Edit module';
    pName.value = d.name || m.name; pFocus.value = d.focus != null ? d.focus : (m.focus || '');
    pSkill.value = 0; pCap.value = 300; modFields(true);
    document.getElementById('pBgWrap').hidden = false;
    pBgDraft = d.bg ? {...d.bg} : {a: GRAD.a, b: GRAD.b, img: null}; paintPBg();
    pIconSel = d.icon || iconKey(pName.value); paintPIcons();
    const pd = document.getElementById('pDelete'); pd.hidden = true; document.getElementById('pDelMsg').hidden = true;
    pDlg.showModal(); pName.focus();
  }
  function openProf(id = null, where = null){
    pEditMod = null; modFields(false);
    pWhere = where;
    pEditId = id;
    const p = id ? P.find(x => x.id === id) : null;
    document.getElementById('profTitle').textContent = p ? 'Edit Profession' : 'Add Profession';
    pName.value = p ? p.name : '';
    pSkill.value = p ? p.skill : 0;
    pCap.value = p ? p.cap : 300;
    pFocus.value = p ? (p.focus || '') : '';
    { // the module is the page this profession shows; each module can be used by one profession, System modules cannot be changed
      const sel = document.getElementById('pMod'), cur = p ? (p.module || '') : '', sys = !!(moduleOf(p) || {}).system;
      const free = MODULE_INFO.filter(m => m.key === cur || (!m.system && moduleAllowed(m.key) && !profOfModule(m.key)));
      sel.innerHTML = '<option value="">None (a plain page)</option>' + free.map(m => `<option value="${esc(m.key)}">${esc(m.name)}${m.system ? ' (System module)' : ''}</option>`).join('');
      sel.value = cur; sel.disabled = sys;
      document.getElementById('pModHint').textContent = sys ? 'A System module: the app needs it, so it cannot be changed.' : 'The page this profession shows.';
    }
    document.getElementById('pBasis').innerHTML = CLASSES.map(k => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('');
    document.getElementById('pBasis').value = p && classById(p.skillCls) ? p.skillCls : (CLASSES[0] || {}).id || '';
    document.getElementById('pBgWrap').hidden = !(p ? !p.main : pWhere === 'secondary');
    pBgDraft = p && p.bg ? {...p.bg} : {a: GRAD.a, b: GRAD.b, img: null};
    paintPBg();
    pIconSel = p ? (p.icon || iconKey(p.name)) : 'other';
    paintPIcons();
    const pd = document.getElementById('pDelete'), pm = document.getElementById('pDelMsg'); pd.hidden = !p; pd.textContent = 'Delete profession'; pd.dataset.armed = ''; pd.disabled = !!(p && p.required); pd.title = p && p.required ? 'A System module: the app needs it, so it cannot be deleted' : ''; pm.hidden = true;
    pDlg.showModal();
    pName.focus();
  }

  
  const profClick = e => {
    const b = e.target.closest('[data-edit-prof]');
    if(b){ openProf(b.dataset.editProf); return; }
    if(e.target.closest('[data-prof-back]')){ profOpenId = null; paintProfDetail(); renderProf(); window.scrollTo(0, 0); return; }
    const c = e.target.closest('[data-prof-open]');
    if(c && profUnlocked) return;
    if(c){ profOpenId = c.dataset.profOpen; paintProfDetail(); window.scrollTo(0, 0); }
  };
  document.getElementById('profGrid').addEventListener('click', profClick);
  (function(){
    const cm = document.getElementById('charMain');
    const go = e => {
      const c = e.target.closest('[data-go-main]'); if(!c) return;
      if(e.type === 'keydown'){ if(e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
      document.querySelector('[data-tab="professions"]').click(); profOpenId = c.dataset.goMain; renderProf(); window.scrollTo(0, 0);
    };
    cm.addEventListener('click', go); cm.addEventListener('keydown', go);
  })();
  document.getElementById('tab-professions').addEventListener('click', () => { if(profOpenId){ profOpenId = null; paintProfDetail(); renderProf(); } });
  document.getElementById('profDetail').addEventListener('click', profClick);
  document.getElementById('pCancel').addEventListener('click', () => pDlg.close());
  // Delete: the first click asks for confirmation, the second removes the profession. Objects (documents, people, fish ...) stay in the database.
  document.getElementById('pDelete').addEventListener('click', () => {
    const b = document.getElementById('pDelete'), msg = document.getElementById('pDelMsg'), p = pEditId && P.find(x => x.id === pEditId); if(!p) return;
    if(!b.dataset.armed){ b.dataset.armed = '1'; b.textContent = 'Yes, delete'; msg.hidden = false; msg.textContent = `Delete the profession "${p.name}"? Its page and skill progress are removed. Objects stay in the database. Click "Yes, delete" to confirm.`; return; }
    P = P.filter(x => x.id !== p.id);
    if(profOpenId === p.id) profOpenId = null;
    saveP(); pDlg.close();
    try{ paintProfDetail(); }catch(e){} try{ renderProf(); }catch(e){} try{ paintClasses(); paintDb(); }catch(e){}
  });
  // a profession's module, and the class it counts when it has none yet
  function setProfModule(p, key){
    const m = moduleInfo(key);
    if(!m || m.system || (profOfModule(key) && profOfModule(key) !== p)){ delete p.module; return; }
    p.module = key;
    const c = modCls(m); if(c && !p.skillCls){ p.skillCls = c; p.clsFor = c; p.clsXp = objectsOfClass(c).length; }
  }
  document.getElementById('pMod').addEventListener('change', e => { const m = moduleInfo(e.target.value); if(m && !pName.value.trim()){ pName.value = m.name; if(!pFocus.value.trim()) pFocus.value = m.focus || ''; } });
  pForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = pName.value.trim();
    if(!name){ pName.focus(); return; }
    if(pEditMod){
      MODDEF = {...MODDEF, [pEditMod]: {name, focus: pFocus.value.trim(), icon: pIconSel, bg: {...pBgDraft}}};
      modsPush(); pDlg.close(); paintProfSettings();
      return;
    }
    const cap = Math.max(1, parseInt(pCap.value, 10) || 1);
    const skill = Math.min(cap, Math.max(0, parseInt(pSkill.value, 10) || 0));
    const focus = pFocus.value.trim();
    
    let target;
    if(pEditId){
      target = P.find(x => x.id === pEditId);
      if(target) Object.assign(target, {name, skill, cap, focus, icon: pIconSel});
      if(target && !(moduleOf(target) || {}).system) setProfModule(target, document.getElementById('pMod').value);
      if(target && !target.main) target.bg = {...pBgDraft};
    }else{
      target = {id: uid(), name, skill, cap, focus, icon: pIconSel};
      setProfModule(target, document.getElementById('pMod').value);
      if(!target.main) target.bg = {...pBgDraft};
      P.push(target);
    }
    
    saveP();
    pDlg.close();
    renderProf();

    paintSettings();
    paintProfSettings();
  });

  // ---------- professions: primary choice shared with Settings ----------
  function applyPrimary(id){
    if(!P.some(p => p.main)) return;
    P.forEach(p => { delete p.main; });
    saveP();
    renderProf();
  }
  function paintProfSettings(){
    const pri = document.getElementById('profPrimary'), sec = document.getElementById('profSecondary');
    if(!pri || !sec) return;
    const cur = null;
    const row = (p, isPri) => `<div class="row"><div><div class="row-label">${esc(p.name)}</div><div class="row-hint">${esc(p.focus || '')}</div></div><div class="row-end">${isPri ? '<span class="muted small">Primary</span>' : ''}${p.required ? '<span class="mod-sys">System module</span><span class="prof-lock" role="img" aria-label="System module" title="A System module: the app needs it, so it comes with every profile and cannot be removed"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#fff"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="15.5" r="1.4" fill="#b9c4be"/></svg></span>' : ''}<span class="set-icon" aria-hidden="true">${profSvg(p)}</span>${modsShared() && moduleOf(p) ? '' : `<button class="nb edit-btn" type="button" data-edit-prof="${p.id}" aria-label="Edit ${esc(p.name)}" title="Edit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>`}</div></div>`;
    applyModDefs();
    // the admin page (structure mode): every module with its shared name, focus, icon and background
    if(window.HEARTHLOG_STRUCTURE){
      const ED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
      sec.innerHTML = MODULE_INFO.slice().sort((a, b) => (b.system ? 1 : 0) - (a.system ? 1 : 0) || a.name.localeCompare(b.name)).map(m => {
        const d = modDef(m.key), nm = d.name || m.name;
        const lk = modLocked(m.key), why = lk ? `Make ${nm} available to households` : `Lock ${nm} for every household`;
        return `<div class="row${lk ? ' mod-locked' : ''}"><div><div class="row-label">${esc(nm)}</div><div class="row-hint">${lk ? 'Locked: no household sees it' : esc(d.focus != null ? d.focus : (m.focus || ''))}</div></div><div class="row-end">${m.system ? '<span class="mod-sys">System module</span>' : `${lk ? '<span class="mod-sys mod-plan">Locked</span>' : ''}<button class="mod-switch" type="button" role="switch" aria-checked="${!lk}" data-mod-lock="${esc(m.key)}" title="${esc(why)}" aria-label="${esc(why)}"><i></i></button>`}<span class="set-icon" aria-hidden="true">${profSvg({name: nm, icon: d.icon})}</span><button class="nb edit-btn" type="button" data-edit-mod="${esc(m.key)}" aria-label="Edit ${esc(nm)}" title="Edit">${ED}</button></div></div>`;
      }).join('');
      return;
    }
    pri.innerHTML = cur ? row(cur, true) : '<p class="row-hint">No professions yet.</p>';
    // Every module is listed, with a switch to show it on Fellowship and Professions. System modules are always on.
    // A module the household's plan does not include is locked (a system admin turns it on, on the admin page).
    // the switch says what pressing it does: Activate when off, Deactivate when on
    const sw = (key, on, locked, why) => `<button class="mod-switch has-txt" type="button" role="switch" aria-checked="${on}" data-mod-toggle="${esc(key)}"${locked ? ' disabled' : ''} title="${esc(why)}"><span class="sw-txt">${on ? 'Deactivate' : 'Activate'}</span><i aria-hidden="true"></i></button>`;
    // a household admin's switch turns the module on or locked for the whole household
    const hhAdmin = !!window.HEARTHLOG_HOUSEHOLD && typeof SH !== 'undefined' && SH.role === 'admin';
    const modRow = m => {
      const p = profOfModule(m.key), allowed = moduleAllowed(m.key), on = hhAdmin ? allowed : allowed && !!p && !p.off;
      if(p && p.required) return row(p, false);
      const nm = (p && p.name) || modDef(m.key).name || m.name;
      const why = hhAdmin ? (allowed ? `Lock ${nm} for the household` : `Turn ${nm} on for the household`)
        : !allowed ? `${nm} is locked: an admin of the household can turn it on` : on ? `Turn ${nm} off` : `Turn ${nm} on`;
      const hint = allowed ? esc((p && p.focus) || m.focus || '') : hhAdmin ? 'Locked for the household. Turn it on to offer it to everyone.' : 'Locked. An admin of the household can turn it on.';
      return `<div class="row${allowed ? '' : ' mod-locked'}"><div><div class="row-label">${esc(nm)}</div><div class="row-hint">${hint}</div></div><div class="row-end">${sw(m.key, on, !allowed && !hhAdmin, why)}${p ? `<span class="set-icon" aria-hidden="true">${profSvg(p)}</span>` : ''}${p && allowed && !modsShared() ? `<button class="nb edit-btn" type="button" data-edit-prof="${p.id}" aria-label="Edit ${esc(p.name)}" title="Edit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>` : ''}</div></div>`;
    };
    const mods = MODULE_INFO.filter(m => !modLocked(m.key)).sort((a, b) => (b.system ? 1 : 0) - (a.system ? 1 : 0) || (moduleAllowed(b.key) ? 1 : 0) - (moduleAllowed(a.key) ? 1 : 0) || a.name.localeCompare(b.name));
    // professions without a module (plain pages) keep their rows
    const plain = P.filter(p => (!cur || p.id !== cur.id) && !moduleOf(p));
    const html = mods.map(modRow).join('') + plain.map(p => row(p, false)).join('');
    sec.innerHTML = html || '<p class="row-hint">No professions yet.</p>';
  }
  // the switch: on gives the module its profession (made the first time), off only hides it; nothing is deleted
  // admin page, Modules: lock a module for every household (it disappears from the app) or make it available again
  async function lockModule(key){
    const m = moduleInfo(key); if(!m || m.system || !window.HEARTHLOG_STRUCTURE) return;
    const lock = !modLocked(key), nm = modDef(key).name || m.name;
    if(lock && !await askLock('Lock ' + nm + ' for every household?', nm + ' disappears from Hearthlog for every household, and nobody can turn it on. Nothing saved in it is deleted: it comes back when you make it available again.')) return;
    MODLOCK = lock ? [...new Set(MODLOCK.concat([key]))] : MODLOCK.filter(k => k !== key);
    modsPush(); paintProfSettings();
  }
  function askLock(title, text){
    const dlg = document.getElementById('modLockDlg');
    document.getElementById('modLockT').textContent = title; document.getElementById('modLockP').textContent = text;
    return new Promise(res => {
      const done = v => { dlg.close(); document.getElementById('modLockOk').onclick = document.getElementById('modLockNo').onclick = dlg.oncancel = null; res(v); };
      document.getElementById('modLockOk').onclick = () => done(true); document.getElementById('modLockNo').onclick = () => done(false); dlg.oncancel = () => done(false);
      dlg.showModal(); document.getElementById('modLockNo').focus();
    });
  }
  // household admins: on = offered to the whole household (and shown for them); off = locked for everyone, after asking
  let modBusy = false;
  async function setHouseholdModule(key){
    const m = moduleInfo(key); if(!m || m.system || modBusy) return;
    const on = !moduleAllowed(key), nm = modDef(key).name || m.name;
    if(!on && !await askLock('Lock ' + nm + '?', nm + ' is hidden for everyone in the household until an admin turns it on again. Nothing saved in it is deleted.')) return;
    modBusy = true;
    try{
      const u = await window.claude.use('user'); await u.setModule(key, on);
      const p = profOfModule(key);
      if(on){ if(!p || p.off) toggleModule(key); }
      else if(p && profOpenId === p.id) profOpenId = null;
    }catch(e){ const h = document.querySelector('#cat-professions .row-hint'); if(h) h.textContent = e.message || 'Could not change the module.'; }
    finally{ modBusy = false; }
    paintProfSettings(); try{ paintProfDetail(); }catch(e){} renderProf();
  }
  function toggleModule(key){
    const m = moduleInfo(key); if(!m || m.system || !moduleAllowed(key)) return;
    let p = profOfModule(key);
    if(p && !p.off) p.off = true;
    else if(p) delete p.off;
    else{
      p = {id: uid(), name: modDef(key).name || m.name, skill: 0, cap: 300, focus: m.focus || '', main: false, module: key};
      const c = modCls(m); if(c){ p.skillCls = c; p.clsFor = c; p.clsXp = objectsOfClass(c).length; }
      P.push(p);
    }
    if(p.off && profOpenId === p.id) profOpenId = null;
    saveP(); paintProfSettings(); try{ paintProfDetail(); }catch(e){} renderProf();
  }
  document.getElementById('cat-professions').addEventListener('click', e => {
    const lb = e.target.closest('[data-mod-lock]');
    if(lb){ lockModule(lb.dataset.modLock); return; }
    const em = e.target.closest('[data-edit-mod]');
    if(em){ openModDef(em.dataset.editMod); return; }
    const t = e.target.closest('[data-mod-toggle]');
    if(t){ if(t.disabled) return; if(window.HEARTHLOG_HOUSEHOLD && typeof SH !== 'undefined' && SH.role === 'admin') setHouseholdModule(t.dataset.modToggle); else toggleModule(t.dataset.modToggle); return; }
    const a = e.target.closest('[data-add-prof]');
    if(a){ openProf(null, a.dataset.addProf); return; }
    const ed = e.target.closest('[data-edit-prof]');
    if(ed){ openProf(ed.dataset.editProf); return; }
    const b = e.target.closest('[data-prim]');
    if(!b) return;
    draft.primary = b.dataset.prim;
    paintSettings();
    paintProfSettings();
  });
  const mainNow = (P.find(p => p.main) || P[0] || {}).id || null;
  if(!SAVED.primary) SAVED.primary = mainNow;
  if(!draft.primary) draft.primary = SAVED.primary;
  paintProfSettings();
  renderProf();
