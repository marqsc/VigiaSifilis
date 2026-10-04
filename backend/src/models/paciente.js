function toPaciente(row) {
  if (!row) return null;
  return {
    id: row.id,
    nome: row.nome,
    cpf: row.cpf,
    contato: row.contato,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
}

module.exports = { toPaciente };
