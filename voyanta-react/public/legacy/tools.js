/* ==========================================================================
   tools.js — Travel Tools module
   Features: packing checklist, to-do list, notes, currency converter
   (Frankfurter API — free, no key), weather forecast (Open-Meteo — free,
   no key; used in place of OpenWeather since that needs a paid-signup key,
   noted in README), destination image gallery, favorite destinations.
   ========================================================================== */

const Tools = (() => {
  let tab = 'checklist';
  let activeTripId = null;

  function ensureActiveTrip() {
    const trips = Trips.list();
    if (!trips.length) return null;
    if (!activeTripId || !trips.find(t => t.id === activeTripId)) activeTripId = trips[0].id;
    return activeTripId;
  }

  const TABS = [
    ['checklist', 'Packing checklist'],
    ['todo', 'To-do list'],
    ['notes', 'Notes'],
    ['currency', 'Currency converter'],
    ['weather', 'Weather forecast'],
    ['gallery', 'Destination gallery'],
    ['favorites', 'Favorite destinations']
  ];

  function renderPage() {
    const trips = Trips.list();
    ensureActiveTrip();
    return `
    <div class="page">
      <div class="page-head">
        <div><span class="eyebrow">Travel Services</span><h1>Everything else for the trip</h1></div>
        ${trips.length ? `<select id="toolTripPicker">${trips.map(t => `<option value="${t.id}" ${t.id === activeTripId ? 'selected' : ''}>${Trips.esc(t.title)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="tabs">${TABS.map(([id, label]) => `<div class="tab ${tab === id ? 'active' : ''}" data-tab="${id}">${label}</div>`).join('')}</div>
      <div id="toolBody">${renderTabBody(trips)}</div>
    </div>`;
  }

  function renderTabBody(trips) {
    if (!trips.length && tab !== 'favorites' && tab !== 'currency' && tab !== 'weather') {
      return `<div class="empty-state"><h3>No holidays booked yet</h3><p>Book a holiday to attach a checklist, to-dos and notes to it.</p><a class="btn btn-primary" href="#/trips">+ Book a holiday</a></div>`;
    }
    switch (tab) {
      case 'checklist': return renderChecklist(DB.KEYS.packing, 'Pack for the trip', 'e.g. Passport, charger, sunscreen…');
      case 'todo': return renderChecklist(DB.KEYS.todos, 'Things to sort before you go', 'e.g. Book airport cab…');
      case 'notes': return renderNotes();
      case 'currency': return renderCurrency();
      case 'weather': return renderWeather();
      case 'gallery': return renderGallery(trips);
      case 'favorites': return renderFavorites(trips);
      default: return '';
    }
  }

  /* ---------- Packing / To-do (shared checklist UI) ---------- */
  function renderChecklist(key, title, placeholder) {
    const items = DB.all(key).filter(i => i.tripId === activeTripId);
    const done = items.filter(i => i.done).length;
    return `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <h3>${title}</h3>
        <span class="subtle mono">${done}/${items.length} done</span>
      </div>
      <form id="checkForm" style="display:flex; gap:8px; margin:14px 0;" data-key="${key}">
        <input name="text" placeholder="${placeholder}" style="flex:1; background:var(--bg-elev-2); border:1px solid var(--line); border-radius:8px; padding:9px 12px; color:var(--text);">
        <button class="btn btn-primary btn-sm" type="submit">Add</button>
      </form>
      ${items.length ? items.map(i => `
        <div class="check-row ${i.done ? 'done' : ''}" data-id="${i.id}" data-key="${key}">
          <input type="checkbox" ${i.done ? 'checked' : ''}>
          <span>${Trips.esc(i.text)}</span>
          <button class="del" title="Remove">✕</button>
        </div>`).join('') : `<p class="subtle">Nothing here yet — add your first item above.</p>`}
    </div>`;
  }

  /* ---------- Notes ---------- */
  function renderNotes() {
    const notes = DB.all(DB.KEYS.notes).filter(n => n.tripId === activeTripId);
    return `
    <div class="card">
      <h3 style="margin-bottom:14px;">Trip notes</h3>
      <form id="noteForm" style="display:flex; gap:8px;">
        <input name="text" placeholder="SIM card at arrivals, local emergency number…" style="flex:1; background:var(--bg-elev-2); border:1px solid var(--line); border-radius:8px; padding:9px 12px; color:var(--text);">
        <button class="btn btn-primary btn-sm" type="submit">Add note</button>
      </form>
      <div class="notes-list">
        ${notes.length ? notes.map(n => `
          <div class="note-card"><button class="del" data-del-note="${n.id}">✕</button>${Trips.esc(n.text)}</div>`).join('')
          : `<p class="subtle">No notes yet.</p>`}
      </div>
    </div>`;
  }

  /* ---------- Currency converter (Frankfurter API, no key) ---------- */
  function renderCurrency() {
    return `
    <div class="card">
      <h3 style="margin-bottom:6px;">Currency converter</h3>
      <p class="subtle" style="margin-bottom:16px;">Live rates via the free Frankfurter exchange-rate API — no key needed.</p>
      <form id="fxForm" class="field-row" style="align-items:flex-end;">
        <div class="field"><label>Amount</label><input type="number" name="amount" value="100" min="0" required></div>
        <div class="field"><label>From</label><select name="from">${currencyOptions('INR')}</select></div>
        <div class="field"><label>To</label><select name="to">${currencyOptions('USD')}</select></div>
        <button class="btn btn-primary" type="submit" style="height:41px;">Convert</button>
      </form>
      <div id="fxResult"></div>
    </div>

    <div class="card" style="margin-top:18px;">
      <h3 style="margin-bottom:6px;">Spot the real note</h3>
      <p class="subtle" style="margin-bottom:16px;">Pull up genuine reference photos of a currency's banknotes — a quick gut-check against something you've been handed. Images are fetched live from Wikimedia Commons.</p>
      <form id="banknoteForm" style="display:flex; gap:8px;">
        <select name="cur" style="flex:1; background:var(--bg-elev-2); border:1px solid var(--line); border-radius:8px; padding:9px 12px; color:var(--text);">${currencyOptions('USD')}</select>
        <button class="btn btn-primary btn-sm" type="submit">Show real notes</button>
      </form>
      <div id="noteImgResult"></div>
    </div>`;
  }

  const CURRENCY_SEARCH = {
    INR: 'Reserve Bank of India rupee banknote', USD: 'United States dollar banknote',
    EUR: 'Euro banknote', GBP: 'Bank of England pound banknote',
    THB: 'Thai baht banknote', JPY: 'Bank of Japan yen banknote',
    AUD: 'Reserve Bank of Australia dollar banknote', SGD: 'Monetary Authority Singapore dollar banknote',
    AED: 'UAE dirham banknote', VND: 'State Bank Vietnam dong banknote', IDR: 'Bank Indonesia rupiah banknote'
  };

  function currencyOptions(sel) {
    const list = ['INR', 'USD', 'EUR', 'GBP', 'THB', 'JPY', 'AUD', 'SGD', 'AED', 'VND', 'IDR'];
    return list.map(c => `<option value="${c}" ${c === sel ? 'selected' : ''}>${c}</option>`).join('');
  }

  /* ---------- Weather (Open-Meteo, no key) ---------- */
  function renderWeather() {
    return `
    <div class="card">
      <h3 style="margin-bottom:6px;">Weather forecast</h3>
      <p class="subtle" style="margin-bottom:16px;">5-day outlook via the free Open-Meteo API (used in place of OpenWeather, which requires a paid-tier signup key — see README).</p>
      <form id="wxForm" style="display:flex; gap:8px;">
        <input name="city" placeholder="e.g. Bangkok" style="flex:1; background:var(--bg-elev-2); border:1px solid var(--line); border-radius:8px; padding:9px 12px; color:var(--text);" required>
        <button class="btn btn-primary btn-sm" type="submit">Get forecast</button>
      </form>
      <div id="wxResult"></div>
    </div>`;
  }

  const WMO = { 0: '☀️ Clear', 1: '🌤 Mostly clear', 2: '⛅ Partly cloudy', 3: '☁️ Overcast', 45: '🌫 Fog', 51: '🌦 Drizzle', 61: '🌧 Rain', 63: '🌧 Rain', 71: '🌨 Snow', 80: '🌦 Showers', 95: '⛈ Storm' };
  function wmoLabel(code) { return WMO[code] || '🌡 ' + code; }

  /* ---------- Gallery ---------- */
  function renderGallery(trips) {
    const t = trips.find(x => x.id === activeTripId) || trips[0];
    const query = t ? (t.coverQuery || t.destination) : 'travel destination';
    const seedBase = t ? t.id : 'x';
    return `
    <div class="card">
      <h3 style="margin-bottom:6px;">Destination gallery</h3>
      <p class="subtle" style="margin-bottom:6px;">Visual mood board for ${t ? Trips.esc(t.destination) : 'your destination'}.</p>
      <div class="gallery-grid">
        ${[1, 2, 3, 4, 5, 6].map(n => `<img loading="lazy" src="https://picsum.photos/seed/${seedBase}${n}/500/380" alt="${Trips.esc(query)} photo ${n}">`).join('')}
      </div>
      <p class="hint" style="margin-top:10px;">Placeholder photography (Picsum) — swap in real destination photos for submission if you like.</p>
    </div>`;
  }

  /* ---------- Favorite destinations ---------- */
  function renderFavorites(trips) {
    const favs = trips.filter(t => t.favorite);
    return `
    <div class="card">
      <h3 style="margin-bottom:14px;">Favorite destinations</h3>
      ${favs.length ? `<div class="panel-grid grid-3">${favs.map(t => `
        <div class="trip-card" style="cursor:pointer;" data-open="${t.id}">
          <h3 style="padding-right:0;">${Trips.esc(t.title)}</h3>
          <div class="dest">📍 ${Trips.esc(t.destination)}</div>
          <div class="meta-row"><span>${UI.fmtDate(t.startDate)}</span><span class="badge badge-${UI.tripStatus(t)}">${UI.tripStatus(t)}</span></div>
        </div>`).join('')}</div>`
        : `<p class="subtle">Star a package from the Holidays page to see it here.</p>`}
    </div>`;
  }

  function bindPage() {
    ensureActiveTrip();
    document.getElementById('toolTripPicker')?.addEventListener('change', e => { activeTripId = e.target.value; App.rerender(); });
    document.querySelectorAll('.tab').forEach(el => el.addEventListener('click', () => { tab = el.dataset.tab; App.rerender(); }));

    // checklist / todo
    document.getElementById('checkForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const key = e.target.dataset.key;
      const val = new FormData(e.target).get('text').trim();
      if (!val) return;
      DB.add(key, { tripId: activeTripId, text: val, done: false });
      App.rerender();
    });
    document.querySelectorAll('.check-row').forEach(row => {
      const { id, key } = row.dataset;
      row.querySelector('input[type=checkbox]').addEventListener('change', ev => {
        DB.update(key, id, { done: ev.target.checked }); App.rerender();
      });
      row.querySelector('.del').addEventListener('click', () => { DB.remove(key, id); App.rerender(); });
    });

    // notes
    document.getElementById('noteForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const val = new FormData(e.target).get('text').trim();
      if (!val) return;
      DB.add(DB.KEYS.notes, { tripId: activeTripId, text: val });
      App.rerender();
    });
    document.querySelectorAll('[data-del-note]').forEach(btn => btn.addEventListener('click', () => { DB.remove(DB.KEYS.notes, btn.dataset.delNote); App.rerender(); }));

    // favorites open
    document.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', () => { location.hash = `#/trips/${el.dataset.open}`; }));

    // currency
    document.getElementById('fxForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const amount = Number(fd.get('amount'));
      const from = fd.get('from'), to = fd.get('to');
      const box = document.getElementById('fxResult');
      box.innerHTML = `<div class="tool-result">Converting…</div>`;

      if (from === to) {
        box.innerHTML = `<div class="tool-result"><strong>${amount} ${from} = ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${to}</strong><br><span class="hint">Same currency — no conversion needed.</span></div>`;
        return;
      }
      try {
        // Frankfurter's newer API dropped the old amount=/from=/to= "convert" shape —
        // it now only returns the bare rate, so we fetch base->quote and multiply here.
        const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`);
        if (!res.ok) throw new Error('bad response');
        const data = await res.json();
        const rate = data.rates && data.rates[to];
        if (rate == null) throw new Error('no rate in response');
        const val = amount * rate;
        box.innerHTML = `<div class="tool-result"><strong>${amount} ${from} = ${val.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${to}</strong><br><span class="hint">1 ${from} = ${rate.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${to} · rate as of ${data.date}</span></div>`;
      } catch (err) {
        box.innerHTML = `<div class="tool-result">Couldn't reach the currency API right now — check your connection and try again.</div>`;
      }
    });

    // banknote reference lookup (Wikimedia Commons — CORS-enabled, no key)
    document.getElementById('banknoteForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const cur = new FormData(e.target).get('cur');
      const box = document.getElementById('noteImgResult');
      box.innerHTML = `<div class="tool-result">Looking up real ${cur} banknotes…</div>`;
      try {
        const query = CURRENCY_SEARCH[cur] || `${cur} banknote`;
        const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=360&format=json&origin=*`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('bad response');
        const data = await res.json();
        const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
        const items = pages
          .filter(p => p.imageinfo && p.imageinfo[0] && p.imageinfo[0].thumburl && /\.(jpe?g|png)$/i.test(p.title))
          .slice(0, 6)
          .map(p => ({
            title: p.title.replace(/^File:/, '').replace(/\.[a-zA-Z]+$/, '').replace(/[_-]/g, ' '),
            thumb: p.imageinfo[0].thumburl,
            page: p.imageinfo[0].descriptionurl || p.imageinfo[0].url
          }));

        if (!items.length) {
          box.innerHTML = `<div class="tool-result">Couldn't find clean reference images for ${cur} — try another currency, or search Wikimedia Commons directly.</div>`;
          return;
        }

        box.innerHTML = `
          <div class="note-grid">
            ${items.map(it => `
              <a class="note-card-img" href="${it.page}" target="_blank" rel="noopener" title="${Trips.esc(it.title)} — opens on Wikimedia Commons">
                <img loading="lazy" src="${it.thumb}" alt="${Trips.esc(it.title)}" onerror="this.closest('.note-card-img').style.display='none'">
              </a>`).join('')}
          </div>
          <p class="hint" style="margin-top:12px;">Reference photos via Wikimedia Commons, for a visual gut-check only — tap an image to see its source. A photo can't confirm a physical security thread, watermark, raised print or color-shift ink. If a note feels wrong, have your bank check it.</p>`;
      } catch (err) {
        box.innerHTML = `<div class="tool-result">Couldn't reach Wikimedia Commons right now — check your connection and try again.</div>`;
      }
    });

    // weather
    document.getElementById('wxForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const city = new FormData(e.target).get('city').trim();
      const box = document.getElementById('wxResult');
      box.innerHTML = `<div class="tool-result">Looking up ${Trips.esc(city)}…</div>`;
      try {
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`);
        const geo = await geoRes.json();
        if (!geo.results || !geo.results.length) { box.innerHTML = `<div class="tool-result">Couldn't find that place — try a bigger nearby city.</div>`; return; }
        const { latitude, longitude, name, country } = geo.results[0];
        const wxRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`);
        const wx = await wxRes.json();
        const days = wx.daily.time.map((d, i) => ({
          d, code: wx.daily.weathercode[i], max: Math.round(wx.daily.temperature_2m_max[i]), min: Math.round(wx.daily.temperature_2m_min[i])
        }));
        box.innerHTML = `
          <div class="tool-result">
            <strong>${Trips.esc(name)}, ${Trips.esc(country)}</strong>
            <div class="weather-strip">
              ${days.map(d => `<div class="weather-day"><span class="hint">${new Date(d.d).toLocaleDateString('en-IN', { weekday: 'short' })}</span><span style="font-size:1.3rem;">${wmoLabel(d.code).split(' ')[0]}</span><span class="mono" style="font-size:.8rem;">${d.max}° / ${d.min}°</span></div>`).join('')}
            </div>
          </div>`;
      } catch (err) {
        box.innerHTML = `<div class="tool-result">Couldn't reach the weather API right now — check your connection and try again.</div>`;
      }
    });
  }

  return { renderPage, bindPage };
})();
