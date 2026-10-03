const { toCaso } = require('../models/caso');

const CASE_SELECT = `
  SELECT c.id, c.codigo, c.paciente_id AS pacienteId,
    c.semanas_gestacionais AS semanasGestacionais,
    c.status_acompanhamento AS statusAcompanhamento,
    c.criado_em AS criadoEm, c.atualizado_em AS atualizadoEm,
    p.id AS paciente_id, p.nome AS paciente_nome, p.cpf AS paciente_cpf,
    p.contato AS paciente_contato, p.criado_em AS paciente_criado_em,
    p.atualizado_em AS paciente_atualizado_em
  FROM casos c INNER JOIN pacientes p ON p.id = c.paciente_id`;

function createCasoRepository(pool) {
  async function findById(id) {
    const [rows] = await pool.execute(`${CASE_SELECT} WHERE c.id = ? LIMIT 1`, [id]);
    return mapJoinedCase(rows[0]);
  }
  return {
    async findById(id) { return findById(id); },
    async findByCodigo(codigo) {
      const [rows] = await pool.execute(`${CASE_SELECT} WHERE c.codigo = ? LIMIT 1`, [codigo]);
      return mapJoinedCase(rows[0]);
    },
    async list({ limite = 50, offset = 0 } = {}) {
      const safeLimit = Math.min(Math.max(Number(limite) || 50, 1), 100);
      const safeOffset = Math.max(Number(offset) || 0, 0);
      const [rows] = await pool.execute(`${CASE_SELECT} ORDER BY c.atualizado_em DESC LIMIT ? OFFSET ?`, [safeLimit, safeOffset]);
      return rows.map(mapJoinedCase);
    },
    async create({ codigo, pacienteId, semanasGestacionais = null, statusAcompanhamento = 'Acompanhamento ativo' }) {
      const [result] = await pool.execute(
        'INSERT INTO casos (codigo, paciente_id, semanas_gestacionais, status_acompanhamento) VALUES (?, ?, ?, ?)',
        [codigo, pacienteId, semanasGestacionais, statusAcompanhamento]
      );
      return findById(result.insertId);
    },
    async update(id, { semanasGestacionais, statusAcompanhamento }) {
      await pool.execute(
        'UPDATE casos SET semanas_gestacionais = ?, status_acompanhamento = ? WHERE id = ?',
        [semanasGestacionais ?? null, statusAcompanhamento, id]
      );
      return findById(id);
    },
  };
}

function mapJoinedCase(row) {
  if (!row) return null;
  const { paciente_nome: nome, paciente_cpf: cpf, paciente_contato: contato,
    paciente_criado_em: criadoEm, paciente_atualizado_em: atualizadoEm, ...casoRow } = row;
  return toCaso({ ...casoRow, paciente: { id: row.paciente_id, nome, cpf, contato, criadoEm, atualizadoEm } });
}

module.exports = { createCasoRepository };
