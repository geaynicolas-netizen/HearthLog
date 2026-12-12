// Hearthlog: Journey: shopping lists.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- Journey: Shopping lists (a list of lists) ----------
  (function journeyShopping(){
    const panel = document.getElementById('panel-journey'), menu = panel && panel.querySelector('.jr-menu'), wrap = panel && panel.querySelector('.jr-wrap'), notesBtn = document.getElementById('jrNotesBtn');
    if(!menu || !wrap || !notesBtn) return;
    const KEY = 'hearthbook-journey-shopping-v1';
    // Shopping lists are objects of class Shopping list; their rows live in the Items (checklist) property.
    // The owner is whoever created the list. Lists from the older private storage move over once.
    let LISTS = [], openId = null;
    const SC = GID.cls.shop;
    const memOf = pid => { try{ return (MEM.find(m => m.personId === pid) || {}).id || ''; }catch(e){ return ''; } };
    const load = () => { LISTS = K.items.filter(i => i.cls === SC).map(it => ({id: it.id, name: it.name || 'Shopping list', t: it.t || 0, owner: memOf(it.createdBy), items: (Array.isArray((it.meta || {})[SHOP_ITEMS]) ? it.meta[SHOP_ITEMS] : []).map(x => ({...x}))})); };
    const write = l => { let it = K.items.find(i => i.id === l.id); if(!it){ it = stampNew({id: l.id, cls: SC, meta: {}}); K.items.push(it); } it.cls = SC; it.name = l.name; it.meta = it.meta || {}; it.meta[SHOP_ITEMS] = l.items.map(x => ({id: x.id, text: x.text, done: !!x.done})); it.t = l.t || Date.now(); };
    const save = () => { const keep = new Set(LISTS.map(l => l.id)); K.items = K.items.filter(i => i.cls !== SC || keep.has(i.id)); LISTS.forEach(write); window.__saveK && window.__saveK(); };
    function migrate(){
      try{
        if(SH.db && (!SH.personalReady || !OB.first.knowledge || SH.role === 'viewer')) return;
        let old = JSON.parse(localStorage.getItem(KEY) || '[]'); if(!Array.isArray(old) || !old.length) return;
        if(old.every(x => x && x.text !== undefined && x.items === undefined)) old = [{id: uid(), name: 'Shopping list', t: Date.now(), items: old.filter(x => x && x.id)}];
        let moved = 0;
        old.filter(x => x && x.id && Array.isArray(x.items)).forEach(l => { if(!K.items.some(i => i.id === l.id)){ write(l); moved++; } });
        if(moved) window.__saveK && window.__saveK();
        localStorage.setItem(KEY, '[]');
      }catch(e){}
    }
    window.__jsSync = () => { migrate(); if(root() && !root().hidden) paint(); };
    notesBtn.insertAdjacentHTML('beforebegin', '<button class="jr-item" type="button" id="jrShopBtn" data-jr-shop="1" aria-pressed="false"><svg class="jr-ico" viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.4l2.1 11.2a1.5 1.5 0 0 0 1.5 1.2h8a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>Shopping lists</button>');
    wrap.insertAdjacentHTML('beforeend', `<section class="jr-shop" id="jrShop" hidden></section>
      <dialog id="jsDlg" aria-labelledby="jsDlgTitle"><form id="jsForm" autocomplete="off"><h3 id="jsDlgTitle" class="pane-title" style="margin:0">Create new shopping list</h3>
        <label class="field"><span class="row-label">Name</span><input class="txt" id="jsName" type="text" maxlength="40" placeholder="For example Weekend groceries" required></label>
        <div class="dlg-foot"><button class="nb" type="button" id="jsCancel">Cancel</button><button class="nb primary" type="submit">Create</button></div></form></dialog>`);
    const st = document.createElement('style');
    st.textContent = '.jr-shop[hidden]{display:none}.jr-shop{min-width:0}.jr-shop-list{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-width:560px}.js-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 14px;border-radius:999px;border:1px solid rgba(60,90,75,.2);background:rgba(255,255,255,.75)}.js-row.done{opacity:.55}.js-row.done .js-text{text-decoration:line-through}.js-tick{width:22px;height:22px;border-radius:50%;border:1.5px solid #9cb9c7;background:#fff;color:#fff;cursor:pointer;padding:0;display:grid;place-items:center;font-size:.8rem}.js-tick[aria-pressed="true"]{background:#33704f;border-color:#33704f}.js-text{overflow-wrap:anywhere}.js-sep{margin:10px 0 2px;font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.js-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;margin-top:12px}.js-card{position:relative;display:flex;flex-direction:column;gap:6px;text-align:left;cursor:pointer;padding:16px 18px;border-radius:18px;border:1px solid rgba(60,90,75,.2);background:linear-gradient(135deg,rgba(217,232,207,.75),rgba(255,255,255,.85));box-shadow:0 4px 14px rgba(40,70,55,.1);min-height:100px}.js-card:hover{box-shadow:0 6px 18px rgba(40,70,55,.18)}.js-card h3{margin:0;font-size:1.05rem;padding-right:28px;overflow-wrap:anywhere}.js-card .js-del{position:absolute;top:10px;right:10px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.75);color:#5a6b62;cursor:pointer;font-size:16px;line-height:1;opacity:0;transition:opacity .15s}.js-card:hover .js-del,.js-card:focus-within .js-del{opacity:1}.js-card .js-del:hover{background:#fbe3d3;color:#a2573f}@media(hover:none){.js-card .js-del{opacity:1}}.js-bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:6px}';
    document.head.appendChild(st);
    const root = () => document.getElementById('jrShop'), cur = () => LISTS.find(l => l.id === openId);
    // button to the Weekly plan in Cooking: the Cooking profession's icon and an arrow
    const weekBtn = () => { const ck = P.find(x => /^cook/i.test((x.name || '').trim())); return ck ? `<button class="nb js-ibtn" type="button" id="jsWeek" aria-label="Weekly plan in Cooking" title="Weekly plan in Cooking"><span class="js-ic">${profSvg(ck)}</span><svg class="js-arr" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ''; };
    function paint(){
      load();
      const box = root(), l = cur();
      if(!l){
        openId = null;
        box.innerHTML = `<div class="sec-head"><h2 class="jr-title">Shopping lists</h2><span class="js-hbtns">${weekBtn()}<button class="nb primary js-ibtn" type="button" id="jsCreate" aria-label="Create new shopping list" title="Create new shopping list"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.4l2.1 11.2a1.5 1.5 0 0 0 1.5 1.2h8a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg></button></span></div>`
          + (LISTS.length ? `<div class="js-grid">${LISTS.slice().sort((a, b) => (b.t || 0) - (a.t || 0)).map(x => { const todo = x.items.filter(i => !i.done).length, got = x.items.length - todo; return `<div class="js-card" role="button" tabindex="0" data-js-open="${esc(x.id)}"><button type="button" class="js-del" data-js-dellist="${esc(x.id)}" aria-label="Remove list ${esc(x.name)}" title="Remove list">&times;</button><h3>${esc(x.name)}</h3><span class="muted small" style="display:flex;align-items:center;gap:8px">${ownerAv(x.owner, 22)}${todo} to buy${got ? ' · ' + got + ' bought' : ''}</span></div>`; }).join('')}</div>` : '<p class="muted" style="margin-top:12px">No shopping lists yet. Use the + button to create one.</p>');
        return;
      }
      const todo = l.items.filter(x => !x.done), bought = l.items.filter(x => x.done);
      const row = x => `<li class="js-row${x.done ? ' done' : ''}"><button type="button" class="js-tick" data-js-tick="${esc(x.id)}" aria-pressed="${!!x.done}" aria-label="${x.done ? 'Mark ' + esc(x.text) + ' as not bought' : 'Mark ' + esc(x.text) + ' as bought'}">${x.done ? '✓' : ''}</button><span class="js-text">${esc(x.text)}</span><button type="button" class="nb bk-circ" data-js-del="${esc(x.id)}" aria-label="Remove ${esc(x.text)}" title="Remove">&times;</button></li>`;
      box.innerHTML = `<div class="js-bar"><button class="nb" type="button" id="jsBack">‹ All lists</button><h2 class="jr-title" style="margin:0">${esc(l.name)}</h2>${ownerAv(l.owner, 28)}${weekBtn()}<button class="nb" type="button" id="jrShopClear" style="margin-left:auto"${bought.length ? '' : ' hidden'}>Clear bought</button></div>
        <div class="vl-addrow" style="margin:8px 0 12px;max-width:560px"><input class="txt" id="jrShopNew" type="text" maxlength="60" placeholder="Add an item, for example Milk 2 l" aria-label="New shopping item"><button class="nb primary" type="button" id="jrShopAdd">Add</button></div>
        <p class="muted small">${todo.length ? todo.length + (todo.length === 1 ? ' item to buy' : ' items to buy') : (l.items.length ? 'Everything is bought.' : 'The list is empty.')}</p>
        <ul class="jr-shop-list">${todo.map(row).join('')}${bought.length ? '<li class="js-sep">Bought</li>' + bought.map(row).join('') : ''}</ul>`;
    }
    function add(){ const l = cur(), i = document.getElementById('jrShopNew'); if(!l || !i) return; const v = i.value.trim(); if(!v) return; l.items.push({id: uid(), text: v, done: false}); l.t = Date.now(); save(); paint(); document.getElementById('jrShopNew').focus(); }
    function show(on){
      root().hidden = !on;
      menu.querySelectorAll('.jr-item').forEach(x => x.setAttribute('aria-pressed', String(on && x.id === 'jrShopBtn')));
      if(on){ wrap.querySelector('.jr-body').hidden = true; document.getElementById('jrNotes').hidden = true; openId = null; paint(); }
    }
    menu.addEventListener('click', e => { const b = e.target.closest('.jr-item'); if(b) show(b.id === 'jrShopBtn'); });
    // link to the Weekly plan in the Cooking profession
    root().addEventListener('click', e => {
      if(!e.target.closest('#jsWeek')) return;
      const c = P.find(x => /^cook/i.test((x.name || '').trim())); if(!c) return;
      KV.tab = 'week'; KV.msg = '';
      document.querySelector('[data-tab="professions"]').click(); profOpenId = c.id; renderProf(); window.scrollTo(0, 0);
    });
    const dlg = document.getElementById('jsDlg');
    shopAddList = (name, texts) => {
      let l = LISTS.find(x => x.name === name), updated = !!l;
      load(); l = LISTS.find(x => x.name === name); updated = !!l;
      if(!l){ l = {id: guid(), name, t: Date.now(), items: []}; LISTS.push(l); }
      const doneBefore = new Set(l.items.filter(x => x.done).map(x => x.text));
      l.items = texts.map(t => ({id: uid(), text: t, done: doneBefore.has(t)})); l.t = Date.now();
      save(); if(!root().hidden) paint();
      return {id: l.id, updated};
    };
    document.getElementById('jsCancel').addEventListener('click', () => dlg.close());
    document.getElementById('jsForm').addEventListener('submit', e => { e.preventDefault(); const v = document.getElementById('jsName').value.trim(); if(!v) return; const l = {id: guid(), name: v, t: Date.now(), items: []}; LISTS.push(l); save(); dlg.close(); openId = l.id; paint(); const i = document.getElementById('jrShopNew'); if(i) i.focus(); });
    root().addEventListener('click', e => {
      const t = e.target;
      if(t.closest('#jsCreate')){ document.getElementById('jsName').value = ''; dlg.showModal(); document.getElementById('jsName').focus(); return; }
      if(t.closest('#jsBack')){ openId = null; paint(); return; }
      let b;
      if((b = t.closest('[data-js-dellist]'))){ e.stopPropagation(); LISTS = LISTS.filter(x => x.id !== b.dataset.jsDellist); save(); paint(); return; }
      if((b = t.closest('[data-js-open]'))){ openId = b.dataset.jsOpen; paint(); const i = document.getElementById('jrShopNew'); if(i) i.focus(); return; }
      const l = cur(); if(!l) return;
      if(t.closest('#jrShopAdd')){ add(); return; }
      if(t.closest('#jrShopClear')){ l.items = l.items.filter(x => !x.done); save(); paint(); return; }
      if((b = t.closest('[data-js-tick]'))){ const it = l.items.find(x => x.id === b.dataset.jsTick); if(it){ it.done = !it.done; save(); paint(); } return; }
      if((b = t.closest('[data-js-del]'))){ l.items = l.items.filter(x => x.id !== b.dataset.jsDel); save(); paint(); }
    });
    root().addEventListener('keydown', e => {
      if(e.key === 'Enter' && e.target.id === 'jrShopNew'){ e.preventDefault(); add(); return; }
      if((e.key === 'Enter' || e.key === ' ') && e.target.matches('.js-card')){ e.preventDefault(); openId = e.target.dataset.jsOpen; paint(); }
    });
  })();
  // every group on the Metadata page can be minimized; the choice is remembered
  (function(){
    const pane = document.getElementById('cat-metadata'); if(!pane) return;
    const KEY = 'hearthbook-metasec-closed-v1'; let closed = {};
    try{ closed = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }catch(e){}
    [...pane.querySelectorAll('.sec-head')].forEach(h => {
      const title = h.querySelector('.icon-group-title'); if(!title) return;
      const name = title.textContent.trim();
      const body = document.createElement('div'); body.className = 'sec-body';
      let n = h.nextElementSibling; while(n && !n.classList.contains('sec-head')){ const nx = n.nextElementSibling; body.appendChild(n); n = nx; }
      h.after(body);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ot-arrow';
      btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
      title.prepend(btn); title.style.cursor = 'pointer';
      const paint = () => { const open = !closed[name]; btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', (open ? 'Hide ' : 'Show ') + name); body.hidden = !open; };
      const flip = () => { closed[name] = !closed[name]; try{ localStorage.setItem(KEY, JSON.stringify(closed)); }catch(e){} paint(); };
      title.addEventListener('click', flip); paint();
    });
  })();
