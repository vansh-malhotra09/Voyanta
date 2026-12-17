import { getEnv } from '../config/env.js';

/**
 * Lightweight REST client for the Voyanta SQLite DBMS backend.
 * Falls back gracefully when the backend is offline (e.g. static-only hosting).
 */
export async function fetchDbSummary(fetchImpl = globalThis.fetch) {
  const { apiBaseUrl } = getEnv();
  if (typeof fetchImpl !== 'function') return null;

  try {
    const res = await fetchImpl(`${apiBaseUrl}/api/db/summary`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchBootstrapData(fetchImpl = globalThis.fetch) {
  const { apiBaseUrl } = getEnv();
  if (typeof fetchImpl !== 'function') return null;

  try {
    const res = await fetchImpl(`${apiBaseUrl}/api/bootstrap`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
