function toVdrlSeguimento(row) {
  if (!row) return null;
  return {
    id: row.id,
    acompanhamentoId: row.acompanhamentoId ?? row.acompanhamento_id,
    numeroSequencial: row.numeroSequencial ?? row.numero_sequencial,
    dataExame: row.dataExame ?? row.data_exame,
    titulacao: row.titulacao,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
}

module.exports = { toVdrlSeguimento };
