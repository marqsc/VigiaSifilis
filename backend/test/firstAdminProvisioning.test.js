const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcrypt');
const { createFirstAdminProvisioningService } = require('../src/services/firstAdminProvisioningService');
const { runProvisioning } = require('../scripts/create-first-admin');

const validEnvironment = {
  ADMIN_NAME: 'Administrador Fictício',
  ADMIN_EMAIL: 'ADMINISTRADOR@EXEMPLO.LOCAL',
  ADMIN_PASSWORD: 'senha-ficticia-segura-123',
};

function createError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

test('provisions an active administrator with a BCrypt password hash', async () => {
  let created;
  const service = createFirstAdminProvisioningService({
    userRepository: {
      async createFirstAdministrator(input) {
        created = input;
        return 9;
      },
    },
  });

  assert.equal(await service.provision(validEnvironment), 9);
  assert.equal(created.nome, 'Administrador Fictício');
  assert.equal(created.email, 'administrador@exemplo.local');
  assert.notEqual(created.senhaHash, validEnvironment.ADMIN_PASSWORD);
  assert.equal(await bcrypt.compare(validEnvironment.ADMIN_PASSWORD, created.senhaHash), true);
});

test('rejects missing data, invalid email and weak passwords before accessing the repository', async () => {
  let called = false;
  const service = createFirstAdminProvisioningService({
    userRepository: { async createFirstAdministrator() { called = true; } },
  });
  const invalidInputs = [
    {},
    { ...validEnvironment, ADMIN_EMAIL: 'email-inválido' },
    { ...validEnvironment, ADMIN_PASSWORD: 'curta' },
  ];

  for (const environment of invalidInputs) {
    await assert.rejects(() => service.provision(environment), { code: 'INVALID_INPUT' });
  }
  assert.equal(called, false);
});

test('preserves duplicate-email and existing-administrator rejections', async () => {
  for (const code of ['EMAIL_ALREADY_EXISTS', 'ADMIN_ALREADY_EXISTS']) {
    const service = createFirstAdminProvisioningService({
      userRepository: { async createFirstAdministrator() { throw createError(code); } },
    });
    await assert.rejects(() => service.provision(validEnvironment), { code });
  }
});

test('operational output never includes the supplied password', async () => {
  const messages = [];
  const password = 'senha-ficticia-segura-123';
  const exitCode = await runProvisioning({
    environment: { ...validEnvironment, ADMIN_PASSWORD: password },
    service: { async provision() { throw createError('INVALID_INPUT'); } },
    output: { log(message) { messages.push(message); }, error(message) { messages.push(message); } },
  });

  assert.equal(exitCode, 1);
  assert.equal(messages.join(' ' ).includes(password), false);
  assert.deepEqual(messages, ['Provisionamento não realizado: dados obrigatórios inválidos.']);
});
