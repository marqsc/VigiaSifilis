import { api } from './api';

function validarLista(data) {
  if (!Array.isArray(data?.pendencias)) {
    throw new Error('A resposta da API de pendências está em um formato inválido.');
  }
  return data.pendencias;
}

export async function listarPendenciasDoCaso(codigo) {
  return validarLista(await api(`/casos/${codigo}/pendencias`));
}

export async function listarFilaPendencias() {
  return validarLista(await api('/pendencias'));
}

export async function criarPendencia(codigo, payload) {
  const data = await api(`/casos/${codigo}/pendencias`, { method: 'POST', body: payload });
  return data.pendencia;
}

export async function resolverPendencia(id, justificativa) {
  const data = await api(`/pendencias/${id}/resolucao`, {
    method: 'PATCH',
    body: { justificativa },
  });
  return data.pendencia;
}
