// Hearthlog module: Contacts. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // Bard's page doubles as a contact album: a table of people with the main details.
  const CT_COLS = [['name', 'Name'], ['relation', 'Relationship'], ['phone', 'Phone'], ['email', 'Email'], ['birthday', 'Birthday'], ['address', 'Address']];
  // each fish row gets its own pastel colour (random per fish, but the same every time)
  const FISH_PASTELS = ['#f2a679', '#8fc3e6', '#9fd4a5', '#c9b3ee', '#f4c95d', '#f19bb5', '#8ad3cf', '#e8b38a'];
  const fishShade = (hex, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const fishSvg = k => { const c = fishPastel(k), d = fishShade(c, .72);
    return `<svg viewBox="0 0 32 24"><path d="M23.5 12 30 6.5c.6-.5 1.5 0 1.3.8L30 12l1.3 4.7c.2.8-.7 1.3-1.3.8z" fill="${d}"/><path d="M14 6.2c1.2-2 3.6-2.7 5.2-2.2-.3 1.3-1 2.4-1.8 3.1z" fill="${d}"/><path d="M14 17.8c1 1.7 2.8 2.3 4.2 2-.2-1.1-.8-2-1.5-2.6z" fill="${d}"/><path d="M2 12c2.2-4.2 6.6-6.8 11.6-6.8 4.7 0 8.6 2.4 10.9 6.8-2.3 4.4-6.2 6.8-10.9 6.8C8.6 18.8 4.2 16.2 2 12z" fill="${c}"/><path d="M11.5 7.4c1.4 1.3 2.2 2.9 2.2 4.6s-.8 3.3-2.2 4.6" fill="none" stroke="${d}" stroke-width="1.2" stroke-linecap="round"/><path d="M16 9.5c.8.7 1.2 1.6 1.2 2.5s-.4 1.8-1.2 2.5M19.4 10.2c.5.5.8 1.1.8 1.8s-.3 1.3-.8 1.8" fill="none" stroke="${d}" stroke-width=".9" stroke-linecap="round" opacity=".7"/><circle cx="7" cy="10.8" r="1.5" fill="#fff"/><circle cx="6.7" cy="10.8" r=".8" fill="#3b4741"/><path d="M3.4 13.3c.7.4 1.4.5 2.1.4" fill="none" stroke="${d}" stroke-width=".9" stroke-linecap="round"/></svg>`; };
  const fishPastel = k => { let h = 0; for(const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return FISH_PASTELS[h % FISH_PASTELS.length]; };
  function mountContacts(box, p){
    p.contacts = p.contacts || [];
    // every contact is of class Person
    let fixedCls = false; p.contacts.forEach(c => { if(c.cls !== GID.cls.person){ c.cls = GID.cls.person; fixedCls = true; } }); if(fixedCls) saveP();
    saveP();
    let q = '', editing = null;
    // every object of class Person is listed: the contacts of this page and the Person objects from Knowledge
    // columns are the properties of class Person; the older fixed contact fields only show while such contacts exist
    const colProps = () => META.filter(f => f.id !== GID.prop.relatedTo && f.id !== GID.prop.familymember && f.id !== GID.prop.famRole && f.id !== GID.prop.famNotes && f.id !== GID.prop.showTl && applies(f, {cls: GID.cls.person}));
    // the cake button: a person with a birthday is on the timeline unless the button was switched off (stored as Show on Birthday Timeline = false)
    const tlShown = c => { const v = (c.meta || {})[GID.prop.showTl]; return !!bdayOf(c) && v !== false && v !== 'no'; };
    const CAKE = '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><path d="M4 15.5c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0 2.7-1 4 0"/><path d="M8 11V8M12 11V8M16 11V8"/><path d="M8 5.5c.6-.6.6-1.4 0-2-.6.6-.6 1.4 0 2zM12 5.5c.6-.6.6-1.4 0-2-.6.6-.6 1.4 0 2zM16 5.5c.6-.6.6-1.4 0-2-.6.6-.6 1.4 0 2z" fill="currentColor"/></svg>';
    const legacyOn = () => p.contacts.length > 0;
    const cellText = (c, f) => {
      const raw = (c.meta || {})[f.id]; if(raw === undefined || raw === null || raw === '' || (Array.isArray(raw) && !raw.length)) return '';
      const arr = [].concat(raw);
      if(f.type === 'check') return raw === true || raw === 'yes' ? '✓' : '';
      if(f.type === 'date') return arr.map(fmtB).join(', ');
      if(f.type === 'object') return arr.map(id => (objectsOfClass(f.objCls).find(o => o.id === id) || {}).name || '').filter(Boolean).join(', ');
      if(f.type === 'list') return arr.map(id => (vlValues(f.vl).find(v => v.id === id) || {}).name || '').filter(Boolean).join(', ');
      if(f.type === 'item') return arr.map(id => (K.items.find(i => i.id === id) || {}).name || '').filter(Boolean).join(', ');
      return arr.join(', ');
    };
    // birthday timeline: one marker per person along a Jan-Dec axis, labels stacked above and below so they do not overlap
    let tlOn = true;
    const bdayOf = c => { const v = (c.meta || {})[GID.prop.birthday] || c.birthday || ''; const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(v)); return m ? {m: +m[1], d: +m[2]} : null; };
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const doyPct = (m, d) => ((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86400000) / 364 * 100;
    const timelineHtml = () => {
      // everyone whose class has the Birthday property is on the timeline
      const showOf = c => { const f = META.find(x => x.id === GID.prop.birthday); return !!(f && c.cls && (f.clsShow || []).includes(c.cls)); };
      const all = allPeople().filter(showOf), withB = all.filter(tlShown).map(c => ({c, b: bdayOf(c)})).filter(x => x.b).map(x => ({name: x.c.name || '', b: x.b, x: doyPct(x.b.m, x.b.d)})).sort((a, b) => a.x - b.x);
      const slots = [], gap = 13;
      withB.forEach(pp => {
        let i = 0; for(;; i++){ const side = i % 2 ? 'down' : 'up', lvl = Math.floor(i / 2), key = side + lvl; if(slots[key] === undefined || pp.x - slots[key] >= gap){ slots[key] = pp.x; pp.side = side; pp.lvl = lvl; break; } }
      });
      const U = Math.max(0, ...withB.filter(x => x.side === 'up').map(x => x.lvl + 1)), D = Math.max(0, ...withB.filter(x => x.side === 'down').map(x => x.lvl + 1));
      const H = 38, axisY = U * H + 26, total = axisY + 22 + D * H + 12;
      const now = new Date(), tx = doyPct(now.getMonth() + 1, now.getDate());
      const ticks = MON.map((n, i) => `<span style="position:absolute;left:${doyPct(i + 1, 1)}%;top:${axisY + 4}px;font-size:11px;color:#5a6b62;transform:translateX(0)">${n}</span><span style="position:absolute;left:${doyPct(i + 1, 1)}%;top:${axisY - 4}px;width:1px;height:8px;background:#9cb9c7"></span>`).join('');
      const marks = withB.map(pp => {
        const lx = Math.min(93, Math.max(7, pp.x)), up = pp.side === 'up';
        const top = up ? axisY - 6 - (pp.lvl + 1) * H : axisY + 22 + pp.lvl * H;
        const lineTop = up ? top + 34 : axisY + 5, lineH = up ? axisY - 5 - (top + 34) : top - (axisY + 5);
        return `<span style="position:absolute;left:${pp.x}%;top:${lineTop}px;height:${Math.max(0, lineH)}px;width:1px;background:#d9a98f"></span>`
          + `<span style="position:absolute;left:${pp.x}%;top:${axisY - 5}px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#b5552b;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25)"></span>`
          + `<span style="position:absolute;left:${lx}%;top:${top}px;height:34px;box-sizing:border-box;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:12px;line-height:1.15;background:#fff;border:1px solid #d9c9bd;border-radius:10px;padding:2px 9px;box-shadow:0 1px 4px rgba(40,70,55,.12)"><strong>${esc(pp.name)}</strong><br><span style="color:#5a6b62">${pp.b.d} ${MON[pp.b.m - 1]}</span></span>`; }).join('');
      const missing = all.length - withB.length;
      return `<div class="ct-tl"><div class="ct-tl-bar"><strong>Birthdays</strong><span class="muted small">${withB.length} of ${all.length} ${all.length === 1 ? 'person' : 'people'} shown <span class="muted small">(use the cake button on a person to show or hide them)</span></span></div>`
        + (withB.length ? `<div class="ct-tl-scroll"><div class="ct-tl-box" style="position:relative;height:${total}px;min-width:760px;margin:0 14px"><div style="position:absolute;left:0;right:0;top:${axisY}px;height:3px;border-radius:2px;background:linear-gradient(90deg,#8fc3d8,#7da07a)"></div>${ticks}<span style="position:absolute;left:${tx}%;top:18px;bottom:6px;width:0;border-left:2px dashed #33704f"></span><span style="position:absolute;left:${tx}%;top:0;transform:translateX(-50%);font-size:11px;background:#33704f;color:#fff;border-radius:8px;padding:1px 7px">Today</span>${marks}</div></div>` : '<p class="muted small" style="margin:8px 0">No birthdays yet. Set a Birthday on a person to see them here.</p>')
        + '</div>';
    };
    const allPeople = () => p.contacts.concat(K.items.filter(i => i.cls === GID.cls.person));
    const isObj = id => K.items.some(x => x.id === id);
    const fmtB = v => { if(!v) return ''; const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); };
    const paint = () => {
      const cp = colProps(), lg = legacyOn(), lcols = lg ? CT_COLS.filter(([k]) => k !== 'name') : [];
      const list = allPeople().filter(c => !q || (c.name || '').toLowerCase().includes(q) || cp.some(f => cellText(c, f).toLowerCase().includes(q)) || lcols.some(([k]) => String(c[k] || '').toLowerCase().includes(q))).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      const ncols = 1 + cp.length + lcols.length;
      box.innerHTML = `<div class="ct-tl-head" style="display:flex;justify-content:flex-end;margin-bottom:6px"><button class="nb" type="button" id="ctTlBtn" aria-expanded="${tlOn}">${tlOn ? 'Hide timeline' : 'Show timeline'}</button></div>${tlOn ? timelineHtml() : ''}<p class="row-hint">Each contact adds 1 skill point to this profession.</p><div class="ct-bar"><input class="txt" id="ctSearch" type="search" placeholder="Search contacts" aria-label="Search contacts" value="${esc(q)}"><button class="nb primary" type="button" id="ctAdd">Add contact</button></div>
      <div class="ct-scroll"><table class="ct-table"><thead><tr><th scope="col">Name</th>${cp.map(f => `<th scope="col">${esc(f.name)}</th>`).join('')}${lcols.map(([, l]) => `<th scope="col">${l}</th>`).join('')}<th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${list.length ? list.map(c => `<tr data-ct-edit="${c.id}" tabindex="0"><td>${esc(c.name)}</td>${cp.map(f => `<td>${esc(cellText(c, f))}</td>`).join('')}${lcols.map(([k]) => `<td>${k === 'phone' && c.phone ? `<a href="tel:${esc(c.phone.replace(/[^+\d]/g, ''))}">${esc(c.phone)}</a>` : k === 'email' && c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : k === 'birthday' ? esc(fmtB(c.birthday)) : esc(c[k] || '')}</td>`).join('')}<td class="ct-act">${(on => { const has = !!bdayOf(c), dis = has ? '' : ' disabled', tip = has ? '' : ' title="Set a Birthday first to show this person on the timeline"'; return `<div class="seg ct-tlseg" role="group" aria-label="Show ${esc(c.name)} on the birthday timeline"${tip}><button type="button" data-ct-tl="${c.id}" data-v="1" aria-pressed="${on}"${dis} aria-label="Show on timeline" title="${has ? 'Show on the birthday timeline' : 'Set a Birthday first'}">${CAKE}</button><button type="button" data-ct-tl="${c.id}" data-v="0" aria-pressed="${!on}"${dis} title="${has ? 'Hide from the birthday timeline' : 'Set a Birthday first'}">Off</button></div>`; })(tlShown(c))}<span class="ct-delslot">${c.userId ? '' : `<button class="nb bk-circ" type="button" data-ct-del="${c.id}" aria-label="Remove ${esc(c.name)}" title="Remove">&times;</button>`}</span></td></tr>`).join('') : `<tr><td colspan="${ncols + 1}" class="muted">${p.contacts.length ? 'No contacts match.' : 'No contacts yet. Use Add contact.'}</td></tr>`}</tbody></table></div>
      <dialog id="ctCreateDlg" aria-labelledby="ctCreateTitle"><form method="dialog" id="ctCreateForm" autocomplete="off"><h3 id="ctCreateTitle" class="pane-title" style="margin:0">Create Person</h3>
        <label class="field"><span class="row-label">Name</span><input class="txt" id="ctCreateName" type="text" maxlength="60" required></label>
        <label class="field"><span class="row-label">Class</span><input class="txt" type="text" value="${esc((CLASSES.find(k => k.id === GID.cls.person) || {name: 'Person'}).name)}" readonly aria-readonly="true" title="Contacts are always of class Person"></label>
        <div id="ctCreateFields"></div>
        <p class="dlg-hint" id="ctCreateHint"></p>
        <div class="dlg-foot"><button class="nb" type="button" id="ctCreateCancel">Cancel</button><button class="nb primary" type="submit">Create</button></div></form></dialog>
      <dialog id="ctDlg" aria-labelledby="ctTitle"><form method="dialog" id="ctForm" autocomplete="off"><h3 id="ctTitle" class="pane-title" style="margin:0"></h3>
        ${CT_COLS.map(([k, l]) => `<label class="field"><span class="row-label">${l}</span><input class="txt" data-ct-f="${k}" type="${k === 'phone' ? 'tel' : k === 'email' ? 'email' : k === 'birthday' ? 'date' : 'text'}" maxlength="120"${k === 'name' ? ' required' : ''}></label>`).join('')}
        <label class="field"><span class="row-label">Class</span><input class="txt" id="ctClass" type="text" value="${esc((CLASSES.find(k => k.id === GID.cls.person) || {name: 'Person'}).name)}" readonly aria-readonly="true" title="Contacts are always of class Person"></label>
        <div class="dlg-foot"><button class="nb" type="button" id="ctCancel">Cancel</button><button class="nb primary" type="submit">Save</button></div></form></dialog>`;
      const s = box.querySelector('#ctSearch'); if(q){ s.focus(); s.setSelectionRange(q.length, q.length); }
    };
    const open = c => {
      editing = c; const d = box.querySelector('#ctDlg');
      box.querySelector('#ctTitle').textContent = c ? c.name : 'Add contact';
      box.querySelectorAll('[data-ct-f]').forEach(i => { i.value = c ? (c[i.dataset.ctF] || '') : ''; });
      d.showModal(); box.querySelector('[data-ct-f=name]').focus();
    };
    box.onclick = e => {
      if(e.target.closest('#ctAdd')){ box.querySelector('#ctCreateName').value = ''; box.querySelector('#ctCreateHint').textContent = ''; fillFields(box.querySelector('#ctCreateFields'), {id: '', cls: GID.cls.person, meta: {}}); box.querySelector('#ctCreateDlg').showModal(); box.querySelector('#ctCreateName').focus(); return; }
      if(e.target.closest('#ctTlBtn')){ tlOn = !tlOn; paint(); return; }
      if(e.target.closest('#ctCreateCancel')){ box.querySelector('#ctCreateDlg').close(); return; }
      if(e.target.closest('#ctCancel')){ box.querySelector('#ctDlg').close(); return; }
      const tb = e.target.closest('[data-ct-tl]');
      if(tb){ const c = allPeople().find(x => x.id === tb.dataset.ctTl); if(c && bdayOf(c)){ const want = tb.dataset.v === '1'; if(want === tlShown(c)) return; c.meta = c.meta || {}; c.meta[GID.prop.showTl] = want;
        // switching it on also puts a yearly birthday into Google Calendar (once per person and date; skipped if the calendar already has it)
        const bd = String((c.meta || {})[GID.prop.birthday] || c.birthday || '');
        if(want && c.gcBday !== bd){
          const md = bd.slice(5), first = String(c.name || '').trim().split(/\s+/)[0].toLowerCase();
          const there = (GC.bd || []).some(r => String(r.it.date || '').slice(5) === md && String(r.it.name || '').toLowerCase().includes(first));
          if(!there){ c.gcBday = bd; try{ gcCreateFor('birthdays', {name: c.name || 'Birthday', date: bd}); }catch(err){} }
        }
        if(isObj(c.id)) save(); else saveP(); paint(); try{ renderSide(); }catch(err){} } return; }
      const del = e.target.closest('[data-ct-del]');
      if(del){ p.contacts = p.contacts.filter(c => c.id !== del.dataset.ctDel); K.items = K.items.filter(c => c.id !== del.dataset.ctDel || c.userId); saveP(); save(); paint(); renderProf(); return; }
      if(e.target.closest('a')) return;
      const row = e.target.closest('[data-ct-edit]');
      if(row){ if(isObj(row.dataset.ctEdit)){ itDlg.addEventListener('close', () => { try{ paint(); renderProf(); }catch(err){} }, {once: true}); openItem(row.dataset.ctEdit); } else open(p.contacts.find(c => c.id === row.dataset.ctEdit)); }
      const dd = e.target.closest('input[type=date]'); if(dd && dd.showPicker){ try{ dd.showPicker(); }catch(err){} }
    };
    box.onkeydown = e => { if(e.key === 'Enter' && e.target.matches('[data-ct-edit]')){ const id = e.target.dataset.ctEdit; if(isObj(id)){ itDlg.addEventListener('close', () => { try{ paint(); renderProf(); }catch(err){} }, {once: true}); openItem(id); } else open(p.contacts.find(c => c.id === id)); } };
    box.oninput = e => { if(e.target.id === 'ctSearch'){ q = e.target.value.trim().toLowerCase(); paint(); } };
    box.onsubmit = e => {
      if(e.target.id === 'ctCreateForm'){
        e.preventDefault();
        const name = box.querySelector('#ctCreateName').value.trim(); if(!name) return;
        if(allPeople().some(c => (c.name || '').toLowerCase() === name.toLowerCase())){ box.querySelector('#ctCreateHint').textContent = 'A person with this name is already on the list.'; box.querySelector('#ctCreateName').select(); return; }
        const np = stampNew({id: guid(), name, cls: GID.cls.person, meta: {}});
        readFields(box.querySelector('#ctCreateFields'), np);
        K.items.push(np); save(); box.querySelector('#ctCreateDlg').close(); paint(); try{ renderProf(); }catch(err){}
        return;
      }
      e.preventDefault();
      const vals = {}; box.querySelectorAll('[data-ct-f]').forEach(i => { vals[i.dataset.ctF] = i.value.trim(); });
      if(!vals.name) return;
      if(editing) Object.assign(editing, vals); else { p.contacts.push({id: guid(), ...vals, cls: GID.cls.person}); }
      saveP(); box.querySelector('#ctDlg').close(); paint(); renderProf();
    };
    paint();
  }
  registerModule('contacts', {mount: (host, p) => { host.innerHTML = '<section class="ct-wrap" id="profContacts" aria-label="Contacts"></section>'; mountContacts(host.firstChild, p); }});
