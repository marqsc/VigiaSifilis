const { mapPendencia } = require('../models/pendencia');

const SELECT_PENDENCIA = `
  SELECT p.id, c.codigo AS casoCodigo, p.caso_id AS casoId, p.categoria, p.descricao,
    p.situacao, p.criado_em AS criadoEm,
    p.criado_por AS criadoPorId, ur.nome AS criadoPorNome,
    p.resolvido_em AS resolvidoEm, p.resolvido_por AS resolvidoPorId,
    ux.nome AS resolvidoPorNome, p.evidencia_resolucao AS evidenciaResolucao
  FROM pendencias p
  INNER JOIN casos c ON c.id = p.caso_id
  LEFT JOIN usuarios ur ON ur.id = p.criado_por
  LEFT JOIN usuarios ux ON ux.id = p.resolvido_por`;

function createPendenciaRepository(pool) {
  return {
    async findCaseByCode(codigo) {
      const [rows] = await pool.execute('SELECT id, codigo FROM casos WHERE codigo = ? LIMIT 1', [codigo]);
      return rows[0] || null;
    },

    async findById(id, options) {
      const [rows] = await pool.execute(`${SELECT_PENDENCIA} WHERE p.id = ? LIMIT 1`, [id]);
      return mapPendencia(rows[0], options);
    },

    async findByCasoIdAndId(casoId, id, options) {
      const [rows] = await pool.execute(`${SELECT_PENDENCIA} WHERE p.caso_id = ? AND p.id = ? LIMIT 1`, [casoId, id]);
      return mapPendencia(rows[0], options);
    },

    async listByCase(casoId, { situacao } = {}) {
      const conditions = ['p.caso_id = ?'];
      const params = [casoId];
      if (situacao) {
        conditions.push('p.situacao = ?');
        params.push(situacao);
      }
      const where = `WHERE ${conditions.join(' AND ')}`;
      const [rows] = await pool.execute(
        `${SELECT_PENDENCIA} ${where} ORDER BY p.criado_em DESC, p.id DESC`,
        params,
      );
      return rows.map((row) => mapPendencia(row, { includeCaso: false }));
    },

    async list({ situacao, limite, offset }) {
      const conditions = [];
      const params = [];
      if (situacao) {
        conditions.push('p.situacao = ?');
        params.push(situacao);
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const [rows] = await pool.execute(
        `${SELECT_PENDENCIA} ${where} ORDER BY p.criado_em DESC, p.id DESC LIMIT ? OFFSET ?`,
        [...params, limite, offset],
      );
      return rows.map((row) => mapPendencia(row, { includeCaso: true }));
    },

    async create({ casoId, categoria, descricao, criadoPorId }) {
      const [result] = await pool.execute(
        `INSERT INTO pendencias (caso_id, categoria, descricao, criado_por)
         VALUES (?, ?, ?, ?)`,
        [casoId, categoria, descricao, criadoPorId],
      );
      return this.findById(result.insertId, { includeCaso: false });
    },

    async resolve({ casoId, id, resolvidoPorId, evidenciaResolucao }) {
      const [result] = await pool.execute(
        `UPDATE pendencias
         SET situacao = 'RESOLVIDA', resolvido_por = ?, resolvido_em = CURRENT_TIMESTAMP,
             evidencia_resolucao = ?
         WHERE id = ? AND caso_id = ? AND situacao = 'ABERTA'`,
        [resolvidoPorId, evidenciaResolucao, id, casoId],
      );
      return {
        alterada: result.affectedRows === 1,
        pendencia: await this.findByCasoIdAndId(casoId, id, { includeCaso: false }),
      };
    },
  };
}

module.exports = { createPendenciaRepository };
