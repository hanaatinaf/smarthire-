const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'smarthire.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company TEXT,
    role TEXT,
    job_description TEXT,
    status TEXT DEFAULT 'Applied',
    notes TEXT DEFAULT '',
    ai_analysis TEXT DEFAULT '',
    date_applied TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

module.exports = db;
