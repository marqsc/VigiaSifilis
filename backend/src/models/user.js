function toSafeUser(user) {
  return { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil };
}

function toAdminUser(user) {
  return {
    id: user.id,
    nome: user.nome,
    email: user.email,
    perfil: user.perfil,
    ativo: Boolean(user.ativo),
    ...(user.criadoEm !== undefined ? { criadoEm: user.criadoEm } : {}),
    unidades: (user.unidades || []).map((unidade) => ({ id: unidade.id, nome: unidade.nome, ativa: Boolean(unidade.ativa) })),
  };
}

module.exports = { toSafeUser, toAdminUser };
