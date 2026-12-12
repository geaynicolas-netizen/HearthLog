// Hearthlog module: Vehicles. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // ---------- Vehicles profession: devices and vehicles ----------
  const saveGar = () => obPush('garage');
  let grKind = 'vehicle', grEdit = null;
  function paintGarage(){
    const box = document.getElementById('profGarage'); if(!box) return;
    const sect = (kind, title) => {
      const list = GAR.filter(x => x.kind === kind).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      return `<div class="gr-sec"><div class="sec-head"><h4 class="icon-group-title" style="margin:0">${title}</h4><button class="nb primary" type="button" data-gr-add="${kind}">Add ${kind === 'device' ? 'Device' : 'Vehicle'}</button></div>`
        + (list.length ? `<div class="gr-grid">${list.map(x => `<article class="gr-card" role="button" tabindex="0" data-gr-open="${esc(x.id)}"><button type="button" class="js-del" data-gr-del="${esc(x.id)}" aria-label="Delete ${esc(x.name)}" title="Delete">&times;</button><div class="gr-top">${ownerAv(x.owner, 28)}<strong>${esc(x.name)}</strong></div>${x.type ? `<span class="muted small">${esc(x.type)}</span>` : ''}${x.due ? `<span class="small">Due ${esc(x.due)}</span>` : ''}${x.notes ? `<span class="small muted">${esc(x.notes)}</span>` : ''}</article>`).join('')}</div>` : `<p class="row-hint">No ${kind === 'device' ? 'devices' : 'vehicles'} yet.</p>`) + '</div>';
    };
    box.innerHTML = sect('vehicle', 'Vehicles') + sect('device', 'Devices');
  }
  function openGarage(kind, x){
    grKind = kind; grEdit = x || null;
    document.getElementById('grDlgTitle').textContent = (x ? 'Edit ' : 'Add ') + (kind === 'device' ? 'device' : 'vehicle');
    document.getElementById('grTypeLbl').textContent = kind === 'device' ? 'Type (for example lamp, speaker, display)' : 'Type (for example car, bicycle)';
    document.getElementById('grName').value = x ? x.name : ''; document.getElementById('grType').value = x ? x.type || '' : '';
    document.getElementById('grOwner').innerHTML = ownerOpts(x ? x.owner || '' : ''); document.getElementById('grDue').value = x ? x.due || '' : '';
    document.getElementById('grNotes').value = x ? x.notes || '' : ''; document.getElementById('grDelete').hidden = !x;
    document.getElementById('grDlg').showModal(); document.getElementById('grName').focus();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-gr-add]');
    if(a){ openGarage(a.dataset.grAdd, null); return; }
    if(e.target.closest && e.target.closest('[data-gr-del]')) return;
    const c = e.target.closest && e.target.closest('[data-gr-open]');
    if(c){ const x = GAR.find(g => g.id === c.dataset.grOpen); if(x) openGarage(x.kind, x); }
  });
  document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.gr-card')){ e.preventDefault(); const x = GAR.find(g => g.id === e.target.dataset.grOpen); if(x) openGarage(x.kind, x); } });
  document.addEventListener('click', e => {
    const d = e.target.closest && e.target.closest('[data-gr-del]'); if(!d) return;
    e.stopPropagation(); GAR = GAR.filter(g => g.id !== d.dataset.grDel); saveGar(); paintGarage();
  });
  document.getElementById('grCancel').addEventListener('click', () => document.getElementById('grDlg').close());
  document.getElementById('grDelete').addEventListener('click', () => { if(grEdit){ GAR = GAR.filter(g => g.id !== grEdit.id); saveGar(); paintGarage(); } document.getElementById('grDlg').close(); });
  document.getElementById('grForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('grName').value.trim(); if(!name) return;
    const v = {name, type: document.getElementById('grType').value.trim(), owner: document.getElementById('grOwner').value, due: document.getElementById('grDue').value, notes: document.getElementById('grNotes').value.trim()};
    if(grEdit) Object.assign(grEdit, v); else GAR.push({id: uid(), kind: grKind, t: Date.now(), ...v});
    saveGar(); paintGarage(); document.getElementById('grDlg').close();
  });
  document.getElementById('charTop').addEventListener('click', e => {
    const b = e.target.closest('[data-top-prof]'); if(!b) return;
    document.querySelector('[data-tab="professions"]').click(); profOpenId = b.dataset.topProf; renderProf(); window.scrollTo(0, 0);
  });
  registerModule('vehicles', {mount: host => { host.innerHTML = '<section class="gr-wrap" id="profGarage" aria-label="Vehicles and devices"></section>'; paintGarage(); }});
