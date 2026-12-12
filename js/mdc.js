// Hearthlog: the Metadata Card: properties, fields, files.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- metadata fields + item details window ----------
  // The fields every item carries are set in Settings > Metadata. Values live in item.meta, keyed by field id.
  const META_KEY = 'hearthbook-meta-v1';
  let META = [];
  try{ const m = JSON.parse(localStorage.getItem(META_KEY) || 'null'); if(Array.isArray(m) && m.length) META = m.map(f => ({...f, id: GID.prop[f.id] || f.id, clsShow: f.clsShow ? f.clsShow.map(c => GID.cls[c] || c) : f.clsShow})); }catch(e){}
  // the Short title field was removed; Person holds several values
  META = META.filter(f => f.id !== 'short');
  // properties are no longer mapped to categories: a single class from the earlier picker becomes the class ticked
  META.forEach(f => { if(f.cls && !f.clsShow) f.clsShow = [f.cls]; delete f.cls; delete f.show; });
  // family members are person items, marked with the property familymember = yes
  try{
    if(!localStorage.getItem('hearthbook-familycheck-v1')){
      const fm = META.find(f => f.id === GID.prop.familymember);
      if(fm){ fm.name = 'Family member'; fm.type = 'check'; fm.clsShow = [GID.cls.person]; } else META.push({id: GID.prop.familymember, name: 'Family member', type: 'check', clsShow: [GID.cls.person]});
      localStorage.setItem('hearthbook-familycheck-v1', '1'); localStorage.setItem(META_KEY, JSON.stringify(META));
    }
  }catch(e){}
  META.forEach(f => { if(f.id === GID.prop.person && f.multi === undefined) f.multi = true; });
  // Related to: choose a Person object
  const REL_PROP = {id: GID.prop.relatedTo, name: 'Related to', type: 'object', objCls: GID.cls.person};
  const BDAY_PROP = {id: GID.prop.birthday, name: 'Birthday', type: 'date', clsShow: [GID.cls.person]};
  if(!META.some(f => f.id === GID.prop.relatedTo)) META.push({...REL_PROP});
  if(!META.some(f => f.id === GID.prop.birthday)) META.push({...BDAY_PROP});
  // family members are Person objects with Family member = yes; these are their household details
  // Role in household: chosen from the value list "Household role" (Parent, Child, Guest; more can be added in Settings, Value lists)
  const FAM_ROLE = {vl: 'd9a4f6e5-7e8b-4fa0-8b1c-4c5d6e7f8a94', vals: {Parent: 'e1b5a7f6-8f9c-4a1b-9c2d-5d6e7f8a9b05', Child: 'f2c6b8a7-9a0d-4b2c-8d3e-6e7f8a9b0c16', Guest: 'a3d7c9b8-0b1e-4c3d-9e4f-7f8a9b0c1d27'}};
  const famRoleName = v => { const it = vlValues(FAM_ROLE.vl).find(x => x.id === v); return it ? it.name : (typeof v === 'string' && !/^[0-9a-f]{8}-/.test(v) ? v : ''); };
  // roles typed before Role in household was a list ("Parent", "Mum", "Child" ...) become the matching choice; anything else is left as it is
  function famRoleFix(){
    try{
        const guess = t => { const x = String(t).trim().toLowerCase(), its = vlValues(FAM_ROLE.vl), by = n => (its.find(v => v.name.toLowerCase() === n) || {}).id;
          return its.find(v => v.name.toLowerCase() === x) ? by(x) : /parent|mum|mom|mother|dad|father|äiti|isä|vanhem/.test(x) ? by('parent') : /child|kid|son|daughter|lapsi|poika|tytär/.test(x) ? by('child') : /guest|vieras/.test(x) ? by('guest') : ''; };
        let ich = false;
        if(!SH.db || SH.role !== 'viewer') K.items.forEach(i => { const v = (i.meta || {})[GID.prop.famRole]; if(typeof v === 'string' && v && !/^[0-9a-f]{8}-/.test(v)){ const id = guess(v); if(id){ i.meta[GID.prop.famRole] = id; ich = true; } } });
        if(ich) save();
    }catch(e){}
  }
  const FAM_PROPS = [{id: GID.prop.famRole, name: 'Role in household', type: 'list', vl: FAM_ROLE.vl, multi: false, clsShow: [GID.cls.person]}, {id: GID.prop.famNotes, name: 'Notes', type: 'text', clsShow: [GID.cls.person]}];
  FAM_PROPS.forEach(fp => { if(!META.some(f => f.id === fp.id)) META.push({...fp}); });
  // the sighted / caught counts of a fish are properties of the Fish class
  if(!META.some(f => f.id === GID.prop.timesSighted)) META.push({id: GID.prop.timesSighted, name: 'Times Sighted', type: 'number', clsShow: [GID.cls.fish]});
  if(!META.some(f => f.id === GID.prop.timesCaught)) META.push({id: GID.prop.timesCaught, name: 'Times Caught', type: 'number', clsShow: [GID.cls.fish]});
  // the checkbox that puts a person on the birthday timeline is called Show on Birthday Timeline
  const renameShow = list => { let ch = false; list.forEach(f => { if(f.id === GID.prop.showTl && f.name !== 'Show on Birthday Timeline'){ f.name = 'Show on Birthday Timeline'; ch = true; } }); return ch; };
  renameShow(META);
  // ---------- value lists ----------
  const VL_KEY = 'hearthbook-valuelists-v1';
  let VLISTS = [];
  try{ const v = JSON.parse(localStorage.getItem(VL_KEY) || 'null'); if(Array.isArray(v)) VLISTS = v; }catch(e){}
  const saveVL = () => { try{ localStorage.setItem(VL_KEY, JSON.stringify(VLISTS)); }catch(e){} dbPush('valuelists', VLISTS); };
  const vlById = id => VLISTS.find(l => l.id === id);
  const vlName = id => (vlById(id) || {}).name || '(no list chosen)';
  const vlValues = id => ((vlById(id) || {}).items || []);
  // the Document type of an item as readable text: a value-list property stores the value's id, so look its name up
  function docTypeOf(i){
    let raw = (i.meta || {})[GID.prop.doctype]; if(Array.isArray(raw)) raw = raw[0];
    raw = String(raw == null ? '' : raw).trim(); if(!raw) return '';
    const f = META.find(x => x.id === GID.prop.doctype);
    const lists = f && f.type === 'list' && f.vl ? [vlById(f.vl)] : VLISTS;
    for(const l of lists){ const v = ((l || {}).items || []).find(x => x.id === raw); if(v) return v.name; }
    return /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(raw) ? '' : raw;
  }
  let vlEditing = null, vlDraft = [];
  function paintValueLists(){
    const box = document.getElementById('vlList'); if(!box) return;
    const head = '<div class="mf-row mf-head"><span>Value list</span><span>Values</span><span>Content</span><span></span></div>';
    box.innerHTML = VLISTS.length ? head + VLISTS.map(l => {
      const its = l.items || [];
      return `<div class="mf-row clickable" data-vl-edit="${esc(l.id)}" tabindex="0" role="button"><span><strong>${esc(l.name)}</strong></span><span class="muted">${its.length} ${its.length === 1 ? 'value' : 'values'}</span><span>${esc(its.slice(0, 4).map(x => x.name).join(', ') + (its.length > 4 ? ', ...' : ''))}</span><span style="display:inline-flex;gap:6px;align-items:center;justify-content:flex-end">${(() => { const users = META.filter(f => f.type === 'list' && f.vl === l.id).map(f => f.name); return users.length ? `<button class="db-rm" type="button" disabled title="Used by the ${esc(users.join(', '))} ${users.length === 1 ? 'property' : 'properties'}, so it cannot be removed">Remove</button>` : `<button class="db-rm" type="button" data-vl-del="${esc(l.id)}" aria-label="Delete value list ${esc(l.name)}" title="Remove this value list">Remove</button>`; })()}<button class="icon item-edit" type="button" tabindex="-1" aria-label="Edit ${esc(l.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button></span></div>`;
    }).join('') : '<p class="row-hint">No value lists. Use + to add one.</p>';
  }
  function paintVlDraft(){
    const ul = document.getElementById('vlItems');
    ul.innerHTML = vlDraft.length ? vlDraft.map((x, n) => `<li><input class="txt" type="text" maxlength="60" value="${esc(x.name)}" data-vl-name="${n}" aria-label="Value ${n + 1}"><button class="icon item-del" type="button" data-vl-rm="${n}" aria-label="Remove ${esc(x.name)}">&times;</button></li>`).join('') : '<li class="muted small">No values yet.</li>';
    lockDlg(document.getElementById('vlDlg'));
  }
  function openValueList(l){
    vlEditing = l || null;
    vlDraft = l ? (l.items || []).map(x => ({id: x.id, name: x.name})) : [];
    document.getElementById('vlGuidWrap').hidden = !l; document.getElementById('vlGuid').textContent = l ? l.id : '';
    document.getElementById('vlDlgTitle').textContent = l ? 'Edit value list' : 'Add value list';
    document.getElementById('vlName').value = l ? l.name : '';
    document.getElementById('vlNew').value = '';
    document.getElementById('vlErr').hidden = true;
    document.getElementById('vlDelete').hidden = !l;
    paintVlDraft();
    document.getElementById('vlDlg').showModal(); lockDlg(document.getElementById('vlDlg'));
    document.getElementById('vlName').focus();
  }
  function vlAddValue(){
    const inp = document.getElementById('vlNew'), v = inp.value.trim(); if(!v) return;
    vlDraft.push({id: guid(), name: v}); inp.value = ''; paintVlDraft(); inp.focus();
  }
  document.getElementById('vlAdd').addEventListener('click', () => openValueList(null));
  document.addEventListener('click', e => { const d = e.target.closest && e.target.closest('[data-vl-del]'); if(!d) return; e.stopPropagation(); const id = d.dataset.vlDel; if(META.some(f => f.type === 'list' && f.vl === id)) return; VLISTS = VLISTS.filter(x => x.id !== id); saveVL(); paintValueLists(); try{ paintMetaSettings(); paintDb(); }catch(err){} });
  document.getElementById('vlList').addEventListener('click', e => { if(e.target.closest('.db-rm')) return; const b = e.target.closest('[data-vl-edit]'); if(b){ const l = vlById(b.dataset.vlEdit); if(l) openValueList(l); } });
  document.getElementById('vlList').addEventListener('keydown', e => { if(e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('[data-vl-edit]'); if(!b) return; e.preventDefault(); const l = vlById(b.dataset.vlEdit); if(l) openValueList(l); });
  document.getElementById('vlNewAdd').addEventListener('click', vlAddValue);
  document.getElementById('vlNew').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); vlAddValue(); } });
  document.getElementById('vlName').addEventListener('keydown', e => { if(e.key === 'Enter') e.preventDefault(); });
  document.getElementById('vlItems').addEventListener('input', e => { const i = e.target.closest('[data-vl-name]'); if(i && vlDraft[+i.dataset.vlName]) vlDraft[+i.dataset.vlName].name = i.value; });
  document.getElementById('vlItems').addEventListener('click', e => { const b = e.target.closest('[data-vl-rm]'); if(!b || b.disabled) return; vlDraft.splice(+b.dataset.vlRm, 1); paintVlDraft(); });
  document.getElementById('vlCancel').addEventListener('click', () => document.getElementById('vlDlg').close());
  document.getElementById('vlDelete').addEventListener('click', () => {
    if(vlEditing){ VLISTS = VLISTS.filter(x => x.id !== vlEditing.id); META.forEach(f => { if(f.type === 'list' && f.vl === vlEditing.id) f.vl = ''; }); saveVL(); saveMeta(); paintValueLists(); paintMetaSettings(); render(); }
    document.getElementById('vlDlg').close();
  });
  document.getElementById('vlForm').addEventListener('submit', e => e.preventDefault());
  document.querySelector('#vlDlg [type=submit]').addEventListener('click', e => {
    e.preventDefault();
    const err = document.getElementById('vlErr'); err.hidden = true;
    try{
      const name = document.getElementById('vlName').value.trim();
      if(!name){ err.textContent = 'Give the value list a name.'; err.hidden = false; return; }
      const pending = document.getElementById('vlNew').value.trim(); if(pending) vlDraft.push({id: guid(), name: pending});
      const items = vlDraft.map(x => ({id: x.id, name: String(x.name || '').trim()})).filter(x => x.name);
      if(vlEditing){ vlEditing.name = name; vlEditing.items = items; } else VLISTS.push({id: guid(), name, items});
      document.getElementById('vlDlg').close();
      saveVL(); paintValueLists(); paintMetaSettings(); render();
    }catch(ex){ err.textContent = 'Could not save: ' + (ex && ex.message ? ex.message : ex); err.hidden = false; }
  });
  const mfEff = () => { const t = document.getElementById('mfType').value; return t === 'list' && document.getElementById('mfSrc').value === 'object' ? 'object' : t; };
  function mfSyncVl(){
    const t = document.getElementById('mfType').value, eff = mfEff();
    document.getElementById('mfSrcWrap').hidden = t !== 'list';
    document.getElementById('mfVlWrap').hidden = eff !== 'list';
    document.getElementById('mfObjWrap').hidden = eff !== 'object';
    document.getElementById('mfCatWrap').hidden = eff !== 'item';
    document.getElementById('mfMultiWrap').hidden = !(eff === 'item' || eff === 'list');
    if(eff === 'list'){
      const sel = document.getElementById('mfVl'), cur = sel.value;
      sel.innerHTML = '<option value="">Choose a value list</option>' + VLISTS.map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
      sel.value = VLISTS.some(l => l.id === cur) ? cur : (mfEditing && mfEditing.vl && VLISTS.some(l => l.id === mfEditing.vl) ? mfEditing.vl : '');
    }
  }
  const saveMeta = () => { numList(META); try{ localStorage.setItem(META_KEY, JSON.stringify(META)); }catch(e){} dbPush('properties', META); };
  // the first version kept short title and person on the item itself: move them into meta
  K.items.forEach(i => { if(!i.meta){ i.meta = {}; if(i.person) i.meta[GID.prop.person] = i.person; } delete i.meta.short; delete i.shortTitle; });

  // a property can be limited to some categories (and their sub-categories); no categories ticked means every category
  const showIds = f => (f.show || []).map(id => id === '@documents' ? (docCat() || {}).id : id).filter(id => id && K.cats.some(c => c.id === id));
  const applies = (f, it) => {
    return !!it.cls && (f.clsShow || []).includes(it.cls);
  };
  const fieldsFor = it => META.filter(f => applies(f, it));
  // a property can be hidden from the mdc on one class and shown on another
  const hiddenOn = (f, it) => { const k = CLASSES.find(x => x.id === it.cls); return !!(k && (k.hide || []).includes(f.id)); };
  const personCat = () => K.cats.find(c => /^persons?$/i.test(c.name.trim())) || K.cats.find(c => /^people$/i.test(c.name.trim()));
  const sourceCat = f => f.cat ? K.cats.find(c => c.id === f.cat) : personCat();
  function sourceItems(f){
    const c = sourceCat(f);
    if(!c) return [];
    return K.items.filter(i => i.category === c.id || isDescendant(i.category, c.id)).sort(byName);
  }
  const itDlg = document.getElementById('itemDlg'), itFields = document.getElementById('itFields');
  // Date inputs open the calendar picker as soon as they are clicked or focused.
  itDlg.addEventListener('click', e => { const d = e.target.closest('input[type=date]'); if(d && d.showPicker){ try{ d.showPicker(); }catch(err){} } });
  itDlg.addEventListener('focusin', e => { const d = e.target.closest && e.target.closest('input[type=date]'); if(d && d.showPicker && !d.dataset.pk){ d.dataset.pk = '1'; try{ d.showPicker(); }catch(err){} setTimeout(() => delete d.dataset.pk, 400); } });
  let itEditing = null;
  // draws the inputs for every property that applies to the item's class into a container
  function fillFields(cont, it){
    cont.innerHTML = fieldsFor(it).filter(f => !hiddenOn(f, it)).map(f => f.type === 'checklist'
      ? `<fieldset class="field mf-cl" data-mf-cl="${f.id}"><legend class="row-label">${esc(f.name)}</legend><ul class="mf-cl-rows"></ul><div class="vl-addrow"><input class="txt" type="text" maxlength="80" placeholder="Add a row" data-cl-new="${f.id}" aria-label="New row for ${esc(f.name)}"><button class="nb" type="button" data-cl-add="${f.id}">Add</button></div></fieldset>`
      : (f.type === 'item' || f.type === 'list') && f.multi
      ? `<fieldset class="field mf-multi" data-mf-multi="${f.id}"><legend class="row-label">${esc(f.name)}</legend><div class="mf-checks"></div></fieldset><p class="dlg-hint" data-mf-hint="${f.id}"></p>`
      : f.type === 'item' || f.type === 'object' || f.type === 'list'
      ? `<label class="field"><span class="row-label">${esc(f.name)}</span><select class="txt" data-mf="${f.id}"></select></label><p class="dlg-hint" data-mf-hint="${f.id}"></p>`
      : f.type === 'check'
      ? `<label class="field mf-check"><input type="checkbox" data-mf="${f.id}"> ${esc(f.name)}</label>`
      : `<label class="field"><span class="row-label">${esc(f.name)}</span><input class="txt" type="${f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'}"${f.type === 'date' ? '' : f.type === 'number' ? ' step="any" inputmode="decimal"' : ' maxlength="80"'} data-mf="${f.id}"${f.id === GID.prop.doctype ? ' list="dtList"' : ''}></label>`).join('') + `<datalist id="dtList">${[...new Set(K.items.map(i => ((i.meta || {})[GID.prop.doctype] || '').trim()).filter(Boolean))].sort().map(t => `<option value="${esc(t)}">`).join('')}</datalist>`;
    fieldsFor(it).filter(f => !hiddenOn(f, it)).forEach(f => {
      const raw = (it.meta || {})[f.id];
      if(f.type === 'checklist'){ const ul = cont.querySelector(`[data-mf-cl="${f.id}"] .mf-cl-rows`); if(ul) ul.innerHTML = (Array.isArray(raw) ? raw : []).map(clRow).join(''); return; }
      if(f.type === 'list'){
        const vals = vlValues(f.vl), hint = cont.querySelector(`[data-mf-hint="${f.id}"]`);
        hint.textContent = !vlById(f.vl) ? 'No value list is chosen for this property. Choose one in Settings, Metadata.' : !vals.length ? 'That value list has no values yet.' : '';
        if(f.multi){
          const chosen = [].concat(raw || []);
          cont.querySelector(`[data-mf-multi="${f.id}"] .mf-checks`).innerHTML = vals.map(v => `<label class="mf-check"><input type="checkbox" value="${esc(v.id)}" ${chosen.includes(v.id) ? 'checked' : ''}> ${esc(v.name)}</label>`).join('');
        } else {
          const el = cont.querySelector(`[data-mf="${f.id}"]`), v1 = (Array.isArray(raw) ? raw[0] : raw) || '';
          el.innerHTML = '<option value="">None</option>' + vals.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('');
          el.value = vals.some(v => v.id === v1) ? v1 : ''; el.disabled = !vals.length;
        }
        return;
      }
      if(f.type === 'item' && f.multi){
        const box = cont.querySelector(`[data-mf-multi="${f.id}"] .mf-checks`), hint = cont.querySelector(`[data-mf-hint="${f.id}"]`);
        const chosen = [].concat(raw || []), opts = sourceItems(f).filter(p => p.id !== it.id);
        box.innerHTML = opts.map(p => `<label class="mf-check"><input type="checkbox" value="${p.id}" ${chosen.includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('');
        hint.textContent = !sourceCat(f) ? 'Category not found. Create a category called Persons, or change the source in Settings, Metadata.' : !opts.length ? 'That category has no items yet.' : '';
        return;
      }
      const el = cont.querySelector(`[data-mf="${f.id}"]`), v = (Array.isArray(raw) ? raw[0] : raw) || '';
      if(f.type === 'check'){ el.checked = raw === true || raw === 'yes'; return; }
      if(f.type === 'object'){
        const oo = objectsOfClass(f.objCls).filter(p => p.id && p.id !== it.id).sort(byName);
        el.innerHTML = '<option value="">None</option>' + oo.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
        el.value = oo.some(p => p.id === v) ? v : ''; el.disabled = !oo.length;
        cont.querySelector(`[data-mf-hint="${f.id}"]`).textContent = oo.length ? '' : 'There are no ' + ((CLASSES.find(k => k.id === f.objCls) || {}).name || 'such') + ' objects yet.';
        return;
      }
      if(f.type !== 'item'){ el.value = v || (f.type === 'date' && f.def ? f.def : ''); return; }
      const opts = sourceItems(f).filter(p => p.id !== it.id);
      el.innerHTML = '<option value="">None</option>' + opts.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
      el.value = opts.some(p => p.id === v) ? v : '';
      el.disabled = !opts.length;
      cont.querySelector(`[data-mf-hint="${f.id}"]`).textContent = !sourceCat(f) ? 'Category not found. Create a category called Persons, or change the source in Settings, Metadata.' : !opts.length ? 'That category has no items yet.' : '';
    });
  }
  const clRow = x => `<li class="mf-cl-row" data-cl-id="${esc(x.id || uid())}"><input type="checkbox" data-cl-done${x.done ? ' checked' : ''} aria-label="Done"><input class="txt" type="text" maxlength="80" data-cl-text value="${esc(x.text || '')}" aria-label="Row text"><button class="icon item-del" type="button" data-cl-rm aria-label="Remove row">&times;</button></li>`;
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-cl-add]');
    if(a){ const box = a.closest('[data-mf-cl]'), inp = box.querySelector('[data-cl-new]'), v = inp.value.trim(); if(!v) return; box.querySelector('.mf-cl-rows').insertAdjacentHTML('beforeend', clRow({id: uid(), text: v, done: false})); inp.value = ''; inp.focus(); return; }
    const r = e.target.closest && e.target.closest('[data-cl-rm]'); if(r) r.closest('.mf-cl-row').remove();
  });
  document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.matches && e.target.matches('[data-cl-new]')){ e.preventDefault(); e.target.closest('[data-mf-cl]').querySelector('[data-cl-add]').click(); } });
  function readFields(cont, it){
    it.meta = it.meta || {};
    fieldsFor(it).filter(f => !hiddenOn(f, it)).forEach(f => {
      if(f.type === 'checklist'){ const box = cont.querySelector(`[data-mf-cl="${f.id}"]`); if(box) it.meta[f.id] = [...box.querySelectorAll('.mf-cl-row')].map(r => ({id: r.dataset.clId, text: r.querySelector('[data-cl-text]').value.trim(), done: r.querySelector('[data-cl-done]').checked})).filter(x => x.text); return; }
      if((f.type === 'item' || f.type === 'list') && f.multi){ it.meta[f.id] = [...cont.querySelectorAll(`[data-mf-multi="${f.id}"] input:checked`)].map(c => c.value); return; }
      const fe = cont.querySelector(`[data-mf="${f.id}"]`); if(fe) it.meta[f.id] = f.type === 'check' ? fe.checked : fe.value.trim();
    });
  }
  // general info for a Fish object: picture, rarity (in Finland), habitat and a short description
  const FISH_RARITY = {'Perch': 'Common', 'Pike': 'Common', 'Pikeperch': 'Common', 'Roach': 'Common', 'Bream': 'Common', 'European whitefish': 'Common', 'Vendace': 'Common', 'Baltic herring': 'Common', 'Burbot': 'Common', 'Ruffe': 'Common', 'Rudd': 'Common', 'Crucian carp': 'Common', 'Bleak': 'Common', 'Three-spined stickleback': 'Common', 'Nine-spined stickleback': 'Common', 'Smelt': 'Common', 'Tench': 'Uncommon', 'Brown trout': 'Uncommon', 'Rainbow trout': 'Uncommon', 'Grayling': 'Uncommon', 'Flounder': 'Uncommon', 'Common carp': 'Uncommon', 'Stone loach': 'Uncommon', 'Round goby': 'Uncommon', 'Prussian carp': 'Uncommon', 'Atlantic salmon': 'Rare', 'Sea trout': 'Rare', 'Arctic char': 'Rare', 'European eel': 'Rare', 'Lamprey': 'Rare'};
  const FISH_COLOR = {'Perch': ['#6f8f3f', '#e07a2f'], 'Pike': ['#7a8a3c', '#c9c27a'], 'Pikeperch': ['#8a8a6a', '#b6b08a'], 'Roach': ['#9aa9b4', '#d8542f'], 'Bream': ['#b9a77a', '#8a7a52'], 'European whitefish': ['#c3ccd2', '#8fa0ab'], 'Vendace': ['#cfd8dd', '#8fa0ab'], 'Baltic herring': ['#aab9c6', '#5b7488'], 'Burbot': ['#8a7a4a', '#5a4a2a'], 'Brown trout': ['#a88b5a', '#c0442f'], 'Atlantic salmon': ['#9fb0bf', '#6a7f92'], 'Sea trout': ['#b4bec6', '#6a7f92'], 'Rainbow trout': ['#c9a5b4', '#d95f7a'], 'Arctic char': ['#7f8f9a', '#e0702f'], 'Grayling': ['#8f9aa4', '#6a4a8a'], 'European eel': ['#6a6a3a', '#3a3a1a']};
  const fishInfoOf = name => { const n = String(name || '').trim().toLowerCase(); return FISH_INFO.find(i => i.name.toLowerCase() === n || (i.fi && i.fi.toLowerCase() === n)); };
  function fishPicture(info){
    const [body, accent] = (info && FISH_COLOR[info.name]) || ['#8fb0c4', '#d98a5a'];
    return `<svg viewBox="0 0 160 90" width="160" height="90" role="img" aria-label="${esc(info ? info.name : 'Fish')}"><defs><linearGradient id="fgBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${body}"/><stop offset="1" stop-color="${body}" stop-opacity=".62"/></linearGradient></defs><path d="M18 45c18-24 56-30 86-14l30-20c3 10 3 24 0 34 3 10 3 24 0 34l-30-20C74 75 36 69 18 45z" fill="url(#fgBody)" stroke="#2f4a3c" stroke-width="2" stroke-linejoin="round"/><path d="M104 31c4 6 4 22 0 28" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/><path d="M62 24c6-12 22-14 30-8-4 6-14 10-30 8zM64 66c8 10 18 10 24 6-6-6-14-8-24-6z" fill="${accent}" stroke="#2f4a3c" stroke-width="1.5" stroke-linejoin="round" opacity=".9"/><circle cx="34" cy="40" r="4.5" fill="#fff" stroke="#2f4a3c" stroke-width="1.5"/><circle cx="35" cy="40" r="2" fill="#1f2e27"/><path d="M20 49c3 3 8 4 12 2" fill="none" stroke="#2f4a3c" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  }
  function paintFishInfo(it){
    const box = document.getElementById('itFishInfo');
    if(it.cls !== GID.cls.fish){ box.hidden = true; box.innerHTML = ''; return; }
    const i = fishInfoOf(it.name), r = i ? (FISH_RARITY[i.name] || 'Unknown') : '';
    const tone = {Common: '#33704f', Uncommon: '#b8892a', Rare: '#a2573f'}[r] || '#5a6b62';
    box.hidden = false;
    box.innerHTML = `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:10px 12px;margin:2px 0 10px;border-radius:16px;background:linear-gradient(135deg,rgba(211,229,241,.6),rgba(217,232,207,.6))"><div style="flex:none">${fishPicture(i)}</div><div style="flex:1;min-width:200px;display:grid;gap:4px;font-size:.92rem">`
      + (i ? `<div><strong>${esc(i.name)}</strong>${i.fi ? ' · ' + esc(i.fi) : ''} <em class="muted">${esc(i.sci)}</em></div><div><strong>Rarity</strong> <span style="display:inline-block;box-sizing:border-box;width:88px;text-align:center;padding:1px 0;border-radius:999px;background:${tone};color:#fff;font-size:.8rem">${esc(r)}</span> <span class="muted small">in Finland</span></div><div><strong>Habitat.</strong> ${esc(i.habitat)}</div><div>${esc(i.about)}</div>`
        : '<div class="muted">No general info for this fish yet. Give it a common name such as Perch, Pike or Arctic char to see its habitat and rarity.</div>') + '</div></div>';
  }
  function openItem(id, draft){
    const it = draft || K.items.find(x => x.id === id); if(!it) return;
    itEditing = it;
    try{ itDlg.classList.toggle('mdc-wide', isDocItem(it) || /^documents?$/i.test(((CLASSES.find(k => k.id === it.cls) || {}).name || '').trim())); }catch(e){}
    document.getElementById('itemDlgTitle').textContent = it.name;
    document.getElementById('itName').value = it.name;
    fillItemClass(it.cls);
    // the class is chosen once: after that the object keeps it
    { const cs = document.getElementById('itClass'); cs.disabled = !!it.cls; cs.title = it.cls ? 'The class of an object cannot be changed after it is created.' : ''; }
    fillFields(itFields, it);
    paintFishInfo(it);
    { const by = K.items.find(x => x.id === it.createdBy);
      document.getElementById('itSys').innerHTML = `<details><summary class="row-label" style="cursor:pointer">System properties</summary><div style="margin-top:6px">ID: ${esc(numTag(it.num) || 'Given on next save')}</div><div>GUID: <code class="guid">${esc(it.id)}</code></div><div>Date created: ${esc(it.created || 'Not recorded')}</div><div>Date modified: ${esc(it.modified || 'Not changed since this was added')}</div><div>Created by: ${esc(by ? by.name : 'Not recorded')}</div></details>`; }
    const docBox = document.getElementById('itDoc'), like = isDocLike(it);
    docBox.hidden = !like;
    if(like){
      document.getElementById('itDue').value = it.due || '';
    }
    paintFiles();
    try{ markReq(it); applyAcl(it); }catch(e){}
    if(!canDo(it, 'read')) return;
    itDlg.showModal();
    document.getElementById('itName').focus();
  }
  // Files can be attached to items in the Documents category. They are stored with the page's asset storage.
  let ASSETS = null;
  try{ if(window.claude && claude.use) claude.use('assets').then(a => { ASSETS = a || null; if(itDlg.open) paintFiles(); }).catch(() => {}); }catch(e){}
  // Supabase version: files are private; a link that works for an hour is asked for when one is opened
  const fileHref = async f => (ASSETS && ASSETS.resolve && /^sbfile:/.test(f.url || '')) ? ASSETS.resolve(f.url) : f.url;
  const itFiles = document.getElementById('itFiles');
  const fmtSize = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' kB';
  function isDocItem(it){
    const dc = K.cats.find(c => /^documents?$/i.test(c.name.trim()));
    return !!dc && (it.category === dc.id || isDescendant(it.category, dc.id));
  }
  function paintFiles(note){
    if(!itEditing || !itemAllowsFiles(itEditing)){ itFiles.hidden = true; itFiles.innerHTML = ''; return; }
    itFiles.hidden = false;
    const files = itEditing.files || [];
    itFiles.innerHTML = `<div class="row-label">Files</div><ul class="it-filelist">${files.length ? files.map(f => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.name)}</a><span class="muted small">${fmtSize(f.size || 0)}</span>${fileKind(f.name) ? `<button class="nb" type="button" data-file-preview="${f.id}">Preview</button>` : ''}<button class="icon item-del" type="button" data-file-del="${f.id}" aria-label="Remove ${esc(f.name)}">&times;</button></li>`).join('') : '<li class="muted small">No files yet.</li>'}</ul>${ASSETS ? '<button class="nb" type="button" data-file-add>Add files</button><input type="file" id="itFileInput" multiple hidden>' : '<p class="dlg-hint">File storage is not available in this view.</p>'}<p class="dlg-hint" id="itFileMsg" aria-live="polite">${esc(note || '')}</p>`;
  }
  async function addFiles(list){
    const target = itEditing; let failed = '';
    for(const file of list){
      if(file.size > 20 * 1024 * 1024){ failed = `${file.name} is over 20 MB.`; continue; }
      const m = document.getElementById('itFileMsg'); if(m) m.textContent = `Uploading ${file.name}…`;
      try{
        const r = await ASSETS.upload(file);
        (target.files = target.files || []).push({id: r.id, name: file.name, size: file.size, url: r.url});
        save();
        if(itEditing === target) paintFiles();
      }catch(e){
        failed = `Could not add ${file.name}. This storage takes images, PDF, video, text, CSV, Markdown and JSON files.`;
      }
    }
    if(itEditing === target && failed) paintFiles(failed);
  }
  function fileKind(name){
    const ext = (String(name).split('.').pop() || '').toLowerCase();
    if(['png','jpg','jpeg','gif','webp','svg','avif'].includes(ext)) return 'image';
    if(['mp4','webm','mov','m4v','ogv'].includes(ext)) return 'video';
    if(ext === 'pdf') return 'pdf';
    if(['txt','csv','md','json'].includes(ext)) return 'text';
    return '';
  }
  const pvDlg = document.getElementById('pvDlg'), pvBody = document.getElementById('pvBody');
  let pdfLib = null;
  function loadPdfJs(){
    if(pdfLib) return pdfLib;
    return pdfLib = new Promise((res, rej) => {
      if(window.pdfjsLib) return res(window.pdfjsLib);
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      sc.onload = () => { window.pdfjsLib ? (window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', res(window.pdfjsLib)) : rej(); };
      sc.onerror = () => { pdfLib = null; rej(); };
      document.head.appendChild(sc);
    });
  }
  async function showPdf(f, box, token){
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({url: f.url}).promise;
    box.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = 'pv-pages'; box.appendChild(wrap);
    const width = Math.max(300, box.clientWidth - 24);
    for(let n = 1; n <= Math.min(doc.numPages, 40); n++){
      if(token !== pvToken) return;
      const page = await doc.getPage(n), base = page.getViewport({scale: 1}), vp = page.getViewport({scale: (width / base.width) * (window.devicePixelRatio || 1)});
      const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.style.width = width + 'px'; cv.style.height = (vp.height / (window.devicePixelRatio || 1)) + 'px';
      wrap.appendChild(cv);
      await page.render({canvasContext: cv.getContext('2d'), viewport: vp}).promise;
    }
    if(doc.numPages > 40){ const m = document.createElement('p'); m.className = 'muted small'; m.textContent = 'Showing the first 40 of ' + doc.numPages + ' pages.'; wrap.appendChild(m); }
  }
  let pvToken = 0;
  async function previewFiles(files){
    if(!files.length) return;
    const tabs = document.getElementById('pvTabs'), token = ++pvToken;
    tabs.innerHTML = '';
    const show = async f => {
      const t = ++pvToken;
      try{ f = {...f, url: await fileHref(f)}; }catch(e){}
      if(t !== pvToken) return;
      document.getElementById('pvTitle').textContent = f.name;
      pvBody.innerHTML = '';
      const kind = fileKind(f.name);
      if(kind === 'text'){
        const pre = document.createElement('pre'); pre.textContent = 'Loading…'; pvBody.appendChild(pre);
        try{ const r = await fetch(f.url); if(!r.ok) throw 0; const tx = await r.text(); if(t === pvToken) pre.textContent = tx.length > 200000 ? tx.slice(0, 200000) + '\n\n[Preview cut off. Open the file to see all of it.]' : tx; }
        catch(e){ if(t !== pvToken) return; pvBody.innerHTML = ''; const fb = document.createElement('iframe'); fb.title = f.name; fb.src = f.url; pvBody.appendChild(fb); }
        return;
      }
      if(kind === 'pdf'){
        pvBody.classList.add('pv-scroll');
        const msg = document.createElement('p'); msg.className = 'muted'; msg.textContent = 'Loading the PDF…'; pvBody.appendChild(msg);
        try{ await showPdf(f, pvBody, t); }
        catch(e){ if(t !== pvToken) return; pvBody.innerHTML = ''; const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'This PDF could not be previewed here. '; const a = document.createElement('a'); a.href = f.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open it in a new tab'; p.appendChild(a); pvBody.appendChild(p); }
        return;
      }
      pvBody.classList.remove('pv-scroll');
      const el = document.createElement(kind === 'image' ? 'img' : 'video');
      if(kind === 'video') el.controls = true; else el.alt = f.name;
      el.src = f.url; pvBody.appendChild(el);
    };
    if(files.length > 1){
      files.forEach(f => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nb'; b.textContent = f.name; b.addEventListener('click', () => { pvBody.classList.remove('pv-scroll'); show(f); }); tabs.appendChild(b); });
    }
    pvBody.classList.remove('pv-scroll');
    if(!pvDlg.open) pvDlg.showModal();
    show(files[0]);
  }
  const pvShut = () => { pvToken++; pvDlg.close(); pvBody.innerHTML = ''; };
  document.getElementById('pvClose').addEventListener('click', pvShut);
  pvDlg.addEventListener('click', e => { if(e.target === pvDlg) pvShut(); });
  pvDlg.addEventListener('close', () => { pvToken++; pvBody.innerHTML = ''; });
  itFiles.addEventListener('click', async e => {
    const link = e.target.closest('a[href^="sbfile:"]');
    if(link){
      e.preventDefault();
      const w = window.open('', '_blank');
      try{ const u = await fileHref({url: link.getAttribute('href')}); if(w) w.location.href = u; else location.href = u; }catch(err){ if(w) w.close(); }
      return;
    }
    const pv = e.target.closest('[data-file-preview]');
    if(pv && itEditing){ const f = (itEditing.files || []).find(x => x.id === pv.dataset.filePreview); if(f) previewFiles([f]); return; }
    if(e.target.closest('[data-file-add]')){ document.getElementById('itFileInput').click(); return; }
    const d = e.target.closest('[data-file-del]');
    if(d && itEditing){
      const f = (itEditing.files || []).find(x => x.id === d.dataset.fileDel); if(!f) return;
      itEditing.files = itEditing.files.filter(x => x !== f); save(); paintFiles();
      try{ if(ASSETS) await ASSETS.delete(f.id); }catch(err){}
    }
  });
  itFiles.addEventListener('change', e => {
    if(e.target.id !== 'itFileInput') return;
    const list = [...e.target.files]; e.target.value = '';
    if(list.length && ASSETS) addFiles(list);
  });
  document.getElementById('itCancel').addEventListener('click', () => itDlg.close());
  document.getElementById('itemForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('itName').value.trim();
    if(!itEditing || !name) return;
    if(!canDo(itEditing, 'edit')) return;
    { const miss = missingReq(itEditing); let n = document.getElementById('itAclNote'); if(miss.length){ if(n) n.textContent = 'Required: ' + miss.join(', ') + '.'; return; } }
    itEditing.name = name;
    const cls = document.getElementById('itClass').value;
    if(cls) itEditing.cls = cls; else delete itEditing.cls;
    itEditing.meta = itEditing.meta || {};
    readFields(itFields, itEditing);
    if(isDocLike(itEditing)){ itEditing.due = document.getElementById('itDue').value || ''; }
    if(itEditing._new){ const nw = itEditing._new; delete itEditing._new; if(nw.cat && !K.cats.some(c => c.id === nw.cat.id)) K.cats.push(nw.cat); if(!K.items.includes(itEditing)) K.items.push(itEditing); if(itEditing.category) openCats.add(itEditing.category); }
    save(); itDlg.close(); render(); try{ paintClassList(); }catch(e){}
  });

  // ---------- Settings > Database: M-Files style object types, classes, properties and NACLs ----------
  const NACL_KEY = 'hearthbook-nacls-v1';
  let NACLS = [];
  try{ const n = JSON.parse(localStorage.getItem(NACL_KEY) || 'null'); if(Array.isArray(n)) NACLS = n; }catch(e){}
  const saveNacls = () => { try{ localStorage.setItem(NACL_KEY, JSON.stringify(NACLS)); }catch(e){} dbPush('nacls', NACLS); };
  const DB_TYPES = {checklist: 'Checklist', text: 'Text', number: 'Number', date: 'Date', check: 'Yes / no', list: 'Value list', item: 'Item', object: 'Object'};
  const onClass = (f, kid) => (f.clsShow || []).includes(kid);
  const propsOf = kid => META.filter(f => onClass(f, kid));
  function addPropToClass(pid, kid){
    const f = META.find(x => x.id === pid); if(!f || !CLASSES.some(k => k.id === kid) || onClass(f, kid)) return;
    f.clsShow = (f.clsShow || []).filter(x => x !== '-').concat([kid]); saveMeta(); paintDb(); try{ paintMetaSettings(); paintClasses(); render(); }catch(e){}
  }
  function removePropFromClass(pid, kid){
    const f = META.find(x => x.id === pid); if(!f) return;
    f.clsShow = (f.clsShow || []).filter(x => x !== kid); if(!f.clsShow.length) f.clsShow = ['-'];
    const k = CLASSES.find(x => x.id === kid); if(k && k.req) k.req = k.req.filter(x => x !== pid); if(k && k.hide){ k.hide = k.hide.filter(x => x !== pid); if(!k.hide.length) delete k.hide; }
    saveMeta(); saveClasses(); paintDb(); try{ paintMetaSettings(); paintClasses(); render(); }catch(e){}
  }
