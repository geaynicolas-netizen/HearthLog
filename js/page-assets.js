// Hearthlog: Settings, Page Assets: icon list.
// Part of one program: index.html loads every js/ file in order and runs them together, so they share their names.
  // ---------- icon list for Settings > Page Assets > Icons ----------
  const ICONS_KEY = 'hearthbook-icons-v1';
  let SYNCED = [];
  // built-in content icons the person removed (cook, fish, work, other)
  try{ const s = JSON.parse(localStorage.getItem(ICONS_KEY) || '[]'); if(Array.isArray(s)) SYNCED = s.filter(x => x.name !== 'Edit household name'); }catch(e){}
  const isGen = x => !!x.gen || x.where === 'Generated icon';
  function renderIcons(){
    SYNCED.forEach(x => { if(isGen(x) && !x.id) x.id = uid(); });
    const grid = document.getElementById('iconGrid');
    if(!grid) return;
    const menu = [...document.querySelectorAll('.tab')].map(t => ({
      name: t.textContent.trim(), where: 'Top menu', svg: t.querySelector('svg').outerHTML, solid: false, c: ''
    }));
    const colors = ['#33704f', '#3d6e8f', '#b5552b', '#b8892a'];
    const profs = [
      {name: 'Cooking', where: 'Profession card'},
      {name: 'Fishing', where: 'Profession card'},
      {name: 'Work', where: 'Main profession card'},
      {name: 'Other professions', where: 'Fallback icon'}
    ].map((p, i) => ({
      name: p.name, where: p.where, svg: iconSVG(p.name === 'Other professions' ? 'Other' : p.name), solid: true, c: colors[i % colors.length], rmKey: 'builtin:' + ['cook', 'fish', 'work', 'other'][i]
    })).filter(x => !ICO_REMOVED.includes(x.rmKey.slice(8)));
    const tile = x =>
      `<div class="icon-row">
        <div class="ico ${x.solid ? 'solid' : ''}" style="--c:${x.c}">${x.svg}</div>
        <div class="icon-info">
          <strong>${esc(x.name)}</strong>
          <span class="muted small">Used on: ${esc(x.where)}</span>
        </div>${isGen(x) || x.rmKey ? `<button class="nb edit-btn" type="button" data-rm-icon="${x.rmKey || x.id}" aria-label="Remove ${esc(x.name)}" title="Remove"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/></svg></button>` : ''}
      </div>`;
    const group = (title, items) =>
      `<h4 class="icon-group-title">${esc(title)}</h4><div class="icon-list">${items.map(tile).join('')}</div>`;
    const calIcons = [
      {name: 'Birthdays', where: 'Calendar page, Birthdays', svg: document.querySelector('#bdIcon svg').outerHTML, solid: false, c: ''},
      {name: 'Upcoming events', where: 'Calendar page, Upcoming events', svg: document.querySelector('#evIcon svg').outerHTML, solid: false, c: ''},
      {name: 'Sports events', where: 'Calendar page, Sports events', svg: document.querySelector('#spIcon svg').outerHTML, solid: false, c: ''}
    ];
    let dbg = ''; try{ dbg = dbIconGroups(); }catch(e){}
    grid.innerHTML = group('Top menu', menu) + group('Calendar', calIcons) + dbg + group('Content', profs.concat(SYNCED.filter(isGen).map(x => ({...x, svg: tintIcon(x.svg, x.name)})))) + (SYNCED.some(x => !isGen(x)) ? group('Synced from pages', SYNCED.filter(x => !isGen(x))) : '');
  }
  renderIcons();
  renderProf(); paintProfSettings(); renderSlots(); paintSlotSettings();

  // Synch assets: scan every page for icons that are not listed yet and add them.
  function scanIcons(){
    const seen = new Set([...document.querySelectorAll('#iconGrid .ico svg')].map(s => s.outerHTML));
    SYNCED.forEach(x => seen.add(x.svg));
    const out = [];
    scanIcons.merged = 0;
    // The same drawing used in several places becomes one entry that lists every place.
    const add = (name, where, svg, solid, c) => {
      if(!svg) return;
      const prev = SYNCED.concat(out).find(x => x.svg === svg);
      if(prev){
        if(!prev.where.split(', ').includes(where)){ prev.where += ', ' + where; scanIcons.merged++; }
        return;
      }
      if(seen.has(svg)) return;
      seen.add(svg); out.push({name, where, svg, solid, c});
    };
    try{ (P || []).forEach(p => add(p.name, 'Profession card', profSvg(p), true, '#33704f')); }catch(e){}
    document.querySelectorAll('main svg, dialog svg').forEach(s => {
      if(s.closest('#iconGrid')) return;
      const btn = s.closest('button, [aria-label], [title]');
      let name = (btn && (btn.getAttribute('aria-label') || btn.getAttribute('title'))) || (s.getAttribute('aria-label')) || 'Icon';
      if(s.outerHTML.includes('M4 20h4L19 9l-4-4L4 16z')) name = 'Edit';
      const panel = s.closest('.panel');
      const where = panel ? panel.id.replace('panel-', '').replace(/^./, c => c.toUpperCase()) + ' page' : 'Dialog';
      add(name, where, s.outerHTML, false, '');
    });
    return out;
  }
  document.getElementById('iconGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-rm-icon]'); if(!b) return;
    const id = b.dataset.rmIcon;
    if(id.startsWith('builtin:')){ ICO_REMOVED = [...new Set(ICO_REMOVED.concat([id.slice(8)]))]; try{ localStorage.setItem('hearthbook-icons-removed-v1', JSON.stringify(ICO_REMOVED)); }catch(e){} lookPush(); renderIcons(); renderProf(); paintProfSettings(); return; }
    SYNCED = SYNCED.filter(x => x.id !== id);
    try{ localStorage.setItem(ICONS_KEY, JSON.stringify(SYNCED)); }catch(e){}
    lookPush();
    renderIcons(); renderProf(); paintProfSettings(); renderSlots(); paintSlotSettings();
  });
