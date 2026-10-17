function toDoseGestante(row) {
  if (!row) return null;
  return {
    id:               row.id,
    acompanhamentoId: row.acompanhamentoId ?? row.acompanhamento_id,
    situacao:         row.situacao,
    dataPrevista:     row.dataPrevista     ?? row.data_prevista     ?? null,
    dataAplicada:     row.dataAplicada     ?? row.data_aplicada     ?? null,
    dataInterrupcao:  row.dataInterrupcao  ?? row.data_interrupcao  ?? null,
    origemInformacao: row.origemInformacao ?? row.origem_informacao ?? null,
    observacao:       row.observacao       ?? null,
    registradoPor:    row.registradoPor    ?? row.registrado_por    ?? null,
    criadoEm:         row.criadoEm         ?? row.criado_em         ?? null,
    atualizadoEm:     row.atualizadoEm     ?? row.atualizado_em     ?? null,
  };
}

module.exports = { toDoseGestante };
