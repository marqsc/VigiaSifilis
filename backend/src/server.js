require('dotenv').config();

const { createApp } = require('./app');
const { loadConfig } = require('./config/env');
const { createDatabasePool } = require('./config/database');
const { createUserRepository } = require('./repositories/userRepository');
const { createAuthService } = require('./services/authService');

const config = loadConfig();
const pool = createDatabasePool(config.db);
const authService = createAuthService({ userRepository: createUserRepository(pool), jwtSecret: config.jwtSecret, jwtExpiresIn: config.jwtExpiresIn });
const app = createApp({ config, authService, pool });

const server = app.listen(config.port, () => {
  console.log(`VigiaSifilis API listening on port ${config.port}`);
});

async function shutdown() {
  server.close();
  await pool.end();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
