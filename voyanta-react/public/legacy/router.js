/* ==========================================================================
   router.js — tiny hash router
   ========================================================================== */

const Router = (() => {
  const routes = [];

  function on(pattern, handler) {
    // pattern like '/trips/:id' -> regex
    const paramNames = [];
    const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, m => { paramNames.push(m.slice(1)); return '([^/]+)'; }) + '$');
    routes.push({ regex, paramNames, handler, pattern });
  }

  function resolve() {
    const hash = location.hash.replace(/^#/, '') || '/';
    for (const r of routes) {
      const m = hash.match(r.regex);
      if (m) {
        const params = {};
        r.paramNames.forEach((n, i) => params[n] = decodeURIComponent(m[i + 1]));
        return r.handler(params);
      }
    }
    routes.find(r => r.pattern === '/404')?.handler({});
  }

  function start() {
    window.addEventListener('hashchange', resolve);
    resolve();
  }

  return { on, resolve, start };
})();
