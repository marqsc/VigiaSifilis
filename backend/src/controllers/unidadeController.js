const { NotFoundError, ValidationError } = require('../errors');
const { unidadesPermitidas } = require('../config/permissoes');
const { parseId } = require('./usuarioController');

function createUnidadeController(unidadeRepository, unidadeService) {
  function parseAtivas(value) {
    if (value === undefined) return undefined;
    if (value === 'true') return true;
    if (value === 'false') return false;
    throw new ValidationError('Parâmetro ativas inválido.', { ativas: 'Informe true ou false.' });
  }

  return {
    // Cada perfil enxerga apenas as unidades que a política permite.
    async listar(request, response) {
      const unidades = await unidadeRepository.listar({
        ids: unidadesPermitidas(request.auth),
        ativa: parseAtivas(request.query.ativas),
      });
      return response.json({ unidades });
    },
    async obter(request, response) {
      const unidade = await unidadeRepository.findById(parseId(request.params.unidadeId));
      if (!unidade) throw new NotFoundError('Unidade não encontrada.');
      return response.json({ unidade });
    },
    async criar(request, response) {
      const unidade = await unidadeService.criar(request.body || {});
      return response.status(201).json({ unidade });
    },
    async atualizar(request, response) {
      const unidade = await unidadeService.atualizar(parseId(request.params.unidadeId), request.body || {});
      return response.json({ unidade });
    },
    async alterarStatus(request, response) {
      const unidade = await unidadeService.alterarStatus(parseId(request.params.unidadeId), (request.body || {}).ativa);
      return response.json({ unidade });
    },
  };
}
module.exports = { createUnidadeController };
