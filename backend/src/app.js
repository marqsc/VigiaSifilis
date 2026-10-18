const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createApiRoutes } = require('./routes/apiRoutes');
const { createHealthRoutes } = require('./routes/healthRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

function createApp({ config, authService, pool, usuarioRepository, unidadeRepository, auditoriaRepository }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  const localOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ];
  // Curinga nunca é adicionado à lista — defesa em profundidade.
  const allowedOrigins = new Set(
    config.corsOrigin && config.corsOrigin !== '*'
      ? [config.corsOrigin, ...localOrigins]
      : localOrigins,
  );
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));
  app.use(express.json({ limit: '16kb' }));
  app.use(createHealthRoutes());
  app.use('/api', createApiRoutes({
    authService,
    jwtSecret: config.jwtSecret,
    pool,
    usuarioRepository,
    unidadeRepository,
    auditoriaRepository,
  }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
