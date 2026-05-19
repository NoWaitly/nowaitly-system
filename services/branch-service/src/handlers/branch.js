const grpc = require('@grpc/grpc-js');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const createBranch = (call, callback) => {
  const { name, address, city } = call.request;
  const branch = {
    branch_id: uuidv4(),
    name,
    address,
    city,
    status: 'OPEN',
  };
  db.run(
    'INSERT INTO branches (branch_id, name, address, city, status) VALUES (?, ?, ?, ?, ?)',
    [branch.branch_id, branch.name, branch.address, branch.city, branch.status],
    function (err) {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      callback(null, { branch });
    }
  );
};

const getBranch = (call, callback) => {
  db.get('SELECT * FROM branches WHERE branch_id = ?', [call.request.branch_id], (err, b) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (!b) return callback({ code: grpc.status.NOT_FOUND, message: 'Agence non trouvée' });
    callback(null, { branch: b });
  });
};

const getAllBranches = (call, callback) => {
  db.all('SELECT * FROM branches', (err, branches) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    callback(null, { branches });
  });
};

const updateBranch = (call, callback) => {
  const { branch_id, name, address, status } = call.request;
  db.run(
    'UPDATE branches SET name = ?, address = ?, status = ? WHERE branch_id = ?',
    [name, address, status, branch_id],
    function (err) {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (this.changes === 0) return callback({ code: grpc.status.NOT_FOUND, message: 'Agence non trouvée' });
      db.get('SELECT * FROM branches WHERE branch_id = ?', [branch_id], (err, b) => {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        callback(null, { branch: b });
      });
    }
  );
};

const deleteBranch = (call, callback) => {
  db.run('DELETE FROM branches WHERE branch_id = ?', [call.request.branch_id], function (err) {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (this.changes === 0) return callback({ code: grpc.status.NOT_FOUND, message: 'Agence non trouvée' });
    callback(null, { success: true });
  });
};

const createCounter = (call, callback) => {
  const { branch_id, agent_name, service_type } = call.request;
  db.get('SELECT * FROM branches WHERE branch_id = ?', [branch_id], (err, branch) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (!branch) return callback({ code: grpc.status.NOT_FOUND, message: 'Agence non trouvée' });
    const counter = {
      counter_id: uuidv4(),
      branch_id,
      agent_name,
      service_type,
      status: 'INACTIVE',
    };
    db.run(
      'INSERT INTO counters (counter_id, branch_id, agent_name, service_type, status) VALUES (?, ?, ?, ?, ?)',
      [counter.counter_id, counter.branch_id, counter.agent_name, counter.service_type, counter.status],
      function (err) {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        callback(null, { counter });
      }
    );
  });
};

const getBranchCounters = (call, callback) => {
  db.all('SELECT * FROM counters WHERE branch_id = ?', [call.request.branch_id], (err, counters) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    callback(null, { counters });
  });
};

const updateCounterStatus = (call, callback) => {
  const { counter_id, status } = call.request;
  db.run('UPDATE counters SET status = ? WHERE counter_id = ?', [status, counter_id], function (err) {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (this.changes === 0) return callback({ code: grpc.status.NOT_FOUND, message: 'Guichet non trouvé' });
    db.get('SELECT * FROM counters WHERE counter_id = ?', [counter_id], (err, c) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      callback(null, { counter: c });
    });
  });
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