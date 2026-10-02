const { hashPassword } = require('./authService');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createFirstAdminProvisioningService({ userRepository, passwordHasher = hashPassword }) {
  return {
    async provision(environment) {
      const input = validateInput(environment);
      const senhaHash = await passwordHasher(input.password);
      return userRepository.createFirstAdministrator({
        nome: input.name,
        email: input.email,
        senhaHash,
      });
    },
  };
}

function validateInput(environment) {
  const name = typeof environment.ADMIN_NAME === 'string' ? environment.ADMIN_NAME.trim() : '';
  const email = typeof environment.ADMIN_EMAIL === 'string' ? environment.ADMIN_EMAIL.trim().toLowerCase() : '';
  const password = environment.ADMIN_PASSWORD;

  if (name.length < 2 || name.length > 150 || email.length > 254 || !emailPattern.test(email)
    || typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw createProvisioningError('INVALID_INPUT');
  }
  return { name, email, password };
}

function createProvisioningError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

module.exports = { createFirstAdminProvisioningService, validateInput };
