const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');

const config = { corsOrigin: 'http://localhost:3000', jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres' };

function createPool() {
  const state = {
    casos: [{ id: 1, codigo: 'VS-POS-01' }, { id: 2, codigo: 'VS-POS-02' }],
    usuarios: [{ id: 10, nome: 'Vigilância Fictícia' }, { id: 20, nome: 'Admin Fictício' }],
    acompanhamentos: [], historico: [], auditoria: [], nextAcompanhamentoId: 1, nextHistoricoId: 1,
  };
  const acompanhamentoRow = (item) => {
    const caso = state.casos.find((row) => row.id === item.caso_id);
    const usuario = state.usuarios.find((row) => row.id === item.criado_por);
    return {
      id: item.id, casoCodigo: caso?.codigo, casoId: item.caso_id, dataEvento: item.data_evento,
      situacao: item.situacao, destinoEncaminhamento: item.destino_encaminhamento, observacao: item.observacao,
      criadoEm: item.criado_em, atualizadoEm: item.atualizado_em, criadoPorId: item.criado_por, criadoPorNome: usuario?.nome || null,
    };
  };
  const historicoRow = (item) => {
    const usuario = state.usuarios.find((row) => row.id === item.executado_por);
    return {
      id: item.id, acao: item.acao, situacaoAnterior: item.situacao_anterior,
      situacaoNova: item.situacao_nova, destinoEncaminhamento: item.destino_encaminhamento,
      justificativa: item.justificativa, ocorridoEm: item.ocorrido_em,
      executadoPorId: item.executado_por, executadoPorNome: usuario?.nome || null,
    };
  };
  async function execute(sql, params = []) {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    if (normalized.startsWith('SELECT id, codigo FROM casos')) return [state.casos.filter((item) => item.codigo === params[0])];
    if (normalized.startsWith('SELECT a.id')) {
      const selected = normalized.includes('WHERE a.caso_id')
        ? state.acompanhamentos.filter((item) => item.caso_id === Number(params[0]))
        : state.acompanhamentos.filter((item) => item.id === Number(params[0]));
      return [selected.map(acompanhamentoRow)];
    }
    if (normalized.startsWith('SELECT h.id')) {
      const selected = normalized.includes('WHERE h.acompanhamento_pos_parto_id')
        ? state.historico.filter((item) => item.acompanhamento_pos_parto_id === Number(params[0]))
        : state.historico.filter((item) => item.id === Number(params[0]));
      return [selected.map(historicoRow)];
    }
    if (normalized.startsWith('INSERT INTO acompanhamentos_pos_parto')) {
      const [caso_id, data_evento, situacao, destino_encaminhamento, observacao, criado_por] = params;
      if (state.acompanhamentos.some((item) => item.caso_id === Number(caso_id))) { const error = new Error('duplicate'); error.code = 'ER_DUP_ENTRY'; throw error; }
      const item = { id: state.nextAcompanhamentoId++, caso_id, data_evento, situacao, destino_encaminhamento, observacao, criado_por, criado_em: '2026-12-07T10:00:00.000Z', atualizado_em: '2026-12-07T10:00:00.000Z' };
      state.acompanhamentos.push(item); return [{ insertId: item.id }];
    }
    if (normalized.startsWith('UPDATE acompanhamentos_pos_parto')) {
      const [situacao, destino_encaminhamento, observacao, id] = params;
      const item = state.acompanhamentos.find((row) => row.id === Number(id));
      Object.assign(item, { situacao, destino_encaminhamento, observacao, atualizado_em: '2026-12-07T11:00:00.000Z' }); return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith('INSERT INTO historico_acompanhamento_pos_parto')) {
      const [acompanhamento_pos_parto_id, acao, situacao_anterior, situacao_nova, destino_encaminhamento, justificativa, executado_por] = params;
      const item = { id: state.nextHistoricoId++, acompanhamento_pos_parto_id, acao, situacao_anterior, situacao_nova, destino_encaminhamento, justificativa, executado_por, ocorrido_em: `2026-12-07T10:0${state.nextHistoricoId}:00.000Z` };
      state.historico.push(item); return [{ insertId: item.id }];
    }
    if (normalized.startsWith('INSERT INTO auditoria')) {
      const [usuario_id, entidade, entidade_id, acao, detalhes, ip_origem] = params;
      state.auditoria.push({ usuario_id, entidade, entidade_id, acao, detalhes, ip_origem }); return [{ insertId: state.auditoria.length }];
    }
    throw new Error(`SQL não contemplado: ${normalized}`);
  }
  return {
    state, execute,
    async getConnection() { return { execute, beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release() {} }; },
  };
}

function setup() { const pool = createPool(); return { pool, app: createApp({ config, authService: {}, pool }) }; }
async function request(app, path, { perfil, userId = 10, ...options } = {}) {
  const server = createServer(app); await new Promise((resolve) => server.listen(0, resolve));
  try {
    const headers = { ...(options.headers || {}) };
    if (perfil) headers.authorization = `Bearer ${jwt.sign({ perfil }, config.jwtSecret, { subject: String(userId), algorithm: 'HS256', expiresIn: '8h' })}`;
    return await fetch(`http://127.0.0.1:${server.address().port}${path}`, { ...options, headers });
  } finally { await new Promise((resolve) => server.close(resolve)); }
}
function json(method, body, perfil, userId) { return { method, body: JSON.stringify(body), perfil, userId, headers: { 'content-type': 'application/json' } }; }
const emAcompanhamento = { dataEvento: '2026-11-20', situacao: 'EM_ACOMPANHAMENTO' };
const encaminhado = { dataEvento: '2026-11-20', situacao: 'ENCAMINHADO', destinoEncaminhamento: 'Referência operacional fictícia', justificativa: 'Inclusão retrospectiva validada.' };
const encerrado = { dataEvento: '2026-11-20', situacao: 'ENCERRADO', justificativa: 'Inclusão retrospectiva encerrada.' };

test('pós-parto: consulta exige token e os três perfis podem consultar caso sem acompanhamento', async () => {
  const { app } = setup();
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto')).status, 401);
  for (const perfil of ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA', 'PROFISSIONAL_UNIDADE']) {
    const response = await request(app, '/api/casos/VS-POS-01/pos-parto', { perfil });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { acompanhamento: null, historico: [] });
  }
});

test('pós-parto: criação retrospectiva, duplicidade, validação e autorização', async () => {
  const { app } = setup();
  const created = await request(app, '/api/casos/VS-POS-01/pos-parto', json('POST', encaminhado, 'ADMINISTRADOR', 20));
  assert.equal(created.status, 201);
  const body = await created.json();
  assert.equal(body.acompanhamento.situacao, 'ENCAMINHADO');
  assert.equal(body.historico[0].acao, 'POS_PARTO_CRIADO');
  assert.equal(body.historico[0].justificativa, encaminhado.justificativa);
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto', json('POST', encaminhado, 'VIGILANCIA_EPIDEMIOLOGICA'))).status, 409);
  assert.equal((await request(app, '/api/casos/VS-POS-02/pos-parto', json('POST', emAcompanhamento, 'VIGILANCIA_EPIDEMIOLOGICA'))).status, 201);
  assert.equal((await request(app, '/api/casos/VS-POS-02/pos-parto', json('POST', emAcompanhamento, 'PROFISSIONAL_UNIDADE'))).status, 403);
  assert.equal((await request(app, '/api/casos/VS-INEXISTENTE/pos-parto', json('POST', emAcompanhamento, 'ADMINISTRADOR'))).status, 404);
  for (const invalid of [
    { ...emAcompanhamento, dataEvento: '2026-13-40' },
    { ...emAcompanhamento, situacao: 'OUTRA' },
    { ...encaminhado, justificativa: undefined },
    { ...encaminhado, destinoEncaminhamento: 'x' },
    { ...encerrado, justificativa: undefined },
    { ...encerrado, justificativa: 'x' },
    { ...emAcompanhamento, extra: true },
  ]) assert.equal((await request(app, '/api/casos/VS-POS-02/pos-parto', json('POST', invalid, 'ADMINISTRADOR'))).status, 400);
});

test('pós-parto: criação retrospectiva aceita estado inicial ENCERRADO', async () => {
  const { app } = setup();
  const response = await request(app, '/api/casos/VS-POS-01/pos-parto', json('POST', encerrado, 'VIGILANCIA_EPIDEMIOLOGICA'));
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.acompanhamento.situacao, 'ENCERRADO');
  assert.equal(body.historico[0].situacaoAnterior, null);
  assert.equal(body.historico[0].situacaoNova, 'ENCERRADO');
});

test('pós-parto: todas transições permitidas preservam histórico e reabertura é auditada sem textos', async () => {
  const { app, pool } = setup();
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto', json('POST', emAcompanhamento, 'ADMINISTRADOR', 20))).status, 201);
  const transition = async (situacao, destinoEncaminhamento = null) => request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', {
    situacao, destinoEncaminhamento, justificativa: `Justificativa operacional para ${situacao}.`, observacao: 'Observação operacional fictícia.',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));
  assert.equal((await transition('ENCAMINHADO', 'Destino operacional fictício')).status, 200);
  assert.equal((await transition('EM_ACOMPANHAMENTO')).status, 200);
  assert.equal((await transition('ENCAMINHADO', 'Outro destino operacional')).status, 200);
  assert.equal((await transition('ENCERRADO')).status, 200);
  const reopened = await transition('EM_ACOMPANHAMENTO');
  assert.equal(reopened.status, 200);
  const reopenedBody = await reopened.json();
  assert.ok(Array.isArray(reopenedBody.historico));
  assert.equal(reopenedBody.historico.length, 1);
  assert.equal(reopenedBody.historico[0].acao, 'POS_PARTO_REABERTO');

  const read = await request(app, '/api/casos/VS-POS-01/pos-parto', { perfil: 'PROFISSIONAL_UNIDADE' });
  const result = await read.json();
  assert.equal(result.acompanhamento.situacao, 'EM_ACOMPANHAMENTO');
  assert.deepEqual(result.historico.map((event) => event.situacaoNova), ['EM_ACOMPANHAMENTO', 'ENCAMINHADO', 'EM_ACOMPANHAMENTO', 'ENCAMINHADO', 'ENCERRADO', 'EM_ACOMPANHAMENTO']);
  assert.deepEqual(pool.state.auditoria.map((event) => event.acao), ['POS_PARTO_CRIADO', 'POS_PARTO_SITUACAO_ALTERADA', 'POS_PARTO_SITUACAO_ALTERADA', 'POS_PARTO_SITUACAO_ALTERADA', 'POS_PARTO_SITUACAO_ALTERADA', 'POS_PARTO_REABERTO']);
  const auditText = JSON.stringify(pool.state.auditoria);
  assert.equal(auditText.includes('Justificativa operacional'), false);
  assert.equal(auditText.includes('Observação operacional'), false);
  assert.equal(auditText.includes('Destino operacional'), false);
});

test('pós-parto: transições proibidas e alteração sem acompanhamento retornam erro previsível', async () => {
  const { app } = setup();
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', { situacao: 'ENCERRADO', justificativa: 'Encerramento inexistente.' }, 'ADMINISTRADOR'))).status, 404);
  await request(app, '/api/casos/VS-POS-01/pos-parto', json('POST', emAcompanhamento, 'ADMINISTRADOR'));
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', { situacao: 'ENCAMINHADO', justificativa: 'Destino obrigatório nesta alteração.' }, 'ADMINISTRADOR'))).status, 400);
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', { situacao: 'ENCERRADO', justificativa: 'x' }, 'ADMINISTRADOR'))).status, 400);
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', { situacao: 'EM_ACOMPANHAMENTO', justificativa: 'Sem alteração.' }, 'ADMINISTRADOR'))).status, 409);
});

test('pós-parto: alteração de situação exige autenticação e bloqueia Profissional', async () => {
  const { app } = setup();
  await request(app, '/api/casos/VS-POS-01/pos-parto', json('POST', emAcompanhamento, 'ADMINISTRADOR'));
  const body = { situacao: 'ENCERRADO', justificativa: 'Encerramento operacional informado.' };
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', body))).status, 401);
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', body, 'PROFISSIONAL_UNIDADE'))).status, 403);
  assert.equal((await request(app, '/api/casos/VS-POS-01/pos-parto/situacao', json('PATCH', body, 'ADMINISTRADOR', 20))).status, 200);
});
