export const initialCasoData = {
  codigo: 'VS-0251',
  paciente: {
    nome: 'Fernanda Alves',
    cpf: '***.482.***-**',
    contato: '(71) 9 8452-****',
    semanasGestacionais: 28,
    statusAcompanhamento: 'Acompanhamento ativo',
  },
  preNatal: {
    realizouPreNatal: 'SIM', // 'SIM' | 'NÃO'
    unidadeEquipe: 'APS Norte · Equipe 04',
    idadeGestacionalDiagnostico: '2º TRIMESTRE', // '1º TRIMESTRE' | '2º TRIMESTRE' | '3º TRIMESTRE' | 'NO PARTO'
  },
  diagnostico: {
    classificacaoClinica: 'LATENTE RECENTE', // 'PRIMÁRIA' | 'SECUNDÁRIA' | 'TERCIÁRIA' | 'LATENTE RECENTE' | 'LATENTE TARDIA' | 'IGNORADO'
    testeTreponemico: {
      resultado: 'REAGENTE', // 'REAGENTE' | 'NÃO REAGENTE' | 'NÃO REALIZADO'
      tipo: 'Teste Rápido (Imunocromatografia)',
      data: '08/08/2026',
    },
    testeNaoTreponemico: {
      resultado: 'REAGENTE', // 'REAGENTE' | 'NÃO REAGENTE' | 'NÃO REALIZADO'
      titulacao: '1:32',
      data: '10/08/2026',
    },
  },
  tratamento: {
    esquemaPrescrito: '03 DOSES', // 'DOSE ÚNICA' | '03 DOSES'
    medicamento: 'Penicilina benzatina · 7,2 milhões UI',
    doseUnica: {
      justificativaLesao: 'NÃO', // 'SIM' | 'NÃO' (Viu lesão de sífilis primária ou secundária?)
    },
    reiniciado: 'NÃO', // 'SIM' | 'NÃO'
    justificativaReinicio: '',
    doses: [
      {
        id: 1,
        numero: '1ª dose',
        prevista: '12/08/2026',
        aplicada: '12/08/2026',
        status: 'Aplicada',
        variant: 'success',
        unidade: 'APS Norte · Equipe 04',
        responsavel: 'Enfª. Carla Santos',
      },
      {
        id: 2,
        numero: '2ª dose',
        prevista: '19/08/2026',
        aplicada: '19/08/2026',
        status: 'Aplicada',
        variant: 'success',
        unidade: 'APS Norte · Equipe 04',
        responsavel: 'Enfª. Carla Santos',
      },
      {
        id: 3,
        numero: '3ª dose',
        prevista: '26/08/2026',
        aplicada: null,
        status: 'Pendente',
        variant: 'warning',
        unidade: null,
        responsavel: null,
      },
    ],
  },
  parceiro: {
    convocado: 'SIM', // 'SIM' | 'NÃO'
    tratado: 'NÃO', // 'SIM' | 'NÃO'
    tratadoConcomitante: 'NÃO', // 'SIM' | 'NÃO'
    esquemaTratamento: null, // 'DOSE ÚNICA' | '03 DOSES'
    motivoNaoTratar: 'Parceiro convocado, porém não compareceu à unidade de saúde após tentativas de contato.',
  },
  buscaAtiva: {
    necessidadeBuscaAtiva: 'SIM', // 'SIM' | 'NÃO'
    pendenciaDescricao: 'Confirmar aplicação na APS Norte. Última tentativa de contato em 24/08.',
    prazoPendencia: '3ª dose até 26/08',
    historicoContatos: [
      {
        id: 1,
        data: '24/08/2026',
        tipo: 'Ligação telefônica',
        profissional: 'Agente Comunitário de Saúde (ACS)',
        resultado: 'Chamou até a caixa postal, sem atendimento.',
      },
      {
        id: 2,
        data: '22/08/2026',
        tipo: 'Mensagem WhatsApp',
        profissional: 'Equipe de Enfermagem',
        resultado: 'Mensagem recebida, porém sem confirmação de leitura.',
      },
    ],
  },
};
