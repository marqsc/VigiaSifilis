const { ValidationError } = require('../errors');
const { EVENTOS } = require('../services/auditoriaService');
const { PERFIS_VALIDOS } = require('../config/permissoes');

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError('Identificador inválido.');
  return id;
}

function createUsuarioController(usuarioService, auditoriaService) {
  const audit = (request, entidadeId, acao, detalhes) => auditoriaService.registrarEvento({
    usuarioId: request.auth.userId, entidade: 'Usuario', entidadeId, acao, detalhes, request,
  });

  return {
    async listar(request, response) {
      const { busca, ativo, perfil, unidadeId } = request.query;
      const filtros = {};
      if (typeof busca === 'string' && busca.trim()) filtros.busca = busca.trim().slice(0, 100);
      if (ativo === 'true' || ativo === 'false') filtros.ativo = ativo === 'true';
      if (typeof perfil === 'string' && PERFIS_VALIDOS.includes(perfil)) filtros.perfil = perfil;
      if (unidadeId !== undefined) filtros.unidadeId = parseId(unidadeId);
      return response.json({ usuarios: await usuarioService.listar(filtros) });
    },

    async obter(request, response) {
      return response.json({ usuario: await usuarioService.obter(parseId(request.params.id)) });
    },

    async criar(request, response) {
      const usuario = await usuarioService.criar(request.body || {});
      await audit(request, usuario.id, EVENTOS.USER_CREATED, { perfil: usuario.perfil });
      for (const unidade of usuario.unidades) await audit(request, usuario.id, EVENTOS.USER_UNIT_LINKED, { unidadeId: unidade.id });
      return response.status(201).json({ usuario });
    },

    async atualizar(request, response) {
      const id = parseId(request.params.id);
      const { usuario, mudancas, unidadesAdicionadas, unidadesRemovidas } = await usuarioService.atualizar(id, request.body || {}, request.auth.userId);
      if (Object.keys(mudancas).length) await audit(request, id, EVENTOS.USER_UPDATED, mudancas);
      for (const unidadeId of unidadesAdicionadas) await audit(request, id, EVENTOS.USER_UNIT_LINKED, { unidadeId });
      for (const unidadeId of unidadesRemovidas) await audit(request, id, EVENTOS.USER_UNIT_UNLINKED, { unidadeId });
      return response.json({ usuario });
    },

    async alterarStatus(request, response) {
      const id = parseId(request.params.id);
      const { usuario, alterado } = await usuarioService.alterarStatus(id, (request.body || {}).ativo, request.auth.userId);
      if (alterado) await audit(request, id, usuario.ativo ? EVENTOS.USER_ACTIVATED : EVENTOS.USER_DEACTIVATED);
      return response.json({ usuario });
    },
  };
}

module.exports = { createUsuarioController, parseId };
