/**
 * Reads environment configuration safely in both Vite browser builds and Jest/Node tests.
 */
export function getEnv() {
  let viteEnv = {};
  try {
    // eslint-disable-next-line no-new-func
    viteEnv = Function('return typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {}')();
  } catch {
    viteEnv = {};
  }

  return {
    apiBaseUrl: (viteEnv.VITE_API_BASE_URL || '').replace(/\/$/, ''),
    appEnv: viteEnv.VITE_APP_ENV || viteEnv.MODE || (typeof process !== 'undefined' ? process.env.NODE_ENV : 'development') || 'development',
    isProd: Boolean(viteEnv.PROD)
  };
}
