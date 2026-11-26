import { api } from './api.js';

const caminhoDoCaso = (codigo) => `/casos/${encodeURIComponent(codigo)}/pendencias`;

export async function listarPendencias(codigo, { limite = 50, offset = 0, situacao } = {}) {
  const caminho = codigo ? caminhoDoCaso(codigo) : '/pendencias';
  const parametros = new URLSearchParams(codigo ? undefined : { limite, offset });
  if (situacao !== undefined) parametros.set('situacao', situacao);
  const data = await api(parametros.size ? `${caminho}?${parametros}` : caminho);
  if (!Array.isArray(data?.pendencias)) {
    throw new Error('A resposta da API de pendências está em um formato inválido.');
  }
  return data.pendencias;
}

export function criarPendencia(codigo, categoria, descricao) {
  return api(caminhoDoCaso(codigo), {
    method: 'POST',
    body: { categoria, descricao },
  });
}

export function resolverPendencia(codigo, id, evidenciaResolucao) {
  return api(`${caminhoDoCaso(codigo)}/${id}/resolver`, {
    method: 'PATCH',
    body: { evidenciaResolucao },
  });
}
