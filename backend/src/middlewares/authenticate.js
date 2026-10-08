const jwt = require('jsonwebtoken');
function createAuthenticate({ jwtSecret, authService }) {
  return async (request, response, next) => {
    const [scheme, token] = (request.get('authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) return response.status(401).json({ erro: 'Não autenticado.' });
    try {
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      if (authService?.getAuthenticatedContext) {
        const context = await authService.getAuthenticatedContext(payload.sub);
        request.auth = { userId: context.usuario.id, perfil: context.usuario.perfil, unidadeIds: context.unidadeIds };
      } else {
        request.auth = { userId: payload.sub, perfil: payload.perfil, unidadeIds: [] };
      }
      return next();
    } catch {
      return response.status(401).json({ erro: 'Não autenticado.' });
    }
  };
}
module.exports = { createAuthenticate };
