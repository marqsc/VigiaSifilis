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
const profiles = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA', 'PROFISSIONAL_UNIDADE'];
const validPatient = { nome: 'Gestante de teste', cpf: '529.982.247-25', contato: '(71) 99999-0000' };
const CAMPOS_CLINICOS_SEM_INFORMACAO = [
  'realizou_pre_natal',
  'tratamento_reiniciado',
  'parceiro_convocado',
  'parceiro_tratado',
  'parceiro_tratado_concomitante',
  'necessidade_busca_ativa',
];

function createPool() {
  const state = {
    pacientes: [],
    casos: [],
    acompanhamentos: [],
    doses: [],
    vdrls: [],
    contatos: [],
    auditoria: [],
    unidades: [
      { id: 1, nome: 'Unidade Fictícia Ativa', ativa: true },
      { id: 2, nome: 'Unidade Fictícia Inativa', ativa: false },
    ],
    acompanhamentoInserts: [],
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
      if (state.pacientes.some((patient) => patient.cpf === cpf)) {
        const error = new Error('Duplicate CPF');
        error.code = 'ER_DUP_ENTRY';
        throw error;
      }
      const patient = { id: state.nextPatientId++, nome, cpf, contato, criado_em: '2026-10-01', atualizado_em: '2026-10-01' };
      state.pacientes.push(patient);
      return [{ insertId: patient.id }];
    }
    if (normalizedSql.startsWith('SELECT * FROM pacientes WHERE id =')) {
      return [[state.pacientes.find((patient) => patient.id === params[0])].filter(Boolean)];
    }
    if (normalizedSql.startsWith('SELECT * FROM pacientes WHERE cpf =')) {
      return [[state.pacientes.find((patient) => patient.cpf === params[0])].filter(Boolean)];
    }
    if (normalizedSql.startsWith('INSERT INTO casos')) {
      const [codigo, pacienteId, semanasGestacionais, statusAcompanhamento] = params;
      if (state.casos.some((caso) => caso.codigo === codigo)) {
        const error = new Error('Duplicate case code');
        error.code = 'ER_DUP_ENTRY';
        throw error;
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
      const assignments = [...normalizedSql.matchAll(/([a-z_]+) = \?/g)].map((match) => match[1]);
      const id = params[params.length - 1];
      const cpfIndex = assignments.indexOf('cpf');
      if (cpfIndex !== -1 && state.pacientes.some((row) => row.id !== id && row.cpf === params[cpfIndex])) {
        const error = new Error('Duplicate CPF');
        error.code = 'ER_DUP_ENTRY';
        throw error;
      }
      const patient = state.pacientes.find((row) => row.id === id);
      if (patient) assignments.forEach((field, index) => { patient[field] = params[index]; });
      return [{}];
    }
    if (normalizedSql.startsWith('UPDATE casos SET')) {
      const assignments = [...normalizedSql.matchAll(/([a-z_]+) = \?/g)].map((match) => match[1]);
      const id = params[params.length - 1];
      const caso = state.casos.find((row) => row.id === id);
      if (caso) assignments.forEach((field, index) => { caso[field] = params[index]; });
      return [{}];
    }
    if (normalizedSql.startsWith('SELECT id, ativa FROM unidades_saude WHERE id =')) {
      return [[state.unidades.find((unidade) => unidade.id === params[0])].filter(Boolean)];
    }
    if (normalizedSql.startsWith('SELECT c.codigo, c.semanas_gestacionais')) {
      let selected = [...state.casos];
      let paramIndex = 0;
      if (normalizedSql.includes('c.codigo = ?')) {
        const codigo = params[paramIndex++];
        selected = selected.filter((caso) => caso.codigo === codigo);
      }
      if (normalizedSql.includes('LOWER(p.nome) LIKE ?')) {
        const name = String(params[paramIndex++]).slice(1, -1).toLowerCase();
        selected = selected.filter((caso) => state.pacientes.find((patient) => patient.id === caso.paciente_id).nome.toLowerCase().includes(name));
      }
      selected = selected.filter((caso) => state.pacientes.some((patient) => patient.id === caso.paciente_id));
      const limit = params[paramIndex++];
      const offset = params[paramIndex];
      return [selected.slice(offset, offset + limit).map((caso) => {
        const patient = state.pacientes.find((row) => row.id === caso.paciente_id);
        return {
          codigo: caso.codigo,
          semanasGestacionais: caso.semanas_gestacionais,
          statusAcompanhamento: caso.status_acompanhamento,
          pacienteNome: patient.nome,
        };
      })];
    }
    if (normalizedSql.startsWith('SELECT c.id')) {
      let selected = [...state.casos];
      if (normalizedSql.includes('WHERE c.id =')) selected = selected.filter((caso) => caso.id === params[0]);
      if (normalizedSql.includes('WHERE c.codigo =')) selected = selected.filter((caso) => caso.codigo === params[0]);
      selected = selected.filter((caso) => state.pacientes.some((patient) => patient.id === caso.paciente_id));
      if (normalizedSql.includes('ORDER BY')) selected = selected.slice(params[1], params[1] + params[0]);
      return [selected.map((caso) => {
        const patient = state.pacientes.find((row) => row.id === caso.paciente_id);
        return {
          id: caso.id, codigo: caso.codigo, pacienteId: caso.paciente_id,
          semanasGestacionais: caso.semanas_gestacionais, statusAcompanhamento: caso.status_acompanhamento,
          numeroNotificacao: caso.numero_notificacao ?? null,
          unidadeNotificadoraId: caso.unidade_notificadora_id ?? null,
          unidadeNotificadoraNome: state.unidades.find((unidade) => unidade.id === caso.unidade_notificadora_id)?.nome ?? null,
          unidadeNotificadoraAtiva: state.unidades.find((unidade) => unidade.id === caso.unidade_notificadora_id)?.ativa ?? null,
          equipeNotificadora: caso.equipe_notificadora ?? null,
          dataDiagnostico: caso.data_diagnostico ?? null,
          dataNotificacao: caso.data_notificacao ?? null,
          criadoEm: caso.criado_em, atualizadoEm: caso.atualizado_em,
          paciente_id: patient.id, paciente_nome: patient.nome, paciente_cpf: patient.cpf,
          paciente_contato: patient.contato,
          paciente_data_nascimento: patient.data_nascimento ?? null,
          paciente_nome_mae: patient.nome_mae ?? null,
          paciente_raca_cor: patient.raca_cor ?? null,
          paciente_escolaridade: patient.escolaridade ?? null,
          paciente_bairro: patient.bairro ?? null,
          paciente_logradouro: patient.logradouro ?? null,
          paciente_numero: patient.numero ?? null,
          paciente_complemento: patient.complemento ?? null,
          paciente_zona: patient.zona ?? null,
          paciente_criado_em: patient.criado_em,
          paciente_atualizado_em: patient.atualizado_em,
        };
      })];
    }

    // Acompanhamentos
    if (normalizedSql.startsWith('SELECT a.id,') && normalizedSql.includes('FROM acompanhamentos a LEFT JOIN unidades_saude')) {
      const found = normalizedSql.includes('WHERE a.caso_id =')
        ? state.acompanhamentos.find((a) => a.caso_id === params[0])
        : state.acompanhamentos.find((a) => a.id === params[0]);
      const unidade = state.unidades.find((item) => item.id === found?.unidade_pre_natal_id);
      return [[found ? {
        ...found,
        unidade_pre_natal_id: found.unidade_pre_natal_id ?? null,
        unidadePreNatalNome: unidade?.nome ?? null,
        unidadePreNatalAtiva: unidade?.ativa ?? null,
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
      const item = Object.fromEntries(CAMPOS_CLINICOS_SEM_INFORMACAO.map((field) => [field, null]));
      item.id = state.nextAcompId++;
      columns.forEach((col, idx) => { item[col] = params[idx]; });
      state.acompanhamentos.push(item);
      state.acompanhamentoInserts.push({ columns, params: [...params] });
      return [{ insertId: item.id }];
    }
    if (normalizedSql.startsWith('UPDATE acompanhamentos SET')) {
      const assignments = [...normalizedSql.matchAll(/([a-z_]+) = \?/g)].map((match) => match[1]);
      const id = params[params.length - 1];
      const acomp = state.acompanhamentos.find((row) => row.id === id);
      if (acomp) assignments.forEach((field, index) => { acomp[field] = params[index]; });
      return [{}];
    }

    // Doses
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
        data_prevista: dataPrevista,
        data_aplicada: dataAplicada,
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
        id: state.nextContatoId++,
        acompanhamento_id: acompanhamentoId,
        data_contato: dataContato,
        tipo_contato: tipoContato,
        profissional,
        resultado,
        necessidade_continuar: necessidadeContinuar,
        registrado_por: registradoPor,
      };
      state.contatos.push(item);
      return [{ insertId: item.id }];
    }

    if (normalizedSql.startsWith('INSERT INTO auditoria')) {
      const [usuarioId, entidade, entidadeId, acao, detalhes, ipOrigem] = params;
      state.auditoria.push({ usuario_id: usuarioId, entidade, entidade_id: entidadeId, acao, detalhes, ip_origem: ipOrigem });
      return [{ insertId: state.auditoria.length }];
    }
    throw new Error(`SQL não suportado no teste: ${normalizedSql}`);
  }

  return {
    state,
    async execute(sql, params) { return execute(sql, params); },
    async query(sql) {
      return sql.includes('COUNT(*)') ? [[{ total: 0 }]] : [[]];
    },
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

function assertCamposClinicosDesconhecidos(acompanhamento, { necessidadeBuscaAtiva = null } = {}) {
  for (const campo of CAMPOS_CLINICOS_SEM_INFORMACAO) {
    const esperado = campo === 'necessidade_busca_ativa' ? necessidadeBuscaAtiva : null;
    assert.equal(acompanhamento[campo], esperado, `${campo} deve permanecer sem informação`);
  }
}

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

function jsonOptions(method, body, perfil = 'ADMINISTRADOR') {
  return { method, perfil, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}

function createTestApp(pool = createPool()) {
  return { app: createApp({ config, authService: {}, pool }), pool };
}

test('casos can be created, listed, consulted and updated', async () => {
  const { app, pool } = createTestApp();
  const createdResponse = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'vs-0251', paciente: validPatient, semanasGestacionais: 28,
  }));
  assert.equal(createdResponse.status, 201);
  const { caso: created } = await createdResponse.json();
  assert.equal(created.codigo, 'VS-0251');
  assert.equal(created.paciente.cpf, '52998224725');
  assert.equal(created.semanasGestacionais, 28);
  assert.equal(pool.state.pacientes.length, 1);
  assert.equal(pool.state.casos.length, 1);

  const listed = await request(app, '/api/casos?limite=10&offset=0', { perfil: 'ADMINISTRADOR' });
  assert.equal(listed.status, 200);
  assert.equal((await listed.json()).casos.length, 1);

  const consulted = await request(app, '/api/casos/vs-0251', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(consulted.status, 200);
  assert.equal((await consulted.json()).caso.codigo, 'VS-0251');

  const updated = await request(app, '/api/casos/VS-0251', jsonOptions('PATCH', {
    paciente: { nome: 'Nome atualizado' }, semanasGestacionais: 30,
  }));
  assert.equal(updated.status, 200);
  const { caso } = await updated.json();
  assert.equal(caso.paciente.nome, 'Nome atualizado');
  assert.equal(caso.semanasGestacionais, 30);
  assert.equal(caso.paciente.cpf, '52998224725');
});

test('criação e atualização aceitam zero semanas apenas para perfis autorizados', async () => {
  const { app } = createTestApp();
  const criadoPorAdmin = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-ZERO', paciente: validPatient, semanasGestacionais: 0,
  }, 'ADMINISTRADOR'));
  assert.equal(criadoPorAdmin.status, 201);
  assert.equal((await criadoPorAdmin.json()).caso.semanasGestacionais, 0);

  const criadoPorVigilancia = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-ZERO-VIG',
    paciente: { nome: 'Paciente de vigilância', cpf: '111.444.777-35', contato: null },
    semanasGestacionais: 0,
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));
  assert.equal(criadoPorVigilancia.status, 201);

  const atualizado = await request(app, '/api/casos/VS-ZERO', jsonOptions('PATCH', {
    semanasGestacionais: 0,
  }, 'ADMINISTRADOR'));
  assert.equal(atualizado.status, 200);
  assert.equal((await atualizado.json()).caso.semanasGestacionais, 0);

  const profissional = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-PROF-NEGADO', paciente: validPatient, semanasGestacionais: 0,
  }, 'PROFISSIONAL_UNIDADE'));
  assert.equal(profissional.status, 403);
  assert.deepEqual(await profissional.json(), { erro: 'Acesso não autorizado.' });
});

test('lista casos com filtros, paginação e campos mínimos seguros', async () => {
  const { app } = createTestApp();
  const casos = [
    { codigo: 'VS-ALFA', paciente: validPatient, semanasGestacionais: 20 },
    { codigo: 'VS-BETA', paciente: { nome: 'Maria Fictícia', cpf: '111.444.777-35', contato: '(71) 90000-0001' }, semanasGestacionais: 21 },
    { codigo: 'VS-GAMA', paciente: { nome: 'Mariana Fictícia', cpf: '123.456.789-09', contato: '(71) 90000-0002' }, semanasGestacionais: null },
  ];
  for (const caso of casos) {
    const created = await request(app, '/api/casos', jsonOptions('POST', caso, 'ADMINISTRADOR'));
    assert.equal(created.status, 201);
  }

  const byCode = await request(app, '/api/casos?codigo=vs-beta', { perfil: 'ADMINISTRADOR' });
  assert.equal(byCode.status, 200);
  assert.deepEqual((await byCode.json()).casos, [{
    codigo: 'VS-BETA', paciente: { nome: 'Maria Fictícia' }, semanasGestacionais: 21, statusAcompanhamento: 'Acompanhamento ativo',
  }]);

  const byName = await request(app, '/api/casos?nome=mari', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(byName.status, 200);
  assert.deepEqual((await byName.json()).casos.map((caso) => caso.codigo), ['VS-BETA', 'VS-GAMA']);

  const paged = await request(app, '/api/casos?limite=1&offset=1', { perfil: 'ADMINISTRADOR' });
  assert.equal(paged.status, 200);
  assert.deepEqual((await paged.json()).casos.map((caso) => caso.codigo), ['VS-BETA']);

  const empty = await request(app, '/api/casos?nome=sem-correspondencia', { perfil: 'ADMINISTRADOR' });
  assert.equal(empty.status, 200);
  assert.deepEqual((await empty.json()).casos, []);

  const serialized = JSON.stringify(await (await request(app, '/api/casos', { perfil: 'ADMINISTRADOR' })).json());
  assert.doesNotMatch(serialized, /cpf|contato|52998224725|90000-000[12]/i);
  assert.doesNotMatch(serialized, /tratamento|vdrl|dose|buscaAtiva|auditoria/i);
});

test('lista casos rejeita parâmetros de consulta inválidos', async () => {
  const { app } = createTestApp();
  for (const query of ['?limite=0', '?offset=-1', '?codigo=caso%20inválido', '?nome=', '?filtro=qualquer']) {
    const response = await request(app, `/api/casos${query}`, { perfil: 'ADMINISTRADOR' });
    assert.equal(response.status, 400, query);
  }
});

test('casos support clinical dose registration, busca ativa contact and follow-up updates', async () => {
  const { app } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0251', paciente: validPatient, semanasGestacionais: 28,
  }));

  // 1. Registrar aplicação de dose (shape do contrato SCRUM-50)
  const doseRes = await request(app, '/api/casos/VS-0251/doses', jsonOptions('POST', {
    situacao: 'APLICADA',
    dataAplicada: '2026-08-12',
    origemInformacao: 'ATENDIMENTO_UNIDADE',
    observacao: 'Aplicada na APS Norte.',
  }, 'ADMINISTRADOR'));
  assert.equal(doseRes.status, 200);
  const doseBody = await doseRes.json();
  assert.equal(doseBody.caso.codigo, 'VS-0251');
  assert.equal(doseBody.caso.tratamento.doses[0].situacao, 'APLICADA');
  assert.equal(doseBody.caso.tratamento.doses[0].dataAplicada, '12/08/2026');

  // 2. Registrar contato de busca ativa
  const buscaRes = await request(app, '/api/casos/VS-0251/busca-ativa', jsonOptions('POST', {
    data: '2026-08-24',
    tipo: 'Ligação telefônica',
    profissional: 'Agente Comunitário de Saúde (ACS)',
    resultado: 'Tentativa de contato realizada.',
    necessidadeContinuar: 'SIM',
  }));
  assert.equal(buscaRes.status, 200);
  const buscaBody = await buscaRes.json();
  assert.equal(buscaBody.caso.buscaAtiva.historicoContatos.length, 1);
  assert.equal(buscaBody.caso.buscaAtiva.historicoContatos[0].tipo, 'Ligação telefônica');

  // 3. Salvar seguimento e VDRL
  const segRes = await request(app, '/api/casos/VS-0251/seguimento', jsonOptions('PUT', {
    classificacaoTratamento: 'ADEQUADO',
    vdrlMensal: [
      { numero: 1, data: '2026-09-15', titulacao: '1:16' },
    ],
  }));
  assert.equal(segRes.status, 200);
  const segBody = await segRes.json();
  assert.equal(segBody.caso.seguimento.classificacaoTratamento, 'ADEQUADO');
  assert.equal(segBody.caso.seguimento.vdrlMensal[0].status, 'Realizado');
  assert.equal(segBody.caso.seguimento.vdrlMensal[0].titulacao, '1:16');
});

test('caso mantém acompanhamento vazio disponível para doses e registra auditoria', async () => {
  const { app, pool } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-EMPTY-DOSE', paciente: validPatient,
  }));

  const response = await request(app, '/api/casos/VS-EMPTY-DOSE/doses', jsonOptions('POST', {
    situacao: 'APLICADA',
    dataAplicada: '2026-11-10',
    origemInformacao: 'ATENDIMENTO_UNIDADE',
  }, 'ADMINISTRADOR'));

  assert.equal(response.status, 200);
  assert.equal(pool.state.acompanhamentos.length, 1);
  assert.deepEqual(pool.state.acompanhamentoInserts, [{ columns: ['caso_id'], params: [1] }]);
  assertCamposClinicosDesconhecidos(pool.state.acompanhamentos[0]);
  assert.equal(pool.state.doses.length, 1);
  assert.equal(pool.state.doses[0].acompanhamento_id, pool.state.acompanhamentos[0].id);
  assert.deepEqual(pool.state.auditoria.map((evento) => evento.acao), ['DOSE_REGISTRADA']);
});

test('caso mantém acompanhamento vazio disponível para busca ativa', async () => {
  const { app, pool } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-EMPTY-BUSCA', paciente: validPatient,
  }));

  const response = await request(app, '/api/casos/VS-EMPTY-BUSCA/busca-ativa', jsonOptions('POST', {
    data: '2026-11-10',
    tipo: 'Ligação telefônica',
    profissional: 'Profissional fictício',
    resultado: 'Contato fictício registrado.',
    necessidadeContinuar: 'SIM',
  }));

  assert.equal(response.status, 200);
  assert.equal(pool.state.acompanhamentos.length, 1);
  assert.deepEqual(pool.state.acompanhamentoInserts, [{ columns: ['caso_id'], params: [1] }]);
  assertCamposClinicosDesconhecidos(pool.state.acompanhamentos[0], { necessidadeBuscaAtiva: true });
  assert.equal(pool.state.contatos.length, 1);
  assert.equal(pool.state.contatos[0].resultado, 'Contato fictício registrado.');
});

test('seguimento atualiza o acompanhamento vazio criado com o caso', async () => {
  const { app, pool } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-EMPTY-SEGUIMENTO', paciente: validPatient,
  }));

  const response = await request(app, '/api/casos/VS-EMPTY-SEGUIMENTO/seguimento', jsonOptions('PUT', {
    classificacaoTratamento: 'ADEQUADO',
    vdrlMensal: [{ numero: 1, data: '2026-11-10', titulacao: '1:8' }],
  }));

  assert.equal(response.status, 200);
  assert.equal(pool.state.acompanhamentos.length, 1);
  assert.deepEqual(pool.state.acompanhamentoInserts, [{ columns: ['caso_id'], params: [1] }]);
  assertCamposClinicosDesconhecidos(pool.state.acompanhamentos[0]);
  assert.equal(pool.state.acompanhamentos[0].classificacao_tratamento, 'ADEQUADO');
  assert.deepEqual(pool.state.vdrls.map(({ acompanhamento_id, data_exame, titulacao }) => ({ acompanhamento_id, data_exame, titulacao })), [{
    acompanhamento_id: pool.state.acompanhamentos[0].id,
    data_exame: '2026-11-10',
    titulacao: '1:8',
  }]);
});

test('operação reutiliza acompanhamento já existente sem sobrescrever seus dados', async () => {
  const { app, pool } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-ACOMP-EXISTENTE', paciente: validPatient,
  }));
  Object.assign(pool.state.acompanhamentos[0], { medicamento: 'Dado prévio' });

  const response = await request(app, '/api/casos/VS-ACOMP-EXISTENTE/doses', jsonOptions('POST', {
    situacao: 'PREVISTA',
    dataPrevista: '2026-11-10',
    origemInformacao: 'PEC',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));

  assert.equal(response.status, 200);
  assert.equal(pool.state.acompanhamentos.length, 1);
  assert.equal(pool.state.acompanhamentos[0].medicamento, 'Dado prévio');
  assert.equal(pool.state.doses[0].acompanhamento_id, 1);
});

test('case input validation rejects malformed patient and pregnancy data', async () => {
  const { app, pool } = createTestApp();
  const invalidInputs = [
    { codigo: 'VS-1', paciente: { ...validPatient, cpf: '111.111.111-11' } },
    { codigo: 'VS-1A', paciente: { ...validPatient, cpf: `abc${validPatient.cpf}` } },
    { codigo: 'VS-NEGATIVO', paciente: validPatient, semanasGestacionais: -1 },
    { codigo: 'VS-DECIMAL', paciente: validPatient, semanasGestacionais: 1.5 },
    { codigo: 'VS-2', paciente: validPatient, semanasGestacionais: 43 },
    { codigo: 'VS-TEXTO', paciente: validPatient, semanasGestacionais: '0' },
    { codigo: 'invalid code', paciente: validPatient },
    { codigo: 'VS-3', paciente: { ...validPatient, nome: '' } },
    { codigo: 'VS-4', paciente: validPatient, extra: true },
  ];
  for (const body of invalidInputs) {
    const response = await request(app, '/api/casos', jsonOptions('POST', body));
    assert.equal(response.status, 400);
  }
  const invalidUpdate = await request(app, '/api/casos/VS-1', jsonOptions('PATCH', { statusAcompanhamento: '' }));
  assert.equal(invalidUpdate.status, 400);
  const invalidWeeksUpdate = await request(app, '/api/casos/VS-1', jsonOptions('PATCH', { semanasGestacionais: -1 }));
  assert.equal(invalidWeeksUpdate.status, 400);
  assert.equal(pool.state.pacientes.length, 0);
  assert.equal(pool.state.casos.length, 0);
});

test('duplicate case registration rolls back the patient insert', async () => {
  const { app, pool } = createTestApp();
  pool.state.casos.push({
    id: 1, codigo: 'VS-0251', paciente_id: 99, semanas_gestacionais: null,
    status_acompanhamento: 'Acompanhamento ativo',
  });
  const response = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0251', paciente: validPatient,
  }));
  assert.equal(response.status, 409);
  assert.equal(pool.state.pacientes.length, 0);
  assert.equal(pool.state.casos.length, 1);
});

test('case operations require authentication and reject profiles outside the case allowlist', async () => {
  const { app } = createTestApp();
  const anonymous = await request(app, '/api/casos');
  assert.equal(anonymous.status, 401);

  const denied = await request(app, '/api/casos', { perfil: 'PERFIL_DESCONHECIDO' });
  assert.equal(denied.status, 403);
  assert.deepEqual(await denied.json(), { erro: 'Acesso não autorizado.' });

  for (const perfil of profiles) {
    const response = await request(app, '/api/casos', { perfil });
    assert.equal(response.status, 200, `perfil ${perfil}`);
  }
});

test('CORS preflight allows case updates from the configured frontend', async () => {
  const { app } = createTestApp();
  const response = await request(app, '/api/casos/VS-0251', {
    method: 'OPTIONS',
    headers: {
      origin: config.corsOrigin,
      'access-control-request-method': 'PATCH',
      'access-control-request-headers': 'authorization,content-type',
    },
  });
  assert.equal(response.status, 204);
  assert.match(response.headers.get('access-control-allow-methods'), /PATCH/);
});

test('case lookup reports missing records and invalid pagination', async () => {
  const { app } = createTestApp();
  const missing = await request(app, '/api/casos/VS-9999', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(missing.status, 404);
  const invalidPagination = await request(app, '/api/casos?limite=101', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(invalidPagination.status, 400);
});

test('ficha materna: consulta inicial retorna campos não informados como null e mantém compatibilidade', async () => {
  const { app } = createTestApp();
  const created = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0960',
    paciente: validPatient,
    semanasGestacionais: 16,
  }));
  assert.equal(created.status, 201);

  const ficha = await request(app, '/api/casos/VS-0960/ficha-materna', { perfil: 'ADMINISTRADOR' });
  assert.equal(ficha.status, 200);
  const { caso, paciente, ficha: dadosFicha } = await ficha.json();
  assert.equal(caso.codigo, 'VS-0960');
  assert.equal(paciente.dataNascimento, null);
  assert.equal(paciente.racaCor, null);
  assert.equal(dadosFicha.notificacao.numero, null);
  assert.equal(dadosFicha.preNatal.realizouPreNatal, null);
  assert.equal(dadosFicha.diagnostico.classificacaoClinica, null);
  assert.equal(dadosFicha.tratamento.doses, undefined);
  assert.equal(dadosFicha.seguimento, undefined);
  assert.equal(dadosFicha.buscaAtiva, undefined);
  assert.equal(dadosFicha.referencias.vdrl, '/api/casos/VS-0960');

  // Listagem continua mínima (SCRUM-65)
  const list = await request(app, '/api/casos', { perfil: 'PROFISSIONAL_UNIDADE' });
  const { casos } = await list.json();
  assert.deepEqual(Object.keys(casos[0]).sort(), ['codigo', 'paciente', 'semanasGestacionais', 'statusAcompanhamento']);
  assert.deepEqual(Object.keys(casos[0].paciente), ['nome']);
});

test('ficha materna: atualiza parcialmente, mantém unidade e equipe separadas e audita sem PII', async () => {
  const { app, pool } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0961',
    paciente: validPatient,
    semanasGestacionais: 20,
  }));

  const patch = await request(app, '/api/casos/VS-0961/ficha-materna', jsonOptions('PATCH', {
    paciente: {
      dataNascimento: '1997-04-12',
      nomeMae: 'Genitora Fictícia',
      racaCor: 'PARDA',
      escolaridade: 'ENSINO_MEDIO_COMPLETO',
      endereco: {
        bairro: 'CENTRO',
        logradouro: 'Rua Fictícia',
        numero: '42',
        complemento: 'Casa',
        zona: 'URBANA',
      },
    },
    notificacao: {
      numero: '2026000999',
      unidadeNotificadoraId: 1,
      equipeNotificadora: 'Equipe I',
      dataDiagnostico: '2026-10-01',
      dataNotificacao: '2026-10-02',
    },
    preNatal: {
      realizouPreNatal: true,
      unidadePreNatalId: 1,
      equipePreNatal: 'Equipe Teste',
      idadeGestacionalDiagnostico: '2_TRIMESTRE',
    },
    diagnostico: {
      classificacaoClinica: 'LATENTE_RECENTE',
      testeTreponemico: { resultado: 'REAGENTE', tipo: 'Teste Rápido', data: '2026-10-01' },
      testeNaoTreponemico: { resultado: 'REAGENTE', titulacao: '1:16', data: '2026-10-01' },
    },
    parceiro: {
      convocado: true,
      tratado: false,
      tratadoConcomitante: false,
      motivoNaoTratar: 'Em busca ativa',
    },
    tratamento: {
      esquemaPrescrito: '03_DOSES',
      medicamento: 'Penicilina benzatina 7,2 milhões UI',
      doseUnica: { justificativaLesao: false },
      reiniciado: false,
    },
  }));

  assert.equal(patch.status, 200);
  const { paciente, ficha: dadosFicha } = await patch.json();
  assert.equal(paciente.dataNascimento, '1997-04-12');
  assert.equal(paciente.endereco.zona, 'URBANA');
  assert.equal(dadosFicha.notificacao.numero, '2026000999');
  assert.equal(dadosFicha.notificacao.unidadeNotificadoraNome, 'Unidade Fictícia Ativa');
  assert.equal(dadosFicha.notificacao.equipeNotificadora, 'Equipe I');
  assert.equal(dadosFicha.preNatal.realizouPreNatal, true);
  assert.equal(dadosFicha.preNatal.unidadePreNatalNome, 'Unidade Fictícia Ativa');
  assert.equal(dadosFicha.preNatal.equipePreNatal, 'Equipe Teste');
  assert.equal(dadosFicha.diagnostico.testeNaoTreponemico.titulacao, '1:16');
  assert.equal(dadosFicha.parceiro.motivoNaoTratar, 'Em busca ativa');
  assert.equal(dadosFicha.tratamento.esquemaPrescrito, '03_DOSES');
  assert.equal(dadosFicha.seguimento, undefined);
  assert.equal(dadosFicha.buscaAtiva, undefined);

  // Auditoria registrada sem dados clínicos ou PII
  const evento = pool.state.auditoria.find((a) => a.acao === 'FICHA_MATERNA_ATUALIZADA');
  assert.ok(evento);
  const detalhes = typeof evento.detalhes === 'string' ? JSON.parse(evento.detalhes) : evento.detalhes;
  assert.equal(detalhes.casoId, 1);
  assert.equal(JSON.stringify(detalhes).includes('52998224725'), false);
  assert.equal(JSON.stringify(detalhes).includes('1:16'), false);

  // Endpoint legado GET /api/casos/:codigo continua compatível.
  const legado = await request(app, '/api/casos/VS-0961', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(legado.status, 200);
  const legadoJson = await legado.json();
  assert.equal(legadoJson.caso.preNatal.realizouPreNatal, 'SIM');
  assert.equal(legadoJson.caso.preNatal.unidadeEquipe, '');
});

test('ficha materna: valida entradas inválidas (400), conflito de CPF (409) e caso inexistente (404)', async () => {
  const { app } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0962',
    paciente: validPatient,
  }));
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0963',
    paciente: { nome: 'Outra Gestante', cpf: '111.444.777-35' },
  }));

  const emptyBody = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {}));
  assert.equal(emptyBody.status, 400);

  const futureBirth = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    paciente: { dataNascimento: '2999-01-01' },
  }));
  assert.equal(futureBirth.status, 400);
  assert.ok((await futureBirth.json()).campos['paciente.dataNascimento']);

  const dosesRejected = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    tratamento: { doses: [] },
  }));
  assert.equal(dosesRejected.status, 400);
  assert.ok((await dosesRejected.json()).campos['tratamento.doses']);

  const vdrlRejected = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    seguimento: { vdrlMensal: [{ numero: 1, data: '2026-11-01' }] },
  }));
  assert.equal(vdrlRejected.status, 400);
  assert.ok((await vdrlRejected.json()).campos.seguimento);

  const buscaRejected = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    buscaAtiva: { necessidadeBuscaAtiva: true },
  }));
  assert.equal(buscaRejected.status, 400);
  assert.ok((await buscaRejected.json()).campos.buscaAtiva);

  const posPartoRejected = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    posParto: { situacao: 'EM_ACOMPANHAMENTO' },
  }));
  assert.equal(posPartoRejected.status, 400);
  assert.ok((await posPartoRejected.json()).campos.posParto);

  const unidadeInexistente = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    notificacao: { unidadeNotificadoraId: 999 },
  }));
  assert.equal(unidadeInexistente.status, 400);

  const unidadeInativa = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    preNatal: { unidadePreNatalId: 2 },
  }));
  assert.equal(unidadeInativa.status, 400);

  const cpfConflict = await request(app, '/api/casos/VS-0962/ficha-materna', jsonOptions('PATCH', {
    paciente: { cpf: '111.444.777-35' },
  }));
  assert.equal(cpfConflict.status, 409);

  const cpfDuplicadoNoCadastro = await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0965', paciente: validPatient,
  }));
  assert.equal(cpfDuplicadoNoCadastro.status, 409);
  const conflito = await cpfDuplicadoNoCadastro.json();
  assert.deepEqual(Object.keys(conflito), ['erro']);
  assert.equal(JSON.stringify(conflito).includes('Gestante de teste'), false);

  const notFound = await request(app, '/api/casos/VS-9998/ficha-materna', jsonOptions('PATCH', {
    notificacao: { numero: '123' },
  }));
  assert.equal(notFound.status, 404);
});

test('ficha materna: exige autenticação e limita o acesso a administrador e vigilância', async () => {
  const { app } = createTestApp();
  await request(app, '/api/casos', jsonOptions('POST', {
    codigo: 'VS-0964',
    paciente: validPatient,
  }));

  const unauthGet = await request(app, '/api/casos/VS-0964/ficha-materna');
  assert.equal(unauthGet.status, 401);

  const unauthPatch = await request(app, '/api/casos/VS-0964/ficha-materna', jsonOptions('PATCH', {
    notificacao: { numero: '123' },
  }, null));
  assert.equal(unauthPatch.status, 401);

  const forbidden = await request(app, '/api/casos/VS-0964/ficha-materna', {
    ...jsonOptions('PATCH', { notificacao: { numero: '123' } }),
    perfil: 'PERFIL_INVALIDO',
  });
  assert.equal(forbidden.status, 403);

  for (const perfil of ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA']) {
    const res = await request(app, '/api/casos/VS-0964/ficha-materna', {
      ...jsonOptions('PATCH', { notificacao: { numero: '123' } }),
      perfil,
    });
    assert.equal(res.status, 200, `perfil ${perfil}`);
  }
  const profissional = await request(app, '/api/casos/VS-0964/ficha-materna', {
    perfil: 'PROFISSIONAL_UNIDADE',
  });
  assert.equal(profissional.status, 403);
});
