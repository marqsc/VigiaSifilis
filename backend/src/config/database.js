const mysql = require('mysql2/promise');

function getDatabaseConfig(environment) {
  return {
    host: environment.DB_HOST,
    port: Number(environment.DB_PORT),
    database: environment.DB_NAME,
    user: environment.DB_USER,
    password: environment.DB_PASSWORD,
  };
}

function createDatabasePool(databaseConfig) {
  return mysql.createPool({
    host: databaseConfig.host,
    port: databaseConfig.port,
    database: databaseConfig.database,
    user: databaseConfig.user,
    password: databaseConfig.password,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
  });
}

module.exports = { createDatabasePool, getDatabaseConfig };
