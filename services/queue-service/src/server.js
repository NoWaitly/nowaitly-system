const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const db = require('./db');
const { publishEvent } = require('./producer');

const PROTO_PATH = path.join(__dirname, '../../../proto/queue.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const queueProto = grpc.loadPackageDefinition(packageDef).queue;

const service = {

  createTicket: (call, callback) => {
    const { user_id, branch_id, service_type } = call.request;
    db.get(
      'SELECT MAX(number) as max FROM tickets WHERE branch_id = ?',
      [branch_id],
      (err, last) => {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        const number = (last?.max || 0) + 1;
        const ticket = {
          id: uuidv4(),
          user_id,
          branch_id,
          service_type,
          number,
          status: 'waiting',
          created_at: new Date().toISOString(),
          called_at: '',
        };
        db.run(
          'INSERT INTO tickets (id, user_id, branch_id, service_type, number, status, created_at, called_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [ticket.id, ticket.user_id, ticket.branch_id, ticket.service_type, ticket.number, ticket.status, ticket.created_at, ticket.called_at],
          (err) => {
            if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
            publishEvent('ticket.created', {
              ticket_id: ticket.id, user_id, branch_id,
              service_type, number,
            });
            callback(null, { ticket });
          }
        );
      }
    );
  },

  getTicket: (call, callback) => {
    db.get('SELECT * FROM tickets WHERE id = ?', [call.request.ticket_id], (err, t) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (!t) return callback({ code: grpc.status.NOT_FOUND, message: 'Ticket not found' });
      callback(null, { ticket: t });
    });
  },

  getQueue: (call, callback) => {
    db.all(
      "SELECT * FROM tickets WHERE branch_id = ? AND status = 'waiting' ORDER BY number ASC",
      [call.request.branch_id],
      (err, tickets) => {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        callback(null, { tickets });
      }
    );
  },

  callNext: (call, callback) => {
    db.get(
      "SELECT * FROM tickets WHERE branch_id = ? AND status = 'waiting' ORDER BY number ASC LIMIT 1",
      [call.request.branch_id],
      (err, next) => {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        if (!next) return callback({ code: grpc.status.NOT_FOUND, message: 'Queue empty' });
        const called_at = new Date().toISOString();
        db.run("UPDATE tickets SET status = 'called', called_at = ? WHERE id = ?", [called_at, next.id], (err) => {
          if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
          publishEvent('ticket.called', {
            ticket_id: next.id, number: next.number,
            branch_id: next.branch_id, user_id: next.user_id,
          });
          callback(null, { ticket: { ...next, status: 'called', called_at } });
        });
      }
    );
  },

  closeTicket: (call, callback) => {
    db.get('SELECT * FROM tickets WHERE id = ?', [call.request.ticket_id], (err, t) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (!t) return callback({ code: grpc.status.NOT_FOUND, message: 'Ticket not found' });
      db.run("UPDATE tickets SET status = 'served' WHERE id = ?", [t.id], (err) => {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        const wait_time = t.called_at
          ? Math.round((new Date(t.called_at) - new Date(t.created_at)) / 1000)
          : 0;
        publishEvent('ticket.closed', {
          ticket_id: t.id, branch_id: t.branch_id,
          service_type: t.service_type, wait_time,
        });
        callback(null, { success: true });
      });
    });
  },

  deleteTicket: (call, callback) => {
    db.run('DELETE FROM tickets WHERE id = ?', [call.request.ticket_id], function (err) {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (this.changes === 0) return callback({ code: grpc.status.NOT_FOUND, message: 'Ticket not found' });
      callback(null, { success: true });
    });
  },
};

const server = new grpc.Server();
server.addService(queueProto.QueueService.service, service);

server.bindAsync(`0.0.0.0:${process.env.PORT || 50051}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) { console.error('[Queue Service] Error:', err); return; }
  console.log(`[Queue Service] started on port ${port}`);
});
