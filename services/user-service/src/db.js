const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 📁 Database path
const DB_PATH = path.join(__dirname, '../users.db');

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
    CREATE TABLE IF NOT EXISTS users (
      user_id    TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      email      TEXT UNIQUE NOT NULL,
      phone      TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT

    )
  `);

  console.log('✅ Tables created !');
});

module.exports = db;
