const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { startConsumer } = require('./consumer');
const { getTicketStats, getBranchReport, getWaitTime } = require('./handlers/analytics');

const PROTO_PATH = path.join(__dirname, '../../../proto/analytics.proto');

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const analyticsProto = grpc.loadPackageDefinition(packageDef).analytics;

// 🚀 Start Kafka Consumer
startConsumer().catch(err =>
  console.warn('[Kafka Consumer] unavailable:', err.message)
);

// 🚀 Start gRPC Server
const server = new grpc.Server();

server.addService(analyticsProto.AnalyticsService.service, {
  getBranchReport,
  getWaitTime,
  getTicketStats,
});

server.bindAsync(`0.0.0.0:${process.env.PORT || 50053}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) { console.error('[Analytics Service] Error:', err); return; }
  console.log(`📊 Analytics Service started on port ${port}`);
});