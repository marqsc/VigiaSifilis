const { mapPendencia } = require('../models/pendencia');

const SELECT_PENDENCIA = `
  SELECT p.id, c.codigo AS casoCodigo, p.categoria, p.descricao,
    p.situacao, p.registrado_em AS dataRegistro,
    p.registrado_por AS responsavelId, ur.nome AS responsavelNome,
    p.resolvido_em AS dataResolucao, p.resolvido_por AS resolucaoResponsavelId,
    ux.nome AS resolucaoResponsavelNome, p.justificativa_resolucao AS justificativaResolucao
  FROM pendencias p
  INNER JOIN casos c ON c.id = p.caso_id
  LEFT JOIN usuarios ur ON ur.id = p.registrado_por
  LEFT JOIN usuarios ux ON ux.id = p.resolvido_por`;

function createPendenciaRepository(pool) {
  return {
    async findCaseByCode(codigo) {
      const [rows] = await pool.execute('SELECT id FROM casos WHERE codigo = ? LIMIT 1', [codigo]);
      return rows[0] || null;
    },

    async findById(id) {
      const [rows] = await pool.execute(`${SELECT_PENDENCIA} WHERE p.id = ? LIMIT 1`, [id]);
      return mapPendencia(rows[0]);
    },

    async findByIdForUpdate(id) {
      const [rows] = await pool.execute(
        `SELECT id, caso_id AS casoId, situacao FROM pendencias WHERE id = ? LIMIT 1 FOR UPDATE`,
        [id],
      );
      return rows[0] || null;
    },

    async listByCase(casoId) {
      const [rows] = await pool.execute(
        `${SELECT_PENDENCIA} WHERE p.caso_id = ? ORDER BY p.registrado_em DESC, p.id DESC`,
        [casoId],
      );
      return rows.map(mapPendencia);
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
        `${SELECT_PENDENCIA} ${where} ORDER BY p.registrado_em DESC, p.id DESC LIMIT ? OFFSET ?`,
        [...params, limite, offset],
      );
      return rows.map(mapPendencia);
    },

    async create({ casoId, categoria, descricao, responsavelId }) {
      const [result] = await pool.execute(
        `INSERT INTO pendencias (caso_id, categoria, descricao, registrado_por)
         VALUES (?, ?, ?, ?)`,
        [casoId, categoria, descricao, responsavelId],
      );
      return this.findById(result.insertId);
    },

    async resolve({ id, responsavelId, justificativa }) {
      const [result] = await pool.execute(
        `UPDATE pendencias
         SET situacao = 'RESOLVIDA', resolvido_por = ?, resolvido_em = CURRENT_TIMESTAMP,
             justificativa_resolucao = ?
         WHERE id = ? AND situacao = 'ABERTA'`,
        [responsavelId, justificativa, id],
      );
      return { alterada: result.affectedRows === 1, pendencia: await this.findById(id) };
    },
  };
}

module.exports = { createPendenciaRepository };
