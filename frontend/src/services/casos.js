import { api } from './api';

export async function listarCasos({ codigo, nome, limite = 20, offset = 0 } = {}) {
  const params = new URLSearchParams({
    limite: String(limite),
    offset: String(offset),
  });

  if (codigo?.trim()) params.set('codigo', codigo.trim());
  if (nome?.trim()) params.set('nome', nome.trim());

  const data = await api(`/casos?${params.toString()}`);
  if (!Array.isArray(data?.casos)) {
    throw new Error('A resposta da API de casos está em um formato inválido.');
  }

  return data.casos;
}

export async function getCaso(codigo) {
  const data = await api(`/casos/${codigo}`);
  return data.caso;
}

export async function criarCaso(payload) {
  const data = await api('/casos', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function getFichaMaterna(codigo) {
  const data = await api(`/casos/${codigo}/ficha-materna`);
  return {
    ...data.caso,
    ...data.ficha,
    paciente: data.paciente,
    codigo: data.caso?.codigo || data.ficha?.casoCodigo,
  };
}

export async function atualizarFichaMaterna(codigo, payload) {
  const data = await api(`/casos/${codigo}/ficha-materna`, {
    method: 'PATCH',
    body: payload,
  });
  return {
    ...data.caso,
    ...data.ficha,
    paciente: data.paciente,
    codigo: data.caso?.codigo || data.ficha?.casoCodigo,
  };
}

export async function listarDoses(codigo) {
  const data = await api(`/casos/${codigo}/doses`);
  if (!Array.isArray(data?.doses)) {
    throw new Error('A resposta da API de doses está em um formato inválido.');
  }
  return data.doses;
}

export async function registrarDose(codigo, payload) {
  const data = await api(`/casos/${codigo}/doses`, {
    method: 'POST',
    body: payload,
  });
  return data.caso;
}

export async function registrarBuscaAtiva(codigo, payload) {
  const data = await api(`/casos/${codigo}/busca-ativa`, {
    method: 'POST',
    body: payload,
  });
  return data.caso;
}

export async function salvarSeguimento(codigo, payload) {
  const data = await api(`/casos/${codigo}/seguimento`, {
    method: 'PUT',
    body: payload,
  });
  return data.caso;
}

export async function consultarPosParto(codigo) {
  const data = await api(`/casos/${codigo}/pos-parto`);
  if (!Array.isArray(data?.historico) || !Object.hasOwn(data || {}, 'acompanhamento')) {
    throw new Error('A resposta de pós-parto está em um formato inválido.');
  }
  return data;
}

export async function registrarPosParto(codigo, payload) {
  return api(`/casos/${codigo}/pos-parto`, {
    method: 'POST',
    body: payload,
  });
}

export async function alterarSituacaoPosParto(codigo, payload) {
  return api(`/casos/${codigo}/pos-parto/situacao`, {
    method: 'PATCH',
    body: payload,
  });
}
