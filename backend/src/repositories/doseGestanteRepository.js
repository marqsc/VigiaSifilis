const { toDoseGestante } = require('../models/doseGestante');

function createDoseGestanteRepository(pool) {
  return {
    async findById(id) {
      const [rows] = await pool.execute('SELECT * FROM doses_gestante WHERE id = ? LIMIT 1', [id]);
      return toDoseGestante(rows[0]);
    },

    async listByAcompanhamentoId(acompanhamentoId) {
      const [rows] = await pool.execute(
        'SELECT * FROM doses_gestante WHERE acompanhamento_id = ? ORDER BY criado_em ASC',
        [acompanhamentoId],
      );
      return rows.map(toDoseGestante);
    },

    async create({
      acompanhamentoId,
      situacao,
      dataPrevista = null,
      dataAplicada = null,
      dataInterrupcao = null,
      origemInformacao,
      observacao = null,
      registradoPor = null,
    }) {
      const [result] = await pool.execute(
        `INSERT INTO doses_gestante
           (acompanhamento_id, situacao, data_prevista, data_aplicada,
            data_interrupcao, origem_informacao, observacao, registrado_por)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [acompanhamentoId, situacao, dataPrevista, dataAplicada,
          dataInterrupcao, origemInformacao, observacao, registradoPor],
      );
      const [rows] = await pool.execute(
        'SELECT * FROM doses_gestante WHERE id = ? LIMIT 1',
        [result.insertId],
      );
      return toDoseGestante(rows[0]);
    },
  };
}

module.exports = { createDoseGestanteRepository };
