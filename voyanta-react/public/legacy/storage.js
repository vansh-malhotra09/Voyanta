/* Voyanta data layer: SQLite DBMS API sync with localStorage cache/fallback. */
const DB = (() => {
  const KEYS = {
    user: 'voyanta_user', trips: 'voyanta_trips', expenses: 'voyanta_expenses',
    packing: 'voyanta_packing', todos: 'voyanta_todos', notes: 'voyanta_notes', theme: 'voyanta_theme'
  };

  const ENDPOINTS = {
    [KEYS.trips]: '/api/trips',
    [KEYS.expenses]: '/api/expenses',
    [KEYS.packing]: '/api/packing',
    [KEYS.todos]: '/api/todos',
    [KEYS.notes]: '/api/notes'
  };

  let online = false;
  const apiBase = () => (window.__VOYANTA_API_BASE__ || '').replace(/\/$/, '');

  const keyName = key => (Object.values(KEYS).includes(key) ? key : key);

  function read(key, fallback = null) {
    try {
      const value = localStorage.getItem(keyName(key));
      return value == null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(keyName(key), JSON.stringify(value));
    if (key === KEYS.user && value && value.email) {
      syncFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ name: value.name, email: value.email })
      });
    }
    notifyChange(key);
    return value;
  }

  function all(key) {
    const value = read(key, []);
    return Array.isArray(value) ? value : [];
  }

  function save(key, items) {
    localStorage.setItem(keyName(key), JSON.stringify(items));
    notifyChange(key);
    return items;
  }

  function id() {
    return globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function notifyChange(key) {
    try {
      window.dispatchEvent(new CustomEvent('voyanta:db-changed', { detail: { key, online } }));
    } catch {
      // Ignore in non-browser environments
    }
  }

  async function syncFetch(path, options = {}) {
    try {
      const res = await fetch(`${apiBase()}${path}`, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
      });
      if (!res.ok) return null;
      online = true;
      return await res.json();
    } catch {
      online = false;
      return null;
    }
  }

  function add(key, item) {
    const items = all(key);
    const saved = { ...item, id: item.id || id() };
    items.push(saved);
    save(key, items);

    const endpoint = ENDPOINTS[key];
    if (endpoint) {
      syncFetch(endpoint, { method: 'POST', body: JSON.stringify(saved) }).then(() => notifyChange(key));
    }
    return saved;
  }

  function get(key, itemId) {
    return all(key).find(item => String(item.id) === String(itemId)) || null;
  }

  function update(key, itemId, changes) {
    const items = all(key);
    const index = items.findIndex(item => String(item.id) === String(itemId));
    if (index < 0) return null;
    items[index] = { ...items[index], ...changes };
    save(key, items);

    const endpoint = ENDPOINTS[key];
    if (endpoint) {
      syncFetch(`${endpoint}/${encodeURIComponent(itemId)}`, {
        method: 'PUT',
        body: JSON.stringify(changes)
      }).then(() => notifyChange(key));
    }
    return items[index];
  }

  function remove(key, itemId) {
    const items = all(key);
    const next = items.filter(item => String(item.id) !== String(itemId));
    save(key, next);

    const endpoint = ENDPOINTS[key];
    if (endpoint) {
      syncFetch(`${endpoint}/${encodeURIComponent(itemId)}`, { method: 'DELETE' }).then(() => notifyChange(key));
    }
    return items.length !== next.length;
  }

  async function hydrate() {
    const data = await syncFetch('/api/bootstrap');
    if (!data) return false;
    if (data.user) localStorage.setItem(KEYS.user, JSON.stringify(data.user));
    if (Array.isArray(data.trips)) localStorage.setItem(KEYS.trips, JSON.stringify(data.trips));
    if (Array.isArray(data.expenses)) localStorage.setItem(KEYS.expenses, JSON.stringify(data.expenses));
    if (Array.isArray(data.packing)) localStorage.setItem(KEYS.packing, JSON.stringify(data.packing));
    if (Array.isArray(data.todos)) localStorage.setItem(KEYS.todos, JSON.stringify(data.todos));
    if (Array.isArray(data.notes)) localStorage.setItem(KEYS.notes, JSON.stringify(data.notes));
    notifyChange('bootstrap');
    return true;
  }

  function isOnline() {
    return online;
  }

  return { KEYS, read, write, all, save, add, get, update, remove, hydrate, isOnline };
})();
window.DB = DB;
