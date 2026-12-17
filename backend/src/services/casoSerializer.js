function formatDateToBr(date) {
  if (!date) return '';
  if (typeof date === 'string') {
    // Se já estiver no formato DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(date)) return date;
    // Se for formato ISO YYYY-MM-DD...
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  }
  if (date instanceof Date && !Number.isNaN(date.getTime())) {
    const day = String(date.getUTCDate()).padStart(2, '0');
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${day}/${month}/${year}`;
  }
  return '';
}

function formatDateToIso(date) {
  if (!date) return null;
  if (typeof date === 'string') {
    const trimmed = date.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
    const matchBr = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (matchBr) return `${matchBr[3]}-${matchBr[2]}-${matchBr[1]}`;
  }
  if (date instanceof Date && !Number.isNaN(date.getTime())) {
    const day = String(date.getUTCDate()).padStart(2, '0');
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${year}-${month}-${day}`;
  }
  return null;
}

function booleanOrNull(val) {
  if (val === null || val === undefined) return null;
  return Boolean(val);
}

function parseDateToIso(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const matchBr = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchBr) return `${matchBr[3]}-${matchBr[2]}-${matchBr[1]}`;
  return null;
}

const IDADE_GESTACIONAL_MAP = {
  '1_TRIMESTRE': '1º TRIMESTRE',
  '2_TRIMESTRE': '2º TRIMESTRE',
  '3_TRIMESTRE': '3º TRIMESTRE',
  'NO_PARTO': 'NO PARTO',
};

const IDADE_GESTACIONAL_REV = {
  '1º TRIMESTRE': '1_TRIMESTRE',
  '1_TRIMESTRE': '1_TRIMESTRE',
  '2º TRIMESTRE': '2_TRIMESTRE',
  '2_TRIMESTRE': '2_TRIMESTRE',
  '3º TRIMESTRE': '3_TRIMESTRE',
  '3_TRIMESTRE': '3_TRIMESTRE',
  'NO PARTO': 'NO_PARTO',
  'NO_PARTO': 'NO_PARTO',
};

const CLASSIFICACAO_CLINICA_MAP = {
  PRIMARIA: 'PRIMÁRIA',
  SECUNDARIA: 'SECUNDÁRIA',
  TERCIARIA: 'TERCIÁRIA',
  LATENTE_RECENTE: 'LATENTE RECENTE',
  LATENTE_TARDIA: 'LATENTE TARDIA',
  IGNORADO: 'IGNORADO',
};

const CLASSIFICACAO_CLINICA_REV = {
  PRIMÁRIA: 'PRIMARIA',
  PRIMARIA: 'PRIMARIA',
  SECUNDÁRIA: 'SECUNDARIA',
  SECUNDARIA: 'SECUNDARIA',
  TERCIÁRIA: 'TERCIARIA',
  TERCIARIA: 'TERCIARIA',
  'LATENTE RECENTE': 'LATENTE_RECENTE',
  LATENTE_RECENTE: 'LATENTE_RECENTE',
  'LATENTE TARDIA': 'LATENTE_TARDIA',
  LATENTE_TARDIA: 'LATENTE_TARDIA',
  IGNORADO: 'IGNORADO',
};

const ESQUEMA_MAP = {
  DOSE_UNICA: 'DOSE ÚNICA',
  '03_DOSES': '03 DOSES',
};

const ESQUEMA_REV = {
  'DOSE ÚNICA': 'DOSE_UNICA',
  DOSE_UNICA: 'DOSE_UNICA',
  '03 DOSES': '03_DOSES',
  '03_DOSES': '03_DOSES',
};

const CLASSIFICACAO_TRATAMENTO_MAP = {
  ADEQUADO: 'ADEQUADO',
  INADEQUADO: 'INADEQUADO',
  NAO_REALIZADO: 'NÃO REALIZADO',
};

const CLASSIFICACAO_TRATAMENTO_REV = {
  ADEQUADO: 'ADEQUADO',
  INADEQUADO: 'INADEQUADO',
  'NÃO REALIZADO': 'NAO_REALIZADO',
  NAO_REALIZADO: 'NAO_REALIZADO',
};

const TIPO_CONTATO_MAP = {
  VISITA_DOMICILIAR: 'Visita domiciliar',
  LIGACAO_TELEFONICA: 'Ligação telefônica',
  MENSAGEM_WHATSAPP: 'Mensagem WhatsApp',
  BUSCA_ACS: 'Busca via Agente de Saúde (ACS)',
  OUTRO: 'Outro',
};

const TIPO_CONTATO_REV = {
  'Visita domiciliar': 'VISITA_DOMICILIAR',
  'VISITA_DOMICILIAR': 'VISITA_DOMICILIAR',
  'Ligação telefônica': 'LIGACAO_TELEFONICA',
  'LIGACAO_TELEFONICA': 'LIGACAO_TELEFONICA',
  'Mensagem WhatsApp': 'MENSAGEM_WHATSAPP',
  'MENSAGEM_WHATSAPP': 'MENSAGEM_WHATSAPP',
  'Busca via Agente de Saúde (ACS)': 'BUSCA_ACS',
  'BUSCA_ACS': 'BUSCA_ACS',
  'Outro': 'OUTRO',
  'OUTRO': 'OUTRO',
};

function booleanToSimNao(val) {
  return val ? 'SIM' : 'NÃO';
}

function simNaoToBoolean(val) {
  if (val === true || val === 1 || val === 'SIM' || val === 'sim') return true;
  return false;
}

function formatCpfMask(cpf) {
  if (!cpf) return '';
  const digits = String(cpf).replace(/\D/g, '');
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }
  return cpf;
}

function serializeCasoCompleto(caso, acompanhamento = null, doses = [], vdrls = [], contatos = []) {
  const paciente = caso.paciente || {};
  const acomp = acompanhamento || {};

  // Formatação de doses: histórico de eventos operacionais (append-only, começa vazio)
  const dosesFormatted = doses.map((d) => ({
    id:               d.id,
    situacao:         d.situacao,
    dataPrevista:     d.dataPrevista    ? formatDateToBr(d.dataPrevista)    : null,
    dataAplicada:     d.dataAplicada    ? formatDateToBr(d.dataAplicada)    : null,
    dataInterrupcao:  d.dataInterrupcao ? formatDateToBr(d.dataInterrupcao) : null,
    origemInformacao: d.origemInformacao,
    observacao:       d.observacao      || null,
    registradoPor:    d.registradoPor   || null,
    criadoEm:         d.criadoEm        || null,
  }));

  // Formatação de VDRL mensal (padrão 5 exames)
  const vdrlMap = new Map();
  vdrls.forEach((v) => {
    vdrlMap.set(v.numeroSequencial, v);
  });

  const vdrlMensal = [1, 2, 3, 4, 5].map((seq) => {
    const v = vdrlMap.get(seq);
    const dataFormatted = v?.dataExame ? formatDateToBr(v.dataExame) : '';
    const titulacao = v?.titulacao || '';
    const realizado = Boolean(dataFormatted && titulacao);
    return {
      id: v?.id || seq,
      numero: seq,
      rotulo: `${seq}º VDRL`,
      data: dataFormatted,
      titulacao,
      status: realizado ? 'Realizado' : 'Pendente',
    };
  });

  // Histórico de busca ativa
  const historicoContatos = contatos.map((c) => ({
    id: c.id,
    data: formatDateToBr(c.dataContato),
    tipo: TIPO_CONTATO_MAP[c.tipoContato] || c.tipoContato,
    profissional: c.profissional,
    resultado: c.resultado,
    necessidadeContinuar: c.necessidadeContinuar ? 'SIM' : 'NÃO',
  }));

  return {
    codigo: caso.codigo,
    paciente: {
      nome: paciente.nome || 'Não informado',
      cpf: formatCpfMask(paciente.cpf),
      contato: paciente.contato || '',
      semanasGestacionais: caso.semanasGestacionais || 0,
      statusAcompanhamento: caso.statusAcompanhamento || 'Acompanhamento ativo',
    },
    preNatal: {
      realizouPreNatal: booleanToSimNao(acomp.realizouPreNatal),
      unidadeEquipe: acomp.unidadeEquipePreNatal || '',
      idadeGestacionalDiagnostico: IDADE_GESTACIONAL_MAP[acomp.idadeGestacionalDiagnostico] || '1º TRIMESTRE',
    },
    diagnostico: {
      classificacaoClinica: CLASSIFICACAO_CLINICA_MAP[acomp.classificacaoClinica] || 'LATENTE RECENTE',
      testeTreponemico: {
        resultado: acomp.resultadoTesteTreponemico || 'REAGENTE',
        tipo: acomp.tipoTesteTreponemico || 'Teste Rápido (Imunocromatografia)',
        data: formatDateToBr(acomp.dataTesteTreponemico),
      },
      testeNaoTreponemico: {
        resultado: acomp.resultadoTesteNaoTreponemico || 'REAGENTE',
        titulacao: acomp.titulacaoTesteNaoTreponemico || '',
        data: formatDateToBr(acomp.dataTesteNaoTreponemico),
      },
    },
    tratamento: {
      esquemaPrescrito: ESQUEMA_MAP[acomp.esquemaPrescritoGestante] || '03 DOSES',
      medicamento: acomp.medicamento || 'Penicilina benzatina · 7,2 milhões UI',
      doseUnica: {
        justificativaLesao: booleanToSimNao(acomp.justificativaLesaoDoseUnica),
      },
      reiniciado: booleanToSimNao(acomp.tratamentoReiniciado),
      justificativaReinicio: acomp.justificativaReinicio || '',
      doses: dosesFormatted,
    },
    parceiro: {
      convocado: booleanToSimNao(acomp.parceiroConvocado),
      tratado: booleanToSimNao(acomp.parceiroTratado),
      tratadoConcomitante: booleanToSimNao(acomp.parceiroTratadoConcomitante),
      esquemaTratamento: ESQUEMA_MAP[acomp.esquemaTratamentoParceiro] || null,
      motivoNaoTratar: acomp.motivoNaoTratarParceiro || '',
    },
    buscaAtiva: {
      necessidadeBuscaAtiva: booleanToSimNao(acomp.necessidadeBuscaAtiva),
      pendenciaDescricao: acomp.pendenciaDescricao || '',
      prazoPendencia: acomp.prazoPendencia || '',
      historicoContatos,
    },
    seguimento: {
      classificacaoTratamento: CLASSIFICACAO_TRATAMENTO_MAP[acomp.classificacaoTratamento] || 'NÃO REALIZADO',
      vdrlMensal,
    },
  };
}

function serializeFichaMaterna(caso, acompanhamento = null, doses = [], vdrls = [], contatos = []) {
  const paciente = caso.paciente || {};
  const acomp = acompanhamento || {};

  const dosesFormatted = doses.map((d) => ({
    id: d.id,
    acompanhamentoId: d.acompanhamentoId ?? acomp.id ?? null,
    situacao: d.situacao,
    dataPrevista: formatDateToIso(d.dataPrevista),
    dataAplicada: formatDateToIso(d.dataAplicada),
    dataInterrupcao: formatDateToIso(d.dataInterrupcao),
    origemInformacao: d.origemInformacao,
    observacao: d.observacao || null,
    registradoPor: d.registradoPor || null,
    criadoEm: d.criadoEm || null,
    atualizadoEm: d.atualizadoEm || null,
  }));

  const vdrlMap = new Map();
  vdrls.forEach((v) => {
    vdrlMap.set(v.numeroSequencial, v);
  });

  const vdrlMensal = [1, 2, 3, 4, 5].map((seq) => {
    const v = vdrlMap.get(seq);
    return {
      numero: seq,
      data: v?.dataExame ? formatDateToIso(v.dataExame) : null,
      titulacao: v?.titulacao || null,
    };
  });

  const historicoContatos = contatos.map((c) => ({
    id: c.id,
    data: formatDateToIso(c.dataContato),
    tipo: c.tipoContato,
    profissional: c.profissional,
    resultado: c.resultado,
    necessidadeContinuar: Boolean(c.necessidadeContinuar),
  }));

  return {
    codigo: caso.codigo,
    atualizadoEm: caso.atualizadoEm ?? null,
    semanasGestacionais: caso.semanasGestacionais ?? null,
    statusAcompanhamento: caso.statusAcompanhamento || 'Acompanhamento ativo',
    paciente: {
      nome: paciente.nome || null,
      cpf: formatCpfMask(paciente.cpf) || null,
      dataNascimento: formatDateToIso(paciente.dataNascimento),
      nomeMae: paciente.nomeMae ?? null,
      contato: paciente.contato ?? null,
      racaCor: paciente.racaCor ?? null,
      escolaridade: paciente.escolaridade ?? null,
      endereco: {
        bairro: paciente.bairro ?? null,
        logradouro: paciente.logradouro ?? null,
        numero: paciente.numero ?? null,
        complemento: paciente.complemento ?? null,
        zona: paciente.zona ?? null,
      },
    },
    notificacao: {
      numero: caso.numeroNotificacao ?? null,
      unidadeNotificadoraId: caso.unidadeNotificadoraId ?? null,
      unidadeNotificadoraNome: caso.unidadeNotificadoraNome ?? caso.unidadeNotificadora ?? null,
      unidadeNotificadoraAtiva: caso.unidadeNotificadoraAtiva ?? null,
      equipeNotificadora: caso.equipeNotificadora ?? null,
      dataDiagnostico: formatDateToIso(caso.dataDiagnostico),
      dataNotificacao: formatDateToIso(caso.dataNotificacao),
    },
    preNatal: {
      realizouPreNatal: booleanOrNull(acomp.realizouPreNatal),
      unidadePreNatalId: acomp.unidadePreNatalId ?? null,
      unidadePreNatalNome: acomp.unidadePreNatalNome ?? acomp.unidadeEquipePreNatal ?? null,
      unidadePreNatalAtiva: acomp.unidadePreNatalAtiva ?? null,
      equipePreNatal: acomp.equipePreNatal ?? acomp.unidadeEquipePreNatal ?? null,
      idadeGestacionalDiagnostico: acomp.idadeGestacionalDiagnostico ?? null,
    },
    diagnostico: {
      classificacaoClinica: acomp.classificacaoClinica ?? null,
      testeTreponemico: {
        resultado: acomp.resultadoTesteTreponemico ?? null,
        tipo: acomp.tipoTesteTreponemico ?? null,
        data: formatDateToIso(acomp.dataTesteTreponemico),
      },
      testeNaoTreponemico: {
        resultado: acomp.resultadoTesteNaoTreponemico ?? null,
        titulacao: acomp.titulacaoTesteNaoTreponemico ?? null,
        data: formatDateToIso(acomp.dataTesteNaoTreponemico),
      },
    },
    parceiro: {
      convocado: booleanOrNull(acomp.parceiroConvocado),
      tratado: booleanOrNull(acomp.parceiroTratado),
      tratadoConcomitante: booleanOrNull(acomp.parceiroTratadoConcomitante),
      esquemaTratamento: acomp.esquemaTratamentoParceiro ?? null,
      motivoNaoTratar: acomp.motivoNaoTratarParceiro ?? null,
    },
    tratamento: {
      esquemaPrescrito: acomp.esquemaPrescritoGestante ?? null,
      medicamento: acomp.medicamento ?? null,
      doseUnica: {
        justificativaLesao: booleanOrNull(acomp.justificativaLesaoDoseUnica),
      },
      reiniciado: booleanOrNull(acomp.tratamentoReiniciado),
      justificativaReinicio: acomp.justificativaReinicio ?? null,
      doses: dosesFormatted,
    },
    seguimento: {
      classificacaoTratamento: acomp.classificacaoTratamento ?? null,
      vdrlMensal,
    },
    buscaAtiva: {
      necessidadeBuscaAtiva: booleanOrNull(acomp.necessidadeBuscaAtiva),
      pendenciaDescricao: acomp.pendenciaDescricao ?? null,
      prazoPendencia: acomp.prazoPendencia ?? null,
      historicoContatos,
    },
  };
}

module.exports = {
  formatDateToBr,
  formatDateToIso,
  parseDateToIso,
  booleanToSimNao,
  simNaoToBoolean,
  formatCpfMask,
  serializeCasoCompleto,
  serializeFichaMaterna,
  IDADE_GESTACIONAL_MAP,
  IDADE_GESTACIONAL_REV,
  CLASSIFICACAO_CLINICA_MAP,
  CLASSIFICACAO_CLINICA_REV,
  ESQUEMA_MAP,
  ESQUEMA_REV,
  CLASSIFICACAO_TRATAMENTO_MAP,
  CLASSIFICACAO_TRATAMENTO_REV,
  TIPO_CONTATO_MAP,
  TIPO_CONTATO_REV,
};
