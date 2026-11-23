const { createPendenciaRepository } = require('../repositories/pendenciaRepository');
const { ValidationError, NotFoundError, ConflictError } = require('../errors');
const { EVENTOS } = require('./auditoriaService');

const MAX_CATEGORIA = 60;
const MIN_TEXTO = 3;
const MAX_TEXTO = 500;
const SITUACOES = ['ABERTA', 'RESOLVIDA'];

function validarObjeto(input, allowed, mensagem) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some((key) => !allowed.includes(key))) {
    throw new ValidationError(mensagem);
  }
}

function validarTexto(value, min, max, field, campos) {
  if (typeof value !== 'string') {
    campos[field] = `Informe um texto de ${min} a ${max} caracteres.`;
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    campos[field] = `Informe um texto de ${min} a ${max} caracteres.`;
    return null;
  }
  return trimmed;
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
      const categoria = validarTexto(input.categoria, 1, MAX_CATEGORIA, 'categoria', campos);
      const descricao = validarTexto(input.descricao, MIN_TEXTO, MAX_TEXTO, 'descricao', campos);
      if (Object.keys(campos).length) throw new ValidationError('Dados da pendência inválidos.', campos);

      const caso = await validarCaso(codigo);
      const pendencia = await repository.create({
        casoId: caso.id,
        categoria,
        descricao,
        criadoPorId: usuarioId,
      });
      await auditar({
        usuarioId,
        entidadeId: pendencia.id,
        acao: EVENTOS.PENDENCIA_CRIADA,
        detalhes: { casoId: caso.id, casoCodigo: caso.codigo, pendenciaId: pendencia.id },
        request,
      });
      return pendencia;
    },

    async listarPorCaso(codigo, query = {}, usuarioId, request) {
      const allowed = ['situacao'];
      if (query && Object.keys(query).some((key) => !allowed.includes(key))) {
        throw new ValidationError('Parâmetros de consulta inválidos.');
      }
      if (query?.situacao !== undefined && !SITUACOES.includes(query.situacao)) {
        throw new ValidationError('Parâmetros de consulta inválidos.');
      }
      const caso = await validarCaso(codigo);
      const pendencias = await repository.listByCase(caso.id, { situacao: query?.situacao });
      return pendencias;
    },

    async listarFila(input, usuarioId, request) {
      const filtro = parseFiltro(input);
      if (!filtro) throw new ValidationError('Parâmetros de consulta inválidos.');
      const pendencias = await repository.list(filtro);
      return pendencias;
    },

    async resolver(codigo, id, input, usuarioId, request) {
      validarObjeto(input, ['evidenciaResolucao'], 'Dados da resolução inválidos.');
      const campos = {};
      const evidenciaResolucao = validarTexto(input.evidenciaResolucao, MIN_TEXTO, MAX_TEXTO, 'evidenciaResolucao', campos);
      if (Object.keys(campos).length) throw new ValidationError('Dados da resolução inválidos.', campos);

      const caso = await validarCaso(codigo);
      const pendenciaExistente = await repository.findByCasoIdAndId(caso.id, id);
      if (!pendenciaExistente) throw new NotFoundError('Pendência não encontrada.');
      if (pendenciaExistente.situacao !== 'ABERTA') throw new ConflictError('Pendência já resolvida.');

      const resultado = await repository.resolve({
        casoId: caso.id,
        id,
        resolvidoPorId: usuarioId,
        evidenciaResolucao,
      });
      if (!resultado.pendencia) throw new NotFoundError('Pendência não encontrada.');
      if (!resultado.alterada) throw new ConflictError('Pendência já resolvida.');

      await auditar({
        usuarioId,
        entidadeId: id,
        acao: EVENTOS.PENDENCIA_RESOLVIDA,
        detalhes: { casoId: caso.id, casoCodigo: caso.codigo, pendenciaId: id },
        request,
      });
      return resultado.pendencia;
    },
  };
}

module.exports = {
  createPendenciaService,
  MAX_CATEGORIA,
  MIN_TEXTO,
  MAX_TEXTO,
  SITUACOES,
  parseFiltro,
};
