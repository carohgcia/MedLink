// src/db/database.js
// Capa de persistencia con SQLite (módulo incluido en Node).

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'medlink.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS records (
    record_id TEXT PRIMARY KEY,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS normalization_cache (
    cache_key TEXT PRIMARY KEY,
    result TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

const q = {
  savePatient: db.prepare('INSERT OR REPLACE INTO patients (id, data) VALUES (?, ?)'),
  saveRecord: db.prepare('INSERT OR REPLACE INTO records (record_id, data) VALUES (?, ?)'),
  saveMatch: db.prepare('INSERT OR REPLACE INTO matches (id, status, data) VALUES (?, ?, ?)'),
  loadPatients: db.prepare('SELECT data FROM patients ORDER BY id'),
  loadRecords: db.prepare('SELECT data FROM records'),
  loadMatches: db.prepare('SELECT data FROM matches'),
  getCache: db.prepare('SELECT result FROM normalization_cache WHERE cache_key = ?'),
  setCache: db.prepare('INSERT OR REPLACE INTO normalization_cache (cache_key, result, created_at) VALUES (?, ?, ?)'),
};

// El Set (recordIds) no se puede guardar como JSON: se reconstruye al cargar
function savePatient(p) {
  const { recordIds, ...plain } = p;
  q.savePatient.run(p.id, JSON.stringify(plain));
}
function saveRecord(r) {
  q.saveRecord.run(r.recordId, JSON.stringify(r));
}
function saveMatch(m) {
  q.saveMatch.run(m.id, m.status, JSON.stringify(m));
}

const loadPatients = () => q.loadPatients.all().map((row) => JSON.parse(row.data));
const loadRecords = () => q.loadRecords.all().map((row) => JSON.parse(row.data));
const loadMatches = () => q.loadMatches.all().map((row) => JSON.parse(row.data));

function getCached(key) {
  const row = q.getCache.get(key);
  return row ? JSON.parse(row.result) : null;
}
function setCached(key, value) {
  q.setCache.run(key, JSON.stringify(value), new Date().toISOString());
}

module.exports = {
  savePatient, saveRecord, saveMatch,
  loadPatients, loadRecords, loadMatches,
  getCached, setCached,
};

