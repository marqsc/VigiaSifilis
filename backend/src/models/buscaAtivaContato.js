function toBuscaAtivaContato(row) {
  if (!row) return null;
  return {
    id: row.id,
    acompanhamentoId: row.acompanhamentoId ?? row.acompanhamento_id,
    dataContato: row.dataContato ?? row.data_contato,
    tipoContato: row.tipoContato ?? row.tipo_contato,
    profissional: row.profissional,
    resultado: row.resultado,
    necessidadeContinuar: row.necessidadeContinuar ?? row.necessidade_continuar,
    registradoPor: row.registradoPor ?? row.registrado_por,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
}

module.exports = { toBuscaAtivaContato };
