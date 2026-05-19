const { GraphQLError } = require('graphql');

const promisifyGrpc = (client, methodName) => {
  return (params) =>
    new Promise((resolve, reject) => {
      client[methodName](params, (error, response) => {
        if (error) {
          reject(error);
        } else {
          resolve(response);
        }
      });
    });
};

const formatError = (error, operation = 'Unknown') => {
  const message = error.message || 'An unexpected error occurred';
  const code = error.code || 'INTERNAL_ERROR';

  if (error.metadata && error.metadata.getMap) {
    const metadata = error.metadata.getMap();
    if (metadata['grpc-status-details-bin']) {
      return new GraphQLError(message, {
        extensions: {
          code: metadata['grpc-status-details-bin'],
          operation,
        },
      });
    }
  }

  return new GraphQLError(message, {
    extensions: {
      code,
      operation,
    },
  });
};

const isValidUUID = (value) => {
  if (typeof value !== 'string') return false;
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
    value
  );
};

const isValidEmail = (value) => {
  if (typeof value !== 'string') return false;
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
};

const isValidPhone = (value) => {
  if (typeof value !== 'string') return false;
  return /^[0-9+\-()\s]{7,20}$/.test(value);
};

module.exports = {
  promisifyGrpc,
  formatError,
  isValidUUID,
  isValidEmail,
  isValidPhone,
};
