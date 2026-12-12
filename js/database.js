// Hearthlog: Settings, Database: NACLs, icons, structure, classes, properties, object types, categories.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // who is signed in, for the NACL checks
  function meMember(){ try{ const p = K.items.find(i => i.userId && i.userId === SH.myId); return p ? MEM.find(m => m.personId === p.id) : null; }catch(e){ return null; } }
  function canDo(it, op){
    try{
      if(SH.role === 'admin' || !SH.db) return true;
      const k = CLASSES.find(x => x.id === (it && it.cls)); const n = k && k.nacl ? NACLS.find(x => x.id === k.nacl) : null; if(!n) return true;
      const me = meMember(), role = SH.role;
      return (n.entries || []).some(e => e[op] && (e.who === 'everyone' || e.who === 'role:' + role || (me && window.HEARTHLOG_STRUCT_EDIT !== false && e.who === 'mem:' + me.id)));
    }catch(e){ return true; }
  }
  // once the structure is shared, a NACL names roles only (people differ in every household)
  const naclPrincipals = () => [['everyone', 'Everyone'], ['role:admin', 'Admins'], ['role:editor', 'Editors'], ['role:viewer', 'Viewers']].concat((typeof MEM !== 'undefined' && window.HEARTHLOG_STRUCT_EDIT !== false ? MEM : []).map(m => ['mem:' + m.id, memTitle ? memTitle(m) : m.name]));
  let dbTab = 'structure', dbPick = null, dbEdit = null;
  // structure mode (index.html?structure, the system admin's shared structure editor): there are no household
  // categories or professions here, so a class's category is left as it is
  const STRUCT_ONLY = !!window.HEARTHLOG_STRUCTURE;
  function paintDb(){
    const box = document.getElementById('dbTree'); if(!box) return;
    // palette
    if(document.getElementById('dbProps')) document.getElementById('dbProps').innerHTML = META.length ? META.map(f => { const n = CLASSES.filter(k => onClass(f, k.id)).length; return `<button type="button" class="db-chip${dbPick === f.id ? ' picked' : ''}" draggable="true" data-db-prop="${esc(f.id)}" title="${n ? 'On ' + n + ' ' + (n === 1 ? 'class' : 'classes') : 'Not on any class'}"><strong>${esc(f.name)}</strong><span class="muted small">${esc(DB_TYPES[f.type] || f.type)}${n ? '' : ' · unused'}</span></button>`; }).join('') : '<p class="row-hint">No properties yet.</p>';
    // tree: object type > class group > class > properties, like the M-Files admin tree
    const otList = OBJ_TYPES.slice(), orphanCls = CLASSES.filter(k => !OBJ_TYPES.some(o => o.id === k.ot));
    box.innerHTML = '<ul class="dbt" role="tree" aria-label="Object types, class groups, classes and properties">' + otList.map(o => {
      const cls = CLASSES.filter(k => k.ot === o.id), groups = o.groups || [];
      const loose = cls.filter(k => !groups.some(g => g.id === k.group));
      const kids = groups.map(g => groupNode(o, g, cls.filter(k => k.group === g.id))).join('') + loose.map(classNode).join('');
      return treeNode('ot:' + o.id, icoFor('ot', o), `<strong>${esc(o.name)}</strong>${otAllowsFiles(o) ? '<span class="muted small"> · files allowed</span>' : ''}`, `<button class="dbt-a" type="button" data-db-addcls="${esc(o.id)}">+ Class</button><button class="dbt-a" type="button" data-db-editot="${esc(o.id)}">Rename</button>${cls.length || groups.length || BUILTIN_OT().includes(o.id) ? '' : `<button class="js-del" type="button" data-db-del="ot:${esc(o.id)}" aria-label="Delete ${esc(o.name)}" title="Delete">&times;</button>`}`, kids, true, {cls: 'dbt-ot', attr: `data-db-ot="${esc(o.id)}"`});
    }).join('') + (orphanCls.length ? treeNode('ot:-', DB_ICO.ot, '<strong>Classes without an object type</strong>', '', orphanCls.map(classNode).join(''), true) : '') + '</ul>';
    paintNacls(); paintObjects(); paintPropList(); paintClsList(); paintModList();
    try{ if(document.getElementById('asset-icons') && document.getElementById('asset-icons').classList.contains('active')) renderIcons(); }catch(e){}
  }
  const DB_ICO = {
    ot: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5 3 11l9-4.5 9 4.5z" fill="#7ec4a8"/><path d="M12 12.5 3 8l9-4.5L21 8z" fill="#f1c76b"/><path d="M3 14l9 4.5 9-4.5v1.6l-9 4.5-9-4.5z" fill="#6aa4d9"/></svg>',
    grp: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="12" height="15" rx="2" fill="#a9cdf0"/><rect x="4" y="5.5" width="12" height="15.5" rx="2" fill="#3f8fd8"/><rect x="7" y="10" width="6" height="1.6" rx=".8" fill="#fff"/><rect x="7" y="13.4" width="6" height="1.6" rx=".8" fill="#fff"/></svg>',
    cls: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4.5A1.5 1.5 0 0 1 6 3z" fill="#3f8fd8"/><path d="M15 3v4h4" fill="#a9cdf0"/><rect x="8.5" y="10" width="6" height="1.6" rx=".8" fill="#fff"/><rect x="8.5" y="13.4" width="6" height="1.6" rx=".8" fill="#fff"/></svg>'
  };
  // ---------- Icons for object types, classes and properties (chosen in Page Assets > Icons) ----------
  const DBI = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  const DB_ICONSET = {
    'db:ot': ['Layers', null],
    'db:grp': ['Document stack', null],
    'db:cls': ['Document', null],
    'db:prop': ['Tag', DBI('<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.7 6.7a1.4 1.4 0 0 1-2 0z" fill="#b9a6e6"/><circle cx="8" cy="8" r="1.7" fill="#fff"/>')],
    'db:person': ['Person', DBI('<circle cx="12" cy="8" r="4" fill="#f2a5bb"/><path d="M4 20.5c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="#e57f9c"/>')],
    'db:paw': ['Animal', DBI('<ellipse cx="12" cy="15.5" rx="5" ry="4.2" fill="#d9a46a"/><circle cx="6" cy="9.5" r="2.1" fill="#e8bd8c"/><circle cx="10" cy="6" r="2.1" fill="#e8bd8c"/><circle cx="14" cy="6" r="2.1" fill="#e8bd8c"/><circle cx="18" cy="9.5" r="2.1" fill="#e8bd8c"/>')],
    'db:pin': ['Location', DBI('<path d="M12 22s-7-7.2-7-12.2a7 7 0 0 1 14 0C19 14.8 12 22 12 22z" fill="#6fb38a"/><circle cx="12" cy="9.8" r="2.7" fill="#fff"/>')],
    'db:note': ['Note', DBI('<path d="M4 4h16v11l-5 5H4z" fill="#f4d774"/><path d="M15 20v-5h5" fill="#e3bd45"/><rect x="7" y="8" width="9" height="1.6" rx=".8" fill="#fff"/><rect x="7" y="11.4" width="6" height="1.6" rx=".8" fill="#fff"/>')],
    'db:folder': ['Folder', DBI('<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" fill="#f0b45f"/><path d="M3 9h18v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" fill="#f6c97f"/>')],
    'db:money': ['Money', DBI('<rect x="2.5" y="6" width="19" height="12" rx="2" fill="#8cc79b"/><circle cx="12" cy="12" r="3" fill="#e4f4e7"/><circle cx="6" cy="12" r="1.1" fill="#e4f4e7"/><circle cx="18" cy="12" r="1.1" fill="#e4f4e7"/>')],
    'db:house': ['House', DBI('<path d="M3 11 12 3.5 21 11v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" fill="#f2a679"/><path d="M12 3.5 21 11h-2.5L12 5.6 5.5 11H3z" fill="#d97a4a"/><rect x="10" y="14" width="4" height="7" rx=".6" fill="#fff3ea"/>')],
    'db:car': ['Vehicle', DBI('<path d="M4 15.5 5.8 9.6A2 2 0 0 1 7.7 8.2h8.6a2 2 0 0 1 1.9 1.4l1.8 5.9V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" fill="#79aee0"/><rect x="7.3" y="10" width="9.4" height="3.6" rx="1" fill="#d6e8f8"/><circle cx="7.5" cy="18.5" r="1.9" fill="#3f6c99"/><circle cx="16.5" cy="18.5" r="1.9" fill="#3f6c99"/>')],
    'db:heart': ['Health', DBI('<path d="M12 20.5s-8.5-5.2-8.5-11A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.7c0 5.8-8.5 11-8.5 11z" fill="#ef8fa8"/>')],
    'db:cal': ['Calendar', DBI('<rect x="3.5" y="5" width="17" height="15.5" rx="2" fill="#dfe7f2"/><path d="M3.5 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v3h-17z" fill="#e8846f"/><rect x="7" y="3" width="2" height="4" rx="1" fill="#9aa8b8"/><rect x="15" y="3" width="2" height="4" rx="1" fill="#9aa8b8"/><rect x="7" y="13" width="3" height="3" rx=".6" fill="#9aa8b8"/>')],
    'db:star': ['Star', DBI('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="#f4c55c"/>')],
    'db:book': ['Book', DBI('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H19v14H5.5A1.5 1.5 0 0 0 4 19.5z" fill="#9c8ad8"/><path d="M4 19.5A1.5 1.5 0 0 1 5.5 18H19v2.5H5.5A1.5 1.5 0 0 1 4 19.5z" fill="#d9d1f3"/>')],
    'db:text': ['Text', DBI('<rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="#cfe3d6"/><path d="M8 9h8M12 9v7" stroke="#4f8a64" stroke-width="2" stroke-linecap="round"/>')],
    'db:number': ['Number', DBI('<rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="#f6dcc2"/><path d="M9.5 8.5 8.5 15.5M14.5 8.5l-1 7M7 10.5h10M6.5 13.5h10" stroke="#c07a3f" stroke-width="1.6" stroke-linecap="round"/>')],
    'db:check': ['Yes / no', DBI('<rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="#a9d8b5"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')],
    'db:list': ['List', DBI('<rect x="3.5" y="4" width="17" height="16" rx="2" fill="#d6e3f3"/><circle cx="7.5" cy="8.5" r="1.2" fill="#5d86b8"/><circle cx="7.5" cy="12" r="1.2" fill="#5d86b8"/><circle cx="7.5" cy="15.5" r="1.2" fill="#5d86b8"/><path d="M10.5 8.5h6M10.5 12h6M10.5 15.5h6" stroke="#5d86b8" stroke-width="1.6" stroke-linecap="round"/>')],
    'db:link': ['Link', DBI('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" fill="none" stroke="#6aa2a0" stroke-width="2.2" stroke-linecap="round"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="#8ec4c2" stroke-width="2.2" stroke-linecap="round"/>')]
  };
  function icoOf(key){
    try{
      if(!key) return '';
      if(key === 'db:ot') return DB_ICO.ot; if(key === 'db:grp') return DB_ICO.grp; if(key === 'db:cls') return DB_ICO.cls;
      if(DB_ICONSET[key] && DB_ICONSET[key][1]) return DB_ICONSET[key][1];
      if(key.startsWith('gen:')){ const g = SYNCED.find(x => x.id === key.slice(4)); return g ? tintIcon(g.svg, g.name) : ''; }
      if(ICON_KEYS.some(k => k[0] === key)) return iconSVG(key);
    }catch(e){}
    return '';
  }
  const icoFor = (kind) => icoOf(kindIconKey(kind)) || icoOf(kind === 'ot' ? 'db:ot' : kind === 'cls' ? 'db:cls' : 'db:prop');
  function icoChoices(){
    let out = Object.keys(DB_ICONSET).map(k => [k, DB_ICONSET[k][0]]);
    try{ out = out.concat(ICON_KEYS.filter(([k]) => !ICO_REMOVED.includes(k)).map(([k, l]) => [k, l])); }catch(e){}
    try{ out = out.concat(SYNCED.filter(isGen).map(g => ['gen:' + g.id, g.name])); }catch(e){}
    return out;
  }
  // one icon stands for every property; it is shared like the rest of the structure
  let DBICONS = [];
  try{ const d = JSON.parse(localStorage.getItem('hearthbook-dbicons-v1') || 'null'); if(Array.isArray(d)) DBICONS = d; }catch(e){}
  const saveDbIcons = () => { try{ localStorage.setItem('hearthbook-dbicons-v1', JSON.stringify(DBICONS)); }catch(e){} dbPush('dbicons', DBICONS); };
  const kindIconKey = kind => (DBICONS.find(x => x.id === kind) || {}).icon || '';
  let icoTarget = null;
  function openIcoPick(kind, id){
    let x = DBICONS.find(y => y.id === kind); if(!x){ x = {id: kind}; DBICONS.push(x); }
    x.name = {ot: 'Object types', cls: 'Classes', prop: 'Properties'}[kind];
    icoTarget = {kind, x};
    document.getElementById('icoPickTitle').textContent = 'Icon for ' + x.name;
    document.getElementById('icoPickGrid').innerHTML = `<button type="button" class="ico-pick" data-ico-key="" aria-pressed="${!x.icon}" title="Default"><span class="ico-pick-i">${icoOf(kind === 'ot' ? 'db:ot' : kind === 'cls' ? 'db:cls' : 'db:prop')}</span><span class="small">Default</span></button>`
      + icoChoices().map(([k, l]) => `<button type="button" class="ico-pick" data-ico-key="${esc(k)}" aria-pressed="${x.icon === k}" title="${esc(l)}"><span class="ico-pick-i">${icoOf(k)}</span><span class="small">${esc(l)}</span></button>`).join('');
    document.getElementById('icoPick').showModal();
  }
  document.getElementById('icoPickGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-ico-key]'); if(!b || !icoTarget) return;
    const {kind, x} = icoTarget, k = b.dataset.icoKey;
    if(k) x.icon = k; else delete x.icon;
    saveDbIcons();
    document.getElementById('icoPick').close(); try{ paintDb(); }catch(err){} try{ renderIcons(); }catch(err){}
  });
  document.querySelectorAll('[data-asset="icons"]').forEach(b => b.addEventListener('click', () => { try{ renderIcons(); }catch(e){} }));
  document.getElementById('icoPickClose').addEventListener('click', () => document.getElementById('icoPick').close());
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ico-chg]'); if(!b) return; const [kind, id] = b.dataset.icoChg.split('|'); openIcoPick(kind, id); });
  function dbIconGroups(){
    const one = (kind, title, label, where) => `<h4 class="icon-group-title">${esc(title)}</h4><div class="icon-list"><div class="icon-row"><div class="ico">${icoFor(kind)}</div><div class="icon-info"><strong>${esc(label)}</strong><span class="muted small">${esc(where)}${kindIconKey(kind) ? '' : ' · default icon'}</span></div><button class="nb" type="button" data-ico-chg="${kind}|${kind}">Change</button></div></div>`;
    return one('ot', 'Object types', 'Object type', 'Stands for every object type in Database') + one('cls', 'Classes', 'Class', 'Stands for every class in Database') + one('prop', 'Properties', 'Property', 'Stands for every property in Database');
  }

  let dbHideSys = false; try{ dbHideSys = localStorage.getItem('hearthbook-dbtree-nosys') === '1'; }catch(e){}
  const dbSysBtn = () => { const b = document.getElementById('dbSysTog'); if(b){ b.textContent = dbHideSys ? 'Show system properties' : 'Hide system properties'; b.setAttribute('aria-pressed', String(dbHideSys)); } };
  document.getElementById('dbSysTog').addEventListener('click', () => { dbHideSys = !dbHideSys; try{ localStorage.setItem('hearthbook-dbtree-nosys', dbHideSys ? '1' : '0'); }catch(e){} dbSysBtn(); paintDb(); });
  dbSysBtn();
  let dbOpen = null;
  try{ dbOpen = new Set(JSON.parse(localStorage.getItem('hearthbook-dbtree-open') || 'null') || []); }catch(e){ dbOpen = new Set(); }
  const dbOpenSave = () => { try{ localStorage.setItem('hearthbook-dbtree-open', JSON.stringify([...dbOpen])); }catch(e){} };
  function treeNode(key, ico, label, actions, kids, defOpen, extra, cnt){
    const has = !!kids, open = has && (dbOpen.has(key) || (defOpen && !dbOpen.has('x:' + key)));
    return `<li class="dbt-li${extra ? ' ' + extra.cls : ''}" role="treeitem" aria-expanded="${has ? open : 'false'}" ${extra ? extra.attr : ''}><div class="dbt-row">`
      + (has ? `<button type="button" class="dbt-tw" data-db-tw="${esc(key)}" data-def="${defOpen ? 1 : 0}" aria-label="${open ? 'Collapse' : 'Expand'}">${open ? '⌄' : '›'}</button>` : '<span class="dbt-tw"></span>')
      + `<span class="dbt-ico">${ico || ''}</span><span class="dbt-lab">${label}</span><span class="dbt-acts">${actions || ''}</span>${cnt !== undefined ? `<span class="dbt-cnt">${cnt}</span>` : ''}</div>${has && open ? `<ul role="group">${kids}</ul>` : ''}</li>`;
  }
  function groupNode(o, g, cls){
    return treeNode('grp:' + g.id, DB_ICO.grp, esc(g.name), `<button class="dbt-a" type="button" data-db-addcls="${esc(o.id)}" data-grp="${esc(g.id)}">+ Class</button><button class="dbt-a" type="button" data-db-editgrp="${esc(o.id)}|${esc(g.id)}">Rename</button>${cls.length ? '' : `<button class="js-del" type="button" data-db-del="grp:${esc(o.id)}|${esc(g.id)}" aria-label="Delete group ${esc(g.name)}" title="Delete">&times;</button>`}`, cls.length ? cls.map(classNode).join('') : '', false);
  }
  function classNode(k){
    const props = propsOf(k.id), req = k.req || [], n = K.items.filter(i => i.cls === k.id).length, nacl = NACLS.find(x => x.id === k.nacl);
    const leaves = props.map(f => `<li class="dbt-li" role="treeitem"><div class="dbt-row dbt-prop${req.includes(f.id) ? ' req' : ''}"><span class="dbt-tw"></span><span class="dbt-ico">${icoFor('prop', f)}</span><span class="dbt-lab">${esc(f.name)}<span class="muted small"> · ${esc(DB_TYPES[f.type] || f.type)}${req.includes(f.id) ? ' · required' : ''}</span>${(k.hide || []).includes(f.id) ? ' <span class="db-lock">Hidden</span>' : ''}</span><span class="dbt-acts"><button type="button" class="dbt-a" data-db-hide="${esc(k.id)}|${esc(f.id)}" aria-pressed="${(k.hide || []).includes(f.id)}" title="${(k.hide || []).includes(f.id) ? 'Hidden from this class\'s metadata card: click to show it' : 'Shown on this class\'s metadata card: click to hide it'}">${(k.hide || []).includes(f.id) ? 'Show' : 'Hide'}</button><button type="button" class="dbt-a" data-db-req="${esc(k.id)}|${esc(f.id)}" aria-pressed="${req.includes(f.id)}">${req.includes(f.id) ? 'Make optional' : 'Make required'}</button><button type="button" class="js-del db-x" data-db-rm="${esc(k.id)}|${esc(f.id)}" aria-label="Remove ${esc(f.name)} from ${esc(k.name)}" title="Remove from class">&times;</button></span></div></li>`).join('')
      || '<li class="dbt-li"><div class="dbt-row dbt-prop"><span class="dbt-tw"></span><span class="dbt-ico"></span><span class="dbt-lab muted small">No own properties yet: use + Property</span></div></li>';
    const sysT = {text: 'Text', date: 'Date', number: 'Number', object: 'Object', files: 'Files'};
    const sys = SYS_PROPS.filter(f => !dbHideSys || f.key === 'name').map(f => ({...f, note: 'System'})).concat(dbHideSys ? [] : MDC_FIELDS.filter(f => f.where === 'All classes' || (f.key === 'files' && otAllowsFiles(OBJ_TYPES.find(o => o.id === k.ot)))).map(f => ({...f, note: 'Built in'})))
      .map(f => `<li class="dbt-li" role="treeitem"><div class="dbt-row dbt-prop dbt-sys" title="${f.note === 'System' ? 'System property: on every object, filled in by the app' : 'Built into the metadata card'}"><span class="dbt-tw"></span><span class="dbt-ico">${icoFor('prop')}</span><span class="dbt-lab">${esc(f.name)}<span class="muted small"> · ${esc(sysT[f.type] || f.type)}</span> <span class="db-lock">${f.note}</span></span></div></li>`).join('');
    return treeNode('cls:' + k.id, icoFor('cls', k), `${esc(k.name)}${nacl ? `<span class="muted small"> · ${esc(nacl.name)}</span>` : ''}`, `<button class="dbt-a" type="button" data-db-addprop="${esc(k.id)}">+ Property</button><button class="dbt-a" type="button" data-db-editcls="${esc(k.id)}">Edit</button>${n || isBuiltinCls(k.id) ? '' : `<button class="js-del" type="button" data-db-del="cls:${esc(k.id)}" aria-label="Delete class ${esc(k.name)}" title="Delete">&times;</button>`}`, sys + leaves, true, {cls: 'db-cls' + (dbPick ? ' droppable' : ''), attr: `data-db-cls="${esc(k.id)}"`}, `${n} ${n === 1 ? 'object' : 'objects'}`);
  }
  function paintNacls(){
    const box = document.getElementById('dbNacls'); if(!box) return;
    const pr = naclPrincipals();
    box.innerHTML = NACLS.length ? NACLS.map(n => `<section class="db-nacl"><div class="db-ot-head"><strong>${esc(n.name)}</strong><span class="muted small">Used by ${CLASSES.filter(k => k.nacl === n.id).map(k => esc(k.name)).join(', ') || 'no classes'}</span><span class="db-actions"><button class="nb" type="button" data-db-editnacl="${esc(n.id)}">Rename</button><button class="js-del" type="button" data-db-del="nacl:${esc(n.id)}" aria-label="Delete NACL ${esc(n.name)}" title="Delete">&times;</button></span></div>`
      + `<table class="db-acl"><thead><tr><th>Who</th><th>Read</th><th>Edit</th><th>Delete</th></tr></thead><tbody>${pr.map(([w, label]) => { const e = (n.entries || []).find(x => x.who === w) || {}; return `<tr><td>${esc(label)}</td>${['read', 'edit', 'del'].map(op => `<td><input type="checkbox" data-db-acl="${esc(n.id)}|${esc(w)}|${op}"${e[op] ? ' checked' : ''} aria-label="${esc(label)} can ${op === 'del' ? 'delete' : op}"></td>`).join('')}</tr>`; }).join('')}</tbody></table></section>`).join('')
      : '<p class="row-hint">No NACLs yet. Without one, everyone can work with a class\'s objects.</p>';
  }
  function paintObjects(){
    const box = document.getElementById('dbObjs'); if(!box) return;
    const st = document.getElementById('dbStats');
    const cnt = (a) => Array.isArray(a) ? a.length : 0;
    st.innerHTML = [['Objects', K.items.length], ['Object types', OBJ_TYPES.length], ['Classes', CLASSES.length], ['Properties', META.length], ['Value lists', VLISTS.length], ['Workflows', WFLOWS.length], ['NACLs', NACLS.length], ['Categories', K.cats.length], ['Family members', cnt(typeof MEM !== 'undefined' ? MEM : [])], ['Vehicles and devices', cnt(typeof GAR !== 'undefined' ? GAR : [])], ['Avatars', cnt(typeof AVS !== 'undefined' ? AVS : [])]]
      .map(([l, v]) => `<div class="db-stat"><strong>${v}</strong><span class="muted small">${esc(l)}</span></div>`).join('');
    const fo = document.getElementById('dbFOt'), fc = document.getElementById('dbFCls'), ov = fo.value, cv = fc.value;
    fo.innerHTML = '<option value="">All object types</option>' + OBJ_TYPES.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('');
    fo.value = OBJ_TYPES.some(o => o.id === ov) ? ov : '';
    fc.innerHTML = '<option value="">All classes</option><option value="-">No class</option>' + CLASSES.filter(k => !fo.value || k.ot === fo.value).map(k => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('');
    fc.value = [...fc.options].some(o => o.value === cv) ? cv : '';
    const q = (document.getElementById('dbQ').value || '').trim().toLowerCase();
    const clsOf = i => CLASSES.find(k => k.id === i.cls), otOf = i => { const k = clsOf(i); return k ? OBJ_TYPES.find(o => o.id === k.ot) : null; };
    const list = K.items.filter(i => canDo(i, 'read')).filter(i => {
      if(q && !((i.name || '').toLowerCase().includes(q) || (i.id || '').toLowerCase().includes(q) || (Number.isInteger(i.num) && (numTag(i.num) === q || String(i.num) === q)))) return false;
      if(fc.value === '-') return !clsOf(i);
      if(fc.value) return i.cls === fc.value;
      if(fo.value){ const o = otOf(i); return o && o.id === fo.value; }
      return true;
    }).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const who = i => { const p = K.items.find(x => x.id === i.createdBy); return p ? p.name : ''; };
    box.innerHTML = `<div class="dc-list db-list" role="table" aria-label="All objects"><div class="dc-row dc-head" role="row"><span>Name</span><span>Object type</span><span>Class</span><span>Created</span><span>Created by</span><span>ID</span></div>`
      + (list.length ? list.map(i => `<button type="button" class="dc-row" role="row" data-db-open="${esc(i.id)}"><span><strong>${esc(i.name || 'Untitled')}</strong></span><span>${esc((otOf(i) || {}).name || '')}</span><span>${clsOf(i) ? esc(clsOf(i).name) : '<span class="muted">No class</span>'}</span><span>${esc(i.created || '')}</span><span>${esc(who(i))}</span><span class="dc-id" title="GUID: ${esc(i.id)}">${esc(numTag(i.num))}</span></button>`).join('') : '<p class="row-hint">No objects match.</p>') + '</div>'
      + `<p class="row-hint">${list.length} of ${K.items.length} objects shown.</p>`;
  }
  // Modules: a class can belong to one. The module is the same in every household (its key: cooking, fishing ...);
  // the household's profession that shows it, if any, is used for the icon and the Open button.
  const modList = () => { try{ return MODULE_INFO.slice().sort((a, b) => (b.system ? 1 : 0) - (a.system ? 1 : 0) || a.name.localeCompare(b.name)).map(m => ({id: m.key, name: m.name, p: profOfModule(m.key)})); }catch(e){ return []; } };
  function paintModList(){
    const box = document.getElementById('dbModList'); if(!box) return;
    const mods = modList();
    const row = (icon, name, cls, openId) => { const n = K.items.filter(i => cls.some(k => k.id === i.cls)).length; return `<div class="dc-row" role="row"><span class="db-modname">${icon}<strong>${esc(name)}</strong></span><span>${cls.length ? cls.map(k => `<span class="db-pc">${esc(k.name)}</span>`).join(' ') : '<span class="muted small">No classes</span>'}</span><span>${n} ${n === 1 ? 'object' : 'objects'}</span><span>${openId ? `<button class="dbt-a" type="button" data-db-openmod="${esc(openId)}">Open</button>` : ''}</span></div>`; };
    const loose = CLASSES.filter(k => !k.module || !mods.some(m => m.id === k.module));
    box.innerHTML = '<div class="dc-list db-plist db-mlist" role="table" aria-label="Modules"><div class="dc-row dc-head" role="row"><span>Module</span><span>Classes</span><span>Objects</span><span></span></div>'
      + mods.map(m => { let ic = ''; try{ if(m.p) ic = `<span class="dbt-ico">${profSvg(m.p)}</span>`; }catch(e){} return row(ic || '<span class="dbt-ico"></span>', m.name, CLASSES.filter(k => k.module === m.id), m.p && !STRUCT_ONLY ? m.p.id : ''); }).join('')
      + (loose.length ? row('<span class="dbt-ico"></span>', 'No module', loose, '') : '') + '</div>';
  }
  document.getElementById('dbModList').addEventListener('click', e => { const b = e.target.closest('[data-db-openmod]'); if(!b) return; document.querySelector('[data-tab="professions"]').click(); profOpenId = b.dataset.dbOpenmod; renderProf(); window.scrollTo(0, 0); });
  function paintClsList(){
    const box = document.getElementById('dbClsList'); if(!box) return;
    const q = (document.getElementById('dbCQ').value || '').trim().toLowerCase();
    const otName = k => (OBJ_TYPES.find(o => o.id === k.ot) || {}).name || '';
    const modName = k => k.module ? ((modList().find(m => m.id === k.module) || {}).name || k.moduleName || '') : '';
    const wfName = k => { try{ return (WFLOWS.find(w => w.id === k.wf) || {}).name || ''; }catch(e){ return ''; } };
    const list = CLASSES.filter(k => !q || (k.name || '').toLowerCase().includes(q) || otName(k).toLowerCase().includes(q) || k.id.toLowerCase().includes(q))
      .sort((a, b) => otName(a).localeCompare(otName(b)) || (a.name || '').localeCompare(b.name || ''));
    box.innerHTML = '<div class="dc-list db-plist db-clist" role="table" aria-label="Classes"><div class="dc-row dc-head" role="row"><span>Name</span><span>Object type</span><span>Module</span><span>Workflow</span><span>NACL</span><span>Properties</span><span>Objects</span><span>ID</span><span></span></div>'
      + (list.length ? list.map(k => {
        const n = K.items.filter(i => i.cls === k.id).length, np = propsOf(k.id).length, nr = (k.req || []).length, nacl = NACLS.find(x => x.id === k.nacl), built = Object.values(GID.cls).includes(k.id);
        const why = built ? 'The app needs this class, so it cannot be removed' : n ? 'Objects use this class, so it cannot be removed' : '';
        return `<div class="dc-row" role="row" tabindex="0" data-db-cedit="${esc(k.id)}"><span class="db-modname"><span class="dbt-ico">${icoFor('cls', k)}</span><strong>${esc(k.name)}</strong></span><span>${esc(otName(k)) || '<span class="muted small">None</span>'}</span><span class="muted small">${esc(modName(k))}</span><span>${esc(wfName(k))}</span><span class="muted small">${esc(nacl ? nacl.name : 'Everyone')}</span><span>${np}${nr ? ` <span class="muted small">(${nr} required)</span>` : ''}</span><span>${n}</span><span class="dc-id" title="GUID: ${esc(k.id)}">${esc(idTag(k.num))}</span><span>${why ? `<button class="db-rm" type="button" disabled title="${why}">Remove</button>` : `<button class="db-rm" type="button" data-db-del="cls:${esc(k.id)}" aria-label="Delete class ${esc(k.name)}" title="Remove this class">Remove</button>`}</span></div>`;
      }).join('') : '<p class="row-hint">No classes match.</p>') + '</div>';
  }
  document.getElementById('dbCQ').addEventListener('input', paintClsList);
  document.getElementById('dbClsAdd').addEventListener('click', () => openDbDlg('cls', null));
  document.getElementById('dbClsList').addEventListener('click', e => { if(e.target.closest('.db-rm')) return; const r = e.target.closest('[data-db-cedit]'); if(r){ const k = CLASSES.find(x => x.id === r.dataset.dbCedit); if(k) openDbDlg('cls', k); } });
  document.getElementById('dbClsList').addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-db-cedit]')){ e.preventDefault(); const k = CLASSES.find(x => x.id === e.target.dataset.dbCedit); if(k) openDbDlg('cls', k); } });
  function paintTargets(){
    const box = document.getElementById('dbTargets'); if(!box) return;
    box.innerHTML = OBJ_TYPES.map(o => { const cls = CLASSES.filter(k => k.ot === o.id); return cls.length ? `<div class="db-tg-ot"><span class="dbt-ico">${DB_ICO.ot}</span><strong>${esc(o.name)}</strong></div>` + cls.map(k => `<div class="db-tgt db-cls${dbPick ? ' droppable' : ''}" data-db-cls="${esc(k.id)}" role="button" tabindex="0"><span class="dbt-ico">${DB_ICO.cls}</span>${esc(k.name)}<span class="muted small" style="margin-left:auto">${propsOf(k.id).length}</span></div>`).join('') : ''; }).join('') || '<p class="row-hint">No classes yet.</p>';
  }
  function paintPropList(){
    try{ if(canStruct() && META.some(f => f.hidden)){ META.filter(f => f.hidden).forEach(f => { CLASSES.filter(k => onClass(f, k.id)).forEach(k => { k.hide = [...new Set((k.hide || []).concat([f.id]))]; }); delete f.hidden; }); saveClasses(); saveMeta(); } }catch(e){}
    try{ if(canStruct() && META.some(f => f.icon)){ META.forEach(f => { delete f.icon; }); saveMeta(); } if(canStruct() && CLASSES.some(k => k.icon)){ CLASSES.forEach(k => { delete k.icon; }); saveClasses(); } if(SH.role === 'admin' && OBJ_TYPES.some(o => o.icon)){ OBJ_TYPES.forEach(o => { delete o.icon; }); saveObjTypes(); } }catch(e){}
    paintTargets();
    const box = document.getElementById('dbPropList'); if(!box) return;
    const q = (document.getElementById('dbPQ').value || '').trim().toLowerCase();
    const used = id => K.items.filter(i => { const v = (i.meta || {})[id]; return v !== undefined && v !== '' && v !== null && !(Array.isArray(v) && !v.length); }).length;
    const detail = f => f.type === 'list' ? 'List: ' + ((vlById(f.vl) || {}).name || 'none') : f.type === 'object' ? 'Class: ' + ((CLASSES.find(k => k.id === f.objCls) || {}).name || 'any') : f.type === 'item' ? 'Items' : '';
    const list = META.filter(f => !q || (f.name || '').toLowerCase().includes(q) || f.id.toLowerCase().includes(q)).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const sysT = {text: 'Text', date: 'Date', number: 'Number', object: 'Object', list: 'Value list', files: 'Files'};
    const sysUsed = f => K.items.filter(i => { const v = i[f.key]; return v !== undefined && v !== '' && v !== null && !(Array.isArray(v) && !v.length); }).length;
    const sysList = SYS_PROPS.map(f => ({...f, where: 'All classes', note: 'System'})).concat(MDC_FIELDS.map(f => ({...f, note: 'Built in'}))).filter(f => !q || f.name.toLowerCase().includes(q));
    const sysRow = f => { const n = sysUsed(f); return `<div class="dc-row db-sysrow" role="row" title="${f.note === 'System' ? 'System property: every object has it, the app fills it in' : 'Built into the metadata card'}. It cannot be edited or deleted."><span><strong>${esc(f.name)}</strong> <span class="db-lock">${esc(f.note)}</span></span><span>${esc(sysT[f.type] || f.type)}</span><span class="muted small">${f.key === 'num' ? '5 digits, automatic' : f.key === 'modified' ? 'Automatic' : f.key === 'status' ? 'Pending, Done' : ''}</span><span>${f.key === 'files' ? ((cl => cl.length ? cl.map(k => `<span class="db-pc">${esc(k.name)}</span>`).join(' ') : '<span class="muted small">No class</span>')(CLASSES.filter(k => otAllowsFiles(OBJ_TYPES.find(o => o.id === k.ot))))) : `<span class="db-pc">${esc(f.where)}</span>`}</span><span>${n} ${n === 1 ? 'object' : 'objects'}</span><span class="dc-id" title="Built in, no running ID">–</span><span><button class="db-rm" type="button" disabled title="${f.note === 'System' ? 'System properties are on every object and cannot be removed' : 'Built into the metadata card, so it cannot be removed'}">Remove</button></span></div>`; };
    box.innerHTML = '<div class="dc-list db-plist" role="table" aria-label="Property definitions"><div class="dc-row dc-head" role="row"><span>Name</span><span>Type</span><span>Details</span><span>On classes</span><span>Used by</span><span>ID</span><span></span></div>'
      + sysList.map(sysRow).join('')
      + (list.length ? list.map(f => { const n = used(f.id), cls = CLASSES.filter(k => onClass(f, k.id)); return `<div class="dc-row${dbPick === f.id ? ' picked' : ''}" role="row" tabindex="0" data-db-pedit="${esc(f.id)}"><span class="db-modname"><span class="dbt-ico">${icoFor('prop', f)}</span><strong>${esc(f.name)}</strong></span><span>${esc(DB_TYPES[f.type] || f.type)}${f.multi ? ' (multi)' : ''}</span><span class="muted small">${esc(detail(f))}</span><span>${cls.length ? cls.map(k => `<span class="db-pc">${esc(k.name)}</span>`).join(' ') : '<span class="muted small">No class</span>'}</span><span>${n} ${n === 1 ? 'object' : 'objects'}</span><span class="dc-id" title="GUID: ${esc(f.id)}">${esc(idTag(f.num))}</span><span class="db-acts2">${Object.values(GID.prop).includes(f.id) || Object.values(NOTE_P).includes(f.id) || BUILTIN_PROPS.has(f.id) ? `<button class="db-rm" type="button" disabled title="The app needs this property, so it cannot be removed">Remove</button>` : `<button class="db-rm" type="button" data-db-del="prop:${esc(f.id)}" aria-label="Delete property ${esc(f.name)}${n ? ' and its values on ' + n + (n === 1 ? ' object' : ' objects') : ''}" title="Remove this property${n ? ' and its values on ' + n + (n === 1 ? ' object' : ' objects') : ''}">Remove</button>`}</span></div>`; }).join('') : '<p class="row-hint">No properties match.</p>') + '</div>';
  }
  document.getElementById('dbPQ').addEventListener('input', paintPropList);
  document.getElementById('dbPropAdd2').addEventListener('click', () => openField(null));
  document.getElementById('dbPropList').addEventListener('click', e => { if(e.target.closest('[data-db-del]') || e.target.closest('[data-db-prop]') || e.target.closest('.db-rm')) return; const r = e.target.closest('[data-db-pedit]'); if(r){ const f = META.find(x => x.id === r.dataset.dbPedit); if(f) openField(f); } });
  document.getElementById('dbPropList').addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-db-pedit]')){ e.preventDefault(); const f = META.find(x => x.id === e.target.dataset.dbPedit); if(f) openField(f); } });
  // Structure: + Property on a class
  let dbPCls = null;
  function openPropPick(kid){
    const k = CLASSES.find(x => x.id === kid); if(!k) return; dbPCls = kid;
    const free = META.filter(f => !onClass(f, kid)).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    document.getElementById('dbPDlgTitle').textContent = 'Add property to ' + k.name;
    document.getElementById('dbPSel').innerHTML = free.length ? free.map(f => `<option value="${esc(f.id)}">${esc(f.name)} (${esc(DB_TYPES[f.type] || f.type)})</option>`).join('') : '<option value="">Every property is already on this class</option>';
    document.getElementById('dbPReq').checked = false; document.getElementById('dbPMsg').textContent = '';
    document.getElementById('dbPDlg').showModal();
  }
  document.getElementById('dbPCancel').addEventListener('click', () => document.getElementById('dbPDlg').close());
  document.getElementById('dbPForm').addEventListener('submit', e => {
    e.preventDefault(); const pid = document.getElementById('dbPSel').value; if(!pid || !dbPCls) return;
    if(document.getElementById('dbPReq').checked){ const k = CLASSES.find(x => x.id === dbPCls); if(k){ k.req = (k.req || []).filter(x => x !== pid).concat([pid]); saveClasses(); } }
    dbOpen.add('cls:' + dbPCls); dbOpenSave(); addPropToClass(pid, dbPCls); document.getElementById('dbPDlg').close();
  });
  // All objects: purge every object (admins only). A backup downloads first.
  document.getElementById('dbPurge').addEventListener('click', () => {
    if(SH.db && SH.role !== 'admin'){ alertLike('Only admins can purge objects.'); return; }
    const nf = K.items.reduce((n, i) => n + (i.files || []).length, 0);
    document.getElementById('purgeWhat').textContent = `This deletes ${K.items.length === 1 ? 'the 1 object' : 'all ' + K.items.length + ' objects'} for everyone in the household${nf ? ', with ' + nf + ' attached ' + (nf === 1 ? 'file' : 'files') : ''}. It cannot be undone.`;
    document.getElementById('purgeWord').value = ''; document.getElementById('purgeMsg').textContent = '';
    document.getElementById('purgeDlg').showModal(); document.getElementById('purgeWord').focus();
  });
  function alertLike(t){ const m = document.getElementById('dbObjs'); if(m) m.insertAdjacentHTML('beforebegin', `<p class="row-hint" style="color:#a63d25">${esc(t)}</p>`); }
  document.getElementById('purgeCancel').addEventListener('click', () => document.getElementById('purgeDlg').close());
  document.getElementById('purgeForm').addEventListener('submit', async e => {
    e.preventDefault();
    if(document.getElementById('purgeWord').value.trim() !== 'PURGE'){ document.getElementById('purgeMsg').textContent = 'Type PURGE in capitals to confirm.'; return; }
    const more = document.getElementById('purgeMore').checked, files = document.getElementById('purgeFiles').checked;
    // backup first: if it is wanted and does not save, stop
    if(document.getElementById('purgeBackup').checked){
      const msg = t => { document.getElementById('purgeMsg').textContent = t; };
      try{
        const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
        if(!dl){ msg('Saving a backup is not available here, so nothing was deleted. Untick "Save a backup file first" to purge without one.'); return; }
        const snap = {app: 'hearthlog-purge-backup', t: new Date().toISOString(), knowledge: {cats: K.cats, items: K.items}, ...(more ? {family: MEM, garage: GAR, avatars: AVS} : {})};
        msg('Saving the backup…');
        await dl.save({filename: 'hearthlog-objects-before-purge-' + new Date().toISOString().slice(0, 10) + '.json', data: new Blob([JSON.stringify(snap, null, 1)], {type: 'application/json'})});
      }catch(err){ msg('The backup was not saved, so nothing was deleted.'); return; }
    }
    const fileIds = files ? K.items.flatMap(i => (i.files || []).map(f => f.id)).filter(Boolean) : [];
    K.items = []; K.numSeq = undefined; save();
    if(more){ MEM = []; saveMem(); GAR = []; saveGar(); AVS = []; saveAvs(); }
    if(fileIds.length && ASSETS){ for(const id of fileIds){ try{ await ASSETS.delete(id); }catch(err){} } }
    document.getElementById('purgeDlg').close();
    try{ obRefresh(); }catch(err){} paintDb();
  });
  // tabs
  document.querySelectorAll('[data-db-tab]').forEach(b => b.addEventListener('click', () => {
    dbTab = b.dataset.dbTab;
    document.querySelectorAll('[data-db-tab]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    document.getElementById('dbSecStructure').hidden = dbTab !== 'structure'; document.getElementById('dbSecNacl').hidden = dbTab !== 'nacl'; document.getElementById('dbSecProps').hidden = dbTab !== 'props'; document.getElementById('dbSecCls').hidden = dbTab !== 'cls'; document.getElementById('dbSecMod').hidden = dbTab !== 'mod'; document.getElementById('dbSecVl').hidden = dbTab !== 'vl'; document.getElementById('dbSecWf').hidden = dbTab !== 'wf'; if(dbTab === 'vl') try{ paintValueLists(); }catch(e){} if(dbTab === 'wf') try{ paintWorkflows(); }catch(e){}
    paintDb();
  }));
  ['dbQ', 'dbFOt', 'dbFCls'].forEach(id => document.getElementById(id).addEventListener(id === 'dbQ' ? 'input' : 'change', paintObjects));
  // All objects is its own Settings item (household admins); the structure itself is shared and changed on the system admin page
  document.getElementById('cat-objects').addEventListener('click', e => { const op = e.target.closest && e.target.closest('[data-db-open]'); if(op) openItem(op.dataset.dbOpen); });
  // drag and drop, with tap-to-assign for touch screens
  const dbPane = document.getElementById('cat-database');
  dbPane.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-db-drag],[data-db-prop]'); if(!c) return; e.dataTransfer.setData('text/plain', c.dataset.dbDrag || c.dataset.dbProp); e.dataTransfer.effectAllowed = 'copy'; dbPane.classList.add('dragging'); });
  dbPane.addEventListener('dragend', () => { dbPane.classList.remove('dragging'); dbPane.querySelectorAll('.db-cls.over').forEach(x => x.classList.remove('over')); });
  dbPane.addEventListener('dragover', e => { const k = e.target.closest && e.target.closest('[data-db-cls]'); if(!k) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; dbPane.querySelectorAll('.db-cls.over').forEach(x => { if(x !== k) x.classList.remove('over'); }); k.classList.add('over'); });
  dbPane.addEventListener('drop', e => { const k = e.target.closest && e.target.closest('[data-db-cls]'); if(!k) return; e.preventDefault(); k.classList.remove('over'); const pid = e.dataTransfer.getData('text/plain'); if(pid) addPropToClass(pid, k.dataset.dbCls); });
  dbPane.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null; if(!t) return;
    const chip = t.closest('[data-db-prop]'); if(chip){ dbPick = dbPick === chip.dataset.dbProp ? null : chip.dataset.dbProp; paintDb(); return; }
    const hd = t.closest('[data-db-hide]'); if(hd){ const [kid, pid] = hd.dataset.dbHide.split('|'), k = CLASSES.find(x => x.id === kid); if(k){ k.hide = (k.hide || []).includes(pid) ? k.hide.filter(x => x !== pid) : (k.hide || []).concat([pid]); if(!k.hide.length) delete k.hide; saveClasses(); paintDb(); try{ render(); }catch(err){} } return; }
    const rq = t.closest('[data-db-req]'); if(rq){ const [kid, pid] = rq.dataset.dbReq.split('|'), k = CLASSES.find(x => x.id === kid); if(k){ k.req = (k.req || []).includes(pid) ? k.req.filter(x => x !== pid) : (k.req || []).concat([pid]); saveClasses(); paintDb(); } return; }
    const rm = t.closest('[data-db-rm]'); if(rm){ const [kid, pid] = rm.dataset.dbRm.split('|'); removePropFromClass(pid, kid); return; }
    if(t.closest('[data-db-del]')) return;
    const tw = t.closest('[data-db-tw]'); if(tw){ const key = tw.dataset.dbTw, def = tw.dataset.def === '1', open = tw.closest('li').getAttribute('aria-expanded') === 'true';
      if(open){ dbOpen.delete(key); if(def) dbOpen.add('x:' + key); } else { dbOpen.add(key); dbOpen.delete('x:' + key); } dbOpenSave(); paintDb(); return; }
    { const row = t.closest('.dbt-row'); if(row && row.parentElement && row.parentElement.matches('[data-db-ot]') && !t.closest('button')){ openDbDlg('ot', OBJ_TYPES.find(o => o.id === row.parentElement.dataset.dbOt)); return; } }
    const ap = t.closest('[data-db-addprop]'); if(ap){ openPropPick(ap.dataset.dbAddprop); return; }
    const ag = t.closest('[data-db-addgrp]'); if(ag){ openDbDlg('grp', null, ag.dataset.dbAddgrp); return; }
    const eg = t.closest('[data-db-editgrp]'); if(eg){ const [oid, gid] = eg.dataset.dbEditgrp.split('|'), o = OBJ_TYPES.find(x => x.id === oid); openDbDlg('grp', o && (o.groups || []).find(g => g.id === gid), oid); return; }
    const ac = t.closest('[data-db-addcls]'); if(ac){ openDbDlg('cls', null, ac.dataset.dbAddcls, ac.dataset.grp); return; }
    const ec = t.closest('[data-db-editcls]'); if(ec){ openDbDlg('cls', CLASSES.find(k => k.id === ec.dataset.dbEditcls)); return; }
    const eo = t.closest('[data-db-editot]'); if(eo){ openDbDlg('ot', OBJ_TYPES.find(o => o.id === eo.dataset.dbEditot)); return; }
    const en = t.closest('[data-db-editnacl]'); if(en){ openDbDlg('nacl', NACLS.find(n => n.id === en.dataset.dbEditnacl)); return; }
    const op = t.closest('[data-db-open]'); if(op){ openItem(op.dataset.dbOpen); return; }
    const card = t.closest('[data-db-cls]'); if(card && dbPick && !t.closest('button')){ const pid = dbPick; dbPick = null; addPropToClass(pid, card.dataset.dbCls); }
  });
  dbPane.addEventListener('change', e => {
    const a = e.target.closest && e.target.closest('[data-db-acl]'); if(!a) return;
    const [nid, who, op] = a.dataset.dbAcl.split('|'), n = NACLS.find(x => x.id === nid); if(!n) return;
    n.entries = n.entries || []; let en = n.entries.find(x => x.who === who); if(!en){ en = {who}; n.entries.push(en); }
    en[op] = a.checked; if(op !== 'read' && a.checked) en.read = true; if(op === 'read' && !a.checked){ en.edit = false; en.del = false; }
    saveNacls(); paintNacls();
  });
  // deletes run after the confirm dialog
  document.addEventListener('click', e => {
    const d = e.target.closest && e.target.closest('[data-db-del]'); if(!d) return;
    const [kind, id] = [d.dataset.dbDel.slice(0, d.dataset.dbDel.indexOf(':')), d.dataset.dbDel.slice(d.dataset.dbDel.indexOf(':') + 1)];
    if(kind === 'ot'){ if(CLASSES.some(k => k.ot === id) || BUILTIN_OT().includes(id)) return; OBJ_TYPES = OBJ_TYPES.filter(o => o.id !== id); saveObjTypes(); }
    if(kind === 'cls'){ if(K.items.some(i => i.cls === id) || Object.values(GID.cls).includes(id)) return; CLASSES = CLASSES.filter(k => k.id !== id); META.forEach(f => { if((f.clsShow || []).includes(id)){ f.clsShow = f.clsShow.filter(x => x !== id); if(!f.clsShow.length) f.clsShow = ['-']; } }); saveClasses(); saveMeta(); }
    if(kind === 'prop'){ if(Object.values(GID.prop).includes(id) || Object.values(NOTE_P).includes(id) || BUILTIN_PROPS.has(id)) return; META = META.filter(f => f.id !== id); let vch = false; K.items.forEach(i => { if(i.meta && i.meta[id] !== undefined){ delete i.meta[id]; vch = true; } }); if(vch) save(); CLASSES.forEach(k => { if(k.req) k.req = k.req.filter(x => x !== id); }); saveMeta(); saveClasses(); }
    if(kind === 'grp'){ const [oid, gid] = id.split('|'), o = OBJ_TYPES.find(x => x.id === oid); if(o && !CLASSES.some(k => k.group === gid)){ o.groups = (o.groups || []).filter(g => g.id !== gid); saveObjTypes(); } }
    if(kind === 'nacl'){ NACLS = NACLS.filter(n => n.id !== id); CLASSES.forEach(k => { if(k.nacl === id) delete k.nacl; }); saveNacls(); saveClasses(); }
    paintDb(); try{ paintMetaSettings(); paintClasses(); render(); }catch(err){}
  });
  // the small dialog for object types, classes and NACLs
  const dbDlg = document.getElementById('dbDlg'); let dbKind = 'cls';
  let dbGrpOt = null;
  function openDbDlg(kind, x, otId, grpId){
    dbKind = kind; dbEdit = x || null; dbGrpOt = otId || null;
    const word = {cls: 'class', ot: 'object type', nacl: 'NACL', grp: 'class group'}[kind];
    document.getElementById('dbDlgTitle').textContent = (x ? 'Edit ' : 'New ') + word;
    document.getElementById('dbName').value = x ? x.name : '';
    document.getElementById('dbOtWrap').hidden = kind !== 'cls'; document.getElementById('dbNaclWrap').hidden = kind !== 'cls';
    document.getElementById('dbOt').required = kind === 'cls';
    if(kind === 'cls'){
      document.getElementById('dbOt').innerHTML = '<option value="">Choose an object type</option>' + OBJ_TYPES.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('');
      document.getElementById('dbOt').value = x ? (OBJ_TYPES.some(o => o.id === x.ot) ? x.ot : '') : (otId || '');
      document.getElementById('dbNacl').innerHTML = '<option value="">None (everyone)</option>' + NACLS.map(n => `<option value="${esc(n.id)}">${esc(n.name)}</option>`).join('');
      document.getElementById('dbNacl').value = x && x.nacl ? x.nacl : '';
      const fillGrp = () => { const o = OBJ_TYPES.find(y => y.id === document.getElementById('dbOt').value), gs = (o && o.groups) || [], cur = document.getElementById('dbGrp').value;
        document.getElementById('dbGrp').innerHTML = '<option value="">No group</option>' + gs.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join(''); document.getElementById('dbGrp').value = gs.some(g => g.id === cur) ? cur : ''; };
      document.getElementById('dbOt').onchange = fillGrp; fillGrp();
      document.getElementById('dbGrp').value = x ? (x.group || '') : (grpId || ''); if(document.getElementById('dbGrp').value !== (x ? (x.group || '') : (grpId || ''))) document.getElementById('dbGrp').value = '';
    }
    document.getElementById('dbGrpWrap').hidden = true;
    document.getElementById('dbModWrap').hidden = kind !== 'cls'; document.getElementById('dbWfWrap').hidden = kind !== 'cls'; document.getElementById('dbCatWrap').hidden = kind !== 'cls' || STRUCT_ONLY;
    if(kind === 'cls'){ let fc = []; try{ fc = flatCats(); }catch(e){} const cs = document.getElementById('dbCat'); cs.innerHTML = '<option value="">None (Unfiled)</option>' + fc.map(x => { const c = x.c || x.cat || x, d = x.depth || x.d || 0; return `<option value="${esc(c.id)}">${'\u00a0\u00a0'.repeat(d)}${esc(c.name)}</option>`; }).join(''); cs.value = x && x.cat && K.cats.some(c => c.id === x.cat) ? x.cat : ''; }
    document.getElementById('dbFilesWrap').hidden = kind !== 'ot';
    if(kind === 'ot'){ const on = otAllowsFiles(x || {}); document.getElementById('dbFilesYes').checked = on; document.getElementById('dbFilesNo').checked = !on; }
    if(kind === 'cls'){ let wfs = []; try{ wfs = WFLOWS; }catch(e){} document.getElementById('dbWf').innerHTML = wfs.map(w => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join(''); document.getElementById('dbWf').value = x && x.wf && wfs.some(w => w.id === x.wf) ? x.wf : (wfs[0] ? wfs[0].id : ''); }
    if(kind === 'cls'){ const mods = modList(); document.getElementById('dbMod').innerHTML = '<option value="">No module</option>' + mods.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('') + (x && x.module && !mods.some(m => m.id === x.module) ? `<option value="${esc(x.module)}">${esc(x.moduleName || 'Missing module')}</option>` : ''); document.getElementById('dbMod').value = x && x.module ? x.module : ''; }
    document.getElementById('dbMsg').textContent = kind === 'cls' ? 'Every class belongs to one object type.' : '';
    { const il = document.getElementById('dbIdLine'); il.hidden = !(x && (kind === 'cls' || kind === 'ot')); il.innerHTML = x ? `ID: ${esc(idTag(x.num) || 'Given on save')} <span class="muted small">· GUID: <code class="guid">${esc(x.id)}</code></span>` : ''; }
    dbDlg.showModal(); document.getElementById('dbName').focus();
  }
  document.getElementById('dbCancel').addEventListener('click', () => dbDlg.close());
  document.getElementById('dbForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('dbName').value.trim(); if(!name) return;
    if(dbKind === 'ot'){ const files = document.getElementById('dbFilesYes').checked; if(dbEdit){ dbEdit.name = name; dbEdit.files = files; } else OBJ_TYPES.push({id: guid(), name, files}); saveObjTypes(); try{ if(itDlg.open) paintFiles(); }catch(err){} }
    if(dbKind === 'grp'){ const o = OBJ_TYPES.find(x => x.id === dbGrpOt); if(o){ if(dbEdit) dbEdit.name = name; else o.groups = (o.groups || []).concat([{id: guid(), name}]); dbOpen.add('ot:' + o.id); dbOpenSave(); saveObjTypes(); } }
    if(dbKind === 'nacl'){ if(dbEdit) dbEdit.name = name; else NACLS.push({id: guid(), name, entries: [{who: 'everyone', read: true, edit: true, del: true}]}); saveNacls(); }
    if(dbKind === 'cls'){
      const ot = document.getElementById('dbOt').value, nacl = document.getElementById('dbNacl').value;
      if(!ot){ document.getElementById('dbMsg').textContent = 'Pick an object type: every class needs one.'; return; }
      const grp = document.getElementById('dbGrp').value, mod = document.getElementById('dbMod').value, modN = (modList().find(m => m.id === mod) || {}).name;
      const wf = document.getElementById('dbWf').value;
      const kcat = document.getElementById('dbCat').value;
      const setMod = k => { if(wf) k.wf = wf; if(STRUCT_ONLY){} else if(kcat){ k.cat = kcat; delete k.catNone; } else { delete k.cat; k.catNone = true; } if(mod){ k.module = mod; if(modN) k.moduleName = modN; } else { delete k.module; delete k.moduleName; } };
      if(dbEdit){ dbEdit.name = name; dbEdit.ot = ot; if(nacl) dbEdit.nacl = nacl; else delete dbEdit.nacl; if(grp) dbEdit.group = grp; else delete dbEdit.group; setMod(dbEdit); }
      else{ const k = {id: guid(), name, ot}; if(nacl) k.nacl = nacl; if(grp) k.group = grp; setMod(k); if(grp) dbOpen.add('grp:' + grp); dbOpen.add('ot:' + ot); dbOpenSave(); try{ const w = WFLOWS[0]; if(w && !k.wf) k.wf = w.id; }catch(err){} CLASSES.push(k); }
      saveClasses();
    }
    dbDlg.close(); paintDb(); try{ paintMetaSettings(); paintClasses(); render(); }catch(err){}
  });
  document.getElementById('dbOtAdd').addEventListener('click', () => openDbDlg('ot', null));
  document.getElementById('dbNaclAdd').addEventListener('click', () => openDbDlg('nacl', null));
  document.getElementById('mfDlg').addEventListener('close', () => { try{ paintDb(); }catch(e){} });
  document.querySelectorAll('[data-cat="database"]').forEach(b => b.addEventListener('click', () => paintDb()));
  // mdc: pick a class on an object that has none, and its properties appear; required properties are marked and checked
  document.getElementById('itClass').addEventListener('change', () => { if(!itEditing) return; const tmp = {...itEditing, cls: document.getElementById('itClass').value}; fillFields(itFields, tmp); markReq(tmp); });
  function markReq(it){
    const k = CLASSES.find(x => x.id === it.cls), req = (k && k.req) || [];
    itFields.querySelectorAll('[data-mf],[data-mf-multi]').forEach(el => { const id = el.dataset.mf || el.dataset.mfMulti, lab = el.closest('.field') || el; const r = req.includes(id); lab.classList.toggle('mdc-req', r); });
  }
  function missingReq(it){
    const k = CLASSES.find(x => x.id === document.getElementById('itClass').value || x.id === it.cls), req = (k && k.req) || [];
    return req.filter(id => { const el = itFields.querySelector(`[data-mf="${id}"]`), ms = itFields.querySelector(`[data-mf-multi="${id}"]`);
      if(ms) return !ms.querySelector('input:checked'); if(!el) return false; if(el.type === 'checkbox') return false; return !String(el.value || '').trim(); })
      .map(id => (META.find(f => f.id === id) || {}).name).filter(Boolean);
  }
  function applyAcl(it){
    const ro = !canDo(it, 'edit');
    itDlg.querySelectorAll('#itemForm input, #itemForm select, #itemForm textarea').forEach(el => { if(el.id !== 'itClass') el.disabled = ro; });
    const sb = itDlg.querySelector('#itemForm button[type=submit]'); if(sb) sb.hidden = ro;
    let n = document.getElementById('itAclNote'); if(!n){ n = document.createElement('p'); n.id = 'itAclNote'; n.className = 'dlg-hint'; itDlg.querySelector('.dlg-foot').before(n); }
    n.textContent = ro ? 'Read only: the NACL on this class does not let you edit it.' : '';
  }
  // Settings > Metadata: add, edit and remove the fields
  const mfDlg = document.getElementById('mfDlg'), mfType = document.getElementById('mfType'), mfCat = document.getElementById('mfCat');
  let mfEditing = null;
  const srcName = f => f.cat ? ((K.cats.find(c => c.id === f.cat) || {}).name || '(missing category)') : 'the category called Persons';
  let sysOpen = false, othOpen = false;
  document.getElementById('mfList').addEventListener('click', e => { if(e.target.closest('[data-sys-toggle]')){ sysOpen = !sysOpen; paintMetaSettings(); } if(e.target.closest('[data-oth-toggle]')){ othOpen = !othOpen; paintMetaSettings(); } });
  // Properties found in the app that are not in the Properties list: item fields, family member fields, garage fields, and saved values whose property is gone
  const OTH_LABEL = {category: 'Category', cls: 'Class', userId: 'Linked user', created: 'Date created', createdBy: 'Created by', state: 'Workflow state', role: 'Role', color: 'Colour', birthday: 'Birthday', notes: 'Notes', pic: 'Picture', height: 'Height (cm)', weight: 'Weight (kg)', hist: 'Weight history', personId: 'Linked person', kind: 'Kind', type: 'Type', owner: 'Owner', due: 'Due date'};
  function otherProps(){
    const out = [], seen = {};
    const add = (group, key, sample) => { const k = group + '|' + key; if(seen[k]) return; seen[k] = 1; const t = typeof sample === 'number' ? 'Number' : Array.isArray(sample) ? 'List' : typeof sample === 'boolean' ? 'Yes / no' : /^\d{4}-\d\d-\d\d$/.test(String(sample || '')) ? 'Date' : 'Text'; out.push({group, key, name: OTH_LABEL[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()), type: t, n: 0}); };
    const scan = (group, list, skip) => { (list || []).forEach(o => { Object.keys(o || {}).forEach(k => { if(skip.includes(k)) return; add(group, k, o[k]); const r = out.find(x => x.group === group && x.key === k); if(r && o[k] !== '' && o[k] != null) r.n++; }); }); };
    try{ scan('Item fields', K.items, ['id', 'name', 'meta', 'created', 'createdBy']); }catch(e){}
    try{ scan('Family member fields', typeof MEM !== 'undefined' ? MEM : [], ['id']); }catch(e){}
    try{ scan('Garage fields', typeof GAR !== 'undefined' ? GAR : [], ['id', 't']); }catch(e){}
    try{
      const known = new Set(META.map(f => f.id).concat([REL_PROP.id]));
      K.items.forEach(it => Object.keys(it.meta || {}).forEach(k => { if(known.has(k) || k.indexOf('sys-') === 0) return; const key = 'Saved values, property removed|' + k; if(!seen[key]){ seen[key] = 1; out.push({group: 'Saved values, property removed', key: k, name: k.length > 14 ? k.slice(0, 8) + '…' : k, type: 'Text', n: 0}); } const r = out.find(x => x.group === 'Saved values, property removed' && x.key === k); if(r) r.n++; }));
    }catch(e){}
    const have = new Set(META.map(f => (f.name || '').trim().toLowerCase()));
    return out.filter(r => r.group.indexOf('Saved values') === 0 || !have.has(r.name.toLowerCase()));
  }
  function paintMetaSettings(){
    const showText = f => {
      const names = (f.clsShow || []).map(id => (CLASSES.find(k => k.id === id) || {}).name).filter(Boolean);
      return names.length ? names.join(', ') : (f.clsShow || []).length ? 'No classes yet' : 'All classes';
    };
    const typeText = f => f.type === 'object' ? 'One ' + ((CLASSES.find(k => k.id === f.objCls) || {}).name || 'object') + ' object' : f.type === 'item' ? (f.multi ? 'Several items from ' : 'One item from ') + srcName(f) : f.type === 'list' ? (f.multi ? 'Several values from ' : 'One value from ') + vlName(f.vl) : f.type === 'number' ? 'Number' : f.type === 'date' ? 'Date' : f.type === 'check' ? 'Check box' : 'Text';
    const head = '<div class="mf-row mf-head"><span>Property</span><span>Type</span><span>Shown on</span><span></span></div>';
    const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" width="14" height="14" style="vertical-align:-2px;margin-right:6px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const sysRows = !sysOpen ? '' : SYS_PROPS.map(f => `<div class="mf-row" data-sys="${f.id}" title="System property: it exists on every object and cannot be edited or deleted" style="opacity:.85"><span><strong>${esc(f.name)}</strong> <span class="muted" role="img" aria-label="System property, cannot be deleted" style="color:#5a6b62">${LOCK}</span></span><span class="muted">${esc(typeText(f))}</span><span>All classes</span><span></span></div>`).join('');
    const sysHead = `<button type="button" class="mf-row" data-sys-toggle="1" aria-expanded="${sysOpen}" style="width:100%;text-align:left;background:none;border:0;cursor:pointer;font:inherit"><span><strong>${sysOpen ? '▾' : '▸'} System properties</strong> <span class="muted">${LOCK}(${SYS_PROPS.length}, cannot be deleted)</span></span><span></span><span></span><span></span></button>`;
    const oth = otherProps();
    const othRows = !othOpen ? '' : oth.map(f => `<div class="mf-row" title="Found in the app, not in the Properties list. Read-only." style="opacity:.85"><span><strong>${esc(f.name)}</strong> <span class="muted">${LOCK}</span></span><span class="muted">${esc(f.type)}</span><span>${esc(f.group)} (${f.n} used)</span><span></span></div>`).join('');
    const orphN = oth.filter(f => f.group === 'Saved values, property removed').length;
    const orphBtn = othOpen && orphN ? `<div class="mf-row"><span class="muted">${orphN} unnamed ${orphN === 1 ? 'property has' : 'properties have'} values on items but no definition.</span><span></span><span></span><button class="nb" type="button" id="orphClean" aria-label="Delete unnamed properties">Delete unnamed</button></div>` : '';
    const othHead = oth.length ? `<button type="button" class="mf-row" data-oth-toggle="1" aria-expanded="${othOpen}" style="width:100%;text-align:left;background:none;border:0;cursor:pointer;font:inherit"><span><strong>${othOpen ? '▾' : '▸'} Other properties found</strong> <span class="muted">${LOCK}(${oth.length}, read-only)</span></span><span></span><span></span><span></span></button>` : '';
    document.getElementById('mfList').innerHTML = head + sysHead + sysRows + othHead + orphBtn + othRows + (META.length ? META.map(f => `<div class="mf-row clickable" data-mf-edit="${f.id}" tabindex="0" role="button">
      <span><strong>${esc(f.name)}</strong></span><span class="muted">${esc(typeText(f))}</span><span>${esc(showText(f))}</span>
      <button class="icon item-edit" type="button" tabindex="-1" aria-label="Edit ${esc(f.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>
    </div>`).join('') : '');
  }
  function openField(f){
    mfEditing = f || null;
    document.getElementById('mfGuidWrap').hidden = !f; document.getElementById('mfGuid').textContent = f ? f.id : ''; document.getElementById('mfNum').textContent = f ? (idTag(f.num) || 'given on save') : '';
    document.getElementById('mfDlgTitle').textContent = f ? 'Edit property' : 'Add property';
    document.getElementById('mfName').value = f ? f.name : '';
    const legacy = mfType.querySelector('option[value="item"]'); if(legacy) legacy.remove();
    if(f && f.type === 'item'){ const o = document.createElement('option'); o.value = 'item'; o.textContent = 'Item from a category (older type)'; mfType.appendChild(o); }
    mfType.value = f ? (f.type === 'object' ? 'list' : f.type) : 'text';
    document.getElementById('mfSrc').value = f && f.type === 'object' ? 'object' : 'list';
    document.getElementById('mfObjCls').innerHTML = CLASSES.slice().sort(byName).map(k => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('');
    document.getElementById('mfObjCls').value = f && f.objCls && CLASSES.some(k => k.id === f.objCls) ? f.objCls : GID.cls.person;
    document.getElementById('mfObjWrap').hidden = mfType.value !== 'object';
    mfCat.innerHTML = '<option value="">The category called Persons</option>' + flatCats().map(({c, depth}) => `<option value="${c.id}">${' '.repeat(depth * 2)}${esc(c.name)}</option>`).join('');
    mfCat.value = f && f.cat ? f.cat : '';
    document.getElementById('mfMulti').checked = !!(f && f.multi);
    const cats = flatCats();
    { const ids = f ? (f.clsShow || []).filter(x => x !== '-') : [], names = f && !(f.clsShow || []).length ? ['All classes'] : CLASSES.filter(k => ids.includes(k.id)).map(k => k.name).sort();
      document.getElementById('mfShow').innerHTML = names.length ? names.map(n => `<span class="mf-tag">${esc(n)}</span>`).join(' ') : 'No classes use this property yet.'; }
    document.getElementById('mfCatWrap').hidden = mfType.value !== 'item'; document.getElementById('mfMultiWrap').hidden = mfType.value !== 'item';
    document.getElementById('mfDef').value = f && f.def ? f.def : ''; document.getElementById('mfDefWrap').hidden = mfType.value !== 'date';
    document.getElementById('mfDelete').hidden = !f;
    mfSyncVl();
    mfDlg.showModal(); lockDlg(mfDlg);
    document.getElementById('mfName').focus();
  }
  document.getElementById('mfSrc').addEventListener('change', () => mfSyncVl());
  mfType.addEventListener('change', () => { setTimeout(mfSyncVl, 0); document.getElementById('mfObjWrap').hidden = mfType.value !== 'object'; document.getElementById('mfCatWrap').hidden = mfType.value !== 'item'; document.getElementById('mfMultiWrap').hidden = mfType.value !== 'item'; document.getElementById('mfDefWrap').hidden = mfType.value !== 'date'; });
  mfDlg.addEventListener('click', e => { const d = e.target.closest('input[type=date]'); if(d && d.showPicker){ try{ d.showPicker(); }catch(err){} } });

  // Settings > Metadata > Delete unused: document types, classes and properties that no item uses
  document.getElementById('cleanUnused').addEventListener('click', () => {
    const used = new Set(), usedCls = new Set(), usedVal = new Set();
    K.items.forEach(it => { if(it.cls) usedCls.add(it.cls); Object.keys(it.meta || {}).forEach(k => { const v = it.meta[k]; if(v !== '' && v != null && !(Array.isArray(v) && !v.length) && v !== false) used.add(k); [].concat(v).forEach(x => { if(typeof x === 'string') usedVal.add(x); }); }); });
    const keepProp = new Set(Object.values(GID.prop).concat([REL_PROP.id]));
    const keepCls = new Set(Object.values(GID.cls));
    const before = {p: META.length, c: CLASSES.length, v: 0};
    // properties
    const goneP = META.filter(f => !keepProp.has(f.id) && !used.has(f.id)).map(f => f.id);
    META = META.filter(f => !goneP.includes(f.id));
    // classes
    const goneC = CLASSES.filter(k => !keepCls.has(k.id) && !usedCls.has(k.id)).map(k => k.id);
    CLASSES = CLASSES.filter(k => !goneC.includes(k.id));
    META.forEach(f => { if(f.clsShow){ const c = f.clsShow.filter(id => id === '-' || !goneC.includes(id)); f.clsShow = c.length ? c : CLASSES.map(k => k.id); } });
    // document types: values of the Document type list that no item uses
    const dt = META.find(f => f.id === GID.prop.doctype), dl = dt && dt.type === 'list' ? vlById(dt.vl) : null; let goneV = 0;
    if(dl){ const keep = (dl.items || []).filter(v => usedVal.has(v.id)); goneV = (dl.items || []).length - keep.length; dl.items = keep; }
    saveMeta(); saveClasses(); saveVL(); try{ paintMetaSettings(); paintClasses(); paintValueLists(); render(); }catch(e){}
    document.getElementById('cleanNote').textContent = `Deleted ${goneP.length} unused ${goneP.length === 1 ? 'property' : 'properties'}, ${goneC.length} unused ${goneC.length === 1 ? 'class' : 'classes'} and ${goneV} unused document ${goneV === 1 ? 'type' : 'types'}.`;
  });
  document.getElementById('mfAdd').addEventListener('click', () => openField(null));
  // Delete the saved values of properties that no longer exist (the unnamed rows). A copy is kept on this device in case it is needed.
  document.getElementById('mfList').addEventListener('click', e => {
    if(!e.target.closest('#orphClean')) return;
    const known = new Set(META.map(f => f.id).concat([REL_PROP.id])), backup = {};
    K.items.forEach(it => Object.keys(it.meta || {}).forEach(k => { if(known.has(k) || k.indexOf('sys-') === 0) return; (backup[it.id] = backup[it.id] || {})[k] = it.meta[k]; delete it.meta[k]; }));
    try{ localStorage.setItem('hearthbook-removed-values-v1', JSON.stringify({t: Date.now(), values: backup})); }catch(err){}
    save(); paintMetaSettings(); render();
  });
  document.getElementById('mfList').addEventListener('click', e => {
    const b = e.target.closest('[data-mf-edit]'); if(!b) return;
    const f = META.find(x => x.id === b.dataset.mfEdit); if(f) openField(f);
  });
  document.getElementById('mfList').addEventListener('keydown', e => {
    if(e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('[data-mf-edit]'); if(!b) return; e.preventDefault();
    const f = META.find(x => x.id === b.dataset.mfEdit); if(f) openField(f);
  });
  document.getElementById('mfCancel').addEventListener('click', () => mfDlg.close());
  document.getElementById('mfDelete').addEventListener('click', () => {
    if(mfEditing){ META = META.filter(x => x.id !== mfEditing.id); saveMeta(); paintMetaSettings(); render(); }
    mfDlg.close();
  });
  document.getElementById('mfForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('mfName').value.trim(); if(!name) return;
    const vals = {name, type: mfEff(), objCls: mfEff() === 'object' ? document.getElementById('mfObjCls').value : undefined, cat: mfEff() === 'item' ? mfCat.value : '', multi: (mfEff() === 'item' || mfEff() === 'list') && document.getElementById('mfMulti').checked, vl: mfEff() === 'list' ? document.getElementById('mfVl').value : undefined, def: mfEff() === 'date' ? document.getElementById('mfDef').value : ''};
    if(!mfEditing) vals.clsShow = ['-'];
    if(mfEditing){ Object.assign(mfEditing, vals); delete mfEditing.show; delete mfEditing.cls; } else META.push({id: guid(), ...vals});
    saveMeta(); paintMetaSettings(); render(); mfDlg.close();
  });
  paintMetaSettings(); paintValueLists();

  // Settings > Metadata > Workflows: a workflow is a named set of states; every class has one
  const WF_KEY = 'hearthbook-workflows-v1', WF_DEFAULT = '3b6a0e9c-5d1f-4c7e-9a52-7f1d2c8b4e10';
  let WFLOWS = [];
  try{ const w = JSON.parse(localStorage.getItem(WF_KEY) || 'null'); if(Array.isArray(w)) WFLOWS = w; }catch(e){}
  if(!WFLOWS.length) WFLOWS = [{id: WF_DEFAULT, name: 'Default', states: ['New', 'Active', 'Done'].map((n, i) => ({id: '7a1c0000-0000-4000-8000-00000000000' + (i + 1), name: n}))}];
  const saveWF = () => { try{ localStorage.setItem(WF_KEY, JSON.stringify(WFLOWS)); }catch(e){} dbPush('workflows', WFLOWS); };
  const wfById = id => WFLOWS.find(w => w.id === id);
  // every class must have a workflow: classes without one get the first workflow
  function ensureClassWf(){ let ch = false; CLASSES.forEach(k => { if(!k.wf || !wfById(k.wf)){ k.wf = (WFLOWS[0] || {}).id; ch = true; } }); return ch; }
  let wfEditing = null, wfDraft = [];
  function paintWorkflows(){
    const box = document.getElementById('wfList'); if(!box) return;
    const head = '<div class="mf-row mf-head"><span>Workflow</span><span>States</span><span>Used by</span><span></span></div>';
    box.innerHTML = WFLOWS.length ? head + WFLOWS.map(w => {
      const st = w.states || [], used = CLASSES.filter(k => k.wf === w.id).map(k => k.name);
      return `<div class="mf-row clickable" data-wf-edit="${esc(w.id)}" tabindex="0" role="button"><span><strong>${esc(w.name)}</strong></span><span class="muted">${esc(st.map(x => x.name).join(' → ') || 'No states')}</span><span>${esc(used.join(', ') || 'No classes')}</span><button class="icon item-edit" type="button" tabindex="-1" aria-label="Edit ${esc(w.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button></div>`;
    }).join('') : '<p class="row-hint">No workflows. Use + to add one.</p>';
  }
  if(!document.getElementById('wfCss')){ const st = document.createElement('style'); st.id = 'wfCss'; st.textContent = '#wfDlg{width:min(94vw,820px);max-width:none}.wf-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:start}@media(max-width:640px){.wf-cols{grid-template-columns:1fr}}.wf-right{border-radius:18px;background:linear-gradient(135deg,rgba(251,227,211,.55),rgba(211,229,241,.55));padding:16px;min-height:200px}.wf-flow{display:flex;flex-direction:column;align-items:center;margin-top:8px}.wf-title{font-weight:700;margin-bottom:6px;overflow-wrap:anywhere;text-align:center}.wf-start{width:18px;height:18px;border-radius:50%;background:#33704f}.wf-arrow{width:2px;height:22px;background:#7da07a;position:relative;margin:2px 0}.wf-arrow:after{content:\'\';position:absolute;left:-4px;bottom:-1px;border:5px solid transparent;border-top:7px solid #7da07a;border-bottom:0}.wf-node{min-width:140px;max-width:100%;padding:9px 18px;border-radius:999px;background:#fff;border:1.5px solid #7da07a;text-align:center;overflow-wrap:anywhere;box-shadow:0 2px 8px rgba(40,70,55,.12)}.wf-node small{display:block;color:#5a6b62;font-size:11px;letter-spacing:.05em}.wf-node.end{border-width:3px;border-style:double}'; document.head.appendChild(st); }
  function paintWfViz(){
    const nm = document.getElementById('wfName').value.trim() || 'New workflow', sts = wfDraft.filter(x => String(x.name || '').trim());
    const box = document.getElementById('wfViz');
    box.innerHTML = `<div class="wf-flow" id="wfFlow" style="position:relative;padding-right:60px"><div class="wf-title">${esc(nm)}</div><div class="wf-start" title="Start"></div>` + (sts.length ? sts.map((x, i) => `<div class="wf-arrow"></div><div class="wf-node${i === sts.length - 1 && sts.length > 1 ? ' end' : ''}" data-wf-node="${esc(x.id)}"><small>${i === 0 ? 'START' : i === sts.length - 1 ? 'END' : 'STATE ' + (i + 1)}</small>${esc(x.name)}</div>`).join('') : '<div class="muted small" style="margin-top:10px">Add states to see the flow.</div>') + '</div>';
    // extra arrows (for example back to an earlier state) are drawn as curves on the right
    const flow = document.getElementById('wfFlow'), fr = flow.getBoundingClientRect();
    if(!fr.width) return;
    const pos = id => { const el = flow.querySelector(`[data-wf-node="${CSS.escape(id)}"]`); if(!el) return null; const r = el.getBoundingClientRect(); return {x: r.right - fr.left, y: r.top + r.height / 2 - fr.top}; };
    let paths = '', k = 0;
    sts.forEach(x => (x.to || []).forEach(id => { const a = pos(x.id), b = pos(id); if(!a || !b || x.id === id) return; const hop = Math.abs(a.y - b.y), d = 34 + Math.min(hop / 6, 40) + (k++ % 3) * 10; paths += `<path d="M${a.x} ${a.y} C${a.x + d} ${a.y}, ${b.x + d} ${b.y}, ${b.x + 3} ${b.y}" fill="none" stroke="#a2573f" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#wfHead)"/>`; }));
    if(paths) flow.insertAdjacentHTML('beforeend', `<svg width="${fr.width}" height="${fr.height}" style="position:absolute;left:0;top:0;pointer-events:none;overflow:visible" aria-hidden="true"><defs><marker id="wfHead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#a2573f"/></marker></defs>${paths}</svg>`);
  }
  document.getElementById('wfName').addEventListener('input', () => paintWfViz());
  function paintWfDraft(){
    const nameOf = id => ((wfDraft.find(x => x.id === id) || {}).name || '').trim() || '(unnamed)';
    document.getElementById('wfItems').innerHTML = wfDraft.length ? wfDraft.map((x, n) => {
      const to = (x.to || []).filter(id => wfDraft.some(y => y.id === id));
      const nextId = (wfDraft[n + 1] || {}).id;
      const opts = wfDraft.filter(y => y.id !== x.id && y.id !== nextId && !to.includes(y.id));
      return `<li style="flex-wrap:wrap"><input class="txt" type="text" maxlength="40" value="${esc(x.name)}" data-wf-name="${n}" aria-label="State ${n + 1}"><button class="icon item-del" type="button" data-wf-rm="${n}" aria-label="Remove state ${esc(x.name)}">&times;</button>
        ${wfDraft.length > 1 && (to.length || opts.length) ? `<div style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:2px 0 6px 6px;font-size:13px"><span class="muted">Also goes to:</span>${to.map(id => `<span class="mf-tag" style="margin:0">${esc(nameOf(id))} <button type="button" class="wf-untag" data-wf-untag="${n}" data-to="${esc(id)}" aria-label="Stop arrow to ${esc(nameOf(id))}" style="border:0;background:none;cursor:pointer;color:inherit;padding:0 0 0 4px">&times;</button></span>`).join('')}${opts.length ? `<select class="txt" data-wf-addto="${n}" aria-label="Add an arrow from ${esc(x.name)}" style="width:auto;padding:2px 10px;font-size:13px"><option value="">+ Add arrow to…</option>${opts.map(y => `<option value="${esc(y.id)}">${esc(y.name)}</option>`).join('')}</select>` : ''}</div>` : ''}</li>`;
    }).join('') : '<li class="muted small">No states yet.</li>';
    lockDlg(document.getElementById('wfDlg')); paintWfViz();
  }
  function openWorkflow(w){
    wfEditing = w || null;
    wfDraft = w ? (w.states || []).map(x => ({id: x.id, name: x.name, to: (x.to || []).slice()})) : [];
    document.getElementById('wfGuidWrap').hidden = !w; document.getElementById('wfGuid').textContent = w ? w.id : '';
    document.getElementById('wfDlgTitle').textContent = w ? 'Edit workflow' : 'Add workflow';
    document.getElementById('wfName').value = w ? w.name : '';
    document.getElementById('wfNew').value = ''; document.getElementById('wfErr').hidden = true;
    document.getElementById('wfDelete').hidden = !w;
    paintWfDraft();
    document.getElementById('wfDlg').showModal(); lockDlg(document.getElementById('wfDlg')); paintWfViz();
    document.getElementById('wfName').focus();
  }
  function wfAddState(){ const i = document.getElementById('wfNew'), v = i.value.trim(); if(!v) return; wfDraft.push({id: guid(), name: v}); i.value = ''; paintWfDraft(); i.focus(); }
  document.getElementById('wfAdd').addEventListener('click', () => openWorkflow(null));
  document.getElementById('wfList').addEventListener('click', e => { const b = e.target.closest('[data-wf-edit]'); if(b){ const w = wfById(b.dataset.wfEdit); if(w) openWorkflow(w); } });
  document.getElementById('wfList').addEventListener('keydown', e => { if(e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('[data-wf-edit]'); if(!b) return; e.preventDefault(); const w = wfById(b.dataset.wfEdit); if(w) openWorkflow(w); });
  document.getElementById('wfNewAdd').addEventListener('click', wfAddState);
  document.getElementById('wfNew').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); wfAddState(); } });
  document.getElementById('wfItems').addEventListener('input', e => { const i = e.target.closest('[data-wf-name]'); if(i && wfDraft[+i.dataset.wfName]) wfDraft[+i.dataset.wfName].name = i.value; });
  document.getElementById('wfItems').addEventListener('click', e => {
    const u = e.target.closest('[data-wf-untag]'); if(u){ const st = wfDraft[+u.dataset.wfUntag]; if(st) st.to = (st.to || []).filter(id => id !== u.dataset.to); paintWfDraft(); return; }
    const b = e.target.closest('[data-wf-rm]'); if(!b || b.disabled) return; const gone = wfDraft.splice(+b.dataset.wfRm, 1)[0]; wfDraft.forEach(x => { x.to = (x.to || []).filter(id => !gone || id !== gone.id); }); paintWfDraft(); });
  document.getElementById('wfItems').addEventListener('change', e => { const sel = e.target.closest('[data-wf-addto]'); if(!sel || !sel.value) return; const st = wfDraft[+sel.dataset.wfAddto]; if(st){ st.to = (st.to || []).concat([sel.value]); } paintWfDraft(); });
  document.getElementById('wfCancel').addEventListener('click', () => document.getElementById('wfDlg').close());
  document.getElementById('wfDelete').addEventListener('click', () => {
    if(!wfEditing) return;
    const used = CLASSES.filter(k => k.wf === wfEditing.id).length, err = document.getElementById('wfErr');
    if(used){ err.textContent = 'This workflow is used by ' + used + (used === 1 ? ' class' : ' classes') + '. Give those classes another workflow first.'; err.hidden = false; return; }
    if(WFLOWS.length <= 1){ err.textContent = 'There must be at least one workflow.'; err.hidden = false; return; }
    WFLOWS = WFLOWS.filter(x => x.id !== wfEditing.id); saveWF(); paintWorkflows(); document.getElementById('wfDlg').close();
  });
  document.getElementById('wfForm').addEventListener('submit', e => e.preventDefault());
  document.querySelector('#wfDlg [type=submit]').addEventListener('click', e => {
    e.preventDefault();
    const err = document.getElementById('wfErr'); err.hidden = true;
    const name = document.getElementById('wfName').value.trim();
    if(!name){ err.textContent = 'Give the workflow a name.'; err.hidden = false; return; }
    const pending = document.getElementById('wfNew').value.trim(); if(pending) wfDraft.push({id: guid(), name: pending});
    const okIds = new Set(wfDraft.filter(x => String(x.name || '').trim()).map(x => x.id));
    const states = wfDraft.map(x => ({id: x.id, name: String(x.name || '').trim(), ...((x.to || []).filter(id => okIds.has(id) && id !== x.id).length ? {to: x.to.filter(id => okIds.has(id) && id !== x.id)} : {})})).filter(x => x.name);
    if(wfEditing){ wfEditing.name = name; wfEditing.states = states; } else WFLOWS.push({id: guid(), name, states});
    document.getElementById('wfDlg').close(); saveWF(); paintWorkflows();
  });
  if(ensureClassWf()) saveClasses();
  paintWorkflows();

  // Settings > Metadata > Classes
  let clsEditing = null;
  const clsDlg = document.getElementById('clsDlg');
  function paintClassList(){
    const box = document.getElementById('clsList'); if(!box) return;
    const otN = id => (OBJ_TYPES.find(o => o.id === id) || {}).name || 'No object type';
    const head = '<div class="mf-row mf-head"><span>Class</span><span>Object type</span><span>Objects</span><span></span></div>';
    box.innerHTML = CLASSES.length ? head + CLASSES.slice().sort(byName).map(k => `<div class="mf-row clickable" data-cls-row="${esc(k.id)}" tabindex="0" role="button"><span><strong>${esc(k.name)}</strong></span><span class="muted">${esc(otN(k.ot))}</span><span>${objectsOfClass(k.id).length}</span><span class="cl-btns"><button class="icon item-edit cl-new" type="button" data-cls-new="${esc(k.id)}" aria-label="New ${esc(k.name)} item" title="New ${esc(k.name)} item">+</button><button class="icon item-edit" type="button" tabindex="-1" aria-label="Edit ${esc(k.name)}">${PEN}</button></span></div>`).join('') : '<p class="row-hint">No classes yet.</p>';
  }
  function paintClasses(){
    paintObjTypes(); paintClassList();
    // items of a class: knowledge items, Bard's Song contacts and fish species that carry the class
    const countOf = id => objectsOfClass(id).length;
    const otName = id => (OBJ_TYPES.find(o => o.id === id) || {}).name || 'No object type';
  }
  // Settings > Metadata > Object types
  let otEditing = null;
  const otDlg = document.getElementById('otDlg');
  const classesOf = otId => CLASSES.filter(k => k.ot === otId).length;
  const OT_OPEN = new Set();
  const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  function paintObjTypes(){
    const countOf = id => objectsOfClass(id).length;
    document.getElementById('otList').innerHTML = OBJ_TYPES.length ? OBJ_TYPES.map(o => {
      const ks = CLASSES.filter(k => k.ot === o.id).sort(byName), open = OT_OPEN.has(o.id);
      return `<div class="mf-row clickable" data-ot-row="${esc(o.id)}" tabindex="0" role="button">
        <span><button class="ot-arrow" type="button" data-ot-toggle="${esc(o.id)}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} classes of ${esc(o.name)}"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button> <strong>${esc(o.name)}</strong></span><span class="muted">${ks.length} ${ks.length === 1 ? 'class' : 'classes'}</span><span></span>
        <button class="icon item-edit" type="button" data-ot-edit="${esc(o.id)}" aria-label="Edit ${esc(o.name)}">${PEN}</button>
      </div>` + (open ? `<div class="ot-kids" data-kids="${esc(o.id)}">` + (ks.length ? ks.map(k => `<div class="mf-row sub clickable" data-cls-row="${esc(k.id)}" tabindex="0" role="button">
        <span><strong>${esc(k.name)}</strong></span><span class="muted">${countOf(k.id)} items</span><span></span>
        <button class="icon item-edit" type="button" tabindex="-1" aria-label="Edit ${esc(k.name)}">${PEN}</button>
      </div>`).join('') : '<p class="row-hint" style="padding-left:34px">No classes of this type yet.</p>') + '</div>' : '');
    }).join('') : '<p class="row-hint">No object types. Use + to add one.</p>';
  }
  function openObjType(o){
    otEditing = o || null;
    document.getElementById('otGuidWrap').hidden = !o; document.getElementById('otGuid').textContent = o ? o.id : '';
    document.getElementById('otDlgTitle').textContent = o ? 'Edit object type' : 'Add object type';
    document.getElementById('otName').value = o ? o.name : '';
    document.getElementById('otHint').textContent = '';
    document.getElementById('otDelete').hidden = !o;
    otDlg.showModal(); lockDlg(otDlg);
    document.getElementById('otName').focus();
  }
  document.getElementById('otAdd').addEventListener('click', () => openObjType(null));
  const rowKey = (e, row) => { if(e.type === 'keydown'){ if(e.key !== 'Enter' && e.key !== ' ') return false; e.preventDefault(); } return true; };
  const toggleOt = id => {
    if(OT_OPEN.has(id)){
      const kids = document.querySelector(`[data-kids="${id}"]`); if(kids) kids.classList.add('fading');
      const tg = document.querySelector(`[data-ot-toggle="${id}"]`); if(tg) tg.setAttribute('aria-expanded', 'false');
      setTimeout(() => { OT_OPEN.delete(id); paintObjTypes(); }, 400);
    }else{
      OT_OPEN.add(id); paintObjTypes();
      const kids = document.querySelector(`[data-kids="${id}"]`);
      if(kids){ kids.classList.add('fading'); requestAnimationFrame(() => requestAnimationFrame(() => kids.classList.remove('fading'))); }
    }
  };
  const otHandler = e => {
    const ed = e.target.closest('[data-ot-edit]');
    if(ed){ if(e.type === 'keydown') return; e.stopPropagation(); const o = OBJ_TYPES.find(x => x.id === ed.dataset.otEdit); if(o) openObjType(o); return; }
    if(!rowKey(e)) return;
    const kr = e.target.closest('[data-cls-row]');
    if(kr){ const k = CLASSES.find(x => x.id === kr.dataset.clsRow); if(k) openClass(k); return; }
    const r = e.target.closest('[data-ot-row]'); if(r) toggleOt(r.dataset.otRow);
  };
  document.getElementById('otList').addEventListener('click', otHandler);
  document.getElementById('otList').addEventListener('keydown', e => { if(e.target.closest('[data-ot-edit]')) return; otHandler(e); });
  document.getElementById('otCancel').addEventListener('click', () => otDlg.close());
  document.getElementById('otDelete').addEventListener('click', () => {
    if(!otEditing) return;
    if(classesOf(otEditing.id)){ document.getElementById('otHint').textContent = 'Move or remove its classes first.'; return; }
    OBJ_TYPES = OBJ_TYPES.filter(x => x.id !== otEditing.id);
    saveObjTypes(); paintClasses(); paintMetaSettings(); otDlg.close();
  });
  document.getElementById('otForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('otName').value.trim(); if(!name) return;
    if(otEditing) otEditing.name = name;
    else OBJ_TYPES.push({id: guid(), name});
    saveObjTypes(); paintClasses(); paintMetaSettings(); render(); otDlg.close();
  });

  // the property picker of the class dialog: system properties (always on), then every other property with its type
  function paintClsProps(k){
    const tl = f => f.type === 'object' ? 'One ' + ((CLASSES.find(c => c.id === f.objCls) || {}).name || 'object') + ' object' : f.type === 'item' ? (f.multi ? 'Several items' : 'One item') : f.type === 'list' ? (f.multi ? 'Several values' : 'One value') + ' from ' + vlName(f.vl) : f.type === 'number' ? 'Number' : f.type === 'date' ? 'Date' : f.type === 'check' ? 'Yes/no' : 'Text';
    const LOCKI = '<svg viewBox="0 0 24 24" aria-hidden="true" width="13" height="13" style="vertical-align:-2px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const row = (f, on, sys) => `<label class="cp-row${sys ? ' sys' : ''}"><input type="checkbox" ${sys ? 'checked disabled' : `value="${esc(f.id)}" ${on ? 'checked' : ''}`}><span class="cp-name">${esc(f.name)}${sys ? ' ' + LOCKI : ''}</span><span class="cp-type">${esc(tl(f))}</span></label>`;
    const mine = META.filter(f => k && applies(f, {cls: k.id})), rest = META.filter(f => !(k && applies(f, {cls: k.id})));
    const grp = (t, items) => items.length ? `<div class="cp-head">${t}</div>` + items.join('') : '';
    document.getElementById('clsProps').innerHTML =
      grp('System properties (always on)', SYS_PROPS.map(f => row(f, true, true)))
      + grp('Properties', META.slice().sort(byName).map(f => row(f, k && applies(f, {cls: k.id}), false)))
      + (META.length ? '' : '<div class="muted small" style="padding:6px 2px">No other properties yet. Add one under Properties.</div>');
    cpCount();
  }
  function cpCount(){
    const n = document.querySelectorAll('#clsProps input:checked:not(:disabled)').length, t = document.querySelectorAll('#clsProps input:not(:disabled)').length;
    const h = document.getElementById('clsPropsCount'); if(h) h.textContent = n + ' of ' + t + ' selected';
  }
  function openClass(k){
    clsEditing = k || null;
    document.getElementById('clsGuidWrap').hidden = !k; document.getElementById('clsGuid').textContent = k ? k.id : '';
    document.getElementById('clsDlgTitle').textContent = k ? 'Edit class' : 'Add class';
    document.getElementById('clsName').value = k ? k.name : '';
    document.getElementById('clsCat').innerHTML = '<option value="">Not shown in Knowledge</option>' + flatCats().map(({c, depth}) => `<option value="${c.id}">${' '.repeat(depth * 2)}${esc(c.name)}</option>`).join('');
    document.getElementById('clsCat').value = k && k.cat && K.cats.some(c => c.id === k.cat) ? k.cat : '';
    document.getElementById('clsCat').closest('.field').hidden = STRUCT_ONLY;
    document.getElementById('clsOt').innerHTML = '<option value="">Choose an object type</option>' + OBJ_TYPES.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('');
    document.getElementById('clsOt').value = k && OBJ_TYPES.some(o => o.id === k.ot) ? k.ot : '';
    paintClsProps(k);
    document.getElementById('clsWf').innerHTML = '<option value="">Choose a workflow</option>' + WFLOWS.map(w => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join('');
    document.getElementById('clsWf').value = k && wfById(k.wf) ? k.wf : (k ? '' : (WFLOWS[0] || {}).id || '');
    document.getElementById('clsDelete').hidden = !k;
    document.getElementById('clsErr').hidden = true;
    clsDlg.showModal(); lockDlg(clsDlg);
    if(k) document.getElementById('clsOt').disabled = true;
    document.getElementById('clsName').focus();
  }
  document.getElementById('clsProps').addEventListener('change', cpCount);
  document.getElementById('clsAdd').addEventListener('click', () => openClass(null));
  document.getElementById('clsList').addEventListener('click', e => {
    const nb = e.target.closest('[data-cls-new]');
    if(nb){
      e.stopPropagation();
      const k = CLASSES.find(x => x.id === nb.dataset.clsNew); if(!k) return;
      const it = {id: guid(), name: 'New ' + k.name.toLowerCase(), cls: k.id, meta: {}};
      if(clsCat(k)){ it.category = clsCat(k); openCats.add(clsCat(k)); }
      stampNew(it); it._new = {cat: null}; openItem(it.id, it);
      const nm = document.getElementById('itName'); nm.focus(); nm.select();
      return;
    }
    const r = e.target.closest('[data-cls-row]'); if(r){ const k = CLASSES.find(x => x.id === r.dataset.clsRow); if(k) openClass(k); } });
  document.getElementById('clsList').addEventListener('keydown', e => { if(e.key !== 'Enter' && e.key !== ' ') return; const r = e.target.closest('[data-cls-row]'); if(!r) return; e.preventDefault(); const k = CLASSES.find(x => x.id === r.dataset.clsRow); if(k) openClass(k); });
  document.getElementById('clsCancel').addEventListener('click', () => clsDlg.close());
  document.getElementById('clsDelete').addEventListener('click', () => {
    if(clsEditing){
      CLASSES = CLASSES.filter(x => x.id !== clsEditing.id);
      K.items.forEach(i => { if(i.cls === clsEditing.id) delete i.cls; });
      META.forEach(f => { if((f.clsShow || []).length){ f.clsShow = f.clsShow.filter(x => x !== clsEditing.id); if(!f.clsShow.length) f.clsShow = ['-']; } }); saveMeta();
      saveClasses(); save(); paintClasses(); paintMetaSettings(); render();
    }
    clsDlg.close();
  });
  document.getElementById('clsForm').addEventListener('submit', e => { e.preventDefault(); });
  document.querySelector('#clsDlg [type=submit]').addEventListener('click', e => {
    e.preventDefault();
    const err = document.getElementById('clsErr'); err.hidden = true;
    try{ saveClassDlg(err); }catch(ex){ err.textContent = 'Could not save: ' + (ex && ex.message ? ex.message : ex); err.hidden = false; }
  });
  function saveClassDlg(err){
    const name = document.getElementById('clsName').value.trim();
    const cat = document.getElementById('clsCat').value;
    const ot = document.getElementById('clsOt').value;
    const wf = document.getElementById('clsWf').value;
    if(!name || !ot || !wf){ err.textContent = !name ? 'Give the class a name.' : !ot ? 'Choose an object type for the class.' : 'Choose a workflow for the class.'; err.hidden = false; return; }
    let kid;
    if(clsEditing){ kid = clsEditing.id; clsEditing.name = name; clsEditing.wf = wf; if(!clsEditing.ot) clsEditing.ot = ot; if(!STRUCT_ONLY){ if(cat) clsEditing.cat = cat; else delete clsEditing.cat; } }
    else{ kid = guid(); CLASSES.push({id: kid, name, ot, wf, ...(cat && !STRUCT_ONLY ? {cat} : {})}); }
    // properties ticked here apply to this class
    const want = new Set([...document.querySelectorAll('#clsProps input:checked')].map(c => c.value));
    META.forEach(f => {
      const was = applies(f, {cls: kid}), now = want.has(f.id); if(was === now) return;
      const ids = (f.clsShow || []).filter(x => x !== '-');
      if(now){ ids.push(kid); f.clsShow = [...new Set(ids)]; }
      else if(!(f.clsShow || []).length || (f.clsShow || []).every(x => x === '-')) f.clsShow = CLASSES.map(c => c.id).filter(x => x !== kid);
      else f.clsShow = ids.filter(x => x !== kid);
      if(!f.clsShow.length) f.clsShow = ['-'];
    });
    saveMeta();
    clsDlg.close();
    saveClasses(); paintClasses(); paintMetaSettings(); paintWorkflows(); render();
  }
  // true if `id` sits anywhere inside category `ancestor`
  function isDescendant(id, ancestor){
    let p = K.cats.find(c => c.id === id);
    while(p){
      if(p.parent === ancestor) return true;
      p = K.cats.find(c => c.id === p.parent);
    }
    return false;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if(!name){ nameInput.focus(); return; }
    if(mode === 'editCat'){
      const c = K.cats.find(x => x.id === editId);
      if(c){ c.name = name; c.parent = parentSel.value || null; }
    }else{
      K.cats.push({ id: uid(), name, parent: parentSel.value || null });
    }
    save();
    dlg.close();
    render();
  });

  // ---------- day markers ----------
  let sideReady = false;
  function paintMarks(){
    if(!sideReady) return;
    document.querySelectorAll('.dmarks').forEach(n => n.remove());
    const icon = {bd: '#bdIcon svg', ev: '#evIcon svg', sp: '#spIcon svg'};
    const title = {bd: 'Birthday', ev: 'Event', sp: 'Sports event'};
    // names per day, so hovering an icon tells which event it is
    const add = (m, k, n) => { if(!n) return; const a = m.get(k) || []; if(!a.some(x => x.toLowerCase() === n.toLowerCase())) a.push(n); m.set(k, a); };
    const bdN = new Map(), evN = new Map(), spN = new Map();
    let cb = []; try{ cb = contactBirthdays(); }catch(e){}
    [...cb, ...EV.birthdays, ...GC.bd.map(r => r.it)].forEach(i => { if(i && i.date){ const md = i.date.slice(5), nm = String(i.name || '').trim(); if(!(bdN.get(md) || []).some(x => bdSameName(x, nm))) add(bdN, md, nm); } });
    EV.events.forEach(i => add(evN, i.date, (i.time ? i.time + ' ' : '') + i.name));
    GC.up.forEach(r => add(evN, isoDay(r.d), (r.it.time ? r.it.time + ' ' : '') + r.it.name));
    EV.sports.forEach(i => add(spN, i.date, (i.time ? i.time + ' ' : '') + i.name));
    calBody.querySelectorAll('[data-date]').forEach(cell => {
      const iso = cell.dataset.date, kinds = [];
      if(bdN.has(iso.slice(5))) kinds.push(['bd', bdN.get(iso.slice(5))]);
      if(evN.has(iso)) kinds.push(['ev', evN.get(iso)]);
      if(spN.has(iso)) kinds.push(['sp', spN.get(iso)]);
      if(!kinds.length) return;
      const wrap = document.createElement('div');
      wrap.className = 'dmarks';
      kinds.forEach(([k, names]) => {
        const s = document.createElement('span');
        s.className = 'dmark';
        const tip = (k === 'bd' ? 'Birthday: ' : k === 'sp' ? 'Sports: ' : '') + names.join(', ');
        s.title = tip; s.setAttribute('aria-label', tip); s.setAttribute('role', 'button'); s.tabIndex = 0; s.dataset.tip = (k === 'bd' ? 'Birthday' : k === 'sp' ? 'Sports' : 'Event') + (names.length > 1 ? 's' : '') + ':\n' + names.join('\n');
        const src = document.querySelector(icon[k]);
        if(src) s.innerHTML = src.outerHTML;
        wrap.appendChild(s);
      });
      cell.appendChild(wrap);
    });
  }
