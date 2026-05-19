const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const { ApolloServerPluginLandingPageLocalDefault } = require('@apollo/server/plugin/landingPage/default');

const { createClients } = require('./config');
const typeDefs = require('./schema');
const createResolvers = require('./resolvers');
const {
  loggingMiddleware,
  corsOptions,
  healthCheckMiddleware,
  errorHandler,
} = require('./middleware');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 3000;
const HOST = process.env.API_GATEWAY_HOST || '0.0.0.0';

// ─────────────────────────────────────────
// INITIALIZE gRPC CLIENTS
// ─────────────────────────────────────────
console.log('[API Gateway] Initializing gRPC clients...');
const clients = createClients();

// ─────────────────────────────────────────
// MIDDLEWARE SETUP
// ─────────────────────────────────────────
app.use(loggingMiddleware);
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(healthCheckMiddleware);

// ─────────────────────────────────────────
// REST API ENDPOINTS
// ─────────────────────────────────────────

/**
 * Health Check Endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
  });
});

/**
 * API Info Endpoint
 */
app.get('/api/info', (req, res) => {
  res.json({
    name: 'NoWaitly API Gateway',
    version: '1.0.0',
    description: 'GraphQL API Gateway for NoWaitly microservices',
    endpoints: {
      graphql: '/graphql',
      health: '/api/health',
      info: '/api/info',
    },
    services: {
      user_service: `${process.env.USER_SERVICE_HOST || 'localhost'}:${process.env.USER_SERVICE_PORT || 50052}`,
      queue_service: `${process.env.QUEUE_SERVICE_HOST || 'localhost'}:${process.env.QUEUE_SERVICE_PORT || 50051}`,
      branch_service: `${process.env.BRANCH_SERVICE_HOST || 'localhost'}:${process.env.BRANCH_SERVICE_PORT || 50055}`,
      notification_service: `${process.env.NOTIFICATION_SERVICE_HOST || 'localhost'}:${process.env.NOTIFICATION_SERVICE_PORT || 50054}`,
      analytics_service: `${process.env.ANALYTICS_SERVICE_HOST || 'localhost'}:${process.env.ANALYTICS_SERVICE_PORT || 50053}`,
    },
  });
});

// ─────────────────────────────────────────
// REST CRUD ENDPOINTS
// ─────────────────────────────────────────

app.get('/api/users', async (req, res, next) => {
  try {
    const users = await promisifyGrpc(clients.userClient, 'getAllUsers')({});
    res.json(users.users || []);
  } catch (error) {
    next(error);
  }
});

app.get('/api/users/:user_id', async (req, res, next) => {
  try {
    const { user_id } = req.params;
    const user = await promisifyGrpc(clients.userClient, 'getUser')({ user_id });
    res.json(user || {});
  } catch (error) {
    next(error);
  }
});

app.post('/api/users', async (req, res, next) => {
  try {
    const payload = req.body;
    const newUser = await promisifyGrpc(clients.userClient, 'registerUser')(payload);
    res.status(201).json(newUser);
  } catch (error) {
    next(error);
  }
});

app.put('/api/users/:user_id', async (req, res, next) => {
  try {
    const { user_id } = req.params;
    const payload = { user_id, ...req.body };
    const updatedUser = await promisifyGrpc(clients.userClient, 'updateUser')(payload);
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/users/:user_id', async (req, res, next) => {
  try {
    const { user_id } = req.params;
    await promisifyGrpc(clients.userClient, 'deleteUser')({ user_id });
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/tickets/:ticket_id', async (req, res, next) => {
  try {
    const { ticket_id } = req.params;
    const ticket = await promisifyGrpc(clients.queueClient, 'getTicket')({ ticket_id });
    res.json(ticket || {});
  } catch (error) {
    next(error);
  }
});

app.post('/api/tickets', async (req, res, next) => {
  try {
    const payload = req.body;
    const ticket = await promisifyGrpc(clients.queueClient, 'createTicket')(payload);
    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
});

app.post('/api/queues/:branch_id/call', async (req, res, next) => {
  try {
    const { branch_id } = req.params;
    const result = await promisifyGrpc(clients.queueClient, 'callNextTicket')({ branch_id });
    res.json(result || {});
  } catch (error) {
    next(error);
  }
});

app.post('/api/tickets/:ticket_id/close', async (req, res, next) => {
  try {
    const { ticket_id } = req.params;
    await promisifyGrpc(clients.queueClient, 'closeTicket')({ ticket_id });
    res.json({ success: true, message: 'Ticket closed successfully' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/branches', async (req, res, next) => {
  try {
    const result = await promisifyGrpc(clients.branchClient, 'getAllBranches')({});
    res.json(result.branches || []);
  } catch (error) {
    next(error);
  }
});

app.get('/api/branches/:branch_id', async (req, res, next) => {
  try {
    const { branch_id } = req.params;
    const branch = await promisifyGrpc(clients.branchClient, 'getBranch')({ branch_id });
    res.json(branch || {});
  } catch (error) {
    next(error);
  }
});

app.post('/api/branches', async (req, res, next) => {
  try {
    const payload = req.body;
    const branch = await promisifyGrpc(clients.branchClient, 'createBranch')(payload);
    res.status(201).json(branch);
  } catch (error) {
    next(error);
  }
});

app.put('/api/branches/:branch_id', async (req, res, next) => {
  try {
    const { branch_id } = req.params;
    const payload = { branch_id, ...req.body };
    const updatedBranch = await promisifyGrpc(clients.branchClient, 'updateBranch')(payload);
    res.json(updatedBranch);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/branches/:branch_id', async (req, res, next) => {
  try {
    const { branch_id } = req.params;
    await promisifyGrpc(clients.branchClient, 'deleteBranch')({ branch_id });
    res.json({ success: true, message: 'Branch deleted successfully' });
  } catch (error) {
    next(error);
  }
});

/**
 * Root Endpoint
 */
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to NoWaitly API Gateway',
    documentation: 'Visit /graphql for Apollo Studio (in development)',
    health: '/api/health',
  });
});

// ─────────────────────────────────────────
// APOLLO GRAPHQL SERVER SETUP
// ─────────────────────────────────────────

const startServer = async () => {
  try {
    const server = new ApolloServer({
      typeDefs,
      resolvers: createResolvers(clients),
      plugins: [
        ApolloServerPluginLandingPageLocalDefault({
          embed: true,
        }),
      ],
    });

    await server.start();
    console.log('[API Gateway] Apollo Server started');

    app.use(
      '/graphql',
      express.json(),
      expressMiddleware(server, {
        context: async ({ req }) => {
          return {
            req,
            clients,
            userId: req.headers['x-user-id'],
            timestamp: new Date(),
          };
        },
      })
    );

    // ─────────────────────────────────────────
    // ERROR HANDLING
    // ─────────────────────────────────────────
    app.use(errorHandler);

    // ─────────────────────────────────────────
    // START SERVER
    // ─────────────────────────────────────────
    app.listen(PORT, HOST, () => {
      console.log('\n╔════════════════════════════════════════╗');
      console.log('║    🚀 NoWaitly API Gateway Started     ║');
      console.log('╚════════════════════════════════════════╝\n');
      console.log(`📍 Server running on: http://${HOST}:${PORT}`);
      console.log(`📊 GraphQL playground: http://${HOST}:${PORT}/graphql`);
      console.log(`❤️  Health check: http://${HOST}:${PORT}/api/health`);
      console.log(`ℹ️  API info: http://${HOST}:${PORT}/api/info`);
      console.log('\n📡 Connected gRPC Services:');
      console.log(`   • User Service: ${process.env.USER_SERVICE_HOST || 'localhost'}:${process.env.USER_SERVICE_PORT || 50052}`);
      console.log(`   • Queue Service: ${process.env.QUEUE_SERVICE_HOST || 'localhost'}:${process.env.QUEUE_SERVICE_PORT || 50051}`);
      console.log(`   • Branch Service: ${process.env.BRANCH_SERVICE_HOST || 'localhost'}:${process.env.BRANCH_SERVICE_PORT || 50055}`);
      console.log(`   • Notification Service: ${process.env.NOTIFICATION_SERVICE_HOST || 'localhost'}:${process.env.NOTIFICATION_SERVICE_PORT || 50054}`);
      console.log(`   • Analytics Service: ${process.env.ANALYTICS_SERVICE_HOST || 'localhost'}:${process.env.ANALYTICS_SERVICE_PORT || 50053}`);
      console.log('\n');
    });
  } catch (error) {
    console.error('[API Gateway] Failed to start:', error);
    process.exit(1);
  }
};

// ─────────────────────────────────────────
// GRACEFUL SHUTDOWN
// ─────────────────────────────────────────
process.on('SIGINT', () => {
  console.log('\n\n[API Gateway] Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n[API Gateway] Termination signal received');
  process.exit(0);
});

// Start the server
startServer().catch((error) => {
  console.error('[API Gateway] Fatal error:', error);
  process.exit(1);
});

module.exports = app;
