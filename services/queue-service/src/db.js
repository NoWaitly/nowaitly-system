const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 📁 Database path
const DB_PATH = path.join(__dirname, '../queues.db');

// 🔌 Open connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ SQLite connection error:', err.message);
  } else {
    console.log('✅ SQLite connected !');
  }
});

// 📋 Create tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS tickets (
      id           TEXT PRIMARY KEY,
      user_id      TEXT NOT NULL,
      branch_id    TEXT NOT NULL,
      service_type TEXT NOT NULL,
      number       INTEGER NOT NULL,
      status       TEXT DEFAULT 'waiting',
      created_at   TEXT NOT NULL,
      called_at    TEXT DEFAULT '',
      closed_at TEXT DEFAULT ''
    )
  `);

  console.log('✅ Tables created !');
});

module.exports = db;

