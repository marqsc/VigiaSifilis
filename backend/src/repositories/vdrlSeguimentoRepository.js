const { toVdrlSeguimento } = require('../models/vdrlSeguimento');

function createVdrlSeguimentoRepository(pool) {
  return {
    async findById(id) {
      const [rows] = await pool.execute('SELECT * FROM vdrl_seguimento WHERE id = ? LIMIT 1', [id]);
      return toVdrlSeguimento(rows[0]);
    },
    async listByAcompanhamentoId(acompanhamentoId) {
      const [rows] = await pool.execute(
        'SELECT * FROM vdrl_seguimento WHERE acompanhamento_id = ? ORDER BY numero_sequencial', [acompanhamentoId]
      );
      return rows.map(toVdrlSeguimento);
    },
    async upsert({ acompanhamentoId, numeroSequencial, dataExame, titulacao }) {
      await pool.execute(`
        INSERT INTO vdrl_seguimento (acompanhamento_id, numero_sequencial, data_exame, titulacao)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE data_exame = VALUES(data_exame), titulacao = VALUES(titulacao)`,
      [acompanhamentoId, numeroSequencial, dataExame, titulacao]);
      const [rows] = await pool.execute(
        'SELECT * FROM vdrl_seguimento WHERE acompanhamento_id = ? AND numero_sequencial = ? LIMIT 1',
        [acompanhamentoId, numeroSequencial]
      );
      return toVdrlSeguimento(rows[0]);
    },
  };
}

module.exports = { createVdrlSeguimentoRepository };
