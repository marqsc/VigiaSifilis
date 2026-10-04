const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const { authorize } = require('../src/middlewares/authorize');
const { createAuthService, hashPassword } = require('../src/services/authService');

const config = { corsOrigin: 'http://localhost:3000', jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres', jwtExpiresIn: '8h' };
const safeUser = { id: 1, nome: 'Usuário de teste', email: 'usuario@exemplo.com', perfil: 'VIGILANCIA_EPIDEMIOLOGICA' };
const auditPool = {
  async execute() { return [{ insertId: 1 }]; },
  async query(sql) {
    return sql.includes('COUNT(*)') ? [[{ total: 0 }]] : [[]];
  },
};

async function createTestApp() {
  const senhaHash = await bcrypt.hash('Senha-ficticia-123', 10);
  const repository = {
    async findActiveByEmail(email) { return email === safeUser.email ? { ...safeUser, senhaHash, ativo: true } : null; },
    async findActiveById(id) { return String(id) === '1' ? { ...safeUser, senhaHash, ativo: true } : null; },
  };
  return createApp({ config, pool: auditPool, authService: createAuthService({ userRepository: repository, jwtSecret: config.jwtSecret, jwtExpiresIn: config.jwtExpiresIn }) });
}

async function request(app, path, options = {}) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    return await fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('login emits JWT and only safe user fields', async () => {
  const response = await request(await createTestApp(), '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: safeUser.email, senha: 'Senha-ficticia-123' }) });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(typeof body.token, 'string');
  assert.deepEqual(body.usuario, safeUser);
  assert.equal(body.usuario.senhaHash, undefined);
});

test('invalid login, missing token and invalid token return the specified failures', async () => {
  const app = await createTestApp();
  const invalid = await request(app, '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: safeUser.email, senha: 'incorreta' }) });
  assert.equal(invalid.status, 401);
  const missing = await request(app, '/api/auth/me');
  assert.equal(missing.status, 401);
  const invalidToken = await request(app, '/api/auth/me', { headers: { authorization: 'Bearer token-inválido' } });
  assert.equal(invalidToken.status, 401);
  const malformed = await request(app, '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'inválido', senha: '' }) });
  assert.equal(malformed.status, 400);
});

test('CORS allows only the configured local frontend origin', async () => {
  const response = await request(await createTestApp(), '/health', { headers: { origin: config.corsOrigin } });
  assert.equal(response.headers.get('access-control-allow-origin'), config.corsOrigin);
});

test('CORS omits the allow-origin header for an unauthorized origin', async () => {
  const response = await request(await createTestApp(), '/health', { headers: { origin: 'http://origem-nao-autorizada.local' } });
  assert.equal(response.headers.has('access-control-allow-origin'), false);
});

test('authenticated user can read own safe data and BCrypt protects passwords', async () => {
  const app = await createTestApp();
  const token = jwt.sign({ perfil: safeUser.perfil }, config.jwtSecret, { subject: '1', algorithm: 'HS256', expiresIn: '8h' });
  const response = await request(app, '/api/auth/me', { headers: { authorization: `Bearer ${token}` } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { usuario: safeUser });
  const hash = await hashPassword('Senha-ficticia-123');
  assert.notEqual(hash, 'Senha-ficticia-123');
  assert.equal(await bcrypt.compare('Senha-ficticia-123', hash), true);
});

test('authorization middleware returns 403 for a disallowed profile', () => {
  const middleware = authorize('ADMINISTRADOR');
  let status;
  const response = { status(code) { status = code; return this; }, json() { return this; } };
  middleware({ auth: { perfil: 'PROFISSIONAL_UNIDADE' } }, response, () => assert.fail('não deveria permitir'));
  assert.equal(status, 403);
});

test('auditoria only allows administrator and epidemiological surveillance profiles', async () => {
  const app = await createTestApp();
  const profiles = [
    { perfil: 'ADMINISTRADOR', expectedStatus: 200 },
    { perfil: 'VIGILANCIA_EPIDEMIOLOGICA', expectedStatus: 200 },
    { perfil: 'PROFISSIONAL_UNIDADE', expectedStatus: 403 },
  ];

  for (const { perfil, expectedStatus } of profiles) {
    const token = jwt.sign({ perfil }, config.jwtSecret, {
      subject: '1', algorithm: 'HS256', expiresIn: '8h',
    });
    const response = await request(app, '/api/auditoria', {
      headers: { authorization: `Bearer ${token}` },
    });

    assert.equal(response.status, expectedStatus, `perfil ${perfil}`);
    if (expectedStatus === 403) {
      assert.deepEqual(await response.json(), { erro: 'Acesso não autorizado.' });
    }
  }
});

test('a profile claim changed after signing does not grant access to another profile', async () => {
  const app = await createTestApp();
  const token = jwt.sign({ perfil: 'PROFISSIONAL_UNIDADE' }, config.jwtSecret, {
    subject: '1', algorithm: 'HS256', expiresIn: '8h',
  });
  const [header, payload, signature] = token.split('.');
  const changedPayload = Buffer.from(JSON.stringify({ sub: '1', perfil: 'ADMINISTRADOR' })).toString('base64url');
  const response = await request(app, '/api/auditoria', {
    headers: { authorization: `Bearer ${header}.${changedPayload}.${signature}` },
  });

  assert.equal(response.status, 401);
});
