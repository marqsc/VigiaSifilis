const { mapAcompanhamento, mapHistorico } = require('../models/posParto');

const SELECT_ACOMPANHAMENTO = `
  SELECT a.id, c.codigo AS casoCodigo, a.caso_id AS casoId, a.data_evento AS dataEvento,
    a.situacao, a.destino_encaminhamento AS destinoEncaminhamento, a.observacao,
    a.criado_em AS criadoEm, a.atualizado_em AS atualizadoEm,
    a.criado_por AS criadoPorId, u.nome AS criadoPorNome
  FROM acompanhamentos_pos_parto a
  INNER JOIN casos c ON c.id = a.caso_id
  LEFT JOIN usuarios u ON u.id = a.criado_por`;

const SELECT_HISTORICO = `
  SELECT h.id, h.acao, h.situacao_anterior AS situacaoAnterior,
    h.situacao_nova AS situacaoNova, h.destino_encaminhamento AS destinoEncaminhamento,
    h.justificativa, h.ocorrido_em AS ocorridoEm,
    h.executado_por AS executadoPorId, u.nome AS executadoPorNome
  FROM historico_acompanhamento_pos_parto h
  LEFT JOIN usuarios u ON u.id = h.executado_por`;

function createPosPartoRepository(pool) {
  return {
    async findCaseByCode(codigo) {
      const [rows] = await pool.execute('SELECT id, codigo FROM casos WHERE codigo = ? LIMIT 1', [codigo]);
      return rows[0] || null;
    },
    async findByCaseId(casoId) {
      const [rows] = await pool.execute(`${SELECT_ACOMPANHAMENTO} WHERE a.caso_id = ? LIMIT 1`, [casoId]);
      return mapAcompanhamento(rows[0]);
    },
    async findById(id) {
      const [rows] = await pool.execute(`${SELECT_ACOMPANHAMENTO} WHERE a.id = ? LIMIT 1`, [id]);
      return mapAcompanhamento(rows[0]);
    },
    async listHistory(acompanhamentoId) {
      const [rows] = await pool.execute(
        `${SELECT_HISTORICO} WHERE h.acompanhamento_pos_parto_id = ? ORDER BY h.ocorrido_em ASC, h.id ASC`,
        [acompanhamentoId],
      );
      return rows.map(mapHistorico);
    },
    async create({ casoId, dataEvento, situacao, destinoEncaminhamento, observacao, criadoPorId }) {
      const [result] = await pool.execute(
        `INSERT INTO acompanhamentos_pos_parto
         (caso_id, data_evento, situacao, destino_encaminhamento, observacao, criado_por)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [casoId, dataEvento, situacao, destinoEncaminhamento, observacao, criadoPorId],
      );
      return this.findById(result.insertId);
    },
    async updateSituation({ id, situacao, destinoEncaminhamento, observacao }) {
      await pool.execute(
        `UPDATE acompanhamentos_pos_parto
         SET situacao = ?, destino_encaminhamento = ?, observacao = ? WHERE id = ?`,
        [situacao, destinoEncaminhamento, observacao, id],
      );
      return this.findById(id);
    },
    async createHistory({ acompanhamentoId, acao, situacaoAnterior, situacaoNova, destinoEncaminhamento, justificativa, executadoPorId }) {
      const [result] = await pool.execute(
        `INSERT INTO historico_acompanhamento_pos_parto
         (acompanhamento_pos_parto_id, acao, situacao_anterior, situacao_nova,
          destino_encaminhamento, justificativa, executado_por)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [acompanhamentoId, acao, situacaoAnterior, situacaoNova, destinoEncaminhamento, justificativa, executadoPorId],
      );
      const [rows] = await pool.execute(`${SELECT_HISTORICO} WHERE h.id = ? LIMIT 1`, [result.insertId]);
      return mapHistorico(rows[0]);
    },
  };
}

module.exports = { createPosPartoRepository };
