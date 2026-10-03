function toDoseGestante(row) {
  if (!row) return null;
  return {
    id: row.id,
    acompanhamentoId: row.acompanhamentoId ?? row.acompanhamento_id,
    numeroDose: row.numeroDose ?? row.numero_dose,
    dataPrevista: row.dataPrevista ?? row.data_prevista,
    dataAplicada: row.dataAplicada ?? row.data_aplicada,
    status: row.status,
    unidadeAplicacao: row.unidadeAplicacao ?? row.unidade_aplicacao,
    responsavel: row.responsavel,
    registradoPor: row.registradoPor ?? row.registrado_por,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
}

module.exports = { toDoseGestante };
