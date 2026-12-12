// Hearthlog: professions: required ones, skill points, content icons, cards.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // Contacts and Documentation are required: every profile has them, they are created when missing and cannot be removed
  const REQ_PROFS = [{re: /^contacts?$/i, name: 'Contacts', focus: 'People and birthdays', cls: () => GID.cls.person}, {re: /^documentation$/i, name: 'Documentation', focus: 'Documents and Reports', cls: () => (CLASSES.find(k => /^documents?$/i.test(k.name)) || {}).id}];
  function ensureRequiredProfs(){
    let ch = false;
    REQ_PROFS.forEach(r => {
      let q = P.find(x => r.re.test((x.name || '').trim()));
      if(!q){ q = {id: uid(), name: r.name, skill: 0, cap: 300, focus: r.focus, main: false}; const c = r.cls(); if(c){ q.skillCls = c; q.clsFor = c; q.clsXp = 0; } P.push(q); ch = true; }
      if(!q.required){ q.required = true; ch = true; }
    });
    return ch;
  }
  // a School page for homework exists in every profile
  // (added once; after that a deleted School page stays deleted)
  try{ if(!localStorage.getItem('hearthbook-school-added-v1')){ if(!P.some(x => /school|homework/i.test(x.name || ''))) P.push({id: uid(), name: 'School', skill: 0, cap: 300, focus: 'Homework and routines', main: false}); localStorage.setItem('hearthbook-school-added-v1', '1'); } }catch(e){}
  ensureRequiredProfs(); persistP();
  profsRef = () => P;
  // professions map to a class: Bard's Song to Person, Cooking to Recipe, Fishing to Fish (set once, when no class is chosen yet)
  // the skill points already earned under the old rules are kept as the starting count
  P.forEach(p => { if(p.skillCls || p.main) return; let c = null; if(/bard/i.test(p.name)) c = GID.cls.person; else if(/^cook/i.test((p.name || '').trim())) c = GID.cls.recipe; else if(/fish/i.test(p.name)) c = GID.cls.fish;
    if(c){ p.skillCls = c; p.clsFor = c; p.clsXp = c === GID.cls.person ? (p.contactXp || 0) : c === GID.cls.recipe ? (p.recipeXp || 0) : objectsOfClass(c).length; } });
  render();
  paintClasses();
  function persistP(){ try{ localStorage.setItem(PKEY, JSON.stringify(P.map(p => ({...p, fish: [], contacts: []})))); }catch(e){} }
  function saveP(){
    syncClassSkill();
    persistP();
    obPush('fish'); obPush('contacts');
    try{ render(); }catch(e){}
  }
  // A profession with a class gains 1 skill point per object of that class. clsFor is the class the count was taken from,
  // so changing the class starts a fresh count and existing skill is kept.
  function syncClassSkill(){
    let changed = false;
    P.forEach(p => {
      if(!p.skillCls) return;
      const n = objectsOfClass(p.skillCls).length;
      // Cooking and Fishing: the skill is exactly the number of recipes / fish
      if(p.skillCls === GID.cls.recipe || p.skillCls === GID.cls.fish){ p.clsFor = p.skillCls; p.clsXp = n; if(p.skill !== n){ p.skill = n; changed = true; } return; }
      if(p.clsFor !== p.skillCls){ p.clsFor = p.skillCls; p.clsXp = n; changed = true; return; }
      const d = n - (p.clsXp || 0);
      if(d){ p.skill = Math.max(0, (p.skill || 0) + d); p.clsXp = n; changed = true; }
    });
    return changed;
  }

  // Cute illustrated icon for each profession, chosen by name
  function iconSVG(name){
    const n = name.toLowerCase();
    if(n.includes('cook')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M22 14c-3-3 3-5 0-9M32 13c-3-3 3-5 0-9M42 14c-3-3 3-5 0-9" class="ico-line" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".85"/>
      <rect x="14" y="24" width="36" height="26" rx="12" fill="#fff"/>
      <rect x="8" y="30" width="7" height="5" rx="2.5" fill="#fff"/>
      <rect x="49" y="30" width="7" height="5" rx="2.5" fill="#fff"/>
      <circle cx="27" cy="36" r="2.2" class="ico-ink"/>
      <circle cx="37" cy="36" r="2.2" class="ico-ink"/>
      <path d="M28 42 Q32 45.5 36 42" class="ico-line" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="22" cy="40" r="2" fill="#ffd6c2"/>
      <circle cx="42" cy="40" r="2" fill="#ffd6c2"/>
    </svg>`;
    if(n.includes('fish')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12 60 Q30 34 52 10" class="ico-main" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M12 60 L16 56" class="ico-main" stroke-width="5" stroke-linecap="round"/>
      <circle cx="22" cy="46" r="4" class="ico-main" stroke-width="2.2" fill="none"/>
      <path d="M52 10 Q58 30 47 42" stroke="#5b6b63" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <circle cx="47" cy="47" r="5" fill="#e8674a"/>
      <path d="M42 47 H52" stroke="#fff" stroke-width="1.6"/>
      <ellipse cx="46" cy="57" rx="10" ry="2.6" class="ico-main" stroke-width="1.6" fill="none"/>
    </svg>`;
    if(n.includes('work')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M24 22 V17 Q24 13 28 13 H36 Q40 13 40 17 V22" class="ico-line" stroke-width="4" fill="none" stroke-linejoin="round"/>
      <rect x="12" y="21" width="40" height="30" rx="8" fill="#fff"/>
      <path d="M12 34 H52" class="ico-line" stroke-width="2" opacity=".45"/>
      <rect x="28" y="31" width="8" height="7" rx="2" class="ico-ink"/>
    </svg>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 10 L36 26 L52 30 L36 34 L32 50 L28 34 L12 30 L28 26Z" fill="#fff"/>
      <circle cx="50" cy="12" r="3" fill="#fff" opacity=".8"/>
      <circle cx="14" cy="48" r="2.2" fill="#fff" opacity=".7"/>
    </svg>`;
  }

  // Flat, grey, outlined content icons (redrawn). Declared after the earlier iconSVG, so this version is used.
  function iconSVG(name){
    const n = name.toLowerCase();
    const ink = '#2b2b2b', paper = '#f1f1f1', soft = '#8c8c8c';
    if(n.includes('cook')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M22 14c-2-3 2-5 0-8M32 13c-2-3 2-5 0-8M42 14c-2-3 2-5 0-8" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      <rect x="13" y="24" width="38" height="28" rx="10" fill="${paper}" stroke="${ink}" stroke-width="2.5"/>
      <rect x="7" y="31" width="6" height="5" rx="2" fill="${paper}" stroke="${ink}" stroke-width="2"/>
      <rect x="51" y="31" width="6" height="5" rx="2" fill="${paper}" stroke="${ink}" stroke-width="2"/>
      <path d="M13 36 H51" stroke="${ink}" stroke-width="1.5" opacity=".35"/>
      <circle cx="26" cy="43" r="2" fill="${ink}"/>
      <circle cx="38" cy="43" r="2" fill="${ink}"/>
      <path d="M29 47 Q32 49 35 47" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="54" cy="12" r="2.5" fill="none" stroke="${soft}" stroke-width="1.6"/>
      <path d="M9 12 V18 M6 15 H12" stroke="${soft}" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
    if(n.includes('fish')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M10 58 Q28 34 52 10" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M10 58 L15 52" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M52 10 Q58 30 46 41" fill="none" stroke="${soft}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="46" cy="46" r="5" fill="${paper}" stroke="${ink}" stroke-width="2.2"/>
      <path d="M41 46 H51" stroke="${ink}" stroke-width="1.8"/>
      <ellipse cx="46" cy="57" rx="10" ry="2.6" fill="none" stroke="${ink}" stroke-width="1.6"/>
      <circle cx="20" cy="20" r="2.2" fill="none" stroke="${soft}" stroke-width="1.5"/>
      <path d="M26 12 V18 M23 15 H29" stroke="${soft}" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
    if(n.includes('work')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M24 22 V17 Q24 13 28 13 H36 Q40 13 40 17 V22" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      <rect x="12" y="21" width="40" height="30" rx="8" fill="${paper}" stroke="${ink}" stroke-width="2.5"/>
      <path d="M12 34 H52" stroke="${ink}" stroke-width="1.5" opacity=".35"/>
      <rect x="28" y="31" width="8" height="7" rx="2" fill="${ink}"/>
      <circle cx="54" cy="12" r="2.5" fill="none" stroke="${soft}" stroke-width="1.6"/>
      <path d="M8 14 V20 M5 17 H11" stroke="${soft}" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 10 L36 26 L52 30 L36 34 L32 50 L28 34 L12 30 L28 26Z" fill="${paper}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="50" cy="12" r="2.5" fill="none" stroke="${soft}" stroke-width="1.6"/>
      <circle cx="14" cy="48" r="2.2" fill="none" stroke="${soft}" stroke-width="1.6"/>
    </svg>`;
  }

  function iconSVGv3old(name){
    const n = name.toLowerCase();
    const ink = '#262626', light = '#efefef', mid = '#bdbdbd', soft = '#8c8c8c', cloud = '#e4e4e4';
    const ring = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="none" stroke="${soft}" stroke-width="2"/>`;
    const plus = (x, y) => `<path d="M${x} ${y - 4}V${y + 4}M${x - 4} ${y}H${x + 4}" stroke="${soft}" stroke-width="2" stroke-linecap="round"/>`;
    if(n.includes('cook')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M17 17 Q16 9 24 9 Q27 2 36 4 Q43 1 47 8 Q54 9 53 16 Z" fill="${cloud}"/>
      <rect x="13" y="27" width="38" height="25" rx="11" fill="${light}" stroke="${ink}" stroke-width="3"/>
      <path d="M40 29 H42 Q48 29 48 35 V44 Q48 49 43 49 H40 Q44 40 40 29Z" fill="${mid}"/>
      <rect x="6" y="33" width="8" height="5" rx="2.5" fill="${light}" stroke="${ink}" stroke-width="2.5"/>
      <rect x="50" y="33" width="8" height="5" rx="2.5" fill="${light}" stroke="${ink}" stroke-width="2.5"/>
      <path d="M21 35 V44" stroke="${ink}" stroke-width="2" stroke-dasharray="2 3" stroke-linecap="round"/>
      <circle cx="27" cy="39" r="2" fill="${ink}"/>
      <circle cx="37" cy="39" r="2" fill="${ink}"/>
      <path d="M28 44 Q32 47 36 44" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
      ${ring(57, 14)}
      ${plus(8, 52)}
    </svg>`;
    if(n.includes('fish')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M20 14 Q24 6 32 8 Q36 3 42 7 Q48 8 48 14 Z" fill="${cloud}"/>
      <path d="M9 58 Q27 36 52 10" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M9 58 L15 52" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M52 10 Q59 30 46 40.5" fill="none" stroke="${soft}" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="46" cy="46" r="5.5" fill="${light}" stroke="${ink}" stroke-width="2.8"/>
      <path d="M40.5 46 A5.5 5.5 0 0 1 51.5 46 Z" fill="${mid}"/>
      <path d="M40.5 46 H51.5" stroke="${ink}" stroke-width="1.8"/>
      <ellipse cx="46" cy="59" rx="11" ry="2.8" fill="none" stroke="${ink}" stroke-width="2"/>
      ${ring(16, 20)}
      ${plus(24, 12)}
    </svg>`;
    if(n.includes('work')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M24 22 V17 Q24 12 29 12 H35 Q40 12 40 17 V22" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round"/>
      <rect x="11" y="21" width="42" height="31" rx="9" fill="${light}" stroke="${ink}" stroke-width="3"/>
      <path d="M41 23 H44 Q50 23 50 29 V44 Q50 50 44 50 H41 Z" fill="${mid}"/>
      <path d="M11 35 H53" stroke="${ink}" stroke-width="1.8" stroke-dasharray="3 3"/>
      <rect x="27" y="31" width="10" height="8" rx="2.5" fill="${light}" stroke="${ink}" stroke-width="2.2"/>
      <path d="M53 6 Q57 2 61 6 Q57 8 53 6 Z" fill="${cloud}"/>
      ${ring(55, 14)}
      ${plus(8, 14)}
    </svg>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 9 L36 26 L52 30 L36 34 L32 51 L28 34 L12 30 L28 26 Z" fill="${light}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M32 9 L36 26 L52 30 L36 34 L32 51 Z" fill="${mid}"/>
      <path d="M32 9 L36 26 L52 30 L36 34 L32 51 L28 34 L12 30 L28 26 Z" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      ${ring(52, 12)}
      ${ring(12, 50)}
    </svg>`;
  }

  // Content icons, third pass: bold dark outline, light and mid-grey two-tone, soft cloud, ring and plus accents.
  function iconSVGraw(name){
    const n = name.toLowerCase();
    const ink = '#262626', light = '#f0f0f0', mid = '#c2c2c2', soft = '#8c8c8c', cloud = '#e3e3e3';
    const ring = (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="none" stroke="${soft}" stroke-width="1.8"/>`;
    const plus = (x, y) => `<path d="M${x} ${y - 3.5}V${y + 3.5}M${x - 3.5} ${y}H${x + 3.5}" stroke="${soft}" stroke-width="1.8" stroke-linecap="round"/>`;
    const cl = `<path d="M8 24 Q5 16 13 16 Q15 8 24 10 Q30 4 38 9 Q47 7 48 16 Q56 17 53 24 Z" fill="${cloud}"/>`;
    const S = `stroke="${ink}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
    if(n.includes('cook')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      ${cl}
      <path d="M14 32 H50 V46 Q50 57 39 57 H25 Q14 57 14 46 Z" fill="${light}"/>
      <path d="M38 32 H50 V46 Q50 57 39 57 H36 Q41 45 38 32 Z" fill="${mid}"/>
      <path d="M14 32 H50 V46 Q50 57 39 57 H25 Q14 57 14 46 Z" fill="none" ${S}/>
      <path d="M17 32 Q32 14 47 32 Z" fill="${light}" ${S}/>
      <circle cx="32" cy="19" r="4" fill="${ink}"/><circle cx="32" cy="19" r="1.5" fill="${light}"/>
      <path d="M14 38 H8 V43 H14 M50 38 H56 V43 H50" fill="none" ${S}/>
      <path d="M22 40 V50" stroke="${ink}" stroke-width="2.2" stroke-dasharray="2.5 3.5" stroke-linecap="round"/>
      ${ring(56, 12)}${ring(9, 8)}${plus(8, 54)}${plus(57, 52)}
    </svg>`;
    if(n.includes('fish')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      ${cl}
      <path d="M8 58 Q26 40 50 12" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
      <path d="M8 58 L14 52" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
      <circle cx="22" cy="45" r="6" fill="${mid}" ${S}/>
      <circle cx="22" cy="45" r="1.8" fill="${ink}"/>
      <path d="M50 12 Q60 30 46 41" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="46" cy="47" r="6" fill="${light}" ${S}/>
      <path d="M40 47 A6 6 0 0 1 52 47 Z" fill="${mid}" stroke="${ink}" stroke-width="2.2"/>
      <path d="M36 59 Q46 54 56 59" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>
      ${ring(58, 30)}${ring(14, 28)}${plus(30, 52)}${plus(57, 6)}
    </svg>`;
    if(n.includes('work')) return `<svg viewBox="0 0 64 64" aria-hidden="true">
      ${cl}
      <path d="M24 24 V20 Q24 14 30 14 H34 Q40 14 40 20 V24" fill="none" ${S}/>
      <rect x="10" y="24" width="44" height="32" rx="8" fill="${light}"/>
      <path d="M38 24 H46 Q54 24 54 32 V48 Q54 56 46 56 H38 Z" fill="${mid}"/>
      <rect x="10" y="24" width="44" height="32" rx="8" fill="none" ${S}/>
      <path d="M10 38 H54" stroke="${ink}" stroke-width="2.2" stroke-dasharray="3 3.5"/>
      <rect x="27" y="34" width="10" height="9" rx="2.5" fill="${light}" stroke="${ink}" stroke-width="2.6"/>
      ${ring(57, 12)}${ring(8, 10)}${plus(6, 56)}${plus(58, 58)}
    </svg>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true">
      ${cl}
      <path d="M32 12 L37 28 L54 32 L37 36 L32 54 L27 36 L10 32 L27 28 Z" fill="${light}"/>
      <path d="M32 12 L37 28 L54 32 L37 36 L32 54 Z" fill="${mid}"/>
      <path d="M32 12 L37 28 L54 32 L37 36 L32 54 L27 36 L10 32 L27 28 Z" fill="none" ${S}/>
      ${ring(56, 12)}${ring(8, 52)}${plus(8, 10)}${plus(57, 52)}
    </svg>`;
  }

  const tierOf = pct => pct >= 100 ? 'Mastered' : pct >= 75 ? 'Expert' : pct >= 50 ? 'Journeyman' : pct >= 25 ? 'Apprentice' : 'Novice';
  const pctOf = p => Math.min(100, Math.round(p.skill / Math.max(1, p.cap) * 100));

  // each card sits at its own slight angle, between -3 and 3 degrees (stable per profession)
  const tilt = id => { let h = 0; for(const ch of String(id)) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return ((h % 601) / 100 - 3).toFixed(1); };
  function profCard(p, i, sec = false, detail = false){
    const pct = pctOf(p);
    const color = PALETTE[i % PALETTE.length];
    const pips = [25, 50, 75, 100].map(t => `<i class="${pct >= t ? 'on' : ''}" title="${t}%"></i>`).join('');
    return `<article class="prof ${sec ? 'prof-sec' : 'prof-main'}${detail ? '' : ' prof-click'}" style="--c:${color}${detail ? '' : ';--rot:' + tilt(p.id) + 'deg'}"${detail ? '' : ` data-prof-open="${p.id}"`}>
      <header class="prof-head">
        <div class="prof-icon" aria-hidden="true">${profSvg(p)}</div>
        <div class="prof-title"><h3>${esc(p.name)}</h3><p class="muted small">${esc(p.focus || '')}</p></div>
      </header>
    </article>`;
  }

  function renderCharProf(){
    const el = document.getElementById('charProf');
    if(!el) return;
    const main = P.find(p => p.main);
    const cm = document.getElementById('charMain');
    if(cm) cm.innerHTML = ''; // the primary profession card is no longer shown on the Household page
    const list = main ? [main, ...P.filter(p => p !== main)] : P;
    el.innerHTML = list.length ? list.map(p => {
      const pct = pctOf(p);
      return `<div class="cp-row"><div class="cp-top"><span>${esc(p.name)}</span><span>${p.skill} / ${p.cap}</span></div><div class="cp-bar"><i style="width:${pct}%"></i></div></div>`;
    }).join('') : '<p class="row-hint">No professions yet.</p>';
    // every profession as a card on the Character page
    const top = document.getElementById('charTop');
    if(top){
      const four = P.slice();
      top.innerHTML = four.map(p => `<button type="button" class="cp-card" data-top-prof="${esc(p.id)}" aria-label="Open ${esc(p.name)}"><span class="prof-icon" aria-hidden="true">${profSvg(p)}</span><strong>${esc(p.name)}</strong></button>`).join('');
    }
  }

  // ---------- full screen button ----------
  (function(){
    const b = document.getElementById('fsBtn'); if(!b) return;
    const el = document.documentElement;
    const can = !!(el.requestFullscreen || el.webkitRequestFullscreen);
    if(!can){ b.hidden = true; return; }
    const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    const sync = () => { b.setAttribute('aria-label', isFs() ? 'Exit full screen' : 'Full screen'); b.title = b.getAttribute('aria-label'); };
    b.addEventListener('click', () => {
      try{
        const r = isFs() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        if(r && r.catch) r.catch(() => { b.title = 'Full screen is blocked here. Use Add to Home Screen instead.'; });
      }catch(e){ b.title = 'Full screen is blocked here. Use Add to Home Screen instead.'; }
    });
    document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  })();
