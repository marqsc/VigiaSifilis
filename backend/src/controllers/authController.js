const { InvalidCredentialsError } = require('../services/authService');
const { EVENTOS } = require('../services/auditoriaService');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidLogin(body) {
  return body && typeof body.email === 'string' && typeof body.senha === 'string'
    && body.email.trim().length <= 254 && emailPattern.test(body.email.trim())
    && Buffer.byteLength(body.senha, 'utf8') > 0 && Buffer.byteLength(body.senha, 'utf8') <= 72;
}

function createAuthController(authService, auditoriaService) {
  return {
    async login(request, response, next) {
      if (!isValidLogin(request.body)) return response.status(400).json({ erro: 'Dados de login inválidos.' });
      const email = request.body.email.trim().toLowerCase();
      try {
        const resultado = await authService.login({ email, senha: request.body.senha });

        await auditoriaService.registrarEvento({
          usuarioId: resultado.usuario.id,
          entidade: 'Usuario',
          entidadeId: resultado.usuario.id,
          acao: EVENTOS.LOGIN_SUCCESS,
          request,
        });

        return response.status(200).json(resultado);
      } catch (error) {
        if (error instanceof InvalidCredentialsError) {
          await auditoriaService.registrarEvento({
            usuarioId: null,
            entidade: 'Usuario',
            entidadeId: null,
            acao: EVENTOS.LOGIN_FAILURE,
            detalhes: { email },
            request,
          });
          return response.status(401).json({ erro: 'Credenciais inválidas.' });
        }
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
    async logout(request, response, next) {
      try {
        await auditoriaService.registrarEvento({
          usuarioId: request.auth.userId,
          entidade: 'Usuario',
          entidadeId: request.auth.userId,
          acao: EVENTOS.LOGOUT,
          request,
        });
        return response.status(204).send();
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = { createAuthController };
