const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const file = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'app.db');
fs.mkdirSync(path.dirname(file), { recursive: true });
const db = new DatabaseSync(file);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
// additive migrations for existing databases (SQLite has no IF NOT EXISTS for columns)
const mig = (sql) => { try { db.exec(sql); } catch { } };
mig("ALTER TABLE bookings ADD COLUMN meal_plan TEXT NOT NULL DEFAULT 'RO'");
mig('ALTER TABLE bookings ADD COLUMN checked_in_at TEXT');
mig('ALTER TABLE bookings ADD COLUMN checked_out_at TEXT');
mig('ALTER TABLE customers ADD COLUMN id_number TEXT');
mig('ALTER TABLE customers ADD COLUMN vip INTEGER NOT NULL DEFAULT 0');
mig("ALTER TABLE room_types ADD COLUMN hk_status TEXT NOT NULL DEFAULT 'clean'");
mig('ALTER TABLE customers ADD COLUMN password_hash TEXT');

// helpers
db.all = (sql, ...p) => db.prepare(sql).all(...p);
db.get = (sql, ...p) => db.prepare(sql).get(...p);
db.run = (sql, ...p) => db.prepare(sql).run(...p);
db.tx = (fn) => {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
};
module.exports = db;
