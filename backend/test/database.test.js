const assert = require('node:assert/strict');
const test = require('node:test');
const { getDatabaseConfig } = require('../src/config/database');

test('database configuration always uses DB_PORT instead of API PORT', () => {
  const config = getDatabaseConfig({
    PORT: '3001',
    DB_HOST: '127.0.0.1',
    DB_PORT: '3307',
    DB_NAME: 'vigiasifilis_test',
    DB_USER: 'usuario_teste',
    DB_PASSWORD: 'senha-ficticia',
  });

  assert.equal(config.port, 3307);
  assert.equal(config.host, '127.0.0.1');
});
