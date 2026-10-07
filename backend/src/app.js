const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createApiRoutes } = require('./routes/apiRoutes');
const { createHealthRoutes } = require('./routes/healthRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

function createApp({ config, authService, pool }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || origin === config.corsOrigin) return callback(null, true);
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));
  app.use(express.json({ limit: '16kb' }));
  app.use(createHealthRoutes());
  app.use('/api', createApiRoutes({ authService, jwtSecret: config.jwtSecret, pool })); // NOVO: + pool
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
