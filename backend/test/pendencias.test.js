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
    casos: [{ id: 1, codigo: 'VS-TESTE-01' }],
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
    const responsavel = state.usuarios.find((item) => item.id === Number(pendencia.registrado_por));
    const responsavelResolucao = state.usuarios.find((item) => item.id === Number(pendencia.resolvido_por));
    return {
      id: pendencia.id,
      casoCodigo: caso?.codigo,
      categoria: pendencia.categoria,
      descricao: pendencia.descricao,
      situacao: pendencia.situacao,
      dataRegistro: pendencia.registrado_em,
      responsavelId: pendencia.registrado_por,
      responsavelNome: responsavel?.nome || null,
      dataResolucao: pendencia.resolvido_em,
      resolucaoResponsavelId: pendencia.resolvido_por,
      resolucaoResponsavelNome: responsavelResolucao?.nome || null,
      justificativaResolucao: pendencia.justificativa_resolucao,
    };
  }

  return {
    state,
    async execute(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      if (normalized.startsWith('SELECT id FROM casos WHERE codigo =')) {
        return [state.casos.filter((item) => item.codigo === params[0]).map(({ id }) => ({ id }))];
      }
      if (normalized.startsWith('SELECT id, caso_id AS casoId, situacao FROM pendencias')) {
        return [state.pendencias.filter((item) => item.id === Number(params[0])).map((item) => ({
          id: item.id, casoId: item.caso_id, situacao: item.situacao,
        }))];
      }
      if (normalized.startsWith('SELECT p.id')) {
        let selected = [...state.pendencias];
        if (normalized.includes('WHERE p.id =')) selected = selected.filter((item) => item.id === Number(params[0]));
        else if (normalized.includes('WHERE p.caso_id =')) selected = selected.filter((item) => item.caso_id === Number(params[0]));
        else if (normalized.includes('WHERE p.situacao =')) selected = selected.filter((item) => item.situacao === params[0]);
        if (normalized.includes('LIMIT ? OFFSET ?')) {
          const index = normalized.includes('WHERE p.situacao =') ? 1 : 0;
          selected = selected.slice(Number(params[index + 1]), Number(params[index + 1]) + Number(params[index]));
        }
        return [selected.map(row)];
      }
      if (normalized.startsWith('INSERT INTO pendencias')) {
        const [caso_id, categoria, descricao, registrado_por] = params;
        const created = {
          id: state.nextPendenciaId++, caso_id, categoria, descricao,
          situacao: 'ABERTA', registrado_por, registrado_em: '2026-11-19T12:00:00.000Z',
          resolvido_por: null, resolvido_em: null, justificativa_resolucao: null,
        };
        state.pendencias.push(created);
        return [{ insertId: created.id }];
      }
      if (normalized.startsWith('UPDATE pendencias')) {
        const [resolvido_por, justificativa_resolucao, id] = params;
        const item = state.pendencias.find((entry) => entry.id === Number(id) && entry.situacao === 'ABERTA');
        if (!item) return [{ affectedRows: 0 }];
        Object.assign(item, {
          situacao: 'RESOLVIDA', resolvido_por,
          resolvido_em: '2026-11-19T12:30:00.000Z', justificativa_resolucao,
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

test('pendências: cria com categoria livre, responsável autenticado e evento de auditoria', async () => {
  const { app, pool } = setup();
  const response = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'Documentação', descricao: 'Confirmar recebimento do documento.',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));

  assert.equal(response.status, 201);
  const { pendencia } = await response.json();
  assert.equal(pendencia.caso.codigo, 'VS-TESTE-01');
  assert.equal(pendencia.categoria, 'Documentação');
  assert.equal(pendencia.responsavel.nome, 'Vigilante Fictícia');
  assert.equal(pendencia.situacao, 'ABERTA');
  assert.equal(pendencia.resolucao, null);
  assert.deepEqual(pool.state.auditoria.map((event) => event.acao), ['PENDENCY_CREATED']);
});

test('pendências: aceita categoria com exatamente 60 caracteres', async () => {
  const { app } = setup();
  const categoria = 'C'.repeat(60);
  const response = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria, descricao: 'Descrição fictícia dentro do limite.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(response.status, 201);
  assert.equal((await response.json()).pendencia.categoria, categoria);
});

test('pendências: lista por caso e fila geral com filtro de situação', async () => {
  const { app } = setup();
  await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'Contato', descricao: 'Retornar ligação.',
  }, 'ADMINISTRADOR', 20));

  const byCase = await request(app, '/api/casos/VS-TESTE-01/pendencias', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(byCase.status, 200);
  assert.equal((await byCase.json()).pendencias.length, 1);

  const queue = await request(app, '/api/pendencias?situacao=ABERTA&limite=10&offset=0', {
    perfil: 'ADMINISTRADOR', userId: 20,
  });
  assert.equal(queue.status, 200);
  assert.equal((await queue.json()).pendencias[0].categoria, 'Contato');
});

test('pendências: resolve uma vez, guarda evidência, responsável e audita', async () => {
  const { app, pool } = setup();
  const created = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'Documento', descricao: 'Solicitar documento atualizado.',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));
  const { pendencia } = await created.json();

  const resolved = await request(app, `/api/pendencias/${pendencia.id}/resolucao`, json('PATCH', {
    justificativa: 'Documento recebido e anexado ao prontuário fictício.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(resolved.status, 200);
  const result = (await resolved.json()).pendencia;
  assert.equal(result.situacao, 'RESOLVIDA');
  assert.equal(result.resolucao.responsavel.nome, 'Administrador Fictício');
  assert.equal(result.resolucao.justificativa, 'Documento recebido e anexado ao prontuário fictício.');
  assert.deepEqual(pool.state.auditoria.map((event) => event.acao), ['PENDENCY_CREATED', 'PENDENCY_RESOLVED']);

  const repeated = await request(app, `/api/pendencias/${pendencia.id}/resolucao`, json('PATCH', {
    justificativa: 'Tentativa repetida.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(repeated.status, 409);
});

test('pendências: rejeita campos inválidos, categoria acima de 60 e textos acima de 2000', async () => {
  const { app } = setup();
  const invalidBodies = [
    { categoria: 'x'.repeat(61), descricao: 'Descrição válida.' },
    { categoria: 'Categoria', descricao: ' ' },
    { categoria: 'Categoria', descricao: 'x'.repeat(2001) },
    { categoria: 'Categoria', descricao: 'Descrição.', situacao: 'RESOLVIDA' },
  ];
  for (const body of invalidBodies) {
    const response = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', body, 'ADMINISTRADOR'));
    assert.equal(response.status, 400);
    assert.ok((await response.json()).erro);
  }
  const invalidResolution = await request(app, '/api/pendencias/1/resolucao', json('PATCH', {
    justificativa: 'x'.repeat(2001),
  }, 'ADMINISTRADOR'));
  assert.equal(invalidResolution.status, 400);
});

test('pendências: valida filtros de fila e trata caso ou pendência inexistentes', async () => {
  const { app } = setup();
  const invalidFilter = await request(app, '/api/pendencias?situacao=INVALIDA', { perfil: 'ADMINISTRADOR' });
  assert.equal(invalidFilter.status, 400);

  const missingCase = await request(app, '/api/casos/VS-NAO-EXISTE/pendencias', json('POST', {
    categoria: 'Contato', descricao: 'Descrição fictícia.',
  }, 'ADMINISTRADOR'));
  assert.equal(missingCase.status, 404);

  const missingPendency = await request(app, '/api/pendencias/999/resolucao', json('PATCH', {
    justificativa: 'Evidência fictícia.',
  }, 'ADMINISTRADOR'));
  assert.equal(missingPendency.status, 404);
});

test('pendências: restringe Profissional de Unidade e audita acesso negado', async () => {
  const { app, pool } = setup();
  const response = await request(app, '/api/pendencias', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { erro: 'Acesso não autorizado.' });
  assert.equal(pool.state.auditoria[0].acao, 'ACCESS_DENIED');
  assert.equal(pool.state.auditoria[0].entidade, 'pendencias');

  const unknownProfile = await request(app, '/api/casos/VS-TESTE-01/pendencias', { perfil: 'PERFIL_DESCONHECIDO' });
  assert.equal(unknownProfile.status, 403);
  assert.equal(pool.state.auditoria.length, 2);
});

test('pendências: exige autenticação', async () => {
  const { app } = setup();
  const response = await request(app, '/api/pendencias');
  assert.equal(response.status, 401);
});
