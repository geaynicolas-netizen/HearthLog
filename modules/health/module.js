// Hearthlog module: Health. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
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
  registerModule('health', {mount: host => { host.innerHTML = healthCards(); }});
