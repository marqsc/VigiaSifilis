const FIELDS = {
  casoId: 'caso_id',
  realizouPreNatal: 'realizou_pre_natal',
  unidadePreNatalId: 'unidade_pre_natal_id',
  equipePreNatal: 'unidade_equipe_pre_natal',
  idadeGestacionalDiagnostico: 'idade_gestacional_diagnostico',
  resultadoTesteTreponemico: 'resultado_teste_treponemico',
  tipoTesteTreponemico: 'tipo_teste_treponemico',
  dataTesteTreponemico: 'data_teste_treponemico',
  resultadoTesteNaoTreponemico: 'resultado_teste_nao_treponemico',
  titulacaoTesteNaoTreponemico: 'titulacao_teste_nao_treponemico',
  dataTesteNaoTreponemico: 'data_teste_nao_treponemico',
  classificacaoClinica: 'classificacao_clinica',
  esquemaPrescritoGestante: 'esquema_prescrito_gestante',
  medicamento: 'medicamento',
  justificativaLesaoDoseUnica: 'justificativa_lesao_dose_unica',
  tratamentoReiniciado: 'tratamento_reiniciado',
  justificativaReinicio: 'justificativa_reinicio',
  parceiroConvocado: 'parceiro_convocado',
  parceiroTratado: 'parceiro_tratado',
  parceiroTratadoConcomitante: 'parceiro_tratado_concomitante',
  esquemaTratamentoParceiro: 'esquema_tratamento_parceiro',
  motivoNaoTratarParceiro: 'motivo_nao_tratar_parceiro',
  necessidadeBuscaAtiva: 'necessidade_busca_ativa',
  pendenciaDescricao: 'pendencia_descricao',
  prazoPendencia: 'prazo_pendencia',
  classificacaoTratamento: 'classificacao_tratamento',
  criadoEm: 'criado_em',
  atualizadoEm: 'atualizado_em',
};

const WRITABLE_FIELDS = Object.fromEntries(
  Object.entries(FIELDS).filter(([field]) => field !== 'criadoEm' && field !== 'atualizadoEm')
);

function toAcompanhamento(row) {
  if (!row) return null;
  return Object.fromEntries(Object.entries(FIELDS).map(([modelField, column]) => [
    modelField,
    row[modelField] ?? row[column] ?? null,
  ]).concat([
    ['unidadePreNatalNome', row.unidadePreNatalNome ?? null],
    ['unidadePreNatalAtiva', row.unidadePreNatalAtiva === undefined ? null : Boolean(row.unidadePreNatalAtiva)],
    ['unidadeEquipePreNatal', row.unidade_equipe_pre_natal ?? row.unidadeEquipePreNatal ?? null],
    ['id', row.id],
  ]));
}

module.exports = {
  toAcompanhamento,
  ACOMPANHAMENTO_FIELDS: FIELDS,
  ACOMPANHAMENTO_WRITABLE_FIELDS: WRITABLE_FIELDS,
};
