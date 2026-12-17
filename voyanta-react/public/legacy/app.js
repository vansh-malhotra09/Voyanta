/* ==========================================================================
   app.js — bootstraps the SPA: routes, landing page, dashboard, init.
   ========================================================================== */

const App = (() => {
  let lastRoute = { name: 'landing', params: {} };

  function mount(html, activeRoute) {
    const app = document.getElementById('app');
    app.innerHTML = html;
    UI.setActiveNav(activeRoute);
    UI.icons();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  // Cursor-following radial glow on the landing page's tri-cards.
  function initGlowCards() {
    document.querySelectorAll('.tri-cards .card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
        card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
      });
    });
  }

  function rerender() {
    const { name, params } = lastRoute;
    Router.resolve();
  }

  function registerRoutes() {
    Router.on('/', () => {
      lastRoute = { name: 'landing', params: {} };
      mount(renderLanding(), '');
      initGlowCards();
      bindLanding();
    });

    Router.on('/auth', () => {
      lastRoute = { name: 'auth', params: {} };
      mount(renderAuthPage(), '');
      bindAuthPage();
    });

    Router.on('/dashboard', () => {
      lastRoute = { name: 'dashboard', params: {} };
      mount(renderDashboard(), 'dashboard');
      bindDashboard();
    });

    Router.on('/trips', () => {
      lastRoute = { name: 'trips', params: {} };
      mount(Trips.renderPage(), 'trips');
      Trips.bindPage();
    });

    Router.on('/trips/:id', ({ id }) => {
      lastRoute = { name: 'trip-detail', params: { id } };
      mount(Trips.renderDetail(id), 'trips');
      Trips.bindDetail(id);
    });

    Router.on('/budget', () => {
      lastRoute = { name: 'budget', params: {} };
      mount(Budget.renderPage(), 'budget');
      Budget.bindPage();
    });

    Router.on('/tools', () => {
      lastRoute = { name: 'tools', params: {} };
      mount(Tools.renderPage(), 'tools');
      Tools.bindPage();
    });

    Router.on('/stats', () => {
      lastRoute = { name: 'stats', params: {} };
      mount(Stats.renderPage(), 'stats');
      Stats.bindPage();
    });

    Router.on('/404', () => mount(`<div class="page"><div class="empty-state"><h3>Page not found</h3><a class="btn btn-primary" href="#/">Go home</a></div></div>`, ''));
  }

  /* ---------------- Landing ---------------- */
  function renderLanding() {
    const user = Auth.current();
    return `
    <section class="hero">
      <div class="hero-grid">
        <div>
          <span class="eyebrow">Frontend engineering project · 2nd year</span>
          <h1>Book smarter,<br>pack <em>lighter</em>.</h1>
          <p class="lede">Voyanta Holidays is a browser-based travel agency demo — browse holiday packages, plan multi-city itineraries, track budgets, and pull live weather and currency, all saved locally. No backend, no real payments, just a fast booking-desk workflow.</p>
          <div class="hero-cta">
            <a href="#/${user ? 'dashboard' : 'auth'}" class="btn btn-primary">${user ? 'Go to my account' : 'Sign in / Sign up'}</a>
            <a href="#/trips" class="btn btn-ghost">Browse holiday packages</a>
          </div>
          <div class="feature-count">30 features · HTML5 + CSS3 + JS(ES6) · ${DB.isOnline() ? 'SQLite backend connected' : 'runs on localStorage'}</div>
        </div>
        <div class="hero-art">${heroSvg()}</div>
      </div>
    </section>

    <div class="search-widget">
      <form id="heroSearchForm">
        <div class="field">
          <label>${pinIcon()} Where to?</label>
          <input type="text" name="q" placeholder="Destination, city or package name">
        </div>
        <div class="field">
          <label>Status</label>
          <select name="status">
            <option value="all">Any status</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <button class="btn btn-primary" type="submit">${searchIcon()} Search packages</button>
      </form>
    </div>

    <section class="landing-section">
      <h2>Everything the booking desk needs</h2>
      <div class="tri-cards">
        <div class="card">
          <div class="stamp" style="color:var(--coral);">${planeIcon()}</div>
          <h3 style="margin-bottom:8px;">Plan the route</h3>
          <p class="subtle">Multi-city itineraries, a calendar date picker, live countdown and automatic booking status — upcoming, ongoing or completed.</p>
        </div>
        <div class="card">
          <div class="stamp" style="color:var(--teal);">${walletIcon()}</div>
          <h3 style="margin-bottom:8px;">Watch the budget</h3>
          <p class="subtle">A package budget calculator, categorized expense tracker, and a live remaining-budget indicator so nothing sneaks up on you.</p>
        </div>
        <div class="card">
          <div class="stamp" style="color:var(--gold);">${sunIcon()}</div>
          <h3 style="margin-bottom:8px;">Travel prepared</h3>
          <p class="subtle">Packing checklists, to-dos, notes, live currency conversion and a 5-day weather forecast for wherever you're headed.</p>
        </div>
      </div>
      ${trustStripHTML()}
    </section>

    <section class="landing-section" style="padding-top:0;">
      <h2>Included with every booking</h2>
      <p class="subtle" style="margin-top:-18px; margin-bottom:24px; max-width:60ch;">30 features, none of them backend — everything below runs client-side and saves straight to your browser.</p>
      ${featureMarqueeHTML()}
      ${statStripHTML()}
    </section>

    <section class="landing-section" style="padding-top:0;">
      <h2>Popular holiday packages</h2>
      <p class="subtle" style="margin-top:-18px; margin-bottom:28px; max-width:60ch;">A live look at the packages already sitting in the demo data — swap these for your own bookings in seconds.</p>
      ${destinationShowcaseHTML()}
    </section>`;
  }

  function bindLanding() {
    document.getElementById('heroSearchForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Trips.setSearch(fd.get('q') || '', fd.get('status') || 'all');
      location.hash = '#/trips';
    });
  }

  function trustStripHTML() {
    const items = [
      [pinIcon(), 'Every booking, your device', 'Trips, expenses and notes save straight to your browser — nothing leaves your machine.'],
      [walletIcon(), 'No hidden booking fees', "It's a frontend demo — there's no backend to charge you, ever."],
      [sunIcon(), 'Live weather & currency', 'Real Open-Meteo and Frankfurter data, pulled fresh for every package you plan.'],
      [planeIcon(), 'Plan multi-city routes', 'String together stops, track a countdown, and export a printable itinerary.']
    ];
    return `<div class="trust-strip">${items.map(([icon, title, body]) => `
      <div class="trust-item">
        <span class="ic">${icon}</span>
        <div><h4>${title}</h4><p>${body}</p></div>
      </div>`).join('')}</div>`;
  }

  const FEATURES = [
    'Login page', 'Sign-up page', 'Responsive design', 'Dark / light mode', 'Animated landing page',
    'Create trip', 'Edit trip', 'Delete trip', 'Search trips', 'Filter trips', 'Sort trips',
    'Multi-city itinerary', 'Calendar date picker', 'Countdown to trip', 'Trip status',
    'Budget calculator', 'Expense tracker', 'Expense categories', 'Remaining budget indicator', 'Budget progress bar',
    'Packing checklist', 'To-do list', 'Notes section', 'Currency converter', 'Weather forecast',
    'Destination gallery', 'Favorite destinations', 'Stats dashboard', 'Export as PDF', 'Print trip plan'
  ];
  const PILL_COLORS = ['pill-coral', 'pill-teal', 'pill-gold'];

  function featureMarqueeHTML() {
    const half = Math.ceil(FEATURES.length / 2);
    const rowA = FEATURES.slice(0, half);
    const rowB = FEATURES.slice(half);
    const pill = (label, i) => `<span class="feature-pill ${PILL_COLORS[i % 3]}"><span class="dot"></span>${label}</span>`;
    const build = (row, offset) => row.map((f, i) => pill(f, i + offset)).join('');
    return `
    <div class="marquee-wrap">
      <div class="marquee-row row-a">${build(rowA, 0)}${build(rowA, 0)}</div>
      <div class="marquee-row row-b">${build(rowB, 1)}${build(rowB, 1)}</div>
    </div>`;
  }

  function statStripHTML() {
    const blocks = [
      ['30', 'Features shipped'],
      ['4', 'Modules — trips, budget, tools, stats'],
      ['0', 'Backend servers required'],
      ['100%', 'Saved locally, always yours']
    ];
    return `<div class="stat-strip">${blocks.map(([n, l]) => `<div class="stat-block"><span class="stat-num">${n}</span><span class="stat-label">${l}</span></div>`).join('')}</div>`;
  }

  function destinationShowcaseHTML() {
    const trips = Trips.list();
    if (!trips.length) return '';
    const sorted = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
    return `
    <div class="dest-scroll">
      ${sorted.map((t, i) => `
        <a href="#/trips/${t.id}" class="dest-card" style="position:relative;">
          ${t.favorite ? `<span class="deal-ribbon">Best seller</span>` : ''}
          <img loading="lazy" src="https://picsum.photos/seed/${t.id}/480/560" alt="${Trips.esc(t.destination)}">
          <div class="dest-card-overlay">
            <span class="badge badge-${UI.tripStatus(t)}">${UI.tripStatus(t)}</span>
            <h4>${Trips.esc(t.title)}</h4>
            <span class="dest-card-loc">📍 ${Trips.esc(t.destination)}</span>
            <span class="dest-card-price">From ${UI.fmtMoney(t.budget)}</span>
          </div>
        </a>`).join('')}
    </div>`;
  }

  function pinIcon() { return `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/></svg>`; }
  function searchIcon() { return `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>`; }

  function heroSvg() {
    return `<svg viewBox="0 0 420 420" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="var(--coral)" stop-opacity=".22"/>
          <stop offset="100%" stop-color="var(--coral)" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="210" cy="210" r="190" fill="url(#glow)"/>
      <circle cx="210" cy="210" r="150" fill="none" stroke="var(--line)" stroke-width="1.5"/>
      <circle cx="210" cy="210" r="105" fill="none" stroke="var(--line)" stroke-width="1.5" stroke-dasharray="4 6"/>
      <g id="orbit1"><circle cx="210" cy="60" r="6" fill="var(--coral)"/></g>
      <g id="orbit2"><circle cx="360" cy="210" r="5" fill="var(--teal)"/></g>
      <g id="orbit3"><circle cx="210" cy="315" r="4.5" fill="var(--gold)"/></g>
      <path d="M120 260 Q 210 190 300 150" stroke="var(--text-faint)" stroke-width="2" stroke-dasharray="3 7" fill="none"/>
      <g transform="translate(190,180) rotate(35)">
        <path d="M0 0 L34 8 L26 34 L20 22 L0 0 Z" fill="none" stroke="var(--coral)" stroke-width="2.4" stroke-linejoin="round"/>
      </g>
      <style>
        #orbit1{ transform-origin:210px 210px; animation: spin 14s linear infinite; }
        #orbit2{ transform-origin:210px 210px; animation: spin 20s linear infinite reverse; }
        #orbit3{ transform-origin:210px 210px; animation: spin 26s linear infinite; }
        @keyframes spin{ to{ transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce){ #orbit1,#orbit2,#orbit3{ animation:none; } }
      </style>
    </svg>`;
  }
  function planeIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 L14 9 L21 12 L14 12 L12 22 L10 12 L3 12 L10 9 Z"/></svg>`; }
  function walletIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14h2"/></svg>`; }
  function sunIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>`; }

  /* ---------------- Dashboard ---------------- */
  function renderDashboard() {
    const user = Auth.current();
    const trips = Trips.list();
    const upcoming = trips.filter(t => UI.tripStatus(t) === 'upcoming').sort((a, b) => a.startDate.localeCompare(b.startDate));
    const ongoing = trips.filter(t => UI.tripStatus(t) === 'ongoing');
    const expenses = DB.all(DB.KEYS.expenses);
    const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const nextTrip = upcoming[0];

    return `
    <div class="page">
      <div class="page-head">
        <div><span class="eyebrow">My Account</span><h1>Hey${user ? ', ' + Trips.esc(user.name) : ''} — here's where things stand</h1></div>
        <a href="#/trips" class="btn btn-primary">+ Book a holiday</a>
      </div>

      <div class="panel-grid grid-4" style="margin-bottom:26px;">
        <div class="card stat-card"><span class="label">Total bookings</span><span class="num">${trips.length}</span></div>
        <div class="card stat-card"><span class="label">Ongoing now</span><span class="num">${ongoing.length}</span></div>
        <div class="card stat-card"><span class="label">Upcoming</span><span class="num">${upcoming.length}</span></div>
        <div class="card stat-card"><span class="label">Total spent</span><span class="num">${UI.fmtMoney(totalSpent)}</span></div>
      </div>

      ${nextTrip ? `
      <div class="card" style="margin-bottom:26px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
        <div>
          <span class="eyebrow">Up next</span>
          <h3 style="margin-bottom:6px;">${Trips.esc(nextTrip.title)}</h3>
          <p class="subtle">${Trips.esc(nextTrip.destination)} · ${UI.fmtDate(nextTrip.startDate)}</p>
        </div>
        <span class="countdown-chip" style="font-size:1rem;">✈ ${UI.daysUntil(nextTrip.startDate)} days to go</span>
        <a class="btn btn-ghost" href="#/trips/${nextTrip.id}">View package →</a>
      </div>` : ''}

      <div class="page-head" style="margin-bottom:14px;"><h3>Your holidays</h3><a href="#/trips" class="subtle">See all →</a></div>
      ${trips.length ? `<div class="panel-grid grid-3">${trips.slice(0, 3).map(cardMini).join('')}</div>` : `
        <div class="empty-state"><h3>No holidays booked yet</h3><p>Book your first holiday to see it here.</p><a class="btn btn-primary" href="#/trips">+ Book a holiday</a></div>`}
    </div>`;
  }

  function cardMini(t) {
    const status = UI.tripStatus(t);
    return `
    <a href="#/trips/${t.id}" class="trip-card" style="display:flex;">
      <h3 style="padding-right:0;">${Trips.esc(t.title)}</h3>
      <div class="dest">📍 ${Trips.esc(t.destination)}</div>
      <div class="meta-row"><span>${UI.fmtDate(t.startDate)}</span><span class="badge badge-${status}">${status}</span></div>
      <div class="stub-tear"></div>
      <div class="package-price"><span class="from">Package price</span><span class="amt">${UI.fmtMoney(t.budget)}</span></div>
    </a>`;
  }

  function bindDashboard() { /* dashboard is read-only links, nothing extra to bind */ }

  function init() {
    seedIfEmpty();
    UI.initTheme();
    UI.initBurger();
    UI.refreshHeader();
    registerRoutes();
    Router.start();
    DB.hydrate().then(synced => {
      if (synced) {
        UI.refreshHeader();
        rerender();
      }
    });
  }

  return { rerender, init };
})();

window.VoyantaApp = App;
