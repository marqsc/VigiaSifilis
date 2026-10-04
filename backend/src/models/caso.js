const { toPaciente } = require('./paciente');

function toCaso(row) {
  if (!row) return null;
  const caso = {
    id: row.id,
    codigo: row.codigo,
    pacienteId: row.pacienteId ?? row.paciente_id,
    semanasGestacionais: row.semanasGestacionais ?? row.semanas_gestacionais,
    statusAcompanhamento: row.statusAcompanhamento ?? row.status_acompanhamento,
    criadoEm: row.criadoEm ?? row.criado_em,
    atualizadoEm: row.atualizadoEm ?? row.atualizado_em,
  };
  if (row.paciente) caso.paciente = toPaciente(row.paciente);
  return caso;
}

module.exports = { toCaso };
