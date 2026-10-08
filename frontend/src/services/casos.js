import { getSession } from './auth';

function getApiUrl(path) {
  return `${import.meta.env.VITE_API_URL || ''}${path}`;
}

function getAuthHeaders() {
  const session = getSession();
  const headers = {
    'Content-Type': 'application/json',
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }
  return headers;
}

export async function getCaso(codigo) {
  const response = await fetch(getApiUrl(`/api/casos/${codigo}`), {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(errorData.erro || 'Não foi possível carregar os dados do caso.');
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.caso;
}

export async function registrarDose(codigo, payload) {
  const response = await fetch(getApiUrl(`/api/casos/${codigo}/doses`), {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(errorData.erro || 'Falha ao registrar dose.');
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.caso;
}

export async function registrarBuscaAtiva(codigo, payload) {
  const response = await fetch(getApiUrl(`/api/casos/${codigo}/busca-ativa`), {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(errorData.erro || 'Falha ao registrar busca ativa.');
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.caso;
}

export async function salvarSeguimento(codigo, payload) {
  const response = await fetch(getApiUrl(`/api/casos/${codigo}/seguimento`), {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(errorData.erro || 'Falha ao salvar dados de seguimento.');
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.caso;
}
