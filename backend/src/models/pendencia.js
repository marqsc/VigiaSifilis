function mapPendencia(row) {
  if (!row) return null;
  return {
    id: row.id,
    caso: { codigo: row.casoCodigo },
    categoria: row.categoria,
    descricao: row.descricao,
    dataRegistro: row.dataRegistro,
    responsavel: row.responsavelId ? { id: row.responsavelId, nome: row.responsavelNome } : null,
    situacao: row.situacao,
    resolucao: row.justificativaResolucao ? {
      data: row.dataResolucao,
      responsavel: row.resolucaoResponsavelId
        ? { id: row.resolucaoResponsavelId, nome: row.resolucaoResponsavelNome }
        : null,
      justificativa: row.justificativaResolucao,
    } : null,
  };
}

module.exports = { mapPendencia };
