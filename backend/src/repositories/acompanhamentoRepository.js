const { toAcompanhamento, ACOMPANHAMENTO_FIELDS, ACOMPANHAMENTO_WRITABLE_FIELDS } = require('../models/acompanhamento');

const COLUMNS = Object.values(ACOMPANHAMENTO_FIELDS);
const SELECT = `SELECT a.id, ${COLUMNS.map((column) => `a.${column}`).join(', ')},
  u.nome AS unidadePreNatalNome, u.ativa AS unidadePreNatalAtiva
  FROM acompanhamentos a LEFT JOIN unidades_saude u ON u.id = a.unidade_pre_natal_id`;

function createAcompanhamentoRepository(pool) {
  return {
    async findById(id) {
      const [rows] = await pool.execute(`${SELECT} WHERE id = ? LIMIT 1`, [id]);
      return toAcompanhamento(rows[0]);
    },
    async findByCasoId(casoId) {
      const [rows] = await pool.execute(`${SELECT} WHERE caso_id = ? LIMIT 1`, [casoId]);
      return toAcompanhamento(rows[0]);
    },
    async create({ casoId, ...values }) {
      const fields = Object.keys(values).filter((field) => Object.hasOwn(ACOMPANHAMENTO_WRITABLE_FIELDS, field));
      const columns = ['caso_id', ...fields.map((field) => ACOMPANHAMENTO_WRITABLE_FIELDS[field])];
      const params = [casoId, ...fields.map((field) => values[field])];
      const [result] = await pool.execute(
        `INSERT INTO acompanhamentos (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`, params
      );
      return this.findById(result.insertId);
    },
    async update(id, values) {
      const fields = Object.keys(values).filter((field) => Object.hasOwn(ACOMPANHAMENTO_WRITABLE_FIELDS, field) && field !== 'casoId');
      if (!fields.length) return this.findById(id);
      const assignments = fields.map((field) => `${ACOMPANHAMENTO_WRITABLE_FIELDS[field]} = ?`).join(', ');
      await pool.execute(`UPDATE acompanhamentos SET ${assignments} WHERE id = ?`, [...fields.map((field) => values[field]), id]);
      return this.findById(id);
    },
  };
}

module.exports = { createAcompanhamentoRepository };
