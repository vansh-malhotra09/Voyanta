# Voyanta Holidays — Full-Stack React + SQLite DBMS

A React/Vite travel-planning web application upgraded with a **SQLite 3 Relational DBMS** (Express REST API) and aligned with production React engineering practices: Jest & React Testing Library tests, memoization, lazy loading / code splitting, environment configuration, and Vercel/Netlify deployment configs.

## Run locally (Frontend + SQLite DBMS)

1. Install Node.js 22.5+ (or Node 24+, which includes built-in `node:sqlite`).
2. Install dependencies:

   ```bash
   npm install
   ```

3. Run both the Express SQLite DBMS API (`http://localhost:3001`) and Vite dev server (`http://localhost:5173`):

   ```bash
   npm run dev:full
   ```

4. Run the Jest + React Testing Library test suite:

   ```bash
   npm test
   ```

5. Build and run in production mode:

   ```bash
   npm run build
   npm start
   ```

## DBMS Architecture (`server/`)

- `server/schema.sql` — Normalized SQLite 3 schema with 6 relational tables (`users`, `trips`, `expenses`, `packing_items`, `todos`, `notes`), `PRIMARY KEY`s, `FOREIGN KEY ... ON DELETE CASCADE`, `CHECK` constraints, and indexes.
- `server/db.js` — SQLite connection manager (`node:sqlite` `DatabaseSync` with `PRAGMA foreign_keys = ON` and WAL mode) + automatic initial seeding.
- `server/index.js` — Express REST API (`/api/health`, `/api/db/summary`, `/api/bootstrap`, `/api/auth/login`, `/api/trips`, `/api/expenses`, `/api/packing`, `/api/todos`, `/api/notes`).
- `public/legacy/storage.js` — Hydrates from `/api/bootstrap` and syncs CRUD mutations to SQLite while keeping `localStorage` as an offline cache/fallback.

## Syllabus Alignment (Lectures 73–90)

- **Testing (Jest & React Testing Library)**:
  - Unit tests: `src/utils/tripMetrics.test.js`, `src/services/dbClient.test.js`
  - UI tests: `src/components/dashboard/KpiCard.test.jsx`, `src/components/dashboard/DbmsStatusPanel.test.jsx`
  - Integration tests: `src/components/dashboard/DashboardSuite.integration.test.jsx`
- **Performance Optimization & Re-render Control**:
  - `React.lazy()` + `<Suspense>` code splitting for `DashboardSuite` in `src/main.jsx`.
  - `React.memo` (`KpiCard`, `TripStatusFilter`, `DbmsStatusPanel`), `useMemo`, and `useCallback` in `src/components/dashboard/DashboardSuite.jsx`.
- **Production Best Practices & Deployment**:
  - `ErrorBoundary` (`src/components/ErrorBoundary.jsx`), environment variable config (`src/config/env.js`, `.env.example`), and deployment configs (`vercel.json`, `netlify.toml`).
