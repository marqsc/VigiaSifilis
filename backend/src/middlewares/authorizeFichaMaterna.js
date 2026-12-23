const FICHA_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA'];

function createAuthorizeFichaMaterna(auditoriaService) {
  return async (request, response, next) => {
    if (request.auth && FICHA_PROFILES.includes(request.auth.perfil)) return next();

    await auditoriaService?.registrarEvento({
      usuarioId: request.auth?.userId,
      entidade: 'casos',
      acao: 'ACCESS_DENIED',
      detalhes: { perfil: request.auth?.perfil || null, recurso: 'ficha-materna' },
      request,
    });
    return response.status(403).json({ erro: 'Acesso não autorizado.' });
  };
}

module.exports = { createAuthorizeFichaMaterna, FICHA_PROFILES };
