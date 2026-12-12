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
