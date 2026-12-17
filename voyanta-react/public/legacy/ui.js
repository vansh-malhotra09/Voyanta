/* ==========================================================================
   ui.js — shared UI chrome: theme, toasts, modal, header state, nav.
   ========================================================================== */

const UI = (() => {

  function toast(msg, isError = false) {
    const host = document.getElementById('toastHost');
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' error' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function initTheme() {
    const saved = DB.read(DB.KEYS.theme, 'light');
    document.body.setAttribute('data-theme', saved);
    document.getElementById('themeToggle').addEventListener('click', () => {
      const next = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.body.setAttribute('data-theme', next);
      DB.write(DB.KEYS.theme, next);
    });
  }

  function refreshHeader() {
    const user = Auth.current();
    const chip = document.getElementById('userChip');
    const chipName = document.getElementById('userChipName');
    const authBtn = document.getElementById('authNavBtn');
    if (user) {
      chip.hidden = false;
      chipName.textContent = user.name;
      authBtn.textContent = 'Log out';
      authBtn.onclick = () => { Auth.logout(); toast('Logged out'); refreshHeader(); location.hash = '#/'; };
    } else {
      chip.hidden = true;
      authBtn.textContent = 'Log in';
      authBtn.onclick = () => { location.hash = '#/auth'; };
    }
  }

  function setActiveNav(route) {
    document.querySelectorAll('.main-nav a').forEach(a => {
      a.classList.toggle('active', a.dataset.route === route);
    });
    document.getElementById('mainNav').classList.remove('open');
  }

  function initBurger() {
    document.getElementById('navBurger').addEventListener('click', () => {
      document.getElementById('mainNav').classList.toggle('open');
    });
  }

  function openModal(innerHTML) {
    closeModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'activeModal';
    backdrop.innerHTML = `<div class="modal">${innerHTML}</div>`;
    backdrop.addEventListener('click', e => { if (e.target === backdrop) closeModal(); });
    document.body.appendChild(backdrop);
    document.addEventListener('keydown', escCloser);
    return backdrop;
  }

  function escCloser(e) { if (e.key === 'Escape') closeModal(); }

  function closeModal() {
    const m = document.getElementById('activeModal');
    if (m) m.remove();
    document.removeEventListener('keydown', escCloser);
  }

  function icons() {
    if (window.lucide) window.lucide.createIcons();
  }

  function fmtMoney(n) {
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function tripStatus(trip) {
    const today = new Date().toISOString().slice(0, 10);
    if (trip.endDate < today) return 'completed';
    if (trip.startDate > today) return 'upcoming';
    return 'ongoing';
  }

  function daysUntil(dateIso) {
    const ms = new Date(dateIso + 'T00:00:00') - new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00');
    return Math.round(ms / 86400000);
  }

  return { toast, initTheme, refreshHeader, setActiveNav, initBurger, openModal, closeModal, icons, fmtMoney, fmtDate, tripStatus, daysUntil };
})();
