const { v4: uuidv4 } = require('uuid');
const db = require('../db');

// ── CREATE TICKET ──────────────────────────────────────────
const createTicket = (call, callback) => {
  const { user_id, branch_id, service_type } = call.request;
  const ticket_id = uuidv4();

  // Get the next ticket number for this branch
  db.get(
    `SELECT MAX(number) as max_number FROM tickets WHERE branch_id = ?`,
    [branch_id],
    (err, row) => {
      if (err) return callback({ code: 13, message: err.message });
      const number = (row?.max_number || 0) + 1;

      db.run(
        `INSERT INTO tickets (ticket_id, user_id, branch_id, service_type, number) VALUES (?, ?, ?, ?, ?)`,
        [ticket_id, user_id, branch_id, service_type, number],
        function (err) {
          if (err) return callback({ code: 13, message: err.message });
          db.get(
            `SELECT * FROM tickets WHERE ticket_id = ?`,
            [ticket_id],
            (err, row) => {
              if (err) return callback({ code: 13, message: err.message });
              callback(null, { ticket: row });
            }
          );
        }
      );
    }
  );
};

// ── GET TICKET ─────────────────────────────────────────────
const getTicket = (call, callback) => {
  const { ticket_id } = call.request;

  db.get(
    `SELECT * FROM tickets WHERE ticket_id = ?`,
    [ticket_id],
    (err, row) => {
      if (err) return callback({ code: 13, message: err.message });
      if (!row) return callback({ code: 5, message: 'Ticket not found' });
      callback(null, { ticket: row });
    }
  );
};

// ── GET QUEUE (all tickets in branch) ──────────────────────
const getQueue = (call, callback) => {
  const { branch_id } = call.request;

  db.all(
    `SELECT * FROM tickets WHERE branch_id = ? AND status != 'CLOSED' ORDER BY number ASC`,
    [branch_id],
    (err, rows) => {
      if (err) return callback({ code: 13, message: err.message });
      callback(null, { tickets: rows || [] });
    }
  );
};

// ── CALL NEXT (get next ticket in queue) ──────────────────
const callNext = (call, callback) => {
  const { branch_id } = call.request;

  db.get(
    `SELECT * FROM tickets WHERE branch_id = ? AND status = 'WAITING' ORDER BY number ASC LIMIT 1`,
    [branch_id],
    (err, row) => {
      if (err) return callback({ code: 13, message: err.message });
      if (!row) return callback({ code: 5, message: 'No tickets in queue' });

      // Update ticket status to CALLED and set called_at time
      db.run(
        `UPDATE tickets SET status = 'CALLED', called_at = datetime('now') WHERE ticket_id = ?`,
        [row.ticket_id],
        (err) => {
          if (err) return callback({ code: 13, message: err.message });
          db.get(
            `SELECT * FROM tickets WHERE ticket_id = ?`,
            [row.ticket_id],
            (err, updatedRow) => {
              if (err) return callback({ code: 13, message: err.message });
              callback(null, { ticket: updatedRow });
            }
          );
        }
      );
    }
  );
};

// ── CLOSE TICKET ───────────────────────────────────────────
const closeTicket = (call, callback) => {
  const { ticket_id } = call.request;

  db.run(
    `UPDATE tickets SET status = 'CLOSED' WHERE ticket_id = ?`,
    [ticket_id],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      callback(null, { success: true });
    }
  );
};

// ── DELETE TICKET ──────────────────────────────────────────
const deleteTicket = (call, callback) => {
  const { ticket_id } = call.request;

  db.run(
    `DELETE FROM tickets WHERE ticket_id = ?`,
    [ticket_id],
    function (err) {
      if (err) return callback({ code: 13, message: err.message });
      callback(null, { success: true });
    }
  );
};

module.exports = {
  createTicket,
  getTicket,
  getQueue,
  callNext,
  closeTicket,
  deleteTicket,
};
