const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

// ─────────────────────────────────────────
// PROTO LOADING
// ─────────────────────────────────────────

const protoDir = path.join(__dirname, '../../proto');

const loadProto = (filename) => {
  const packageDefinition = protoLoader.loadSync(
    path.join(protoDir, filename),
    {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
    }
  );
  return packageDefinition;
};

// ─────────────────────────────────────────
// CREATE gRPC CLIENTS
// ─────────────────────────────────────────

const createClients = () => {
  try {
    // Load all proto files
    const userProto = protoLoader.loadSync(path.join(protoDir, 'user.proto'), {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
    });

    const queueProto = protoLoader.loadSync(path.join(protoDir, 'queue.proto'), {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
    });

    const branchProto = protoLoader.loadSync(path.join(protoDir, 'branch.proto'), {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
    });

    const notificationProto = protoLoader.loadSync(
      path.join(protoDir, 'notification.proto'),
      {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      }
    );

    const analyticsProto = protoLoader.loadSync(
      path.join(protoDir, 'analytics.proto'),
      {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      }
    );

    // Load proto definitions
    const userDef = grpc.loadPackageDefinition(userProto);
    const queueDef = grpc.loadPackageDefinition(queueProto);
    const branchDef = grpc.loadPackageDefinition(branchProto);
    const notificationDef = grpc.loadPackageDefinition(notificationProto);
    const analyticsDef = grpc.loadPackageDefinition(analyticsProto);

    // Create credentials (use insecure for development)
    const credentials = grpc.credentials.createInsecure();

    // Create service clients
    const userClient = new userDef.user.UserService(
      `${process.env.USER_SERVICE_HOST || 'localhost'}:${process.env.USER_SERVICE_PORT || 50052}`,
      credentials
    );

    const queueClient = new queueDef.queue.QueueService(
      `${process.env.QUEUE_SERVICE_HOST || 'localhost'}:${process.env.QUEUE_SERVICE_PORT || 50051}`,
      credentials
    );

    const branchClient = new branchDef.branch.BranchService(
      `${process.env.BRANCH_SERVICE_HOST || 'localhost'}:${process.env.BRANCH_SERVICE_PORT || 50055}`,
      credentials
    );

    const notificationClient = new notificationDef.notification.NotificationService(
      `${process.env.NOTIFICATION_SERVICE_HOST || 'localhost'}:${process.env.NOTIFICATION_SERVICE_PORT || 50054}`,
      credentials
    );

    const analyticsClient = new analyticsDef.analytics.AnalyticsService(
      `${process.env.ANALYTICS_SERVICE_HOST || 'localhost'}:${process.env.ANALYTICS_SERVICE_PORT || 50053}`,
      credentials
    );

    console.log('[Config] All gRPC clients initialized successfully');

    return {
      userClient,
      queueClient,
      branchClient,
      notificationClient,
      analyticsClient,
    };
  } catch (error) {
    console.error('[Config] Error initializing gRPC clients:', error);
    throw error;
  }
};

module.exports = {
  createClients,
  loadProto,
};
