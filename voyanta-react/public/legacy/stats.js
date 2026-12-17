/* ==========================================================================
   stats.js — Travel statistics dashboard (Chart.js)
   ========================================================================== */

const Stats = (() => {
  let charts = [];

  function renderPage() {
    const trips = Trips.list();
    if (!trips.length) {
      return `<div class="page"><div class="empty-state"><h3>No data yet</h3><p>Book a few holidays and log some expenses to see your insights.</p><a class="btn btn-primary" href="#/trips">+ Book a holiday</a></div></div>`;
    }
    const expenses = DB.all(DB.KEYS.expenses);
    const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const totalBudget = trips.reduce((s, t) => s + Number(t.budget), 0);
    const countries = new Set(trips.map(t => t.destination));

    return `
    <div class="page">
      <div class="page-head"><div><span class="eyebrow">Insights</span><h1>Travel & spending insights</h1></div></div>

      <div class="panel-grid grid-4" style="margin-bottom:26px;">
        <div class="card stat-card"><span class="label">Total bookings</span><span class="num">${trips.length}</span></div>
        <div class="card stat-card"><span class="label">Destinations</span><span class="num">${countries.size}</span></div>
        <div class="card stat-card"><span class="label">Total spent</span><span class="num">${UI.fmtMoney(totalSpent)}</span></div>
        <div class="card stat-card"><span class="label">Total package value</span><span class="num">${UI.fmtMoney(totalBudget)}</span></div>
      </div>

      <div class="panel-grid grid-2">
        <div class="card"><h3 style="margin-bottom:14px;">Spend by category</h3><canvas id="catChart" height="220"></canvas></div>
        <div class="card"><h3 style="margin-bottom:14px;">Budget vs. spent per package</h3><canvas id="tripChart" height="220"></canvas></div>
      </div>
      <div class="card" style="margin-top:18px;">
        <h3 style="margin-bottom:14px;">Bookings by status</h3>
        <canvas id="statusChart" height="120"></canvas>
      </div>
    </div>`;
  }

  function bindPage() {
    charts.forEach(c => c.destroy());
    charts = [];
    if (!window.Chart) { setTimeout(bindPage, 200); return; }

    const trips = Trips.list();
    const expenses = DB.all(DB.KEYS.expenses);
    const cssVar = n => getComputedStyle(document.body).getPropertyValue(n).trim();
    const palette = [cssVar('--coral'), cssVar('--teal'), cssVar('--gold'), '#8b7fd6', '#5aa9e6', '#e6a15a'];

    // category doughnut
    const byCat = {};
    expenses.forEach(e => { byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount); });
    const catCanvas = document.getElementById('catChart');
    if (catCanvas && Object.keys(byCat).length) {
      charts.push(new Chart(catCanvas, {
        type: 'doughnut',
        data: { labels: Object.keys(byCat), datasets: [{ data: Object.values(byCat), backgroundColor: palette, borderWidth: 0 }] },
        options: { plugins: { legend: { position: 'bottom', labels: { color: cssVar('--text-dim') } } } }
      }));
    }

    // budget vs spent bar
    const tripChart = document.getElementById('tripChart');
    if (tripChart) {
      const labels = trips.map(t => t.title);
      const budgets = trips.map(t => t.budget);
      const spent = trips.map(t => expenses.filter(e => e.tripId === t.id).reduce((s, e) => s + Number(e.amount), 0));
      charts.push(new Chart(tripChart, {
        type: 'bar',
        data: { labels, datasets: [
          { label: 'Budget', data: budgets, backgroundColor: cssVar('--teal') },
          { label: 'Spent', data: spent, backgroundColor: cssVar('--coral') }
        ]},
        options: {
          scales: { x: { ticks: { color: cssVar('--text-dim') }, grid: { display: false } }, y: { ticks: { color: cssVar('--text-dim') }, grid: { color: cssVar('--line') } } },
          plugins: { legend: { labels: { color: cssVar('--text-dim') } } }
        }
      }));
    }

    // status horizontal bar
    const statusCanvas = document.getElementById('statusChart');
    if (statusCanvas) {
      const counts = { upcoming: 0, ongoing: 0, completed: 0 };
      trips.forEach(t => counts[UI.tripStatus(t)]++);
      charts.push(new Chart(statusCanvas, {
        type: 'bar',
        data: { labels: Object.keys(counts), datasets: [{ data: Object.values(counts), backgroundColor: [cssVar('--teal'), cssVar('--coral'), cssVar('--gold')] }] },
        options: { indexAxis: 'y', plugins: { legend: { display: false } },
          scales: { x: { ticks: { color: cssVar('--text-dim'), stepSize: 1 }, grid: { color: cssVar('--line') } }, y: { ticks: { color: cssVar('--text-dim') }, grid: { display: false } } } }
      }));
    }
  }

  return { renderPage, bindPage };
})();
