import { api } from './api';

export async function listarCasos() {
  const limite = 100;
  const casos = [];
  let offset = 0;

  while (true) {
    const data = await api(`/casos?limite=${limite}&offset=${offset}`);
    if (!Array.isArray(data?.casos)) {
      throw new Error('A resposta da API de casos está em um formato inválido.');
    }

    casos.push(...data.casos);
    if (data.casos.length < limite) return casos;
    offset += limite;
  }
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
