/* ==========================================================================
   trips.js — Trip Planning module
   Features covered: create/edit/delete trip, search, filter, sort,
   multi-city itinerary, calendar date picker, countdown, trip status,
   favorite destinations.
   ========================================================================== */

const Trips = (() => {

  let state = { q: '', filter: 'all', sort: 'startDate-asc' };

  function list() { return DB.all(DB.KEYS.trips); }

  function setSearch(q, filter) {
    state.q = q || '';
    if (filter) state.filter = filter;
  }

  function visibleTrips() {
    let items = list();

    if (state.q.trim()) {
      const q = state.q.toLowerCase();
      items = items.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        (t.cities || []).some(c => c.toLowerCase().includes(q))
      );
    }

    if (state.filter !== 'all') {
      items = items.filter(t => UI.tripStatus(t) === state.filter);
    }

    const [key, dir] = state.sort.split('-');
    items = [...items].sort((a, b) => {
      let va = a[key], vb = b[key];
      if (key === 'budget') { va = +va; vb = +vb; }
      if (va < vb) return dir === 'asc' ? -1 : 1;
      if (va > vb) return dir === 'asc' ? 1 : -1;
      return 0;
    });

    return items;
  }

  function tripCardHTML(t) {
    const status = UI.tripStatus(t);
    const days = UI.daysUntil(t.startDate);
    const countdown = status === 'upcoming' ? `<span class="countdown-chip">✈ ${days} day${days === 1 ? '' : 's'} to go</span>`
      : status === 'ongoing' ? `<span class="countdown-chip">🧭 Ongoing now</span>`
      : `<span class="countdown-chip" style="opacity:.65;">✔ Completed</span>`;

    const exp = DB.all(DB.KEYS.expenses).filter(e => e.tripId === t.id).reduce((s, e) => s + Number(e.amount || 0), 0);
    const pct = Math.min(100, Math.round((exp / (t.budget || 1)) * 100));

    return `
    <div class="trip-card" data-id="${t.id}">
      <button class="fav-btn ${t.favorite ? 'active' : ''}" data-action="fav" title="Favorite">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="${t.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 17.3 5.8 21l1.6-7.1L2 9.2l7.2-.6L12 2l2.8 6.6 7.2.6-5.4 4.7L18.2 21z"/></svg>
      </button>
      <div>
        <h3>${esc(t.title)}</h3>
        <div class="dest">📍 ${esc(t.destination)}</div>
      </div>
      <div class="cities">${(t.cities || []).map(c => `<span class="city-chip">${esc(c)}</span>`).join('')}</div>
      <div class="meta-row"><span>${UI.fmtDate(t.startDate)} → ${UI.fmtDate(t.endDate)}</span><span class="badge badge-${status}">${status}</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="meta-row"><span>${UI.fmtMoney(exp)} spent of ${UI.fmtMoney(t.budget)}</span><span>${pct}%</span></div>
      ${countdown}
      <div class="stub-tear"></div>
      <div class="package-price"><span class="from">Package price</span><span class="amt">${UI.fmtMoney(t.budget)}</span></div>
      <div class="actions">
        <button class="btn btn-ghost btn-sm" data-action="open">View package</button>
        <button class="btn btn-ghost btn-sm" data-action="edit">Edit</button>
        <button class="btn btn-danger btn-sm" data-action="delete">Cancel</button>
      </div>
    </div>`;
  }

  function renderPage() {
    const items = visibleTrips();
    return `
    <div class="page">
      <div class="page-head">
        <div>
          <span class="eyebrow">Holiday Packages</span>
          <h1>My holidays</h1>
        </div>
        <button class="btn btn-primary" id="newTripBtn">+ Book a holiday</button>
      </div>

      <div class="toolbar">
        <input type="search" id="tripSearch" placeholder="Search packages, destinations, cities…" value="${esc(state.q)}">
        <select id="tripFilter">
          <option value="all" ${state.filter === 'all' ? 'selected' : ''}>All statuses</option>
          <option value="upcoming" ${state.filter === 'upcoming' ? 'selected' : ''}>Upcoming</option>
          <option value="ongoing" ${state.filter === 'ongoing' ? 'selected' : ''}>Ongoing</option>
          <option value="completed" ${state.filter === 'completed' ? 'selected' : ''}>Completed</option>
        </select>
        <select id="tripSort">
          <option value="startDate-asc" ${state.sort === 'startDate-asc' ? 'selected' : ''}>Date ↑</option>
          <option value="startDate-desc" ${state.sort === 'startDate-desc' ? 'selected' : ''}>Date ↓</option>
          <option value="title-asc" ${state.sort === 'title-asc' ? 'selected' : ''}>Name A–Z</option>
          <option value="budget-desc" ${state.sort === 'budget-desc' ? 'selected' : ''}>Budget high–low</option>
        </select>
      </div>

      ${items.length ? `<div class="panel-grid grid-3">${items.map(tripCardHTML).join('')}</div>` : `
        <div class="empty-state">
          <h3>No packages match yet</h3>
          <p>Try clearing filters, or book a brand new holiday.</p>
          <button class="btn btn-primary" id="emptyNewTripBtn">+ Book a holiday</button>
        </div>`}
    </div>`;
  }

  function bindPage() {
    document.getElementById('tripSearch').addEventListener('input', e => { state.q = e.target.value; App.rerender(); });
    document.getElementById('tripFilter').addEventListener('change', e => { state.filter = e.target.value; App.rerender(); });
    document.getElementById('tripSort').addEventListener('change', e => { state.sort = e.target.value; App.rerender(); });
    document.getElementById('newTripBtn')?.addEventListener('click', () => openTripForm());
    document.getElementById('emptyNewTripBtn')?.addEventListener('click', () => openTripForm());

    document.querySelectorAll('.trip-card').forEach(card => {
      const id = card.dataset.id;
      card.querySelector('[data-action="fav"]').addEventListener('click', ev => { ev.stopPropagation(); toggleFavorite(id); });
      card.querySelector('[data-action="open"]').addEventListener('click', () => { location.hash = `#/trips/${id}`; });
      card.querySelector('[data-action="edit"]').addEventListener('click', () => openTripForm(DB.get(DB.KEYS.trips, id)));
      card.querySelector('[data-action="delete"]').addEventListener('click', () => confirmDelete(id));
    });
  }

  function toggleFavorite(id) {
    const t = DB.get(DB.KEYS.trips, id);
    DB.update(DB.KEYS.trips, id, { favorite: !t.favorite });
    App.rerender();
  }

  function confirmDelete(id) {
    const t = DB.get(DB.KEYS.trips, id);
    UI.openModal(`
      <h2>Cancel “${esc(t.title)}”?</h2>
      <p class="subtle" style="margin:10px 0 20px;">This removes the booking and its expenses, packing list, to-dos and notes. This can't be undone.</p>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button class="btn btn-ghost" id="cancelDel">Keep booking</button>
        <button class="btn btn-danger" id="okDel">Cancel booking</button>
      </div>`);
    document.getElementById('cancelDel').onclick = UI.closeModal;
    document.getElementById('okDel').onclick = () => {
      DB.remove(DB.KEYS.trips, id);
      ['expenses', 'packing', 'todos', 'notes'].forEach(k => {
        DB.save(DB.KEYS[k], DB.all(DB.KEYS[k]).filter(x => x.tripId !== id));
      });
      UI.closeModal();
      UI.toast('Booking cancelled');
      App.rerender();
    };
  }

  function openTripForm(existing = null) {
    const isEdit = !!existing;
    UI.openModal(`
      <h2>${isEdit ? 'Edit booking' : 'Book a new holiday'}</h2>
      <p class="subtle" style="margin-bottom:18px;">Multi-city itineraries: separate stops with commas.</p>
      <form id="tripForm">
        <div class="field"><label>Package title</label><input name="title" required value="${isEdit ? esc(existing.title) : ''}" placeholder="Southeast Asia Loop"></div>
        <div class="field"><label>Destination (country/region)</label><input name="destination" required value="${isEdit ? esc(existing.destination) : ''}" placeholder="Thailand & Vietnam"></div>
        <div class="field"><label>Cities (multi-city itinerary)</label><input name="cities" value="${isEdit ? esc((existing.cities || []).join(', ')) : ''}" placeholder="Bangkok, Chiang Mai, Hanoi"></div>
        <div class="field-row">
          <div class="field"><label>Departure date</label><input type="date" name="startDate" required value="${isEdit ? existing.startDate : ''}"></div>
          <div class="field"><label>Return date</label><input type="date" name="endDate" required value="${isEdit ? existing.endDate : ''}"></div>
        </div>
        <div class="field"><label>Package price (₹)</label><input type="number" min="0" name="budget" required value="${isEdit ? existing.budget : ''}" placeholder="50000"></div>
        <div class="field"><label>Notes</label><textarea name="notes" rows="2" placeholder="Visa requirements, reminders…">${isEdit ? esc(existing.notes || '') : ''}</textarea></div>
        <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:6px;">
          <button type="button" class="btn btn-ghost" id="cancelForm">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save changes' : 'Confirm booking'}</button>
        </div>
      </form>`);

    document.getElementById('cancelForm').onclick = UI.closeModal;
    document.getElementById('tripForm').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        title: fd.get('title').trim(),
        destination: fd.get('destination').trim(),
        cities: fd.get('cities').split(',').map(s => s.trim()).filter(Boolean),
        startDate: fd.get('startDate'),
        endDate: fd.get('endDate'),
        budget: Number(fd.get('budget')),
        notes: fd.get('notes').trim()
      };
      if (payload.endDate < payload.startDate) { UI.toast('End date must be after start date', true); return; }

      if (isEdit) {
        DB.update(DB.KEYS.trips, existing.id, payload);
        UI.toast('Booking updated');
      } else {
        payload.favorite = false;
        DB.add(DB.KEYS.trips, payload);
        UI.toast('Booking confirmed 🎉');
      }
      UI.closeModal();
      App.rerender();
    });
  }

  /* ---------------- Trip detail / itinerary page ---------------- */

  function renderDetail(id) {
    const t = DB.get(DB.KEYS.trips, id);
    if (!t) return `<div class="page"><div class="empty-state"><h3>Trip not found</h3><a class="btn btn-primary" href="#/trips">Back to trips</a></div></div>`;

    const status = UI.tripStatus(t);
    const days = UI.daysUntil(t.startDate);
    const tripLenDays = Math.max(1, Math.round((new Date(t.endDate) - new Date(t.startDate)) / 86400000) + 1);

    return `
    <div class="page">
      <a href="#/trips" class="subtle" style="display:inline-block; margin-bottom:16px;">← All holidays</a>
      <div class="page-head">
        <div>
          <span class="eyebrow">${esc(t.destination)}</span>
          <h1>${esc(t.title)}</h1>
        </div>
        <span class="badge badge-${status}">${status}</span>
      </div>

      <div class="panel-grid grid-3" style="margin-bottom:26px;">
        <div class="card stat-card"><span class="label">Trip length</span><span class="num">${tripLenDays}d</span></div>
        <div class="card stat-card"><span class="label">${status === 'upcoming' ? 'Countdown' : status === 'ongoing' ? 'Status' : 'Wrapped up'}</span><span class="num">${status === 'upcoming' ? days + 'd' : status === 'ongoing' ? 'Now' : '✔'}</span></div>
        <div class="card stat-card"><span class="label">Package price</span><span class="num">${UI.fmtMoney(t.budget)}</span></div>
      </div>

      <div class="card" style="margin-bottom:26px;">
        <h3 style="margin-bottom:14px;">Multi-city itinerary</h3>
        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
          ${(t.cities.length ? t.cities : [t.destination]).map((c, i, arr) => `
            <span class="stamp" style="width:auto;height:auto;border:none;transform:none;padding:6px 12px;border-radius:999px;background:var(--bg-elev-2);color:var(--text);">${esc(c)}</span>
            ${i < arr.length - 1 ? '<span class="route-line"></span><span class="route-dot"></span><span class="route-line"></span>' : ''}
          `).join('')}
        </div>
        <p class="subtle" style="margin-top:16px;">${UI.fmtDate(t.startDate)} → ${UI.fmtDate(t.endDate)}</p>
      </div>

      ${t.notes ? `<div class="card" style="margin-bottom:26px;"><h3 style="margin-bottom:8px;">Notes</h3><p class="subtle">${esc(t.notes)}</p></div>` : ''}

      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-ghost" id="editTripDetail">Edit booking</button>
        <button class="btn btn-ghost" id="goBudget">Open budget</button>
        <button class="btn btn-ghost" id="exportPdfBtn">⬇ Download booking confirmation (PDF)</button>
        <button class="btn btn-ghost" id="printBtn">🖨 Print booking</button>
      </div>
    </div>`;
  }

  function bindDetail(id) {
    const t = DB.get(DB.KEYS.trips, id);
    if (!t) return;
    document.getElementById('editTripDetail')?.addEventListener('click', () => openTripForm(t));
    document.getElementById('goBudget')?.addEventListener('click', () => { Budget.setActiveTrip(id); location.hash = '#/budget'; });
    document.getElementById('printBtn')?.addEventListener('click', () => window.print());
    document.getElementById('exportPdfBtn')?.addEventListener('click', () => exportItineraryPdf(t));
  }

  function exportItineraryPdf(t) {
    if (!window.jspdf) { UI.toast('PDF library still loading, try again in a second', true); return; }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = 210, pageH = 297, margin = 16;
    const coral = [255, 107, 74], teal = [45, 212, 191], gold = [212, 162, 76];
    const ink = [23, 30, 48], muted = [110, 120, 145], paleLine = [225, 228, 236], cream = [247, 244, 237];
    const stopColors = [coral, teal, gold];
    const status = UI.tripStatus(t);
    const tripLenDays = Math.max(1, Math.round((new Date(t.endDate) - new Date(t.startDate)) / 86400000) + 1);

    // ---- Header banner ----
    doc.setFillColor(...coral);
    doc.rect(0, 0, pageW, 44, 'F');
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([1, 1.4], 0);
    doc.line(margin, 38, pageW - margin, 38);
    doc.setLineDashPattern([], 0);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(21);
    doc.text(t.title, margin, 19);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(t.destination, margin, 28);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('VOYANTA HOLIDAYS  ·  BOOKING CONFIRMATION', pageW - margin, 12, { align: 'right' });

    let y = 58;

    // ---- Stat boxes ----
    const stats = [
      ['DATES', `${UI.fmtDate(t.startDate)}\n${UI.fmtDate(t.endDate)}`],
      ['LENGTH', `${tripLenDays} day${tripLenDays === 1 ? '' : 's'}`],
      ['BUDGET', UI.fmtMoney(t.budget)],
      ['STATUS', status.charAt(0).toUpperCase() + status.slice(1)]
    ];
    const gap = 4, boxW = (pageW - margin * 2 - gap * 3) / 4;
    stats.forEach((s, i) => {
      const x = margin + i * (boxW + gap);
      doc.setDrawColor(...paleLine);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, boxW, 24, 2, 2);
      doc.setTextColor(...muted);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text(s[0], x + 4, y + 7);
      doc.setTextColor(...ink);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(String(s[1]).split('\n'), x + 4, y + 14);
    });
    y += 36;

    // ---- Itinerary timeline (mirrors the app's route-line motif) ----
    doc.setTextColor(...ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Itinerary', margin, y);
    y += 10;

    const stops = t.cities && t.cities.length ? t.cities : [t.destination];
    stops.forEach((city, i) => {
      if (y > pageH - 40) { doc.addPage(); y = 24; }
      const cx = margin + 4, cy = y;
      if (i < stops.length - 1) {
        doc.setDrawColor(...paleLine);
        doc.setLineWidth(0.6);
        doc.setLineDashPattern([1, 1.2], 0);
        doc.line(cx, cy + 3.2, cx, cy + 15);
        doc.setLineDashPattern([], 0);
      }
      const col = stopColors[i % 3];
      doc.setFillColor(...col);
      doc.circle(cx, cy, 3.2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(String(i + 1), cx, cy + 1.1, { align: 'center' });

      doc.setTextColor(...ink);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(city, cx + 11, cy + 1.3);
      y += 15;
    });

    y += 4;

    // ---- Notes ----
    if (t.notes) {
      if (y > pageH - 60) { doc.addPage(); y = 24; }
      const notesLines = doc.splitTextToSize(t.notes, pageW - margin * 2 - 12);
      const boxH = notesLines.length * 5 + 16;
      doc.setFillColor(...cream);
      doc.roundedRect(margin, y, pageW - margin * 2, boxH, 2, 2, 'F');
      doc.setTextColor(...muted);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('NOTES', margin + 6, y + 8);
      doc.setTextColor(...ink);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(notesLines, margin + 6, y + 15);
      y += boxH;
    }

    // ---- Footer on every page ----
    const pageCount = doc.internal.getNumberOfPages();
    for (let p = 1; p <= pageCount; p++) {
      doc.setPage(p);
      doc.setDrawColor(...paleLine);
      doc.setLineWidth(0.2);
      doc.line(margin, pageH - 14, pageW - margin, pageH - 14);
      doc.setTextColor(...muted);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`Generated with Voyanta on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, margin, pageH - 9);
      doc.text(`Page ${p} of ${pageCount}`, pageW - margin, pageH - 9, { align: 'right' });
    }

    doc.save(`${t.title.replace(/\s+/g, '_')}_itinerary.pdf`);
    UI.toast('Itinerary exported as PDF');
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  return { renderPage, bindPage, renderDetail, bindDetail, list, esc, setSearch };
})();
