const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 📁 Chemin de la base de données
const DB_PATH = path.join(__dirname, '../../database.sqlite');

// 🔌 Ouvrir la connexion
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ Erreur connexion SQLite:', err.message);
  } else {
    console.log('✅ SQLite connecté !');
  }
});

// 🔐 ACTIVER les foreign keys (IMPORTANT pour SQLite)
db.run("PRAGMA foreign_keys = ON");

// 📋 Créer les tables
db.serialize(() => {

  // Table branches
  db.run(`
    CREATE TABLE IF NOT EXISTS branches (
      branch_id   TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      address     TEXT NOT NULL,
      city        TEXT NOT NULL,
      status      TEXT DEFAULT 'OPEN',
      created_at  TEXT DEFAULT (datetime('now'))
    )
  `);

  // Table counters (guichets)
  db.run(`
    CREATE TABLE IF NOT EXISTS counters (
      counter_id    TEXT PRIMARY KEY,
      branch_id     TEXT NOT NULL,
      agent_name    TEXT NOT NULL,
      service_type  TEXT NOT NULL,
      status        TEXT DEFAULT 'INACTIVE',
      FOREIGN KEY (branch_id) REFERENCES branches(branch_id)
    )
  `);

  console.log('✅ Tables créées !');
});

module.exports = db;