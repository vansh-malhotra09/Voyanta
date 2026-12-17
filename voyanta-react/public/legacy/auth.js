/* Demo authentication only: identity is stored locally, with no server/password security. */
const Auth = (() => {
  function current() { return DB.read(DB.KEYS.user, null); }
  function login(name, email) { const user = { name: String(name || '').trim() || (String(email || '').split('@')[0] || 'Traveler'), email: String(email || '').trim() }; DB.write(DB.KEYS.user, user); return user; }
  function logout() { localStorage.removeItem(DB.KEYS.user); }
  return { current, login, logout };
})();
window.Auth = Auth;

function renderAuthPage() {
  const user = Auth.current();
  return `<div class="page"><div class="auth-wrap"><div class="card auth-card"><span class="eyebrow">Welcome aboard</span><h1>${user ? 'Your Voyanta account' : 'Plan your next escape'}</h1><p class="subtle" style="margin:8px 0 22px;">Demo sign-in for this frontend project. Your profile stays in this browser.</p><form id="authForm"><div class="field"><label for="authName">Your name</label><input id="authName" name="name" autocomplete="name" required value="${user ? escapeHTML(user.name) : ''}" placeholder="e.g. Alex Traveler" /></div><div class="field"><label for="authEmail">Email address</label><input id="authEmail" type="email" name="email" autocomplete="email" required value="${user ? escapeHTML(user.email) : ''}" placeholder="you@example.com" /></div><div class="field"><label for="authPassword">Password (demo only)</label><input id="authPassword" type="password" name="password" autocomplete="current-password" required minlength="1" placeholder="Any password" /></div><button class="btn btn-primary" type="submit" style="width:100%;justify-content:center;margin-top:8px;">${user ? 'Update profile' : 'Sign in / create account'} →</button></form><p class="hint" style="margin-top:16px;">This is a client-side demo. Do not use a real password; no credentials are sent to a server.</p></div></div></div>`;
}
function bindAuthPage() {
  document.getElementById('authForm')?.addEventListener('submit', event => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    Auth.login(data.get('name'), data.get('email'));
    UI.toast('Welcome to Voyanta!'); UI.refreshHeader(); location.hash = '#/dashboard';
  });
}
function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }

function seedIfEmpty() {
  if (DB.read(DB.KEYS.trips, null)?.length) return;
  const today = new Date(); const day = n => { const d = new Date(today); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  DB.save(DB.KEYS.trips, [
    { id: 'trip-jaipur', title: 'Royal Rajasthan Escape', destination: 'India', cities: ['Jaipur', 'Udaipur', 'Jodhpur'], startDate: day(24), endDate: day(30), budget: 42000, notes: 'Palaces, local food and heritage walks.', favorite: true },
    { id: 'trip-bali', title: 'Bali Island Retreat', destination: 'Indonesia', cities: ['Ubud', 'Seminyak', 'Uluwatu'], startDate: day(60), endDate: day(68), budget: 78000, notes: 'Temples, beaches and a relaxed itinerary.', favorite: false },
    { id: 'trip-prague', title: 'Central Europe Discovery', destination: 'Czech Republic & Austria', cities: ['Prague', 'Vienna', 'Salzburg'], startDate: day(-25), endDate: day(-18), budget: 95000, notes: 'Old towns, museums and scenic rail journeys.', favorite: false }
  ]);
  DB.save(DB.KEYS.expenses, [
    { id: 'exp-1', tripId: 'trip-jaipur', amount: 3500, category: 'Stay', date: day(-2), note: 'Demo hotel deposit' },
    { id: 'exp-2', tripId: 'trip-jaipur', amount: 1800, category: 'Transport', date: day(-1), note: 'Train tickets' },
    { id: 'exp-3', tripId: 'trip-prague', amount: 9200, category: 'Activities', date: day(-20), note: 'Museum passes' }
  ]);
  for (const key of [DB.KEYS.packing, DB.KEYS.todos, DB.KEYS.notes]) if (!DB.read(key, null)) DB.save(key, []);
}
window.seedIfEmpty = seedIfEmpty;
window.renderAuthPage = renderAuthPage;
window.bindAuthPage = bindAuthPage;
