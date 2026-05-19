const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const { Kafka } = require('kafkajs');
const db = require('./db');

const PROTO_PATH = path.join(__dirname, '../../../proto/user.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const userProto = grpc.loadPackageDefinition(packageDef).user;

// Kafka producer
const kafka = new Kafka({ clientId: 'user-service', brokers: ['localhost:9092'] });
const producer = kafka.producer();
let kafkaReady = false;

async function publishEvent(topic, data) {
  try {
    if (!kafkaReady) { await producer.connect(); kafkaReady = true; }
    await producer.send({ topic, messages: [{ value: JSON.stringify(data) }] });
    console.log(`[Kafka] published on "${topic}":`, data);
  } catch (err) {
    console.warn(`[Kafka] unavailable: ${err.message}`);
  }
}

const service = {

  registerUser: (call, callback) => {
    const { name, email, phone } = call.request;
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, existing) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (existing) return callback({ code: grpc.status.ALREADY_EXISTS, message: 'Email already used' });
      const user = {
        user_id: uuidv4(),
        name,
        email,
        phone,
        created_at: new Date().toISOString(),
      };
      db.run(
        'INSERT INTO users (user_id, name, email, phone, created_at) VALUES (?, ?, ?, ?, ?)',
        [user.user_id, user.name, user.email, user.phone, user.created_at],
        (err) => {
          if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
          publishEvent('user.registered', { user_id: user.user_id, name, email });
          callback(null, { user });
        }
      );
    });
  },

  getUser: (call, callback) => {
    db.get('SELECT * FROM users WHERE user_id = ?', [call.request.user_id], (err, u) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (!u) return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
      callback(null, { user: u });
    });
  },

  getAllUsers: (call, callback) => {
    db.all('SELECT * FROM users', (err, users) => {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      callback(null, { users });
    });
  },

  updateUser: (call, callback) => {
    const { user_id, name, email, phone } = call.request;
    db.run(
      'UPDATE users SET name = ?, email = ?, phone = ? WHERE user_id = ?',
      [name, email, phone, user_id],
      function (err) {
        if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
        if (this.changes === 0) return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
        db.get('SELECT * FROM users WHERE user_id = ?', [user_id], (err, u) => {
          if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
          callback(null, { user: u });
        });
      }
    );
  },

  deleteUser: (call, callback) => {
    db.run('DELETE FROM users WHERE user_id = ?', [call.request.user_id], function (err) {
      if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
      if (this.changes === 0) return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
      callback(null, { success: true });
    });
  },


  // Ajoute ça dans le service object
  getUserByEmail: (call, callback) => {
  db.get('SELECT * FROM users WHERE email = ?', [call.request.email], (err, u) => {
    if (err) return callback({ code: grpc.status.INTERNAL, message: err.message });
    if (!u) return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
    callback(null, { user: u });
  });
},

};



const server = new grpc.Server();
server.addService(userProto.UserService.service, service);

server.bindAsync(`0.0.0.0:${process.env.PORT || 50052}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) { console.error('[User Service] Error:', err); return; }
  console.log(`[User Service] started on port ${port}`);
});
