// Hearthlog: Journey: left menu, entries, notes.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- Journey: left menu ----------
  (function journeyMenu(){
    const panel = document.getElementById('panel-journey');
    if(!panel) return;
    const items = ['To-Do', 'Daily', 'Monthly', 'Yearly', 'Weekly'], ORDER = [0, 1, 4, 2, 3]; // Weekly is stored last but shown after Daily
    panel.innerHTML = `<div class="jr-wrap"><nav class="jr-menu" aria-label="Journey sections">${ORDER.map(i =>
      `<button class="jr-item" type="button" data-jr="${i}" aria-pressed="${i === 0}">${items[i]}</button>`).join('')}</nav><section class="jr-body"><div class="sec-head"><h2 class="jr-title" id="jrTitle">${items[0]}</h2><button class="nb sec-add" type="button" id="jrAdd" aria-label="Add to To-Do">+</button></div><div class="jr-tracker" id="jrTracker"></div><div id="jrTimeline" hidden></div><h3 class="jr-title jr-done-title" id="jrOpenTitle" hidden>Open Tasks</h3><div class="jr-row jr-headrow"><span>Item</span><span>Owner</span><span>Date</span><span>State</span><span></span></div><ul class="jr-list" id="jrList"></ul><div id="jrDoneWrap" hidden><h3 class="jr-title jr-done-title">Completed Tasks</h3><div class="jr-row jr-headrow jr-row5"><span>Item</span><span>Owner</span><span>Completed</span><span>State</span><span></span></div><ul class="jr-list" id="jrDoneList"></ul></div></section></div>`;
    panel.querySelector('.jr-menu').addEventListener('click', e => {
      const b = e.target.closest('[data-jr]');
      if(!b) return;
      panel.querySelectorAll('.jr-item').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      cur = Number(b.dataset.jr);
      document.getElementById('jrTitle').textContent = items[cur];
      document.getElementById('jrAdd').setAttribute('aria-label', 'Add to ' + items[cur]);
      paintJr();
    });

    // Each category keeps its own entries. To-Do entries have a tick box.
    const JR_KEY = 'hearthbook-journey-v1';
    let cur = 0, JR = [[], [], [], [], []];
    try{ const s = JSON.parse(localStorage.getItem(JR_KEY) || 'null'); if(Array.isArray(s) && (s.length === 4 || s.length === 5)) JR = s.map(a => Array.isArray(a) ? a : []); while(JR.length < 5) JR.push([]); }catch(e){}
    const fmtJr = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); };
    jrData = () => ({JR, LOG});
    const saveJr = () => { try{ localStorage.setItem(JR_KEY, JSON.stringify(JR)); }catch(e){} try{ renderCharWeek(); }catch(e){} };
    // Daily (1), Monthly (2), Yearly (3) and Weekly (4) entries each have a Periodic Task object; its Interval says which list
    const PT_INT = {1: 'Daily', 2: 'Monthly', 3: 'Yearly', 4: 'Weekly'};
    // To-Do (0) entries are To-Do objects, with Due date and Done
    const ptReady = () => CLASSES.some(k => k.id === GID.cls.ptask) && CLASSES.some(k => k.id === GID.cls.todo) && (!SH.db || (OB.first.knowledge && SH.role !== 'viewer'));
    function ptWrite(list, x){
      if(!(PT_INT[list] || list === 0) || !ptReady()) return false;
      const cls = list === 0 ? GID.cls.todo : GID.cls.ptask;
      // find the entry's object: by its stored id, then by the entry id kept on the object, then an unclaimed object of the same class and title
      const me = (K.items.find(i => i.userId && i.userId === SH.myId) || {}).id || '';
      let it = (x.objId && K.items.find(i => i.id === x.objId)) || K.items.find(i => i.jrId === x.id)
        || K.items.filter(i => i.cls === cls && !i.jrId && i.name === x.text && (!me || !i.createdBy || i.createdBy === me)).sort((a, b) => (a.num || 1e9) - (b.num || 1e9))[0];
      if(!it){ it = stampNew({id: guid(), cls, meta: {}}); K.items.push(it); }
      x.objId = it.id; it.jrId = x.id;
      it.cls = cls; it.name = x.text; it.meta = it.meta || {};
      if(list === 0){ const d = noteDueId(); if(x.date) it.meta[d] = x.date; else delete it.meta[d]; it.meta[TODO_DONE] = !!x.done; }
      else it.meta[PT.prop] = PT.vals[PT_INT[list]];
      return true;
    }
    function ptDrop(x){ if(x && x.objId && ptReady()){ K.items = K.items.filter(i => i.id !== x.objId); return true; } return false; }
    window.__jrSync = () => {
      try{
        if(!ptReady() || (SH.db && !SH.personalReady)) return;
        let ch = false; [0, 1, 2, 3, 4].forEach(l => (JR[l] || []).forEach(x => { const o = x.objId && K.items.find(i => i.id === x.objId); if(!o || o.jrId !== x.id){ if(ptWrite(l, x)) ch = true; } }));
        // duplicates made before entries were linked: unclaimed copies with the same class and title as a linked object are removed
        const me = (K.items.find(i => i.userId && i.userId === SH.myId) || {}).id || '';
        const tcls = [GID.cls.todo, GID.cls.ptask], linked = new Set(K.items.filter(i => tcls.includes(i.cls) && i.jrId).map(i => i.cls + '|' + i.name));
        const n0 = K.items.length; K.items = K.items.filter(i => !(tcls.includes(i.cls) && !i.jrId && linked.has(i.cls + '|' + i.name) && (!me || i.createdBy === me)));
        if(K.items.length !== n0) ch = true;
        if(ch){ window.__saveK && window.__saveK(); saveJr(); }
      }catch(e){}
    };
    // Tasks finished before completion dates were recorded get today's date, the first day it is known they were done.
    { let fix = false; (JR[0] || []).forEach(x => { if(x.done && !x.doneAt){ x.doneAt = new Date().toLocaleDateString('en-CA'); fix = true; } }); if(fix) saveJr(); }
    const todayStr = () => new Date().toLocaleDateString('en-CA');
    const isOver = x => cur !== 1 && !x.done && !!x.date && x.date < todayStr();
    const ICO_OVER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19z"/><path d="M12 10v5M12 17.5v.5"/></svg>';
    const ICO_DONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const stateHtml = x => x.done || (cur === 1 && x.doneOn === todayStr()) ? ICO_DONE + 'Done' : isOver(x) ? ICO_OVER + 'Overdue' : (x.date && cur !== 1 ? 'Upcoming' : 'Open');
    // Completion log for the time-based categories (1 Daily, 2 Monthly, 3 Yearly): one entry per time an item was marked done.
    const LOG_KEY = 'hearthbook-journey-log-v1';
    let LOG = {1: [], 2: [], 3: [], 4: []};
    try{ const s = JSON.parse(localStorage.getItem(LOG_KEY) || 'null'); if(s && typeof s === 'object') LOG = {1: s[1] || [], 2: s[2] || [], 3: s[3] || [], 4: s[4] || []}; }catch(e){}
    const saveLog = () => { try{ localStorage.setItem(LOG_KEY, JSON.stringify(LOG)); }catch(e){} };
    const isoOf = d => d.toLocaleDateString('en-CA');
    const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    // iso date plus a number of months, keeping the day of month where the month is long enough
    const addPeriod = (iso, months) => {
      const [y, m, d] = iso.split('-').map(Number), t = new Date(y, m - 1 + months, 1);
      const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
      return isoOf(new Date(t.getFullYear(), t.getMonth(), Math.min(d, last)));
    };
    const doneBtn = x => {
      const dis = cur === 1 && x.doneOn === todayStr();
      return `<button class="nb jr-done" type="button" data-jr-complete="${x.id}" ${dis ? 'disabled' : ''} aria-label="Mark ${esc(x.text)} done">Done</button>`;
    };
    function completeItem(id){
      const it = JR[cur].find(x => x.id === id); if(!it) return;
      const t = todayStr();
      if(cur === 1){ if(it.doneOn === t) return; it.doneOn = t; }
      else if(it.date){
        if(cur === 4){ const [yy, mm, dd] = it.date.split('-').map(Number); let k = 1, n = isoOf(new Date(yy, mm - 1, dd + 7)); while(n <= t && k < 2000){ k++; n = isoOf(new Date(yy, mm - 1, dd + 7 * k)); } it.date = n; }
        else{
        const step = cur === 2 ? 1 : 12; let k = 1, n = addPeriod(it.date, k * step);
        while(n <= t && k < 2000){ k++; n = addPeriod(it.date, k * step); }
        it.date = n;
        }
      }
      LOG[cur].push({id, d: t}); saveLog(); saveJr(); paintJr();
    }
    // does a log date fall in the current period of the category (today, this week, month or year)?
    const weekBounds = () => { const n = new Date(), mon = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7)); return [isoOf(mon), isoOf(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6))]; };
    const inPeriod = d => { if(cur === 4){ const [a, b] = weekBounds(); return d >= a && d <= b; } const len = cur === 1 ? 10 : cur === 2 ? 7 : 4; return d.slice(0, len) === isoOf(new Date()).slice(0, len); };
    function paintTracker(){
      const box = document.getElementById('jrTracker');
      if(cur === 0){ box.innerHTML = ''; box.hidden = true; return; }
      box.hidden = false;
      // Percentage of the category's items done in the current period (today, this month, this year).
      const now = new Date(), len = cur === 1 ? 10 : cur === 2 ? 7 : 4;
      const key = isoOf(now).slice(0, len);
      const doneIds = new Set(LOG[cur].filter(e => inPeriod(e.d)).map(e => e.id));
      const total = JR[cur].length, done = JR[cur].filter(x => doneIds.has(x.id)).length;
      const pct = total ? Math.round(done / total * 100) : 0;
      const period = cur === 1 ? 'today' : cur === 4 ? 'this week' : cur === 2 ? 'this month' : 'this year';
      box.innerHTML = `<div class="tr-title">Tracker <strong class="tr-pct">${pct}%</strong></div><div class="tr-gauge" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Share of ${items[cur]} items done ${period}"><div class="tr-fill" style="width:${pct}%"></div></div>`;
    }
    // Monthly and Yearly entries are placed on a timeline of the current month / year (they repeat every month / year)
    const tlShow = {2: true, 3: true, 4: true};
    function paintTimeline(){
      const box = document.getElementById('jrTimeline');
      if(cur !== 2 && cur !== 3 && cur !== 4){ box.hidden = true; box.innerHTML = ''; return; }
      box.hidden = false;
      const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), dim = new Date(y, mo + 1, 0).getDate();
      const len = cur === 2 ? 7 : 4, key = isoOf(now).slice(0, len);
      const doneIds = new Set(LOG[cur].filter(e => inPeriod(e.d)).map(e => e.id));
      const dated = JR[cur].filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.date || '')), undated = JR[cur].length - dated.length;
      let marks, ticks, today;
      if(cur === 4){
        const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], wdOf = iso => { const [yy, mm, dd] = iso.split('-').map(Number); return (new Date(yy, mm - 1, dd).getDay() + 6) % 7; };
        marks = dated.map(x => { const w = wdOf(x.date); return {x: w / 6 * 100, label: x.text, sub: WD[w], done: doneIds.has(x.id)}; });
        ticks = WD.map((n, i) => ({x: i / 6 * 100, label: n})); today = ((now.getDay() + 6) % 7) / 6 * 100;
      }else if(cur === 2){
        const xd = d => (Math.min(d, dim) - 1) / (dim - 1) * 100;
        marks = dated.map(x => { const d = +x.date.slice(8, 10); return {x: xd(d), label: x.text, sub: 'Day ' + d, done: doneIds.has(x.id)}; });
        ticks = [1, 5, 10, 15, 20, 25, dim].map(d => ({x: xd(d), label: String(d)})); today = xd(now.getDate());
      }else{
        const xy = (m, d) => (Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86400000 / 364 * 100;
        marks = dated.map(x => { const m = +x.date.slice(5, 7), d = +x.date.slice(8, 10); return {x: xy(m, d), label: x.text, sub: d + ' ' + MON[m - 1], done: doneIds.has(x.id)}; });
        ticks = MON.map((n, i) => ({x: xy(i + 1, 1), label: n})); today = xy(mo + 1, now.getDate());
      }
      const wb = weekBounds(), wbFmt = iso => { const [yy, mm, dd] = iso.split('-').map(Number); return dd + ' ' + MON[mm - 1]; };
      const title = cur === 4 ? wbFmt(wb[0]) + ' – ' + wbFmt(wb[1]) + ' ' + y : cur === 2 ? MON[mo] + ' ' + y : String(y);
      box.innerHTML = `<div class="ct-tl"><div class="ct-tl-bar"><strong>${esc(title)}</strong><span class="muted small">${dated.length} dated ${dated.length === 1 ? 'entry' : 'entries'}${undated ? ', ' + undated + ' without a date' : ''}</span><button class="nb" type="button" id="jrTlBtn" style="margin-left:auto" aria-expanded="${tlShow[cur]}">${tlShow[cur] ? 'Hide timeline' : 'Show timeline'}</button></div>`
        + (tlShow[cur] ? (marks.length ? tlRender({marks, ticks, today, minW: cur === 4 ? 600 : cur === 2 ? 640 : 760, gap: cur === 4 ? 17 : cur === 2 ? 15 : 13}) : '<p class="muted small" style="margin:8px 14px">Add entries with a date to see them here.</p>') : '') + '</div>';
    }
    function paintJr(){
      paintTracker(); paintTimeline();
      const ul = document.getElementById('jrList');
      document.querySelector('.jr-body').classList.toggle('nodate', cur === 1); // Daily has no dates
      const key = x => x.date || '9999-99-99';
      const list = cur <= 1 ? JR[cur] : JR[cur].slice().sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
      const rowHtml = x => `<li class="jr-row${x.done ? ' done' : ''}${isOver(x) ? ' overdue' : ''}"><span class="jr-cell-item">${cur === 0 ? `<input type="checkbox" data-jr-done="${x.id}" ${x.done ? 'checked' : ''} aria-label="Done: ${esc(x.text)}">` : ''}<span class="jr-text">${esc(x.text)}</span></span><span class="jr-owner">${ownerAvs(ownersOf(x), 26)}</span><span class="jr-date">${x.date ? esc(fmtJr(x.date)) : '–'}</span><span class="jr-state">${stateHtml(x)}</span><span class="jr-acts">${cur >= 1 ? doneBtn(x) : ''}<button class="icon item-edit" type="button" data-jr-edit="${x.id}" aria-label="Edit ${esc(x.text)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button><button class="icon item-del" type="button" data-jr-del="${x.id}" aria-label="Remove ${esc(x.text)}">&times;</button></span></li>`;
      const open = cur === 0 ? list.filter(x => !x.done) : list, fin = cur === 0 ? list.filter(x => x.done) : [];
      ul.innerHTML = open.length ? open.map(rowHtml).join('') : '<li class="muted">Nothing here yet. Use + to add.</li>';
      document.getElementById('jrOpenTitle').hidden = cur !== 0;
      const dw = document.getElementById('jrDoneWrap');
      dw.hidden = !fin.length;
      document.getElementById('jrDoneList').innerHTML = fin.map(x => rowHtml(x).replace('class="jr-row ', 'class="jr-row jr-row5 ').replace(/(<span class="jr-date">.*?<\/span>)/, `<span class="jr-date">${x.doneAt ? esc(fmtJr(x.doneAt)) : '–'}</span>`)).join('');
    }
    const dlg = document.getElementById('jrDlg'), txt = document.getElementById('jrText'), jrDate = document.getElementById('jrDate');
    let jrEditing = null;
    document.getElementById('jrAdd').addEventListener('click', () => {
      document.getElementById('jrDlgTitle').textContent = 'Add to ' + items[cur];
      jrEditing = null; txt.value = ''; jrDate.value = ''; jrDate.closest('label').hidden = cur === 1; setOwners([]); dlg.showModal(); txt.focus();
    });
    document.getElementById('jrCancel').addEventListener('click', () => dlg.close());
    // Weekly tasks can have several owners (check boxes); the other lists have one (drop-down)
    const setOwners = ids => {
      const many = cur === 4;
      document.getElementById('jrOwnerOne').hidden = many; document.getElementById('jrOwnerMany').hidden = !many;
      document.getElementById('jrOwner').innerHTML = ownerOpts(ids[0] || '');
      document.getElementById('jrOwnerBoxes').innerHTML = MEM.length ? MEM.map(m => `<label class="jr-ownbox"><input type="checkbox" value="${esc(m.id)}"${ids.includes(m.id) ? ' checked' : ''}> ${ownerAv(m.id, 22)} <span>${esc(memTitle(m))}</span></label>`).join('') : '<span class="muted small">No family members yet.</span>';
    };
    document.getElementById('jrForm').addEventListener('submit', e => {
      e.preventDefault();
      const text = txt.value.trim(); if(!text) return;
      const many = cur === 4, owners = many ? [...document.querySelectorAll('#jrOwnerBoxes input:checked')].map(i => i.value) : [document.getElementById('jrOwner').value].filter(Boolean);
      const own = o => { delete o.owner; delete o.owners; if(owners.length){ if(many) o.owners = owners; else o.owner = owners[0]; } };
      let pch = false;
      if(jrEditing){ jrEditing.text = text; jrEditing.date = cur === 1 ? '' : jrDate.value; own(jrEditing); pch = ptWrite(cur, jrEditing); }
      else { const o = {id: uid(), text, date: cur === 1 ? '' : jrDate.value, done: false}; own(o); JR[cur].push(o); pch = ptWrite(cur, o); }
      if(pch) window.__saveK && window.__saveK();
      saveJr(); paintJr(); dlg.close();
    });
    document.querySelector('.jr-body').addEventListener('click', e => {
      if(e.target.closest('#jrTlBtn')){ tlShow[cur] = !tlShow[cur]; paintTimeline(); return; }
      const cb = e.target.closest('[data-jr-complete]');
      if(cb){ completeItem(cb.dataset.jrComplete); return; }
      const d = e.target.closest('[data-jr-del]');
      if(d){ const gone = JR[cur].find(x => x.id === d.dataset.jrDel); if(ptDrop(gone)) window.__saveK && window.__saveK(); JR[cur] = JR[cur].filter(x => x.id !== d.dataset.jrDel); saveJr(); paintJr(); return; }
      const ed = e.target.closest('[data-jr-edit]');
      if(ed){
        const it = JR[cur].find(x => x.id === ed.dataset.jrEdit); if(!it) return;
        jrEditing = it;
        document.getElementById('jrDlgTitle').textContent = 'Edit entry';
        txt.value = it.text; jrDate.value = it.date || ''; jrDate.closest('label').hidden = cur === 1; setOwners(ownersOf(it));
        dlg.showModal(); txt.focus();
      }
    });
    document.querySelector('.jr-body').addEventListener('change', e => {
      const c = e.target.closest('[data-jr-done]'); if(!c) return;
      const it = JR[cur].find(x => x.id === c.dataset.jrDone); if(it){ it.done = c.checked; if(c.checked) it.doneAt = todayStr(); else delete it.doneAt; if(ptWrite(cur, it)) window.__saveK && window.__saveK(); saveJr(); paintJr(); }
    });
    paintJr();
    // Daily items and trackers start over at 00:00: repaint at local midnight, and when the tab wakes up after being away
    let jrDay = todayStr();
    const jrRoll = () => { if(todayStr() !== jrDay){ jrDay = todayStr(); paintJr(); } };
    const jrArm = () => { const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1); setTimeout(() => { jrRoll(); jrArm(); }, next - n); };
    jrArm();
    document.addEventListener('visibilitychange', () => { if(!document.hidden) jrRoll(); });
    window.addEventListener('focus', jrRoll);
  })();
