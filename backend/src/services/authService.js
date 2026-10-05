const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { toSafeUser } = require('../models/user');

class InvalidCredentialsError extends Error { }

async function hashPassword(password) {
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') === 0 || Buffer.byteLength(password, 'utf8') > 72) throw new TypeError('Senha inválida para hash.');
  return bcrypt.hash(password, 12);
}

function createAuthService({ userRepository, jwtSecret, jwtExpiresIn }) {
  return {
    async login({ email, senha }) {
      const user = await userRepository.findActiveByEmail(email);
      const passwordMatches = user ? await bcrypt.compare(senha, user.senhaHash) : false;
      if (!passwordMatches) throw new InvalidCredentialsError();
      const usuario = toSafeUser(user);
      const token = jwt.sign({ perfil: usuario.perfil }, jwtSecret, { subject: String(usuario.id), expiresIn: jwtExpiresIn, algorithm: 'HS256' });
      return { token, usuario };
    },
    async getAuthenticatedUser(userId) {
      const user = await userRepository.findActiveById(userId);
      if (!user) throw new InvalidCredentialsError();
      return toSafeUser(user);
    },
    async getAuthenticatedContext(userId) {
      const user = await userRepository.findActiveById(userId);
      if (!user) throw new InvalidCredentialsError();
      const unidades = userRepository.listUnitsByUserId ? await userRepository.listUnitsByUserId(userId) : [];
      return { usuario: toSafeUser(user), unidadeIds: unidades.map((unidade) => Number(unidade.id)) };
    },
  };
}

module.exports = { createAuthService, hashPassword, InvalidCredentialsError };
