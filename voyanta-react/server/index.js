import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import {
  getDb,
  generateId,
  mapTripRow,
  mapExpenseRow,
  mapChecklistRow,
  mapNoteRow
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');

export function createApp(dbPath) {
  const app = express();
  const db = getDb(dbPath);

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'SQLite 3 (node:sqlite)',
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/db/summary', (_req, res) => {
    const countOf = table => db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
    const budgetRow = db.prepare('SELECT COALESCE(SUM(budget), 0) AS total FROM trips').get();
    const spentRow = db.prepare('SELECT COALESCE(SUM(amount), 0) AS total FROM expenses').get();

    res.json({
      engine: 'SQLite 3 (Relational DBMS)',
      foreignKeysEnabled: true,
      tables: {
        users: countOf('users'),
        trips: countOf('trips'),
        expenses: countOf('expenses'),
        packing_items: countOf('packing_items'),
        todos: countOf('todos'),
        notes: countOf('notes')
      },
      aggregates: {
        totalBudget: Number(budgetRow.total || 0),
        totalSpent: Number(spentRow.total || 0)
      }
    });
  });

  app.get('/api/bootstrap', (_req, res) => {
    const userRow = db.prepare('SELECT id, name, email FROM users ORDER BY updated_at DESC LIMIT 1').get();
    const trips = db.prepare('SELECT * FROM trips ORDER BY start_date ASC').all().map(mapTripRow);
    const expenses = db.prepare('SELECT * FROM expenses ORDER BY date DESC').all().map(mapExpenseRow);
    const packing = db.prepare('SELECT * FROM packing_items ORDER BY created_at ASC').all().map(mapChecklistRow);
    const todos = db.prepare('SELECT * FROM todos ORDER BY created_at ASC').all().map(mapChecklistRow);
    const notes = db.prepare('SELECT * FROM notes ORDER BY created_at ASC').all().map(mapNoteRow);

    res.json({
      user: userRow ? { id: userRow.id, name: userRow.name, email: userRow.email } : null,
      trips,
      expenses,
      packing,
      todos,
      notes
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim();
    const name = String(req.body?.name || '').trim() || (email.split('@')[0] || 'Traveler');
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const id = existing ? existing.id : generateId('usr');
    if (existing) {
      db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?").run(name, id);
    } else {
      db.prepare('INSERT INTO users (id, name, email) VALUES (?, ?, ?)').run(id, name, email);
    }

    res.json({ user: { id, name, email } });
  });

  app.get('/api/trips', (_req, res) => {
    const rows = db.prepare('SELECT * FROM trips ORDER BY start_date ASC').all();
    res.json(rows.map(mapTripRow));
  });

  app.post('/api/trips', (req, res) => {
    const b = req.body || {};
    const id = b.id || generateId('trip');
    const title = String(b.title || '').trim();
    if (!title || !b.startDate || !b.endDate) {
      return res.status(400).json({ error: 'title, startDate, and endDate are required' });
    }

    db.prepare(`
      INSERT INTO trips (id, title, destination, cities_json, start_date, end_date, budget, notes, favorite)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      title,
      String(b.destination || ''),
      JSON.stringify(Array.isArray(b.cities) ? b.cities : []),
      String(b.startDate),
      String(b.endDate),
      Number(b.budget || 0),
      String(b.notes || ''),
      b.favorite ? 1 : 0
    );

    const created = db.prepare('SELECT * FROM trips WHERE id = ?').get(id);
    res.status(201).json(mapTripRow(created));
  });

  app.put('/api/trips/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Trip not found' });

    const current = mapTripRow(existing);
    const b = req.body || {};
    const next = {
      title: b.title !== undefined ? String(b.title) : current.title,
      destination: b.destination !== undefined ? String(b.destination) : current.destination,
      cities: b.cities !== undefined ? (Array.isArray(b.cities) ? b.cities : []) : current.cities,
      startDate: b.startDate !== undefined ? String(b.startDate) : current.startDate,
      endDate: b.endDate !== undefined ? String(b.endDate) : current.endDate,
      budget: b.budget !== undefined ? Number(b.budget || 0) : current.budget,
      notes: b.notes !== undefined ? String(b.notes) : current.notes,
      favorite: b.favorite !== undefined ? Boolean(b.favorite) : current.favorite
    };

    db.prepare(`
      UPDATE trips
      SET title = ?, destination = ?, cities_json = ?, start_date = ?, end_date = ?, budget = ?, notes = ?, favorite = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      next.title,
      next.destination,
      JSON.stringify(next.cities),
      next.startDate,
      next.endDate,
      next.budget,
      next.notes,
      next.favorite ? 1 : 0,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
    res.json(mapTripRow(updated));
  });

  app.delete('/api/trips/:id', (req, res) => {
    const info = db.prepare('DELETE FROM trips WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Trip not found' });
    res.json({ deleted: true, id: req.params.id });
  });

  app.get('/api/expenses', (_req, res) => {
    const rows = db.prepare('SELECT * FROM expenses ORDER BY date DESC').all();
    res.json(rows.map(mapExpenseRow));
  });

  app.post('/api/expenses', (req, res) => {
    const b = req.body || {};
    if (!b.tripId || b.amount === undefined || !b.category || !b.date) {
      return res.status(400).json({ error: 'tripId, amount, category, and date are required' });
    }
    const id = b.id || generateId('exp');
    db.prepare(`
      INSERT INTO expenses (id, trip_id, amount, category, date, note)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, String(b.tripId), Number(b.amount), String(b.category), String(b.date), String(b.note || ''));

    const created = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
    res.status(201).json(mapExpenseRow(created));
  });

  app.delete('/api/expenses/:id', (req, res) => {
    const info = db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Expense not found' });
    res.json({ deleted: true, id: req.params.id });
  });

  const registerChecklistRoutes = (routeName, tableName, idPrefix) => {
    app.post(`/api/${routeName}`, (req, res) => {
      const b = req.body || {};
      if (!b.tripId || !b.text) {
        return res.status(400).json({ error: 'tripId and text are required' });
      }
      const id = b.id || generateId(idPrefix);
      db.prepare(`INSERT INTO ${tableName} (id, trip_id, text, done) VALUES (?, ?, ?, ?)`)
        .run(id, String(b.tripId), String(b.text), b.done ? 1 : 0);
      const created = db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(id);
      res.status(201).json(mapChecklistRow(created));
    });

    app.put(`/api/${routeName}/:id`, (req, res) => {
      const existing = db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Item not found' });
      const b = req.body || {};
      const nextText = b.text !== undefined ? String(b.text) : existing.text;
      const nextDone = b.done !== undefined ? (b.done ? 1 : 0) : existing.done;
      db.prepare(`UPDATE ${tableName} SET text = ?, done = ? WHERE id = ?`)
        .run(nextText, nextDone, req.params.id);
      const updated = db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(req.params.id);
      res.json(mapChecklistRow(updated));
    });

    app.delete(`/api/${routeName}/:id`, (req, res) => {
      const info = db.prepare(`DELETE FROM ${tableName} WHERE id = ?`).run(req.params.id);
      if (info.changes === 0) return res.status(404).json({ error: 'Item not found' });
      res.json({ deleted: true, id: req.params.id });
    });
  };

  registerChecklistRoutes('packing', 'packing_items', 'pack');
  registerChecklistRoutes('todos', 'todos', 'todo');

  app.post('/api/notes', (req, res) => {
    const b = req.body || {};
    if (!b.tripId || !b.text) {
      return res.status(400).json({ error: 'tripId and text are required' });
    }
    const id = b.id || generateId('note');
    db.prepare('INSERT INTO notes (id, trip_id, text) VALUES (?, ?, ?)')
      .run(id, String(b.tripId), String(b.text));
    const created = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
    res.status(201).json(mapNoteRow(created));
  });

  app.delete('/api/notes/:id', (req, res) => {
    const info = db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Note not found' });
    res.json({ deleted: true, id: req.params.id });
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Voyanta SQLite DBMS server listening on http://localhost:${port}`);
  });
}
