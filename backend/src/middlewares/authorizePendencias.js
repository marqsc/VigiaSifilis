const { PERFIS } = require('../config/permissoes');

const PENDENCY_PROFILES = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA];

function createAuthorizePendencias(auditoriaService) {
  return async (request, response, next) => {
    if (request.auth && PENDENCY_PROFILES.includes(request.auth.perfil)) return next();

    await auditoriaService?.registrarEvento({
      usuarioId: request.auth?.userId,
      entidade: 'pendencias',
      acao: 'ACCESS_DENIED',
      detalhes: { perfil: request.auth?.perfil || null },
      request,
    });
    return response.status(403).json({ erro: 'Acesso não autorizado.' });
  };
}

module.exports = { createAuthorizePendencias, PENDENCY_PROFILES };
