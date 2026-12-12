// Hearthlog module: Cooking. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // ---------- Cooking: kitchen board (recipes, week plan, shopping list) ----------
  document.addEventListener('click', e => { if(!(e.target.closest && e.target.closest('[data-kt-goshop]'))) return; const j = document.querySelector('[data-tab="journey"]'); if(j) j.click(); setTimeout(() => { const b = document.getElementById('jrShopBtn'); if(b) b.click(); window.scrollTo(0, 0); }, 0); });
  const KT_KEY = 'hearthbook-kitchen-v1';
  const KT_DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const KT_MEALS = [['lunch','Lunch'],['dinner','Dinner']];
  // Recipes are objects of class Recipe, kept with all other objects. Their fields are properties of the Recipe class
  // (made here once the shared structure has loaded; they cannot be removed). The week plans and the ticked shopping
  // items belong to the household (document objects/kitchen); each person's favourites are their own
  // (data/users/<id>/kitchen-saved). Nothing is kept in the browser.
  const RCP = {cat: 'b6b3ea19-f12e-4b80-8233-089c9e5219f0', time: 'a87b7ed2-7d8f-41f5-87ef-1ab654b0dfec', level: '6398d011-559f-4b26-b7c5-4371604669ab',
    kids: '295c7343-903e-4db4-8340-b9e0e5feba70', serv: '1754bc40-6e43-420c-92f6-1ea5527dd7c5', ing: '74e82330-b10e-4799-809c-9191d7ec993a', steps: '40903f7b-59b3-4358-bdb0-f5980d980b86'};
  const RCP_VL = {
    cat: {id: '1676d857-32b6-41be-aa75-ae847986e742', name: 'Recipe category', vals: {Breakfast: '5576fd7b-89ee-44dc-95f9-ad737ff5501a', Dinner: 'c53ccf07-0936-4808-9366-7616e4d7ac5f', Soup: 'eae9312b-b77f-43bd-a53e-86e6be303534', Baking: 'cfdc1a6c-3807-42c6-8966-a87397a8e2a5'}},
    level: {id: '30957f30-ae57-4879-9160-763e5e5a674b', name: 'Difficulty', vals: {Easy: '6063c162-e9ce-42a6-970b-f35c93c544c1', Medium: '41f3369b-e54b-4be6-abdf-1c3e2e980486', Hard: 'f2a53d29-bb21-408a-91a2-652082f198c5'}}};
  Object.values(RCP).forEach(id => BUILTIN_PROPS.add(id));
  STRUCT_HOOKS.push(() => {
    if(!CLASSES.some(k => k.id === GID.cls.recipe)){ const k = {id: GID.cls.recipe, name: 'Recipe', ot: GID.ot.document}; try{ if(WFLOWS[0]) k.wf = WFLOWS[0].id; }catch(e){} CLASSES.push(k); saveClasses(); }
    Object.values(RCP_VL).forEach(l => { if(!VLISTS.some(x => x.id === l.id)){ VLISTS.push({id: l.id, name: l.name, items: Object.entries(l.vals).map(([name, id]) => ({id, name}))}); saveVL(); } });
    let ch = false;
    const mk = (id, name, type, extra) => { if(!META.some(f => f.id === id)){ META.push({id, name, type, clsShow: [GID.cls.recipe], ...(extra || {})}); ch = true; } };
    mk(RCP.cat, 'Recipe category', 'list', {vl: RCP_VL.cat.id, multi: false});
    mk(RCP.time, 'Total time (minutes)', 'number');
    mk(RCP.level, 'Difficulty', 'list', {vl: RCP_VL.level.id, multi: false});
    mk(RCP.kids, 'Kid friendly', 'check');
    mk(RCP.serv, 'Servings', 'number');
    mk(RCP.ing, 'Ingredients', 'longtext');
    mk(RCP.steps, 'Method', 'longtext');
    return ch;
  });
  const ktVlNames = vl => ((VLISTS.find(l => l.id === vl) || {}).items || []).map(v => v.name);
  const ktVlName = (vl, id) => (((VLISTS.find(l => l.id === vl) || {}).items || []).find(v => v.id === id) || {}).name || '';
  const ktVlId = (vl, name) => (((VLISTS.find(l => l.id === vl) || {}).items || []).find(v => v.name === name) || {}).id || '';
  const ktCats = () => { const c = ktVlNames(RCP_VL.cat.id); return c.length ? c : Object.keys(RCP_VL.cat.vals); };
  const ktLevels = () => { const c = ktVlNames(RCP_VL.level.id); return c.length ? c : Object.keys(RCP_VL.level.vals); };
  // the recipes as the Cooking page uses them, read from the Recipe objects
  function ktAll(){
    return K.items.filter(i => i.cls === GID.cls.recipe).map(i => { const m = i.meta || {}; return {
      id: i.id, name: i.name || '', cat: ktVlName(RCP_VL.cat.id, m[RCP.cat]), time: Number(m[RCP.time]) || 0, level: ktVlName(RCP_VL.level.id, m[RCP.level]),
      old: i.recipeId || '', kids: m[RCP.kids] === true, base: Number(m[RCP.serv]) || 4, ing: ktParseIng(String(m[RCP.ing] || '')), steps: String(m[RCP.steps] || '').split('\n').map(l => l.trim()).filter(Boolean)}; })
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  let KT = {saved: {}, weeks: {}, ticks: {}};
  // Older versions kept all of it in this browser (key hearthbook-kitchen-v1). That copy is added to the database
  // (only what the database does not have yet; nothing there is replaced) and removed from the browser once saved.
  let ktOld = null;
  try{ const o = JSON.parse(localStorage.getItem(KT_KEY) || 'null'); if(o && typeof o === 'object') ktOld = o; }catch(e){}
  const ktObj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const ktFill = (into, from) => { let ch = false; Object.keys(ktObj(from)).forEach(k => { const a = into[k], b = from[k]; if(a === undefined){ into[k] = JSON.parse(JSON.stringify(b)); ch = true; } else if(a && b && typeof a === 'object' && typeof b === 'object' && ktFill(a, b)) ch = true; }); return ch; };
  const ktDoc = sn => { try{ if(!sn) return null; if(typeof sn.exists === 'function' ? !sn.exists() : sn.exists === false) return null; const d = typeof sn.data === 'function' ? sn.data() : sn.data; return d && typeof d === 'object' ? d : null; }catch(e){ return null; } };
  const KTDB = {plan: null, mine: null, gotPlan: false, gotMine: false, planDirty: false, mineDirty: false, oldPlan: false, oldMine: false};
  const ktPushPlan = () => { if(!KTDB.plan || !KTDB.gotPlan){ KTDB.planDirty = true; return; } KTDB.planDirty = false;
    return KTDB.plan.set({weeks: KT.weeks, ticks: KT.ticks, t: Date.now()}).then(() => true, () => { KTDB.planDirty = true; ktMsg('Could not save the week plan. Check the connection.'); return false; }); };
  const ktPushMine = () => { if(!KTDB.mine || !KTDB.gotMine){ KTDB.mineDirty = true; return; } KTDB.mineDirty = false;
    return KTDB.mine.set({v: JSON.stringify(KT.saved), t: Date.now()}).then(() => true, () => { KTDB.mineDirty = true; return false; }); };
  // the heart: a recipe is a favourite (this person's own) when its heart is filled; pressing it toggles
  const KT_HEART = '<svg class="kt-hico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.5 1.1 4.8 2.8 1.3-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';
  const ktHeart = r => { const on = !!KT.saved[r.id], why = (on ? 'Remove ' : 'Add ') + r.name + (on ? ' from favorites' : ' to favorites'); return `<button class="kt-heart" type="button" data-kt-heart="${esc(r.id)}" aria-pressed="${on}" title="${esc(why)}" aria-label="${esc(why)}">${KT_HEART}</button>`; };
  const ktMsg = t => { KV.shopMsg = t; try{ ktPaint(); }catch(e){} };
  // once both parts of the old browser copy are in the database, it is removed from the browser
  const ktDropOld = () => { if(ktOld && KTDB.oldPlan && KTDB.oldMine){ try{ localStorage.removeItem(KT_KEY); }catch(e){} ktOld = null; } };
  const ktSave = () => { ktPushPlan(); ktPushMine(); };
  DB_HOOKS.push(async (db, user) => {
    // the household's week plans and ticks, live
    KTDB.plan = db.doc('objects/kitchen');
    KTDB.plan.onSnapshot(sn => {
      const d = ktDoc(sn) || {}, first = !KTDB.gotPlan, before = {weeks: KT.weeks, ticks: KT.ticks};
      KT.weeks = JSON.parse(JSON.stringify(ktObj(d.weeks))); KT.ticks = JSON.parse(JSON.stringify(ktObj(d.ticks))); KTDB.gotPlan = true;   // own copies
      if(first){
        if(KTDB.planDirty){ ktFill(KT.weeks, before.weeks); ktFill(KT.ticks, before.ticks); }   // changed before it loaded
        const add = ktOld && (ktFill(KT.weeks, ktOld.weeks) | ktFill(KT.ticks, ktOld.ticks));
        if(add || KTDB.planDirty){ const p = ktPushPlan(); if(p) p.then(ok => { if(ok){ KTDB.oldPlan = true; ktDropOld(); } }); }
        else { KTDB.oldPlan = true; ktDropOld(); }
      }
      try{ ktPaint(); }catch(e){}
    });
    // this person's favourites
    let id = null; try{ id = user ? await user.id() : null; }catch(e){}
    if(!id){ KTDB.gotMine = true; return; }
    KTDB.mine = db.collection('data/users/' + id).doc('kitchen-saved');
    try{
      const d = ktDoc(await KTDB.mine.get()); let saved = {};
      try{ saved = ktObj(d && typeof d.v === 'string' ? JSON.parse(d.v) : null); }catch(e){}
      Object.keys(KT.saved).forEach(k => { if(saved[k] === undefined) saved[k] = KT.saved[k]; });   // ticked before it loaded
      KT.saved = saved; KTDB.gotMine = true;
      const add = ktOld && ktFill(KT.saved, ktOld.saved);
      if(add || KTDB.mineDirty){ const ok = await ktPushMine(); if(ok){ KTDB.oldMine = true; ktDropOld(); } }
      else { KTDB.oldMine = true; ktDropOld(); }
    }catch(e){}
    try{ ktPaint(); }catch(e){}
  });
  // count the recipes only now that the saved ones are loaded
  try{ if(syncClassSkill()) saveP(); }catch(e){}
  const KV = {tab: 'recipes', cat: 'All', q: '', max: 999, fav: false, sel: null, serv: 4, checked: {}, wkStart: null, undo: null, msg: '', formOpen: false, finding: false, findMsg: '', draft: null};
  const ktMonday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const ktIsoParts = mon => { const t = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3), y = t.getFullYear(), j1 = new Date(y, 0, 1); return [y, Math.floor(Math.round((t - j1) / 864e5) / 7) + 1]; };
  const ktKey = mon => { const p = ktIsoParts(mon); return p[0] + '-W' + String(p[1]).padStart(2, '0'); };
  const ktIsoMonday = (y, n) => { const m = ktMonday(new Date(y, 0, 4)); return new Date(m.getFullYear(), m.getMonth(), m.getDate() + (n - 1) * 7); };
  const ktAmt = (a, unit, f) => { if(a == null) return ''; let v = a * f; if(unit === 'g' || unit === 'ml'){ v = v >= 50 ? Math.round(v / 5) * 5 : Math.round(v); return v + ' ' + unit; } return String(Math.round(v * 2) / 2); };
  const ktQty = (n, unit) => n == null ? '' : unit === 'g' || unit === 'ml' ? (n >= 1000 ? (Math.round(n / 10) / 100) + (unit === 'g' ? ' kg' : ' l') : ktAmt(n, unit, 1)) : String(Math.round(n * 2) / 2);
  const ktParseIng = text => text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)?\s+(.+)$/i);
    if(!m) return [null, '', l];
    let n = parseFloat(m[1].replace(',', '.')), u = (m[2] || '').toLowerCase();
    if(u === 'kg'){ n *= 1000; u = 'g'; } else if(u === 'l'){ n *= 1000; u = 'ml'; }
    return [n, u, m[3]];
  });
  const ktVisible = () => {
    const q = KV.q.trim().toLowerCase();
    return ktAll().filter(r => (KV.cat === 'All' || r.cat === KV.cat) && r.time <= KV.max && (!KV.fav || KT.saved[r.id]) && (!q || (r.name + ' ' + r.ing.map(i => i[2]).join(' ')).toLowerCase().includes(q)));
  };
  let ktBox = null;
  function ktHead(){
    const tabs = [['recipes', 'Recipes'], ['manage', 'All recipes'], ['week', 'Week plan']];
    return `<div class="kt-tabs" role="tablist">${tabs.map(t => `<button class="chip kt-chip" type="button" role="tab" data-kt-tab="${t[0]}" aria-pressed="${KV.tab === t[0]}">${t[1]}</button>`).join('')}<button class="nb kt-goshop" type="button" data-kt-goshop="1" title="Go to Shopping lists"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.4l2.1 11.2a1.5 1.5 0 0 0 1.5 1.2h8a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>Go to Shopping lists</button></div>`;
  }
  function ktRecipes(){
    const v = ktVisible(), R = ktAll();
    const avg = v.length ? Math.round(v.reduce((a, r) => a + r.time, 0) / v.length) : 0;
    const fast = v.slice().sort((a, b) => a.time - b.time)[0];
    const saved = Object.keys(KT.saved).filter(k => KT.saved[k] && R.some(r => r.id === k)).length;
    const r = R.find(x => x.id === KV.sel) || null;
    const stats = `<div class="kt-stats"><div><span>Showing</span><b>${v.length} of ${R.length}</b></div><div><span>Average time</span><b>${v.length ? avg : '–'} min</b></div><div><span>Quickest</span><b>${fast ? fast.time + ' min' : '–'}</b>${fast ? `<small>${esc(fast.name)}</small>` : ''}</div><div><span>Favorites</span><b>${saved}</b></div></div>`;
    const controls = `<div class="kt-controls"><input class="txt" type="search" id="ktQ" placeholder="Search recipes or ingredients" aria-label="Search recipes or ingredients" value="${esc(KV.q)}"><select class="txt" id="ktT" aria-label="Maximum time"><option value="999"${KV.max === 999 ? ' selected' : ''}>Any time</option><option value="30"${KV.max === 30 ? ' selected' : ''}>Up to 30 min</option><option value="45"${KV.max === 45 ? ' selected' : ''}>Up to 45 min</option></select>${['All', ...ktCats()].map(c => `<button class="chip kt-chip" type="button" data-kt-cat="${c}" aria-pressed="${KV.cat === c}">${c}</button>`).join('')}<button class="chip kt-chip" type="button" id="ktFav" aria-pressed="${KV.fav}">${KT_HEART}Favorites</button></div>`;
    const list = v.length ? v.map(x => `<div class="kt-cardwrap">${ktHeart(x)}<button class="kt-card" type="button" data-kt-id="${esc(x.id)}" aria-pressed="${KV.sel === x.id}"><span class="kt-cardcat"><span>${esc(x.cat)}</span></span><b>${esc(x.name)}</b><span class="kt-bar"><i style="width:${Math.min(100, Math.round(x.time / 60 * 100))}%"></i></span><span class="muted small">${x.time} min · ${esc(x.level)}${x.kids ? ' · Kid friendly' : ''}</span></button></div>`).join('') : '<p class="muted">No recipes match these filters.</p>';
    let detail = '<p class="muted">Choose a recipe to see the details.</p>';
    if(r){
      const f = KV.serv / (r.base || 4), ck = KV.checked[r.id] || {};
      detail = `<div class="kt-dtop"><div><span class="muted small">${esc(r.cat)}</span><h4 class="kt-title">${esc(r.name)}</h4><span class="muted small">${r.time} min · ${esc(r.level)}</span></div><span><button class="nb" type="button" data-kt-edit="${esc(r.id)}">Edit</button> ${ktHeart(r)}</span></div>
        <div class="kt-serv"><span>Servings</span><button class="nb" type="button" id="ktMinus" aria-label="Fewer servings">&minus;</button><output>${KV.serv}</output><button class="nb" type="button" id="ktPlus" aria-label="More servings">+</button><span class="muted small">Tick items as you gather them</span></div>
        <h5 class="kt-h">Ingredients</h5><ul class="kt-ing">${r.ing.map((i, n) => `<li><label><input type="checkbox" data-kt-n="${n}"${ck[n] ? ' checked' : ''}><span>${i[0] == null ? '' : `<b>${ktAmt(i[0], i[1], f)}</b> `}${esc(i[2])}</span></label></li>`).join('')}</ul>
        <h5 class="kt-h">Method</h5><ol class="kt-steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
    }
    return stats + controls + `<div class="kt-main"><div class="kt-list">${list}</div><div class="kt-detail">${detail}</div></div>`;
  }
  function ktManage(){
    const R = ktAll();
    const d = KV.draft || {name: '', cat: 'Dinner', time: 30, level: 'Easy', kids: true, ing: '', steps: ''};
    const form = KV.formOpen ? `<div class="kt-form"><label>Recipe name<input class="txt" type="text" id="kfName" maxlength="80" value="${esc(d.name)}"></label>
      <div class="kt-row"><label>Category<select class="txt" id="kfCat">${ktCats().map(c => `<option${c === d.cat ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      <label>Total time (minutes)<input class="txt" type="number" id="kfTime" min="1" max="600" value="${d.time}"></label>
      <label>Difficulty<select class="txt" id="kfLevel">${ktLevels().map(c => `<option${c === d.level ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="kt-check"><input type="checkbox" id="kfKids"${d.kids ? ' checked' : ''}> Kid friendly</label></div>
      <label>Ingredients, one per line (for four people)<textarea class="txt" id="kfIng" rows="5" placeholder="400 g penne&#10;2 garlic cloves&#10;150 ml cream">${esc(d.ing)}</textarea></label>
      <label>Method, one step per line<textarea class="txt" id="kfSteps" rows="5" placeholder="Boil the pasta until just tender.&#10;Stir in the cream.">${esc(d.steps)}</textarea></label>
      <div class="kt-row"><button class="nb" type="button" id="kfAdd">Add recipe</button><button class="nb" type="button" id="kfCancel">Cancel</button><span class="muted small" id="kfErr" role="alert"></span></div></div>` : '';
    const rows = R.length ? R.map(r => `<li class="kt-rrow"><span class="kt-rname"><b>${esc(r.name)}</b><span class="muted small">${esc(r.cat)} · ${r.time} min · ${esc(r.level)}${r.kids ? ' · Kid friendly' : ''}</span></span><button class="nb" type="button" data-kt-edit="${esc(r.id)}">Edit</button><button class="icon item-del" type="button" data-kt-del="${esc(r.id)}" aria-label="Remove ${esc(r.name)}" data-cfm="“${esc(r.name)}” will be removed. You can undo it right after.">&times;</button></li>`).join('') : '<li class="muted">The board is empty. Add your first recipe.</li>';
    return `<div class="kt-row kt-between"><span class="muted">${R.length} ${R.length === 1 ? 'recipe' : 'recipes'} on the board</span><button class="nb" type="button" id="ktAdd" aria-expanded="${KV.formOpen}">${KV.formOpen ? 'Close form' : 'Add a recipe'}</button></div>${form}<p class="muted small" aria-live="polite">${KV.msg}</p><ul class="kt-rlist">${rows}</ul>`;
  }
  function ktBuildShop(wk){
    const map = {}, all = ktAll(); let meals = 0;
    KT_DAYS.forEach((d, i) => KT_MEALS.forEach(m => {
      const r = all.find(x => x.id === wk[i + '-' + m[0]]); if(!r) return;
      meals++; const f = 4 / (r.base || 4);
      r.ing.forEach(g => { const nm = String(g[2]).split(',')[0].trim(), k = nm.toLowerCase() + '|' + g[1]; if(!map[k]) map[k] = {key: k, name: nm, unit: g[1], qty: null}; if(g[0] != null) map[k].qty = (map[k].qty || 0) + g[0] * f; });
    }));
    return {meals, items: Object.values(map).sort((a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1)};
  }
  let shopAddList = null; // set by Journey > Shopping lists: creates (or refreshes) a list from the Cooking week plan
  function ktWeek(){
    if(!KV.wkStart) KV.wkStart = ktMonday(new Date());
    const ws = KV.wkStart, key = ktKey(ws), wk = KT.weeks[key] || {}, p = ktIsoParts(ws);
    const we = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 6), fm = (d, o) => d.toLocaleDateString('en-GB', o);
    const isCur = key === ktKey(ktMonday(new Date())), today = (new Date().getDay() + 6) % 7;
    const all = ktAll();
    let n = 0; KT_DAYS.forEach((d, i) => KT_MEALS.forEach(m => { if(all.some(r => r.id === wk[i + '-' + m[0]])) n++; }));
    const grid = KT_DAYS.map((d, i) => { const dd = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i);
      return `<div class="kt-day${i === today && isCur ? ' today' : ''}"><b>${d}<small>${fm(dd, {day: 'numeric', month: 'short'})}</small></b>${KT_MEALS.map(m => { const k = i + '-' + m[0]; return `<label>${m[1]}<select class="txt" data-kt-slot="${k}" aria-label="${d} ${m[0]}"><option value="">Choose a recipe</option>${all.map(r => `<option value="${esc(r.id)}"${r.id === wk[k] ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>`; }).join('')}</div>`; }).join('');
    const shop = ktBuildShop(wk);
    const sl = shop.items.length ? shop.items.map(it => `<li><label><input type="checkbox" data-kt-k="${esc(it.key)}"${KT.ticks[key + '~' + it.key] ? ' checked' : ''}><span>${it.qty == null ? '' : `<b>${ktQty(it.qty, it.unit)}</b> `}${esc(it.name)}</span></label></li>`).join('') : '<li class="muted">Pick meals above and the ingredients will be listed here.</li>';
    return `<div class="kt-row"><button class="nb" type="button" id="kwPrev" aria-label="Previous week">&larr; Prev</button><b class="kt-wlabel">Week ${p[1]} · ${fm(ws, {day: 'numeric', month: 'short'})} – ${fm(we, {day: 'numeric', month: 'short', year: 'numeric'})}</b><button class="nb" type="button" id="kwNext" aria-label="Next week">Next &rarr;</button><button class="nb" type="button" id="kwThis">This week</button><label class="kt-wnum">Go to week <input class="txt" type="number" id="kwNum" min="1" max="53" value="${p[1]}"></label><button class="nb" type="button" id="kwClear">Clear week</button></div>
      <p class="muted small" aria-live="polite">${n} of ${KT_DAYS.length * KT_MEALS.length} meals planned ${KV.undo ? '<button class="nb" type="button" id="kwUndo">Undo</button>' : ''}</p>
      <div class="kt-wgrid">${grid}</div>
      <div class="kt-row kt-between"><h5 class="kt-h" style="margin:0">Shopping list</h5>${shop.items.length ? '<span><button class="nb primary" type="button" id="kwShop">Create shopping list</button> <button class="nb" type="button" id="kwUntick">Untick all</button></span>' : ''}</div>
      ${KV.shopMsg ? `<p class="muted small" aria-live="polite">${esc(KV.shopMsg)}</p>` : ''}
      <p class="muted small">${shop.meals ? 'Ingredients for ' + shop.meals + (shop.meals === 1 ? ' meal' : ' meals') + ', for four people' : ''}</p><ul class="kt-shop">${sl}</ul>`;
  }
  // a recipe moved from the old recipe list may have a new id (recipeId is the old one): the week plans and Saved follow it
  function ktFollowIds(){
    const all = ktAll(), now = id => { if(!id || all.some(r => r.id === id)) return id; const r = all.find(x => x.old === id); return r ? r.id : id; };
    let ch = false;
    Object.values(KT.weeks).forEach(wk => Object.keys(wk).forEach(k => { const n = now(wk[k]); if(n !== wk[k]){ wk[k] = n; ch = true; } }));
    Object.keys(KT.saved).forEach(k => { const n = now(k); if(n !== k){ KT.saved[n] = KT.saved[k]; delete KT.saved[k]; ch = true; } });
    if(ch) ktSave();
  }
  function ktPaint(){
    if(!ktBox || !document.contains(ktBox)) return;
    ktFollowIds();
    const st = ktBox.querySelector('.kt-body');
    const keepFocus = document.activeElement && document.activeElement.id;
    const caret = document.activeElement && document.activeElement.selectionStart;
    ktBox.innerHTML = ktHead() + `<div class="kt-body">${KV.tab === 'recipes' ? ktRecipes() : KV.tab === 'manage' ? ktManage() : ktWeek()}</div>`;
    if(keepFocus){ const f = ktBox.querySelector('#' + keepFocus); if(f){ f.focus(); try{ if(caret != null) f.setSelectionRange(caret, caret); }catch(e){} } }
  }
  function ktSetWeek(mon){ KV.wkStart = mon; KV.undo = null; ktPaint(); }
  function ktReadDraft(){
    const g = id => ktBox.querySelector('#' + id);
    if(!g('kfName')) return;
    KV.draft = {name: g('kfName').value, cat: g('kfCat').value, time: g('kfTime').value, level: g('kfLevel').value, kids: g('kfKids').checked, ing: g('kfIng').value, steps: g('kfSteps').value};
  }
  function mountKitchen(box){
    ktBox = box; ktPaint();
    box.addEventListener('input', e => {
      if(e.target.id === 'ktQ'){ KV.q = e.target.value; ktPaint(); }
    });
    box.addEventListener('change', e => {
      const t = e.target;
      if(t.id === 'ktT'){ KV.max = parseInt(t.value, 10); ktPaint(); return; }
      if(t.dataset.ktN != null){ const id = KV.sel; (KV.checked[id] = KV.checked[id] || {})[t.dataset.ktN] = t.checked; ktPaint(); return; }
      if(t.dataset.ktSlot){ const key = ktKey(KV.wkStart), wk = KT.weeks[key] = KT.weeks[key] || {}; if(t.value) wk[t.dataset.ktSlot] = t.value; else delete wk[t.dataset.ktSlot]; if(!Object.keys(wk).length) delete KT.weeks[key]; KV.undo = null; ktSave(); ktPaint(); return; }
      if(t.dataset.ktK){ const tk = ktKey(KV.wkStart) + '~' + t.dataset.ktK; if(t.checked) KT.ticks[tk] = true; else delete KT.ticks[tk]; ktSave(); return; }
      if(t.id === 'kwNum'){ const n = parseInt(t.value, 10); if(n >= 1 && n <= 53) ktSetWeek(ktIsoMonday(ktIsoParts(KV.wkStart)[0], n)); else ktPaint(); }
    });
    box.addEventListener('click', e => {
      const t = e.target.closest('button'); if(!t) return;
      if(t.dataset.ktTab){ if(KV.tab === 'manage') ktReadDraft(); KV.tab = t.dataset.ktTab; KV.msg = ''; ktPaint(); return; }
      if(t.dataset.ktCat){ KV.cat = t.dataset.ktCat; ktPaint(); return; }
      if(t.dataset.ktHeart){ const id = t.dataset.ktHeart; if(KT.saved[id]) delete KT.saved[id]; else KT.saved[id] = true; ktPushMine(); ktPaint(); return; }
      if(t.dataset.ktId){ KV.sel = t.dataset.ktId; KV.serv = 4; ktPaint(); return; }
      switch(t.id){
        case 'ktFav': KV.fav = !KV.fav; ktPaint(); return;
        case 'ktPlus': KV.serv = Math.min(12, KV.serv + 2); ktPaint(); return;
        case 'ktMinus': KV.serv = Math.max(2, KV.serv - 2); ktPaint(); return;

        case 'ktAdd': ktReadDraft(); KV.formOpen = !KV.formOpen; ktPaint(); return;
        case 'kfCancel': KV.formOpen = false; KV.draft = null; ktPaint(); return;
        case 'kfAdd': {
          ktReadDraft(); const d = KV.draft, name = d.name.trim(), time = parseInt(d.time, 10), ing = ktParseIng(d.ing), steps = d.steps.split('\n').map(l => l.trim()).filter(Boolean);
          const err = !name ? 'Give the recipe a name.' : !(time > 0) ? 'Enter the total time in minutes.' : !ing.length ? 'Add at least one ingredient.' : '';
          if(err){ ktBox.querySelector('#kfErr').textContent = err; return; }
          const it = stampNew({id: guid(), name, cls: GID.cls.recipe, meta: {}});
          Object.assign(it.meta, {[RCP.cat]: ktVlId(RCP_VL.cat.id, d.cat), [RCP.time]: String(time), [RCP.level]: ktVlId(RCP_VL.level.id, d.level), [RCP.kids]: !!d.kids,
            [RCP.serv]: '4', [RCP.ing]: d.ing.split('\n').map(l => l.trim()).filter(Boolean).join('\n'), [RCP.steps]: steps.join('\n')});
          K.items.push(it); save(); try{ render(); }catch(e){}
          KV.formOpen = false; KV.draft = null; KV.findMsg = ''; KV.undo = null; KV.msg = 'Added ' + esc(name) + '.'; ktPaint(); return;
        }
        case 'kwPrev': ktSetWeek(new Date(KV.wkStart.getFullYear(), KV.wkStart.getMonth(), KV.wkStart.getDate() - 7)); return;
        case 'kwNext': ktSetWeek(new Date(KV.wkStart.getFullYear(), KV.wkStart.getMonth(), KV.wkStart.getDate() + 7)); return;
        case 'kwThis': ktSetWeek(ktMonday(new Date())); return;
        case 'kwClear': { const key = ktKey(KV.wkStart); if(KT.weeks[key]){ KV.undo = {key, wk: KT.weeks[key]}; delete KT.weeks[key]; ktSave(); } ktPaint(); return; }
        case 'kwUndo': if(KV.undo){ KT.weeks[KV.undo.key] = KV.undo.wk; KV.undo = null; ktSave(); ktPaint(); } return;
        case 'kwShop': {
          const wk = KT.weeks[ktKey(KV.wkStart)] || {}, shop = ktBuildShop(wk), ip = ktIsoParts(KV.wkStart);
          if(!shop.items.length || typeof shopAddList !== 'function'){ KV.shopMsg = 'Plan some meals first.'; ktPaint(); return; }
          const name = 'Week ' + ip[1] + ' groceries', r = shopAddList(name, shop.items.map(it => (it.qty == null ? '' : ktQty(it.qty, it.unit) + ' ') + it.name));
          KV.shopMsg = (r.updated ? 'Updated' : 'Created') + ' "' + name + '" with ' + shop.items.length + ' items. Find it in Journey, Shopping lists.'; ktPaint(); return; }
        case 'kwUntick': { const pre = ktKey(KV.wkStart) + '~'; Object.keys(KT.ticks).forEach(k => { if(k.indexOf(pre) === 0) delete KT.ticks[k]; }); ktSave(); ktPaint(); return; }
      }
      if(t.dataset.ktDel){
        const it = K.items.find(x => x.id === t.dataset.ktDel && x.cls === GID.cls.recipe); if(!it) return;
        K.items = K.items.filter(x => x !== it); delete KT.saved[it.id]; if(KV.sel === it.id) KV.sel = null;
        KV.lastRemoved = it; ktSave(); save(); try{ render(); }catch(e){}
        KV.msg = 'Removed ' + esc(it.name) + '. <button class="nb" type="button" id="ktUndo">Undo</button>'; ktPaint(); return;
      }
      if(t.id === 'ktUndo' && KV.lastRemoved){ if(!K.items.some(x => x.id === KV.lastRemoved.id)) K.items.push(KV.lastRemoved); KV.lastRemoved = null; save(); try{ render(); }catch(e){} KV.msg = 'Restored.'; ktPaint(); return; }
      // a recipe opens as its Metadata Card, with every property of the Recipe class
      if(t.dataset.ktEdit){ itDlg.addEventListener('close', () => ktPaint(), {once: true}); openItem(t.dataset.ktEdit); }
    });
  }
  registerModule('cooking', {mount: host => { host.innerHTML = '<section class="kt-wrap" id="profKitchen" aria-label="Kitchen"></section>'; mountKitchen(host.firstChild); }, refresh: () => ktPaint()});
