const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');

const config = {
  corsOrigin: 'http://localhost:3000',
  jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
};

function createPool() {
  const state = {
    casos: [
      { id: 1, codigo: 'VS-TESTE-01' },
      { id: 2, codigo: 'VS-TESTE-02' },
    ],
    usuarios: [
      { id: 10, nome: 'Vigilante Fictícia' },
      { id: 20, nome: 'Administrador Fictício' },
    ],
    pendencias: [],
    auditoria: [],
    nextPendenciaId: 1,
  };

  function row(pendencia) {
    const caso = state.casos.find((item) => item.id === pendencia.caso_id);
    const criador = state.usuarios.find((item) => item.id === Number(pendencia.criado_por));
    const resolvedor = state.usuarios.find((item) => item.id === Number(pendencia.resolvido_por));
    return {
      id: pendencia.id,
      casoCodigo: caso?.codigo,
      casoId: pendencia.caso_id,
      categoria: pendencia.categoria,
      descricao: pendencia.descricao,
      situacao: pendencia.situacao,
      criadoEm: pendencia.criado_em,
      criadoPorId: pendencia.criado_por,
      criadoPorNome: criador?.nome || null,
      resolvidoEm: pendencia.resolvido_em,
      resolvidoPorId: pendencia.resolvido_por,
      resolvidoPorNome: resolvedor?.nome || null,
      evidenciaResolucao: pendencia.evidencia_resolucao,
    };
  }

  return {
    state,
    async execute(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      if (normalized.startsWith('SELECT id, codigo FROM casos WHERE codigo =') || normalized.startsWith('SELECT id FROM casos WHERE codigo =')) {
        return [state.casos.filter((item) => item.codigo === params[0]).map(({ id, codigo }) => ({ id, codigo }))];
      }
      if (normalized.startsWith('SELECT p.id')) {
        let selected = [...state.pendencias];
        if (normalized.includes('WHERE p.id =')) {
          selected = selected.filter((item) => item.id === Number(params[0]));
        } else if (normalized.includes('WHERE p.caso_id = ? AND p.id = ?')) {
          selected = selected.filter((item) => item.caso_id === Number(params[0]) && item.id === Number(params[1]));
        } else if (normalized.includes('WHERE p.caso_id = ? AND p.situacao = ?')) {
          selected = selected.filter((item) => item.caso_id === Number(params[0]) && item.situacao === params[1]);
        } else if (normalized.includes('WHERE p.caso_id = ?')) {
          selected = selected.filter((item) => item.caso_id === Number(params[0]));
        } else if (normalized.includes('WHERE p.situacao = ?')) {
          selected = selected.filter((item) => item.situacao === params[0]);
        }
        if (normalized.includes('LIMIT ? OFFSET ?')) {
          const limitIdx = params.length - 2;
          const offsetIdx = params.length - 1;
          selected = selected.slice(Number(params[offsetIdx]), Number(params[offsetIdx]) + Number(params[limitIdx]));
        }
        return [selected.map(row)];
      }
      if (normalized.startsWith('INSERT INTO pendencias')) {
        const [caso_id, categoria, descricao, criado_por] = params;
        const created = {
          id: state.nextPendenciaId++,
          caso_id,
          categoria,
          descricao,
          situacao: 'ABERTA',
          criado_por,
          criado_em: '2026-11-19T12:00:00.000Z',
          resolvido_por: null,
          resolvido_em: null,
          evidencia_resolucao: null,
        };
        state.pendencias.push(created);
        return [{ insertId: created.id }];
      }
      if (normalized.startsWith('UPDATE pendencias')) {
        const [resolvido_por, evidencia_resolucao, id, caso_id] = params;
        const item = state.pendencias.find((entry) => entry.id === Number(id) && entry.caso_id === Number(caso_id) && entry.situacao === 'ABERTA');
        if (!item) return [{ affectedRows: 0 }];
        Object.assign(item, {
          situacao: 'RESOLVIDA',
          resolvido_por,
          resolvido_em: '2026-11-19T12:30:00.000Z',
          evidencia_resolucao,
        });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO auditoria')) {
        const [usuario_id, entidade, entidade_id, acao, detalhes, ip_origem] = params;
        state.auditoria.push({ usuario_id, entidade, entidade_id, acao, detalhes, ip_origem });
        return [{ insertId: state.auditoria.length }];
      }
      throw new Error(`SQL não contemplado pelo fake: ${normalized}`);
    },
  };
}

async function request(app, path, { perfil, userId = 10, ...options } = {}) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const headers = { ...(options.headers || {}) };
    if (perfil) {
      const token = jwt.sign({ perfil }, config.jwtSecret, {
        subject: String(userId), algorithm: 'HS256', expiresIn: '8h',
      });
      headers.authorization = `Bearer ${token}`;
    }
    return await fetch(`http://127.0.0.1:${server.address().port}${path}`, { ...options, headers });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function json(method, body, perfil, userId = 10) {
  return {
    method, perfil, userId,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}

function setup() {
  const pool = createPool();
  const app = createApp({ config, authService: {}, pool });
  return { app, pool };
}

test('pendências: cria com contrato aprovado, responsável autenticado e evento de auditoria sem dados textuais', async () => {
  const { app, pool } = setup();
  const response = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'DOCUMENTACAO', descricao: 'Confirmar recebimento do documento operacional.',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));

  assert.equal(response.status, 201);
  const { pendencia } = await response.json();
  assert.equal(pendencia.id, 1);
  assert.equal(pendencia.categoria, 'DOCUMENTACAO');
  assert.equal(pendencia.descricao, 'Confirmar recebimento do documento operacional.');
  assert.equal(pendencia.situacao, 'ABERTA');
  assert.equal(pendencia.criadoPor.id, 10);
  assert.equal(pendencia.criadoPor.nome, 'Vigilante Fictícia');
  assert.equal(pendencia.resolvidoEm, null);
  assert.equal(pendencia.resolvidoPor, null);
  assert.equal(pendencia.evidenciaResolucao, null);

  assert.deepEqual(pool.state.auditoria.map((event) => event.acao), ['PENDENCIA_CRIADA']);
  const auditEvent = pool.state.auditoria[0];
  assert.equal(Number(auditEvent.usuario_id), 10);
  assert.equal(auditEvent.entidade, 'pendencias');
  assert.equal(auditEvent.entidade_id, 1);
  const detalhesCriacao = typeof auditEvent.detalhes === 'string' ? JSON.parse(auditEvent.detalhes) : auditEvent.detalhes;
  assert.equal(detalhesCriacao.casoId, 1);
  assert.equal(detalhesCriacao.casoCodigo, 'VS-TESTE-01');
  assert.equal(detalhesCriacao.pendenciaId, 1);
  assert.equal(detalhesCriacao.descricao, undefined);
});

test('pendências: aceita limites válidos (categoria 60, descrição 3 e 500 caracteres)', async () => {
  const { app } = setup();
  const categoria = 'C'.repeat(60);
  const minDescricao = 'ABC';
  const maxDescricao = 'D'.repeat(500);

  const resMin = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria, descricao: minDescricao,
  }, 'ADMINISTRADOR', 20));
  assert.equal(resMin.status, 201);
  assert.equal((await resMin.json()).pendencia.descricao, minDescricao);

  const resMax = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'VALIDA', descricao: maxDescricao,
  }, 'ADMINISTRADOR', 20));
  assert.equal(resMax.status, 201);
  assert.equal((await resMax.json()).pendencia.descricao, maxDescricao);
});

test('pendências: lista por caso (inclusive com ?situacao=ABERTA) e fila geral com extensão SCRUM-74', async () => {
  const { app } = setup();
  await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'CONTATO', descricao: 'Retornar ligação para paciente.',
  }, 'ADMINISTRADOR', 20));

  const byCaseAll = await request(app, '/api/casos/VS-TESTE-01/pendencias', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(byCaseAll.status, 200);
  const byCaseData = await byCaseAll.json();
  assert.equal(byCaseData.pendencias.length, 1);
  assert.equal(byCaseData.pendencias[0].categoria, 'CONTATO');
  assert.equal(byCaseData.pendencias[0].criadoPor.nome, 'Administrador Fictício');

  const byCaseAberta = await request(app, '/api/casos/VS-TESTE-01/pendencias?situacao=ABERTA', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(byCaseAberta.status, 200);
  assert.equal((await byCaseAberta.json()).pendencias.length, 1);

  const byCaseResolvida = await request(app, '/api/casos/VS-TESTE-01/pendencias?situacao=RESOLVIDA', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(byCaseResolvida.status, 200);
  assert.equal((await byCaseResolvida.json()).pendencias.length, 0);

  const queue = await request(app, '/api/pendencias?situacao=ABERTA&limite=10&offset=0', {
    perfil: 'ADMINISTRADOR', userId: 20,
  });
  assert.equal(queue.status, 200);
  const queueData = await queue.json();
  assert.equal(queueData.pendencias[0].categoria, 'CONTATO');
  assert.equal(queueData.pendencias[0].caso.codigo, 'VS-TESTE-01');
});

test('pendências: resolve por PATCH /api/casos/:codigo/pendencias/:pendenciaId/resolver com evidenciaResolucao e audita', async () => {
  const { app, pool } = setup();
  const created = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'DOCUMENTO', descricao: 'Solicitar documento atualizado para arquivo.',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));
  const { pendencia } = await created.json();

  const resolved = await request(app, `/api/casos/VS-TESTE-01/pendencias/${pendencia.id}/resolver`, json('PATCH', {
    evidenciaResolucao: 'Documento recebido e conferido manualmente.',
  }, 'ADMINISTRADOR', 20));

  assert.equal(resolved.status, 200);
  const result = (await resolved.json()).pendencia;
  assert.equal(result.situacao, 'RESOLVIDA');
  assert.equal(result.resolvidoPor.id, 20);
  assert.equal(result.resolvidoPor.nome, 'Administrador Fictício');
  assert.equal(result.evidenciaResolucao, 'Documento recebido e conferido manualmente.');
  assert.equal(result.resolvidoEm, '2026-11-19T12:30:00.000Z');

  assert.deepEqual(pool.state.auditoria.map((event) => event.acao), ['PENDENCIA_CRIADA', 'PENDENCIA_RESOLVIDA']);
  const auditResolved = pool.state.auditoria[1];
  assert.equal(Number(auditResolved.usuario_id), 20);
  assert.equal(auditResolved.entidade, 'pendencias');
  assert.equal(auditResolved.entidade_id, pendencia.id);
  const detalhesResolucao = typeof auditResolved.detalhes === 'string' ? JSON.parse(auditResolved.detalhes) : auditResolved.detalhes;
  assert.equal(detalhesResolucao.casoId, 1);
  assert.equal(detalhesResolucao.casoCodigo, 'VS-TESTE-01');
  assert.equal(detalhesResolucao.pendenciaId, pendencia.id);
  assert.equal(detalhesResolucao.evidenciaResolucao, undefined);

  // Tentativa repetida retorna 409 Conflict
  const repeated = await request(app, `/api/casos/VS-TESTE-01/pendencias/${pendencia.id}/resolver`, json('PATCH', {
    evidenciaResolucao: 'Tentativa repetida de resolução.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(repeated.status, 409);
});

test('pendências: garante que pendência resolvida pertence ao :codigo informado na rota', async () => {
  const { app } = setup();
  // Cria pendência no caso 1 (VS-TESTE-01)
  const created = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'CONTATO', descricao: 'Tentativa de contato com paciente.',
  }, 'ADMINISTRADOR', 20));
  const { pendencia } = await created.json();

  // Tenta resolver apontando para o caso 2 (VS-TESTE-02)
  const mismatch = await request(app, `/api/casos/VS-TESTE-02/pendencias/${pendencia.id}/resolver`, json('PATCH', {
    evidenciaResolucao: 'Evidência tentando resolver caso trocado.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(mismatch.status, 404);
  assert.equal((await mismatch.json()).erro, 'Pendência não encontrada.');
});

test('pendências: rejeita campos inválidos e limites fora de 3 a 500 caracteres', async () => {
  const { app } = setup();
  const invalidBodies = [
    { categoria: 'x'.repeat(61), descricao: 'Descrição válida de teste.' },
    { categoria: 'DOCUMENTO', descricao: 'AB' }, // menor que 3
    { categoria: 'DOCUMENTO', descricao: ' ' }, // espaço vazio
    { categoria: 'DOCUMENTO', descricao: 'x'.repeat(501) }, // maior que 500
    { categoria: 'DOCUMENTO', descricao: 'Descrição válida.', situacao: 'RESOLVIDA' }, // campo extra
  ];
  for (const body of invalidBodies) {
    const response = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', body, 'ADMINISTRADOR'));
    assert.equal(response.status, 400);
    assert.ok((await response.json()).erro);
  }

  // Resolução com evidência inválida (< 3 ou > 500 ou campos extras)
  const invalidResolutions = [
    { evidenciaResolucao: 'NO' }, // 2 caracteres
    { evidenciaResolucao: ' ' },
    { evidenciaResolucao: 'x'.repeat(501) }, // 501 caracteres
    { justificativa: 'Nome antigo do campo' }, // campo antigo
  ];
  for (const body of invalidResolutions) {
    const response = await request(app, '/api/casos/VS-TESTE-01/pendencias/1/resolver', json('PATCH', body, 'ADMINISTRADOR'));
    assert.equal(response.status, 400);
  }
});

test('pendências: valida filtros de listagem e trata caso inexistente', async () => {
  const { app } = setup();
  const invalidFilter = await request(app, '/api/pendencias?situacao=INVALIDA', { perfil: 'ADMINISTRADOR' });
  assert.equal(invalidFilter.status, 400);

  const invalidCaseFilter = await request(app, '/api/casos/VS-TESTE-01/pendencias?situacao=OUTRA', { perfil: 'ADMINISTRADOR' });
  assert.equal(invalidCaseFilter.status, 400);

  const missingCase = await request(app, '/api/casos/VS-NAO-EXISTE/pendencias', json('POST', {
    categoria: 'CONTATO', descricao: 'Descrição fictícia válida.',
  }, 'ADMINISTRADOR'));
  assert.equal(missingCase.status, 404);

  const missingPendency = await request(app, '/api/casos/VS-TESTE-01/pendencias/999/resolver', json('PATCH', {
    evidenciaResolucao: 'Evidência fictícia válida.',
  }, 'ADMINISTRADOR'));
  assert.equal(missingPendency.status, 404);
});

test('pendências: restringe Profissional de Unidade e audita acesso negado', async () => {
  const { app, pool } = setup();
  const responseQueue = await request(app, '/api/pendencias', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(responseQueue.status, 403);
  assert.deepEqual(await responseQueue.json(), { erro: 'Acesso não autorizado.' });
  assert.equal(pool.state.auditoria[0].acao, 'ACCESS_DENIED');
  assert.equal(pool.state.auditoria[0].entidade, 'pendencias');

  const responseCase = await request(app, '/api/casos/VS-TESTE-01/pendencias', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(responseCase.status, 403);

  const unknownProfile = await request(app, '/api/casos/VS-TESTE-01/pendencias', { perfil: 'PERFIL_DESCONHECIDO' });
  assert.equal(unknownProfile.status, 403);
});

test('pendências: exige autenticação', async () => {
  const { app } = setup();
  const resQueue = await request(app, '/api/pendencias');
  assert.equal(resQueue.status, 401);

  const resCase = await request(app, '/api/casos/VS-TESTE-01/pendencias');
  assert.equal(resCase.status, 401);
});
