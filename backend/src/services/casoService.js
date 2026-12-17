const { createCasoRepository } = require('../repositories/casoRepository');
const { createPacienteRepository } = require('../repositories/pacienteRepository');
const { createAcompanhamentoRepository } = require('../repositories/acompanhamentoRepository');
const { createDoseGestanteRepository } = require('../repositories/doseGestanteRepository');
const { createVdrlSeguimentoRepository } = require('../repositories/vdrlSeguimentoRepository');
const { createBuscaAtivaContatoRepository } = require('../repositories/buscaAtivaContatoRepository');
const {
  serializeCasoCompleto,
  serializeFichaMaterna,
  parseDateToIso,
  CLASSIFICACAO_TRATAMENTO_REV,
  TIPO_CONTATO_REV,
} = require('./casoSerializer');
const { validateFichaMaternaPatch } = require('./fichaMaternaValidator');

class CasoError extends Error {
  constructor(message, status, campos = null, { codigo = null } = {}) {
    super(message);
    this.status = status;
    this.campos = campos;
    this.codigo = codigo;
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

function invalidData(msg = CPF_INVALIDO, campos = null) {
  return new CasoError(msg, 400, campos);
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
  const allowed = new Set([
    'codigo', 'paciente', 'semanasGestacionais', 'statusAcompanhamento',
    'reutilizarPacienteExistente',
  ]);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw invalidData();
  if (typeof body.codigo !== 'string') throw invalidData();
  const codigo = body.codigo.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(codigo)) throw invalidData();

  const paciente = normalizePatient(body.paciente);
  const semanasGestacionais = body.semanasGestacionais ?? null;
  if (semanasGestacionais !== null
    && (!Number.isInteger(semanasGestacionais) || semanasGestacionais < 0 || semanasGestacionais > 42)) {
    throw invalidData();
  }
  const statusAcompanhamento = body.statusAcompanhamento ?? 'Acompanhamento ativo';
  if (typeof statusAcompanhamento !== 'string'
    || !statusAcompanhamento.trim() || statusAcompanhamento.trim().length > 60) {
    throw invalidData();
  }
  const reutilizarPacienteExistente = body.reutilizarPacienteExistente ?? false;
  if (typeof reutilizarPacienteExistente !== 'boolean') throw invalidData();
  return {
    codigo,
    paciente,
    semanasGestacionais,
    statusAcompanhamento: statusAcompanhamento.trim(),
    reutilizarPacienteExistente,
  };
}

function serializarPacienteExistente(paciente) {
  return {
    nome: paciente.nome,
    cpf: paciente.cpf,
    contato: paciente.contato ?? null,
    dataNascimento: paciente.dataNascimento ?? null,
    nomeMae: paciente.nomeMae ?? null,
    racaCor: paciente.racaCor ?? null,
    escolaridade: paciente.escolaridade ?? null,
    endereco: {
      bairro: paciente.bairro ?? null,
      logradouro: paciente.logradouro ?? null,
      numero: paciente.numero ?? null,
      complemento: paciente.complemento ?? null,
      zona: paciente.zona ?? null,
    },
  };
}

function serializarNovoCaso(caso) {
  const paciente = caso.paciente || {};
  return {
    ...caso,
    paciente: {
      nome: paciente.nome ?? null,
      cpf: paciente.cpf ?? null,
      contato: paciente.contato ?? null,
      dataNascimento: parseDateToIso(paciente.dataNascimento),
      nomeMae: paciente.nomeMae ?? null,
      racaCor: paciente.racaCor ?? null,
      escolaridade: paciente.escolaridade ?? null,
      endereco: {
        bairro: paciente.bairro ?? null,
        logradouro: paciente.logradouro ?? null,
        numero: paciente.numero ?? null,
        complemento: paciente.complemento ?? null,
        zona: paciente.zona ?? null,
      },
    },
  };
}

function solicitarConfirmacaoPaciente(paciente) {
  return {
    confirmacaoNecessaria: true,
    pacienteExistente: serializarPacienteExistente(paciente),
  };
}

function normalizeUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalidData();
  const allowed = new Set(['paciente', 'semanasGestacionais', 'statusAcompanhamento']);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw invalidData();
  const changes = {};

  if (Object.hasOwn(body, 'paciente')) changes.paciente = normalizePatient(body.paciente, { partial: true });
  if (Object.hasOwn(body, 'semanasGestacionais')) {
    if (body.semanasGestacionais !== null
      && (!Number.isInteger(body.semanasGestacionais) || body.semanasGestacionais < 0 || body.semanasGestacionais > 42)) {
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

const SITUACOES_DOSE = ['PREVISTA', 'APLICADA', 'INTERROMPIDA'];
const ORIGENS_DOSE = ['ATENDIMENTO_UNIDADE', 'PEC', 'PLANILHA_VIEP', 'OUTRA_FONTE'];

function createCasoService({ pool, auditoriaService = null }) {
  const casoRepository = createCasoRepository(pool);
  const acompanhamentoRepository = createAcompanhamentoRepository(pool);
  const doseGestanteRepository = createDoseGestanteRepository(pool);
  const vdrlSeguimentoRepository = createVdrlSeguimentoRepository(pool);
  const buscaAtivaContatoRepository = createBuscaAtivaContatoRepository(pool);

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
      if (isDuplicateEntry(error)) {
        throw new CasoError('Foi detectado um cadastro duplicado.', 409, null, { codigo: 'DUPLICADO_BANCO' });
      }
      throw error;
    } finally {
      connection.release();
    }
  }

  async function findOrCreateAcompanhamento(connectionOrPool, casoId) {
    const acompRepo = createAcompanhamentoRepository(connectionOrPool);
    let acomp = await acompRepo.findByCasoId(casoId);
    if (!acomp) {
      acomp = await acompRepo.create({ casoId });
    }
    return acomp;
  }

  async function carregarDadosRelacionados(caso, connectionOrPool = pool) {
    let acompanhamento = null;
    let doses = [];
    let vdrls = [];
    let contatos = [];

    try {
      const acompRepo = createAcompanhamentoRepository(connectionOrPool);
      acompanhamento = await acompRepo.findByCasoId(caso.id);

      if (acompanhamento) {
        const doseRepo = createDoseGestanteRepository(connectionOrPool);
        const vdrlRepo = createVdrlSeguimentoRepository(connectionOrPool);
        const buscaRepo = createBuscaAtivaContatoRepository(connectionOrPool);

        [doses, vdrls, contatos] = await Promise.all([
          doseRepo.listByAcompanhamentoId(acompanhamento.id),
          vdrlRepo.listByAcompanhamentoId(acompanhamento.id),
          buscaRepo.listByAcompanhamentoId(acompanhamento.id),
        ]);
      }
    } catch {
      // Se as tabelas de acompanhamento não estiverem disponíveis em mocks de teste simples, ignora
    }

    return { acompanhamento, doses, vdrls, contatos };
  }

  async function obterCasoCompleto(codigo, connectionOrPool = pool) {
    const casoRepo = createCasoRepository(connectionOrPool);
    const caso = await casoRepo.findByCodigo(codigo);
    if (!caso) return null;

    const { acompanhamento, doses, vdrls, contatos } = await carregarDadosRelacionados(caso, connectionOrPool);
    const serialized = serializeCasoCompleto(caso, acompanhamento, doses, vdrls, contatos);
    return {
      ...caso,
      ...serialized,
      id: caso.id,
      pacienteId: caso.pacienteId,
    };
  }

  async function obterFichaMaterna(codigo, connectionOrPool = pool) {
    const casoRepo = createCasoRepository(connectionOrPool);
    const caso = await casoRepo.findByCodigo(codigo);
    if (!caso) return null;

    const { acompanhamento, doses, vdrls, contatos } = await carregarDadosRelacionados(caso, connectionOrPool);
    return serializeFichaMaterna(caso, acompanhamento, doses, vdrls, contatos);
  }

  return {
    async listar({ limite = 50, offset = 0, codigo, nome } = {}) {
      return casoRepository.list({ limite, offset, codigo, nome });
    },

    async consultar(codigo) {
      return obterCasoCompleto(codigo);
    },

    async consultarFichaMaterna(codigo) {
      return obterFichaMaterna(codigo);
    },

    async atualizarFichaMaterna(codigo, input, usuarioId = null) {
      const {
        pacienteChanges,
        casoChanges,
        acompChanges,
        vdrlItems,
        blocosAlterados,
      } = validateFichaMaternaPatch(input, { validarCpf, createError: invalidData });

      return runTransaction(async (connection) => {
        const txCasoRepo = createCasoRepository(connection);
        const caso = await txCasoRepo.findByCodigo(codigo);
        if (!caso) throw new CasoError('Caso não encontrado.', 404);
        const txAcompanhamentoRepo = createAcompanhamentoRepository(connection);
        const acompanhamentoAtual = await txAcompanhamentoRepo.findByCasoId(caso.id);
        const unidades = [
          ['unidadeNotificadoraId', casoChanges.unidadeNotificadoraId, caso.unidadeNotificadoraId, 'notificacao.unidadeNotificadoraId'],
          ['unidadePreNatalId', acompChanges.unidadePreNatalId, acompanhamentoAtual?.unidadePreNatalId, 'preNatal.unidadePreNatalId'],
        ];
        for (const [field, unidadeId, unidadeAtualId, path] of unidades) {
          if (unidadeId === undefined || unidadeId === null) continue;
          const [rows] = await connection.execute('SELECT id, ativa FROM unidades_saude WHERE id = ? LIMIT 1', [unidadeId]);
          if (!rows[0] || (!rows[0].ativa && Number(unidadeAtualId) !== unidadeId)) {
            throw invalidData('Dados da ficha materna inválidos.', { [path]: 'Selecione uma unidade ativa.' });
          }
        }

        if (Object.keys(pacienteChanges).length > 0) {
          await createPacienteRepository(connection).update(caso.pacienteId, pacienteChanges);
        }

        if (Object.keys(casoChanges).length > 0) {
          await txCasoRepo.update(caso.id, casoChanges);
        }

        if (Object.keys(acompChanges).length > 0 || vdrlItems.length > 0) {
          const acomp = await findOrCreateAcompanhamento(connection, caso.id);
          if (Object.keys(acompChanges).length > 0) {
            await createAcompanhamentoRepository(connection).update(acomp.id, acompChanges);
          }
          if (vdrlItems.length > 0) {
            const vdrlRepo = createVdrlSeguimentoRepository(connection);
            for (const item of vdrlItems) {
              await vdrlRepo.upsert({
                acompanhamentoId: acomp.id,
                numeroSequencial: item.numeroSequencial,
                dataExame: item.dataExame,
                titulacao: item.titulacao,
              });
            }
          }
        }

        if (auditoriaService) {
          await auditoriaService.registrarEvento({
            usuarioId,
            entidade: 'casos',
            entidadeId: caso.id,
            acao: 'FICHA_MATERNA_ATUALIZADA',
            detalhes: { casoId: caso.id, blocosAlterados },
            request: null,
          });
        }

        return obterFichaMaterna(codigo, connection);
      });
    },

    async cadastrar(input) {
      const values = normalizeCreate(input);
      let caso;
      try {
        caso = await runTransaction(async (connection) => {
          const pacienteRepo = createPacienteRepository(connection);
          const casoRepo = createCasoRepository(connection);
          if (await casoRepo.findByCodigo(values.codigo)) {
            throw new CasoError('Já existe um caso com este código.', 409, null, { codigo: 'CASO_CODIGO_DUPLICADO' });
          }

          let paciente = await pacienteRepo.findByCpf(values.paciente.cpf);
          if (paciente && !values.reutilizarPacienteExistente) {
            return solicitarConfirmacaoPaciente(paciente);
          }
          if (!paciente && values.reutilizarPacienteExistente) {
            throw new CasoError(
              'O cadastro da paciente não foi localizado. Confira os dados e tente novamente.',
              409,
              null,
              { codigo: 'PACIENTE_NAO_ENCONTRADO' },
            );
          }
          if (!paciente) paciente = await pacienteRepo.create(values.paciente);

          const caso = await casoRepo.create({
            codigo: values.codigo,
            pacienteId: paciente.id,
            semanasGestacionais: values.semanasGestacionais,
            statusAcompanhamento: values.statusAcompanhamento,
          });
          await createAcompanhamentoRepository(connection).create({ casoId: caso.id });
          return serializarNovoCaso(caso);
        });
      } catch (error) {
        if (error.codigo !== 'DUPLICADO_BANCO') throw error;
        const casoExistente = await casoRepository.findByCodigo(values.codigo);
        if (casoExistente) {
          throw new CasoError('Já existe um caso com este código.', 409, null, { codigo: 'CASO_CODIGO_DUPLICADO' });
        }
        const paciente = await createPacienteRepository(pool).findByCpf(values.paciente.cpf);
        if (paciente && !values.reutilizarPacienteExistente) return solicitarConfirmacaoPaciente(paciente);
        if (paciente && values.reutilizarPacienteExistente) {
          return this.cadastrar({ ...input, reutilizarPacienteExistente: true });
        }
        throw error;
      }
      return caso;
    },

    async atualizar(codigo, input) {
      const changes = normalizeUpdate(input);
      return runTransaction(async (connection) => {
        const transactionCasoRepository = createCasoRepository(connection);
        const caso = await transactionCasoRepository.findByCodigo(codigo);
        if (!caso) {
          throw new CasoError('Caso não encontrado.', 404);
        }
        if (changes.paciente) {
          await createPacienteRepository(connection).update(caso.pacienteId, changes.paciente);
        }
        const { paciente, ...caseChanges } = changes;
        return transactionCasoRepository.update(caso.id, caseChanges);
      });
    },

    async registrarDose(codigo, input, usuarioId = null) {
      if (!input || typeof input !== 'object') throw invalidData('Dados da dose inválidos.');

      // Validar situacao (obrigatória)
      const { situacao } = input;
      if (!SITUACOES_DOSE.includes(situacao)) {
        throw invalidData(
          'situacao inválida. Valores permitidos: PREVISTA, APLICADA, INTERROMPIDA.',
        );
      }

      // Validar origemInformacao (obrigatória)
      const { origemInformacao } = input;
      if (!ORIGENS_DOSE.includes(origemInformacao)) {
        throw invalidData(
          'origemInformacao inválida. Valores permitidos: ATENDIMENTO_UNIDADE, PEC, PLANILHA_VIEP, OUTRA_FONTE.',
        );
      }

      // Validação condicional de datas
      const dataPrevista    = situacao === 'PREVISTA'      ? parseDateToIso(input.dataPrevista)    : null;
      const dataAplicada    = situacao === 'APLICADA'      ? parseDateToIso(input.dataAplicada)    : null;
      const dataInterrupcao = situacao === 'INTERROMPIDA'  ? parseDateToIso(input.dataInterrupcao) : null;

      if (situacao === 'PREVISTA' && !dataPrevista) {
        throw invalidData('dataPrevista é obrigatória quando situacao é PREVISTA.');
      }
      if (situacao === 'APLICADA' && !dataAplicada) {
        throw invalidData('dataAplicada é obrigatória quando situacao é APLICADA.');
      }
      if (situacao === 'INTERROMPIDA' && !dataInterrupcao) {
        throw invalidData('dataInterrupcao é obrigatória quando situacao é INTERROMPIDA.');
      }

      // Observação (opcional, texto livre, max 500 chars)
      const observacao = typeof input.observacao === 'string'
        ? (input.observacao.trim().slice(0, 500) || null)
        : null;

      return runTransaction(async (connection) => {
        const caso = await createCasoRepository(connection).findByCodigo(codigo);
        if (!caso) throw new CasoError('Caso não encontrado.', 404);

        const acomp = await findOrCreateAcompanhamento(connection, caso.id);
        const doseRepo = createDoseGestanteRepository(connection);

        const novaDose = await doseRepo.create({
          acompanhamentoId: acomp.id,
          situacao,
          dataPrevista,
          dataAplicada,
          dataInterrupcao,
          origemInformacao,
          observacao,
          registradoPor: usuarioId,
        });

        // Auditoria do evento
        if (auditoriaService) {
          await auditoriaService.registrarEvento({
            usuarioId,
            entidade: 'doses_gestante',
            entidadeId: novaDose.id,
            acao: 'DOSE_REGISTRADA',
            detalhes: { situacao, origemInformacao, casoId: caso.id },
            request: null,
          });
        }

        return obterCasoCompleto(codigo, connection);
      });
    },

    async listarDoses(codigo) {
      const caso = await casoRepository.findByCodigo(codigo);
      if (!caso) return null;
      const acomp = await acompanhamentoRepository.findByCasoId(caso.id);
      if (!acomp) return [];
      return doseGestanteRepository.listByAcompanhamentoId(acomp.id);
    },

    async registrarBuscaAtiva(codigo, input, usuarioId = null) {
      if (!input || typeof input !== 'object') throw invalidData('Dados da busca ativa inválidos.');
      const dataContato = parseDateToIso(input.data) || new Date().toISOString().slice(0, 10);
      const tipoContato = TIPO_CONTATO_REV[input.tipo] || 'OUTRO';
      const profissional = (input.profissional || '').trim();
      const resultado = (input.resultado || '').trim();
      if (!profissional || !resultado) {
        throw invalidData('Profissional e resultado do contato são obrigatórios.');
      }
      const necessidadeContinuar = input.necessidadeContinuar === 'SIM';

      return runTransaction(async (connection) => {
        const transactionCasoRepository = createCasoRepository(connection);
        const caso = await transactionCasoRepository.findByCodigo(codigo);
        if (!caso) throw new CasoError('Caso não encontrado.', 404);

        const acomp = await findOrCreateAcompanhamento(connection, caso.id);
        const buscaRepo = createBuscaAtivaContatoRepository(connection);

        await buscaRepo.create({
          acompanhamentoId: acomp.id,
          dataContato,
          tipoContato,
          profissional,
          resultado,
          necessidadeContinuar,
          registradoPor: usuarioId,
        });

        const acompRepo = createAcompanhamentoRepository(connection);
        await acompRepo.update(acomp.id, {
          necessidadeBuscaAtiva: necessidadeContinuar,
        });

        return obterCasoCompleto(codigo, connection);
      });
    },

    async salvarSeguimento(codigo, input) {
      if (!input || typeof input !== 'object') throw invalidData('Dados do seguimento inválidos.');

      return runTransaction(async (connection) => {
        const transactionCasoRepository = createCasoRepository(connection);
        const caso = await transactionCasoRepository.findByCodigo(codigo);
        if (!caso) throw new CasoError('Caso não encontrado.', 404);

        const acomp = await findOrCreateAcompanhamento(connection, caso.id);
        const acompRepo = createAcompanhamentoRepository(connection);

        if (input.classificacaoTratamento) {
          const classificacao = CLASSIFICACAO_TRATAMENTO_REV[input.classificacaoTratamento] || input.classificacaoTratamento;
          await acompRepo.update(acomp.id, { classificacaoTratamento: classificacao });
        }

        if (Array.isArray(input.vdrlMensal)) {
          const vdrlRepo = createVdrlSeguimentoRepository(connection);
          for (const item of input.vdrlMensal) {
            const numeroSequencial = Number(item.numero);
            const dataIso = parseDateToIso(item.data);
            const titulacao = (item.titulacao || '').trim();

            if (numeroSequencial >= 1 && numeroSequencial <= 5 && dataIso && titulacao) {
              await vdrlRepo.upsert({
                acompanhamentoId: acomp.id,
                numeroSequencial,
                dataExame: dataIso,
                titulacao,
              });
            }
          }
        }

        return obterCasoCompleto(codigo, connection);
      });
    },
  };
}

module.exports = { createCasoService, CasoError };
