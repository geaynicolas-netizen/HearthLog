// Hearthlog: Fellowship: character sheet stats and BMI.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- character sheet stats ----------
  const CH_KEY = 'hearthbook-char-v1';
  let CH = {name: '', height: '', weight: '', age: ''};
  try{ const raw = localStorage.getItem(CH_KEY); if(raw) CH = {...CH, ...JSON.parse(raw)}; }catch(e){}
  const chIds = {name: 'chName', height: 'chHeight', weight: 'chWeight', age: 'chAge'};
  // BMI over time: one point per day, recorded when the stats are saved.
  const BMI_KEY = 'hearthbook-weight-v1';
  let BMIH = [];
  try{ const s = JSON.parse(localStorage.getItem(BMI_KEY) || '[]'); if(Array.isArray(s)) BMIH = s.filter(p => p && p.d && isFinite(p.v)); }catch(e){}
  const curBmi = () => { const w = parseFloat(CH.weight); return w > 0 ? w : null; }; // current weight, the value the graph tracks
  const todayISO = () => new Date().toLocaleDateString('en-CA');
  function recordBmi(){
    const v = curBmi(); if(v === null) return;
    const d = todayISO(), last = BMIH[BMIH.length - 1];
    if(last && last.d === d) last.v = v; else BMIH.push({d, v});
    try{ localStorage.setItem(BMI_KEY, JSON.stringify(BMIH)); }catch(e){}
    paintBmi();
  }
  function paintBmi(){
    // BMI stays a plain number in its row; the graph below it tracks weight.
    const hh = parseFloat(CH.height) / 100, ww = parseFloat(CH.weight);
    const bmiEl = document.getElementById('chBmi');
    bmiEl.textContent = hh > 0 && ww > 0 ? (ww / (hh * hh)).toFixed(1) : '–';
    let box = document.getElementById('chWeightChart');
    if(!box){ box = document.createElement('div'); box.id = 'chWeightChart'; box.className = 'weight-chart'; bmiEl.closest('.char-stat').after(box); }
    const pts = BMIH.map(p => ({...p}));
    const v = curBmi();
    if(v !== null){ const d = todayISO(), last = pts[pts.length - 1]; if(last && last.d === d) last.v = v; else pts.push({d, v}); }
    if(!pts.length){ box.innerHTML = ''; box.removeAttribute('role'); return; }
    const W = 240, H = 96, L = 30, R = 8, T = 8, B = 20;
    const vals = pts.map(p => p.v), lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1);
    const pd = s => { const [yy, mm, dd] = s.split('-').map(Number); return new Date(yy, mm - 1, dd); };
    const t = pts.map(p => pd(p.d).getTime()), t0 = Math.min(...t), t1 = Math.max(...t);
    const x = i => pts.length === 1 || t1 === t0 ? (L + W - R) / 2 : L + (t[i] - t0) / (t1 - t0) * (W - L - R);
    const y = val => T + (hi - val) / (hi - lo) * (H - T - B);
    const fd = iso => { const d = pd(iso); return d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]; };
    const line = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
    const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3" fill="#33704f"><title>${fd(p.d)}: ${p.v.toFixed(1)} kg</title></circle>`).join('');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', `Weight over time, latest ${pts[pts.length - 1].v.toFixed(1)} kg, ${pts.length} point${pts.length === 1 ? '' : 's'}`);
    box.innerHTML = `<div class="wc-title">Weight over time (kg)</div><svg viewBox="0 0 ${W} ${H}" width="100%" aria-hidden="true"><line x1="${L}" y1="${y(lo)}" x2="${W - R}" y2="${y(lo)}" stroke="#8a948d" stroke-width="1"/><line x1="${L}" y1="${T}" x2="${L}" y2="${y(lo)}" stroke="#8a948d" stroke-width="1"/><text x="${L - 4}" y="${y(hi) + 3}" font-size="9" text-anchor="end" fill="#55605a">${hi}</text><text x="${L - 4}" y="${y(lo) + 3}" font-size="9" text-anchor="end" fill="#55605a">${lo}</text><text x="${L}" y="${H - 6}" font-size="9" fill="#55605a">${fd(pts[0].d)}</text>${pts.length > 1 ? `<text x="${W - R}" y="${H - 6}" font-size="9" text-anchor="end" fill="#55605a">${fd(pts[pts.length - 1].d)}</text>` : ''}<path d="${line}" fill="none" stroke="#33704f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
  }
  Object.entries(chIds).forEach(([k, id]) => {
    const el = document.getElementById(id);
    el.value = CH[k];
    el.addEventListener('input', () => {
      CH[k] = el.value;
      paintBmi();
    });
  });
  paintBmi();

  // Save locks the values; Edit unlocks them.
  const chSheet = document.querySelector('.char-sheet');
  const chBtn = document.getElementById('chToggle');
  function setLocked(on){
    CH.locked = on;
    chSheet.classList.toggle('locked', on);
    Object.values(chIds).forEach(id => { document.getElementById(id).readOnly = on; });
    if(on){
      chBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
      chBtn.setAttribute('aria-label', 'Edit');
      chBtn.title = 'Edit';
    }else{
      chBtn.textContent = 'Save';
      chBtn.removeAttribute('aria-label');
      chBtn.removeAttribute('title');
    }
    chBtn.classList.toggle('round', on);
    chBtn.classList.toggle('item-edit', on);
    chBtn.classList.toggle('primary', !on);
    const hint = document.getElementById('chHint');
    clearTimeout(chHintTimer);
    hint.classList.remove('fade');
    hint.textContent = on ? 'Saved and locked' : 'Editing';
    if(on) chHintTimer = setTimeout(() => {
      hint.classList.add('fade');
      chHintTimer = setTimeout(() => { hint.textContent = ''; hint.classList.remove('fade'); }, 400);
    }, 5000);
  }
  let chHintTimer;
  chBtn.addEventListener('click', () => {
    const next = !CH.locked;
    if(next){
      try{ localStorage.setItem(CH_KEY, JSON.stringify({...CH, locked: true})); }catch(e){}
      recordBmi();
    }
    setLocked(next);
  });
  setLocked(CH.locked === true);
  // the name shown on the Character page is the household name from Settings
  function chNameSync(){
    const nm = document.getElementById('chName');
    nm.value = (SAVED && SAVED.household) || ''; nm.readOnly = true; nm.placeholder = 'Household name (set in Settings)';
  }
  window.chNameSync = chNameSync; chNameSync();
