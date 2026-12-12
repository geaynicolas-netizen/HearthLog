// Hearthlog: main menu tabs and page asset sub-tabs.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- tabs ----------
  const tabs = [...document.querySelectorAll('.tab')];
  const names = tabs.map(t => t.dataset.tab);

  function show(name){
    tabs.forEach(t => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + name));
    if(typeof syncPageBg === 'function') syncPageBg();
    if(name === 'character'){ try{ renderCharWeek(); loadWeekGcal(); }catch(e){} }
  }
  // when the labels do not fit on one row, the menu shows only the icons
  const tabsEl = document.getElementById('tabs');
  tabs.forEach(t => { const l = t.querySelector('.label'); if(l){ t.setAttribute('aria-label', l.textContent.trim()); t.title = l.textContent.trim(); } });
  function fitTabs(){
    tabsEl.classList.remove('icons-only');
    if(tabsEl.scrollWidth > tabsEl.clientWidth + 1) tabsEl.classList.add('icons-only');
  }
  fitTabs(); window.addEventListener('resize', fitTabs); window.addEventListener('load', fitTabs);
  try{ if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitTabs); }catch(e){}
  tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.tab)));
  // the page you were on is kept, so a reload does not send you back to the first tab
  const NAV_KEY = 'hearthbook-nav-v1';
  const navGet = () => { try{ return JSON.parse(localStorage.getItem(NAV_KEY) || '{}') || {}; }catch(e){ return {}; } };
  const navSet = o => { try{ localStorage.setItem(NAV_KEY, JSON.stringify({...navGet(), ...o})); }catch(e){} };
  tabs.forEach(t => t.addEventListener('click', () => navSet({tab: t.dataset.tab})));
  document.addEventListener('keydown', () => setTimeout(() => { const c = tabs.find(t => t.getAttribute('aria-selected') === 'true'); if(c) navSet({tab: c.dataset.tab}); }, 0));

  document.addEventListener('keydown', e => {
    if(e.target.matches('input, textarea, select') || document.getElementById('addDlg').open) return;
    const current = tabs.find(t => t.getAttribute('aria-selected') === 'true');
    const cur = names.indexOf(current.dataset.tab);
    let next = null;
    if(e.key === 'ArrowRight' || e.key === 'e' || e.key === 'E') next = (cur + 1) % names.length;
    if(e.key === 'ArrowLeft'  || e.key === 'q' || e.key === 'Q') next = (cur - 1 + names.length) % names.length;
    if(next === null) return;
    show(names[next]);
    tabs[next].focus();
    e.preventDefault();
  });

  // ---------- page assets sub-tabs ----------
  document.querySelectorAll('[data-asset]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-asset]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    document.querySelectorAll('.asset-pane').forEach(p => p.classList.toggle('active', p.id === 'asset-' + b.dataset.asset));
  }));
