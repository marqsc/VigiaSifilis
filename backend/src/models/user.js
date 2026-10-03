function toSafeUser(user) {
  return { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil };
}
module.exports = { toSafeUser };
