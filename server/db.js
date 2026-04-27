const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'remedify.sqlite');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    phone TEXT DEFAULT ''
  );

  INSERT OR IGNORE INTO profile (id, phone) VALUES (1, '');

  CREATE TABLE IF NOT EXISTS medicines (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    dose TEXT DEFAULT '',
    times_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS fired (
    key TEXT PRIMARY KEY,
    fired_at INTEGER NOT NULL
  );
`);

module.exports = { db };

