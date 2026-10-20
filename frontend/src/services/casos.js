import { api } from './api';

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
