// Hearthlog: Fellowship: character picture, item slots, household name, family members, avatars.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- character picture: an uploaded image replaces the pixel art ----------
  const PHOTO_KEY = 'hearthbook-char-photo-v1';
  const photoEl = document.getElementById('charPhoto'), pixEl = document.getElementById('portraitEmpty');
  const photoIn = document.getElementById('charPhotoInput'), photoMsg = document.getElementById('photoMsg');
  const photoMsgs = ['photoMsg', 'photoMsgS'].map(id => document.getElementById(id));
  let photoTimer;
  function flashPhotoMsg(text){
    clearTimeout(photoTimer);
    photoMsgs.forEach(m => { m.classList.remove('fade'); m.textContent = text; });
    photoTimer = setTimeout(() => {
      photoMsgs.forEach(m => m.classList.add('fade'));
      photoTimer = setTimeout(() => { photoMsgs.forEach(m => { m.textContent = ''; m.classList.remove('fade'); }); }, 400);
    }, 5000);
  }
  function showPhoto(src){
    if(src){ photoEl.src = src; photoEl.hidden = false; pixEl.hidden = true; }
    else { photoEl.hidden = true; photoEl.removeAttribute('src'); pixEl.hidden = false; }
    const th = document.getElementById('chThumb');
    if(th) th.style.backgroundImage = src ? `url('${src}')` : '';
  }
  let savedPhoto = null;
  try{ savedPhoto = localStorage.getItem(PHOTO_KEY); }catch(e){}
  showPhoto(savedPhoto);
  // The portrait itself is the control: click it to choose a new picture.
  const portrait = document.getElementById('portrait');
  portrait.addEventListener('click', () => photoIn.click());
  portrait.addEventListener('keydown', e => {
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); photoIn.click(); }
  });
  photoIn.addEventListener('change', () => {
    const file = photoIn.files && photoIn.files[0];
    photoIn.value = '';
    if(!file) return;
    if(!file.type.startsWith('image/')){ flashPhotoMsg('Choose an image file.'); return; }
    const reader = new FileReader();
    reader.onerror = () => flashPhotoMsg('Could not read that file. Try another image.');
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => flashPhotoMsg('Could not open that image. Try a JPEG or PNG.');
      img.onload = () => {
        const s = Math.min(1, 900 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const url = cv.toDataURL('image/jpeg', 0.85);
        showPhoto(url);
        try{ localStorage.setItem(PHOTO_KEY, url); flashPhotoMsg('Picture saved in this browser.'); }
        catch(e){ flashPhotoMsg('Shown for now, but too large to keep after you leave.'); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  // ---------- item slots around the picture, like a paper doll ----------
  // 1 to 8 slots in total, split between the two sides. Count and names are set in Settings > Character.
  const SLOT_KEY = 'hearthbook-slots-v1';
  const SLOT_DEFAULTS = ['Head', 'Neck', 'Chest', 'Hands', 'Waist', 'Legs', 'Feet', 'Trinket'];
  let SL = {count: 8, names: SLOT_DEFAULTS.slice(), icons: SLOT_DEFAULTS.map(() => '')};
  try{
    const s = JSON.parse(localStorage.getItem(SLOT_KEY) || 'null');
    if(s){
      const c = parseInt(s.count, 10);
      if(c >= 1 && c <= 8) SL.count = c;
      if(Array.isArray(s.icons)) SL.icons = SLOT_DEFAULTS.map((d, i) => typeof s.icons[i] === 'string' ? s.icons[i] : '');
      if(Array.isArray(s.names)) SL.names = SLOT_DEFAULTS.map((d, i) => typeof s.names[i] === 'string' ? s.names[i].slice(0, 24) : d);
    }
  }catch(e){}
  const slotName = i => SL.names[i].trim() || `Slot ${i + 1}`;
  function saveSlots(){ try{ localStorage.setItem(SLOT_KEY, JSON.stringify(SL)); }catch(e){} }
  // A slot icon is one of the Content icons: a built-in key (cook, fish, work, other) or gen:<id> for a generated icon.
  function slotSvg(key){
    if(!key) return '';
    if(key.startsWith('gen:')){ try{ const g = SYNCED.find(x => x.id === key.slice(4)); return g ? tintIcon(g.svg, g.name) : ''; }catch(e){ return ''; } }
    try{ return iconSVG(key); }catch(e){ return ''; }
  }
  function renderSlots(){
    // slots sit on a ring around the portrait, evenly spaced, starting at the top
    const n = SL.count;
    document.getElementById('slotsLeft').innerHTML = Array.from({length: n}, (_, i) => {
      const a = (-90 + i * 360 / n) * Math.PI / 180;
      const x = (50 + 42 * Math.cos(a)).toFixed(2), y = (50 + 42 * Math.sin(a)).toFixed(2);
      return `<div class="slot" style="left:${x}%;top:${y}%" role="img" aria-label="${esc(slotName(i))} slot, empty" title="${esc(slotName(i))}">${slotSvg(SL.icons[i]) ? `<i class="slot-ico">${slotSvg(SL.icons[i])}</i>` : `<span>${esc(slotName(i))}</span>`}</div>`;
    }).join('');
    document.getElementById('slotsRight').innerHTML = '';
  }
  function paintSlotSettings(){
    document.getElementById('slotCount').textContent = SL.count;
    document.getElementById('slotMinus').disabled = SL.count <= 1;
    document.getElementById('slotPlus').disabled = SL.count >= 8;
    document.getElementById('slotList').innerHTML = Array.from({length: SL.count}, (_, i) =>
      `<div class="row slot-row"><span class="row-label">Slot ${i + 1}</span><input class="txt" type="text" maxlength="24" data-slot-name="${i}" value="${esc(SL.names[i])}" aria-label="Name of slot ${i + 1}"><button class="nb slot-ico-btn" type="button" data-slot-icon="${i}" aria-label="${slotSvg(SL.icons[i]) ? 'Change' : 'Add'} icon for slot ${i + 1}" title="${slotSvg(SL.icons[i]) ? 'Change icon' : 'Add icon'}">${slotSvg(SL.icons[i]) || '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'}</button></div>`).join('');
  }
  document.getElementById('slotMinus').addEventListener('click', () => { if(SL.count > 1){ SL.count--; saveSlots(); renderSlots(); paintSlotSettings(); } });
  document.getElementById('slotPlus').addEventListener('click', () => { if(SL.count < 8){ SL.count++; saveSlots(); renderSlots(); paintSlotSettings(); } });
  document.getElementById('slotList').addEventListener('input', e => {
    const el = e.target.closest('[data-slot-name]');
    if(!el) return;
    SL.names[Number(el.dataset.slotName)] = el.value;
    saveSlots();
    renderSlots();
  });
  // Icon picker for a slot.
  let slotPick = 0;
  const siDlg = document.getElementById('slotIconDlg'), siGrid = document.getElementById('slotIconGrid');
  function openSlotIcons(i){
    slotPick = i;
    let gens = []; try{ gens = SYNCED.filter(isGen); }catch(e){}
    const all = [['cook', 'Cooking', slotSvg('cook')], ['fish', 'Fishing', slotSvg('fish')], ['work', 'Work', slotSvg('work')], ['other', 'Other', slotSvg('other')]].concat(gens.map(g => ['gen:' + g.id, g.name, tintIcon(g.svg, g.name)]));
    siGrid.innerHTML = all.map(([k, label, svg]) => `<button type="button" role="radio" aria-checked="${SL.icons[i] === k}" aria-label="${esc(label)}" title="${esc(label)}" data-si="${esc(k)}">${svg}</button>`).join('');
    document.getElementById('slotIconTitle').textContent = `Icon for ${slotName(i)}`;
    document.getElementById('slotIconClear').hidden = !SL.icons[i];
    siDlg.showModal();
  }
  function setSlotIcon(k){ SL.icons[slotPick] = k; saveSlots(); renderSlots(); paintSlotSettings(); siDlg.close(); }
  siGrid.addEventListener('click', e => { const b = e.target.closest('[data-si]'); if(b) setSlotIcon(b.dataset.si); });
  document.getElementById('slotIconClear').addEventListener('click', () => setSlotIcon(''));
  document.getElementById('slotIconCancel').addEventListener('click', () => siDlg.close());
  document.getElementById('slotList').addEventListener('click', e => { const b = e.target.closest('[data-slot-icon]'); if(b) openSlotIcons(Number(b.dataset.slotIcon)); });
  document.getElementById('chImgBtn').addEventListener('click', () => photoIn.click());
  renderSlots();
  paintSlotSettings();

  // ---------- Household name: Edit / Save lock ----------
  (function householdLock(){
    const inp = document.getElementById('householdInput'), btn = document.getElementById('hhToggle'), msg = document.getElementById('hhMsg');
    let t = null, locked = false;
    function setLocked(v){
      locked = v;
      inp.disabled = v;
      btn.classList.toggle('round', v);
      if(v) btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
      else btn.textContent = 'Save';
      btn.setAttribute('aria-label', v ? 'Edit household name' : 'Save household name');
    }
    function flash(text){
      clearTimeout(t); msg.classList.remove('fade'); msg.textContent = text;
      t = setTimeout(() => { msg.classList.add('fade'); t = setTimeout(() => { msg.textContent = ''; msg.classList.remove('fade'); }, 400); }, 5000);
    }
    setLocked(!!inp.value.trim());
    btn.addEventListener('click', () => {
      if(locked){ setLocked(false); inp.focus(); return; }
      if(!inp.value.trim()){ flash('Enter a name first.'); inp.focus(); return; }
      setLocked(true); flash('Saved and locked');
    });
  })();

  // ---------- Family members (Settings > Family) ----------
  const MEM_KEY = 'hearthbook-members-v1';
  let MEM = [];
  // Family members = Person objects with Family member = yes. MEM is built from them (member id = familyId,
  // so Journey owners and other references keep working); saveMem writes MEM back into those objects.
  // Role and notes are properties of the Person; colour and health notes are kept on the object (fam).
  const FAM_OWN = new Set(['id', 'personId', 'name', 'role', 'roleId', 'notes', 'birthday']);
  const famColor = id => { let h = 0; for(const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return MEM_COLORS[h % MEM_COLORS.length]; };
  function memFromItems(){
    const old = new Map(MEM.map(m => [m.id, m]));
    MEM = K.items.filter(i => i.cls === GID.cls.person && (i.meta || {})[GID.prop.familymember] === true).map(it => {
      const id = it.familyId || it.id, m = old.get(id) || {id}, meta = it.meta || {};
      Object.keys(m).forEach(k => { if(k !== 'id') delete m[k]; });
      Object.assign(m, it.fam || {}, {personId: it.id, name: it.name || '', roleId: meta[GID.prop.famRole] || '', role: famRoleName(meta[GID.prop.famRole]), notes: meta[GID.prop.famNotes] || ''});
      if(!m.color) m.color = famColor(id);
      return m;
    });
  }
  function saveMem(){
    const keep = new Set();
    MEM.forEach(m => {
      const it = K.items.find(i => i.id === m.personId); if(!it) return;
      keep.add(it.id);
      it.cls = GID.cls.person; it.familyId = m.id; it.meta = it.meta || {};
      it.meta[GID.prop.familymember] = true;
      if(m.roleId !== undefined) it.meta[GID.prop.famRole] = m.roleId;
      if(m.notes !== undefined) it.meta[GID.prop.famNotes] = m.notes;
      const fam = {}; Object.keys(m).forEach(k => { if(!FAM_OWN.has(k) && m[k] !== undefined) fam[k] = m[k]; }); it.fam = fam;
    });
    // taken off the family: the Person stays, only Family member is switched off
    K.items.forEach(i => { if(!keep.has(i.id) && i.meta && i.meta[GID.prop.familymember] === true){ i.meta[GID.prop.familymember] = false; delete i.familyId; } });
    save();
  }
  var GAR = [];   // devices and vehicles: {id, kind, name, type, owner, due, notes, t}
  var AVS = [];   // generated portraits: {id, memId, svg, t}
  // Skill rules point at classes by GUID
  P.forEach(p => { if(p.skillCls) p.skillCls = GID.cls[p.skillCls] || p.skillCls; if(p.clsFor) p.clsFor = GID.cls[p.clsFor] || p.clsFor; });
  // Runs once: removes every object (knowledge items, fish species, contacts, recipes, family members) and gives GUIDs to
  // any object type, class or property that still has an older short ID. Categories, professions and settings stay.
  (function clearObjectsOnce(){
    return; // retired: it ran once long ago; on a new device it must never clear anything again
    const FLAG = 'hearthbook-objects-cleared-v1';
    try{ if(localStorage.getItem(FLAG)) return; localStorage.setItem(FLAG, '1'); }catch(e){ return; }
    const clsMap = {}, otMap = {};
    OBJ_TYPES.forEach(o => { if(!isGuid(o.id)){ otMap[o.id] = guid(); o.id = otMap[o.id]; } });
    CLASSES.forEach(k => { if(!isGuid(k.id)){ clsMap[k.id] = guid(); k.id = clsMap[k.id]; } if(otMap[k.ot]) k.ot = otMap[k.ot]; });
    META.forEach(f => { if(!isGuid(f.id)) f.id = guid(); if(f.clsShow) f.clsShow = f.clsShow.map(c => clsMap[c] || c); });
    K.items = []; MEM = []; KT.recipes = [];
    P.forEach(p => {
      p.fishSeeded = true;
      if(p.fish) p.fish = [];
      if(p.contacts) p.contacts = [];
      p.clsXp = 0;
      if(p.skillCls) p.skillCls = clsMap[p.skillCls] || p.skillCls;
      if(p.clsFor) p.clsFor = clsMap[p.clsFor] || p.clsFor;
    });
    saveObjTypes(); saveClasses(); saveMeta(); save(); saveP(); saveMem(); ktSave();
    try{ paintClasses(); paintMetaSettings(); render(); }catch(e){}
  })();
  // a family member points at an existing Person object; the name and birthday come from that person
  const MEM_COLORS = ['#e07a2f', '#3d6e8f', '#33704f', '#b5552b', '#7a4a9a', '#b8892a', '#5d7f8a', '#c0567b', '#4f8f6f', '#a2573f'];
  try{ memFromItems(); }catch(e){}
  const randColor = () => MEM_COLORS[Math.floor(Math.random() * MEM_COLORS.length)];
  const memPerson = m => m.personId ? K.items.find(i => i.id === m.personId) : null;
  const memTitle = m => ((memPerson(m) || {}).name || m.name || '').trim() || 'New member';
  const memBdayOf = m => { const pr = memPerson(m); const v = pr && (pr.meta || {})[GID.prop.birthday]; return v || m.birthday || ''; };
  const initialsOf = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
  // owners: every Journey entry, note and shopping list can belong to a family member
  const ownerOpts = sel => '<option value="">No owner</option>' + MEM.map(m => `<option value="${esc(m.id)}"${m.id === sel ? ' selected' : ''}>${esc(memTitle(m))}</option>`).join('');
  const ownersOf = x => Array.isArray(x.owners) ? x.owners : (x.owner ? [x.owner] : []);
  const ownerAvs = (ids, size) => ids.map(id => ownerAv(id, size)).filter(Boolean).join('');
  const ownerAv = (id, size) => { const m = id && MEM.find(x => x.id === id); return m ? `<span title="${esc(memTitle(m))}" style="display:inline-flex">${memAv(m, size || 24)}</span>` : ''; };
  const avatarHtml = (name, color, size) => `<span class="mem-av" style="width:${size}px;height:${size}px;background:${esc(color || '#5d7f8a')};font-size:${Math.round(size * 0.4)}px" aria-hidden="true">${esc(initialsOf(name))}</span>`;
  const safeSvg = v => typeof v === 'string' && /^<svg[\s>]/.test(v) && v.length < 6000 && !/<script|<foreignObject|<image|<a[\s>]|\son\w+\s*=|javascript:|href\s*=/i.test(v);
  const memAv = (m, size) => avatarHtml(memTitle(m), m.color, size);
  const fmtBday = v => { if(!v) return ''; const d = new Date(v + 'T00:00'); return isNaN(d) ? '' : d.toLocaleDateString(undefined, {day: 'numeric', month: 'long', year: 'numeric'}); };
  function renderMembers(){
    try{ renderCharWeek(); }catch(e){}
    try{ setTimeout(renderAvatars); }catch(e){}
    try{ chNameSync(); }catch(e){}
    const box = document.getElementById('memberList');
    const bdSrc = document.querySelector('#bdIcon svg');
    const bdayIco = bdSrc ? bdSrc.outerHTML : '';
    box.className = 'member-list';
    if(!MEM.length){ box.innerHTML = '<p class="row-hint">No family members yet. Use + to add one.</p>'; return; }
    box.innerHTML = MEM.map(m => `<button class="member-card" type="button" data-mem-edit="${m.id}" aria-label="Edit ${esc(memTitle(m))}">${memAv(m, 30)}<strong class="member-name">${esc(memTitle(m))}</strong><span class="member-role muted small">${esc(m.role || '')}</span><span class="member-bday muted small">${memBdayOf(m) ? bdayIco + esc(fmtBday(memBdayOf(m))) : ''}</span></button>`).join('');
  }
  // Settings > Household > Users: each family member's avatar is their initials on a colour picked here
  const saveAvs = () => obPush('avatars');
  function renderAvatars(){
    const box = document.getElementById('avatarList'); if(!box) return;
    if(!MEM.length){ box.innerHTML = '<p class="row-hint">No family members yet. Add them in Settings, Family members.</p>'; return; }
    const DROP = '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5.5 4 4"/><path d="M17 3.5a2.1 2.1 0 0 1 3 3l-2.5 2.5-3-3z"/><path d="M14.5 6.5 5 16l-1 4 4-1 9.5-9.5"/></svg>';
    box.innerHTML = '<h4 class="icon-group-title">Users</h4>' + MEM.map(m => {
      return `<div class="av-user" data-av="${esc(m.id)}"><div class="av-row">${memAv(m, 44)}<strong>${esc(memTitle(m))}</strong><span class="muted small">${esc(m.role || '')}</span><label class="av-col" title="Change colour"><input type="color" value="${esc(m.color || '#5d7f8a')}" data-av-col="${esc(m.id)}" aria-label="Avatar colour for ${esc(memTitle(m))}">${DROP}</label></div></div>`;
    }).join('');
  }
  (() => {
    const box = document.getElementById('avatarList'); if(!box) return;
    const refresh = () => { saveMem(); renderMembers(); try{ renderCharWeek(); }catch(e){} };
    box.addEventListener('change', e => { const i = e.target.closest('[data-av-col]'); if(!i) return; const m = MEM.find(x => x.id === i.dataset.avCol); if(m){ m.color = i.value; refresh(); } });
  })();
  const memDlg = document.getElementById('memDlg');
  let memEditing = null;
  function paintMemAv(){ const pe = K.items.find(i => i.id === document.getElementById('mPerson').value); document.getElementById('mAv').innerHTML = avatarHtml(pe ? pe.name : memEditing ? memTitle(memEditing) : '?', document.getElementById('mColor').value, 40); }
  function openMem(m){
    memEditing = m || null;
    document.getElementById('memTitleDlg').textContent = m ? 'Edit family member' : 'Add family member';
    const taken = new Set(MEM.filter(x => !m || x.id !== m.id).map(x => x.personId).filter(Boolean));
    const persons = K.items.filter(i => i.cls === GID.cls.person && !taken.has(i.id)).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const sel = document.getElementById('mPerson');
    sel.innerHTML = '<option value="">Choose a person</option>' + persons.map(i => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('');
    sel.value = m && m.personId && persons.some(i => i.id === m.personId) ? m.personId : '';
    document.getElementById('mPersonHint').textContent = persons.length ? 'Choose from the existing persons. Create a new person in Knowledge or on the Contacts page first.' : 'There are no persons left to add. Create a new person in Knowledge or on the Contacts page first.';
    document.getElementById('mName').value = m ? memTitle(m) : '';
    document.getElementById('mColor').value = m && m.color ? m.color : randColor();
    { const rs = document.getElementById('mRole'), rv = vlValues(FAM_ROLE.vl), cur = m ? (m.roleId || '') : '';
      rs.innerHTML = '<option value="">None</option>' + rv.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('');
      rs.value = rv.some(v => v.id === cur) ? cur : ''; }
    document.getElementById('mNotes').value = m ? (m.notes || '') : '';
    document.getElementById('mDelete').hidden = !m;
    paintMemAv();
    memDlg.showModal();
    sel.focus();
  }
  document.getElementById('mPerson').addEventListener('change', () => { const pe = K.items.find(i => i.id === document.getElementById('mPerson').value); if(pe) document.getElementById('mName').value = pe.name || ''; paintMemAv(); });
  document.getElementById('mColor').addEventListener('input', paintMemAv);
  document.getElementById('mCancel').addEventListener('click', () => memDlg.close());
  document.getElementById('mDelete').addEventListener('click', () => {
    if(memEditing){ MEM = MEM.filter(x => x.id !== memEditing.id); saveMem(); renderMembers(); syncFamilyPersons(); }
    memDlg.close();
  });
  document.getElementById('memForm').addEventListener('submit', e => {
    e.preventDefault();
    const pid = document.getElementById('mPerson').value, pe = K.items.find(i => i.id === pid);
    if(!pe){ document.getElementById('mPerson').focus(); return; }
    const nn = document.getElementById('mName').value.trim();
    if(nn && nn !== pe.name){ pe.name = nn; try{ save(); }catch(e){} }
    const vals = {personId: pid, name: pe.name, color: document.getElementById('mColor').value, roleId: document.getElementById('mRole').value, role: famRoleName(document.getElementById('mRole').value), notes: document.getElementById('mNotes').value.trim()};
    if(memEditing){ Object.assign(memEditing, vals); delete memEditing.birthday; } else MEM.push({id: guid(), ...vals});
    saveMem(); renderMembers(); syncFamilyPersons(); memDlg.close();
  });
  document.getElementById('memberAdd').addEventListener('click', () => openMem(null));
  document.getElementById('memberList').addEventListener('click', e => {
    const b = e.target.closest('[data-mem-edit]'); if(!b) return;
    const m = MEM.find(x => x.id === b.dataset.memEdit); if(m) openMem(m);
  });
  // Family members are also Persons in Knowledge: each one gets an item in the Person category (created if missing).
  function syncFamilyPersons(){
    // The category is called Persons. An older "Person" category is renamed to it, and if both exist they are merged.
    const old = K.cats.filter(c => /^persons?$/i.test(c.name.trim()));
    let pc = old.find(c => c.name.trim().toLowerCase() === 'persons') || old[0] || K.cats.find(c => /^people$/i.test(c.name.trim()));
    if(!pc && MEM.length){ pc = {id: uid(), name: 'Persons', parent: null}; K.cats.push(pc); }
    if(!pc) return;
    if(/^person$/i.test(pc.name.trim())) pc.name = 'Persons';
    old.filter(c => c !== pc).forEach(o => {
      K.items.forEach(i => { if(i.category === o.id) i.category = pc.id; });
      K.cats.forEach(c => { if(c.parent === o.id) c.parent = pc.id; });
      META.forEach(f => { if(f.cat === o.id) f.cat = pc.id; });
      K.cats = K.cats.filter(c => c !== o);
    });
    saveMeta();
    K.items.forEach(i => { if(i.category === pc.id && !i.cls) i.cls = GID.cls.person; });
    save(); render();
  }
  renderMembers();
  syncFamilyPersons();
