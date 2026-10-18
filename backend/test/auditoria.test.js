
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAuditoriaService, EVENTOS } = require('../src/services/auditoriaService');

test('registra um evento catalogado sem alterar os dados', async () => {
  let eventoRegistrado;

  const service = createAuditoriaService({
    auditoriaRepository: {
      async registrar(evento) {
        eventoRegistrado = evento;
        return 1;
      },
      async listar() {
        return { linhas: [], total: 0, pagina: 1, tamanhoPagina: 20 };
      },
    },
  });

  const evento = {
    usuarioId: 10,
    entidade: 'Usuario',
    entidadeId: 10,
    acao: EVENTOS.LOGIN_SUCCESS,
    detalhes: { origem: 'teste' },
  };

  await service.registrarEvento(evento);

  assert.deepEqual(eventoRegistrado, {
    ...evento,
    ipOrigem: null,
  });
});


test('não registra eventos que não pertencem ao catálogo', async () => {
  let chamadas = 0;
  const avisos = [];
  const originalWarn = console.warn;

  console.warn = (...args) => avisos.push(args.join(' '));

  try {
    const service = createAuditoriaService({
      auditoriaRepository: {
        async registrar() {
          chamadas++;
        },
        async listar() {
          return { linhas: [], total: 0, pagina: 1, tamanhoPagina: 20 };
        },
      },
    });

    await service.registrarEvento({
      usuarioId: 1,
      entidade: 'Usuario',
      entidadeId: 1,
      acao: 'EVENTO_INVALIDO',
    });

    assert.equal(chamadas, 0);
    assert.equal(avisos.length, 1);
    assert.match(avisos[0], /evento não catalogado/);
  } finally {
    console.warn = originalWarn;
  }
});


test('falha na persistência não expõe detalhes internos no log', async () => {
  const mensagens = [];
  const originalError = console.error;

  console.error = (...args) => mensagens.push(args.join(' '));

  try {
    const service = createAuditoriaService({
      auditoriaRepository: {
        async registrar() {
          throw new Error('senha=segredo token=abc123');
        },
        async listar() {
          return { linhas: [], total: 0, pagina: 1, tamanhoPagina: 20 };
        },
      },
    });

    await service.registrarEvento({
      usuarioId: 1,
      entidade: 'Usuario',
      entidadeId: 1,
      acao: EVENTOS.LOGIN_SUCCESS,
    });

    const log = mensagens.join(' ');

    assert.equal(log.includes('segredo'), false);
    assert.equal(log.includes('abc123'), false);
    assert.equal(log.includes('senha='), false);
    assert.match(log, /falha ao registrar evento de auditoria/);
  } finally {
    console.error = originalError;
  }
});

const {
  createAuditoriaController,
} = require('../src/controllers/auditoriaController');

test('consulta o histórico de auditoria e retorna o resultado', async () => {
  const esperado = {
    linhas: [{ id: 1, acao: EVENTOS.LOGIN_SUCCESS }],
    total: 1,
    pagina: 1,
    tamanhoPagina: 20,
  };

  const controller = createAuditoriaController({
    async listarHistorico(filtros) {
      assert.equal(filtros.usuarioId, '10');
      return esperado;
    },
  });

  const response = {
    json(dados) {
      assert.deepEqual(dados, esperado);
      return dados;
    },
    status() {
      throw new Error('Não deveria retornar erro');
    },
  };

  await controller.listar(
    {
      query: {
        usuarioId: '10',
        entidade: 'Usuario',
      },
    },
    response,
  );
});

test('falha na consulta não expõe detalhes internos ao cliente nem ao log', async () => {
  const mensagens = [];
  const originalError = console.error;

  console.error = (...args) => mensagens.push(args.join(' '));

  try {
    const controller = createAuditoriaController({
      async listarHistorico() {
        throw new Error('senha=segredo token=abc123');
      },
    });

    let status;
    let corpo;

    const response = {
      status(codigo) {
        status = codigo;
        return this;
      },
      json(dados) {
        corpo = dados;
        return dados;
      },
    };

    await controller.listar({ query: {} }, response);

    assert.equal(status, 500);
    assert.deepEqual(corpo, {
      erro: 'Erro ao consultar histórico de auditoria.',
    });

    const log = mensagens.join(' ');
    assert.equal(log.includes('segredo'), false);
    assert.equal(log.includes('abc123'), false);
    assert.equal(log.includes('senha='), false);
  } finally {
    console.error = originalError;
  }
});
