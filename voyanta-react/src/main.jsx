import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { getEnv } from './config/env.js';
import './style.css';

// Code-split the React Dashboard & DBMS Analytics suite into a separate lazy chunk
const DashboardSuite = lazy(() => import('./components/dashboard/DashboardSuite.jsx'));

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" width="26" height="26">
        <path
          d="M4 22 L34 8 L26 34 L20 22 L4 22 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="22" r="1.6" fill="currentColor" />
      </svg>
    </span>
  );
}

export function AppShell() {
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : '#/'));

  useEffect(() => {
    const { apiBaseUrl } = getEnv();
    window.__VOYANTA_API_BASE__ = apiBaseUrl;

    if (window.VoyantaApp && !window.__voyantaStarted) {
      window.__voyantaStarted = true;
      window.VoyantaApp.init();
    }

    const onHashChange = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showReactDashboard = hash.startsWith('#/dashboard') || hash.startsWith('#/stats');

  return (
    <ErrorBoundary>
      <header className="topbar" id="topbar">
        <a href="#/" className="brand">
          <BrandMark /> Voyanta <span className="brand-suffix">Holidays</span>
        </a>
        <nav className="main-nav" id="mainNav" aria-label="Main navigation">
          <a href="#/dashboard" data-route="dashboard">My Account</a>
          <a href="#/trips" data-route="trips">Holidays</a>
          <a href="#/budget" data-route="budget">Budget &amp; Payments</a>
          <a href="#/tools" data-route="tools">Travel Services</a>
          <a href="#/stats" data-route="stats">Insights</a>
        </nav>
        <div className="topbar-actions">
          <button
            className="icon-btn"
            id="themeToggle"
            title="Toggle dark / light"
            aria-label="Toggle theme"
          >
            <svg
              id="themeIcon"
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
            </svg>
          </button>
          <span className="user-chip" id="userChip" hidden>
            <span className="user-dot" />
            <span id="userChipName">Traveler</span>
          </span>
          <button className="btn btn-ghost" id="authNavBtn">Log in</button>
        </div>
        <button className="icon-btn nav-burger" id="navBurger" aria-label="Menu">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>
      </header>

      <main id="app" tabIndex={-1} />

      {showReactDashboard ? (
        <section className="page" style={{ paddingTop: 0 }} aria-label="React Dashboard and DBMS Suite">
          <Suspense fallback={<div className="card">Loading React Dashboard &amp; DBMS Analytics…</div>}>
            <DashboardSuite />
          </Suspense>
        </section>
      ) : null}

      <footer className="site-footer">
        <div>
          <strong>Voyanta Holidays</strong> — React · Vite · Express · SQLite 3 DBMS · Jest &amp; React Testing Library.
        </div>
        <div className="footer-links">
          <a href="/README.md" target="_blank" rel="noopener noreferrer">Project README</a>
        </div>
      </footer>
      <div id="toastHost" className="toast-host" aria-live="polite" />
    </ErrorBoundary>
  );
}

const rootEl = typeof document !== 'undefined' ? document.getElementById('root') : null;
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <AppShell />
    </React.StrictMode>
  );
}
