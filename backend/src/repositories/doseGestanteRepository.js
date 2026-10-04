const { toDoseGestante } = require('../models/doseGestante');

function createDoseGestanteRepository(pool) {
  return {
    async findById(id) {
      const [rows] = await pool.execute('SELECT * FROM doses_gestante WHERE id = ? LIMIT 1', [id]);
      return toDoseGestante(rows[0]);
    },
    async listByAcompanhamentoId(acompanhamentoId) {
      const [rows] = await pool.execute(
        'SELECT * FROM doses_gestante WHERE acompanhamento_id = ? ORDER BY numero_dose', [acompanhamentoId]
      );
      return rows.map(toDoseGestante);
    },
    async upsert({ acompanhamentoId, numeroDose, dataPrevista = null, dataAplicada = null,
      status = 'PENDENTE', unidadeAplicacao = null, responsavel = null, registradoPor = null }) {
      const [result] = await pool.execute(`
        INSERT INTO doses_gestante
          (acompanhamento_id, numero_dose, data_prevista, data_aplicada, status, unidade_aplicacao, responsavel, registrado_por)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE data_prevista = VALUES(data_prevista), data_aplicada = VALUES(data_aplicada),
          status = VALUES(status), unidade_aplicacao = VALUES(unidade_aplicacao), responsavel = VALUES(responsavel),
          registrado_por = VALUES(registrado_por)`,
      [acompanhamentoId, numeroDose, dataPrevista, dataAplicada, status, unidadeAplicacao, responsavel, registradoPor]);
      const [rows] = await pool.execute(
        'SELECT * FROM doses_gestante WHERE acompanhamento_id = ? AND numero_dose = ? LIMIT 1', [acompanhamentoId, numeroDose]
      );
      return toDoseGestante(rows[0]);
    },
  };
}

module.exports = { createDoseGestanteRepository };
