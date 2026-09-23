const USER_COLUMNS = `u.id, u.nome, u.email, u.senha_hash AS senhaHash, u.ativo, p.nome AS perfil FROM usuarios u INNER JOIN perfis p ON p.id = u.perfil_id`;
function createUserRepository(pool) {
  return {
    async findActiveByEmail(email) {
      const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} WHERE u.email = ? AND u.ativo = TRUE LIMIT 1`, [email]);
      return rows[0] || null;
    },
    async findActiveById(id) {
      const [rows] = await pool.execute(`SELECT ${USER_COLUMNS} WHERE u.id = ? AND u.ativo = TRUE LIMIT 1`, [id]);
      return rows[0] || null;
    },
  };
}
module.exports = { createUserRepository };
