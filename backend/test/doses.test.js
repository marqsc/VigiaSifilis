const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');

const config = {
  corsOrigin: 'http://localhost:3000',
  jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
  jwtExpiresIn: '8h',
};

const validPatient = { nome: 'Gestante de teste', cpf: '529.982.247-25', contato: '(71) 99999-0000' };

// ---------------------------------------------------------------------------
// Pool em memória reutilizável (cópia isolada por createPool())
// ---------------------------------------------------------------------------
function createPool() {
  const state = {
    pacientes: [],
    casos: [],
    acompanhamentos: [],
    doses: [],
    vdrls: [],
    contatos: [],
    auditoria: [],
    nextPatientId: 1,
    nextCaseId: 1,
    nextAcompId: 1,
    nextDoseId: 1,
    nextVdrlId: 1,
    nextContatoId: 1,
  };

  async function execute(sql, params = []) {
    const normalizedSql = sql.replace(/\s+/g, ' ').trim();

    if (normalizedSql.startsWith('INSERT INTO pacientes')) {
      const [nome, cpf, contato] = params;
      if (state.pacientes.some((p) => p.cpf === cpf)) {
        const error = new Error('Duplicate CPF'); error.code = 'ER_DUP_ENTRY'; throw error;
      }
      const patient = { id: state.nextPatientId++, nome, cpf, contato, criado_em: '2026-10-01', atualizado_em: '2026-10-01' };
      state.pacientes.push(patient);
      return [{ insertId: patient.id }];
    }
    if (normalizedSql.startsWith('SELECT * FROM pacientes WHERE id =')) {
      return [[state.pacientes.find((p) => p.id === params[0])].filter(Boolean)];
    }
    if (normalizedSql.startsWith('SELECT * FROM pacientes WHERE cpf =')) {
      return [[state.pacientes.find((p) => p.cpf === params[0])].filter(Boolean)];
    }
    if (normalizedSql.startsWith('INSERT INTO casos')) {
      const [codigo, pacienteId, semanasGestacionais, statusAcompanhamento] = params;
      if (state.casos.some((c) => c.codigo === codigo)) {
        const error = new Error('Duplicate case code'); error.code = 'ER_DUP_ENTRY'; throw error;
      }
      const caso = {
        id: state.nextCaseId++, codigo, paciente_id: pacienteId,
        semanas_gestacionais: semanasGestacionais, status_acompanhamento: statusAcompanhamento,
        criado_em: '2026-10-01', atualizado_em: '2026-10-01',
      };
      state.casos.push(caso);
      return [{ insertId: caso.id }];
    }
    if (normalizedSql.startsWith('UPDATE pacientes SET')) {
      const assignments = [...normalizedSql.matchAll(/([a-z_]+) = \?/g)].map((m) => m[1]);
      const id = params[params.length - 1];
      const patient = state.pacientes.find((r) => r.id === id);
      if (patient) assignments.forEach((field, index) => { patient[field] = params[index]; });
      return [{}];
    }
    if (normalizedSql.startsWith('UPDATE casos SET')) {
      const assignments = [...normalizedSql.matchAll(/([a-z_]+) = \?/g)].map((m) => m[1]);
      const id = params[params.length - 1];
      const caso = state.casos.find((r) => r.id === id);
      if (caso) assignments.forEach((field, index) => { caso[field] = params[index]; });
      return [{}];
    }
    if (normalizedSql.startsWith('SELECT c.id')) {
      let selected = [...state.casos];
      if (normalizedSql.includes('WHERE c.id =')) selected = selected.filter((c) => c.id === params[0]);
      if (normalizedSql.includes('WHERE c.codigo =')) selected = selected.filter((c) => c.codigo === params[0]);
      selected = selected.filter((c) => state.pacientes.some((p) => p.id === c.paciente_id));
      if (normalizedSql.includes('ORDER BY')) selected = selected.slice(params[1], params[1] + params[0]);
      return [selected.map((caso) => {
        const patient = state.pacientes.find((r) => r.id === caso.paciente_id);
        return {
          id: caso.id, codigo: caso.codigo, pacienteId: caso.paciente_id,
          semanasGestacionais: caso.semanas_gestacionais, statusAcompanhamento: caso.status_acompanhamento,
          criadoEm: caso.criado_em, atualizadoEm: caso.atualizado_em,
          paciente_id: patient.id, paciente_nome: patient.nome, paciente_cpf: patient.cpf,
          paciente_contato: patient.contato, paciente_criado_em: patient.criado_em,
          paciente_atualizado_em: patient.atualizado_em,
        };
      })];
    }

    // Acompanhamentos
    if (normalizedSql.startsWith('SELECT a.id,') && normalizedSql.includes('FROM acompanhamentos a LEFT JOIN unidades_saude')) {
      const found = normalizedSql.includes('WHERE a.caso_id =')
        ? state.acompanhamentos.find((a) => a.caso_id === params[0])
        : state.acompanhamentos.find((a) => a.id === params[0]);
      return [[found ? {
        ...found,
        unidade_pre_natal_id: found.unidade_pre_natal_id ?? null,
        unidadePreNatalNome: null,
        unidadePreNatalAtiva: null,
      } : undefined].filter(Boolean)];
    }
    if (normalizedSql.startsWith('SELECT id,') && normalizedSql.includes('FROM acompanhamentos WHERE caso_id =')) {
      const found = state.acompanhamentos.find((a) => a.caso_id === params[0]);
      return [[found].filter(Boolean)];
    }
    if (normalizedSql.startsWith('SELECT id,') && normalizedSql.includes('FROM acompanhamentos WHERE id =')) {
      const found = state.acompanhamentos.find((a) => a.id === params[0]);
      return [[found].filter(Boolean)];
    }
    if (normalizedSql.startsWith('INSERT INTO acompanhamentos')) {
      const columns = [...normalizedSql.matchAll(/([a-z_]+)/g)].map((m) => m[1])
        .filter((c) => c !== 'insert' && c !== 'into' && c !== 'acompanhamentos' && c !== 'values');
      const item = { id: state.nextAcompId++ };
      columns.forEach((col, idx) => { item[col] = params[idx]; });
      state.acompanhamentos.push(item);
      return [{ insertId: item.id }];
    }
    if (normalizedSql.startsWith('UPDATE acompanhamentos SET')) {
      const assignments = [...normalizedSql.matchAll(/([a-z_]+) = \?/g)].map((m) => m[1]);
      const id = params[params.length - 1];
      const acomp = state.acompanhamentos.find((r) => r.id === id);
      if (acomp) assignments.forEach((field, index) => { acomp[field] = params[index]; });
      return [{}];
    }

    // Doses (contrato SCRUM-50 — append-only)
    if (normalizedSql.startsWith('SELECT * FROM doses_gestante WHERE acompanhamento_id = ? ORDER BY criado_em')) {
      return [state.doses.filter((d) => d.acompanhamento_id === params[0])];
    }
    if (normalizedSql.startsWith('SELECT * FROM doses_gestante WHERE id = ?')) {
      return [[state.doses.find((d) => d.id === params[0])].filter(Boolean)];
    }
    if (normalizedSql.includes('INSERT INTO doses_gestante')) {
      const [acompanhamentoId, situacao, dataPrevista, dataAplicada, dataInterrupcao, origemInformacao, observacao, regPor] = params;
      const item = {
        id: state.nextDoseId++,
        acompanhamento_id: acompanhamentoId,
        situacao,
        data_prevista:    dataPrevista,
        data_aplicada:    dataAplicada,
        data_interrupcao: dataInterrupcao,
        origem_informacao: origemInformacao,
        observacao,
        registrado_por: regPor,
        criado_em: new Date().toISOString(),
      };
      state.doses.push(item);
      return [{ insertId: item.id }];
    }

    // VDRL
    if (normalizedSql.startsWith('SELECT * FROM vdrl_seguimento WHERE acompanhamento_id = ? ORDER BY numero_sequencial')) {
      return [state.vdrls.filter((v) => v.acompanhamento_id === params[0]).sort((a, b) => a.numero_sequencial - b.numero_sequencial)];
    }
    if (normalizedSql.startsWith('SELECT * FROM vdrl_seguimento WHERE acompanhamento_id = ? AND numero_sequencial = ?')) {
      return [[state.vdrls.find((v) => v.acompanhamento_id === params[0] && v.numero_sequencial === params[1])].filter(Boolean)];
    }
    if (normalizedSql.includes('INSERT INTO vdrl_seguimento')) {
      const [acompanhamentoId, numeroSequencial, dataExame, titulacao] = params;
      let existing = state.vdrls.find((v) => v.acompanhamento_id === acompanhamentoId && v.numero_sequencial === numeroSequencial);
      if (!existing) {
        existing = { id: state.nextVdrlId++, acompanhamento_id: acompanhamentoId, numero_sequencial: numeroSequencial };
        state.vdrls.push(existing);
      }
      Object.assign(existing, { data_exame: dataExame, titulacao });
      return [{ insertId: existing.id }];
    }

    // Busca Ativa
    if (normalizedSql.startsWith('SELECT * FROM busca_ativa_contatos WHERE acompanhamento_id = ? ORDER BY data_contato DESC')) {
      return [state.contatos.filter((c) => c.acompanhamento_id === params[0])];
    }
    if (normalizedSql.startsWith('SELECT * FROM busca_ativa_contatos WHERE id =')) {
      return [[state.contatos.find((c) => c.id === params[0])].filter(Boolean)];
    }
    if (normalizedSql.includes('INSERT INTO busca_ativa_contatos')) {
      const [acompanhamentoId, dataContato, tipoContato, profissional, resultado, necessidadeContinuar, registradoPor] = params;
      const item = {
        id: state.nextContatoId++, acompanhamento_id: acompanhamentoId,
        data_contato: dataContato, tipo_contato: tipoContato,
        profissional, resultado, necessidade_continuar: necessidadeContinuar, registrado_por: registradoPor,
      };
      state.contatos.push(item);
      return [{ insertId: item.id }];
    }

    if (normalizedSql.startsWith('INSERT INTO auditoria')) return [{ insertId: 1 }];
    throw new Error(`SQL não suportado no teste: ${normalizedSql}`);
  }

  return {
    state,
    async execute(sql, params) { return execute(sql, params); },
    async query(sql) { return sql.includes('COUNT(*)') ? [[{ total: 0 }]] : [[]]; },
    async getConnection() {
      let snapshot;
      return {
        execute,
        async beginTransaction() { snapshot = structuredClone(state); },
        async commit() { snapshot = undefined; },
        async rollback() {
          for (const key of Object.keys(state)) delete state[key];
          Object.assign(state, snapshot);
        },
        release() {},
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function request(app, path, { perfil, ...options } = {}) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const headers = { ...(options.headers || {}) };
    if (perfil) {
      const token = jwt.sign({ perfil }, config.jwtSecret, {
        subject: '1', algorithm: 'HS256', expiresIn: '8h',
      });
      headers.authorization = `Bearer ${token}`;
    }
    return await fetch(`http://127.0.0.1:${server.address().port}${path}`, { ...options, headers });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function json(method, body, perfil) {
  return { method, perfil, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}

function createTestApp(pool = createPool()) {
  return { app: createApp({ config, authService: {}, pool }), pool };
}

// Payload válido de dose APLICADA
const doseAplicada = {
  situacao: 'APLICADA',
  dataAplicada: '2026-08-12',
  origemInformacao: 'ATENDIMENTO_UNIDADE',
};

// Payload válido de dose PREVISTA
const dosePrevista = {
  situacao: 'PREVISTA',
  dataPrevista: '2026-08-20',
  origemInformacao: 'PEC',
};

// Payload válido de dose INTERROMPIDA
const doseInterrompida = {
  situacao: 'INTERROMPIDA',
  dataInterrupcao: '2026-08-15',
  origemInformacao: 'PLANILHA_VIEP',
  observacao: 'Paciente não compareceu.',
};

// Cria um caso base e retorna o app+pool prontos para testes de dose
async function setupComCaso() {
  const { app, pool } = createTestApp();
  await request(app, '/api/casos', json('POST', {
    codigo: 'VS-0001', paciente: validPatient, semanasGestacionais: 28,
  }, 'ADMINISTRADOR'));
  return { app, pool };
}

// ---------------------------------------------------------------------------
// Testes de fluxos válidos
// ---------------------------------------------------------------------------

test('doses — POST situacao=APLICADA registra evento no histórico', async () => {
  const { app, pool } = await setupComCaso();

  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', doseAplicada, 'ADMINISTRADOR'));
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.caso.codigo, 'VS-0001');
  assert.equal(body.caso.tratamento.doses.length, 1);
  assert.equal(body.caso.tratamento.doses[0].situacao, 'APLICADA');
  assert.equal(body.caso.tratamento.doses[0].dataAplicada, '12/08/2026');
  assert.equal(body.caso.tratamento.doses[0].dataPrevista, null);
  assert.equal(body.caso.tratamento.doses[0].dataInterrupcao, null);
  assert.equal(body.caso.tratamento.doses[0].origemInformacao, 'ATENDIMENTO_UNIDADE');
  assert.equal(pool.state.doses.length, 1);
});

test('doses — POST situacao=PREVISTA registra evento no histórico', async () => {
  const { app, pool } = await setupComCaso();

  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', dosePrevista, 'VIGILANCIA_EPIDEMIOLOGICA'));
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.caso.tratamento.doses[0].situacao, 'PREVISTA');
  assert.equal(body.caso.tratamento.doses[0].dataPrevista, '20/08/2026');
  assert.equal(body.caso.tratamento.doses[0].dataAplicada, null);
  assert.equal(pool.state.doses.length, 1);
});

test('doses — POST situacao=INTERROMPIDA registra evento com observacao', async () => {
  const { app, pool } = await setupComCaso();

  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', doseInterrompida, 'ADMINISTRADOR'));
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.caso.tratamento.doses[0].situacao, 'INTERROMPIDA');
  assert.equal(body.caso.tratamento.doses[0].dataInterrupcao, '15/08/2026');
  assert.equal(body.caso.tratamento.doses[0].observacao, 'Paciente não compareceu.');
  assert.equal(pool.state.doses.length, 1);
});

test('doses — múltiplos eventos append-only (histórico cresce sem sobrescrever)', async () => {
  const { app, pool } = await setupComCaso();

  await request(app, '/api/casos/VS-0001/doses', json('POST', dosePrevista, 'ADMINISTRADOR'));
  await request(app, '/api/casos/VS-0001/doses', json('POST', doseAplicada, 'ADMINISTRADOR'));

  // Ambos os eventos devem estar no histórico
  assert.equal(pool.state.doses.length, 2);

  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', doseInterrompida, 'VIGILANCIA_EPIDEMIOLOGICA'));
  assert.equal(res.status, 200);
  assert.equal(pool.state.doses.length, 3);

  const listRes = await request(app, '/api/casos/VS-0001/doses', { perfil: 'ADMINISTRADOR' });
  assert.equal(listRes.status, 200);
  const { doses } = await listRes.json();
  assert.equal(doses.length, 3);
});

test('doses — GET lista histórico de eventos do caso', async () => {
  const { app } = await setupComCaso();
  await request(app, '/api/casos/VS-0001/doses', json('POST', doseAplicada, 'ADMINISTRADOR'));

  const res = await request(app, '/api/casos/VS-0001/doses', { perfil: 'ADMINISTRADOR' });
  assert.equal(res.status, 200);
  const { doses } = await res.json();
  assert.ok(Array.isArray(doses));
  assert.equal(doses.length, 1);
  assert.equal(doses[0].situacao, 'APLICADA');
});

test('doses — GET retorna lista vazia para caso sem eventos de dose', async () => {
  const { app } = await setupComCaso();

  const res = await request(app, '/api/casos/VS-0001/doses', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(res.status, 200);
  const { doses } = await res.json();
  assert.deepEqual(doses, []);
});

// ---------------------------------------------------------------------------
// Testes de validação (400)
// ---------------------------------------------------------------------------

test('doses — POST sem situacao retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    dataAplicada: '2026-08-12', origemInformacao: 'ATENDIMENTO_UNIDADE',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
});

test('doses — POST com situacao inválida retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    situacao: 'PENDENTE', dataAplicada: '2026-08-12', origemInformacao: 'ATENDIMENTO_UNIDADE',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.erro, 'deve conter mensagem de erro');
});

test('doses — POST situacao=APLICADA sem dataAplicada retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    situacao: 'APLICADA', origemInformacao: 'ATENDIMENTO_UNIDADE',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
});

test('doses — POST situacao=PREVISTA sem dataPrevista retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    situacao: 'PREVISTA', origemInformacao: 'PEC',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
});

test('doses — POST situacao=INTERROMPIDA sem dataInterrupcao retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    situacao: 'INTERROMPIDA', origemInformacao: 'OUTRA_FONTE',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
});

test('doses — POST sem origemInformacao retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    situacao: 'APLICADA', dataAplicada: '2026-08-12',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
});

test('doses — POST com origemInformacao inválida retorna 400', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', {
    situacao: 'APLICADA', dataAplicada: '2026-08-12', origemInformacao: 'SINAN',
  }, 'ADMINISTRADOR'));
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.erro);
});

// ---------------------------------------------------------------------------
// Testes de controle de acesso
// ---------------------------------------------------------------------------

test('doses — POST com PROFISSIONAL_UNIDADE retorna 403 (acesso negado por contrato)', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', doseAplicada, 'PROFISSIONAL_UNIDADE'));
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { erro: 'Acesso não autorizado.' });
});

test('doses — POST sem autenticação retorna 401', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(doseAplicada),
  });
  assert.equal(res.status, 401);
});

test('doses — POST com perfil desconhecido retorna 403', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', json('POST', doseAplicada, 'OUTRO_PERFIL'));
  assert.equal(res.status, 403);
});

test('doses — GET com PROFISSIONAL_UNIDADE retorna 200 (leitura permitida)', async () => {
  const { app } = await setupComCaso();
  const res = await request(app, '/api/casos/VS-0001/doses', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(res.status, 200);
});

// ---------------------------------------------------------------------------
// Teste de recurso não encontrado
// ---------------------------------------------------------------------------

test('doses — POST para caso inexistente retorna 404', async () => {
  const { app } = createTestApp();
  const res = await request(app, '/api/casos/VS-9999/doses', json('POST', doseAplicada, 'ADMINISTRADOR'));
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.erro, 'Caso não encontrado.');
});

test('doses — GET para caso inexistente retorna 404', async () => {
  const { app } = createTestApp();
  const res = await request(app, '/api/casos/VS-9999/doses', { perfil: 'ADMINISTRADOR' });
  assert.equal(res.status, 404);
});
