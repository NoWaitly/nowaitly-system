const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { getDB } = require('./db');
const { startConsumer } = require('./consumer');
const { sendNotification, getNotification, getUserNotifications } = require('./handlers/notification');

const PROTO_PATH = path.join(__dirname, '../../../proto/notification.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const notificationProto = grpc.loadPackageDefinition(packageDef).notification;

async function main() {
  // 1️⃣ Init RxDB
  await getDB();

  // 2️⃣ Start Kafka Consumer
  await startConsumer();

  // 3️⃣ Start gRPC Server
  const server = new grpc.Server();

  server.addService(notificationProto.NotificationService.service, {
    sendNotification,
    getNotification,
    getUserNotifications,
  });

  server.bindAsync(`0.0.0.0:${process.env.PORT || 50054}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) { console.error('[Notification Service] Error:', err); return; }
    console.log(`[Notification Service] started on port ${port}`);
  });
}

main().catch(console.error);