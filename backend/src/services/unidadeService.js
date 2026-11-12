const { ValidationError, NotFoundError, ConflictError } = require('../errors');

// Catálogo aprovado para a manutenção administrativa de unidades.
const TIPOS_UNIDADE = ['UBS', 'CTA', 'MATERNIDADE'];
const CNES_PATTERN = /^[A-Z0-9]{7}$/;

function lancarSeInvalido(campos) {
  if (Object.keys(campos).length) throw new ValidationError('Dados inválidos.', campos);
}

function normalizarDados(input, { partial = false } = {}) {
  const campos = {};
  const values = {};
  const allowed = new Set(['nome', 'cnes', 'tipo']);
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Dados inválidos.', { geral: 'Informe os dados da unidade.' });
  }
  if (Object.keys(input).some((key) => !allowed.has(key))) {
    throw new ValidationError('Dados inválidos.', { geral: 'Campo não permitido.' });
  }

  if (!partial || Object.hasOwn(input, 'nome')) {
    const nome = typeof input.nome === 'string' ? input.nome.trim() : '';
    if (!nome || nome.length > 150) campos.nome = 'Informe o nome da unidade (até 150 caracteres).';
    else values.nome = nome;
  }

  if (Object.hasOwn(input, 'cnes')) {
    if (input.cnes === null) values.cnes = null;
    else {
      const cnes = typeof input.cnes === 'string' ? input.cnes.trim().toUpperCase() : '';
      if (!CNES_PATTERN.test(cnes)) campos.cnes = 'CNES deve conter 7 caracteres alfanuméricos.';
      else values.cnes = cnes;
    }
  } else if (!partial) {
    values.cnes = null;
  }

  if (Object.hasOwn(input, 'tipo')) {
    if (input.tipo === null) values.tipo = null;
    else {
      const tipo = typeof input.tipo === 'string' ? input.tipo.trim().toUpperCase() : '';
      if (!TIPOS_UNIDADE.includes(tipo)) campos.tipo = `Tipo inválido. Valores permitidos: ${TIPOS_UNIDADE.join(', ')}.`;
      else values.tipo = tipo;
    }
  } else if (!partial) {
    values.tipo = null;
  }

  if (partial && Object.keys(values).length === 0 && Object.keys(campos).length === 0) campos.geral = 'Informe ao menos um campo para atualização.';
  lancarSeInvalido(campos);
  return values;
}

function isDuplicateCnes(error) {
  return error?.code === 'ER_DUP_ENTRY';
}

function createUnidadeService(unidadeRepository) {
  async function obterOuFalhar(id) {
    const unidade = await unidadeRepository.findById(id);
    if (!unidade) throw new NotFoundError('Unidade não encontrada.');
    return unidade;
  }

  async function executarComConflito(operation) {
    try {
      return await operation();
    } catch (error) {
      if (isDuplicateCnes(error)) throw new ConflictError('CNES já cadastrado.');
      throw error;
    }
  }

  return {
    async criar(input) {
      const values = normalizarDados(input);
      return executarComConflito(() => unidadeRepository.create(values));
    },
    async atualizar(id, input) {
      await obterOuFalhar(id);
      const values = normalizarDados(input, { partial: true });
      return executarComConflito(() => unidadeRepository.update(id, values));
    },
    async alterarStatus(id, ativa) {
      if (typeof ativa !== 'boolean') throw new ValidationError('Dados inválidos.', { ativa: 'Informe true ou false.' });
      const atual = await obterOuFalhar(id);
      if (atual.ativa === ativa) return atual;
      return unidadeRepository.setActive(id, ativa);
    },
  };
}

module.exports = { createUnidadeService, TIPOS_UNIDADE };
