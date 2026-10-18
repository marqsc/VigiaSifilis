const assert = require('node:assert/strict');
const test = require('node:test');
const { seedCasoExemplo } = require('../scripts/seed-caso-exemplo');

function createPool() {
  const statements = [];
  const state = { committed: false, rolledBack: false, released: false, closed: false };
  const connection = {
    async beginTransaction() {},
    async commit() { state.committed = true; },
    async rollback() { state.rolledBack = true; },
    release() { state.released = true; },
    async execute(sql) {
      statements.push(sql.replace(/\s+/g, ' ').trim());
      if (sql.includes('SELECT id FROM casos')) return [[], []];
      if (sql.includes('SELECT id FROM pacientes')) return [[], []];
      if (sql.includes('INSERT INTO pacientes')) return [{ insertId: 11 }, []];
      if (sql.includes('INSERT INTO casos')) return [{ insertId: 22 }, []];
      if (sql.includes('INSERT INTO acompanhamentos')) return [{ insertId: 33 }, []];
      return [{ affectedRows: 1 }, []];
    },
  };

  return {
    statements,
    state,
    pool: {
      async getConnection() { return connection; },
      async end() { state.closed = true; },
    },
  };
}

test('seeds the demo case using the current dose-event schema', async () => {
  const { pool, statements, state } = createPool();
  const logger = { log() {}, error() {} };

  const result = await seedCasoExemplo({ pool, logger });

  const doseInsert = statements.find((sql) => sql.includes('INSERT INTO doses_gestante'));
  assert.equal(result.provisionado, true);
  assert.match(doseInsert, /\bsituacao\b/);
  assert.doesNotMatch(doseInsert, /\bstatus\b/);
  assert.match(doseInsert, /'PREVISTA'/);
  assert.doesNotMatch(doseInsert, /'PENDENTE'/);
  assert.equal(state.committed, true);
  assert.equal(state.rolledBack, false);
  assert.equal(state.released, true);
  assert.equal(state.closed, false);
});
