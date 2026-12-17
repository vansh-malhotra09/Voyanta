/* ==========================================================================
   budget.js — Budget module
   Features: budget calculator, expense tracker, expense categories,
   remaining budget indicator, budget progress bar.
   ========================================================================== */

const Budget = (() => {
  const CATEGORIES = ['Stay', 'Food', 'Transport', 'Activities', 'Shopping', 'Other'];
  let activeTripId = null;

  function setActiveTrip(id) { activeTripId = id; }

  function ensureActiveTrip() {
    const trips = Trips.list();
    if (!trips.length) return null;
    if (!activeTripId || !trips.find(t => t.id === activeTripId)) activeTripId = trips[0].id;
    return activeTripId;
  }

  function renderPage() {
    const trips = Trips.list();
    if (!trips.length) {
      return `<div class="page"><div class="empty-state"><h3>No holidays booked yet</h3><p>Book a holiday first, then track its budget here.</p><a class="btn btn-primary" href="#/trips">+ Book a holiday</a></div></div>`;
    }
    ensureActiveTrip();
    const t = DB.get(DB.KEYS.trips, activeTripId);
    const expenses = DB.all(DB.KEYS.expenses).filter(e => e.tripId === activeTripId).sort((a, b) => b.date.localeCompare(a.date));
    const spent = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const remaining = t.budget - spent;
    const pct = Math.min(100, Math.round((spent / (t.budget || 1)) * 100));

    const byCat = CATEGORIES.map(c => ({
      cat: c, total: expenses.filter(e => e.category === c).reduce((s, e) => s + Number(e.amount), 0)
    })).filter(c => c.total > 0);

    return `
    <div class="page">
      <div class="page-head">
        <div><span class="eyebrow">Budget & Payments</span><h1>Package budget & spending</h1></div>
        <select id="tripPicker">
          ${trips.map(tr => `<option value="${tr.id}" ${tr.id === activeTripId ? 'selected' : ''}>${Trips.esc(tr.title)}</option>`).join('')}
        </select>
      </div>

      <div class="panel-grid grid-3" style="margin-bottom:24px;">
        <div class="card stat-card"><span class="label">Package price</span><span class="num">${UI.fmtMoney(t.budget)}</span></div>
        <div class="card stat-card"><span class="label">Spent so far</span><span class="num">${UI.fmtMoney(spent)}</span></div>
        <div class="card stat-card"><span class="label">Remaining</span><span class="num" style="color:${remaining < 0 ? '#ef6a6a' : 'var(--accent-2)'}">${UI.fmtMoney(remaining)}</span></div>
      </div>

      <div class="card" style="margin-bottom:24px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px;"><strong>${pct}% of package price used</strong><span class="subtle">${remaining < 0 ? 'Over budget!' : UI.fmtMoney(remaining) + ' left'}</span></div>
        <div class="big-progress"><div class="big-progress-fill" style="width:${pct}%; ${remaining < 0 ? 'background:#ef6a6a;' : ''}"></div></div>
      </div>

      <div class="panel-grid grid-2">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3>Expense tracker</h3>
            <button class="btn btn-primary btn-sm" id="addExpenseBtn">+ Add expense</button>
          </div>
          ${expenses.length ? expenses.map(e => `
            <div class="expense-row">
              <span><span class="cat-tag">${e.category}</span> ${e.note ? Trips.esc(e.note) : ''}</span>
              <span style="display:flex; align-items:center; gap:10px;">
                <span class="mono">${UI.fmtMoney(e.amount)}</span>
                <button class="btn-ghost btn-sm" style="border:none; padding:2px 6px;" data-del-exp="${e.id}">✕</button>
              </span>
            </div>`).join('') : `<p class="subtle">No expenses logged yet.</p>`}
        </div>

        <div class="card">
          <h3 style="margin-bottom:14px;">By category</h3>
          ${byCat.length ? byCat.map(c => `
            <div style="margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; font-size:.85rem; margin-bottom:5px;"><span>${c.cat}</span><span class="mono">${UI.fmtMoney(c.total)}</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${Math.round((c.total / spent) * 100)}%"></div></div>
            </div>`).join('') : `<p class="subtle">Add expenses to see the breakdown.</p>`}
        </div>
      </div>
    </div>`;
  }

  function bindPage() {
    ensureActiveTrip();
    document.getElementById('tripPicker')?.addEventListener('change', e => { activeTripId = e.target.value; App.rerender(); });
    document.getElementById('addExpenseBtn')?.addEventListener('click', openExpenseForm);
    document.querySelectorAll('[data-del-exp]').forEach(btn => {
      btn.addEventListener('click', () => { DB.remove(DB.KEYS.expenses, btn.dataset.delExp); UI.toast('Expense removed'); App.rerender(); });
    });
  }

  function openExpenseForm() {
    UI.openModal(`
      <h2>Add expense</h2>
      <form id="expForm">
        <div class="field-row">
          <div class="field"><label>Amount (₹)</label><input type="number" min="0" name="amount" required placeholder="1500"></div>
          <div class="field"><label>Category</label><select name="category">${CATEGORIES.map(c => `<option>${c}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>Date</label><input type="date" name="date" required value="${new Date().toISOString().slice(0, 10)}"></div>
        <div class="field"><label>Note (optional)</label><input name="note" placeholder="Airport taxi"></div>
        <div style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-ghost" id="cancelExp">Cancel</button>
          <button type="submit" class="btn btn-primary">Add expense</button>
        </div>
      </form>`);
    document.getElementById('cancelExp').onclick = UI.closeModal;
    document.getElementById('expForm').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      DB.add(DB.KEYS.expenses, {
        tripId: activeTripId, amount: Number(fd.get('amount')), category: fd.get('category'),
        date: fd.get('date'), note: fd.get('note').trim()
      });
      UI.closeModal();
      UI.toast('Expense added');
      App.rerender();
    });
  }

  return { renderPage, bindPage, setActiveTrip, CATEGORIES };
})();
