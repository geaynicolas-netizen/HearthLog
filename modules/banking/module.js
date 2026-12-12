// Hearthlog module: Banking. What it is: module.json in this folder.
// Part of one program: index.html loads every file in order and runs them together, so they share their names.
  // Banking: Subscriptions, Bills and Loans tabs, each a small list of name and monthly amount.
  const BK_TABS = [['subs', 'Subscriptions', 'Add a subscription'], ['bills', 'Bills', 'Add a bill'], ['loans', 'Loans', 'Add a loan']];
  let bkTab = 'subs';
  const eur = n => new Intl.NumberFormat(undefined, {style: 'currency', currency: 'EUR'}).format(n);
  function mountBank(box, p){
    p.bank = p.bank || {};
    const paint = () => {
      const [, label, ph] = BK_TABS.find(t => t[0] === bkTab);
      const list = p.bank[bkTab] = p.bank[bkTab] || [];
      const total = list.reduce((n, x) => n + (x.suspended ? 0 : (x.amount || 0)), 0);
      box.innerHTML = `<div class="kt-tabs" role="tablist">${BK_TABS.map(t => `<button class="chip kt-chip" type="button" role="tab" data-bk-tab="${t[0]}" aria-pressed="${bkTab === t[0]}">${t[1]}</button>`).join('')}</div>
      <ul class="bk-list">${list.length ? list.map(x => `<li class="${x.suspended ? 'bk-susp' : ''}${bkTab === 'subs' ? ' bk-has-susp' : ''}"><span class="bk-name">${esc(x.name)}${x.suspended ? ' <span class="muted small">(suspended)</span>' : ''}</span><span class="bk-amt">${eur(x.amount || 0)}</span>${bkTab === 'subs' ? `<button class="nb bk-circ" type="button" data-bk-susp="${x.id}" aria-label="${x.suspended ? 'Resume' : 'Suspend'} ${esc(x.name)}" title="${x.suspended ? 'Resume' : 'Suspend'}"><svg viewBox="0 0 24 24" aria-hidden="true">${x.suspended ? '<path d="M8 5.5v13l10-6.5z"/>' : '<path d="M9 6v12M15 6v12"/>'}</svg></button>` : ''}<button class="nb bk-circ" type="button" data-bk-del="${x.id}" aria-label="Remove ${esc(x.name)}" title="Remove">&times;</button></li>`).join('') : `<li class="muted">No ${label.toLowerCase()} yet.</li>`}</ul>
      ${list.length ? `<p class="bk-total"><span>Total per month</span><strong>${eur(total)}</strong></p>` : ''}
      <form class="bk-add" id="bkForm" autocomplete="off"><input class="txt" id="bkName" type="text" maxlength="60" placeholder="${ph}" aria-label="Name" required><input class="txt" id="bkAmt" type="number" min="0" step="0.01" placeholder="€ / month" aria-label="Amount per month" required><button class="nb primary" type="submit">Add</button></form>`;
    };
    box.onclick = e => {
      const t = e.target.closest('[data-bk-tab]'); if(t){ bkTab = t.dataset.bkTab; paint(); return; }
      const sp = e.target.closest('[data-bk-susp]'); if(sp){ const it = p.bank[bkTab].find(x => x.id === sp.dataset.bkSusp); if(it){ it.suspended = !it.suspended; saveP(); paint(); } return; }
      const d = e.target.closest('[data-bk-del]'); if(d){ p.bank[bkTab] = p.bank[bkTab].filter(x => x.id !== d.dataset.bkDel); saveP(); paint(); }
    };
    box.onsubmit = e => {
      e.preventDefault();
      const name = box.querySelector('#bkName').value.trim(), amount = parseFloat(box.querySelector('#bkAmt').value);
      if(!name || !(amount >= 0)) return;
      p.bank[bkTab].push({id: uid(), name, amount}); saveP(); paint();
    };
    paint();
  }
  registerModule('banking', {mount: (host, p) => { host.innerHTML = '<section class="bk-wrap" id="profBank" aria-label="Banking"></section>'; mountBank(host.firstChild, p); }});
