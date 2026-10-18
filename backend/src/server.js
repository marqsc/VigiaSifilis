require('dotenv').config();

const { createApp } = require('./app');
const { loadConfig } = require('./config/env');
const { createDatabasePool } = require('./config/database');
const { createUserRepository } = require('./repositories/userRepository');
const { createUsuarioRepository } = require('./repositories/usuarioRepository');
const { createUnidadeRepository } = require('./repositories/unidadeRepository');
const { createAuthService } = require('./services/authService');
const { seedCasoExemplo } = require('../scripts/seed-caso-exemplo');

const config = loadConfig();
const pool = createDatabasePool(config.db);
const userRepository = createUserRepository(pool);
const authService = createAuthService({ userRepository, jwtSecret: config.jwtSecret, jwtExpiresIn: config.jwtExpiresIn });
const app = createApp({ config, authService, pool, usuarioRepository: createUsuarioRepository(pool), unidadeRepository: createUnidadeRepository(pool) });
let server;

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    await seedCasoExemplo({ pool, logger: console });
  }

  server = app.listen(config.port, () => {
    console.log(`VigiaSifilis API listening on port ${config.port}`);
  });
}

start().catch(async (error) => {
  console.error('Não foi possível iniciar a API:', error.message);
  await pool.end();
  process.exitCode = 1;
});

async function shutdown() {
  if (server) server.close();
  await pool.end();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
