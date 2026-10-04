const { toBuscaAtivaContato } = require('../models/buscaAtivaContato');

function createBuscaAtivaContatoRepository(pool) {
  return {
    async findById(id) {
      const [rows] = await pool.execute('SELECT * FROM busca_ativa_contatos WHERE id = ? LIMIT 1', [id]);
      return toBuscaAtivaContato(rows[0]);
    },
    async listByAcompanhamentoId(acompanhamentoId) {
      const [rows] = await pool.execute(
        'SELECT * FROM busca_ativa_contatos WHERE acompanhamento_id = ? ORDER BY data_contato DESC, id DESC',
        [acompanhamentoId]
      );
      return rows.map(toBuscaAtivaContato);
    },
    async create({ acompanhamentoId, dataContato, tipoContato, profissional, resultado,
      necessidadeContinuar = true, registradoPor = null }) {
      const [result] = await pool.execute(`
        INSERT INTO busca_ativa_contatos
          (acompanhamento_id, data_contato, tipo_contato, profissional, resultado, necessidade_continuar, registrado_por)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [acompanhamentoId, dataContato, tipoContato, profissional, resultado, necessidadeContinuar, registradoPor]);
      return this.findById(result.insertId);
    },
  };
}

module.exports = { createBuscaAtivaContatoRepository };
