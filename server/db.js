require('./env');
let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch {
  console.error('This app needs the built-in node:sqlite module, which is available without a flag from Node 22.13 and in Node 24 / 26.');
  console.error('You are running Node ' + process.version + '. Install Node 24 LTS (or 22.13+) from https://nodejs.org and run the command again.');
  process.exit(1);
}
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

// the staff roles list grew, and SQLite cannot alter a CHECK constraint: rebuild the table once
const usersSql = (db.get("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'") || {}).sql || '';
if (!/tour_guide/.test(usersSql)) {
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN');
  try {
    db.exec(`CREATE TABLE users_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin','manager','booking_agent','reception','housekeeping','accountant','tour_guide')),
      job_title TEXT, phone TEXT, perms TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`);
    db.exec('INSERT INTO users_new(id,name,email,password_hash,role,active,created_at) SELECT id,name,email,password_hash,role,active,created_at FROM users');
    db.exec('DROP TABLE users');
    db.exec('ALTER TABLE users_new RENAME TO users');
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  db.exec('PRAGMA foreign_keys = ON');
}
mig('ALTER TABLE users ADD COLUMN job_title TEXT');
mig('ALTER TABLE users ADD COLUMN phone TEXT');
mig('ALTER TABLE users ADD COLUMN perms TEXT');

module.exports = db;
