
function createAuditoriaRepository(pool) {
  async function registrar({ usuarioId, entidade, entidadeId, acao, detalhes, ipOrigem }) {
    const sql = `
      INSERT INTO auditoria (usuario_id, entidade, entidade_id, acao, detalhes, ip_origem)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const detalhesJson = detalhes ? JSON.stringify(detalhes) : null;

    const [resultado] = await pool.execute(sql, [
      usuarioId ?? null,
      entidade,
      entidadeId ?? null,
      acao,
      detalhesJson,
      ipOrigem ?? null,
    ]);

    return resultado.insertId;
  }

  async function listar({ usuarioId, entidade, dataInicio, dataFim, pagina = 1, tamanhoPagina = 20 }) {
    const condicoes = [];
    const parametros = [];

    if (usuarioId) {
      condicoes.push('usuario_id = ?');
      parametros.push(usuarioId);
    }
    if (entidade) {
      condicoes.push('entidade = ?');
      parametros.push(entidade);
    }
    if (dataInicio) {
      condicoes.push('ocorrido_em >= ?');
      parametros.push(dataInicio);
    }
    if (dataFim) {
      condicoes.push('ocorrido_em <= ?');
      parametros.push(dataFim);
    }

    const whereClause = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
    const paginaAtual = Math.max(Number(pagina) || 1, 1);
    const limite = Number(tamanhoPagina) || 20;
    const offset = (paginaAtual - 1) * limite;

    const sqlListagem = `
      SELECT id, usuario_id, entidade, entidade_id, acao, detalhes, ip_origem, ocorrido_em
      FROM auditoria
      ${whereClause}
      ORDER BY ocorrido_em DESC
      LIMIT ? OFFSET ?
    `;
    const [linhas] = await pool.query(sqlListagem, [...parametros, limite, offset]);

    const sqlTotal = `SELECT COUNT(*) AS total FROM auditoria ${whereClause}`;
    const [linhasTotal] = await pool.query(sqlTotal, parametros);
    const total = linhasTotal[0]?.total ?? 0;

    return { linhas, total, pagina: paginaAtual, tamanhoPagina: limite };
  }

  return { registrar, listar };
}

module.exports = { createAuditoriaRepository };