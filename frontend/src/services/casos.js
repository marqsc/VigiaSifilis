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

export async function criarCaso(payload) {
  const data = await api('/casos', {
    method: 'POST',
    body: payload,
  });
  return data.caso;
}

export async function getCaso(codigo) {
  const data = await api(`/casos/${codigo}`);
  return data.caso;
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

export async function consultarFichaMaterna(codigo) {
  const data = await api(`/casos/${codigo}/ficha-materna`);
  if (!data?.ficha || !data?.paciente || !data?.caso) {
    throw new Error('A resposta da ficha materna está em um formato inválido.');
  }
  return data;
}

export async function atualizarFichaMaterna(codigo, payload) {
  const data = await api(`/casos/${codigo}/ficha-materna`, {
    method: 'PATCH',
    body: payload,
  });
  if (!data?.ficha || !data?.paciente || !data?.caso) {
    throw new Error('A resposta da ficha materna está em um formato inválido.');
  }
  return data;
}

export async function listarUnidadesAtivas() {
  const data = await api('/unidades?ativas=true');
  if (!Array.isArray(data?.unidades)) {
    throw new Error('A resposta das unidades está em um formato inválido.');
  }
  return data.unidades;
}
