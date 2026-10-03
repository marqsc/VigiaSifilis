const { InvalidCredentialsError } = require('../services/authService');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidLogin(body) {
  return body && typeof body.email === 'string' && typeof body.senha === 'string'
    && body.email.trim().length <= 254 && emailPattern.test(body.email.trim())
    && Buffer.byteLength(body.senha, 'utf8') > 0 && Buffer.byteLength(body.senha, 'utf8') <= 72;
}

function createAuthController(authService) {
  return {
    async login(request, response, next) {
      if (!isValidLogin(request.body)) return response.status(400).json({ erro: 'Dados de login inválidos.' });
      try {
        return response.status(200).json(await authService.login({ email: request.body.email.trim().toLowerCase(), senha: request.body.senha }));
      } catch (error) {
        if (error instanceof InvalidCredentialsError) return response.status(401).json({ erro: 'Credenciais inválidas.' });
        return next(error);
      }
    },
    async me(request, response, next) {
      try {
        return response.status(200).json({ usuario: await authService.getAuthenticatedUser(request.auth.userId) });
      } catch (error) {
        if (error instanceof InvalidCredentialsError) return response.status(401).json({ erro: 'Não autenticado.' });
        return next(error);
      }
    },
  };
}

module.exports = { createAuthController };
