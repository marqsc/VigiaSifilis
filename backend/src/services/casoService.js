const { createCasoRepository } = require('../repositories/casoRepository');
const { createPacienteRepository } = require('../repositories/pacienteRepository');

class CasoError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const CPF_INVALIDO = 'Dados do caso inválidos.';
const CPF_PATTERN = /^\d{11}$/;

function validarCpf(cpf) {
  if (!CPF_PATTERN.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digits = [...cpf].map(Number);
  const calculateDigit = (length) => {
    const sum = digits.slice(0, length).reduce((total, digit, index) => total + digit * (length + 1 - index), 0);
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  return calculateDigit(9) === digits[9] && calculateDigit(10) === digits[10];
}

function invalidData() {
  return new CasoError(CPF_INVALIDO, 400);
}

function normalizePatient(patient, { partial = false } = {}) {
  if (!patient || typeof patient !== 'object' || Array.isArray(patient)) throw invalidData();
  const allowed = new Set(['nome', 'cpf', 'contato']);
  if (Object.keys(patient).some((key) => !allowed.has(key))) throw invalidData();
  const normalized = {};

  if (!partial || Object.hasOwn(patient, 'nome')) {
    if (typeof patient.nome !== 'string') throw invalidData();
    normalized.nome = patient.nome.trim();
    if (!normalized.nome || normalized.nome.length > 150) throw invalidData();
  }
  if (!partial || Object.hasOwn(patient, 'cpf')) {
    if (typeof patient.cpf !== 'string') throw invalidData();
    const cpf = patient.cpf.trim();
    if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(cpf)) throw invalidData();
    normalized.cpf = cpf.replace(/\D/g, '');
    if (!validarCpf(normalized.cpf)) throw invalidData();
  }
  if (Object.hasOwn(patient, 'contato')) {
    if (patient.contato !== null && typeof patient.contato !== 'string') throw invalidData();
    normalized.contato = typeof patient.contato === 'string' ? patient.contato.trim() || null : null;
    if (normalized.contato && normalized.contato.length > 30) throw invalidData();
  } else if (!partial) {
    normalized.contato = null;
  }
  if (partial && Object.keys(normalized).length === 0) throw invalidData();
  return normalized;
}

function normalizeCreate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalidData();
  const allowed = new Set(['codigo', 'paciente', 'semanasGestacionais', 'statusAcompanhamento']);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw invalidData();
  if (typeof body.codigo !== 'string') throw invalidData();
  const codigo = body.codigo.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(codigo)) throw invalidData();

  const paciente = normalizePatient(body.paciente);
  const semanasGestacionais = body.semanasGestacionais ?? null;
  if (semanasGestacionais !== null
    && (!Number.isInteger(semanasGestacionais) || semanasGestacionais < 1 || semanasGestacionais > 42)) {
    throw invalidData();
  }
  const statusAcompanhamento = body.statusAcompanhamento ?? 'Acompanhamento ativo';
  if (typeof statusAcompanhamento !== 'string'
    || !statusAcompanhamento.trim() || statusAcompanhamento.trim().length > 60) {
    throw invalidData();
  }
  return { codigo, paciente, semanasGestacionais, statusAcompanhamento: statusAcompanhamento.trim() };
}

function normalizeUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalidData();
  const allowed = new Set(['paciente', 'semanasGestacionais', 'statusAcompanhamento']);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw invalidData();
  const changes = {};

  if (Object.hasOwn(body, 'paciente')) changes.paciente = normalizePatient(body.paciente, { partial: true });
  if (Object.hasOwn(body, 'semanasGestacionais')) {
    if (body.semanasGestacionais !== null
      && (!Number.isInteger(body.semanasGestacionais) || body.semanasGestacionais < 1 || body.semanasGestacionais > 42)) {
      throw invalidData();
    }
    changes.semanasGestacionais = body.semanasGestacionais;
  }
  if (Object.hasOwn(body, 'statusAcompanhamento')) {
    if (typeof body.statusAcompanhamento !== 'string'
      || !body.statusAcompanhamento.trim() || body.statusAcompanhamento.trim().length > 60) {
      throw invalidData();
    }
    changes.statusAcompanhamento = body.statusAcompanhamento.trim();
  }
  if (!Object.keys(changes).length) throw invalidData();
  return changes;
}

function isDuplicateEntry(error) {
  return error?.code === 'ER_DUP_ENTRY';
}

function createCasoService({ pool }) {
  const casoRepository = createCasoRepository(pool);

  async function runTransaction(operation) {
    const connection = await pool.getConnection();
    let started = false;
    try {
      await connection.beginTransaction();
      started = true;
      const result = await operation(connection);
      await connection.commit();
      return result;
    } catch (error) {
      if (started) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          error.rollbackError = rollbackError;
        }
      }
      if (isDuplicateEntry(error)) throw new CasoError('O código do caso ou CPF já está cadastrado.', 409);
      throw error;
    } finally {
      connection.release();
    }
  }

  return {
    async listar({ limite = 50, offset = 0 } = {}) {
      return casoRepository.list({ limite, offset });
    },
    async consultar(codigo) {
      return casoRepository.findByCodigo(codigo);
    },
    async cadastrar(input) {
      const values = normalizeCreate(input);
      return runTransaction(async (connection) => {
        const paciente = await createPacienteRepository(connection).create(values.paciente);
        return createCasoRepository(connection).create({
          codigo: values.codigo,
          pacienteId: paciente.id,
          semanasGestacionais: values.semanasGestacionais,
          statusAcompanhamento: values.statusAcompanhamento,
        });
      });
    },
    async atualizar(codigo, input) {
      const changes = normalizeUpdate(input);
      return runTransaction(async (connection) => {
        const transactionCasoRepository = createCasoRepository(connection);
        const caso = await transactionCasoRepository.findByCodigo(codigo);
        if (!caso) {
          const error = new CasoError('Caso não encontrado.', 404);
          throw error;
        }
        if (changes.paciente) {
          await createPacienteRepository(connection).update(caso.pacienteId, changes.paciente);
        }
        const { paciente, ...caseChanges } = changes;
        return transactionCasoRepository.update(caso.id, caseChanges);
      });
    },
  };
}

module.exports = { createCasoService, CasoError };
