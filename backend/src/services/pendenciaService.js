const { createPendenciaRepository } = require('../repositories/pendenciaRepository');
const { ValidationError, NotFoundError, ConflictError } = require('../errors');
const { EVENTOS } = require('./auditoriaService');

const MAX_CATEGORIA = 60;
const MAX_TEXTO = 2000;
const SITUACOES = ['ABERTA', 'RESOLVIDA'];

function validarObjeto(input, allowed, mensagem) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some((key) => !allowed.includes(key))) {
    throw new ValidationError(mensagem);
  }
}

function validarTexto(value, max, field, campos) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    campos[field] = `Informe um texto de 1 a ${max} caracteres.`;
    return null;
  }
  return value.trim();
}

function parseFiltro(input = {}) {
  const allowed = ['situacao', 'limite', 'offset'];
  if (!input || Object.keys(input).some((key) => !allowed.includes(key))) return null;
  const situacao = input.situacao;
  if (situacao !== undefined && !SITUACOES.includes(situacao)) return null;
  const limite = input.limite === undefined ? 50 : Number(input.limite);
  const offset = input.offset === undefined ? 0 : Number(input.offset);
  if (!Number.isInteger(limite) || limite < 1 || limite > 100
    || !Number.isInteger(offset) || offset < 0) return null;
  return { situacao, limite, offset };
}

function createPendenciaService({ pool, auditoriaService }) {
  const repository = createPendenciaRepository(pool);

  async function auditar({ usuarioId, entidadeId, acao, detalhes, request }) {
    await auditoriaService?.registrarEvento({
      usuarioId,
      entidade: 'pendencias',
      entidadeId,
      acao,
      detalhes,
      request,
    });
  }

  async function validarCaso(codigo) {
    const caso = await repository.findCaseByCode(codigo);
    if (!caso) throw new NotFoundError('Caso não encontrado.');
    return caso;
  }

  return {
    async criar(codigo, input, usuarioId, request) {
      validarObjeto(input, ['categoria', 'descricao'], 'Dados da pendência inválidos.');
      const campos = {};
      const categoria = validarTexto(input.categoria, MAX_CATEGORIA, 'categoria', campos);
      const descricao = validarTexto(input.descricao, MAX_TEXTO, 'descricao', campos);
      if (Object.keys(campos).length) throw new ValidationError('Dados da pendência inválidos.', campos);

      const caso = await validarCaso(codigo);
      const pendencia = await repository.create({
        casoId: caso.id,
        categoria,
        descricao,
        responsavelId: usuarioId,
      });
      await auditar({
        usuarioId,
        entidadeId: pendencia.id,
        acao: EVENTOS.PENDENCY_CREATED,
        detalhes: { casoId: caso.id },
        request,
      });
      return pendencia;
    },

    async listarPorCaso(codigo, usuarioId, request) {
      const caso = await validarCaso(codigo);
      const pendencias = await repository.listByCase(caso.id);
      await auditar({
        usuarioId,
        acao: EVENTOS.PENDENCY_LISTED,
        detalhes: { casoId: caso.id },
        request,
      });
      return pendencias;
    },

    async listarFila(input, usuarioId, request) {
      const filtro = parseFiltro(input);
      if (!filtro) throw new ValidationError('Parâmetros de consulta inválidos.');
      const pendencias = await repository.list(filtro);
      await auditar({
        usuarioId,
        acao: EVENTOS.PENDENCY_LISTED,
        detalhes: { situacao: filtro.situacao || null },
        request,
      });
      return pendencias;
    },

    async resolver(id, input, usuarioId, request) {
      validarObjeto(input, ['justificativa'], 'Dados da resolução inválidos.');
      const campos = {};
      const justificativa = validarTexto(input.justificativa, MAX_TEXTO, 'justificativa', campos);
      if (Object.keys(campos).length) throw new ValidationError('Dados da resolução inválidos.', campos);

      const resultado = await repository.resolve({ id, responsavelId: usuarioId, justificativa });
      if (!resultado.pendencia) throw new NotFoundError('Pendência não encontrada.');
      if (!resultado.alterada) throw new ConflictError('Pendência já resolvida.');
      await auditar({
        usuarioId,
        entidadeId: id,
        acao: EVENTOS.PENDENCY_RESOLVED,
        detalhes: { casoCodigo: resultado.pendencia.caso.codigo },
        request,
      });
      return resultado.pendencia;
    },
  };
}

module.exports = { createPendenciaService, MAX_CATEGORIA, MAX_TEXTO, SITUACOES, parseFiltro };
