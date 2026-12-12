// Hearthlog: a profession page: its card on top, then the page of its module.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  function paintProfDetail(){
    const box = document.getElementById('profDetail'), grid = document.getElementById('profGrid'), sub = document.getElementById('pSub');
    const p = profOpenId && P.find(x => x.id === profOpenId && profShown(x));
    { const pp = document.getElementById('profProgress'); if(pp) pp.hidden = !!p; }
    if(!p){ profOpenId = null; box.hidden = true; box.innerHTML = ''; grid.hidden = false; const kh0 = sub.closest('.k-head'); if(kh0) kh0.hidden = false; syncPageBg(); return; }
    grid.hidden = true; box.hidden = false;
    syncPageBg();
    const idx = Math.max(0, P.indexOf(p));
    const had = box.querySelector('textarea');
    const keep = had ? had.value : null;
    const mod = moduleOf(p), parts = mod && MOD_PARTS[mod.key];
    box.innerHTML = profCard(p, idx, false, true) + (mod ? `<div id="profModule" data-module="${esc(mod.key)}"></div>` : '');
    const host = box.querySelector('#profModule');
    if(host && mod && !moduleAllowed(mod.key)) host.innerHTML = `<p class="row-hint">The ${esc(mod.name)} module is not part of your household's plan.</p>`;
    else if(host && parts && parts.mount){ try{ parts.mount(host, p); }catch(e){ console.error('Module ' + mod.key + ':', e); host.innerHTML = '<p class="row-hint">This page could not be shown.</p>'; } }
    const ta = box.querySelector('#profNotes');
    if(ta){ ta.value = keep !== null ? keep : (p.notes || ''); ta.addEventListener('input', () => { p.notes = ta.value; saveP(); }); }
    sub.textContent = '';
    const kh = sub.closest('.k-head'); if(kh) kh.hidden = true;
  }
  function renderProf(){
    applyModDefs();
    renderCharProf();
    if(profOpenId){ paintProfDetail(); if(profOpenId) return; }
    const grid = document.getElementById('profGrid');
    const sub = document.getElementById('pSub');
    const VIS = P.filter(profShown);
    if(!VIS.length){
      grid.innerHTML = '<p class="kroot-empty">No professions yet. Add one to start tracking.</p>';
      sub.textContent = '0 professions';
      return;
    }
    sub.textContent = `${VIS.length} ${VIS.length === 1 ? 'profession' : 'professions'}`;
    const main = VIS.find(p => p.main);
    const rest = VIS.filter(p => p !== main);
    grid.innerHTML = (rest.length ? `<p class="sec-label">Professions<button class="nb lock-btn" type="button" id="profLock" aria-pressed="${profUnlocked}" aria-label="${profUnlocked ? 'Lock professions and save the order' : 'Unlock professions to rearrange them'}" title="${profUnlocked ? 'Lock and save' : 'Unlock to rearrange'}">${profUnlocked ? LOCK_OPEN : LOCK_SHUT}</button></p>` : '')
      + rest.map((p, i) => profCard(p, i + 1, true)).join('') + (rest.length ? '' : '<p class="kroot-empty">No professions yet.</p>');
    grid.classList.toggle('rearranging', profUnlocked);
    if(profUnlocked) grid.querySelectorAll('.prof-sec').forEach(a => { a.draggable = true; a.dataset.dragId = a.dataset.profOpen; });
  }
