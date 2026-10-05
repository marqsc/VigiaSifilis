function authorize(...allowedProfiles) {
  return (request, response, next) => {
    if (!request.auth || !allowedProfiles.includes(request.auth.perfil)) return response.status(403).json({ erro: 'Acesso não autorizado.' });
    return next();
  };
}

function authorizeUnit(paramName = 'unidadeId') {
  return (request, response, next) => {
    const unidadeId = Number(request.params[paramName]);
    const permitidas = request.auth?.unidadeIds || [];
    const acessoTotal = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA'].includes(request.auth?.perfil);
    if (!Number.isInteger(unidadeId) || unidadeId <= 0 || (!acessoTotal && !permitidas.includes(unidadeId))) {
      return response.status(403).json({ erro: 'Acesso nÃ£o autorizado.' });
    }
    return next();
  };
}

module.exports = { authorize, authorizeUnit };
