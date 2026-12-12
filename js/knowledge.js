// Hearthlog: the Knowledge page: category tree and object lists.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- rendering ----------
  // categories that are expanded; a category opened here closes its siblings
  const openCats = new Set();
  // Items in the Documents category are grouped by their Document type.
  function docCat(){ return K.cats.find(c => /^documents?$/i.test(c.name.trim())); }
  // Names of the people linked to an item through its Person field
  function personNames(i){
    try{
      const ids = [];
      META.filter(f => f.type === 'item' && (f.id === GID.prop.person || /^persons?$/i.test(f.name.trim()))).forEach(f => ids.push(...[].concat((i.meta || {})[f.id] || [])));
      return [...new Set(ids)].map(id => (K.items.find(x => x.id === id) || {}).name).filter(Boolean);
    }catch(e){ return []; }
  }
  // Documents carry a due date and a status (Pending, Overdue, Done). Done documents move to the Archived category.
  const todayKey = () => new Date().toLocaleDateString('en-CA');
  const docStatus = i => i.status === 'Done' ? 'Done' : (i.due && i.due < todayKey() ? 'Overdue' : 'Pending');
  const fmtDue = v => { if(!v) return ''; const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); };
  const isDocLike = i => (() => { const dc = docCat(); return !!dc && (i.category === dc.id || isDescendant(i.category, dc.id)); })();
  function archiveCat(){
    let c = K.cats.find(x => /^archived?$/i.test(x.name.trim()));
    if(!c){ c = {id: uid(), name: 'Archived', parent: null}; K.cats.push(c); }
    return c;
  }
  function setDocStatus(it, status){
    if(status === 'Done' && it.status !== 'Done'){
      const ar = archiveCat();
      it.status = 'Done'; if(it.category !== ar.id){ it.prevCat = it.category; it.category = ar.id; }
    }else if(status !== 'Done' && it.status === 'Done'){
      it.status = 'Pending';
      const back = K.cats.some(c => c.id === it.prevCat) ? it.prevCat : (docCat() || {}).id;
      if(back){ it.category = back; delete it.prevCat; }
    }else if(status !== 'Done'){ it.status = 'Pending'; }
  }
  function itemRow(i){
    if(i.external) return `<li><span class="kitem-main">${i.src ? `<button class="kitem-open" type="button" data-go-prof="${esc(i.src)}" aria-label="Open ${esc(i.name)} in its profession">${esc(i.name)}</button>` : `<span>${esc(i.name)}</span>`}</span><span class="kitem-actions"></span></li>`;
    const pn = personNames(i), like = isDocLike(i), st = docStatus(i);
    const cols = like
      ? `<span class="kitem-persons muted small">${esc(pn.join(', '))}</span><span class="kitem-due muted small">${esc(fmtDue(i.due))}</span>`
      : `<span class="kitem-persons muted small">${esc(pn.join(', '))}</span>`;
    const prev = (i.files || []).some(f => fileKind(f.name)) ? `<button class="nb row-preview" type="button" data-preview-item="${i.id}" aria-label="Preview files of ${esc(i.name)}">Preview</button>` : '';
    const done = '';
    return `<li><span class="kitem-main${like ? ' cols5' : ''}"><button class="kitem-open" type="button" data-open-item="${i.id}" aria-label="Open details of ${esc(i.name)}">${esc(i.name)}</button>${cols}</span><span class="kitem-actions">${prev}${done}${i.userId ? `<button class="icon item-del locked" type="button" aria-disabled="true" title="This Person object can't be deleted because it is mapped to a login account." aria-label="Can't delete ${esc(i.name)}: mapped to a login account">&times;</button>` : `<button class="icon item-del" type="button" data-del-item="${i.id}" aria-label="Remove ${esc(i.name)}">&times;</button>`}</span></li>`;
  }
  const itemHead = `<li class="khead"><span class="kitem-main cols5"><span>Name</span><span>Person</span><span>Due</span></span><span class="kitem-actions"></span></li>`;
  function itemRows(its, c){
    const dc = docCat();
    const head = its.some(isDocLike) ? itemHead : '';
    if(!dc || !(c.id === dc.id || isDescendant(c.id, dc.id))) return head + its.map(itemRow).join('');
    return head + its.map(itemRow).join('');
  }
  function renderTree(){
    const tree = document.getElementById('kTree');
    const sub = document.getElementById('kSub');
    { const nI = K.items.filter(i => !kHidden(i)).length; sub.textContent = `${K.cats.length} ${K.cats.length === 1 ? 'category' : 'categories'} · ${nI} ${nI === 1 ? 'item' : 'items'}`; }

    if(!K.cats.length && !K.items.length){
      tree.innerHTML = '<p class="kroot-empty">No knowledge yet. Start with a category, then add items to it.</p>';
      return;
    }

    const q = (document.getElementById('kSearch').value || '').trim().toLowerCase();
    // items in a category plus everything in the categories nested inside it
    const catTotal = c => {
      const all = objectsIn(c);
      const own = q && !c.name.toLowerCase().includes(q) ? all.filter(i => i.name.toLowerCase().includes(q)).length : all.length;
      return own + childCats(c.id).reduce((n, k) => n + catTotal(k), 0);
    };
    const branch = (parentId, depth) => childCats(parentId).map(c => {
      // the Fish category also lists every knowledge item whose class is fish
      // every object shown here: items whose class is set to this category, and objects of such classes
      const all = objectsIn(c);
      // a search matches item names, and a category whose name matches shows all of its items
      const its = q && !c.name.toLowerCase().includes(q) ? all.filter(i => i.name.toLowerCase().includes(q)) : all;
      const kids = branch(c.id, depth + 1);
      if(q && !its.length && !kids) return '';
      const list = its.length
        ? `<ul class="kitems">${itemRows(its, c)}</ul>`
        : '';
      const open = openCats.has(c.id) || !!q;
      const total = catTotal(c);
      return `<div class="kcat ${open ? 'open' : ''}" style="--d:${depth}">
        <div class="kcat-head">
          <button class="kcat-toggle" type="button" aria-expanded="${open}" data-toggle-cat="${c.id}">
            <span class="chev" aria-hidden="true"></span>
            <span class="kcat-name">${esc(c.name)}</span>
            <span class="count">${total} ${total === 1 ? 'item' : 'items'}</span>
          </button>
          <button class="nb edit-btn" type="button" data-edit-cat="${c.id}" aria-label="Edit ${esc(c.name)}" title="Edit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>
        </div>
        <div class="kbody"><div class="kinner">
          ${list}
          ${kids}
        </div></div>
      </div>`;
    }).join('');

    tree.innerHTML = branch(null, 0) || (q ? '<p class="kroot-empty">No knowledge matches your search.</p>' : '<p class="kroot-empty">Categories are missing. Add a new category to begin.</p>');
    // objects whose class has no category yet are listed under Unfiled, so every object is on this page
    const unfiled = CLASSES.filter(k => k.id !== GID.cls.ptask && k.id !== GID.cls.todo && !(k.cat && K.cats.some(c => c.id === k.cat)))
      .flatMap(k => objectsOfClass(k.id).filter(o => !o.item).map((o, n) => ({id: 'unf-' + k.id + '-' + n, name: o.name, src: o.src})))
      .filter(o => !q || o.name.toLowerCase().includes(q)).sort(byName);
    // items that sit in no existing category (for example Person objects of accounts) are listed here too
    const looseItems = K.items.filter(i => !kHidden(i) && !K.cats.some(c => c.id === effCat(i))).filter(i => !q || i.name.toLowerCase().includes(q)).sort(byName);
    const unfiledCount = unfiled.length + looseItems.length;
    if(unfiledCount) tree.insertAdjacentHTML('beforeend', `<div class="kcat open" style="--d:0">
        <div class="kcat-head"><span class="kcat-name">Unfiled</span><span class="count">${unfiledCount} ${unfiledCount === 1 ? 'object' : 'objects'}</span></div>
        <div class="kbody"><div class="kinner"><ul class="kitems">${looseItems.map(i => itemRow(i)).join('')}${unfiled.map(o => itemRow({id: o.id, name: o.name, src: o.src, external: true})).join('')}</ul></div></div></div>`);
  }

  function renderStat(){
    const stat = document.getElementById('kStat');
    const total = K.items.length;
    const subtree = id => itemsIn(id).length + childCats(id).reduce((n, c) => n + subtree(c.id), 0);
    const parts = childCats(null).map(c => ({ name: c.name, n: subtree(c.id) })).filter(p => p.n > 0);
    const palette = ['#3f6b52', '#8fb9a0', '#6b4a2b', '#b5552b', '#3d6e8f', '#7a4a9a', '#5d7f8a', '#a2573f'];
    const C = 2 * Math.PI * 40;
    let acc = 0;
    const segs = parts.map((p, i) => {
      const len = (p.n / total) * C;
      const s = `<circle cx="50" cy="50" r="40" fill="none" stroke="${palette[i % palette.length]}" stroke-width="10" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-acc}"/>`;
      acc += len;
      return s;
    }).join('');
    const legend = parts.map((p, i) =>
      `<li><span class="sw" style="background:${palette[i % palette.length]}"></span>${esc(p.name)} <span class="muted">${p.n}</span></li>`).join('');
    stat.innerHTML = `<div class="donut">
        <svg viewBox="0 0 100 100" role="img" aria-label="${total} knowledge items in total">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#d8e3dc" stroke-width="10"/>
          <g transform="rotate(-90 50 50)">${segs}</g>
        </svg>
        <div class="donut-num">${total}</div>
      </div>
      <div class="k-legend">
        <p class="label-line">Total knowledge items</p>
        <ul>${legend || ''}</ul>
      </div>`;
  }

  function render(){ renderTree(); renderStat(); }
  document.getElementById('kSearch').addEventListener('input', () => renderTree());

  // ---------- add dialog ----------
  const dlg = document.getElementById('addDlg');
  const form = document.getElementById('addForm');
  const nameInput = document.getElementById('addName');
  const parentSel = document.getElementById('addParent');
  const parentLabel = document.getElementById('addParentLabel');
  const hint = document.getElementById('addHint');
  const saveBtn = document.getElementById('addSave');
  let mode = 'cat';

  function fillOptions(){
    const flat = flatCats().filter(({c}) => mode !== 'editCat' || (c.id !== editId && !isDescendant(c.id, editId)));
    {
      parentLabel.textContent = 'Inside category';
      parentSel.innerHTML = '<option value="">Top level (no parent)</option>' + flat.map(({c, depth}) =>
        `<option value="${c.id}">${' '.repeat(depth)}${esc(c.name)}</option>`).join('');
      parentSel.disabled = false;
      saveBtn.disabled = false;
      hint.textContent = 'Leave as top level, or nest it inside another category.';
    }
  }

  let editId = null;
  function openAdd(m, id = null){
    mode = m;
    editId = id;
    const cur = id ? K.cats.find(c => c.id === id) : null;
    document.getElementById('addTitle').textContent = m === 'editCat' ? 'Edit Category' : 'Add New Category';
    nameInput.value = cur ? cur.name : '';
    fillOptions();
    if(cur) parentSel.value = cur.parent || '';
    dlg.showModal();
    nameInput.focus();
  }

  document.getElementById('btnNewCat').addEventListener('click', () => openAdd('cat'));
  document.getElementById('btnNewDoc').addEventListener('click', () => {
    // nothing is created until Save is pressed in the mdc
    let dc = docCat(), newCat = null;
    if(!dc){ dc = newCat = {id: uid(), name: 'Documents', parent: null}; }
    const it = stampNew({id: guid(), name: 'New document', category: dc.id, meta: {}}); it._new = {cat: newCat};
    openItem(it.id, it);
    const nm = document.getElementById('itName'); nm.focus(); nm.select();
  });
  document.getElementById('addCancel').addEventListener('click', () => dlg.close());
  document.getElementById('kTree').addEventListener('click', e => {
    // objects from a profession are edited on that profession's page
    const gp = e.target.closest('[data-go-prof]');
    if(gp){ document.querySelector('[data-tab="professions"]').click(); profOpenId = gp.dataset.goProf; renderProf(); return; }
    const t = e.target.closest('[data-toggle-cat]');
    if(t){
      const card = t.closest('.kcat');
      const willOpen = !card.classList.contains('open');
      if(willOpen){
        [...card.parentElement.children].forEach(s => {
          const other = s.querySelector('[data-toggle-cat]');
          if(!s.classList.contains('kcat') || s === card || !other) return;
          s.classList.remove('open');
          other.setAttribute('aria-expanded', 'false');
          openCats.delete(other.dataset.toggleCat);
        });
      }
      card.classList.toggle('open', willOpen);
      t.setAttribute('aria-expanded', String(willOpen));
      if(willOpen) openCats.add(t.dataset.toggleCat); else openCats.delete(t.dataset.toggleCat);
      return;
    }
    const dnb = e.target.closest('[data-done-item]');
    if(dnb){ const it = K.items.find(i => i.id === dnb.dataset.doneItem); if(it){ setDocStatus(it, 'Done'); save(); render(); } return; }
    const pvb = e.target.closest('[data-preview-item]');
    if(pvb){ const it = K.items.find(i => i.id === pvb.dataset.previewItem); if(it) previewFiles((it.files || []).filter(f => fileKind(f.name))); return; }
    const o = e.target.closest('[data-open-item]');
    if(o){ openItem(o.dataset.openItem); return; }
    const b = e.target.closest('[data-edit-cat]');
    if(b) openAdd('editCat', b.dataset.editCat);
    const d = e.target.closest('[data-del-item]');
    if(d){
      if(K.items.some(i => i.id === d.dataset.delItem && i.userId)) return;
      K.items = K.items.filter(i => i.id !== d.dataset.delItem);
      save();
      render();
    }
  });
