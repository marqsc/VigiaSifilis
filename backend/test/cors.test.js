'use strict';

const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const { createApp } = require('../src/app');
const { loadConfig } = require('../src/config/env');

// Config mínima compartilhada pelos testes de app (sem DB, sem serviços reais)
const baseConfig = {
  jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
  jwtExpiresIn: '8h',
};

/**
 * Sobe um servidor HTTP efêmero, faz uma requisição OPTIONS (preflight CORS)
 * e devolve os cabeçalhos de resposta.
 */
async function fetchCorsHeaders(app, origin) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/health`, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' },
    });
    return response.headers;
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

// ---------------------------------------------------------------------------
// Testes de comportamento do CORS no app
// ---------------------------------------------------------------------------

test('CORS: origem local localhost:5173 é permitida', async () => {
  const app = createApp({ config: { ...baseConfig, corsOrigin: 'https://meusite.com' } });
  const headers = await fetchCorsHeaders(app, 'http://localhost:5173');
  assert.equal(headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('CORS: origem local localhost:3000 é permitida', async () => {
  const app = createApp({ config: { ...baseConfig, corsOrigin: 'https://meusite.com' } });
  const headers = await fetchCorsHeaders(app, 'http://localhost:3000');
  assert.equal(headers.get('access-control-allow-origin'), 'http://localhost:3000');
});

test('CORS: origem de produção configurada em corsOrigin é permitida', async () => {
  const app = createApp({ config: { ...baseConfig, corsOrigin: 'https://meusite.com' } });
  const headers = await fetchCorsHeaders(app, 'https://meusite.com');
  assert.equal(headers.get('access-control-allow-origin'), 'https://meusite.com');
});

test('CORS: origem desconhecida é bloqueada (sem cabeçalho allow-origin)', async () => {
  const app = createApp({ config: { ...baseConfig, corsOrigin: 'https://meusite.com' } });
  const headers = await fetchCorsHeaders(app, 'https://atacante.com');
  assert.equal(headers.get('access-control-allow-origin'), null);
});

test('CORS: curinga como corsOrigin não concede acesso a origens externas', async () => {
  // Mesmo que um curinga passe pelo loadConfig (ex: em dev), o app não o adiciona ao Set.
  const app = createApp({ config: { ...baseConfig, corsOrigin: '*' } });
  const headers = await fetchCorsHeaders(app, 'https://atacante.com');
  assert.equal(headers.get('access-control-allow-origin'), null);
});

test('CORS: curinga como corsOrigin ainda permite origens locais explícitas', async () => {
  const app = createApp({ config: { ...baseConfig, corsOrigin: '*' } });
  const headers = await fetchCorsHeaders(app, 'http://localhost:5173');
  assert.equal(headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

// ---------------------------------------------------------------------------
// Testes de validação do loadConfig em produção
// ---------------------------------------------------------------------------

test('loadConfig: lança erro em produção sem CORS_ORIGIN', () => {
  const original = process.env;
  process.env = {
    ...original,
    NODE_ENV: 'production',
    JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
    CORS_ORIGIN: '',
    DB_HOST: 'localhost', DB_PORT: '5432', DB_NAME: 'db', DB_USER: 'u', DB_PASSWORD: 'p',
  };
  try {
    assert.throws(() => loadConfig(), /CORS_ORIGIN é obrigatório em produção/);
  } finally {
    process.env = original;
  }
});

test('loadConfig: lança erro em produção com CORS_ORIGIN curinga', () => {
  const original = process.env;
  process.env = {
    ...original,
    NODE_ENV: 'production',
    JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
    CORS_ORIGIN: '*',
    DB_HOST: 'localhost', DB_PORT: '5432', DB_NAME: 'db', DB_USER: 'u', DB_PASSWORD: 'p',
  };
  try {
    assert.throws(() => loadConfig(), /CORS_ORIGIN curinga \(\*\) não é permitido em produção/);
  } finally {
    process.env = original;
  }
});

test('loadConfig: aceita CORS_ORIGIN válido em produção', () => {
  const original = process.env;
  process.env = {
    ...original,
    NODE_ENV: 'production',
    JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
    CORS_ORIGIN: 'https://meusite.com',
    DB_HOST: 'localhost', DB_PORT: '5432', DB_NAME: 'db', DB_USER: 'u', DB_PASSWORD: 'p',
  };
  try {
    const config = loadConfig();
    assert.equal(config.corsOrigin, 'https://meusite.com');
  } finally {
    process.env = original;
  }
});
