const PACIENTE_COLUMN_MAP = {
  nome: 'nome',
  cpf: 'cpf',
  contato: 'contato',
  dataNascimento: 'data_nascimento',
  nomeMae: 'nome_mae',
  racaCor: 'raca_cor',
  escolaridade: 'escolaridade',
  bairro: 'bairro',
  logradouro: 'logradouro',
  numero: 'numero',
  complemento: 'complemento',
  zona: 'zona',
};

function toPaciente(row) {
  if (!row) return null;
  const paciente = {
    id: row.id,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
  for (const [field, column] of Object.entries(PACIENTE_COLUMN_MAP)) {
    paciente[field] = row[field] ?? row[column] ?? null;
  }
  return paciente;
}

module.exports = { toPaciente, PACIENTE_COLUMN_MAP };
