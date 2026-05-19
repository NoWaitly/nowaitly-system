const cors = require('cors');

// ─────────────────────────────────────────
// LOGGING MIDDLEWARE
// ─────────────────────────────────────────
const loggingMiddleware = (req, res, next) => {
  const start = Date.now();
  const method = req.method;
  const url = req.url;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    console.log(
      `[${new Date().toISOString()}] ${method} ${url} - ${statusCode} (${duration}ms)`
    );
  });

  next();
};

// ─────────────────────────────────────────
// CORS OPTIONS
// ─────────────────────────────────────────
const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// ─────────────────────────────────────────
// HEALTH CHECK MIDDLEWARE
// ─────────────────────────────────────────
const healthCheckMiddleware = (req, res, next) => {
  if (req.path === '/health' || req.path === '/api/health') {
    return res.json({
      status: 'ok',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
    });
  }
  next();
};

// ─────────────────────────────────────────
// ERROR HANDLER MIDDLEWARE
// ─────────────────────────────────────────
const errorHandler = (err, req, res, next) => {
  console.error('[Error]', err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    error: {
      message,
      code: err.code || 'INTERNAL_ERROR',
      timestamp: new Date().toISOString(),
    },
  });
};

module.exports = {
  loggingMiddleware,
  corsOptions,
  healthCheckMiddleware,
  errorHandler,
};
