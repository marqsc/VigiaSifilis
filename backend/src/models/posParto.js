function usuario(id, nome) {
  return id === null || id === undefined ? null : { id: Number(id), nome: nome || null };
}

function dataSomente(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function mapAcompanhamento(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    casoCodigo: row.casoCodigo,
    dataEvento: dataSomente(row.dataEvento),
    situacao: row.situacao,
    destinoEncaminhamento: row.destinoEncaminhamento ?? null,
    observacao: row.observacao ?? null,
    criadoEm: row.criadoEm,
    atualizadoEm: row.atualizadoEm,
    criadoPor: usuario(row.criadoPorId, row.criadoPorNome),
  };
}

function mapHistorico(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    acao: row.acao,
    situacaoAnterior: row.situacaoAnterior ?? null,
    situacaoNova: row.situacaoNova,
    destinoEncaminhamento: row.destinoEncaminhamento ?? null,
    justificativa: row.justificativa ?? null,
    ocorridoEm: row.ocorridoEm,
    executadoPor: usuario(row.executadoPorId, row.executadoPorNome),
  };
}

module.exports = { mapAcompanhamento, mapHistorico };
