const { toPaciente } = require('./paciente');

const CASO_NOTIFICACAO_COLUMN_MAP = {
  numeroNotificacao: 'numero_notificacao',
  unidadeNotificadora: 'unidade_notificadora',
  equipeNotificadora: 'equipe_notificadora',
  dataDiagnostico: 'data_diagnostico',
  dataNotificacao: 'data_notificacao',
};

function toCaso(row) {
  if (!row) return null;
  const caso = {
    id: row.id,
    codigo: row.codigo,
    pacienteId: row.pacienteId ?? row.paciente_id,
    semanasGestacionais: row.semanasGestacionais ?? row.semanas_gestacionais ?? null,
    statusAcompanhamento: row.statusAcompanhamento ?? row.status_acompanhamento,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
  for (const [field, column] of Object.entries(CASO_NOTIFICACAO_COLUMN_MAP)) {
    caso[field] = row[field] ?? row[column] ?? null;
  }
  if (row.paciente) caso.paciente = toPaciente(row.paciente);
  return caso;
}

module.exports = { toCaso, CASO_NOTIFICACAO_COLUMN_MAP };
