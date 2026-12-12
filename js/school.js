// Hearthlog: School profession: homework grid, daily routine, points.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- School page: weekly homework grid, daily routine strip, points chart ----------
  function mountSchool(box, p){
    const iso = d => d.toLocaleDateString('en-CA');
    const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    // each kid has their own school content: subjects, grid, routine and points
    const root = p.school = p.school || {};
    if(!Array.isArray(root.kids)){
      // a new School page starts with the family members whose role says they are a child, or one blank tab
      let kids = []; try{ kids = MEM.filter(m => /kid|child|son|daughter|lapsi|poika|tytär/i.test(m.role || '')).map(m => ({id: m.id, name: memTitle(m), data: {}})); }catch(e){}
      root.kids = kids.length ? kids : [{id: guid(), name: 'Child', data: {}}];
      if(root.subjects || root.grid || root.steps){ root.kids[0].data = {subjects: root.subjects, steps: root.steps, grid: root.grid, ticks: root.ticks, reward: root.reward}; delete root.subjects; delete root.steps; delete root.grid; delete root.ticks; delete root.reward; }
    }
    let kidIdx = 0, sc = root.kids[0].data;
    const initKid = () => { sc = root.kids[kidIdx].data; initData(); };
    function initData(){
    if(!Array.isArray(sc.subjects)) sc.subjects = ['Math', 'Reading', 'Writing'].map(n => ({id: guid(), name: n}));
    if(!Array.isArray(sc.steps)) sc.steps = ['Write the homework down', 'Pack the school bag', 'Start homework', 'Finish homework', 'Show a parent'].map(n => ({id: guid(), name: n}));
    sc.grid = sc.grid || {}; sc.ticks = sc.ticks || {}; sc.reward = sc.reward || {name: '', goal: 10};
    }
    initData();
    const today = new Date(); let wk = mondayOf(today), dayIdx = Math.min(4, (today.getDay() + 6) % 7), editSteps = false;
    const gk = (sid, date) => sid + '|' + iso(date), cell = (sid, date) => sc.grid[gk(sid, date)] || {};
    const dayDate = i => addDays(wk, i);
    const routineDone = date => sc.steps.length > 0 && sc.steps.every(st => (sc.ticks[iso(date)] || {})[st.id]);
    const allDone = date => sc.subjects.length > 0 && sc.subjects.every(su => cell(su.id, date).n || cell(su.id, date).d);
    const allChecked = date => sc.subjects.length > 0 && sc.subjects.every(su => cell(su.id, date).n || cell(su.id, date).c);
    const pts = date => (routineDone(date) ? 1 : 0) + (allDone(date) ? 1 : 0) + (allChecked(date) ? 1 : 0);
    const fmtRange = () => { const a = wk, b = addDays(wk, 4); return a.getDate() + ' ' + MONS[a.getMonth()] + ' – ' + b.getDate() + ' ' + MONS[b.getMonth()] + ' ' + b.getFullYear(); };
    const tick = (on, k, sid, i, label) => `<button type="button" class="sc-t${on ? ' on' : ''}" data-sc="${k}" data-su="${esc(sid)}" data-day="${i}" aria-pressed="${on}" title="${esc(label)}" aria-label="${esc(label)}">${k === 'n' ? 'N' : k === 'd' ? 'D' : '✓'}</button>`;
    function paint(){
      const week = [0, 1, 2, 3, 4].map(dayDate), total = week.reduce((n, d) => n + pts(d), 0), goal = Math.max(1, +sc.reward.goal || 10);
      const grid = `<table class="ct-table sc-table"><thead><tr><th scope="col">Subject</th>${week.map((d, i) => `<th scope="col">${DAYS[i]}<br><span class="muted small">${d.getDate()} ${MONS[d.getMonth()]}</span></th>`).join('')}<th scope="col">Done</th><th scope="col"><span class="sr-only">Remove</span></th></tr></thead><tbody>`
        + (sc.subjects.length ? sc.subjects.map(su => `<tr><td><strong>${esc(su.name)}</strong></td>${week.map((d, i) => { const c = cell(su.id, d); return `<td class="sc-cell">${tick(!!c.n, 'n', su.id, i, DAYS[i] + ': ' + su.name + ' no homework')}${c.n ? '' : tick(!!c.d, 'd', su.id, i, DAYS[i] + ': ' + su.name + ' done') + tick(!!c.c, 'c', su.id, i, DAYS[i] + ': ' + su.name + ' checked by a parent')}</td>`; }).join('')}<td>${week.filter(d => cell(su.id, d).n || cell(su.id, d).d).length}/5</td><td class="ct-act"><button class="nb bk-circ" type="button" data-sc-rmsu="${esc(su.id)}" aria-label="Remove subject ${esc(su.name)}" title="Remove subject">&times;</button></td></tr>`).join('') : '<tr><td colspan="8" class="muted">No subjects yet. Add one below.</td></tr>') + '</tbody></table>';
      const stepsHtml = editSteps
        ? `<ul class="vl-items">${sc.steps.map((st, n) => `<li><input class="txt" type="text" maxlength="40" value="${esc(st.name)}" data-sc-stepname="${n}" aria-label="Step ${n + 1}"><button class="icon item-del" type="button" data-sc-rmstep="${n}" aria-label="Remove step ${esc(st.name)}">&times;</button></li>`).join('')}</ul><div class="vl-addrow"><input class="txt" id="scNewStep" type="text" maxlength="40" placeholder="New step" aria-label="New step"><button class="nb nb-add" type="button" id="scAddStep">Add</button></div>`
        : `<div class="sc-strip">${sc.steps.map((st, n) => { const on = !!(sc.ticks[iso(dayDate(dayIdx))] || {})[st.id]; return `<button type="button" class="sc-step${on ? ' on' : ''}" data-sc-step="${esc(st.id)}" aria-pressed="${on}"><span class="sc-n">${on ? '✓' : n + 1}</span><span>${esc(st.name)}</span></button>${n < sc.steps.length - 1 ? '<span class="sc-arrow" aria-hidden="true">→</span>' : ''}`; }).join('') || '<span class="muted">No steps yet. Use Edit steps.</span>'}</div>`;
      const doneN = sc.steps.filter(st => (sc.ticks[iso(dayDate(dayIdx))] || {})[st.id]).length;
      const bars = week.map((d, i) => { const v = pts(d), h = v * 28; return `<g><rect x="${i * 64 + 16}" y="${100 - h}" width="40" height="${h}" rx="8" fill="${v === 3 ? '#33704f' : v ? '#7da07a' : '#d6e0da'}"/><text x="${i * 64 + 36}" y="${94 - h}" text-anchor="middle" font-size="12" fill="#1f2e27">${v}</text><text x="${i * 64 + 36}" y="118" text-anchor="middle" font-size="11" fill="#5a6b62">${DAYS[i]}</text></g>`; }).join('');
      box.innerHTML = `<div class="sc-kids" role="tablist" aria-label="Kid">${root.kids.map((k, i) => `<button type="button" class="sc-kid${i === kidIdx ? ' on' : ''}" role="tab" aria-selected="${i === kidIdx}" data-sc-kid="${i}">${esc(k.name)}</button>`).join('')}</div><div class="sc-wrap">
        <div class="ct-tl"><div class="ct-tl-bar"><strong>${esc(root.kids[kidIdx].name)}: weekly homework grid</strong><span class="muted small">N = no homework · D = done · ✓ = checked by a parent</span></div>
          <div class="sc-nav"><button class="nb" type="button" data-sc-week="-1" aria-label="Previous week">‹</button><strong>${esc(fmtRange())}</strong><button class="nb" type="button" data-sc-week="1" aria-label="Next week">›</button><button class="nb" type="button" data-sc-week="0">This week</button></div>
          <div class="ct-tl-scroll" style="padding:0 14px">${grid}</div>
          <div class="vl-addrow" style="margin:8px 14px"><input class="txt" id="scNewSubj" type="text" maxlength="30" placeholder="New subject" aria-label="New subject"><button class="nb nb-add" type="button" id="scAddSubj">Add subject</button></div></div>
        <div class="ct-tl sc-hide"><div class="ct-tl-bar"><strong>${esc(root.kids[kidIdx].name)}: daily routine</strong><span class="muted small">${editSteps ? '' : doneN + ' of ' + sc.steps.length + ' steps done'}</span><button class="nb" type="button" id="scEditSteps" style="margin-left:auto">${editSteps ? 'Done editing' : 'Edit steps'}</button></div>
          <div class="sc-days" role="group" aria-label="Day">${week.map((d, i) => `<button type="button" class="sc-day${i === dayIdx ? ' on' : ''}" data-sc-day="${i}" aria-pressed="${i === dayIdx}">${DAYS[i]} ${d.getDate()}${routineDone(d) ? ' ✓' : ''}</button>`).join('')}</div>
          <div style="padding:6px 14px 12px">${stepsHtml}</div></div>
        <div class="ct-tl sc-hide"><div class="ct-tl-bar"><strong>${esc(root.kids[kidIdx].name)}: points chart</strong><span class="muted small">Each day: 1 point for the routine, 1 for all homework done, 1 for all checked by a parent</span></div>
          <div class="sc-pts"><svg viewBox="0 0 330 126" role="img" aria-label="Points per day" width="330" height="126">${bars}</svg>
            <div class="sc-goal"><div><strong>${total}</strong> of ${goal} points this week</div><div class="tr-gauge" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(total, goal)}"><span style="display:block;height:100%;width:${Math.min(100, total / goal * 100)}%;border-radius:inherit;background:#33704f"></span></div>
              <div class="sc-reward ${total >= goal ? 'won' : ''}">${total >= goal ? '🎉 Reward earned' + (sc.reward.name ? ': ' + esc(sc.reward.name) : '!') : (sc.reward.name ? 'Reward: ' + esc(sc.reward.name) : 'Choose a reward below.')}</div>
              <div class="vl-addrow"><input class="txt" id="scReward" type="text" maxlength="40" placeholder="Reward, for example Friday movie" value="${esc(sc.reward.name)}" aria-label="Reward"><input class="txt" id="scGoal" type="number" min="1" max="15" value="${goal}" aria-label="Points needed" style="max-width:80px"></div></div></div></div></div>`;
    }
    const save = () => { saveP(); paint(); };
    box.onclick = e => {
      const t = e.target;
      let b;
      if((b = t.closest('[data-sc]'))){
        const k = b.dataset.sc, key = gk(b.dataset.su, dayDate(+b.dataset.day)), c = sc.grid[key] = sc.grid[key] || {}, on = !c[k];
        c[k] = on;
        if(on){ if(k === 'n'){ c.d = false; c.c = false; } if(k === 'c') c.d = true; }
        else if(k === 'd') c.c = false;
        save(); return;
      }
      if((b = t.closest('[data-sc-kid]'))){ kidIdx = +b.dataset.scKid; editSteps = false; initKid(); paint(); return; }
      if((b = t.closest('[data-sc-week]'))){ const n = +b.dataset.scWeek; wk = n === 0 ? mondayOf(new Date()) : addDays(wk, n * 7); if(n === 0) dayIdx = Math.min(4, (new Date().getDay() + 6) % 7); paint(); return; }
      if((b = t.closest('[data-sc-day]'))){ dayIdx = +b.dataset.scDay; paint(); return; }
      if((b = t.closest('[data-sc-step]'))){ const k = iso(dayDate(dayIdx)), tk = sc.ticks[k] = sc.ticks[k] || {}; tk[b.dataset.scStep] = !tk[b.dataset.scStep]; save(); return; }
      if(t.closest('#scEditSteps')){ editSteps = !editSteps; paint(); return; }
      if(t.closest('#scAddSubj')){ const i = box.querySelector('#scNewSubj'), v = i.value.trim(); if(v){ sc.subjects.push({id: guid(), name: v}); save(); } return; }
      if(t.closest('#scAddStep')){ const i = box.querySelector('#scNewStep'), v = i.value.trim(); if(v){ sc.steps.push({id: guid(), name: v}); save(); } return; }
      if((b = t.closest('[data-sc-rmsu]'))){ sc.subjects = sc.subjects.filter(x => x.id !== b.dataset.scRmsu); save(); return; }
      if((b = t.closest('[data-sc-rmstep]'))){ sc.steps.splice(+b.dataset.scRmstep, 1); save(); return; }
    };
    box.onkeydown = e => { if(e.key === 'Enter'){ if(e.target.id === 'scNewSubj'){ e.preventDefault(); box.querySelector('#scAddSubj').click(); } else if(e.target.id === 'scNewStep'){ e.preventDefault(); box.querySelector('#scAddStep').click(); } } };
    box.oninput = e => {
      const n = e.target.dataset && e.target.dataset.scStepname;
      if(n !== undefined && sc.steps[+n]){ sc.steps[+n].name = e.target.value; saveP(); }
    };
    box.onchange = e => {
      if(e.target.id === 'scReward'){ sc.reward.name = e.target.value.trim(); save(); }
      else if(e.target.id === 'scGoal'){ sc.reward.goal = Math.max(1, Math.min(15, parseInt(e.target.value, 10) || 10)); save(); }
    };
    paint();
  }
  // Health page: one person card for each family member; clicking a card opens it in a window with the health tracker
  const hcAge = v => { const d = new Date(v + 'T00:00'); if(isNaN(d)) return ''; const n = new Date(); let a = n.getFullYear() - d.getFullYear(); if(n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a >= 0 ? a + ' years' : ''; };
  const hcBmi = m => { const h = parseFloat(m.height) / 100, w = parseFloat(m.weight); return h > 0 && w > 0 ? (w / (h * h)).toFixed(1) : ''; };
  const hcStats = m => `<span class="hc-stats"><span><em>Height</em> <b>${m.height ? esc(m.height) + ' cm' : '–'}</b></span><span><em>Weight</em> <b>${m.weight ? esc(m.weight) + ' kg' : '–'}</b></span></span>`;
  function hcCard(m){
    const b = memBdayOf(m), ag = b ? hcAge(b) : '';
    return `<article class="hc-card" role="button" tabindex="0" data-hc="${esc(m.id)}" aria-label="Open health card of ${esc(memTitle(m))}">${memAv(m, 56)}<div class="hc-info"><h3>${esc(memTitle(m))}</h3>${m.role ? `<span class="muted small">${esc(m.role)}</span>` : ''}${b ? `<span class="small">${esc(fmtBday(b))}</span>` : ''}${m.notes ? `<p class="small muted">${esc(m.notes)}</p>` : ''}${hcStats(m)}${ag ? `<span class="small hc-age"><strong>${esc(ag)}</strong></span>` : ''}</div></article>`;
  }
  function healthCards(){
    if(!MEM.length) return '<section class="hc-wrap" aria-label="Family"><p class="row-hint">No family members yet. Add them in Settings, Family members.</p></section>';
    return '<section class="hc-wrap" aria-label="Family">' + MEM.map(hcCard).join('') + '</section>';
  }
  function hcChart(m){
    const pts = (m.hist || []).filter(x => x && x.d && isFinite(x.v));
    if(pts.length < 1) return '<p class="muted small">Weight over time appears here once a weight is saved.</p>';
    const W = 300, H = 110, L = 32, R = 10, T = 10, B = 22, vals = pts.map(x => x.v), lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1);
    const t = pts.map(x => new Date(x.d + 'T00:00').getTime()), t0 = Math.min(...t), t1 = Math.max(...t);
    const X = i => pts.length === 1 || t1 === t0 ? (L + W - R) / 2 : L + (t[i] - t0) / (t1 - t0) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const path = pts.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.v).toFixed(1)).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="hc-chart" role="img" aria-label="Weight over time"><line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="#9cb9c7"/><line x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}" stroke="#9cb9c7"/><text x="${L - 4}" y="${T + 4}" font-size="9" text-anchor="end" fill="#5a6b62">${hi}</text><text x="${L - 4}" y="${H - B}" font-size="9" text-anchor="end" fill="#5a6b62">${lo}</text><path d="${path}" fill="none" stroke="#33704f" stroke-width="2"/>${pts.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="3" fill="#33704f"/>`).join('')}<text x="${L}" y="${H - 6}" font-size="9" fill="#5a6b62">${esc(pts[0].d)}</text><text x="${W - R}" y="${H - 6}" font-size="9" text-anchor="end" fill="#5a6b62">${esc(pts[pts.length - 1].d)}</text></svg>`;
  }
  let hcDlg = null, hcOpen = null;
  function hcPaintDlg(){
    const m = MEM.find(x => x.id === hcOpen); if(!m){ hcDlg.close(); return; }
    const b = memBdayOf(m);
    hcDlg.innerHTML = `<div class="hcd-in"><div class="hcd-head">${memAv(m, 72)}<div><h3>${esc(memTitle(m))}</h3><span class="muted small">${esc(m.role || '')}</span>${b ? `<div class="small">${esc(fmtBday(b))}</div>` : ''}</div></div>
      <div class="hcd-tracker"><div class="row-label">Health tracker</div>
      <label class="char-stat"><span class="char-lbl">Height</span><span class="char-val"><input class="txt" id="hcH" type="number" min="0" max="260" inputmode="decimal" placeholder="0" value="${esc(m.height || '')}"><em>cm</em></span></label>
      <label class="char-stat"><span class="char-lbl">Weight</span><span class="char-val"><input class="txt" id="hcW" type="number" min="0" max="400" inputmode="decimal" placeholder="0" value="${esc(m.weight || '')}"><em>kg</em></span></label>
      <div class="char-stat"><span class="char-lbl">Age</span><span class="char-val"><strong>${b && hcAge(b) ? esc(hcAge(b)) : '–'}</strong></span></div>
      <div class="char-stat"><span class="char-lbl">BMI</span><span class="char-val"><strong id="hcBmi">${hcBmi(m) || '–'}</strong></span></div>
      <div id="hcChart">${hcChart(m)}</div></div>
      <div class="hcd-foot"><button class="nb" type="button" id="hcClose">Close</button></div></div>`;
  }
  function hcOpenFor(id){
    if(!hcDlg){
      hcDlg = document.createElement('dialog'); hcDlg.id = 'hcDlg'; hcDlg.setAttribute('aria-label', 'Health card'); document.body.appendChild(hcDlg);
      hcDlg.addEventListener('click', e => { if(e.target === hcDlg || e.target.closest('#hcClose')) hcDlg.close(); });
      hcDlg.addEventListener('change', e => {
        const m = MEM.find(x => x.id === hcOpen); if(!m || !e.target.matches('#hcH,#hcW')) return;
        const v = e.target.value.trim();
        if(e.target.id === 'hcH') m.height = v; else { m.weight = v; const w = parseFloat(v), d = new Date().toLocaleDateString('en-CA'); if(w > 0){ m.hist = m.hist || []; const last = m.hist[m.hist.length - 1]; if(last && last.d === d) last.v = w; else m.hist.push({d, v: w}); } }
        saveMem(); document.getElementById('hcBmi').textContent = hcBmi(m) || '–'; document.getElementById('hcChart').innerHTML = hcChart(m);
        const c = document.querySelector(`.hc-card[data-hc="${CSS.escape(m.id)}"]`); if(c) c.outerHTML = hcCard(m);
      });
    }
    hcOpen = id; hcPaintDlg(); if(!hcDlg.open) hcDlg.showModal();
  }
  document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('.hc-card[data-hc]'); if(c) hcOpenFor(c.dataset.hc); });
  document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.hc-card[data-hc]')){ e.preventDefault(); hcOpenFor(e.target.dataset.hc); } });
  function paintProfDetail(){
    const box = document.getElementById('profDetail'), grid = document.getElementById('profGrid'), sub = document.getElementById('pSub');
    const p = profOpenId && P.find(x => x.id === profOpenId);
    { const pp = document.getElementById('profProgress'); if(pp) pp.hidden = !!p; }
    if(!p){ profOpenId = null; box.hidden = true; box.innerHTML = ''; grid.hidden = false; const kh0 = sub.closest('.k-head'); if(kh0) kh0.hidden = false; syncPageBg(); return; }
    grid.hidden = true; box.hidden = false;
    syncPageBg();
    const idx = Math.max(0, P.indexOf(p));
    const had = box.querySelector('textarea');
    const keep = had ? had.value : null;
    if(/^cook/i.test(p.name.trim())) syncRecipeXp();
    box.innerHTML = profCard(p, idx, false, true)
      + (/^cook/i.test(p.name.trim()) ? '<section class="kt-wrap" id="profKitchen" aria-label="Kitchen"></section>' : '')
      + (/^bank/i.test(p.name.trim()) ? '<section class="bk-wrap" id="profBank" aria-label="Banking"></section>' : '')
      + (/fish/i.test(p.name) ? '<section class="fs-wrap" id="profFish" aria-label="Fish"></section>' : '')
      + (/school|homework/i.test(p.name) ? '<section class="sc-host" id="profSchool" aria-label="School"></section>' : '')
      + (/vehicle|engineer|device|garage/i.test(p.name) ? '<section class="gr-wrap" id="profGarage" aria-label="Vehicles and devices"></section>' : '')
      + (/document/i.test(p.name) ? '<section class="dc-wrap" id="profDocs" aria-label="Documents"></section>' : '')
      + (/pok[eé]dex/i.test(p.name) ? '<section class="pk-wrap" id="profPokedex" aria-label="Pokédex"></section>' : '')
      + (/health/i.test(p.name) ? healthCards() : '')
      + (/bard|contact/i.test(p.name) ? '<section class="ct-wrap" id="profContacts" aria-label="Contacts"></section>' : '')
    const kb = box.querySelector('#profKitchen'); if(kb) mountKitchen(kb);
    const bb = box.querySelector('#profBank'); if(bb) mountBank(bb, p);
    const cb = box.querySelector('#profContacts'); if(cb) mountContacts(cb, p);
    const fb = box.querySelector('#profFish'); if(fb) mountFish(fb, p);
    const sb = box.querySelector('#profSchool'); if(sb) mountSchool(sb, p);
    paintGarage(); paintDocs(); try{ paintPokedex(); }catch(e){}
    const ta = box.querySelector('#profNotes');
    if(ta){ ta.value = keep !== null ? keep : (p.notes || ''); ta.addEventListener('input', () => { p.notes = ta.value; saveP(); }); }
    sub.textContent = '';
    const kh = sub.closest('.k-head'); if(kh) kh.hidden = true;
  }
  function renderProf(){
    renderCharProf();
    if(profOpenId){ paintProfDetail(); if(profOpenId) return; }
    const grid = document.getElementById('profGrid');
    const sub = document.getElementById('pSub');
    if(!P.length){
      grid.innerHTML = '<p class="kroot-empty">No professions yet. Add one to start tracking.</p>';
      sub.textContent = '0 professions';
      return;
    }
    sub.textContent = `${P.length} ${P.length === 1 ? 'profession' : 'professions'}`;
    const main = P.find(p => p.main);
    const rest = P.filter(p => p !== main);
    grid.innerHTML = (rest.length ? `<p class="sec-label">Professions<button class="nb lock-btn" type="button" id="profLock" aria-pressed="${profUnlocked}" aria-label="${profUnlocked ? 'Lock professions and save the order' : 'Unlock professions to rearrange them'}" title="${profUnlocked ? 'Lock and save' : 'Unlock to rearrange'}">${profUnlocked ? LOCK_OPEN : LOCK_SHUT}</button></p>` : '')
      + rest.map((p, i) => profCard(p, i + 1, true)).join('') + (rest.length ? '' : '<p class="kroot-empty">No professions yet.</p>');
    grid.classList.toggle('rearranging', profUnlocked);
    if(profUnlocked) grid.querySelectorAll('.prof-sec').forEach(a => { a.draggable = true; a.dataset.dragId = a.dataset.profOpen; });
  }
