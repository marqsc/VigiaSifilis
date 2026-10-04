const assert = require('node:assert/strict');
const test = require('node:test');
const { createCasoRepository } = require('../src/repositories/casoRepository');
const { createPacienteRepository } = require('../src/repositories/pacienteRepository');
const { createAcompanhamentoRepository } = require('../src/repositories/acompanhamentoRepository');
const { createDoseGestanteRepository } = require('../src/repositories/doseGestanteRepository');
const { createVdrlSeguimentoRepository } = require('../src/repositories/vdrlSeguimentoRepository');
const { createBuscaAtivaContatoRepository } = require('../src/repositories/buscaAtivaContatoRepository');

function createPool(responses) {
  const calls = [];
  return {
    calls,
    async execute(sql, params = []) {
      calls.push({ sql, params });
      const response = responses.shift();
      return typeof response === 'function' ? response(sql, params) : response;
    },
  };
}

const joinedCase = {
  id: 2, codigo: 'VS-0002', pacienteId: 1, semanasGestacionais: 24,
  statusAcompanhamento: 'Em acompanhamento', criadoEm: '2026-01-01', atualizadoEm: '2026-01-02',
  paciente_id: 1, paciente_nome: 'Gestante fictícia', paciente_cpf: '***', paciente_contato: null,
  paciente_criado_em: '2026-01-01', paciente_atualizado_em: '2026-01-02',
};

test('caso update changes only supplied fields and never sends undefined', async () => {
  const weeksPool = createPool([[{}], [[joinedCase]]]);
  const weeksRepository = createCasoRepository(weeksPool);
  await weeksRepository.update(2, { semanasGestacionais: 28 });
  assert.match(weeksPool.calls[0].sql, /SET semanas_gestacionais = \?/);
  assert.doesNotMatch(weeksPool.calls[0].sql, /status_acompanhamento/);
  assert.deepEqual(weeksPool.calls[0].params, [28, 2]);

  const statusPool = createPool([[{}], [[joinedCase]]]);
  const statusRepository = createCasoRepository(statusPool);
  await statusRepository.update(2, { statusAcompanhamento: 'Com pendência' });
  assert.match(statusPool.calls[0].sql, /SET status_acompanhamento = \?/);
  assert.doesNotMatch(statusPool.calls[0].sql, /semanas_gestacionais/);
  assert.deepEqual(statusPool.calls[0].params, ['Com pendência', 2]);

  const readOnlyPool = createPool([[[joinedCase]]]);
  await createCasoRepository(readOnlyPool).update(2, {});
  assert.equal(readOnlyPool.calls.length, 1);
  assert.match(readOnlyPool.calls[0].sql, /SELECT/);
  assert.equal(readOnlyPool.calls.flatMap((call) => call.params).includes(undefined), false);
});

test('paciente and caso create/read use parameterized SQL', async () => {
  const patientPool = createPool([[{ insertId: 1 }], [[{ id: 1, nome: 'Gestante fictícia', cpf: '***', contato: null }]]]);
  const patient = await createPacienteRepository(patientPool).create({ nome: 'Gestante fictícia', cpf: '***' });
  assert.equal(patient.nome, 'Gestante fictícia');
  assert.deepEqual(patientPool.calls[0].params, ['Gestante fictícia', '***', null]);

  const casePool = createPool([[{ insertId: 2 }], [[joinedCase]]]);
  const caso = await createCasoRepository(casePool).create({ codigo: 'VS-0002', pacienteId: 1 });
  assert.equal(caso.codigo, 'VS-0002');
  assert.deepEqual(casePool.calls[0].params, ['VS-0002', 1, null, 'Acompanhamento ativo']);
});

test('acompanhamento create and update omit MySQL-managed timestamps', async () => {
  const row = { id: 3, caso_id: 2, realizou_pre_natal: true, criado_em: '2026-01-01', atualizado_em: '2026-01-02' };
  const createPoolMock = createPool([[{ insertId: 3 }], [[row]]]);
  const repository = createAcompanhamentoRepository(createPoolMock);
  const created = await repository.create({ casoId: 2, realizouPreNatal: true, criadoEm: 'alterar', atualizadoEm: 'alterar' });
  assert.equal(created.criadoEm, '2026-01-01');
  assert.doesNotMatch(createPoolMock.calls[0].sql, /criado_em|atualizado_em/);
  assert.deepEqual(createPoolMock.calls[0].params, [2, true]);

  const updatePoolMock = createPool([[{}], [[row]]]);
  await createAcompanhamentoRepository(updatePoolMock).update(3, { realizouPreNatal: false, criadoEm: 'alterar', atualizadoEm: 'alterar' });
  assert.doesNotMatch(updatePoolMock.calls[0].sql, /criado_em|atualizado_em/);
  assert.deepEqual(updatePoolMock.calls[0].params, [false, 3]);
});

test('dose and VDRL upserts use separate SQL parameters', async () => {
  const dosePool = createPool([[{ insertId: 4 }], [[{ id: 4, acompanhamento_id: 3, numero_dose: 1, status: 'APLICADA' }]]]);
  const dose = await createDoseGestanteRepository(dosePool).upsert({ acompanhamentoId: 3, numeroDose: 1, status: 'APLICADA' });
  assert.equal(dose.numeroDose, 1);
  assert.match(dosePool.calls[0].sql, /ON DUPLICATE KEY UPDATE/);
  assert.deepEqual(dosePool.calls[0].params, [3, 1, null, null, 'APLICADA', null, null, null]);

  const vdrlPool = createPool([[{ insertId: 5 }], [[{ id: 5, acompanhamento_id: 3, numero_sequencial: 1, data_exame: '2026-01-10', titulacao: '1:8' }]]]);
  const vdrl = await createVdrlSeguimentoRepository(vdrlPool).upsert({ acompanhamentoId: 3, numeroSequencial: 1, dataExame: '2026-01-10', titulacao: '1:8' });
  assert.equal(vdrl.titulacao, '1:8');
  assert.deepEqual(vdrlPool.calls[0].params, [3, 1, '2026-01-10', '1:8']);
});

test('busca ativa contacts are listed with parameterized lookup', async () => {
  const pool = createPool([[[{ id: 6, acompanhamento_id: 3, data_contato: '2026-01-10', tipo_contato: 'LIGACAO_TELEFONICA', profissional: 'Profissional fictício', resultado: 'Sem contato', necessidade_continuar: true }]]]);
  const contacts = await createBuscaAtivaContatoRepository(pool).listByAcompanhamentoId(3);
  assert.equal(contacts[0].tipoContato, 'LIGACAO_TELEFONICA');
  assert.deepEqual(pool.calls[0].params, [3]);
  assert.equal(pool.calls[0].params.includes(undefined), false);
});
