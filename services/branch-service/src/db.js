const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 📁 Database path
const DB_PATH = path.join(__dirname, '../branches.db');

// 🔌 Open connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ SQLite connection error:', err.message);
  } else {
    console.log('✅ SQLite connected !');
  }
});

// 🔐 ENABLE foreign keys (IMPORTANT for SQLite)
db.run("PRAGMA foreign_keys = ON");

// 📋 Create tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS branches (
      branch_id TEXT PRIMARY KEY,
      name      TEXT NOT NULL,
      address   TEXT NOT NULL,
      city      TEXT NOT NULL,
      status    TEXT DEFAULT 'OPEN'
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS counters (
      counter_id   TEXT PRIMARY KEY,
      branch_id    TEXT NOT NULL,
      agent_name   TEXT NOT NULL,
      service_type TEXT NOT NULL,
      status       TEXT DEFAULT 'INACTIVE',
      FOREIGN KEY (branch_id) REFERENCES branches(branch_id)
    )
  `, () => {
    // Insert seed data if no branches exist
    db.get('SELECT COUNT(*) as c FROM branches', (err, row) => {
      if (err || row.c > 0) return;
      db.serialize(() => {
        db.run('INSERT INTO branches (branch_id, name, address, city, status) VALUES (?, ?, ?, ?, ?)',
          ['b1', 'Banque Centrale', 'Avenue Habib Bourguiba', 'Tunis', 'OPEN']);
        db.run('INSERT INTO branches (branch_id, name, address, city, status) VALUES (?, ?, ?, ?, ?)',
          ['b2', 'Hôpital Nicolle', 'Boulevard du 9 Avril', 'Tunis', 'OPEN']);
        db.run('INSERT INTO branches (branch_id, name, address, city, status) VALUES (?, ?, ?, ?, ?)',
          ['b3', 'Commune La Marsa', 'Rue de la République', 'La Marsa', 'OPEN']);
      });
      console.log('[Branch DB] 3 branches inserted');
    });
  });

  console.log('✅ Tables created !');
});

module.exports = db;