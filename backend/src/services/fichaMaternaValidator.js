const ZONAS_VALIDAS = new Set(['URBANA', 'RURAL', 'PERIURBANA']);
const IDADES_GESTACIONAIS_VALIDAS = new Set(['1_TRIMESTRE', '2_TRIMESTRE', '3_TRIMESTRE', 'NO_PARTO']);
const RESULTADOS_TESTE_VALIDOS = new Set(['REAGENTE', 'NAO_REAGENTE', 'NAO_REALIZADO']);
const CLASSIFICACOES_CLINICAS_VALIDAS = new Set([
  'PRIMARIA',
  'SECUNDARIA',
  'TERCIARIA',
  'LATENTE_RECENTE',
  'LATENTE_TARDIA',
  'IGNORADO',
]);
const ESQUEMAS_VALIDOS = new Set(['DOSE_UNICA', '03_DOSES']);
const CLASSIFICACOES_TRATAMENTO_VALIDAS = new Set(['ADEQUADO', 'INADEQUADO', 'NAO_REALIZADO']);

const TOP_LEVEL_ALLOWED = new Set([
  'paciente',
  'notificacao',
  'preNatal',
  'diagnostico',
  'parceiro',
  'tratamento',
  'seguimento',
]);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
  );
}

function addFieldError(campos, path, message) {
  campos[path] = message;
}

function readOptionalString(source, key, path, maxLength, campos, { required = false } = {}) {
  if (!Object.hasOwn(source, key)) return undefined;
  const raw = source[key];
  if (raw === null) {
    if (required) {
      addFieldError(campos, path, 'Campo obrigatório.');
      return undefined;
    }
    return null;
  }
  if (typeof raw !== 'string') {
    addFieldError(campos, path, 'Deve ser texto.');
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    if (required) {
      addFieldError(campos, path, 'Campo obrigatório.');
      return undefined;
    }
    return null;
  }
  if (trimmed.length > maxLength) {
    addFieldError(campos, path, `Deve ter no máximo ${maxLength} caracteres.`);
    return undefined;
  }
  return trimmed;
}

function readOptionalDate(source, key, path, campos, { notFuture = false } = {}) {
  if (!Object.hasOwn(source, key)) return undefined;
  const raw = source[key];
  if (raw === null) return null;
  if (typeof raw !== 'string') {
    addFieldError(campos, path, 'Deve estar no formato YYYY-MM-DD.');
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!isValidIsoDate(trimmed)) {
    addFieldError(campos, path, 'Data inválida. Use YYYY-MM-DD.');
    return undefined;
  }
  if (notFuture) {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (trimmed > todayIso) {
      addFieldError(campos, path, 'A data não pode ser futura.');
      return undefined;
    }
  }
  return trimmed;
}

function readOptionalBoolean(source, key, path, campos) {
  if (!Object.hasOwn(source, key)) return undefined;
  const raw = source[key];
  if (raw === null) return null;
  if (typeof raw !== 'boolean') {
    addFieldError(campos, path, 'Deve ser booleano ou null.');
    return undefined;
  }
  return raw;
}

function readOptionalId(source, key, path, campos) {
  if (!Object.hasOwn(source, key)) return undefined;
  const raw = source[key];
  if (raw === null) return null;
  const value = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw;
  if (!Number.isSafeInteger(value) || value <= 0) {
    addFieldError(campos, path, 'Informe uma referência de unidade válida ou null.');
    return undefined;
  }
  return value;
}

function readOptionalEnum(source, key, path, allowedSet, campos) {
  if (!Object.hasOwn(source, key)) return undefined;
  const raw = source[key];
  if (raw === null) return null;
  if (typeof raw !== 'string') {
    addFieldError(campos, path, 'Valor inválido.');
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!allowedSet.has(trimmed)) {
    addFieldError(campos, path, `Valor inválido. Permitidos: ${[...allowedSet].join(', ')}.`);
    return undefined;
  }
  return trimmed;
}

function rejectUnknownKeys(obj, allowedKeys, prefix, campos) {
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.has(key)) {
      addFieldError(campos, prefix ? `${prefix}.${key}` : key, 'Campo não permitido no contrato.');
    }
  }
}

function assignIfDefined(target, key, value) {
  if (value !== undefined) target[key] = value;
}

function normalizePacienteBlock(block, pacienteChanges, campos, validarCpf) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'paciente', 'Bloco paciente deve ser um objeto.');
    return;
  }
  const allowed = new Set([
    'nome',
    'cpf',
    'dataNascimento',
    'nomeMae',
    'contato',
    'racaCor',
    'escolaridade',
    'endereco',
  ]);
  rejectUnknownKeys(block, allowed, 'paciente', campos);

  assignIfDefined(pacienteChanges, 'nome', readOptionalString(block, 'nome', 'paciente.nome', 150, campos, { required: true }));
  if (Object.hasOwn(block, 'cpf')) {
    if (typeof block.cpf !== 'string') {
      addFieldError(campos, 'paciente.cpf', 'CPF inválido.');
    } else {
      const cpf = block.cpf.trim();
      if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(cpf) || !validarCpf(cpf.replace(/\D/g, ''))) {
        addFieldError(campos, 'paciente.cpf', 'CPF inválido.');
      } else {
        pacienteChanges.cpf = cpf.replace(/\D/g, '');
      }
    }
  }
  assignIfDefined(pacienteChanges, 'dataNascimento', readOptionalDate(block, 'dataNascimento', 'paciente.dataNascimento', campos, { notFuture: true }));
  assignIfDefined(pacienteChanges, 'nomeMae', readOptionalString(block, 'nomeMae', 'paciente.nomeMae', 150, campos));
  assignIfDefined(pacienteChanges, 'contato', readOptionalString(block, 'contato', 'paciente.contato', 30, campos));
  assignIfDefined(pacienteChanges, 'racaCor', readOptionalString(block, 'racaCor', 'paciente.racaCor', 30, campos));
  assignIfDefined(pacienteChanges, 'escolaridade', readOptionalString(block, 'escolaridade', 'paciente.escolaridade', 60, campos));

  if (Object.hasOwn(block, 'endereco')) {
    if (!isPlainObject(block.endereco)) {
      addFieldError(campos, 'paciente.endereco', 'Bloco endereco deve ser um objeto.');
      return;
    }
    const endAllowed = new Set(['bairro', 'logradouro', 'numero', 'complemento', 'zona']);
    rejectUnknownKeys(block.endereco, endAllowed, 'paciente.endereco', campos);
    assignIfDefined(pacienteChanges, 'bairro', readOptionalString(block.endereco, 'bairro', 'paciente.endereco.bairro', 120, campos));
    assignIfDefined(pacienteChanges, 'logradouro', readOptionalString(block.endereco, 'logradouro', 'paciente.endereco.logradouro', 150, campos));
    assignIfDefined(pacienteChanges, 'numero', readOptionalString(block.endereco, 'numero', 'paciente.endereco.numero', 20, campos));
    assignIfDefined(pacienteChanges, 'complemento', readOptionalString(block.endereco, 'complemento', 'paciente.endereco.complemento', 100, campos));
    assignIfDefined(pacienteChanges, 'zona', readOptionalEnum(block.endereco, 'zona', 'paciente.endereco.zona', ZONAS_VALIDAS, campos));
  }
}

function normalizeNotificacaoBlock(block, casoChanges, campos) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'notificacao', 'Bloco notificacao deve ser um objeto.');
    return;
  }
  const allowed = new Set(['numero', 'unidadeNotificadoraId', 'equipeNotificadora', 'dataDiagnostico', 'dataNotificacao']);
  rejectUnknownKeys(block, allowed, 'notificacao', campos);

  assignIfDefined(casoChanges, 'numeroNotificacao', readOptionalString(block, 'numero', 'notificacao.numero', 40, campos));
  assignIfDefined(casoChanges, 'unidadeNotificadoraId', readOptionalId(block, 'unidadeNotificadoraId', 'notificacao.unidadeNotificadoraId', campos));
  assignIfDefined(casoChanges, 'equipeNotificadora', readOptionalString(block, 'equipeNotificadora', 'notificacao.equipeNotificadora', 150, campos));
  assignIfDefined(casoChanges, 'dataDiagnostico', readOptionalDate(block, 'dataDiagnostico', 'notificacao.dataDiagnostico', campos));
  assignIfDefined(casoChanges, 'dataNotificacao', readOptionalDate(block, 'dataNotificacao', 'notificacao.dataNotificacao', campos));
}

function normalizePreNatalBlock(block, acompChanges, campos) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'preNatal', 'Bloco preNatal deve ser um objeto.');
    return;
  }
  const allowed = new Set(['realizouPreNatal', 'unidadePreNatalId', 'equipePreNatal', 'idadeGestacionalDiagnostico']);
  rejectUnknownKeys(block, allowed, 'preNatal', campos);

  assignIfDefined(acompChanges, 'realizouPreNatal', readOptionalBoolean(block, 'realizouPreNatal', 'preNatal.realizouPreNatal', campos));
  assignIfDefined(acompChanges, 'unidadePreNatalId', readOptionalId(block, 'unidadePreNatalId', 'preNatal.unidadePreNatalId', campos));
  assignIfDefined(acompChanges, 'equipePreNatal', readOptionalString(block, 'equipePreNatal', 'preNatal.equipePreNatal', 150, campos));
  assignIfDefined(
    acompChanges,
    'idadeGestacionalDiagnostico',
    readOptionalEnum(block, 'idadeGestacionalDiagnostico', 'preNatal.idadeGestacionalDiagnostico', IDADES_GESTACIONAIS_VALIDAS, campos),
  );
}

function normalizeDiagnosticoBlock(block, acompChanges, campos) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'diagnostico', 'Bloco diagnostico deve ser um objeto.');
    return;
  }
  const allowed = new Set(['classificacaoClinica', 'testeTreponemico', 'testeNaoTreponemico']);
  rejectUnknownKeys(block, allowed, 'diagnostico', campos);

  assignIfDefined(
    acompChanges,
    'classificacaoClinica',
    readOptionalEnum(block, 'classificacaoClinica', 'diagnostico.classificacaoClinica', CLASSIFICACOES_CLINICAS_VALIDAS, campos),
  );

  if (Object.hasOwn(block, 'testeTreponemico')) {
    if (!isPlainObject(block.testeTreponemico)) {
      addFieldError(campos, 'diagnostico.testeTreponemico', 'Deve ser um objeto.');
    } else {
      rejectUnknownKeys(block.testeTreponemico, new Set(['resultado', 'tipo', 'data']), 'diagnostico.testeTreponemico', campos);
      assignIfDefined(
        acompChanges,
        'resultadoTesteTreponemico',
        readOptionalEnum(block.testeTreponemico, 'resultado', 'diagnostico.testeTreponemico.resultado', RESULTADOS_TESTE_VALIDOS, campos),
      );
      assignIfDefined(acompChanges, 'tipoTesteTreponemico', readOptionalString(block.testeTreponemico, 'tipo', 'diagnostico.testeTreponemico.tipo', 100, campos));
      assignIfDefined(acompChanges, 'dataTesteTreponemico', readOptionalDate(block.testeTreponemico, 'data', 'diagnostico.testeTreponemico.data', campos));
    }
  }

  if (Object.hasOwn(block, 'testeNaoTreponemico')) {
    if (!isPlainObject(block.testeNaoTreponemico)) {
      addFieldError(campos, 'diagnostico.testeNaoTreponemico', 'Deve ser um objeto.');
    } else {
      rejectUnknownKeys(block.testeNaoTreponemico, new Set(['resultado', 'titulacao', 'data']), 'diagnostico.testeNaoTreponemico', campos);
      assignIfDefined(
        acompChanges,
        'resultadoTesteNaoTreponemico',
        readOptionalEnum(block.testeNaoTreponemico, 'resultado', 'diagnostico.testeNaoTreponemico.resultado', RESULTADOS_TESTE_VALIDOS, campos),
      );
      assignIfDefined(acompChanges, 'titulacaoTesteNaoTreponemico', readOptionalString(block.testeNaoTreponemico, 'titulacao', 'diagnostico.testeNaoTreponemico.titulacao', 20, campos));
      assignIfDefined(acompChanges, 'dataTesteNaoTreponemico', readOptionalDate(block.testeNaoTreponemico, 'data', 'diagnostico.testeNaoTreponemico.data', campos));
    }
  }
}

function normalizeParceiroBlock(block, acompChanges, campos) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'parceiro', 'Bloco parceiro deve ser um objeto.');
    return;
  }
  const allowed = new Set(['convocado', 'tratado', 'tratadoConcomitante', 'esquemaTratamento', 'motivoNaoTratar']);
  rejectUnknownKeys(block, allowed, 'parceiro', campos);

  assignIfDefined(acompChanges, 'parceiroConvocado', readOptionalBoolean(block, 'convocado', 'parceiro.convocado', campos));
  assignIfDefined(acompChanges, 'parceiroTratado', readOptionalBoolean(block, 'tratado', 'parceiro.tratado', campos));
  assignIfDefined(acompChanges, 'parceiroTratadoConcomitante', readOptionalBoolean(block, 'tratadoConcomitante', 'parceiro.tratadoConcomitante', campos));
  assignIfDefined(acompChanges, 'esquemaTratamentoParceiro', readOptionalEnum(block, 'esquemaTratamento', 'parceiro.esquemaTratamento', ESQUEMAS_VALIDOS, campos));
  assignIfDefined(acompChanges, 'motivoNaoTratarParceiro', readOptionalString(block, 'motivoNaoTratar', 'parceiro.motivoNaoTratar', 500, campos));
}

function normalizeTratamentoBlock(block, acompChanges, campos) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'tratamento', 'Bloco tratamento deve ser um objeto.');
    return;
  }
  if (Object.hasOwn(block, 'doses')) {
    addFieldError(campos, 'tratamento.doses', 'Use POST /api/casos/:codigo/doses para registrar eventos de doses.');
  }
  const allowed = new Set(['esquemaPrescrito', 'medicamento', 'doseUnica', 'reiniciado', 'justificativaReinicio']);
  rejectUnknownKeys(block, allowed, 'tratamento', campos);

  assignIfDefined(acompChanges, 'esquemaPrescritoGestante', readOptionalEnum(block, 'esquemaPrescrito', 'tratamento.esquemaPrescrito', ESQUEMAS_VALIDOS, campos));
  assignIfDefined(acompChanges, 'medicamento', readOptionalString(block, 'medicamento', 'tratamento.medicamento', 150, campos));
  if (Object.hasOwn(block, 'doseUnica')) {
    if (!isPlainObject(block.doseUnica)) {
      addFieldError(campos, 'tratamento.doseUnica', 'Deve ser um objeto.');
    } else {
      rejectUnknownKeys(block.doseUnica, new Set(['justificativaLesao']), 'tratamento.doseUnica', campos);
      assignIfDefined(
        acompChanges,
        'justificativaLesaoDoseUnica',
        readOptionalBoolean(block.doseUnica, 'justificativaLesao', 'tratamento.doseUnica.justificativaLesao', campos),
      );
    }
  }
  assignIfDefined(acompChanges, 'tratamentoReiniciado', readOptionalBoolean(block, 'reiniciado', 'tratamento.reiniciado', campos));
  assignIfDefined(acompChanges, 'justificativaReinicio', readOptionalString(block, 'justificativaReinicio', 'tratamento.justificativaReinicio', 500, campos));
}

function normalizeSeguimentoBlock(block, acompChanges, vdrlItems, campos) {
  if (!isPlainObject(block)) {
    addFieldError(campos, 'seguimento', 'Bloco seguimento deve ser um objeto.');
    return;
  }
  const allowed = new Set(['classificacaoTratamento', 'vdrlMensal']);
  rejectUnknownKeys(block, allowed, 'seguimento', campos);

  assignIfDefined(
    acompChanges,
    'classificacaoTratamento',
    readOptionalEnum(block, 'classificacaoTratamento', 'seguimento.classificacaoTratamento', CLASSIFICACOES_TRATAMENTO_VALIDAS, campos),
  );

  if (Object.hasOwn(block, 'vdrlMensal')) {
    if (!Array.isArray(block.vdrlMensal)) {
      addFieldError(campos, 'seguimento.vdrlMensal', 'Deve ser uma lista de itens VDRL.');
      return;
    }
    const seen = new Set();
    block.vdrlMensal.forEach((item, index) => {
      const prefix = `seguimento.vdrlMensal[${index}]`;
      if (!isPlainObject(item)) {
        addFieldError(campos, prefix, 'Item VDRL inválido.');
        return;
      }
      rejectUnknownKeys(item, new Set(['numero', 'data', 'titulacao']), prefix, campos);
      const numero = Number(item.numero);
      if (!Number.isInteger(numero) || numero < 1 || numero > 5) {
        addFieldError(campos, `${prefix}.numero`, 'Número do VDRL deve ser inteiro de 1 a 5.');
        return;
      }
      if (seen.has(numero)) {
        addFieldError(campos, `${prefix}.numero`, 'Número do VDRL duplicado no payload.');
        return;
      }
      seen.add(numero);

      const data = readOptionalDate(item, 'data', `${prefix}.data`, campos);
      const titulacao = readOptionalString(item, 'titulacao', `${prefix}.titulacao`, 20, campos);

      if ((data && !titulacao) || (!data && titulacao)) {
        addFieldError(campos, prefix, 'Data e titulação devem ser informadas juntas.');
        return;
      }
      if (data && titulacao) {
        vdrlItems.push({ numeroSequencial: numero, dataExame: data, titulacao });
      }
    });
  }
}

function validateFichaMaternaPatch(body, { validarCpf, createError }) {
  if (!isPlainObject(body) || Object.keys(body).length === 0) {
    throw createError('Dados da ficha materna inválidos.');
  }

  const campos = {};
  rejectUnknownKeys(body, TOP_LEVEL_ALLOWED, '', campos);

  const pacienteChanges = {};
  const casoChanges = {};
  const acompChanges = {};
  const vdrlItems = [];

  if (Object.hasOwn(body, 'paciente')) normalizePacienteBlock(body.paciente, pacienteChanges, campos, validarCpf);
  if (Object.hasOwn(body, 'notificacao')) normalizeNotificacaoBlock(body.notificacao, casoChanges, campos);
  if (Object.hasOwn(body, 'preNatal')) normalizePreNatalBlock(body.preNatal, acompChanges, campos);
  if (Object.hasOwn(body, 'diagnostico')) normalizeDiagnosticoBlock(body.diagnostico, acompChanges, campos);
  if (Object.hasOwn(body, 'parceiro')) normalizeParceiroBlock(body.parceiro, acompChanges, campos);
  if (Object.hasOwn(body, 'tratamento')) normalizeTratamentoBlock(body.tratamento, acompChanges, campos);
  if (Object.hasOwn(body, 'seguimento')) normalizeSeguimentoBlock(body.seguimento, acompChanges, vdrlItems, campos);

  if (Object.keys(campos).length > 0) {
    throw createError('Dados da ficha materna inválidos.', campos);
  }

  const hasChanges = (
    Object.keys(pacienteChanges).length > 0
    || Object.keys(casoChanges).length > 0
    || Object.keys(acompChanges).length > 0
    || vdrlItems.length > 0
  );
  if (!hasChanges) {
    throw createError('Dados da ficha materna inválidos.');
  }

  return {
    pacienteChanges,
    casoChanges,
    acompChanges,
    vdrlItems,
    blocosAlterados: Object.keys(body).filter((key) => TOP_LEVEL_ALLOWED.has(key)),
  };
}

module.exports = { validateFichaMaternaPatch };
