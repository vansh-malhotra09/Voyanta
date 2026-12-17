import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDbPath = path.join(__dirname, 'voyanta.db');

let dbInstance = null;

function dayOffset(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Opens (or returns the cached) SQLite database connection, applies schema.sql,
 * and seeds initial demo trips and expenses when the trips table is empty.
 */
export function getDb(dbPath = process.env.DB_PATH || defaultDbPath) {
  if (dbInstance) return dbInstance;

  const resolved = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });

  const db = new DatabaseSync(resolved);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schemaSql);

  seedIfEmpty(db);
  dbInstance = db;
  return dbInstance;
}

function seedIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM trips').get();
  if (row && row.count > 0) return;

  const insertTrip = db.prepare(`
    INSERT INTO trips (id, title, destination, cities_json, start_date, end_date, budget, notes, favorite)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertExpense = db.prepare(`
    INSERT INTO expenses (id, trip_id, amount, category, date, note)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const trips = [
    ['trip-jaipur', 'Royal Rajasthan Escape', 'India', JSON.stringify(['Jaipur', 'Udaipur', 'Jodhpur']), dayOffset(24), dayOffset(30), 42000, 'Palaces, local food and heritage walks.', 1],
    ['trip-bali', 'Bali Island Retreat', 'Indonesia', JSON.stringify(['Ubud', 'Seminyak', 'Uluwatu']), dayOffset(60), dayOffset(68), 78000, 'Temples, beaches and a relaxed itinerary.', 0],
    ['trip-prague', 'Central Europe Discovery', 'Czech Republic & Austria', JSON.stringify(['Prague', 'Vienna', 'Salzburg']), dayOffset(-25), dayOffset(-18), 95000, 'Old towns, museums and scenic rail journeys.', 0]
  ];

  const expenses = [
    ['exp-1', 'trip-jaipur', 3500, 'Stay', dayOffset(-2), 'Demo hotel deposit'],
    ['exp-2', 'trip-jaipur', 1800, 'Transport', dayOffset(-1), 'Train tickets'],
    ['exp-3', 'trip-prague', 9200, 'Activities', dayOffset(-20), 'Museum passes']
  ];

  db.exec('BEGIN');
  try {
    for (const t of trips) insertTrip.run(...t);
    for (const e of expenses) insertExpense.run(...e);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function generateId(prefix = 'id') {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function mapTripRow(row) {
  if (!row) return null;
  let cities = [];
  try {
    cities = JSON.parse(row.cities_json || '[]');
  } catch {
    cities = [];
  }
  return {
    id: row.id,
    title: row.title,
    destination: row.destination,
    cities: Array.isArray(cities) ? cities : [],
    startDate: row.start_date,
    endDate: row.end_date,
    budget: Number(row.budget || 0),
    notes: row.notes || '',
    favorite: Boolean(row.favorite)
  };
}

export function mapExpenseRow(row) {
  return {
    id: row.id,
    tripId: row.trip_id,
    amount: Number(row.amount || 0),
    category: row.category,
    date: row.date,
    note: row.note || ''
  };
}

export function mapChecklistRow(row) {
  return {
    id: row.id,
    tripId: row.trip_id,
    text: row.text,
    done: Boolean(row.done)
  };
}

export function mapNoteRow(row) {
  return {
    id: row.id,
    tripId: row.trip_id,
    text: row.text
  };
}
