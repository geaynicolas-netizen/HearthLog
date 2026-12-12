// Hearthlog: Fellowship: This week.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- Character page: This week ----------
  // everything coming up this week: calendar events, birthdays, to-dos and chores
  let jrData = () => null;
  const CW = {key: '', gcal: [], busy: false, ok: false, err: ''};
  const cwIso = d => d.toLocaleDateString('en-CA');
  const cwWeek = () => { const n = new Date(), mon = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7)); return [mon, new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6)]; };
  // Google Calendar is the calendar: it is read for the week whenever it is available, without having to switch it on first
  async function loadWeekGcal(){
    if(CW.busy) return;
    const [a, b] = cwWeek(), key = cwIso(a);
    if(CW.key === key && CW.ok) return;
    CW.busy = true; CW.err = '';
    try{
      const nextMon = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1);
      const p = await gcalList({startTime: cwIso(a) + 'T00:00:00', endTime: cwIso(nextMon) + 'T00:00:00', orderBy: 'startTime', pageSize: 100});
      CW.gcal = gcNorm(p); CW.key = key; CW.ok = true;
    }catch(e){
      CW.ok = false;
      const c = e && e.code;
      CW.err = e && e.message === 'unavailable' ? '' : e && e.hint ? e.hint : c === 'server_not_connected' || c === 'selection_required' ? 'Google Calendar is not connected. Add it in claude.ai Settings, Connectors.' : c === 'needs_reauth' ? 'Reconnect Google Calendar in claude.ai Settings, Connectors.' : c === 'approval_required' || c === 'consent_required' || c === 'not_in_manifest' ? 'Allow Hearthlog to read Google Calendar, then press Refresh in Calendar.' : 'Could not load Google Calendar.';
    }
    CW.busy = false; renderCharWeek();
  }
  let CWTXT = '';   // this week's list as text, for the Claude chat
  let CWF = '';   // This week: owner filter (a family member id, empty = everyone)
  function renderCharWeek(){
    const el = document.getElementById('charWeek'); if(!el) return;
    const [mon, sun] = cwWeek(), a = cwIso(mon), b = cwIso(sun), today = cwIso(new Date());
    const items = [];   // {d: 'YYYY-MM-DD' | '', t: time, label, kind}
    const inWeek = d => d >= a && d <= b;
    if(CW.ok){ CW.gcal.forEach(ev => { gcDays(ev).forEach(d => { if(inWeek(d)) items.push({d, t: gcTimeOf(ev), label: ev.name, kind: 'Event'}); }); }); }
    else{
      (EV.events || []).forEach(x => { if(inWeek(x.date)) items.push({d: x.date, t: x.time || '', label: x.name, kind: 'Event'}); });
      (EV.sports || []).forEach(x => { if(inWeek(x.date)) items.push({d: x.date, t: x.time || '', label: x.name, kind: 'Sport'}); });
      (EV.birthdays || []).forEach(x => { const [, m, dd] = String(x.date).split('-'); for(const y of new Set([mon.getFullYear(), sun.getFullYear()])){ const d = `${y}-${m}-${dd}`; if(inWeek(d)) items.push({d, t: '', label: x.name + "'s birthday", kind: 'Birthday'}); } });
    }
    // birthdays of everyone whose class has the Birthday property
    { const bf = META.find(x => x.id === GID.prop.birthday); var bdCls = bf ? (bf.clsShow || []) : []; }
    K.items.forEach(i => { if(!bdCls.includes(i.cls)) return; const v = (i.meta || {})[GID.prop.birthday]; if(!v || !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return; const [, m, dd] = String(v).split('-'); for(const y of new Set([mon.getFullYear(), sun.getFullYear()])){ const d = `${y}-${m}-${dd}`; if(inWeek(d)) items.push({d, t: '', label: (i.name || '') + "'s birthday", owners: MEM.filter(m => m.personId === i.id).map(m => m.id), kind: 'Birthday'}); } });
    const jd = jrData(); let daily = [];
    if(jd){
      const done = (jd.LOG[4] || []).concat(jd.LOG[2] || [], jd.LOG[3] || []).filter(e => e.d >= a && e.d <= b).map(e => e.id);
      (jd.JR[0] || []).forEach(x => { if(!x.done) items.push({d: x.date ? (x.date < a ? 'over' : x.date) : '', t: '', label: x.text, owners: ownersOf(x), kind: 'To-Do', over: !!x.date && x.date < today}); });
      [[4, 'Weekly'], [2, 'Monthly'], [3, 'Yearly']].forEach(([i, k]) => (jd.JR[i] || []).forEach(x => { if(x.date && inWeek(x.date)) items.push({d: x.date, t: '', label: x.text, owners: ownersOf(x), kind: k}); else if(i === 4 && x.date && x.date < a && !done.includes(x.id)) items.push({d: 'over', t: '', label: x.text, owners: ownersOf(x), kind: k, over: true}); }));
      daily = (jd.JR[1] || []).filter(x => !CWF || ownersOf(x).includes(CWF)).map(x => x.text);
    }
    const toDo = items.filter(x => x.kind === 'To-Do' && x.d && x.d !== 'over' && !inWeek(x.d)).length; // later to-dos are left out
    if(CWF && !MEM.some(m => m.id === CWF)) CWF = '';
    CWTXT = '';
    const shown = items.filter(x => !(x.kind === 'To-Do' && x.d && x.d !== 'over' && !inWeek(x.d)) && (!CWF || (x.owners || []).includes(CWF)));
    CWTXT = shown.map(x => (x.d === 'over' ? 'overdue' : x.d) + (x.t ? ' ' + x.t : '') + ': ' + x.label + ' (' + x.kind + ')').join('\n');
    const groups = [];
    const over = shown.filter(x => x.d === 'over'); if(over.length) groups.push(['Overdue', over]);
    for(let i = 0; i < 7; i++){ const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), k = cwIso(d), list = shown.filter(x => x.d === k).sort((p, q) => (p.t || '99').localeCompare(q.t || '99')); if(list.length) groups.push([d.toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'short'}) + (k === today ? ' · Today' : ''), list, k === today]); }
    const nodate = shown.filter(x => x.d === ''); if(nodate.length) groups.push(['No date', nodate]);
    // timeline of this week under the character picture: every dated item, spread over Monday to Sunday
    try{
      const tl = document.getElementById('charWeekTl');
      if(tl){
        const parse = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? (+m[1] + m[2] / 60) / 24 : .5; };
        const marks = []; for(let i = 0; i < 7; i++){ const k = cwIso(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)); shown.filter(x => x.d === k).forEach(x => marks.push({x: (i + .12 + parse(x.t) * .76) / 7 * 100, label: x.label, sub: x.t || x.kind, done: false})); }
        const dn = new Date(), ti = Math.max(0, Math.min(6.99, (new Date(dn.getFullYear(), dn.getMonth(), dn.getDate()) - new Date(mon.getFullYear(), mon.getMonth(), mon.getDate())) / 864e5)), today = (ti + .12 + (dn.getHours() + dn.getMinutes() / 60) / 24 * .76) / 7 * 100;
        const ticks = []; for(let i = 0; i < 7; i++) ticks.push({x: (i + .5) / 7 * 100, label: new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i).toLocaleDateString(undefined, {weekday: 'short'})});
        tl.innerHTML = '<div class="muted small" style="text-align:center;margin:10px 0 12px">Timeline of this week</div>' + (marks.length ? tlRender({marks, ticks, today, minW: 560, gap: 16}) : '<p class="muted small" style="text-align:center;margin:6px 0">Nothing planned this week.</p>');
      }
    }catch(e){}
    const note = CW.busy ? 'Loading your Google Calendar…' : CW.ok ? '' : CW.err;
    const KC = {'Event': '#3d6e8f', 'Sport': '#33704f', 'Birthday': '#b5552b', 'To-Do': '#b8892a', 'Weekly': '#7a4a9a', 'Monthly': '#7a4a9a', 'Yearly': '#7a4a9a'};
    const fmt = d => d.toLocaleDateString(undefined, {day: 'numeric', month: 'short'});
    const row = x => `<li class="cw-row${x.over ? ' over' : ''}"><span class="cw-kind" style="background:${KC[x.kind] || '#5a6b62'}">${esc(x.kind)}</span><span class="cw-text">${esc(x.label)}</span><span class="cw-owner">${ownerAvs(x.owners || [], 22)}</span><span class="cw-time">${esc(x.t || '')}</span></li>`;
    el.innerHTML = `<section class="cw-card" aria-label="This week"><div class="cw-head"><strong>This week</strong><span class="muted small">${esc(fmt(mon))} – ${esc(fmt(sun))}</span></div>${true ? `<label class="cw-filter"><span class="muted small">Owner</span><select class="txt" id="cwOwner" aria-label="Filter This week by owner"><option value="">Everyone</option>${MEM.map(m => `<option value="${esc(m.id)}"${m.id === CWF ? ' selected' : ''}>${esc(memTitle(m))}</option>`).join('')}</select></label>` : ''}${note ? `<p class="muted small" style="margin:4px 0">${esc(note)}</p>` : ''}`
      + (groups.length ? groups.map(g => `<div class="cw-day${g[2] ? ' today' : ''}">${esc(g[0])}</div><ul class="cw-list">${g[1].map(row).join('')}</ul>`).join('') : '<p class="muted small" style="margin:8px 0">Nothing planned this week.</p>')
      + (daily.length ? `<div class="cw-day">Every day</div><ul class="cw-list"><li class="cw-row"><span class="cw-kind" style="background:#5a6b62">Daily</span><span class="cw-text">${esc(daily.join(', '))}</span><span></span><span></span></li></ul>` : '')
      + '</section>';
  }
  document.getElementById('charWeek').addEventListener('change', e => { if(e.target.id === 'cwOwner'){ CWF = e.target.value; renderCharWeek(); } });
  // generic horizontal timeline: marks [{x:0-100, label, sub, cls}], ticks [{x,label}], today x; labels alternate above and below the line
  function tlRender(o){
    const H = 38, gap = o.gap || 13, marks = o.marks.slice().sort((a, b) => a.x - b.x), slots = {};
    marks.forEach(m => { for(let i = 0;; i++){ const side = i % 2 ? 'down' : 'up', key = side + Math.floor(i / 2); if(slots[key] === undefined || m.x - slots[key] >= gap){ slots[key] = m.x; m.side = side; m.lvl = Math.floor(i / 2); break; } } });
    const U = Math.max(0, ...marks.filter(m => m.side === 'up').map(m => m.lvl + 1)), D = Math.max(0, ...marks.filter(m => m.side === 'down').map(m => m.lvl + 1));
    const axisY = U * H + 26, total = axisY + 22 + D * H + 12;
    const ticks = o.ticks.map(t => `<span style="position:absolute;left:${t.x}%;top:${axisY - 4}px;width:1px;height:8px;background:#9cb9c7"></span><span style="position:absolute;left:${t.x}%;top:${axisY + 4}px;font-size:11px;color:#5a6b62;transform:translateX(-50%)">${esc(t.label)}</span>`).join('');
    const cut = t => String(t).length > 22 ? String(t).slice(0, 21) + '…' : String(t);
    const mk = marks.map(m => {
      const lx = Math.min(93, Math.max(7, m.x)), up = m.side === 'up', top = up ? axisY - 6 - (m.lvl + 1) * H : axisY + 22 + m.lvl * H;
      const lineTop = up ? top + 34 : axisY + 5, lineH = up ? axisY - 5 - (top + 34) : top - (axisY + 5), col = m.done ? '#9aa8a0' : '#b5552b';
      return `<span style="position:absolute;left:${m.x}%;top:${lineTop}px;height:${Math.max(0, lineH)}px;width:1px;background:#d9a98f"></span><span style="position:absolute;left:${m.x}%;top:${axisY - 5}px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:${col};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25)"></span>`
        + `<span style="position:absolute;left:${lx}%;top:${top}px;height:34px;box-sizing:border-box;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:12px;line-height:1.15;background:#fff;border:1px solid #d9c9bd;border-radius:10px;padding:2px 9px;box-shadow:0 1px 4px rgba(40,70,55,.12);${m.done ? 'opacity:.6;' : ''}"><strong>${esc(cut(m.label))}</strong><br><span style="color:#5a6b62">${esc(m.sub || '')}${m.done ? ' ✓' : ''}</span></span>`; }).join('');
    return `<div class="ct-tl-scroll"><div style="position:relative;height:${total}px;min-width:${o.minW || 760}px;margin:0 14px"><div style="position:absolute;left:0;right:0;top:${axisY}px;height:3px;border-radius:2px;background:linear-gradient(90deg,#8fc3d8,#7da07a)"></div>${ticks}<span style="position:absolute;left:${o.today}%;top:18px;bottom:6px;width:0;border-left:2px dashed #33704f"></span><span style="position:absolute;left:${o.today}%;top:0;transform:translateX(-50%);font-size:11px;background:#33704f;color:#fff;border-radius:8px;padding:1px 7px">Today</span>${mk}</div></div>`;
  }
