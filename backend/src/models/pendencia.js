function mapPendencia(row, { includeCaso = false } = {}) {
  if (!row) return null;
  const mapped = {
    id: Number(row.id),
    categoria: row.categoria,
    descricao: row.descricao,
    situacao: row.situacao,
    criadoEm: row.criadoEm,
    criadoPor: row.criadoPorId
      ? { id: Number(row.criadoPorId), nome: row.criadoPorNome }
      : null,
    resolvidoEm: row.resolvidoEm || null,
    resolvidoPor: row.resolvidoPorId
      ? { id: Number(row.resolvidoPorId), nome: row.resolvidoPorNome }
      : null,
    evidenciaResolucao: row.evidenciaResolucao || null,
  };
  if (includeCaso && row.casoCodigo) {
    mapped.caso = { codigo: row.casoCodigo };
  }
  return mapped;
}

module.exports = { mapPendencia };
