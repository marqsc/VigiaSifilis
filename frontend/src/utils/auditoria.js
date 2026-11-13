const pad = (n) => String(n).padStart(2, '0')

export function formatarQuando(valor) {
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return ''
  const hora = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const hoje = new Date()
  if (d.toDateString() === hoje.toDateString()) return `Hoje, ${hora}`
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${hora}`
}

// Monta a frase do evento usando os nomes já carregados (usuários e unidades).
export function descreverEvento(evento, usuariosPorId, unidadesPorId) {
  const alvo = usuariosPorId[evento.entidade_id]?.nome || `usuário #${evento.entidade_id}`
  const unidade = unidadesPorId[evento.detalhes?.unidadeId]?.nome || `unidade #${evento.detalhes?.unidadeId}`
  switch (evento.acao) {
    case 'LOGIN_SUCCESS': return 'entrou no sistema'
    case 'LOGIN_FAILURE': return `teve uma tentativa de login sem sucesso (${evento.detalhes?.email || 'e-mail não informado'})`
    case 'LOGOUT': return 'saiu do sistema'
    case 'USER_CREATED': return `cadastrou ${alvo}`
    case 'USER_UPDATED': return `atualizou os dados de ${alvo}`
    case 'USER_ACTIVATED': return `ativou ${alvo}`
    case 'USER_DEACTIVATED': return `desativou ${alvo}`
    case 'USER_UNIT_LINKED': return `vinculou ${alvo} a ${unidade}`
    case 'USER_UNIT_UNLINKED': return `removeu o vínculo de ${alvo} com ${unidade}`
    case 'UNIT_CREATED': return `cadastrou a unidade ${evento.detalhes?.nome || `#${evento.entidade_id}`}`
    case 'UNIT_UPDATED': return `atualizou a unidade ${evento.detalhes?.nome || `#${evento.entidade_id}`}`
    case 'UNIT_ACTIVATED': return `ativou a unidade #${evento.entidade_id}`
    case 'UNIT_DEACTIVATED': return `inativou a unidade #${evento.entidade_id}`
    default: return evento.acao
  }
}

export function nomeDoAutor(evento, usuariosPorId) {
  return evento.usuario_id ? (usuariosPorId[evento.usuario_id]?.nome || `Usuário #${evento.usuario_id}`) : 'Sistema'
}
