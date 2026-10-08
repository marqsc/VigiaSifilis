const { NotFoundError } = require('../errors');
const { unidadesPermitidas } = require('../config/permissoes');
const { parseId } = require('./usuarioController');

function createUnidadeController(unidadeRepository) {
  return {
    // Cada perfil enxerga apenas as unidades que a política permite.
    async listar(request, response) {
      const unidades = await unidadeRepository.listar({
        ids: unidadesPermitidas(request.auth),
        apenasAtivas: request.query.ativas === 'true',
      });
      return response.json({ unidades });
    },
    async obter(request, response) {
      const unidade = await unidadeRepository.findById(parseId(request.params.unidadeId));
      if (!unidade) throw new NotFoundError('Unidade não encontrada.');
      return response.json({ unidade });
    },
  };
}
module.exports = { createUnidadeController };
