// Hearthlog module: Fishing. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // Fishing: one item per fish species, with how many times it was sighted and caught.
  // General info for the fish cards. The list is a curated set of common Finnish species, not an official ranking.
  const FISH_INFO = [
    {name:"Perch", fi:"Ahven", sci:"Perca fluviatilis", habitat:"Lakes, rivers and brackish coastal waters across most of Finland.", about:"The national fish of Finland and the most common game fish in the country."},
    {name:"Pike", fi:"Hauki", sci:"Esox lucius", habitat:"Lakes, rivers and coastal waters throughout Finland.", about:"An ambush predator with a long, flat head and many sharp teeth. The second most common game fish after perch."},
    {name:"Pikeperch", fi:"Kuha", sci:"Sander lucioperca", habitat:"Large lakes and the Baltic coast, often in deeper open water.", about:"Also called zander. In 2020 it became the most valuable inland fish species in Finnish commercial fishing."},
    {name:"Roach", fi:"Särki", sci:"Rutilus rutilus", habitat:"Lakes and calm coastal waters, especially sheltered low-salinity bays.", about:"A common silver cyprinid, abundant in archipelago waters and often seen in shoals."},
    {name:"Bream", fi:"Lahna", sci:"Abramis brama", habitat:"Lakes, slow rivers and sheltered coastal bays.", about:"A deep-bodied cyprinid with a broad, flat profile, usually found in shoals."},
    {name:"European whitefish", fi:"Siika", sci:"Coregonus lavaretus", habitat:"Rivers, lakes and the Baltic coast throughout the country.", about:"A salmonid that lives in many kinds of water and is prized for its flesh."},
    {name:"Vendace", fi:"Muikku", sci:"Coregonus albula", habitat:"Large, deep lakes.", about:"A small schooling whitefish. By volume it was the most important inland species in Finnish commercial fishing in 2020."},
    {name:"Baltic herring", fi:"Silakka", sci:"Clupea harengus membras", habitat:"The open Baltic Sea and its coastal waters.", about:"The most important species for Finnish commercial fishing measured by weight."},
    {name:"Burbot", fi:"Made", sci:"Lota lota", habitat:"Cold lakes and rivers across the country.", about:"The only freshwater member of the cod family. It is mostly active at night and in winter."},
    {name:"Ruffe", fi:"Kiiski", sci:"Gymnocephalus cernua", habitat:"Lakes, rivers and brackish coastal areas, close to the bottom.", about:"A small, spiny-finned relative of the perch."},
    {name:"Rudd", fi:"Sulkava", sci:"Scardinius erythrophthalmus", habitat:"Lakes and slow, weedy waters.", about:"A silver cyprinid with red fins that often feeds near the surface among plants."},
    {name:"Crucian carp", fi:"Ruutana", sci:"Carassius carassius", habitat:"Shallow, weedy lakes and ponds.", about:"A small, hardy carp that tolerates low oxygen levels."},
    {name:"Tench", fi:"Suutari", sci:"Tinca tinca", habitat:"Weedy lakes, ponds and slow rivers.", about:"A thick-bodied, olive-coloured fish with small scales and red eyes. It hides among vegetation."},
    {name:"Brown trout", fi:"Purotaimen", sci:"Salmo trutta", habitat:"Cold, clear rivers and lakes.", about:"A trout that spawns in streams and is a favourite of anglers."},
    {name:"Atlantic salmon", fi:"Lohi", sci:"Salmo salar", habitat:"Rivers that flow to the Baltic Sea, and the sea itself.", about:"A migratory fish that returns to its home river to spawn. Many wild stocks are endangered."},
    {name:"Sea trout", fi:"Meritaimen", sci:"Salmo trutta trutta", habitat:"The Baltic Sea coast and the rivers it swims up to spawn.", about:"The migratory form of brown trout. It spends time at sea and returns to rivers."},
    {name:"Rainbow trout", fi:"Kirjolohi", sci:"Oncorhynchus mykiss", habitat:"Cold lakes, streams and fish farms.", about:"Native to North America. It is widely farmed and stocked in Finland."},
    {name:"Arctic char", fi:"Nieriä", sci:"Salvelinus alpinus", habitat:"Cold, deep lakes, mainly in northern Finland.", about:"A salmonid that needs cold, well-oxygenated water."},
    {name:"Grayling", fi:"Harjus", sci:"Thymallus thymallus", habitat:"Clear, fast-flowing rivers and streams.", about:"Recognised by its large dorsal fin. Anglers seek it at river sites."},
    {name:"Bleak", fi:"Salakka", sci:"Alburnus alburnus", habitat:"Lakes, rivers and coastal waters, near the surface.", about:"A small silver fish that schools close to the surface."},
    {name:"Three-spined stickleback", fi:"Kolmipiikki", sci:"Gasterosteus aculeatus", habitat:"Coastal waters, lakes and rivers.", about:"A small fish with three spines on its back. Males build nests and guard the eggs."},
    {name:"Nine-spined stickleback", fi:"Kymmenpiikki", sci:"Pungitius pungitius", habitat:"Lakes, ponds and slow waters, often among plants.", about:"A small fish with a row of nine to ten spines on its back."},
    {name:"European eel", fi:"Ankerias", sci:"Anguilla anguilla", habitat:"Lakes, rivers and coastal waters.", about:"A long, snake-like migratory fish. It spawns in the Sargasso Sea, far from Finland."},
    {name:"Lamprey", fi:"Nahkiainen", sci:"Lampetra fluviatilis", habitat:"Rivers and coastal waters.", about:"An eel-like jawless fish that feeds by attaching to other fish."},
    {name:"Flounder", fi:"Kampela", sci:"Platichthys flesus", habitat:"Coastal waters and estuaries of the Baltic.", about:"A flatfish that lies on the sea floor and tolerates low salinity."},
    {name:"Smelt", fi:"Kuore", sci:"Osmerus eperlanus", habitat:"Coastal waters and river mouths. It swims up rivers to spawn.", about:"A small, silvery fish that schools in coastal waters."},
    {name:"Common carp", fi:"Karppi", sci:"Cyprinus carpio", habitat:"Lakes, ponds and slow rivers.", about:"A large cyprinid, often kept in ponds."},
    {name:"Stone loach", fi:"", sci:"Barbatula barbatula", habitat:"Clear, cold streams and lake shores over gravel.", about:"A small bottom-dwelling fish with barbels around its mouth."},
    {name:"Round goby", fi:"", sci:"Neogobius melanostomus", habitat:"Coastal waters and harbours of the Baltic.", about:"An invasive species whose numbers have increased markedly in Finnish marine waters over the past decade."},
    {name:"Prussian carp", fi:"", sci:"Carassius gibelio", habitat:"Lakes, ponds and slow waters.", about:"A non-native carp. Its presence has increased markedly in Finnish marine waters in recent years."}
  ];
  function mountFish(box, p){
    p.fish = p.fish || [];
    // Seed the list once with the common species; existing entries are kept as they are.
    // (no sample species are added any more)
    if(!p.fishSeeded){ p.fishSeeded = true; saveP(); }
    // every fish species is of class Fish; saved so the class is kept
    if(p.fish.some(f => f.cls !== GID.cls.fish)){ p.fish.forEach(f => { f.cls = GID.cls.fish; }); saveP(); }
    // every object of class Fish is listed: the species of this page and the Fish items from Knowledge
    const allFish = () => p.fish.concat(K.items.filter(i => i.cls === GID.cls.fish));
    // the counts are the properties Times Sighted / Times Caught, kept in the fish's own property values
    const PROP = {sighted: GID.prop.timesSighted, caught: GID.prop.timesCaught};
    const propName = (k, dflt) => (META.find(m => m.id === PROP[k]) || {}).name || dflt;
    const getN = (f, k) => { const v = (f.meta || {})[PROP[k]]; const n = v !== undefined && v !== '' && v !== null ? parseFloat(v) : (f[k] || 0); return isFinite(n) ? Math.max(0, n) : 0; };
    const setN = (f, k, n) => { f.meta = f.meta || {}; f.meta[PROP[k]] = String(Math.max(0, n)); delete f[k]; };
    const rarityBadge = f => { const i = fishInfoOf(f.name), r = i && FISH_RARITY[i.name]; if(!r) return '<span class="muted">–</span>'; const tone = {Common: '#33704f', Uncommon: '#b8892a', Rare: '#a2573f'}[r]; return `<span style="display:inline-block;box-sizing:border-box;width:88px;text-align:center;padding:1px 0;border-radius:999px;background:${tone};color:#fff;font-size:.78rem">${r}</span>`; };
    const infoOf = f => FISH_INFO.find(i => i.name.toLowerCase() === f.name.toLowerCase());
    const openCard = f => {
      const i = infoOf(f), b = box.querySelector('#fsDlgBody');
      b.innerHTML = i
        ? `<h3 id="fsDlgTitle" class="pane-title" style="margin:0">${esc(i.name)}</h3><p class="muted">${i.fi ? esc(i.fi) + ' · ' : ''}<em>${esc(i.sci)}</em></p><p><strong>Habitat.</strong> ${esc(i.habitat)}</p><p>${esc(i.about)}</p>`
        : `<h3 id="fsDlgTitle" class="pane-title" style="margin:0">${esc(f.name)}</h3><p class="muted">No general info yet.</p>`;
      box.querySelector('#fsDlg').showModal();
    };
    const paint = () => {
      const list = allFish().sort((a, b) => a.name.localeCompare(b.name));
      const tS = list.reduce((n, f) => n + getN(f, 'sighted'), 0), tC = list.reduce((n, f) => n + getN(f, 'caught'), 0);
      const cell = (f, k) => `<span class="fs-count"><button class="nb bk-circ" type="button" data-fs-dec="${f.id}" data-fs-k="${k}" aria-label="Remove one ${k} for ${esc(f.name)}" title="−1">−</button><strong>${getN(f, k)}</strong><button class="nb bk-circ" type="button" data-fs-inc="${f.id}" data-fs-k="${k}" aria-label="Add one ${k} for ${esc(f.name)}" title="+1">+</button></span>`;
      box.innerHTML = `<h3 class="jr-title">Fish</h3>
        <div class="fs-bar"><button class="nb primary" type="button" id="fsAdd">Add fish</button></div>
        <div class="ct-scroll"><table class="ct-table fs-table"><thead><tr><th scope="col">Species</th><th scope="col">Rarity</th><th scope="col">${esc(propName('sighted', 'Sighted'))}</th><th scope="col">${esc(propName('caught', 'Caught'))}</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${list.length ? list.map(f => `<tr><td><span class="fs-fish" aria-hidden="true">${fishSvg(f.id || f.name)}</span><button class="fs-name" type="button" data-fs-card="${f.id}" title="Fish card">${esc(f.name)}</button></td><td>${rarityBadge(f)}</td><td>${cell(f, 'sighted')}</td><td>${cell(f, 'caught')}</td><td class="ct-act"><button class="nb bk-circ" type="button" data-fs-del="${f.id}" aria-label="Remove ${esc(f.name)}" title="Remove">&times;</button></td></tr>`).join('') : '<tr><td colspan="5" class="muted">No fish yet. Add a species above.</td></tr>'}</tbody></table></div>
        ${list.length ? `<p class="bk-total"><span>Total</span><strong>${tS} sighted · ${tC} caught</strong></p>` : ''}
        <dialog id="fsCreateDlg" aria-labelledby="fsCreateTitle"><form method="dialog" id="fsCreateForm" autocomplete="off"><h3 id="fsCreateTitle" class="pane-title" style="margin:0">Create Fish</h3>
          <label class="field"><span class="row-label">Name</span><input class="txt" id="fsCreateName" type="text" maxlength="60" required></label>
          <label class="field"><span class="row-label">Class</span><input class="txt" id="fsCreateClass" type="text" value="${esc((classById(GID.cls.fish) || {name: 'Fish'}).name)}" readonly aria-readonly="true" title="Fish are always of class Fish"></label>
          <div id="fsCreateFields"></div>
          <p class="dlg-hint" id="fsCreateHint"></p>
          <div class="dlg-foot"><button class="nb" type="button" id="fsCreateCancel">Cancel</button><button class="nb primary" type="submit">Create</button></div></form></dialog>
        <dialog id="fsDlg" aria-labelledby="fsDlgTitle"><div class="fs-card" id="fsDlgBody"></div><div class="dlg-foot"><button class="nb primary" type="button" id="fsDlgClose">Close</button></div></dialog>`;
    };
    box.onclick = e => {
      if(e.target.closest('#fsDlgClose')){ box.querySelector('#fsDlg').close(); return; }
      if(e.target.closest('#fsCreateCancel')){ box.querySelector('#fsCreateDlg').close(); return; }
      if(e.target.closest('#fsAdd')){ box.querySelector('#fsCreateName').value = ''; box.querySelector('#fsCreateHint').textContent = ''; fillFields(box.querySelector('#fsCreateFields'), {id: '', cls: GID.cls.fish, meta: {}}); box.querySelector('#fsCreateDlg').showModal(); box.querySelector('#fsCreateName').focus(); return; }
      const card = e.target.closest('[data-fs-card]');
      if(card){
        const f = allFish().find(x => x.id === card.dataset.fsCard); if(!f) return;
        // the fish opens as its object card (all its properties); an older list entry becomes a Fish object first
        if(!K.items.some(x => x.id === f.id)){ p.fish = p.fish.filter(x => x.id !== f.id); K.items.push({...f, cls: GID.cls.fish, meta: f.meta || {}}); saveP(); save(); }
        itDlg.addEventListener('close', () => { try{ paint(); renderProf(); }catch(err){} }, {once: true});
        openItem(f.id); return;
      }
      const inc = e.target.closest('[data-fs-inc],[data-fs-dec]');
      if(inc){ const f = allFish().find(x => x.id === (inc.dataset.fsInc || inc.dataset.fsDec)); if(f){ const k = inc.dataset.fsK; setN(f, k, getN(f, k) + (inc.dataset.fsInc ? 1 : -1)); saveP(); save(); paint(); } return; }
      const d = e.target.closest('[data-fs-del]'); if(d){ p.fish = p.fish.filter(x => x.id !== d.dataset.fsDel); K.items = K.items.filter(x => x.id !== d.dataset.fsDel); saveP(); save(); paint(); }
    };
    // Create Fish: the class is always Fish
    box.onsubmit = e => {
      if(e.target.id !== 'fsCreateForm') return;
      e.preventDefault();
      const name = box.querySelector('#fsCreateName').value.trim(); if(!name) return;
      if(allFish().some(f => (f.name || '').toLowerCase() === name.toLowerCase())){ box.querySelector('#fsCreateHint').textContent = 'A fish with this name is already on the list.'; box.querySelector('#fsCreateName').select(); return; }
      // a new fish is an object of class Fish with every property of that class
      const nf = {id: guid(), name, cls: GID.cls.fish, sighted: 0, caught: 0, meta: {}};
      readFields(box.querySelector('#fsCreateFields'), nf);
      K.items.push(stampNew(nf)); save(); box.querySelector('#fsCreateDlg').close(); paint(); try{ renderProf(); }catch(err){}
    };
    paint();
  }
  registerModule('fishing', {mount: (host, p) => { host.innerHTML = '<section class="fs-wrap" id="profFish" aria-label="Fish"></section>'; mountFish(host.firstChild, p); }});
