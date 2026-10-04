const assert = require('node:assert/strict');
const test = require('node:test');
const { loadConfig } = require('../src/config/env');

const baseEnvironment = {
  JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
  DB_HOST: '127.0.0.1', DB_PORT: '3307', DB_NAME: 'vigiasifilis_test', DB_USER: 'usuario_teste', DB_PASSWORD: 'senha-ficticia',
};

test('allows the configured local frontend origin', () => {
  assert.equal(loadConfig({ ...baseEnvironment, CORS_ORIGIN: 'http://localhost:3000' }).corsOrigin, 'http://localhost:3000');
});

test('rejects wildcard CORS origin in production', () => {
  assert.throws(() => loadConfig({ ...baseEnvironment, NODE_ENV: 'production', CORS_ORIGIN: '*' }), /não pode usar curinga/);
});
