function createUnidadeRepository(pool) {
  const COLS = 'id, nome, cnes, tipo, ativa';
  const normalizar = (row) => ({ ...row, ativa: Boolean(row.ativa) });
  return {
    // ids === null: todas as unidades; array: somente essas.
    async listar({ ids = null, apenasAtivas = false } = {}) {
      if (Array.isArray(ids) && ids.length === 0) return [];
      const condicoes = [];
      const params = [];
      if (Array.isArray(ids)) { condicoes.push('id IN (?)'); params.push(ids); }
      if (apenasAtivas) condicoes.push('ativa = TRUE');
      const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
      const [rows] = await pool.query(`SELECT ${COLS} FROM unidades_saude ${where} ORDER BY nome`, params);
      return rows.map(normalizar);
    },
    async findById(id) {
      const [rows] = await pool.execute(`SELECT ${COLS} FROM unidades_saude WHERE id = ? LIMIT 1`, [id]);
      return rows[0] ? normalizar(rows[0]) : null;
    },
  };
}
module.exports = { createUnidadeRepository };
