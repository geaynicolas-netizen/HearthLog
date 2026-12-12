// Hearthlog: shared helpers, fixed GUIDs, where objects are kept and how they are saved.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  // Every object type, class, property and object has a GUID. The built-in records keep fixed ones so the code can refer to them.
  const guid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const GID = {
    ot: {document: '530493d9-1edd-4b58-a810-8d1b189e47ad', person: '9932df03-a3bd-4061-aabf-5637e968e068', animal: '03dc48dd-fb96-49a0-9fe6-a1f752c9afb5', location: '0e173ddb-13ae-46ea-b2a1-76c8ac5dc086'},
    cls: {todo: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', ptask: 'e5b2d8f3-4c6a-4f9b-8d72-8a3f1c5e9b24', shop: '23452e7e-d24a-41d5-805e-76e9e4289702', document: 'a1234772-160b-423a-8ff7-4989edba819f', note: 'f1a7c0de-4b2e-4c1a-9e57-6d0b3a8e2f41', fish: '5350f7e6-9f51-43ae-b99c-31b811016746', person: '8c477fa6-b129-4299-8828-ea0e5f5ee290', recipe: 'ea688e77-82eb-45bb-b304-eea4c678c5eb'},
    prop: {famRole: 'b7e2d4c3-5c6f-4d8b-8e9f-2a3b4c5d6e72', famNotes: 'c8f3e5d4-6d7a-4e9c-9fa0-3b4c5d6e7f83', relatedTo: '109e5d55-0ee6-487e-a89c-ef72c0172075', person: '7caf7742-ed67-433d-81ce-6e3dc6901636', familymember: '8569cb91-b131-41b5-9442-a2dc7d160f9e', doctype: 'bfe29d60-1c66-421f-9391-747061730b24', birthday: 'b1d4a7e2-6c3f-4f58-9a1e-2d7c5e8f0a93', showTl: 'b2730cce-d10d-4b52-b920-b77722253528', timesSighted: '445586a9-793c-4c86-8bf3-fb950bd95eb4', timesCaught: '1e069a9d-c62b-4966-9e7a-6e70468333dd'}
  };
  // Shared version: object types, classes and properties live in the shared database. Role: admin, editor or viewer.
  var EV_VIEW = false, EV_MINE = null;
  var SH = {realRole: 'admin', isOwner: false, assigned: '', roles: {}, people: null, myId: '', personal: '', db: null, role: 'admin', applying: false, name: '', status: 'Local mode: the shared database is not available.'};
  // may this person change the structure (object types, classes, properties ...)? Admins, unless the structure is
  // shared by every household (window.HEARTHLOG_STRUCT_EDIT false): then only system admins, in structure mode
  function canStruct(){ return SH.role === 'admin' && window.HEARTHLOG_STRUCT_EDIT !== false; }
  function dbPush(key, list, force){
    if(!SH.db || SH.applying || !canStruct()) return;
    // never write a structure list before the shared copy has been read: an early write would replace what is saved with this browser's defaults
    if(!force && !(SH.gotS && SH.gotS[key])) return;
    try{ SH.db.doc('structure/' + key).set({list: JSON.parse(JSON.stringify(list)), t: Date.now()}).catch(() => { SH.status = 'Could not save to the shared database.'; sharedPaintAccess(); }); }catch(e){}
  }
  // ---- Objects (knowledge items and categories, family, recipes, fish, contacts) live ONLY in the shared database.
  // Nothing of them is kept in the browser; whatever an older version left there is moved up once, then deleted.
  var OB = {last: {}, first: {}, timers: {}, legacy: {}};
  // family members are not a list of their own any more: they are Person objects with Family member = yes
  // recipes are Recipe objects in knowledge too (supabase/recipes.sql moved the old list)
  const OB_NAMES = ['knowledge', 'fish', 'contacts', 'avatars', 'garage'];
  function obGet(name){
    if(name === 'knowledge') return {cats: K.cats, items: K.items, ...(Number.isInteger(K.numSeq) ? {numSeq: K.numSeq} : {}), ...(K.clsCats && Object.keys(K.clsCats).length ? {clsCats: K.clsCats} : {})};
    if(name === 'family') return MEM;
    if(name === 'avatars') return AVS;
    if(name === 'garage') return GAR;
    const m = {}; P.forEach(p => { const a = p[name]; if(a && a.length) m[p.id] = a; }); return m;
  }
  function obSet(name, d){
    if(name === 'knowledge'){ K.cats = Array.isArray(d && d.cats) ? d.cats : []; K.items = Array.isArray(d && d.items) ? d.items : []; }
    if(name === 'knowledge'){ K.numSeq = d && Number.isInteger(d.numSeq) ? d.numSeq : undefined; K.clsCats = d && d.clsCats && typeof d.clsCats === 'object' && !Array.isArray(d.clsCats) ? d.clsCats : undefined; try{ modBaseline(); }catch(err){} try{ memFromItems(); }catch(err){} try{ famRoleFix(); }catch(err){} }
    else if(name === 'family') MEM = Array.isArray(d) ? d : [];
    else if(name === 'avatars') AVS = Array.isArray(d) ? d : [];
    else if(name === 'garage') GAR = Array.isArray(d) ? d : [];
    else P.forEach(p => { p[name] = (d && d[p.id]) || []; });
  }
  function obPush(name){
    if(!SH.db || SH.applying || SH.role === 'viewer' || !OB.first[name]) return;
    clearTimeout(OB.timers[name]);
    OB.timers[name] = setTimeout(() => {
      let s; try{ s = JSON.stringify(obGet(name)); }catch(e){ return; }
      if(s === OB.last[name]) return;
      OB.last[name] = s;
      try{ SH.db.doc('objects/' + name).set({v: s, t: Date.now()}).catch(() => { OB.last[name] = null; SH.status = 'Could not save to the shared database.'; sharedPaintAccess(); }); }catch(e){}
    }, 300);
  }
  // The Knowledge category a class's objects are shown in. Categories belong to each household, so once the structure
  // is shared the choice is the household's own (K.clsCats, kept with its Knowledge); the class's own "cat" is the
  // older choice, used while it names one of this household's categories.
  function clsCat(k){
    if(!k) return '';
    const has = id => !!id && K.cats.some(c => c.id === id), m = K.clsCats;
    if(m && Object.prototype.hasOwnProperty.call(m, k.id)) return has(m[k.id]) ? m[k.id] : '';
    return has(k.cat) ? k.cat : '';
  }
  // a class without a Knowledge category is linked to the category of the same name (Person -> Persons), so its objects
  // are filed. Returns true when the classes changed (the shared structure is not changed: the household's own list is)
  function autoClassCats(){
    let ch = false, chK = false;
    const shared = window.HEARTHLOG_STRUCT_EDIT === false;
    CLASSES.forEach(k => {
      if(k.catNone || clsCat(k)) return;
      if(shared && K.clsCats && Object.prototype.hasOwnProperty.call(K.clsCats, k.id)) return;
      const n = k.name.trim().toLowerCase(), c = K.cats.find(x => { const m = x.name.trim().toLowerCase(); return m === n || m === n + 's' || m + 's' === n; });
      if(!c) return;
      if(shared){ K.clsCats = K.clsCats || {}; K.clsCats[k.id] = c.id; chK = true; } else { k.cat = c.id; ch = true; }
    });
    if(chK && SH.role !== 'viewer'){ try{ save(); }catch(e){} }
    return ch;
  }
  function obRefresh(){
    try{ renderCharWeek(); }catch(e){}
    try{ renderAvatars(); }catch(e){}
    try{ renderSide(); }catch(e){}
    try{ paintGarage(); }catch(e){}
    try{ paintDocs(); }catch(e){}
    try{ paintMetaSettings(); }catch(e){}
    try{ paintDb(); }catch(e){}
    try{ copyPropValues(); }catch(e){}
    try{ window.__jnSync && window.__jnSync(); }catch(e){}
    try{ if(OB.first.knowledge || !SH.db) fixObjectGuids(); }catch(e){}
    try{ if(SH.role !== 'viewer' && K.items.some(i => i.cls === OLD_SHOP)){ K.items.forEach(i => { if(i.cls === OLD_SHOP) i.cls = GID.cls.shop; }); save(); } }catch(e){}
    try{ window.__jsSync && window.__jsSync(); }catch(e){}
    try{ window.__jrSync && window.__jrSync(); }catch(e){}
    try{ if(SH.role !== 'viewer' && K.items.some(i => i.status !== undefined || i.prevCat !== undefined)){ K.items.forEach(i => { delete i.status; delete i.prevCat; }); save(); } }catch(e){}
    try{ if(SH.role !== 'viewer' && K.items.some(i => !Number.isInteger(i.num))) save(); }catch(e){}
    try{ if(autoClassCats()) saveClasses(); }catch(e){}
    try{ if(syncClassSkill()) saveP(); }catch(e){}
    try{ render(); }catch(e){} try{ syncFamilyPersons(); }catch(e){} try{ renderMembers(); }catch(e){} try{ renderProf(); }catch(e){} try{ paintClasses(); }catch(e){}
    // modules whose page shows objects redraw it (refresh() in registerModule)
    try{ Object.values(MOD_PARTS).forEach(m => { try{ if(m.refresh) m.refresh(); }catch(e){} }); }catch(e){}
  }
  function obLegacyDrop(name){
    try{
      if(name === 'knowledge') localStorage.removeItem(KEY);
      else if(name === 'family') localStorage.removeItem(MEM_KEY);
      else persistP();
    }catch(e){}
    delete OB.legacy[name];
  }
  function obListen(db){
    OB_NAMES.forEach(name => {
      try{
        db.doc('objects/' + name).onSnapshot(sn => {
          let v = null; try{ v = snapVal(sn); }catch(e){}
          const first = !OB.first[name]; OB.first[name] = true;
          if(v !== null){
            if(v !== OB.last[name]){
              OB.last[name] = v;
              SH.applying = true;
              try{ obSet(name, JSON.parse(v)); }catch(e){} finally{ SH.applying = false; }
              obRefresh();
            }
            if(first) obLegacyDrop(name);
          }else if(first){
            const lg = OB.legacy[name];
            if(lg && SH.role !== 'viewer'){ obSet(name, lg); obRefresh(); obPush(name); obLegacyDrop(name); }
            else if(!lg) obLegacyDrop(name);
          }
        }, () => { SH.status = 'Could not read the shared database.'; sharedPaintAccess(); });
      }catch(e){}
    });
  }
  const isGuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(String(s));
