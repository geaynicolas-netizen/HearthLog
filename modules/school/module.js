// Hearthlog module: School. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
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
  registerModule('school', {mount: (host, p) => { host.innerHTML = '<section class="sc-host" id="profSchool" aria-label="School"></section>'; mountSchool(host.firstChild, p); }});
