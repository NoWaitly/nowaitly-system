const { v4: uuidv4 } = require('uuid');
const db = require('../db');

// ── CREATE BRANCH ──────────────────────────────────────────
const createBranch = (call, callback) => {
  const { name, address, city } = call.request;
  const branch_id = uuidv4();

  db.run(
    `INSERT INTO branches (branch_id, name, address, city) VALUES (?, ?, ?, ?)`,
    [branch_id, name, address, city],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      db.get(
        `SELECT * FROM branches WHERE branch_id = ?`,
        [branch_id],
        (err, row) => {
          if (err) return callback({ code: 13, message: err.message });
          callback(null, { branch: row });
        }
      );
    }
  );
};

// ── GET BRANCH ─────────────────────────────────────────────
const getBranch = (call, callback) => {
  const { branch_id } = call.request;

  db.get(
    `SELECT * FROM branches WHERE branch_id = ?`,
    [branch_id],
    (err, row) => {
      if (err) return callback({ code: 13, message: err.message });
      if (!row) return callback({ code: 5, message: 'Branch not found' });
      callback(null, { branch: row });
    }
  );
};

// ── GET ALL BRANCHES ───────────────────────────────────────
const getAllBranches = (call, callback) => {
  db.all(
    `SELECT * FROM branches`,
    [],
    (err, rows) => {
      if (err) return callback({ code: 13, message: err.message });
      callback(null, { branches: rows });
    }
  );
};

// ── UPDATE BRANCH ──────────────────────────────────────────
const updateBranch = (call, callback) => {
  const { branch_id, name, address, status } = call.request;

  db.run(
    `UPDATE branches SET name = ?, address = ?, status = ? WHERE branch_id = ?`,
    [name, address, status, branch_id],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      db.get(
        `SELECT * FROM branches WHERE branch_id = ?`,
        [branch_id],
        (err, row) => {
          if (err) return callback({ code: 13, message: err.message });
          callback(null, { branch: row });
        }
      );
    }
  );
};

// ── DELETE BRANCH ──────────────────────────────────────────
const deleteBranch = (call, callback) => {
  const { branch_id } = call.request;

  db.run(
    `DELETE FROM branches WHERE branch_id = ?`,
    [branch_id],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      callback(null, { success: true, message: 'Branch deleted successfully' });
    }
  );
};

// ── CREATE COUNTER ─────────────────────────────────────────
const createCounter = (call, callback) => {
  const { branch_id, agent_name, service_type } = call.request;
  const counter_id = uuidv4();

  db.run(
    `INSERT INTO counters (counter_id, branch_id, agent_name, service_type) VALUES (?, ?, ?, ?)`,
    [counter_id, branch_id, agent_name, service_type],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      db.get(
        `SELECT * FROM counters WHERE counter_id = ?`,
        [counter_id],
        (err, row) => {
          if (err) return callback({ code: 13, message: err.message });
          callback(null, { counter: row });
        }
      );
    }
  );
};

// ── GET BRANCH COUNTERS ────────────────────────────────────
const getBranchCounters = (call, callback) => {
  const { branch_id } = call.request;

  db.all(
    `SELECT * FROM counters WHERE branch_id = ?`,
    [branch_id],
    (err, rows) => {
      if (err) return callback({ code: 13, message: err.message });
      callback(null, { counters: rows });
    }
  );
};

// ── UPDATE COUNTER STATUS ──────────────────────────────────
const updateCounterStatus = (call, callback) => {
  const { counter_id, status } = call.request;

  db.run(
    `UPDATE counters SET status = ? WHERE counter_id = ?`,
    [status, counter_id],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      db.get(
        `SELECT * FROM counters WHERE counter_id = ?`,
        [counter_id],
        (err, row) => {
          if (err) return callback({ code: 13, message: err.message });
          callback(null, { counter: row });
        }
      );
    }
  );
};

module.exports = {
  createBranch,
  getBranch,
  getAllBranches,
  updateBranch,
  deleteBranch,
  createCounter,
  getBranchCounters,
  updateCounterStatus,
};