// Hearthlog: Settings menu (each category with its tabs).
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- Settings menu: each category's tabs are listed under it ----------
  (function settingsSubMenu(){
    const groups = [['database', '[data-db-tab]', b => b.dataset.dbTab], ['assets', '[data-asset]', b => b.dataset.asset]];
    const sync = () => groups.forEach(([cat, sel]) => {
      const on = [...document.querySelectorAll(sel)].find(b => b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true');
      const catOn = document.querySelector(`.cat[data-cat="${cat}"]`)?.getAttribute('aria-pressed') === 'true';
      document.querySelectorAll(`.cat-sub[data-sub-cat="${cat}"] .cat-subitem`).forEach(x => x.setAttribute('aria-current', String(catOn && on && x.dataset.subKey === groups.find(g => g[0] === cat)[2](on))));
    });
    groups.forEach(([cat, sel, key]) => {
      const btn = document.querySelector(`.cat[data-cat="${cat}"]`); if(!btn) return;
      const items = [...document.querySelectorAll(sel)]; if(!items.length) return;
      btn.insertAdjacentHTML('afterend', `<div class="cat-sub" data-sub-cat="${cat}" role="group" aria-label="${esc(btn.textContent.trim())} sections">${items.map(b => `<button type="button" class="cat-subitem" data-sub-key="${esc(key(b))}">${esc(b.textContent.trim())}</button>`).join('')}</div>`);
      document.querySelector(`.cat-sub[data-sub-cat="${cat}"]`).addEventListener('click', e => {
        const s = e.target.closest('.cat-subitem'); if(!s) return;
        if(btn.getAttribute('aria-pressed') !== 'true') btn.click();
        const t = items.find(b => key(b) === s.dataset.subKey); if(t) t.click();
        sync();
      });
      items.forEach(b => b.addEventListener('click', () => setTimeout(sync, 0)));
    });
    document.querySelectorAll('.cats .cat').forEach(c => c.addEventListener('click', () => setTimeout(sync, 0)));
    sync();
  })();
  // ---------- the shared structure ----------
  // Once the structure is shared by every household (window.HEARTHLOG_STRUCT_EDIT false), households do not see
  // Database: it is changed on the system admin page, which opens this app as index.html?structure ("structure mode"),
  // showing only Settings, Database (with no objects: the system admin sees none).
  (function structureScope(){
    // Page Assets: the look (Icons, Colours) is shared with the structure; Background stays each person's own
    const assetTabs = keep => document.querySelectorAll('[data-asset]').forEach(p => {
      const off = !keep.includes(p.dataset.asset); p.hidden = off;
      document.querySelectorAll(`.cat-sub[data-sub-cat="assets"] .cat-subitem[data-sub-key="${p.dataset.asset}"]`).forEach(x => { x.hidden = off; });
    });
    if(window.HEARTHLOG_STRUCT_EDIT === false){
      document.querySelectorAll('.cat[data-cat="database"], .cat-sub[data-sub-cat="database"]').forEach(x => { x.hidden = true; });
      assetTabs(['bg']);
      const row = document.querySelector('.asset-tabs'); if(row) row.hidden = true;   // one tab left: no tab row
      document.querySelectorAll('.cat-sub[data-sub-cat="assets"]').forEach(x => { x.hidden = true; });
    }
    if(!window.HEARTHLOG_STRUCTURE) return;
    document.body.classList.add('struct-mode');
    document.querySelectorAll('.cat[data-cat]:not([data-cat="database"]):not([data-cat="assets"]):not([data-cat="professions"])').forEach(x => { x.hidden = true; });
    document.querySelectorAll('[data-add-prof]').forEach(x => { x.hidden = true; });   // modules come from their folders
    // the Database's Modules tab is not part of the shared structure editor (modules have their own section on the admin page)
    document.querySelectorAll('[data-db-tab="mod"], #dbSecMod, .cat-sub[data-sub-cat="database"] .cat-subitem[data-sub-key="mod"]').forEach(x => x.remove());
    document.querySelectorAll('#cat-professions .pane-title, #cat-professions .icon-group-title').forEach(x => { x.textContent = 'Modules'; });
    { const h = document.querySelector('#cat-professions .row-hint'); if(h) h.textContent = 'How each module looks in every household. Changes apply right away.'; }
    assetTabs(['icons', 'colours']);
    // inside the admin page (Structure) the page around it has the menu: no bar here
    if(window.top === window) document.body.insertAdjacentHTML('afterbegin', '<div class="struct-bar" role="note"><span><strong>Shared structure and look.</strong> Every household uses these object types, classes, properties, value lists, workflows, icons and colours.</span><a class="nb" href="admin.html">Back to the admin page</a></div>');
    const st = document.createElement('style');
    st.textContent = 'body.struct-mode .menu,body.struct-mode .cat-group-title,body.struct-mode .cat-sub:not([data-sub-cat="database"]){display:none !important}'
      + 'body.struct-mode .cat[hidden],.cat-subitem[hidden],.asset-tabs [hidden],.asset-tabs[hidden]{display:none !important}'
      // inside the admin page: its menu lists the sections, so the editor uses the whole width
      + (window.top === window ? '' : 'body.struct-mode .cats{display:none !important}body.struct-mode .settings{grid-template-columns:minmax(0,1fr)}'
        + 'body.struct-mode main{max-width:none;padding:12px 14px 30px}body.struct-mode .frame{padding:8px 4px}')
      + '.struct-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;margin:12px auto 0;max-width:1100px;padding:12px 18px;border-radius:18px;background:rgba(232,242,228,.92);border:1px solid rgba(60,90,75,.22);color:#3d5446;box-shadow:0 4px 14px rgba(40,70,55,.08)}'
      + '.struct-bar .nb{min-height:40px;display:inline-flex;align-items:center;text-decoration:none}';
    document.head.appendChild(st);
    // opens a part: index.html?structure (Database), &assets=icons|colours (Page Assets) or &modules (Modules)
    const want = (/[?&]assets=(icons|colours)/.exec(location.search) || [])[1], mods = /[?&]modules(&|=|$)/.test(location.search);
    const go = () => {
      const t = document.querySelector('[data-tab="settings"]'); if(t) t.click();
      const d = document.querySelector(`.cat[data-cat="${mods ? 'professions' : want ? 'assets' : 'database'}"]`); if(d) d.click();
      const p = document.querySelector(`[data-asset="${want || 'icons'}"]`); if(p) p.click();
    };
    setTimeout(go, 0);   // after every part of the app has started
  })();
