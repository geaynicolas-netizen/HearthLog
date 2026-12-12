// Hearthlog: modules. A module is one profession page (Cooking, School, Contacts ...); a profession = a module.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // Each module lives in its own folder, modules/<key>/:
  //   module.json  what it is: key, name, focus, system, the class it counts ("class") and, for professions saved before
  //                modules existed, the old profession names it stands for ("match")
  //   module.js    its page: it calls registerModule(key, {mount(host, profession)}) and draws itself into host
  //                (optional: refresh(), called when the objects change, so the page can redraw)
  // index.html reads every module.json into MODULE_INFO before the code starts.
  // System modules (Contacts, Documentation) are needed by the base app: every profile has them and they cannot be removed.
  const MOD_PARTS = {};
  function registerModule(key, parts){ MOD_PARTS[key] = parts || {}; }
  // a module that keeps its own data in the database: DB_HOOKS.push((db, user) => ...) runs once the database is ready
  const DB_HOOKS = [];
  const moduleInfo = key => MODULE_INFO.find(m => m.key === key) || null;
  const moduleOf = p => p && p.module ? moduleInfo(p.module) : null;
  // the modules this household may use (System modules always; window.HEARTHLOG_HOUSEHOLD is set at sign-in,
  // without it, before households existed or inside claude.ai, every module may be used)
  const moduleAllowed = key => {
    const m = moduleInfo(key); if(!m) return false; if(m.system) return true; if(modLocked(key)) return false;
    const h = window.HEARTHLOG_HOUSEHOLD; return !h || !Array.isArray(h.modules) || h.modules.includes(key);
  };
  // How each module looks (name, focus, icon, page background): set by the system admin on the admin page, Modules,
  // the same for every household (document structure/modules, {mods: {key: {name, focus, icon, bg}}}). Before the
  // structure is shared, each person still sets their own in Settings, Professions.
  var MODDEF = {};
  var MODLOCK = [];   // modules the system admin locked for every household (admin page, Modules)
  const modLocked = key => MODLOCK.includes(key) && !(moduleInfo(key) || {}).system;
  const modsShared = () => window.HEARTHLOG_STRUCT_EDIT === false || !!window.HEARTHLOG_STRUCTURE;
  const modDef = key => MODDEF[key] || {};
  // puts the shared name, focus, icon and background on the person's module professions (only in memory)
  function applyModDefs(){
    if(!modsShared()) return;
    P.forEach(p => {
      const m = moduleOf(p); if(!m) return;
      const d = modDef(m.key);
      p.name = d.name || m.name; p.focus = d.focus != null ? d.focus : (m.focus || '');
      if(d.icon) p.icon = d.icon;
      if(d.bg) p.bg = {...d.bg}; else delete p.bg;
    });
  }
  // whether a profession shows on Fellowship and Professions: not turned off by the person (Settings, Professions)
  // and its module in the household's plan (a system admin turns modules on and off per household)
  const profShown = p => !!p && !p.off && (!p.module || moduleAllowed(p.module));
  const MOD_CLS = {person: () => GID.cls.person, recipe: () => GID.cls.recipe, fish: () => GID.cls.fish, document: () => (CLASSES.find(k => /^documents?$/i.test(k.name)) || {}).id};
  const modCls = m => m && m.class && MOD_CLS[m.class] ? MOD_CLS[m.class]() : null;
  const profOfModule = key => P.find(p => p.module === key) || null;
  let profOpenId = null;
  // Gives older professions their module (from their name, only when they have none), adds missing System modules
  // and marks them required. Returns true when something changed.
  function syncModules(){
    let ch = false;
    P.forEach(p => {
      if(p.module) return;
      const m = MODULE_INFO.find(x => x.match && new RegExp(x.match, 'i').test((p.name || '').trim()));
      if(m && moduleAllowed(m.key) && !profOfModule(m.key)){ p.module = m.key; ch = true; }
    });
    MODULE_INFO.filter(m => m.system).sort((a, b) => a.name.localeCompare(b.name)).forEach(m => {
      let q = profOfModule(m.key);
      if(!q){ q = {id: uid(), name: m.name, skill: 0, cap: 300, focus: m.focus || '', main: false, module: m.key}; const c = modCls(m); if(c){ q.skillCls = c; q.clsFor = c; q.clsXp = 0; } P.push(q); ch = true; }
      if(!q.required){ q.required = true; ch = true; }
    });
    P.forEach(p => { if(p.required && !(moduleOf(p) || {}).system){ delete p.required; ch = true; } });
    return ch;
  }
