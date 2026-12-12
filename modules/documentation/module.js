// Hearthlog module: Documentation. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // ---------- Documentation profession: all items of class Document ----------
  // every object whose class belongs to the Document object type is listed; the search box filters the list
  let dcQ = '';
  function paintDocs(){
    const box = document.getElementById('profDocs'); if(!box) return;
    const ids = CLASSES.filter(k => k.ot === GID.ot.document).map(k => k.id);
    const all = K.items.filter(i => ids.includes(i.cls));
    const catName = id => { const c = K.cats.find(x => x.id === id); return c ? c.name : ''; };
    const clsName = i => (CLASSES.find(k => k.id === i.cls) || {}).name || '';
    const ownerIcon = i => { try{ const m = MEM.find(x => x.personId === i.createdBy); if(m) return memAv(m, 26); }catch(e){} const n = ownerName(i); return n ? `<span class="muted small">${esc(n)}</span>` : ''; };
    const ownerName = i => { const o = K.items.find(x => x.id === i.createdBy); return o ? o.name : ''; };
    const rowsHtml = () => {
      const q = dcQ.trim().toLowerCase();
      const list = all.filter(i => !q || [i.name, clsName(i), catName(effCat(i)), ownerName(i), i.created, numTag(i.num)].some(v => String(v || '').toLowerCase().includes(q)))
        .sort((a, b) => (Number.isInteger(a.num) ? a.num : 1e9) - (Number.isInteger(b.num) ? b.num : 1e9) || (a.name || '').localeCompare(b.name || ''));
      const row = i => `<button type="button" class="dc-row" role="row" data-dc-open="${esc(i.id)}"><span class="dc-id">${esc(numTag(i.num))}</span><span><strong>${esc(i.name || 'Untitled')}</strong></span><span>${esc(clsName(i))}</span><span class="dc-own" title="${esc(ownerName(i))}">${ownerIcon(i)}</span><span>${esc(catName(effCat(i)))}</span><span>${esc(i.created || '')}</span></button>`;
      return '<div class="dc-row dc-head" role="row"><span>ID</span><span>Name</span><span>Class</span><span>Owner</span><span>Category</span><span>Created</span></div>' + (list.length ? list.map(row).join('') : '<p class="row-hint">No documents match.</p>');
    };
    box.innerHTML = `<div class="sec-head"><h4 class="icon-group-title" style="margin:0">All documents (${all.length})</h4><span style="display:inline-flex;gap:8px"><button class="nb" type="button" id="dcAddInv">Add new invoice</button><button class="nb primary" type="button" id="dcAdd">Add new document</button></span></div>`
      + (!all.length ? '<p class="row-hint">No objects of type Document yet.</p>'
        : `<input class="txt dc-search" id="dcQ" type="search" placeholder="Search documents" aria-label="Search documents" value="${esc(dcQ)}"><div class="dc-list" id="dcList" role="table" aria-label="Documents">${rowsHtml()}</div>`);
    const s = box.querySelector('#dcQ'); if(s) s.oninput = () => { dcQ = s.value; box.querySelector('#dcList').innerHTML = rowsHtml(); };
  }
  document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('[data-dc-open]'); if(c && !c.classList.contains('dc-head')) openItem(c.dataset.dcOpen); });
  document.getElementById('itemDlg').addEventListener('close', () => { try{ paintDocs(); }catch(e){} });
  document.addEventListener('click', e => {
    const inv = e.target.closest && e.target.closest('#dcAddInv');
    if(!(inv || (e.target.closest && e.target.closest('#dcAdd')))) return;
    let dc = docCat(), newCat = null;
    if(!dc){ dc = newCat = {id: uid(), name: 'Documents', parent: null}; }
    const k = CLASSES.find(x => /^documents?$/i.test((x.name || '').trim()));
    const it = {id: guid(), name: inv ? 'New invoice' : 'New document', category: dc.id, meta: {}};
    if(k) it.cls = k.id;
    if(inv){
      // the document type "Invoice" is added to the Document Types list if it is not there yet
      const f = META.find(x => x.id === GID.prop.doctype); let l = f && f.type === 'list' ? vlById(f.vl) : null;
      if(l){ let v = (l.items || []).find(x => /^invoices?$/i.test((x.name || '').trim())); if(!v){ v = {id: guid(), name: 'Invoice'}; l.items = (l.items || []).concat([v]); saveVL(); try{ paintValueLists(); }catch(err){} } it.meta[GID.prop.doctype] = v.id; }
    }
    stampNew(it); it._new = {cat: newCat}; openItem(it.id, it);
  });
  registerModule('documentation', {mount: host => { host.innerHTML = '<section class="dc-wrap" id="profDocs" aria-label="Documents"></section>'; paintDocs(); }});
