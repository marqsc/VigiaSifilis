const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const { createAuthService } = require('../src/services/authService');

const config = { corsOrigin: 'http://localhost:3000', jwtSecret: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres', jwtExpiresIn: '8h' };
const UNIDADES = [
  { id: 1, nome: 'UBS A (fictícia)', cnes: null, tipo: 'UBS', ativa: true },
  { id: 2, nome: 'UBS B (fictícia)', cnes: null, tipo: 'UBS', ativa: true },
  { id: 3, nome: 'UBS C inativa (fictícia)', cnes: null, tipo: 'UBS', ativa: false },
];

// Repositórios em memória: exercitam rotas, middlewares e regras sem MySQL.
function createFakes() {
  let nextId = 10;
  let nextUnitId = 4;
  const unidades = UNIDADES.map((unidade) => ({ ...unidade }));
  const users = new Map([
    [1, { id: 1, nome: 'Admin', email: 'admin@exemplo.local', perfil: 'ADMINISTRADOR', ativo: true, unidadeIds: [], criadoEm: 'x' }],
    [2, { id: 2, nome: 'Vigilância', email: 'vig@exemplo.local', perfil: 'VIGILANCIA_EPIDEMIOLOGICA', ativo: true, unidadeIds: [], criadoEm: 'x' }],
    [3, { id: 3, nome: 'Profissional', email: 'prof@exemplo.local', perfil: 'PROFISSIONAL_UNIDADE', ativo: true, unidadeIds: [1], criadoEm: 'x' }],
  ]);
  const view = (u) => ({ ...u, unidades: u.unidadeIds.map((id) => UNIDADES.find((x) => x.id === id)).map(({ id, nome, ativa }) => ({ id, nome, ativa })) });
  const userRepository = {
    async findActiveByEmail() { return null; },
    async findActiveById(id) { const u = users.get(Number(id)); return u?.ativo ? { ...u, senhaHash: 'x' } : null; },
    async listUnitsByUserId(id) { return view(users.get(Number(id))).unidades.map(({ id: i, nome }) => ({ id: i, nome })); },
  };
  const usuarioRepository = {
    async listar() { return [...users.values()].map(view); },
    async findById(id) { const u = users.get(id); return u ? view(u) : null; },
    async countActiveAdministrators(excl) { return [...users.values()].filter((u) => u.perfil === 'ADMINISTRADOR' && u.ativo && u.id !== excl).length; },
    async create({ nome, email, perfil, unidadeIds }) {
      if ([...users.values()].some((u) => u.email === email)) { const { ConflictError } = require('../src/errors'); throw new ConflictError('E-mail já cadastrado.'); }
      const u = { id: nextId++, nome, email, perfil, ativo: true, unidadeIds, criadoEm: 'x' };
      users.set(u.id, u);
      return view(u);
    },
    async update(id, { nome, perfil, unidadeIds }) {
      const u = users.get(id);
      const vinculos = { adicionadas: unidadeIds.filter((i) => !u.unidadeIds.includes(i)), removidas: u.unidadeIds.filter((i) => !unidadeIds.includes(i)) };
      Object.assign(u, { nome, perfil, unidadeIds });
      return { usuario: view(u), vinculos };
    },
    async setActive(id, ativo) { users.get(id).ativo = ativo; return view(users.get(id)); },
  };
  const unidadeRepository = {
    async listar({ ids, ativa }) { return unidades.filter((u) => (!ids || ids.includes(u.id)) && (ativa === undefined || u.ativa === ativa)); },
    async findById(id) { return unidades.find((u) => u.id === id) || null; },
    async create(values) {
      if (values.cnes && unidades.some((unidade) => unidade.cnes === values.cnes)) {
        const error = new Error('Duplicate CNES'); error.code = 'ER_DUP_ENTRY'; throw error;
      }
      const unidade = { id: nextUnitId++, ativa: true, ...values };
      unidades.push(unidade);
      return { ...unidade };
    },
    async update(id, values) {
      const unidade = unidades.find((item) => item.id === id);
      if (values.cnes && unidades.some((item) => item.id !== id && item.cnes === values.cnes)) {
        const error = new Error('Duplicate CNES'); error.code = 'ER_DUP_ENTRY'; throw error;
      }
      Object.assign(unidade, values);
      return { ...unidade };
    },
    async setActive(id, ativa) {
      const unidade = unidades.find((item) => item.id === id);
      unidade.ativa = ativa;
      return { ...unidade };
    },
  };
  const auditoriaRepository = {
    async registrar() { return 1; },
    async listar({ pagina = 1, tamanhoPagina = 20 }) {
      return { linhas: [], total: 0, pagina: Number(pagina), tamanhoPagina: Number(tamanhoPagina) };
    },
  };
  return { userRepository, usuarioRepository, unidadeRepository, auditoriaRepository, users, unidades };
}

function setup() {
  const fakes = createFakes();
  const authService = createAuthService({ userRepository: fakes.userRepository, jwtSecret: config.jwtSecret, jwtExpiresIn: config.jwtExpiresIn });
  const app = createApp({
    config,
    authService,
    usuarioRepository: fakes.usuarioRepository,
    unidadeRepository: fakes.unidadeRepository,
    auditoriaRepository: fakes.auditoriaRepository,
  });
  return { app, ...fakes };
}

const tokenDe = (id, perfil = 'ADMINISTRADOR') => jwt.sign({ perfil }, config.jwtSecret, { subject: String(id), algorithm: 'HS256', expiresIn: '8h' });

async function call(app, method, path, { token, body } = {}) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const novo = { nome: 'Nova Pessoa', email: 'Nova@Exemplo.Local', senha: 'senha-ficticia-longa', perfil: 'PROFISSIONAL_UNIDADE', unidadeIds: [2] };

test('sem token a administração de usuários retorna 401', async () => {
  const { app } = setup();
  assert.equal((await call(app, 'GET', '/api/usuarios')).status, 401);
});

test('somente Administrador acessa /api/usuarios (Vigilância e Profissional recebem 403)', async () => {
  const { app } = setup();
  assert.equal((await call(app, 'GET', '/api/usuarios', { token: tokenDe(2) })).status, 403);
  assert.equal((await call(app, 'POST', '/api/usuarios', { token: tokenDe(3), body: novo })).status, 403);
  assert.equal((await call(app, 'GET', '/api/usuarios', { token: tokenDe(1) })).status, 200);
});

test('o perfil vem do banco, não do token: token antigo de admin não vale após rebaixamento', async () => {
  const { app, users } = setup();
  users.get(1).perfil = 'PROFISSIONAL_UNIDADE';
  assert.equal((await call(app, 'GET', '/api/usuarios', { token: tokenDe(1, 'ADMINISTRADOR') })).status, 403);
});

test('usuário desativado perde o acesso imediatamente (token ainda válido retorna 401)', async () => {
  const { app } = setup();
  const token = tokenDe(3, 'PROFISSIONAL_UNIDADE');
  assert.equal((await call(app, 'GET', '/api/unidades', { token })).status, 200);
  const desativar = await call(app, 'PATCH', '/api/usuarios/3/status', { token: tokenDe(1), body: { ativo: false } });
  assert.equal(desativar.status, 200);
  assert.equal(desativar.body.usuario.ativo, false);
  assert.equal((await call(app, 'GET', '/api/unidades', { token })).status, 401);
});

test('cria usuário com e-mail normalizado, vínculo a unidade e sem expor senha', async () => {
  const { app } = setup();
  const r = await call(app, 'POST', '/api/usuarios', { token: tokenDe(1), body: novo });
  assert.equal(r.status, 201);
  assert.equal(r.body.usuario.email, 'nova@exemplo.local');
  assert.deepEqual(r.body.usuario.unidades.map((u) => u.id), [2]);
  assert.equal(JSON.stringify(r.body).includes('senha'), false);
});

test('validações de criação: senha curta, e-mail inválido, profissional sem unidade, unidade inexistente', async () => {
  const { app } = setup();
  const token = tokenDe(1);
  const r = await call(app, 'POST', '/api/usuarios', { token, body: { nome: 'A', email: 'x', senha: 'curta', perfil: 'PROFISSIONAL_UNIDADE' } });
  assert.equal(r.status, 400);
  assert.equal(r.body.erro, 'Dados inválidos.');
  assert.deepEqual(Object.keys(r.body.campos).sort(), ['email', 'nome', 'senha', 'unidadeIds']);
  const perfilRuim = await call(app, 'POST', '/api/usuarios', { token, body: { ...novo, perfil: 'ROOT' } });
  assert.equal(perfilRuim.status, 400);
});

test('e-mail duplicado retorna 409', async () => {
  const { app } = setup();
  const r = await call(app, 'POST', '/api/usuarios', { token: tokenDe(1), body: { ...novo, email: 'prof@exemplo.local' } });
  assert.equal(r.status, 409);
});

test('atualiza perfil e vínculos de unidade', async () => {
  const { app } = setup();
  const r = await call(app, 'PATCH', '/api/usuarios/3', { token: tokenDe(1), body: { unidadeIds: [1, 2] } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.usuario.unidades.map((u) => u.id), [1, 2]);
  const semUnidade = await call(app, 'PATCH', '/api/usuarios/3', { token: tokenDe(1), body: { unidadeIds: [] } });
  assert.equal(semUnidade.status, 400);
});

test('proteções: não desativar a si mesmo, não rebaixar a si mesmo, manter um admin ativo', async () => {
  const { app, users } = setup();
  const token = tokenDe(1);
  assert.equal((await call(app, 'PATCH', '/api/usuarios/1/status', { token, body: { ativo: false } })).status, 409);
  assert.equal((await call(app, 'PATCH', '/api/usuarios/1', { token, body: { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' } })).status, 409);
  users.set(9, { id: 9, nome: 'Outro admin', email: 'o@exemplo.local', perfil: 'ADMINISTRADOR', ativo: true, unidadeIds: [], criadoEm: 'x' });
  assert.equal((await call(app, 'PATCH', '/api/usuarios/9/status', { token, body: { ativo: false } })).status, 200);
  users.get(9).ativo = false;
  // 1 é o único admin ativo: outro admin ativo não pode ser o último a cair
  users.get(9).ativo = true;
  assert.equal((await call(app, 'PATCH', '/api/usuarios/9', { token: tokenDe(9), body: { perfil: 'VIGILANCIA_EPIDEMIOLOGICA' } })).status, 409);
});

test('status exige booleano e id inválido retorna 400', async () => {
  const { app } = setup();
  const token = tokenDe(1);
  assert.equal((await call(app, 'PATCH', '/api/usuarios/3/status', { token, body: { ativo: 'sim' } })).status, 400);
  assert.equal((await call(app, 'GET', '/api/usuarios/abc', { token })).status, 400);
  assert.equal((await call(app, 'GET', '/api/usuarios/999', { token })).status, 404);
});

test('unidades: profissional vê só as suas; vigilância e admin veem toda a rede', async () => {
  const { app } = setup();
  const prof = await call(app, 'GET', '/api/unidades', { token: tokenDe(3, 'PROFISSIONAL_UNIDADE') });
  assert.deepEqual(prof.body.unidades.map((u) => u.id), [1]);
  const vig = await call(app, 'GET', '/api/unidades', { token: tokenDe(2, 'VIGILANCIA_EPIDEMIOLOGICA') });
  assert.equal(vig.body.unidades.length, 3);
});

test('unidades filtram ativas e inativas sem ampliar a visibilidade por perfil', async () => {
  const { app } = setup();
  const admin = tokenDe(1);
  const vig = tokenDe(2, 'VIGILANCIA_EPIDEMIOLOGICA');
  const profissional = tokenDe(3, 'PROFISSIONAL_UNIDADE');

  assert.deepEqual((await call(app, 'GET', '/api/unidades', { token: admin })).body.unidades.map((u) => u.id), [1, 2, 3]);
  assert.deepEqual((await call(app, 'GET', '/api/unidades?ativas=true', { token: admin })).body.unidades.map((u) => u.id), [1, 2]);
  assert.deepEqual((await call(app, 'GET', '/api/unidades?ativas=false', { token: admin })).body.unidades.map((u) => u.id), [3]);

  assert.deepEqual((await call(app, 'GET', '/api/unidades?ativas=false', { token: vig })).body.unidades.map((u) => u.id), [3]);
  assert.deepEqual((await call(app, 'GET', '/api/unidades', { token: profissional })).body.unidades.map((u) => u.id), [1]);
  assert.deepEqual((await call(app, 'GET', '/api/unidades?ativas=true', { token: profissional })).body.unidades.map((u) => u.id), [1]);
  assert.deepEqual((await call(app, 'GET', '/api/unidades?ativas=false', { token: profissional })).body.unidades, []);

  const invalido = await call(app, 'GET', '/api/unidades?ativas=sim', { token: admin });
  assert.equal(invalido.status, 400);
  assert.deepEqual(invalido.body, { erro: 'Parâmetro ativas inválido.', campos: { ativas: 'Informe true ou false.' } });
});

test('unidade por id: profissional recebe 403 fora do seu vínculo e 200 dentro', async () => {
  const { app } = setup();
  const token = tokenDe(3, 'PROFISSIONAL_UNIDADE');
  assert.equal((await call(app, 'GET', '/api/unidades/1', { token })).status, 200);
  assert.equal((await call(app, 'GET', '/api/unidades/2', { token })).status, 403);
  assert.equal((await call(app, 'GET', '/api/unidades/2', { token: tokenDe(2, 'VIGILANCIA_EPIDEMIOLOGICA') })).status, 200);
});

test('Administrador cria, edita, inativa e reativa unidade', async () => {
  const { app } = setup();
  const token = tokenDe(1);
  const criada = await call(app, 'POST', '/api/unidades', {
    token,
    body: { nome: 'UBS Nova (fictícia)', cnes: '9000004', tipo: 'UBS' },
  });
  assert.equal(criada.status, 201);
  assert.deepEqual(criada.body.unidade, { id: 4, nome: 'UBS Nova (fictícia)', cnes: '9000004', tipo: 'UBS', ativa: true });

  const editada = await call(app, 'PATCH', '/api/unidades/4', {
    token,
    body: { nome: 'UBS Nova Atualizada (fictícia)' },
  });
  assert.equal(editada.status, 200);
  assert.equal(editada.body.unidade.nome, 'UBS Nova Atualizada (fictícia)');

  const cta = await call(app, 'POST', '/api/unidades', {
    token,
    body: { nome: 'CTA Fictício', cnes: '9000005', tipo: 'CTA' },
  });
  assert.equal(cta.status, 201);
  assert.equal(cta.body.unidade.tipo, 'CTA');
  const maternidade = await call(app, 'PATCH', '/api/unidades/5', {
    token,
    body: { tipo: 'Maternidade' },
  });
  assert.equal(maternidade.status, 200);
  assert.equal(maternidade.body.unidade.tipo, 'MATERNIDADE');

  const inativada = await call(app, 'PATCH', '/api/unidades/4/status', { token, body: { ativa: false } });
  assert.equal(inativada.status, 200);
  assert.equal(inativada.body.unidade.ativa, false);
  const reativada = await call(app, 'PATCH', '/api/unidades/4/status', { token, body: { ativa: true } });
  assert.equal(reativada.status, 200);
  assert.equal(reativada.body.unidade.ativa, true);
});

test('manutenção de unidades valida dados, CNES duplicado e inexistência', async () => {
  const { app } = setup();
  const token = tokenDe(1);
  for (const body of [
    { nome: '   ', cnes: '9000004', tipo: 'UBS' },
    { nome: 'UBS inválida', cnes: '123', tipo: 'UBS' },
    { nome: 'UBS inválida', cnes: '9000004', tipo: 'HOSPITAL' },
  ]) {
    assert.equal((await call(app, 'POST', '/api/unidades', { token, body })).status, 400);
  }
  assert.equal((await call(app, 'PATCH', '/api/unidades/1', { token, body: {} })).status, 400);
  assert.equal((await call(app, 'PATCH', '/api/unidades/1/status', { token, body: { ativa: 'false' } })).status, 400);
  assert.equal((await call(app, 'PATCH', '/api/unidades/invalida', { token, body: { nome: 'UBS' } })).status, 400);
  assert.equal((await call(app, 'PATCH', '/api/unidades/999', { token, body: { nome: 'UBS' } })).status, 404);

  assert.equal((await call(app, 'POST', '/api/unidades', { token, body: { nome: 'UBS 1', cnes: '9000004', tipo: 'UBS' } })).status, 201);
  const duplicado = await call(app, 'POST', '/api/unidades', { token, body: { nome: 'UBS 2', cnes: '9000004', tipo: 'UBS' } });
  assert.equal(duplicado.status, 409);
  assert.deepEqual(duplicado.body, { erro: 'CNES já cadastrado.' });
  assert.equal((await call(app, 'POST', '/api/unidades', { token, body: { nome: 'CTA 1', cnes: '9000005', tipo: 'CTA' } })).status, 201);
  const duplicadoNoPatch = await call(app, 'PATCH', '/api/unidades/5', { token, body: { cnes: '9000004' } });
  assert.equal(duplicadoNoPatch.status, 409);
  assert.deepEqual(duplicadoNoPatch.body, { erro: 'CNES já cadastrado.' });
});

test('somente Administrador altera unidades', async () => {
  const { app } = setup();
  const body = { nome: 'UBS Nova', cnes: '9000004', tipo: 'UBS' };
  assert.equal((await call(app, 'POST', '/api/unidades', { body })).status, 401);
  for (const token of [tokenDe(2, 'VIGILANCIA_EPIDEMIOLOGICA'), tokenDe(3, 'PROFISSIONAL_UNIDADE')]) {
    assert.equal((await call(app, 'POST', '/api/unidades', { token, body })).status, 403);
    assert.equal((await call(app, 'PATCH', '/api/unidades/1', { token, body: { nome: 'Alterada' } })).status, 403);
    assert.equal((await call(app, 'PATCH', '/api/unidades/1/status', { token, body: { ativa: false } })).status, 403);
  }
});

test('logout autenticado retorna 204', async () => {
  const { app } = setup();
  assert.equal((await call(app, 'POST', '/api/auth/logout', { token: tokenDe(1) })).status, 204);
});
