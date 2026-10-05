const { ConflictError, ValidationError, NotFoundError } = require('../errors');

const SELECT_USUARIO = `SELECT u.id, u.nome, u.email, u.ativo, u.criado_em AS criadoEm, p.nome AS perfil
  FROM usuarios u INNER JOIN perfis p ON p.id = u.perfil_id`;

function createUsuarioRepository(pool) {
  async function anexarUnidades(usuarios) {
    if (usuarios.length === 0) return usuarios;
    const [vinculos] = await pool.query(
      `SELECT uu.usuario_id AS usuarioId, un.id, un.nome, un.ativa
       FROM usuario_unidades uu INNER JOIN unidades_saude un ON un.id = uu.unidade_id
       WHERE uu.usuario_id IN (?) ORDER BY un.nome`,
      [usuarios.map((usuario) => usuario.id)]
    );
    return usuarios.map((usuario) => ({
      ...usuario,
      unidades: vinculos.filter((v) => v.usuarioId === usuario.id).map(({ id, nome, ativa }) => ({ id, nome, ativa: Boolean(ativa) })),
    }));
  }

  async function withTransaction(work) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async function getProfileId(connection, perfil) {
    const [rows] = await connection.execute('SELECT id FROM perfis WHERE nome = ? LIMIT 1', [perfil]);
    if (!rows[0]) throw new ValidationError('Perfil inválido.');
    return rows[0].id;
  }

  async function assertActiveUnits(connection, unidadeIds) {
    if (unidadeIds.length === 0) return;
    const [rows] = await connection.query('SELECT id FROM unidades_saude WHERE id IN (?) AND ativa = TRUE', [unidadeIds]);
    if (rows.length !== unidadeIds.length) throw new ValidationError('Uma ou mais unidades não existem ou estão inativas.');
  }

  async function replaceUnits(connection, usuarioId, unidadeIds) {
    const [atuais] = await connection.execute('SELECT unidade_id AS id FROM usuario_unidades WHERE usuario_id = ?', [usuarioId]);
    const atuaisIds = atuais.map((row) => Number(row.id));
    const adicionar = unidadeIds.filter((id) => !atuaisIds.includes(id));
    const remover = atuaisIds.filter((id) => !unidadeIds.includes(id));
    // Só valida como "ativa" o que está sendo adicionado; vínculos antigos com unidade inativa podem ser mantidos.
    await assertActiveUnits(connection, adicionar);
    if (remover.length) await connection.query('DELETE FROM usuario_unidades WHERE usuario_id = ? AND unidade_id IN (?)', [usuarioId, remover]);
    if (adicionar.length) await connection.query('INSERT INTO usuario_unidades (usuario_id, unidade_id) VALUES ?', [adicionar.map((id) => [usuarioId, id])]);
    return { adicionadas: adicionar, removidas: remover };
  }

  return {
    async listar({ busca, ativo, perfil, unidadeId } = {}) {
      const condicoes = [];
      const params = [];
      if (busca) { condicoes.push('(u.nome LIKE ? OR u.email LIKE ?)'); params.push(`%${busca}%`, `%${busca}%`); }
      if (typeof ativo === 'boolean') { condicoes.push('u.ativo = ?'); params.push(ativo); }
      if (perfil) { condicoes.push('p.nome = ?'); params.push(perfil); }
      if (unidadeId) { condicoes.push('EXISTS (SELECT 1 FROM usuario_unidades x WHERE x.usuario_id = u.id AND x.unidade_id = ?)'); params.push(unidadeId); }
      const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
      const [rows] = await pool.query(`${SELECT_USUARIO} ${where} ORDER BY u.nome LIMIT 500`, params);
      return anexarUnidades(rows);
    },

    async findById(id) {
      const [rows] = await pool.execute(`${SELECT_USUARIO} WHERE u.id = ? LIMIT 1`, [id]);
      if (!rows[0]) return null;
      return (await anexarUnidades(rows))[0];
    },

    async countActiveAdministrators(excludeUserId = 0) {
      const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total FROM usuarios u INNER JOIN perfis p ON p.id = u.perfil_id
         WHERE p.nome = 'ADMINISTRADOR' AND u.ativo = TRUE AND u.id <> ?`,
        [excludeUserId]
      );
      return Number(rows[0].total);
    },

    async create({ nome, email, senhaHash, perfil, unidadeIds }) {
      try {
        const id = await withTransaction(async (connection) => {
          const perfilId = await getProfileId(connection, perfil);
          await assertActiveUnits(connection, unidadeIds);
          const [result] = await connection.execute(
            'INSERT INTO usuarios (nome, email, senha_hash, perfil_id, ativo) VALUES (?, ?, ?, ?, TRUE)',
            [nome, email, senhaHash, perfilId]
          );
          if (unidadeIds.length) await connection.query('INSERT INTO usuario_unidades (usuario_id, unidade_id) VALUES ?', [unidadeIds.map((u) => [result.insertId, u])]);
          return result.insertId;
        });
        return this.findById(id);
      } catch (error) {
        if (error?.code === 'ER_DUP_ENTRY') throw new ConflictError('E-mail já cadastrado.');
        throw error;
      }
    },

    // Atualiza nome/perfil e substitui os vínculos de unidade numa única transação.
    async update(id, { nome, perfil, unidadeIds }) {
      const vinculos = await withTransaction(async (connection) => {
        const [existentes] = await connection.execute('SELECT id FROM usuarios WHERE id = ? FOR UPDATE', [id]);
        if (!existentes[0]) throw new NotFoundError('Usuário não encontrado.');
        const perfilId = await getProfileId(connection, perfil);
        await connection.execute('UPDATE usuarios SET nome = ?, perfil_id = ? WHERE id = ?', [nome, perfilId, id]);
        return replaceUnits(connection, id, unidadeIds);
      });
      return { usuario: await this.findById(id), vinculos };
    },

    async setActive(id, ativo) {
      await pool.execute('UPDATE usuarios SET ativo = ? WHERE id = ?', [ativo, id]);
      return this.findById(id);
    },
  };
}

module.exports = { createUsuarioRepository };
