// Hearthlog: colours, page backgrounds and the settings draft.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- colours ----------
  const BT_KEY = 'hearthbook-buttoncolours-v1';
  const PASTELS = ['#ffd6e0','#ffc2d1','#ffb3ba','#ffc9c9','#f9b4b4','#ffdac1','#ffd1a9','#fde2b8','#ffe5b4','#fff3b0','#fff7c2','#f6efa6','#eef3b0','#e2f0cb','#d4eec0','#bfe8c9','#b5ead7','#a8d5ba','#c7f0e8','#bfe3f2','#c5e8f5','#b9d4f5','#aec6f0','#cfe0f7','#c7ceea','#dcd0f5','#d9c7f0','#e8c9ef','#f4c2d7','#e6d5c3','#ddd6cc','#e3e8e5'];
  const DEEPS = ['#33704f','#86c09c','#2f4a3d','#4d6157','#5b7a6a','#7a8f85','#3d5a80','#6b4e71','#8a5a44','#1f2e27'];
  const BTYPES = [
    {id: 'create', name: 'Create', def: '#a8d5ba'},
    {id: 'add', name: 'Add', def: '#b5ead7'},
    {id: 'remove', name: 'Remove', def: '#ffdac1'},
    {id: 'delete', name: 'Delete', def: '#ffb3ba'},
    {id: 'reset', name: 'Reset', def: '#c7ceea'},
    {id: 'edit', name: 'Edit (pencil buttons)', def: '#bfe3f2'},
    {id: 'others', name: 'Others (Save, Cancel, Close and the rest)', def: ''}
  ];
  let BTV = {};
  try{ BTV = JSON.parse(localStorage.getItem(BT_KEY) || '{}') || {}; }catch(e){}
  const btColour = t => (t.id in BTV) ? BTV[t.id] : t.def;
  const btStyle = document.head.appendChild(document.createElement('style'));
  const applyBt = () => { btStyle.textContent = BTYPES.map(t => { const c = btColour(t); if(t.id === 'edit') return c ? `.item-edit,.nb.edit-btn[data-bt="edit"]{background:${c} !important;border:1px solid rgba(31,70,55,.28) !important;color:#1f2e27 !important}` : ''; return c ? `.nb[data-bt="${t.id}"]{background:${c} !important;border-color:rgba(31,70,55,.28) !important;color:#1f2e27 !important}` : ''; }).join('\n'); };
  const btType = b => {
    if(b.matches('.round,.bk-circ,#ktPlus,#ktMinus,[data-fs-inc]')) return null;
    const t = ((b.textContent || '').trim() + ' ' + (b.getAttribute('aria-label') || '')).trim().toLowerCase();
    if(/^create/.test(t)) return 'create';
    if(/^(add|\+)/.test(t)) return 'add';
    if(/^remove/.test(t)) return 'remove';
    if(/^delete/.test(t)) return 'delete';
    if(/^reset/.test(t)) return 'reset';
    if(b.matches('.edit-btn') && /^edit/.test(t)) return 'edit';
    return 'others';
  };
  const tagButtons = () => document.querySelectorAll('.nb:not([data-bt-done])').forEach(b => { const t = btType(b); if(t) b.dataset.bt = t; });
  document.querySelectorAll('.nb').forEach(b => { const t = btType(b); if(t) b.dataset.bt = t; });
  let btQueued = false;
  new MutationObserver(() => { if(btQueued) return; btQueued = true; requestAnimationFrame(() => { btQueued = false; document.querySelectorAll('.nb').forEach(b => { const t = btType(b); if(t && b.dataset.bt !== t) b.dataset.bt = t; }); }); }).observe(document.body, {childList: true, subtree: true, characterData: true});
  applyBt();
  const COL_KEY = 'hearthbook-colours-v1';
  const COLS = [
    {v: '--accent', name: 'Buttons, highlights', def: '#33704f'},
    {v: '--accent-hi', name: 'Focus outline, tab underline, side accents', def: '#86c09c'},
    {v: '--ink', name: 'Main text, headings', def: '#1f2e27'},
    {v: '--muted', name: 'Secondary text, hints, labels', def: '#4d6157'}
  ];
  let COLV = {};
  try{ COLV = JSON.parse(localStorage.getItem(COL_KEY) || '{}') || {}; }catch(e){}
  const lum = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if(!m) return 1; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
  COLS.forEach(c => { if(COLV[c.v] && lum(COLV[c.v]) < 0.1) delete COLV[c.v]; });
  const applyCols = () => COLS.forEach(c => document.documentElement.style.setProperty(c.v, COLV[c.v] || c.def));
  const saveCols = () => { try{ localStorage.setItem(COL_KEY, JSON.stringify(COLV)); }catch(e){} };
  function paintCols(){
    document.getElementById('btList').innerHTML = BTYPES.map(t => `<div class="row"><div><div class="row-label">${esc(t.name)}</div><div class="row-hint"><button class="nb" type="button" tabindex="-1" style="pointer-events:none" data-bt="${t.id}">${esc(t.name.split(' ')[0])}</button></div></div><div class="row-end"><button type="button" class="col-dot${btColour(t) ? '' : ' none'}" data-pop="bt:${t.id}" style="${btColour(t) ? 'background:' + btColour(t) : ''}" aria-label="Choose colour for ${esc(t.name)}" aria-haspopup="true" aria-expanded="false"></button></div></div>`).join('');
    document.getElementById('colList').innerHTML = COLS.map(c => `<div class="row"><div><div class="row-label">${esc(c.name)}</div><div class="row-hint">${esc(COLV[c.v] || c.def)}</div></div><div class="row-end"><button type="button" class="col-dot" data-pop="col:${c.v}" style="background:${esc(COLV[c.v] || c.def)}" aria-label="Choose colour for ${esc(c.name)}" aria-haspopup="true" aria-expanded="false"></button></div></div>`).join('');
  }
  document.getElementById('colReset').addEventListener('click', () => { COLV = {}; BTV = {}; saveCols(); try{ localStorage.setItem(BT_KEY, '{}'); }catch(e){} applyCols(); applyBt(); paintCols(); });
  // one popup of colours, opened from the circle on a row
  const pop = document.body.appendChild(document.createElement('div')); pop.id = 'palPop'; pop.hidden = true;
  let popFor = null, popTimer = null;
  const closePop = () => {
    if(pop.hidden || pop.classList.contains('fading')) return;
    pop.classList.add('fading'); if(popFor) popFor.setAttribute('aria-expanded', 'false');
    clearTimeout(popTimer); popTimer = setTimeout(() => { pop.hidden = true; pop.classList.remove('fading'); popFor = null; }, 400);
  };
  const cur = key => { const [k, id] = key.split(':'); return k === 'bt' ? btColour(BTYPES.find(t => t.id === id)) : (COLV[id] || COLS.find(c => c.v === id).def); };
  function openPop(dot){
    clearTimeout(popTimer); pop.classList.remove('fading');
    if(popFor) popFor.setAttribute('aria-expanded', 'false');
    popFor = dot; dot.setAttribute('aria-expanded', 'true');
    const key = dot.dataset.pop, isBt = key.startsWith('bt:'), now = cur(key);
    const sw = c => `<button type="button" class="pal-sw" data-pick="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${now === c}"></button>`;
    pop.innerHTML = (isBt && key === 'bt:others' ? '<div class="pal-grid" style="margin-bottom:8px"><button type="button" class="pal-sw none" data-pick="" aria-label="Default" title="Default" aria-pressed="' + !now + '"></button></div>' : '')
      + '<h5>Pastels</h5><div class="pal-grid">' + PASTELS.map(sw).join('') + '</div>'
      + (isBt ? '' : '<h5>Deeper tones</h5><div class="pal-grid">' + DEEPS.map(sw).join('') + '</div>');
    pop.hidden = false;
    const r = dot.getBoundingClientRect();
    pop.style.top = Math.min(r.bottom + 8, window.innerHeight - pop.offsetHeight - 8) + 'px';
    pop.style.left = Math.max(8, Math.min(r.right - pop.offsetWidth, window.innerWidth - pop.offsetWidth - 8)) + 'px';
  }
  document.getElementById('cat-assets').addEventListener('click', e => {
    const d = e.target.closest('[data-pop]'); if(!d) return;
    if(popFor === d && !pop.hidden && !pop.classList.contains('fading')) closePop(); else openPop(d);
  });
  pop.addEventListener('click', e => {
    const b = e.target.closest('[data-pick]'); if(!b || !popFor) return;
    const [k, id] = popFor.dataset.pop.split(':'), v = b.dataset.pick;
    if(k === 'bt'){ BTV[id] = v; try{ localStorage.setItem(BT_KEY, JSON.stringify(BTV)); }catch(err){} applyBt(); }
    else{ COLV[id] = v; saveCols(); applyCols(); }
    paintCols(); closePop();
  });
  document.addEventListener('mousedown', e => { if(!pop.hidden && !e.target.closest('#palPop,[data-pop]')) closePop(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape') closePop(); });
  applyCols(); paintCols();

  // ---------- page backgrounds ----------
  const BGS_KEY = 'hearthbook-backgrounds-v1';
  let BGS = [];
  try{ BGS = JSON.parse(localStorage.getItem(BGS_KEY) || '[]'); }catch(e){}
  // one-time: make the secondary background pictures more transparent (about 40% fainter); the sliders can still be moved
  try{
    if(!localStorage.getItem('hearthbook-bgfade-v1')){
      BGS.forEach(b => { if(b.layer) b.opacity = Math.round((b.opacity ?? 60) * 0.6); });
      localStorage.setItem(BGS_KEY, JSON.stringify(BGS)); localStorage.setItem('hearthbook-bgfade-v1', '1');
    }
  }catch(e){}
  const PASTEL = {id: 'pastel', name: 'Pastel', url: null};
  const allBgs = () => [PASTEL, ...BGS];
  const primaries = () => [PASTEL, ...BGS.filter(b => !b.layer)];
  const layers = () => BGS.filter(b => b.layer);
  // Secondary backgrounds are drawn as layers above the primary background, each with its own opacity.
  function applyLayers(){
    let box = document.getElementById('bgLayers');
    if(!box){
      box = document.createElement('div');
      box.id = 'bgLayers';
      box.setAttribute('aria-hidden', 'true');
      box.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none';
      document.body.prepend(box);
    }
    box.innerHTML = '';
    layers().forEach(b => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;inset:0;background-image:url('${b.url}');background-size:cover;background-position:center;opacity:${(b.opacity ?? 35) / 100}`;
      box.appendChild(d);
    });
  }
  const GRAD_KEY = 'hearthbook-bg-grad-v1';
  let GRAD = {a: '#fbe3d3', b: '#d3e5f1'};
  try{ const g = JSON.parse(localStorage.getItem(GRAD_KEY) || 'null'); if(g && /^#[0-9a-f]{6}$/i.test(g.a) && /^#[0-9a-f]{6}$/i.test(g.b)) GRAD = {a: g.a, b: g.b}; }catch(e){}
  // While a secondary profession's page is open and showing, its own background replaces the main one.
  let BG_OVERRIDE = null;
  // a picture over its two-colour gradient: the opacity is how much of the picture shows through (default 20)
  const bgPicCss = o => { const op = Math.max(0, Math.min(100, o.opacity ?? 20)); const al = Math.round((100 - op) / 100 * 255).toString(16).padStart(2, '0'); return `linear-gradient(135deg, ${o.a}${al}, ${o.b}${al}), url('${o.img}')`; };
  function applyBg(){
    const st = document.body.style;
    const src = BG_OVERRIDE || {a: GRAD.a, b: GRAD.b, img: null};
    st.backgroundImage = src.img ? bgPicCss(src) : `linear-gradient(135deg, ${src.a}, ${src.b})`;
    st.backgroundSize = 'cover'; st.backgroundPosition = 'center'; st.backgroundAttachment = 'fixed';
    const t = document.getElementById('bgGradThumb'); if(t) t.style.background = `linear-gradient(135deg, ${GRAD.a}, ${GRAD.b})`;
    const c1 = document.getElementById('bgC1'), c2 = document.getElementById('bgC2');
    if(c1 && c1.value !== GRAD.a) c1.value = GRAD.a;
    if(c2 && c2.value !== GRAD.b) c2.value = GRAD.b;
  }
  applyBg();
  ['bgC1', 'bgC2'].forEach((id, i) => document.getElementById(id).addEventListener('input', e => {
    GRAD[i ? 'b' : 'a'] = e.target.value; applyBg();
    try{ localStorage.setItem(GRAD_KEY, JSON.stringify(GRAD)); }catch(err){}
  }));

  // ---------- settings categories ----------
  const cats = [...document.querySelectorAll('.cat')];
  function showCat(name){
    cats.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.cat === name)));
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('active', p.id === 'cat-' + name));
  }
  cats.forEach(c => c.addEventListener('click', () => { showCat(c.dataset.cat); navSet({cat: c.dataset.cat}); }));
  setTimeout(() => { const n = navGet(); if(n.tab && names.includes(n.tab)) show(n.tab); if(n.cat && cats.some(c => c.dataset.cat === n.cat && !c.hidden)) showCat(n.cat); else if(n.cat === 'metadata') showCat('database'); else if(n.cat === 'family') showCat('character'); }, 0);
  // ---------- settings: changes are held as a draft until Save ----------
  const SET_KEY = 'hearthbook-settings-v1';
  const DEFAULT_SET = {bg: 'pastel', household: '', members: '', units: {distance: 'km', temp: 'c', weight: 'kg'}};
  function loadSet(){
    try{
      const raw = localStorage.getItem(SET_KEY);
      if(raw){
        const s = JSON.parse(raw);
        return {...DEFAULT_SET, ...s, units: {...DEFAULT_SET.units, ...(s.units || {})}};
      }
    }catch(e){}
    return JSON.parse(JSON.stringify(DEFAULT_SET));
  }
  let SAVED = loadSet();
  let draft = JSON.parse(JSON.stringify(SAVED));
  const UNIT_GROUP = {km: 'distance', mi: 'distance', c: 'temp', f: 'temp', kg: 'weight', lb: 'weight'};

  function paintSettings(){
    document.getElementById('householdInput').value = draft.household;
    document.getElementById('membersInput').value = draft.members;
    $$('[data-unit]').forEach(b => b.setAttribute('aria-pressed', String(draft.units[UNIT_GROUP[b.dataset.unit]] === b.dataset.unit)));
    paintBgSettings();
    if(JSON.stringify(draft) !== JSON.stringify(SAVED)) commitSettings();
  }
  function $$(s){ return [...document.querySelectorAll(s)]; }

  document.getElementById('householdInput').addEventListener('input', e => { draft.household = e.target.value; paintSettings(); });
  document.getElementById('membersInput').addEventListener('input', e => { draft.members = e.target.value; paintSettings(); });
  $$('[data-unit]').forEach(b => b.addEventListener('click', () => {
    draft.units[UNIT_GROUP[b.dataset.unit]] = b.dataset.unit;
    paintSettings();
  }));
  function bgThumbStyle(b){
    return b.url ? `background-image:url('${b.url}')` : 'background:linear-gradient(135deg,#fbf0e6,#e9eef6 60%,#e2f0ea)';
  }
  function paintBgSettings(){
    const pri = document.getElementById('bgPrimary'), sec = document.getElementById('bgSecondary');
    if(!pri || !sec) return;
    const del = b => `<button class="icon item-del" type="button" data-bg-del="${b.id}" aria-label="Remove ${esc(b.name)}">&times;</button>`;
    const ls = layers();
    sec.innerHTML = ls.length ? ls.map(b => `<div class="bg-item bg-layer"><span class="bg-thumb" style="${bgThumbStyle(b)}"></span><span class="bg-name">${esc(b.name)}</span><input type="range" min="0" max="100" step="1" value="${b.opacity ?? 35}" data-bg-op="${b.id}" aria-label="Opacity for ${esc(b.name)}"><span class="muted small bg-op" data-op-label="${b.id}">${b.opacity ?? 35}%</span>${del(b)}</div>`).join('') : '<p class="row-hint">No secondary backgrounds yet. Use + to add a picture that sits on top of the primary background.</p>';
    applyLayers();
  }
  let bgMsgTimer, bgWhere = 'secondary';
  function flashBg(text){
    const el = document.getElementById('bgMsg');
    clearTimeout(bgMsgTimer);
    el.classList.remove('fade');
    el.textContent = text;
    bgMsgTimer = setTimeout(() => {
      el.classList.add('fade');
      bgMsgTimer = setTimeout(() => { el.textContent = ''; el.classList.remove('fade'); }, 400);
    }, 5000);
  }
  document.getElementById('cat-assets').addEventListener('click', e => {
    const add = e.target.closest('[data-bg-add]');
    if(add){ bgWhere = add.dataset.bgAdd; document.getElementById('bgFile').click(); return; }
    const pick = e.target.closest('[data-bg-pick]');
    if(pick){ draft.bg = pick.dataset.bgPick; paintSettings(); return; }
    const del = e.target.closest('[data-bg-del]');
    if(del){
      BGS = BGS.filter(b => b.id !== del.dataset.bgDel);
      try{ localStorage.setItem(BGS_KEY, JSON.stringify(BGS)); }catch(err){}
      if(draft.bg === del.dataset.bgDel) draft.bg = 'pastel';
      paintSettings();
      paintBgSettings();
    }
  });
  // Opacity sliders for secondary backgrounds: update live, store when released.
  document.getElementById('cat-assets').addEventListener('input', e => {
    const r = e.target.closest('[data-bg-op]');
    if(!r) return;
    const item = BGS.find(b => b.id === r.dataset.bgOp);
    if(!item) return;
    item.opacity = Number(r.value);
    const lab = document.querySelector(`[data-op-label="${item.id}"]`);
    if(lab) lab.textContent = item.opacity + '%';
    applyLayers();
  });
  document.getElementById('cat-assets').addEventListener('change', e => {
    if(!e.target.closest('[data-bg-op]')) return;
    try{ localStorage.setItem(BGS_KEY, JSON.stringify(BGS)); }catch(err){}
  });
  document.getElementById('bgFile').addEventListener('change', e => {
    const input = e.target, file = input.files && input.files[0];
    input.value = '';
    if(!file) return;
    if(!file.type.startsWith('image/')){ flashBg('Choose an image file.'); return; }
    const reader = new FileReader();
    reader.onerror = () => flashBg('Could not read that file. Try another image.');
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => flashBg('Could not open that image. Try a JPEG or PNG.');
      img.onload = () => {
        const s = Math.min(1, 1600 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const item = {id: uid(), name: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Background', url: cv.toDataURL('image/jpeg', 0.8), layer: bgWhere === 'secondary', opacity: 35};
        BGS.push(item);
        try{ localStorage.setItem(BGS_KEY, JSON.stringify(BGS)); flashBg('Background added.'); }
        catch(err){ flashBg('Added for now, but too large to keep after you leave.'); }
        if(bgWhere === 'primary') draft.bg = item.id;
        paintSettings();
        paintBgSettings();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  // Settings apply as soon as they change, so there is no Save button.
  function commitSettings(){
    SAVED = JSON.parse(JSON.stringify(draft));
    try{ window.chNameSync && window.chNameSync(); }catch(e){}
    try{ localStorage.setItem(SET_KEY, JSON.stringify(SAVED)); }catch(e){}
    applyBg();
    applyPrimary(SAVED.primary);
    paintSettings();
    paintProfSettings();
  }
  paintSettings();
