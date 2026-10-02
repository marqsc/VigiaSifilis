require('dotenv').config({ quiet: true });

const { createDatabasePool, getDatabaseConfig } = require('../src/config/database');
const { createUserRepository } = require('../src/repositories/userRepository');
const { createFirstAdminProvisioningService } = require('../src/services/firstAdminProvisioningService');

async function runProvisioning({ environment, service, output = console }) {
  try {
    await service.provision(environment);
    output.log('Administrador inicial criado com sucesso.');
    return 0;
  } catch (error) {
    if (error?.code === 'INVALID_INPUT') {
      output.error('Provisionamento não realizado: dados obrigatórios inválidos.');
    } else if (error?.code === 'ADMIN_ALREADY_EXISTS') {
      output.error('Provisionamento não realizado: já existe um administrador.');
    } else if (error?.code === 'EMAIL_ALREADY_EXISTS') {
      output.error('Provisionamento não realizado: e-mail já cadastrado.');
    } else if (error?.code === 'ADMIN_PROFILE_NOT_FOUND') {
      output.error('Provisionamento não realizado: perfil de administrador indisponível.');
    } else {
      output.error('Provisionamento não realizado.');
    }
    return 1;
  }
}

async function main() {
  const pool = createDatabasePool(getDatabaseConfig(process.env));
  const service = createFirstAdminProvisioningService({ userRepository: createUserRepository(pool) });
  try {
    process.exitCode = await runProvisioning({ environment: process.env, service });
  } finally {
    await pool.end();
  }
}

if (require.main === module) main();

module.exports = { runProvisioning };
