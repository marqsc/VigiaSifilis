const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const { createApp } = require('../src/app');

const config = { corsOrigin: 'http://localhost:3000', jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres', jwtExpiresIn: '8h' };
const app = createApp({ config, authService: {}, pool: { async execute() { return [{ insertId: 1 }]; } } });

test('GET /health returns the API availability status', async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
