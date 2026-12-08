const { PERFIS } = require('../config/permissoes');
const POS_PARTO_WRITE_PROFILES = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA];

function authorizePosPartoWrite(request, response, next) {
  if (POS_PARTO_WRITE_PROFILES.includes(request.auth?.perfil)) return next();
  return response.status(403).json({ erro: 'Acesso não autorizado.' });
}

module.exports = { authorizePosPartoWrite, POS_PARTO_WRITE_PROFILES };
