// Hearthlog: knowledge data, classes, system properties, Note / Task / file rules.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- knowledge data ----------
  // Knowledge is data: categories form a tree (categories can hold categories),
  // and items belong to exactly one category.
  const KEY = 'hearthbook-knowledge-v1';
  // Classes: every item has at most one class (like an object type). Fish is the first one.
  const CLS_KEY = 'hearthbook-classes-v1';
  let CLASSES = [{id: GID.cls.fish, name: 'Fish', ot: GID.ot.animal}];
  try{ const c = JSON.parse(localStorage.getItem(CLS_KEY) || 'null'); if(Array.isArray(c)) CLASSES = c.map(k => ({...k, id: GID.cls[k.id] || k.id, ot: k.ot ? (GID.ot[k.ot] || k.ot) : k.ot})); }catch(e){}
  // running IDs: object types, classes and properties each count 1, 2, 3 ... on their own, in the order they were added
  function numList(list){ let ch = false, next = Math.max(0, ...list.map(x => Number.isInteger(x.num) ? x.num : 0)) + 1; list.forEach(x => { if(!Number.isInteger(x.num)){ x.num = next++; ch = true; } }); return ch; }
  const idTag = n => Number.isInteger(n) ? String(n) : '';
  const saveClasses = () => { numList(CLASSES); try{ localStorage.setItem(CLS_KEY, JSON.stringify(CLASSES)); }catch(e){} dbPush('classes', CLASSES); };
  // Two classes with the same name are one class. The built-in class is kept, else one with a category, else the first.
  // Objects, properties and skill rules of a removed class move to the kept one.
  function dedupeClasses(){
    const groups = {};
    CLASSES.forEach(k => { const key = (k.name || '').trim().toLowerCase(); (groups[key] = groups[key] || []).push(k); });
    const remap = {}, keep = [];
    Object.values(groups).forEach(g => {
      const kept = g.find(k => Object.values(GID.cls).includes(k.id)) || g.find(k => k.cat) || g[0];
      keep.push(kept);
      g.forEach(k => { if(k !== kept) remap[k.id] = kept.id; });
    });
    if(!Object.keys(remap).length) return false;
    const fix = id => remap[id] || id;
    CLASSES = keep;
    K.items.forEach(i => { if(i.cls) i.cls = fix(i.cls); });
    if(typeof P !== 'undefined') P.forEach(p => { if(p.skillCls) p.skillCls = fix(p.skillCls); (p.fish || []).forEach(f => { if(f.cls) f.cls = fix(f.cls); }); (p.contacts || []).forEach(c => { if(c.cls) c.cls = fix(c.cls); }); });
    META.forEach(f => { if(f.clsShow) f.clsShow = [...new Set(f.clsShow.map(fix))]; });
    saveClasses(); save(); saveMeta(); if(typeof P !== 'undefined') saveP();
    return true;
  }
  // Bard's Song contacts are of class Person, so the Person class always exists
  // Object types: every class belongs to one. Document, Person, Animal and Location are the starting list.
  const OT_KEY = 'hearthbook-objtypes-v1';
  let OBJ_TYPES = [{id: GID.ot.document, name: 'Document'}, {id: GID.ot.person, name: 'Person'}, {id: GID.ot.animal, name: 'Animal'}, {id: GID.ot.location, name: 'Location'}];
  try{ const o = JSON.parse(localStorage.getItem(OT_KEY) || 'null'); if(Array.isArray(o) && o.length) OBJ_TYPES = o.map(x => ({...x, id: GID.ot[x.id] || x.id})); }catch(e){}
  const saveObjTypes = () => { numList(OBJ_TYPES); try{ localStorage.setItem(OT_KEY, JSON.stringify(OBJ_TYPES)); }catch(e){} dbPush('objtypes', OBJ_TYPES); };
  saveObjTypes();
  if(!CLASSES.some(k => k.id === GID.cls.person)) CLASSES.push({id: GID.cls.person, name: 'Person', ot: GID.ot.person});
  if(!CLASSES.some(k => k.id === GID.cls.recipe)) CLASSES.push({id: GID.cls.recipe, name: 'Recipe', ot: GID.ot.document});
  // a class always has an object type: Fish is an Animal, Person a Person, Recipe a Document
  const OT_OF_BUILTIN = {[GID.cls.fish]: GID.ot.animal, [GID.cls.person]: GID.ot.person, [GID.cls.recipe]: GID.ot.document};
  CLASSES.forEach(k => { if(!k.ot || !OBJ_TYPES.some(o => o.id === k.ot)) k.ot = OT_OF_BUILTIN[k.id] || GID.ot.document; });
  saveClasses();
  // fills the item dialog's Class picker and selects `val` (a class id, or none)
  const fillItemClass = val => {
    const sel = document.getElementById('itClass');
    sel.innerHTML = '<option value="">No class</option>' + CLASSES.map(k => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('');
    sel.value = CLASSES.some(k => k.id === val) ? val : '';
  };
  let K = load();

  function load(){
    try{
      const raw = localStorage.getItem(KEY);
      if(raw){
        const d = JSON.parse(raw);
        if((d.cats && d.cats.length) || (d.items && d.items.length)) OB.legacy.knowledge = {cats: d.cats || [], items: d.items || []};
      }
    }catch(e){}
    return { cats: [], items: [] };
  }
  // system properties exist on every object and cannot be edited or deleted
  // System properties: every object has them, they are filled in by the app and cannot be edited or deleted
  const SYS_PROPS = [{id: 'sys-name', name: 'Title', type: 'text', key: 'name'}, {id: 'sys-created', name: 'Date created', type: 'date', key: 'created'}, {id: 'sys-modified', name: 'Date modified', type: 'date', key: 'modified'}, {id: 'sys-id', name: 'GUID', type: 'text', key: 'id'}, {id: 'sys-num', name: 'ID', type: 'number', key: 'num'}, {id: 'sys-createdby', name: 'Created by', type: 'object', objCls: '8c477fa6-b129-4299-8828-ea0e5f5ee290', key: 'createdBy'}];
  // Built-in fields that metadata cards show outside the property list
  const MDC_FIELDS = [{id: 'sys-class', name: 'Class', type: 'object', key: 'cls', where: 'All classes'}, {id: 'sys-files', name: 'Files', type: 'files', key: 'files', where: 'Object types that allow files'}];
  const numTag = n => Number.isInteger(n) ? String(n).padStart(5, '0') : '';
  // ID: a 5-digit running number for every object (00001, 00002 ...). K.numSeq holds the next one, so numbers are never reused.
  // every object's GUID is in the 8-4-4-4-12 form; older short ids get a new GUID and every reference to them is updated
  function fixObjectGuids(){
    try{
      if(SH.db && SH.role === 'viewer') return false;
      const map = {}; K.items.forEach(i => { if(!isGuid(String(i.id).toLowerCase())) map[i.id] = guid(); else if(i.id !== String(i.id).toLowerCase()) map[i.id] = String(i.id).toLowerCase(); });
      if(!Object.keys(map).length) return false;
      const fix = v => typeof v === 'string' && map[v] ? map[v] : Array.isArray(v) ? v.map(fix) : v;
      K.items.forEach(i => {
        if(map[i.id]) i.id = map[i.id];
        if(i.createdBy && map[i.createdBy]) i.createdBy = map[i.createdBy];
        if(i.meta) Object.keys(i.meta).forEach(k => { i.meta[k] = fix(i.meta[k]); });
      });
      try{ let mch = false; MEM.forEach(m => { if(m.personId && map[m.personId]){ m.personId = map[m.personId]; mch = true; } }); if(mch) saveMem(); }catch(e){}
      save(); return true;
    }catch(e){ return false; }
  }
  function assignNums(){
    try{
      const todo = K.items.filter(i => !Number.isInteger(i.num)); if(!todo.length) return false;
      let next = Math.max(Number.isInteger(K.numSeq) ? K.numSeq : 1, ...K.items.filter(i => Number.isInteger(i.num)).map(i => i.num + 1));
      todo.sort((a, b) => String(a.created || '').localeCompare(String(b.created || ''))).forEach(i => { i.num = next++; });
      K.numSeq = next; return true;
    }catch(e){ return false; }
  }
  // Date modified: an object whose saved content changed gets the current date and time
  const MOD_BASE = new Map();
  const modKey = i => { const c = {...i}; delete c.modified; delete c.num; delete c.docId; return JSON.stringify(c); };
  function modBaseline(){ MOD_BASE.clear(); K.items.forEach(i => MOD_BASE.set(i.id, modKey(i))); }
  function stampModified(){
    const d = new Date(), pad = n => String(n).padStart(2, '0'), now = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    K.items.forEach(i => { const k = modKey(i); if(MOD_BASE.get(i.id) !== k){ i.modified = now; MOD_BASE.set(i.id, modKey(i)); } });
  }
  // Note is a class under the Document object type, with the properties Note text, Owner and Due date.
  // It is added once both the shared classes and properties have loaded, so nothing a person set is overwritten.
  // Periodic Task: Journey's Daily, Weekly, Monthly and Yearly entries are also objects of this class, with their Interval
  const TODO_DONE = '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f';
  const PT = {ot: 'd4a1c7e2-3b5f-4e8a-9c61-7f2e0b4d8a13', vl: 'f6c3e9a4-5d7b-4a0c-9e83-9b4a2d6f0c35', prop: '07d4fab5-6e8c-4b1d-8f94-0c5b3e7a1d46',
    vals: {Daily: '1a2b3c4d-0001-4a00-8000-00000000d001', Weekly: '1a2b3c4d-0002-4a00-8000-00000000d002', Monthly: '1a2b3c4d-0003-4a00-8000-00000000d003', Yearly: '1a2b3c4d-0004-4a00-8000-00000000d004'}};
  const SHOP_ITEMS = 'c8f4e3b2-6d5a-4f9b-8e72-3a1b8d4f0c29', OLD_SHOP = 'b7e3d2a1-5c4f-4e8a-9d61-2f0a7c3e9b18';
  const NOTE_P = {text: '2b9e4f10-7c3d-4a8e-b5f1-0d6c9e3a7b52', owner: '5c3d8e21-9a4f-4b70-8e16-3f2a7d9c1b64', due: 'c3d1b6a0-5f2e-4b7a-9d84-0e6a1f2b7c55'};
  const noteDueId = () => { const f = META.find(x => x.id === NOTE_P.due) || META.find(x => (x.name || '').trim().toLowerCase() === 'due date'); return f ? f.id : NOTE_P.due; };
  // built-in: the Document object type and the Document class always exist and cannot be removed
  const BUILTIN_OT = () => [GID.ot.document];
  const isBuiltinCls = id => Object.values(GID.cls).includes(id);
  // files: each object type says whether its objects can have attached files (Document: yes unless changed)
  const otAllowsFiles = o => o && typeof o.files === 'boolean' ? o.files : !!(o && o.id === GID.ot.document);
  function itemAllowsFiles(it){
    const k = it && CLASSES.find(x => x.id === it.cls);
    if(k){ const o = OBJ_TYPES.find(x => x.id === k.ot); return otAllowsFiles(o); }
    return isDocItem(it);
  }
  function ensureNoteStructure(){
    try{
      if(SH.db && !(SH.gotS && SH.gotS.classes && SH.gotS.properties && SH.gotS.objtypes && SH.gotS.valuelists)) return;
      let cch = false, pch = false, fresh = false;
      if(!OBJ_TYPES.some(o => o.id === GID.ot.document)){ OBJ_TYPES.unshift({id: GID.ot.document, name: 'Document'}); saveObjTypes(); }
      if(!CLASSES.some(k => k.id === GID.cls.document)){ const k = {id: GID.cls.document, name: 'Document', ot: GID.ot.document}; try{ if(WFLOWS[0]) k.wf = WFLOWS[0].id; }catch(e){} CLASSES.push(k); cch = true; }
      if(!OBJ_TYPES.some(o => o.id === PT.ot)){ OBJ_TYPES.push({id: PT.ot, name: 'Task'}); saveObjTypes(); }
      if(!VLISTS.some(l => l.id === PT.vl)){ VLISTS.push({id: PT.vl, name: 'Interval', items: Object.entries(PT.vals).map(([name, id]) => ({id, name}))}); saveVL(); }
      let ptFresh = false;
      if(!CLASSES.some(k => k.id === GID.cls.ptask)){ const k = {id: GID.cls.ptask, name: 'Periodic Task', ot: PT.ot}; try{ if(WFLOWS[0]) k.wf = WFLOWS[0].id; }catch(e){} CLASSES.push(k); cch = true; ptFresh = true; }
      if(!CLASSES.some(k => k.id === GID.cls.todo)){ const k = {id: GID.cls.todo, name: 'To-Do', ot: PT.ot}; try{ if(WFLOWS[0]) k.wf = WFLOWS[0].id; }catch(e){} CLASSES.push(k); cch = true;
        const due = META.find(f => f.id === noteDueId()); if(due && !(due.clsShow || []).includes(GID.cls.todo)){ due.clsShow = (due.clsShow || []).filter(x => x !== '-').concat([GID.cls.todo]); pch = true; } }
      if(!META.some(f => f.id === TODO_DONE)){ META.push({id: TODO_DONE, name: 'Done', type: 'check', clsShow: [GID.cls.todo]}); pch = true; }
      if(!META.some(f => f.id === PT.prop)){ META.push({id: PT.prop, name: 'Interval', type: 'list', vl: PT.vl, multi: false, clsShow: [GID.cls.ptask]}); pch = true; }
      // the earlier built-in Shopping list class is retired: the Cooking module's Shopping List class is used instead
      if(CLASSES.some(k => k.id === OLD_SHOP)){ CLASSES = CLASSES.filter(k => k.id !== OLD_SHOP); cch = true; }
      META.forEach(f => { if((f.clsShow || []).includes(OLD_SHOP)){ f.clsShow = [...new Set(f.clsShow.map(x => x === OLD_SHOP ? GID.cls.shop : x))]; pch = true; } });
      if(!CLASSES.some(k => k.id === GID.cls.shop)){ const k = {id: GID.cls.shop, name: 'Shopping list', ot: GID.ot.document}; try{ if(WFLOWS[0]) k.wf = WFLOWS[0].id; }catch(e){} CLASSES.push(k); cch = true; }
      if(!META.some(f => f.id === SHOP_ITEMS)){ META.push({id: SHOP_ITEMS, name: 'Items', type: 'checklist', clsShow: [GID.cls.shop]}); pch = true; }
      if(!CLASSES.some(k => k.id === GID.cls.note)){ const k = {id: GID.cls.note, name: 'Note', ot: GID.ot.document}; try{ if(WFLOWS[0]) k.wf = WFLOWS[0].id; }catch(e){} CLASSES.push(k); cch = fresh = true; }
      const mk = (id, name, type, extra) => { if(!META.some(f => f.id === id)){ META.push({id, name, type, clsShow: [GID.cls.note], ...(extra || {})}); pch = true; } };
      mk(NOTE_P.text, 'Note text', 'text'); mk(NOTE_P.owner, 'Owner', 'object', {objCls: GID.cls.person});
      const due = META.find(f => f.id === noteDueId());
      if(!due){ META.push({id: NOTE_P.due, name: 'Due date', type: 'date', clsShow: [GID.cls.note]}); pch = true; }
      else if(fresh && !(due.clsShow || []).includes(GID.cls.note)){ due.clsShow = (due.clsShow || []).filter(x => x !== '-').concat([GID.cls.note]); pch = true; }
      if(numList(OBJ_TYPES)) saveObjTypes(); if(numList(CLASSES)) cch = true; if(numList(META)) pch = true;
      if(!VLISTS.some(l => l.id === FAM_ROLE.vl)){ VLISTS.push({id: FAM_ROLE.vl, name: 'Household role', items: Object.entries(FAM_ROLE.vals).map(([name, id]) => ({id, name}))}); saveVL(); }
      { const rf = META.find(f => f.id === GID.prop.famRole); if(rf && (rf.type !== 'list' || !rf.vl)){ rf.type = 'list'; rf.vl = FAM_ROLE.vl; rf.multi = false; pch = true; } }
      famRoleFix();
      if(cch) saveClasses(); if(pch) saveMeta();
      if(cch || pch){ try{ paintDb(); paintClasses(); paintMetaSettings(); }catch(e){} }
      try{ window.__jrSync && window.__jrSync(); }catch(e){}
    }catch(e){}
  }
  function stampNew(it){
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    it.created = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const me = SH.myId && K.items.find(i => i.userId === SH.myId);
    it.createdBy = me ? me.id : '';
    return it;
  }
  // Due date and DOCID are now properties too: copy the values that live on the items into them (once the items have loaded)
  function copyPropValues(){
    try{
      if(!(typeof SH !== 'undefined' && SH.role === 'admin') || !K.items.length) return;
      const dueP = META.find(f => (f.name || '').toLowerCase() === 'due date'), idP = META.find(f => f.name === 'DOCID'); let ch = false;
      // DOCID is retired (the 5-digit ID is used instead): the old numbers and any DOCID property values are removed
      if(idP && SH.gotS && SH.gotS.properties){ META = META.filter(f => f !== idP); saveMeta(); }
      K.items.forEach(it => {
        it.meta = it.meta || {};
        if(dueP && it.due && it.meta[dueP.id] === undefined){ it.meta[dueP.id] = it.due; ch = true; }
        if('docId' in it){ delete it.docId; ch = true; }
        if(idP && idP.id in it.meta){ delete it.meta[idP.id]; ch = true; }
      });
      if(ch) save();
    }catch(e){}
  }
  window.__saveK = () => save();
  function save(){
    assignNums(); try{ stampModified(); }catch(e){}
    try{ memFromItems(); }catch(e){}
    obPush('knowledge');
  }

  const byName = (a, b) => a.name.localeCompare(b.name);
  const childCats = parentId => K.cats.filter(c => c.parent === parentId).sort(byName);
  const itemsIn = catId => K.items.filter(i => i.category === catId).sort(byName);
  // Objects are the things of a class: knowledge items, fish species, contacts and recipes. Each object has one class.
  let profsRef = () => [], recipesRef = () => [];
  const classById = id => CLASSES.find(k => k.id === id);
  // the category an item is shown in: its class's category when the class has one, otherwise its own
  const effCat = i => (i.cls && (classById(i.cls) || {}).cat) || i.category;
  // objects the Knowledge page leaves out (they are managed elsewhere): Periodic Tasks live in Journey
  const kHidden = i => i.cls === GID.cls.ptask || i.cls === GID.cls.todo;
  function objectsOfClass(id){
    const out = K.items.filter(i => i.cls === id).map(i => ({name: i.name, item: i, id: i.id}));
    profsRef().forEach(pr => {
      (pr.fish || []).forEach(f => { if(f.cls === id) out.push({name: f.name, id: f.id, src: pr.id}); });
      (pr.contacts || []).forEach(c => { if(c.cls === id) out.push({name: c.name, id: c.id, src: pr.id}); });
    });
    if(id === GID.cls.recipe){ const ck = profsRef().find(pr => /^cook/i.test((pr.name || '').trim())); recipesRef().filter(r => r.cls === GID.cls.recipe).forEach(r => out.push({name: r.name, id: r.id, src: ck && ck.id})); }
    return out;
  }
  function objectsIn(c){
    const own = K.items.filter(i => effCat(i) === c.id && !kHidden(i));
    const ext = CLASSES.filter(k => k.cat === c.id).flatMap(k => objectsOfClass(k.id).filter(o => !o.item)
      .map((o, n) => ({id: 'ext-' + k.id + '-' + n, name: o.name, category: c.id, meta: {}, external: true, src: o.src})));
    return own.concat(ext).sort(byName);
  }

  // Flattened, indented list of categories for dropdowns
  function flatCats(parentId = null, depth = 0, out = []){
    childCats(parentId).forEach(c => {
      out.push({ c, depth });
      flatCats(c.id, depth + 1, out);
    });
    return out;
  }
