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
    usuarios: [{ id: 10, nome: 'Vigilante Fictícia' }, { id: 20, nome: 'Administrador Fictício' }],
    pendencias: [],
    auditoria: [],
    nextId: 1,
  };

  function mapRow(item) {
    const caso = state.casos.find((row) => row.id === item.caso_id);
    const responsavel = state.usuarios.find((row) => row.id === Number(item.registrado_por));
    const responsavelResolucao = state.usuarios.find((row) => row.id === Number(item.resolvido_por));
    return {
      id: item.id,
      casoCodigo: caso?.codigo,
      categoria: item.categoria,
      descricao: item.descricao,
      situacao: item.situacao,
      dataRegistro: item.registrado_em,
      responsavelId: item.registrado_por,
      responsavelNome: responsavel?.nome || null,
      dataResolucao: item.resolvido_em,
      resolucaoResponsavelId: item.resolvido_por,
      resolucaoResponsavelNome: responsavelResolucao?.nome || null,
      justificativaResolucao: item.justificativa_resolucao,
    };
  }

  return {
    state,
    async execute(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      if (normalized.startsWith('SELECT id FROM casos WHERE codigo =')) {
        return [state.casos.filter((item) => item.codigo === params[0]).map(({ id }) => ({ id }))];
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
        return [selected.map(mapRow)];
      }
      if (normalized.startsWith('INSERT INTO pendencias')) {
        const [caso_id, categoria, descricao, registrado_por] = params;
        const item = {
          id: state.nextId++, caso_id, categoria, descricao, registrado_por,
          situacao: 'ABERTA', registrado_em: '2026-11-22T12:00:00.000Z',
          resolvido_por: null, resolvido_em: null, justificativa_resolucao: null,
        };
        state.pendencias.push(item);
        return [{ insertId: item.id }];
      }
      if (normalized.startsWith('UPDATE pendencias')) {
        const [resolvido_por, justificativa_resolucao, id] = params;
        const item = state.pendencias.find((row) => row.id === Number(id) && row.situacao === 'ABERTA');
        if (!item) return [{ affectedRows: 0 }];
        Object.assign(item, {
          situacao: 'RESOLVIDA', resolvido_por, justificativa_resolucao,
          resolvido_em: '2026-11-22T12:30:00.000Z',
        });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO auditoria')) {
        const [usuarioId, entidade, entidadeId, acao, detalhes] = params;
        state.auditoria.push({ usuarioId, entidade, entidadeId, acao, detalhes });
        return [{ insertId: state.auditoria.length }];
      }
      throw new Error(`SQL não contemplado pelo teste: ${normalized}`);
    },
  };
}

async function request(app, path, { perfil, userId = 10, ...options } = {}) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const headers = { ...(options.headers || {}) };
    if (perfil) {
      headers.authorization = `Bearer ${jwt.sign({ perfil }, config.jwtSecret, {
        subject: String(userId), algorithm: 'HS256', expiresIn: '8h',
      })}`;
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
  return { pool, app: createApp({ config, authService: {}, pool }) };
}

test('pendências: cria, consulta nas duas áreas, resolve e atualiza o estado auditado', async () => {
  const { app, pool } = setup();
  const created = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'Documentação',
    descricao: 'Confirmar recebimento de informação operacional.',
  }, 'VIGILANCIA_EPIDEMIOLOGICA'));
  assert.equal(created.status, 201);
  const pendencia = (await created.json()).pendencia;
  assert.equal(pendencia.situacao, 'ABERTA');
  assert.equal(pendencia.responsavel.nome, 'Vigilante Fictícia');

  const byCase = await request(app, '/api/casos/VS-TESTE-01/pendencias', { perfil: 'ADMINISTRADOR', userId: 20 });
  assert.equal(byCase.status, 200);
  assert.equal((await byCase.json()).pendencias.length, 1);

  const queue = await request(app, '/api/pendencias', { perfil: 'ADMINISTRADOR', userId: 20 });
  assert.equal(queue.status, 200);
  assert.equal((await queue.json()).pendencias[0].caso.codigo, 'VS-TESTE-01');

  const resolved = await request(app, `/api/pendencias/${pendencia.id}/resolucao`, json('PATCH', {
    justificativa: 'Informação conferida manualmente na fonte operacional.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(resolved.status, 200);
  const result = (await resolved.json()).pendencia;
  assert.equal(result.situacao, 'RESOLVIDA');
  assert.equal(result.resolucao.responsavel.nome, 'Administrador Fictício');
  assert.deepEqual(pool.state.auditoria.map((event) => event.acao), [
    'PENDENCY_CREATED', 'PENDENCY_LISTED', 'PENDENCY_LISTED', 'PENDENCY_RESOLVED',
  ]);

  const repeated = await request(app, `/api/pendencias/${pendencia.id}/resolucao`, json('PATCH', {
    justificativa: 'Segunda tentativa fictícia.',
  }, 'ADMINISTRADOR', 20));
  assert.equal(repeated.status, 409);
});

test('pendências: aplica autenticação, autorização e validação do contrato', async () => {
  const { app, pool } = setup();
  assert.equal((await request(app, '/api/pendencias')).status, 401);

  const forbidden = await request(app, '/api/pendencias', { perfil: 'PROFISSIONAL_UNIDADE' });
  assert.equal(forbidden.status, 403);
  assert.equal(pool.state.auditoria[0].acao, 'ACCESS_DENIED');

  const invalid = await request(app, '/api/casos/VS-TESTE-01/pendencias', json('POST', {
    categoria: 'x'.repeat(61), descricao: '', situacao: 'RESOLVIDA',
  }, 'ADMINISTRADOR', 20));
  assert.equal(invalid.status, 400);

  const missing = await request(app, '/api/casos/VS-INEXISTENTE/pendencias', { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' });
  assert.equal(missing.status, 404);
});
