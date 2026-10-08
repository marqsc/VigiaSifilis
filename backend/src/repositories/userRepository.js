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
    async listUnitsByUserId(id) {
      const [rows] = await pool.execute(
        `SELECT uu.unidade_id AS id
         FROM usuario_unidades uu
         INNER JOIN unidades_saude un ON un.id = uu.unidade_id
         WHERE uu.usuario_id = ?`,
        [id]
      );
      return rows;
    },
    async createFirstAdministrator({ nome, email, senhaHash }) {
      const connection = await pool.getConnection();
      let transactionStarted = false;
      try {
        await connection.beginTransaction();
        transactionStarted = true;

        const [profiles] = await connection.execute(
          'SELECT id FROM perfis WHERE nome = ? LIMIT 1 FOR UPDATE',
          ['ADMINISTRADOR']
        );
        if (!profiles[0]) throw createProvisioningError('ADMIN_PROFILE_NOT_FOUND');

        const perfilId = profiles[0].id;
        const [administrators] = await connection.execute(
          'SELECT id FROM usuarios WHERE perfil_id = ? LIMIT 1 FOR UPDATE',
          [perfilId]
        );
        if (administrators[0]) throw createProvisioningError('ADMIN_ALREADY_EXISTS');

        const [usersWithEmail] = await connection.execute(
          'SELECT id FROM usuarios WHERE email = ? LIMIT 1 FOR UPDATE',
          [email]
        );
        if (usersWithEmail[0]) throw createProvisioningError('EMAIL_ALREADY_EXISTS');

        const [result] = await connection.execute(
          'INSERT INTO usuarios (nome, email, senha_hash, perfil_id, ativo) VALUES (?, ?, ?, ?, TRUE)',
          [nome, email, senhaHash, perfilId]
        );
        await connection.commit();
        return result.insertId;
      } catch (error) {
        if (transactionStarted) await connection.rollback();
        if (error?.code === 'ER_DUP_ENTRY') throw createProvisioningError('EMAIL_ALREADY_EXISTS');
        throw error;
      } finally {
        connection.release();
      }
    },
  };
}

function createProvisioningError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

module.exports = { createUserRepository };
