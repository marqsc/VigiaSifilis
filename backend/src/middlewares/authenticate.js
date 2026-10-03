const jwt = require('jsonwebtoken');
function createAuthenticate({ jwtSecret }) {
  return (request, response, next) => {
    const [scheme, token] = (request.get('authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) return response.status(401).json({ erro: 'Não autenticado.' });
    try {
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      request.auth = { userId: payload.sub, perfil: payload.perfil };
      return next();
    } catch {
      return response.status(401).json({ erro: 'Não autenticado.' });
    }
  };
}
module.exports = { createAuthenticate };
