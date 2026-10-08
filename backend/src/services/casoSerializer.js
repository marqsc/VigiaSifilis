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

  // Formatação de doses (padrão 3 doses caso não haja doses no banco)
  let dosesFormatted = [];
  if (doses.length > 0) {
    dosesFormatted = doses.map((d) => ({
      id: d.id || d.numeroDose,
      numeroDose: d.numeroDose,
      numero: `${d.numeroDose}ª dose`,
      prevista: formatDateToBr(d.dataPrevista),
      aplicada: d.dataAplicada ? formatDateToBr(d.dataAplicada) : null,
      status: d.status === 'APLICADA' ? 'Aplicada' : d.status === 'ATRASADA' ? 'Atrasada' : 'Pendente',
      variant: d.status === 'APLICADA' ? 'success' : 'warning',
      unidade: d.unidadeAplicacao || null,
      responsavel: d.responsavel || null,
    }));
  } else {
    dosesFormatted = [1, 2, 3].map((num) => ({
      id: num,
      numeroDose: num,
      numero: `${num}ª dose`,
      prevista: '',
      aplicada: null,
      status: 'Pendente',
      variant: 'warning',
      unidade: null,
      responsavel: null,
    }));
  }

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

module.exports = {
  formatDateToBr,
  parseDateToIso,
  booleanToSimNao,
  simNaoToBoolean,
  formatCpfMask,
  serializeCasoCompleto,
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
