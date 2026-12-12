// Hearthlog: Cooking profession: kitchen board, recipes, week plan.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- Cooking: kitchen board (recipes, week plan, shopping list) ----------
  document.addEventListener('click', e => { if(!(e.target.closest && e.target.closest('[data-kt-goshop]'))) return; const j = document.querySelector('[data-tab="journey"]'); if(j) j.click(); setTimeout(() => { const b = document.getElementById('jrShopBtn'); if(b) b.click(); window.scrollTo(0, 0); }, 0); });
  const KT_KEY = 'hearthbook-kitchen-v1';
  const KT_DEFAULT = [
    {id:'tomato-pasta',name:'Creamy tomato pasta',cat:'Dinner',time:25,level:'Easy',kids:true,base:4,ing:[[400,'g','penne'],[400,'g','canned crushed tomatoes'],[1,'','onion, finely chopped'],[2,'','garlic cloves'],[150,'ml','cream'],[30,'g','grated parmesan'],[30,'ml','olive oil'],[5,'g','salt']],steps:['Boil the pasta in salted water until just tender, about 10 minutes. Keep 100 ml of the cooking water.','Soften the onion in the oil over medium heat for 5 minutes, then add the garlic for 1 minute.','Add the tomatoes and simmer for 10 minutes. Stir in the cream and parmesan.','Toss the drained pasta in the sauce, loosening with cooking water if needed.']},
    {id:'salmon-tray',name:'Oven salmon with potatoes',cat:'Dinner',time:40,level:'Easy',kids:true,base:4,ing:[[600,'g','salmon fillets'],[800,'g','potatoes, cut in wedges'],[300,'g','broccoli florets'],[30,'ml','olive oil'],[1,'','lemon'],[5,'g','salt']],steps:['Heat the oven to 200 °C. Toss the potatoes with half the oil and the salt on a tray and roast for 20 minutes.','Add the broccoli to the tray and place the salmon on top. Drizzle with the remaining oil.','Roast for 12 to 15 minutes until the salmon flakes easily.','Serve with lemon squeezed over.']},
    {id:'fried-rice',name:'Chicken fried rice',cat:'Dinner',time:25,level:'Easy',kids:true,base:4,ing:[[300,'g','rice, uncooked'],[400,'g','chicken breast, diced'],[3,'','eggs'],[200,'g','frozen peas and carrots'],[45,'ml','soy sauce'],[30,'ml','neutral oil'],[3,'','spring onions, sliced']],steps:['Cook the rice, spread it on a tray and let it cool for 10 minutes. Day-old rice works best.','Fry the chicken in half the oil until golden and cooked through. Set aside.','Scramble the eggs in the pan, then add the vegetables and rice with the remaining oil.','Return the chicken, add the soy sauce and stir for 3 minutes. Top with spring onions.']},
    {id:'lentil-soup',name:'Red lentil soup',cat:'Soup',time:35,level:'Easy',kids:true,base:4,ing:[[250,'g','red lentils, rinsed'],[1,'','onion, chopped'],[2,'','carrots, diced'],[2,'','garlic cloves'],[1000,'ml','vegetable stock'],[200,'ml','coconut milk'],[5,'g','ground cumin'],[1,'','lemon, juiced']],steps:['Soften the onion, carrots and garlic in a little oil for 6 minutes. Stir in the cumin.','Add the lentils and stock. Simmer for 20 minutes until the lentils collapse.','Stir in the coconut milk and blend until smooth, or leave some texture.','Finish with lemon juice and salt to taste.']},
    {id:'makaronilaatikko',name:'Makaronilaatikko',cat:'Dinner',time:60,level:'Easy',kids:true,base:4,ing:[[250,'g','macaroni'],[500,'g','beef mince'],[1,'','onion, finely chopped'],[30,'ml','oil or butter for frying'],[3,'','eggs'],[500,'ml','milk'],[100,'g','grated cheese'],[8,'g','salt'],[1,'g','black pepper']],steps:['Heat the oven to 200 °C and grease a 2 litre baking dish.','Boil the macaroni in salted water for about 2 minutes less than the packet says, then drain.','Fry the onion in the oil until soft, add the mince and brown it for 8 minutes. Season with half the salt and the pepper.','Mix the macaroni and mince in the dish. Whisk the eggs, milk and remaining salt, and pour over. Sprinkle with the cheese.','Bake for 35 to 40 minutes until set and golden. Rest for 5 minutes, then serve with ketchup or lingonberry jam.']},
    {id:'meatballs',name:'Meatballs and mash',cat:'Dinner',time:50,level:'Medium',kids:true,base:4,ing:[[500,'g','beef mince'],[1,'','egg'],[80,'ml','milk'],[40,'g','breadcrumbs'],[1,'','onion, grated'],[1000,'g','potatoes, peeled'],[50,'g','butter'],[150,'ml','warm milk for the mash'],[5,'g','salt']],steps:['Mix the breadcrumbs with the milk and let them soak for 5 minutes. Combine with the mince, egg, onion and half the salt.','Roll into 20 balls. Fry in batches over medium heat for 8 to 10 minutes until browned and cooked through.','Boil the potatoes for 20 minutes until soft. Drain and mash with the butter, warm milk and remaining salt.','Serve together with a spoonful of lingonberry jam if you like.']},
    {id:'overnight-oats',name:'Berry overnight oats',cat:'Breakfast',time:10,level:'Easy',kids:true,base:4,ing:[[160,'g','rolled oats'],[500,'ml','milk'],[250,'g','plain yoghurt'],[40,'g','honey'],[200,'g','berries']],steps:['Stir the oats, milk, yoghurt and honey together in a large jar or bowl.','Cover and chill for at least 8 hours.','Loosen with a splash of milk, then top with the berries.']},
    {id:'banana-muffins',name:'Banana oat muffins',cat:'Baking',time:35,level:'Easy',kids:true,base:4,ing:[[300,'g','ripe bananas (about 3)'],[200,'g','rolled oats'],[2,'','eggs'],[80,'ml','neutral oil'],[80,'g','sugar'],[10,'g','baking powder'],[100,'g','chocolate chips']],steps:['Heat the oven to 180 °C and line a 12-hole muffin tin.','Mash the bananas, then mix in the eggs, oil and sugar. Fold in the oats, baking powder and chocolate chips.','Divide between the holes and bake for 20 minutes until golden and springy.','Cool for 10 minutes before serving. They freeze well.']}
  ];
  const KT_CATS = ['All','Breakfast','Dinner','Soup','Baking'];
  const KT_DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const KT_MEALS = [['lunch','Lunch'],['dinner','Dinner']];
  let KT = {recipes: [], saved: {}, weeks: {}, ticks: {}};
  // every recipe is of class Recipe; recipes saved before classes existed are set here
  recipesRef = () => { KT.recipes.forEach(r => { r.cls = GID.cls.recipe; }); return KT.recipes; };
  // recipes are known now: remove duplicate classes, then count them for the skill rules and the class list
  dedupeClasses();
  paintClasses();
  render();
  try{
    const o = JSON.parse(localStorage.getItem(KT_KEY) || 'null');
    if(o && typeof o === 'object'){
      if(Array.isArray(o.recipes) && o.recipes.length && o.recipes.every(r => r && typeof r.id === 'string' && Array.isArray(r.ing) && Array.isArray(r.steps))) OB.legacy.recipes = o.recipes;
      if(o.saved && typeof o.saved === 'object') KT.saved = o.saved;
      if(o.weeks && typeof o.weeks === 'object') KT.weeks = o.weeks;
      if(o.ticks && typeof o.ticks === 'object') KT.ticks = o.ticks;
    }
  }catch(e){}
  KT.recipes = [];
  const ktSave = () => { try{ localStorage.setItem(KT_KEY, JSON.stringify({...KT, recipes: []})); }catch(e){} obPush('recipes'); };
  // one-time: delete every recipe (and the meal plans and ticks that pointed at them)
  try{
    if(!localStorage.getItem('hearthbook-recipes-cleared-v1')){
      KT.recipes = []; KT.saved = {}; KT.weeks = {}; KT.ticks = {};
      localStorage.setItem('hearthbook-recipes-cleared-v1', '1'); ktSave();
    }
  }catch(e){}
  // count the recipes only now that the saved ones are loaded
  try{ if(syncClassSkill()) saveP(); }catch(e){}
  const KV = {tab: 'recipes', cat: 'All', q: '', max: 999, fav: false, sel: null, serv: 4, checked: {}, wkStart: null, undo: null, msg: '', formOpen: false, finding: false, findMsg: '', draft: null};
  const ktMonday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const ktIsoParts = mon => { const t = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3), y = t.getFullYear(), j1 = new Date(y, 0, 1); return [y, Math.floor(Math.round((t - j1) / 864e5) / 7) + 1]; };
  const ktKey = mon => { const p = ktIsoParts(mon); return p[0] + '-W' + String(p[1]).padStart(2, '0'); };
  const ktIsoMonday = (y, n) => { const m = ktMonday(new Date(y, 0, 4)); return new Date(m.getFullYear(), m.getMonth(), m.getDate() + (n - 1) * 7); };
  const ktAmt = (a, unit, f) => { let v = a * f; if(unit === 'g' || unit === 'ml'){ v = v >= 50 ? Math.round(v / 5) * 5 : Math.round(v); return v + ' ' + unit; } return String(Math.round(v * 2) / 2); };
  const ktQty = (n, unit) => unit === 'g' || unit === 'ml' ? (n >= 1000 ? (Math.round(n / 10) / 100) + (unit === 'g' ? ' kg' : ' l') : ktAmt(n, unit, 1)) : String(Math.round(n * 2) / 2);
  const ktParseIng = text => text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)?\s+(.+)$/i);
    if(!m) return [1, '', l];
    let n = parseFloat(m[1].replace(',', '.')), u = (m[2] || '').toLowerCase();
    if(u === 'kg'){ n *= 1000; u = 'g'; } else if(u === 'l'){ n *= 1000; u = 'ml'; }
    return [n, u, m[3]];
  });
  const ktVisible = () => {
    const q = KV.q.trim().toLowerCase();
    return KT.recipes.filter(r => (KV.cat === 'All' || r.cat === KV.cat) && r.time <= KV.max && (!KV.fav || KT.saved[r.id]) && (!q || (r.name + ' ' + r.ing.map(i => i[2]).join(' ')).toLowerCase().includes(q)));
  };
  let ktBox = null;
  function ktHead(){
    const tabs = [['recipes', 'Recipes'], ['manage', 'All recipes'], ['week', 'Week plan']];
    return `<div class="kt-tabs" role="tablist">${tabs.map(t => `<button class="chip kt-chip" type="button" role="tab" data-kt-tab="${t[0]}" aria-pressed="${KV.tab === t[0]}">${t[1]}</button>`).join('')}<button class="nb kt-goshop" type="button" data-kt-goshop="1" title="Go to Shopping lists"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.4l2.1 11.2a1.5 1.5 0 0 0 1.5 1.2h8a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>Go to Shopping lists</button></div>`;
  }
  function ktRecipes(){
    const v = ktVisible(), R = KT.recipes;
    const avg = v.length ? Math.round(v.reduce((a, r) => a + r.time, 0) / v.length) : 0;
    const fast = v.slice().sort((a, b) => a.time - b.time)[0];
    const saved = Object.keys(KT.saved).filter(k => KT.saved[k] && R.some(r => r.id === k)).length;
    const r = R.find(x => x.id === KV.sel) || null;
    const stats = `<div class="kt-stats"><div><span>Showing</span><b>${v.length} of ${R.length}</b></div><div><span>Average time</span><b>${v.length ? avg : '–'} min</b></div><div><span>Quickest</span><b>${fast ? fast.time + ' min' : '–'}</b>${fast ? `<small>${esc(fast.name)}</small>` : ''}</div><div><span>Saved</span><b>${saved}</b></div></div>`;
    const controls = `<div class="kt-controls"><input class="txt" type="search" id="ktQ" placeholder="Search recipes or ingredients" aria-label="Search recipes or ingredients" value="${esc(KV.q)}"><select class="txt" id="ktT" aria-label="Maximum time"><option value="999"${KV.max === 999 ? ' selected' : ''}>Any time</option><option value="30"${KV.max === 30 ? ' selected' : ''}>Up to 30 min</option><option value="45"${KV.max === 45 ? ' selected' : ''}>Up to 45 min</option></select>${KT_CATS.map(c => `<button class="chip kt-chip" type="button" data-kt-cat="${c}" aria-pressed="${KV.cat === c}">${c}</button>`).join('')}<button class="chip kt-chip" type="button" id="ktFav" aria-pressed="${KV.fav}">Saved only</button></div>`;
    const list = v.length ? v.map(x => `<button class="kt-card" type="button" data-kt-id="${esc(x.id)}" aria-pressed="${KV.sel === x.id}"><span class="kt-cardcat"><span>${esc(x.cat)}</span>${KT.saved[x.id] ? '<span>Saved</span>' : ''}</span><b>${esc(x.name)}</b><span class="kt-bar"><i style="width:${Math.min(100, Math.round(x.time / 60 * 100))}%"></i></span><span class="muted small">${x.time} min · ${esc(x.level)}${x.kids ? ' · Kid friendly' : ''}</span></button>`).join('') : '<p class="muted">No recipes match these filters.</p>';
    let detail = '<p class="muted">Choose a recipe to see the details.</p>';
    if(r){
      const f = KV.serv / (r.base || 4), ck = KV.checked[r.id] || {};
      detail = `<div class="kt-dtop"><div><span class="muted small">${esc(r.cat)}</span><h4 class="kt-title">${esc(r.name)}</h4><span class="muted small">${r.time} min · ${esc(r.level)}</span></div><button class="nb" type="button" id="ktSave" aria-pressed="${!!KT.saved[r.id]}">${KT.saved[r.id] ? 'Saved' : 'Save'}</button></div>
        <div class="kt-serv"><span>Servings</span><button class="nb" type="button" id="ktMinus" aria-label="Fewer servings">&minus;</button><output>${KV.serv}</output><button class="nb" type="button" id="ktPlus" aria-label="More servings">+</button><span class="muted small">Tick items as you gather them</span></div>
        <h5 class="kt-h">Ingredients</h5><ul class="kt-ing">${r.ing.map((i, n) => `<li><label><input type="checkbox" data-kt-n="${n}"${ck[n] ? ' checked' : ''}><span><b>${ktAmt(i[0], i[1], f)}</b> ${esc(i[2])}</span></label></li>`).join('')}</ul>
        <h5 class="kt-h">Method</h5><ol class="kt-steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
    }
    return stats + controls + `<div class="kt-main"><div class="kt-list">${list}</div><div class="kt-detail">${detail}</div></div>`;
  }
  function ktManage(){
    const R = KT.recipes;
    const d = KV.draft || {name: '', cat: 'Dinner', time: 30, level: 'Easy', kids: true, ing: '', steps: ''};
    const form = KV.formOpen ? `<div class="kt-form"><label>Recipe name<input class="txt" type="text" id="kfName" maxlength="80" value="${esc(d.name)}"></label>
      <div class="kt-row"><label>Category<select class="txt" id="kfCat">${KT_CATS.slice(1).map(c => `<option${c === d.cat ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      <label>Total time (minutes)<input class="txt" type="number" id="kfTime" min="1" max="600" value="${d.time}"></label>
      <label>Difficulty<select class="txt" id="kfLevel">${['Easy', 'Medium', 'Hard'].map(c => `<option${c === d.level ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="kt-check"><input type="checkbox" id="kfKids"${d.kids ? ' checked' : ''}> Kid friendly</label></div>
      <label>Ingredients, one per line (for four people)<textarea class="txt" id="kfIng" rows="5" placeholder="400 g penne&#10;2 garlic cloves&#10;150 ml cream">${esc(d.ing)}</textarea></label>
      <label>Method, one step per line<textarea class="txt" id="kfSteps" rows="5" placeholder="Boil the pasta until just tender.&#10;Stir in the cream.">${esc(d.steps)}</textarea></label>
      <div class="kt-row"><button class="nb" type="button" id="kfAdd">Add recipe</button><button class="nb" type="button" id="kfCancel">Cancel</button><span class="muted small" id="kfErr" role="alert"></span></div></div>` : '';
    const rows = R.length ? R.map(r => `<li class="kt-rrow"><span class="kt-rname"><b>${esc(r.name)}</b><span class="muted small">${esc(r.cat)} · ${r.time} min · ${esc(r.level)}${r.kids ? ' · Kid friendly' : ''}</span></span><button class="icon item-del" type="button" data-kt-del="${esc(r.id)}" aria-label="Remove ${esc(r.name)}">&times;</button></li>`).join('') : '<li class="muted">The board is empty. Add your first recipe.</li>';
    return `<div class="kt-row kt-between"><span class="muted">${R.length} ${R.length === 1 ? 'recipe' : 'recipes'} on the board</span><button class="nb" type="button" id="ktAdd" aria-expanded="${KV.formOpen}">${KV.formOpen ? 'Close form' : 'Add a recipe'}</button></div>${form}<p class="muted small" aria-live="polite">${KV.msg}</p><ul class="kt-rlist">${rows}</ul>`;
  }
  function ktBuildShop(wk){
    const map = {}; let meals = 0;
    KT_DAYS.forEach((d, i) => KT_MEALS.forEach(m => {
      const r = KT.recipes.find(x => x.id === wk[i + '-' + m[0]]); if(!r) return;
      meals++; const f = 4 / (r.base || 4);
      r.ing.forEach(g => { const nm = String(g[2]).split(',')[0].trim(), k = nm.toLowerCase() + '|' + g[1]; if(!map[k]) map[k] = {key: k, name: nm, unit: g[1], qty: 0}; map[k].qty += g[0] * f; });
    }));
    return {meals, items: Object.values(map).sort((a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1)};
  }
  let shopAddList = null; // set by Journey > Shopping lists: creates (or refreshes) a list from the Cooking week plan
  function ktWeek(){
    if(!KV.wkStart) KV.wkStart = ktMonday(new Date());
    const ws = KV.wkStart, key = ktKey(ws), wk = KT.weeks[key] || {}, p = ktIsoParts(ws);
    const we = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 6), fm = (d, o) => d.toLocaleDateString('en-GB', o);
    const isCur = key === ktKey(ktMonday(new Date())), today = (new Date().getDay() + 6) % 7;
    let n = 0; KT_DAYS.forEach((d, i) => KT_MEALS.forEach(m => { if(KT.recipes.some(r => r.id === wk[i + '-' + m[0]])) n++; }));
    const grid = KT_DAYS.map((d, i) => { const dd = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i);
      return `<div class="kt-day${i === today && isCur ? ' today' : ''}"><b>${d}<small>${fm(dd, {day: 'numeric', month: 'short'})}</small></b>${KT_MEALS.map(m => { const k = i + '-' + m[0]; return `<label>${m[1]}<select class="txt" data-kt-slot="${k}" aria-label="${d} ${m[0]}"><option value="">Choose a recipe</option>${KT.recipes.map(r => `<option value="${esc(r.id)}"${r.id === wk[k] ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>`; }).join('')}</div>`; }).join('');
    const shop = ktBuildShop(wk);
    const sl = shop.items.length ? shop.items.map(it => `<li><label><input type="checkbox" data-kt-k="${esc(it.key)}"${KT.ticks[key + '~' + it.key] ? ' checked' : ''}><span><b>${ktQty(it.qty, it.unit)}</b> ${esc(it.name)}</span></label></li>`).join('') : '<li class="muted">Pick meals above and the ingredients will be listed here.</li>';
    return `<div class="kt-row"><button class="nb" type="button" id="kwPrev" aria-label="Previous week">&larr; Prev</button><b class="kt-wlabel">Week ${p[1]} · ${fm(ws, {day: 'numeric', month: 'short'})} – ${fm(we, {day: 'numeric', month: 'short', year: 'numeric'})}</b><button class="nb" type="button" id="kwNext" aria-label="Next week">Next &rarr;</button><button class="nb" type="button" id="kwThis">This week</button><label class="kt-wnum">Go to week <input class="txt" type="number" id="kwNum" min="1" max="53" value="${p[1]}"></label><button class="nb" type="button" id="kwClear">Clear week</button></div>
      <p class="muted small" aria-live="polite">${n} of ${KT_DAYS.length * KT_MEALS.length} meals planned ${KV.undo ? '<button class="nb" type="button" id="kwUndo">Undo</button>' : ''}</p>
      <div class="kt-wgrid">${grid}</div>
      <div class="kt-row kt-between"><h5 class="kt-h" style="margin:0">Shopping list</h5>${shop.items.length ? '<span><button class="nb primary" type="button" id="kwShop">Create shopping list</button> <button class="nb" type="button" id="kwUntick">Untick all</button></span>' : ''}</div>
      ${KV.shopMsg ? `<p class="muted small" aria-live="polite">${esc(KV.shopMsg)}</p>` : ''}
      <p class="muted small">${shop.meals ? 'Ingredients for ' + shop.meals + (shop.meals === 1 ? ' meal' : ' meals') + ', for four people' : ''}</p><ul class="kt-shop">${sl}</ul>`;
  }
  // Each recipe is worth 1 skill point on the Cooking profession. p.recipeXp counts the recipes already credited, so adding or removing a recipe moves the skill by the difference.
  function syncRecipeXp(){
    // Cooking's skill now follows its class (see syncClassSkill).
  }
  function ktPaint(){
    syncRecipeXp();
    if(!ktBox) return;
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
      if(t.dataset.ktId){ KV.sel = t.dataset.ktId; KV.serv = 4; ktPaint(); return; }
      switch(t.id){
        case 'ktFav': KV.fav = !KV.fav; ktPaint(); return;
        case 'ktPlus': KV.serv = Math.min(12, KV.serv + 2); ktPaint(); return;
        case 'ktMinus': KV.serv = Math.max(2, KV.serv - 2); ktPaint(); return;
        case 'ktSave': KT.saved[KV.sel] = !KT.saved[KV.sel]; ktSave(); ktPaint(); return;
        case 'ktAdd': ktReadDraft(); KV.formOpen = !KV.formOpen; ktPaint(); return;
        case 'kfCancel': KV.formOpen = false; KV.draft = null; ktPaint(); return;
        case 'kfAdd': {
          ktReadDraft(); const d = KV.draft, name = d.name.trim(), time = parseInt(d.time, 10), ing = ktParseIng(d.ing), steps = d.steps.split('\n').map(l => l.trim()).filter(Boolean);
          const err = !name ? 'Give the recipe a name.' : !(time > 0) ? 'Enter the total time in minutes.' : !ing.length ? 'Add at least one ingredient.' : '';
          if(err){ ktBox.querySelector('#kfErr').textContent = err; return; }
          const id = guid();
          KT.recipes.push({id, name, cls: GID.cls.recipe, cat: d.cat, time, level: d.level, kids: d.kids, base: 4, ing, steps});
          ktSave(); KV.formOpen = false; KV.draft = null; KV.findMsg = ''; KV.undo = null; KV.msg = 'Added ' + esc(name) + '.'; ktPaint(); return;
        }
        case 'kwPrev': ktSetWeek(new Date(KV.wkStart.getFullYear(), KV.wkStart.getMonth(), KV.wkStart.getDate() - 7)); return;
        case 'kwNext': ktSetWeek(new Date(KV.wkStart.getFullYear(), KV.wkStart.getMonth(), KV.wkStart.getDate() + 7)); return;
        case 'kwThis': ktSetWeek(ktMonday(new Date())); return;
        case 'kwClear': { const key = ktKey(KV.wkStart); if(KT.weeks[key]){ KV.undo = {key, wk: KT.weeks[key]}; delete KT.weeks[key]; ktSave(); } ktPaint(); return; }
        case 'kwUndo': if(KV.undo){ KT.weeks[KV.undo.key] = KV.undo.wk; KV.undo = null; ktSave(); ktPaint(); } return;
        case 'kwShop': {
          const wk = KT.weeks[ktKey(KV.wkStart)] || {}, shop = ktBuildShop(wk), ip = ktIsoParts(KV.wkStart);
          if(!shop.items.length || typeof shopAddList !== 'function'){ KV.shopMsg = 'Plan some meals first.'; ktPaint(); return; }
          const name = 'Week ' + ip[1] + ' groceries', r = shopAddList(name, shop.items.map(it => ktQty(it.qty, it.unit) + ' ' + it.name));
          KV.shopMsg = (r.updated ? 'Updated' : 'Created') + ' "' + name + '" with ' + shop.items.length + ' items. Find it in Journey, Shopping lists.'; ktPaint(); return; }
        case 'kwUntick': { const pre = ktKey(KV.wkStart) + '~'; Object.keys(KT.ticks).forEach(k => { if(k.indexOf(pre) === 0) delete KT.ticks[k]; }); ktSave(); ktPaint(); return; }
      }
      if(t.dataset.ktDel){
        const i = KT.recipes.findIndex(r => r.id === t.dataset.ktDel); if(i < 0) return;
        const r = KT.recipes.splice(i, 1)[0]; delete KT.saved[r.id]; if(KV.sel === r.id) KV.sel = null;
        KV.lastRemoved = {r, i}; ktSave(); KV.msg = 'Removed ' + esc(r.name) + '. <button class="nb" type="button" id="ktUndo">Undo</button>'; ktPaint(); return;
      }
      if(t.id === 'ktUndo' && KV.lastRemoved){ KT.recipes.splice(Math.min(KV.lastRemoved.i, KT.recipes.length), 0, KV.lastRemoved.r); KV.lastRemoved = null; ktSave(); KV.msg = 'Restored.'; ktPaint(); }
    });
  }

  let profOpenId = null;
  // Banking: Subscriptions, Bills and Loans tabs, each a small list of name and monthly amount.
  const BK_TABS = [['subs', 'Subscriptions', 'Add a subscription'], ['bills', 'Bills', 'Add a bill'], ['loans', 'Loans', 'Add a loan']];
  let bkTab = 'subs';
  const eur = n => new Intl.NumberFormat(undefined, {style: 'currency', currency: 'EUR'}).format(n);
  function mountBank(box, p){
    p.bank = p.bank || {};
    const paint = () => {
      const [, label, ph] = BK_TABS.find(t => t[0] === bkTab);
      const list = p.bank[bkTab] = p.bank[bkTab] || [];
      const total = list.reduce((n, x) => n + (x.suspended ? 0 : (x.amount || 0)), 0);
      box.innerHTML = `<div class="kt-tabs" role="tablist">${BK_TABS.map(t => `<button class="chip kt-chip" type="button" role="tab" data-bk-tab="${t[0]}" aria-pressed="${bkTab === t[0]}">${t[1]}</button>`).join('')}</div>
      <ul class="bk-list">${list.length ? list.map(x => `<li class="${x.suspended ? 'bk-susp' : ''}${bkTab === 'subs' ? ' bk-has-susp' : ''}"><span class="bk-name">${esc(x.name)}${x.suspended ? ' <span class="muted small">(suspended)</span>' : ''}</span><span class="bk-amt">${eur(x.amount || 0)}</span>${bkTab === 'subs' ? `<button class="nb bk-circ" type="button" data-bk-susp="${x.id}" aria-label="${x.suspended ? 'Resume' : 'Suspend'} ${esc(x.name)}" title="${x.suspended ? 'Resume' : 'Suspend'}"><svg viewBox="0 0 24 24" aria-hidden="true">${x.suspended ? '<path d="M8 5.5v13l10-6.5z"/>' : '<path d="M9 6v12M15 6v12"/>'}</svg></button>` : ''}<button class="nb bk-circ" type="button" data-bk-del="${x.id}" aria-label="Remove ${esc(x.name)}" title="Remove">&times;</button></li>`).join('') : `<li class="muted">No ${label.toLowerCase()} yet.</li>`}</ul>
      ${list.length ? `<p class="bk-total"><span>Total per month</span><strong>${eur(total)}</strong></p>` : ''}
      <form class="bk-add" id="bkForm" autocomplete="off"><input class="txt" id="bkName" type="text" maxlength="60" placeholder="${ph}" aria-label="Name" required><input class="txt" id="bkAmt" type="number" min="0" step="0.01" placeholder="€ / month" aria-label="Amount per month" required><button class="nb primary" type="submit">Add</button></form>`;
    };
    box.onclick = e => {
      const t = e.target.closest('[data-bk-tab]'); if(t){ bkTab = t.dataset.bkTab; paint(); return; }
      const sp = e.target.closest('[data-bk-susp]'); if(sp){ const it = p.bank[bkTab].find(x => x.id === sp.dataset.bkSusp); if(it){ it.suspended = !it.suspended; saveP(); paint(); } return; }
      const d = e.target.closest('[data-bk-del]'); if(d){ p.bank[bkTab] = p.bank[bkTab].filter(x => x.id !== d.dataset.bkDel); saveP(); paint(); }
    };
    box.onsubmit = e => {
      e.preventDefault();
      const name = box.querySelector('#bkName').value.trim(), amount = parseFloat(box.querySelector('#bkAmt').value);
      if(!name || !(amount >= 0)) return;
      p.bank[bkTab].push({id: uid(), name, amount}); saveP(); paint();
    };
    paint();
  }
