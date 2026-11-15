function createUnidadeRepository(pool) {
  const COLS = 'id, nome, cnes, tipo, ativa';
  const normalizar = (row) => ({ ...row, ativa: Boolean(row.ativa) });
  return {
    // ids === null: todas as unidades; array: somente essas.
    async listar({ ids = null, ativa } = {}) {
      if (Array.isArray(ids) && ids.length === 0) return [];
      const condicoes = [];
      const params = [];
      if (Array.isArray(ids)) { condicoes.push('id IN (?)'); params.push(ids); }
      if (typeof ativa === 'boolean') {
        condicoes.push('ativa = ?');
        params.push(ativa);
      }
      const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
      const [rows] = await pool.query(`SELECT ${COLS} FROM unidades_saude ${where} ORDER BY nome`, params);
      return rows.map(normalizar);
    },
    async findById(id) {
      const [rows] = await pool.execute(`SELECT ${COLS} FROM unidades_saude WHERE id = ? LIMIT 1`, [id]);
      return rows[0] ? normalizar(rows[0]) : null;
    },
    async create({ nome, cnes = null, tipo = null }) {
      const [result] = await pool.execute(
        'INSERT INTO unidades_saude (nome, cnes, tipo) VALUES (?, ?, ?)',
        [nome, cnes, tipo],
      );
      return this.findById(result.insertId);
    },
    async update(id, values = {}) {
      const fields = {
        nome: 'nome',
        cnes: 'cnes',
        tipo: 'tipo',
      };
      const assignments = [];
      const params = [];
      for (const [key, column] of Object.entries(fields)) {
        if (Object.hasOwn(values, key)) {
          assignments.push(`${column} = ?`);
          params.push(values[key]);
        }
      }
      if (!assignments.length) return this.findById(id);
      await pool.execute(`UPDATE unidades_saude SET ${assignments.join(', ')} WHERE id = ?`, [...params, id]);
      return this.findById(id);
    },
    async setActive(id, ativa) {
      await pool.execute('UPDATE unidades_saude SET ativa = ? WHERE id = ?', [ativa, id]);
      return this.findById(id);
    },
  };
}
module.exports = { createUnidadeRepository };
