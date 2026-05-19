const { GraphQLError } = require('graphql');
const { promisifyGrpc, formatError, isValidUUID, isValidEmail, isValidPhone } = require('./utils');

const createResolvers = (clients) => {
  return {
    Query: {
      // ─────────────────────────────────────────
      // USER QUERIES
      // ─────────────────────────────────────────
      getUser: async (_, { user_id }, context) => {
        try {
          if (!isValidUUID(user_id)) {
            throw new GraphQLError('Invalid user_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.userClient, 'getUser')({
            user_id,
          });
          return result?.user || null;
        } catch (error) {
          throw formatError(error, 'getUser');
        }
      },

      getAllUsers: async (_, args, context) => {
        try {
          const result = await promisifyGrpc(clients.userClient, 'getAllUsers')({});
          return result.users || [];
        } catch (error) {
          throw formatError(error, 'getAllUsers');
        }
      },

      getUserByEmail: async (_, { email }, context) => {
        try {
          if (!isValidEmail(email)) {
            throw new GraphQLError('Invalid email format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.userClient, 'getUserByEmail')({
            email,
          });
          return result?.user || null;
        } catch (error) {
          throw formatError(error, 'getUserByEmail');
        }
      },

      // ─────────────────────────────────────────
      // TICKET QUERIES
      // ─────────────────────────────────────────
      getTicket: async (_, { ticket_id }, context) => {
        try {
          if (!isValidUUID(ticket_id)) {
            throw new GraphQLError('Invalid ticket_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.queueClient, 'getTicket')({
            ticket_id,
          });
          return result?.ticket || null;
        } catch (error) {
          throw formatError(error, 'getTicket');
        }
      },

      getQueue: async (_, { branch_id }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.queueClient, 'getQueue')({
            branch_id,
          });
          const tickets = result?.tickets || [];
          return {
            branch_id,
            tickets,
            count: tickets.length,
          };
        } catch (error) {
          throw formatError(error, 'getQueue');
        }
      },

      // ─────────────────────────────────────────
      // BRANCH QUERIES
      // ─────────────────────────────────────────
      getBranch: async (_, { branch_id }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.branchClient, 'getBranch')({
            branch_id,
          });
          return result?.branch || null;
        } catch (error) {
          throw formatError(error, 'getBranch');
        }
      },

      getAllBranches: async (_, args, context) => {
        try {
          const result = await promisifyGrpc(clients.branchClient, 'getAllBranches')({});
          return result.branches || [];
        } catch (error) {
          throw formatError(error, 'getAllBranches');
        }
      },

      getBranchCounters: async (_, { branch_id }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.branchClient, 'getBranchCounters')({
            branch_id,
          });
          return {
            branch_id,
            counters: result.counters || [],
            count: result.counters?.length || 0,
          };
        } catch (error) {
          throw formatError(error, 'getBranchCounters');
        }
      },

      // ─────────────────────────────────────────
      // ANALYTICS QUERIES
      // ─────────────────────────────────────────
      getTicketStats: async (_, { branch_id }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.analyticsClient, 'getTicketStats')({
            branch_id,
          });
          return result.stats || [];
        } catch (error) {
          throw formatError(error, 'getTicketStats');
        }
      },

      getBranchReport: async (_, { branch_id, date }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.analyticsClient, 'getBranchReport')({
            branch_id,
            date,
          });
          return result || null;
        } catch (error) {
          throw formatError(error, 'getBranchReport');
        }
      },

      getWaitTime: async (_, { branch_id, service_type }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.analyticsClient, 'getWaitTime')({
            branch_id,
            service_type,
          });
          return result || null;
        } catch (error) {
          throw formatError(error, 'getWaitTime');
        }
      },

      // ─────────────────────────────────────────
      // HEALTH CHECK
      // ─────────────────────────────────────────
      health: async (_, args, context) => {
        const timestamp = new Date().toISOString();
        const services = {};

        try {
          // Check each service
          await promisifyGrpc(clients.userClient, 'health')({});
          services.user_service = 'UP';
        } catch {
          services.user_service = 'DOWN';
        }

        try {
          await promisifyGrpc(clients.queueClient, 'health')({});
          services.queue_service = 'UP';
        } catch {
          services.queue_service = 'DOWN';
        }

        try {
          await promisifyGrpc(clients.branchClient, 'health')({});
          services.branch_service = 'UP';
        } catch {
          services.branch_service = 'DOWN';
        }

        try {
          await promisifyGrpc(clients.notificationClient, 'health')({});
          services.notification_service = 'UP';
        } catch {
          services.notification_service = 'DOWN';
        }

        try {
          await promisifyGrpc(clients.analyticsClient, 'health')({});
          services.analytics_service = 'UP';
        } catch {
          services.analytics_service = 'DOWN';
        }

        const allHealthy = Object.values(services).every((s) => s === 'UP');

        return {
          status: allHealthy ? 'UP' : 'DEGRADED',
          timestamp,
          services,
        };
      },
    },

    Mutation: {
      // ─────────────────────────────────────────
      // USER MUTATIONS
      // ─────────────────────────────────────────
      registerUser: async (_, { input }, context) => {
        try {
          if (!input.name || !input.email || !input.phone) {
            throw new GraphQLError('Missing required fields', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          if (!isValidEmail(input.email)) {
            throw new GraphQLError('Invalid email format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          if (!isValidPhone(input.phone)) {
            throw new GraphQLError('Invalid phone format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.userClient, 'registerUser')(input);
          return result?.user || result;
        } catch (error) {
          throw formatError(error, 'registerUser');
        }
      },

      updateUser: async (_, { input }, context) => {
        try {
          if (!isValidUUID(input.user_id)) {
            throw new GraphQLError('Invalid user_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          if (input.email && !isValidEmail(input.email)) {
            throw new GraphQLError('Invalid email format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          if (input.phone && !isValidPhone(input.phone)) {
            throw new GraphQLError('Invalid phone format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.userClient, 'updateUser')(input);
          return result?.user || result;
        } catch (error) {
          throw formatError(error, 'updateUser');
        }
      },

      deleteUser: async (_, { user_id }, context) => {
        try {
          if (!isValidUUID(user_id)) {
            throw new GraphQLError('Invalid user_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          await promisifyGrpc(clients.userClient, 'deleteUser')({ user_id });
          return { success: true, message: 'User deleted successfully' };
        } catch (error) {
          throw formatError(error, 'deleteUser');
        }
      },

      // ─────────────────────────────────────────
      // TICKET MUTATIONS
      // ─────────────────────────────────────────
      createTicket: async (_, { input }, context) => {
        try {
          if (!isValidUUID(input.user_id) || !isValidUUID(input.branch_id)) {
            throw new GraphQLError('Invalid user_id or branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.queueClient, 'createTicket')(input);
          return result?.ticket || result;
        } catch (error) {
          throw formatError(error, 'createTicket');
        }
      },

      callNextTicket: async (_, { branch_id }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.queueClient, 'callNext')({
            branch_id,
          });
          return result?.ticket || null;
        } catch (error) {
          throw formatError(error, 'callNextTicket');
        }
      },

      closeTicket: async (_, { ticket_id }, context) => {
        try {
          if (!isValidUUID(ticket_id)) {
            throw new GraphQLError('Invalid ticket_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          await promisifyGrpc(clients.queueClient, 'closeTicket')({ ticket_id });
          return { success: true, message: 'Ticket closed successfully' };
        } catch (error) {
          throw formatError(error, 'closeTicket');
        }
      },

      deleteTicket: async (_, { ticket_id }, context) => {
        try {
          if (!isValidUUID(ticket_id)) {
            throw new GraphQLError('Invalid ticket_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          await promisifyGrpc(clients.queueClient, 'deleteTicket')({ ticket_id });
          return { success: true, message: 'Ticket deleted successfully' };
        } catch (error) {
          throw formatError(error, 'deleteTicket');
        }
      },

      // ─────────────────────────────────────────
      // BRANCH MUTATIONS
      // ─────────────────────────────────────────
      createBranch: async (_, { input }, context) => {
        try {
          if (!input.name || !input.address || !input.city) {
            throw new GraphQLError('Missing required fields', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.branchClient, 'createBranch')(input);
          return result?.branch || result;
        } catch (error) {
          throw formatError(error, 'createBranch');
        }
      },

      updateBranch: async (_, { input }, context) => {
        try {
          if (!isValidUUID(input.branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.branchClient, 'updateBranch')(input);
          return result?.branch || result;
        } catch (error) {
          throw formatError(error, 'updateBranch');
        }
      },

      deleteBranch: async (_, { branch_id }, context) => {
        try {
          if (!isValidUUID(branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          await promisifyGrpc(clients.branchClient, 'deleteBranch')({ branch_id });
          return { success: true, message: 'Branch deleted successfully' };
        } catch (error) {
          throw formatError(error, 'deleteBranch');
        }
      },

      // ─────────────────────────────────────────
      // COUNTER MUTATIONS
      // ─────────────────────────────────────────
      createCounter: async (_, { input }, context) => {
        try {
          if (!isValidUUID(input.branch_id)) {
            throw new GraphQLError('Invalid branch_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.branchClient, 'createCounter')(input);
          return result?.counter || result;
        } catch (error) {
          throw formatError(error, 'createCounter');
        }
      },

      updateCounterStatus: async (_, { input }, context) => {
        try {
          if (!isValidUUID(input.counter_id)) {
            throw new GraphQLError('Invalid counter_id format', {
              extensions: { code: 'BAD_REQUEST' },
            });
          }

          const result = await promisifyGrpc(clients.branchClient, 'updateCounterStatus')(
            input
          );
          return result?.counter || result;
        } catch (error) {
          throw formatError(error, 'updateCounterStatus');
        }
      },
    },
  };
};

module.exports = createResolvers;
