const { createPosPartoRepository } = require('../repositories/posPartoRepository');
const { ValidationError, NotFoundError, ConflictError } = require('../errors');
const { EVENTOS } = require('./auditoriaService');

const SITUACOES = ['EM_ACOMPANHAMENTO', 'ENCAMINHADO', 'ENCERRADO'];
const TRANSICOES = new Set([
  'EM_ACOMPANHAMENTO:ENCAMINHADO', 'EM_ACOMPANHAMENTO:ENCERRADO',
  'ENCAMINHADO:EM_ACOMPANHAMENTO', 'ENCAMINHADO:ENCERRADO',
  'ENCERRADO:EM_ACOMPANHAMENTO',
]);

function validarObjeto(input, allowed) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !allowed.includes(key))) {
    throw new ValidationError('Dados do pós-parto inválidos.');
  }
}

function texto(value, min, max, field, campos, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) campos[field] = `Informe um texto de ${min} a ${max} caracteres.`;
    return null;
  }
  if (typeof value !== 'string') { campos[field] = `Informe um texto de ${min} a ${max} caracteres.`; return null; }
  const normalized = value.trim();
  if (normalized.length < min || normalized.length > max) { campos[field] = `Informe um texto de ${min} a ${max} caracteres.`; return null; }
  return normalized;
}

function dataValida(value, campos) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) { campos.dataEvento = 'Informe uma data válida no formato YYYY-MM-DD.'; return null; }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) { campos.dataEvento = 'Informe uma data válida no formato YYYY-MM-DD.'; return null; }
  return value;
}

function dadosCriacao(input) {
  validarObjeto(input, ['dataEvento', 'situacao', 'destinoEncaminhamento', 'justificativa', 'observacao']);
  const campos = {};
  const dataEvento = dataValida(input.dataEvento, campos);
  const situacao = input.situacao;
  if (!SITUACOES.includes(situacao)) campos.situacao = 'Situação inválida.';
  const encaminhado = situacao === 'ENCAMINHADO';
  const encerrado = situacao === 'ENCERRADO';
  const destinoEncaminhamento = texto(input.destinoEncaminhamento, 3, 150, 'destinoEncaminhamento', campos, { required: encaminhado });
  const justificativa = texto(input.justificativa, 3, 500, 'justificativa', campos, { required: encaminhado || encerrado });
  const observacao = texto(input.observacao, 0, 500, 'observacao', campos);
  if (Object.keys(campos).length) throw new ValidationError('Dados do pós-parto inválidos.', campos);
  return { dataEvento, situacao, destinoEncaminhamento: encaminhado ? destinoEncaminhamento : null, justificativa, observacao };
}

function dadosTransicao(input) {
  validarObjeto(input, ['situacao', 'destinoEncaminhamento', 'justificativa', 'observacao']);
  const campos = {};
  const situacao = input.situacao;
  if (!SITUACOES.includes(situacao)) campos.situacao = 'Situação inválida.';
  const destinoEncaminhamento = texto(input.destinoEncaminhamento, 3, 150, 'destinoEncaminhamento', campos, { required: situacao === 'ENCAMINHADO' });
  const justificativa = texto(input.justificativa, 3, 500, 'justificativa', campos, { required: true });
  const observacao = texto(input.observacao, 0, 500, 'observacao', campos);
  if (Object.keys(campos).length) throw new ValidationError('Dados do pós-parto inválidos.', campos);
  return { situacao, destinoEncaminhamento: situacao === 'ENCAMINHADO' ? destinoEncaminhamento : null, justificativa, observacao };
}

function createPosPartoService({ pool, auditoriaService }) {
  async function transaction(operation) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await operation(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      if (error?.code === 'ER_DUP_ENTRY') throw new ConflictError('Caso já possui acompanhamento pós-parto.');
      throw error;
    } finally { connection.release(); }
  }
  async function auditar({ usuarioId, caso, acompanhamento, acao, situacaoAnterior, situacaoNova, request }) {
    await auditoriaService?.registrarEvento({
      usuarioId, entidade: 'acompanhamentos_pos_parto', entidadeId: acompanhamento.id, acao,
      detalhes: { casoId: caso.id, casoCodigo: caso.codigo, acompanhamentoId: acompanhamento.id, situacaoAnterior, situacaoNova }, request,
    });
  }
  async function casoOuFalha(repository, codigo) {
    const caso = await repository.findCaseByCode(codigo);
    if (!caso) throw new NotFoundError('Caso não encontrado.');
    return caso;
  }
  return {
    async consultar(codigo) {
      const repository = createPosPartoRepository(pool);
      const caso = await casoOuFalha(repository, codigo);
      const acompanhamento = await repository.findByCaseId(caso.id);
      return { acompanhamento, historico: acompanhamento ? await repository.listHistory(acompanhamento.id) : [] };
    },
    async criar(codigo, input, usuarioId, request) {
      const values = dadosCriacao(input);
      const result = await transaction(async (connection) => {
        const repository = createPosPartoRepository(connection);
        const caso = await casoOuFalha(repository, codigo);
        if (await repository.findByCaseId(caso.id)) throw new ConflictError('Caso já possui acompanhamento pós-parto.');
        const acompanhamento = await repository.create({ ...values, casoId: caso.id, criadoPorId: usuarioId });
        const historico = await repository.createHistory({
          acompanhamentoId: acompanhamento.id, acao: EVENTOS.POS_PARTO_CRIADO, situacaoAnterior: null,
          situacaoNova: values.situacao, destinoEncaminhamento: values.destinoEncaminhamento,
          justificativa: values.justificativa, executadoPorId: usuarioId,
        });
        return { caso, acompanhamento, historico };
      });
      await auditar({ usuarioId, ...result, acao: EVENTOS.POS_PARTO_CRIADO, situacaoAnterior: null, situacaoNova: result.acompanhamento.situacao, request });
      return { acompanhamento: result.acompanhamento, historico: [result.historico] };
    },
    async alterarSituacao(codigo, input, usuarioId, request) {
      const values = dadosTransicao(input);
      const result = await transaction(async (connection) => {
        const repository = createPosPartoRepository(connection);
        const caso = await casoOuFalha(repository, codigo);
        const anterior = await repository.findByCaseId(caso.id);
        if (!anterior) throw new NotFoundError('Acompanhamento pós-parto não encontrado.');
        if (!TRANSICOES.has(`${anterior.situacao}:${values.situacao}`)) throw new ConflictError('Transição de situação não permitida.');
        const acompanhamento = await repository.updateSituation({ id: anterior.id, ...values });
        const acao = anterior.situacao === 'ENCERRADO' && values.situacao === 'EM_ACOMPANHAMENTO'
          ? EVENTOS.POS_PARTO_REABERTO : EVENTOS.POS_PARTO_SITUACAO_ALTERADA;
        const historico = await repository.createHistory({
          acompanhamentoId: acompanhamento.id, acao, situacaoAnterior: anterior.situacao,
          situacaoNova: values.situacao, destinoEncaminhamento: values.destinoEncaminhamento,
          justificativa: values.justificativa, executadoPorId: usuarioId,
        });
        return { caso, acompanhamento, historico, acao, situacaoAnterior: anterior.situacao };
      });
      await auditar({ usuarioId, ...result, situacaoNova: result.acompanhamento.situacao, request });
      return { acompanhamento: result.acompanhamento, historico: [result.historico] };
    },
  };
}

module.exports = { createPosPartoService, SITUACOES, TRANSICOES };
