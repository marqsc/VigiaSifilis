const { toPaciente } = require('../models/paciente');

function createPacienteRepository(pool) {
  return {
    async findById(id) {
      const [rows] = await pool.execute('SELECT * FROM pacientes WHERE id = ? LIMIT 1', [id]);
      return toPaciente(rows[0]);
    },
    async findByCpf(cpf) {
      const [rows] = await pool.execute('SELECT * FROM pacientes WHERE cpf = ? LIMIT 1', [cpf]);
      return toPaciente(rows[0]);
    },
    async create({ nome, cpf, contato = null }) {
      const [result] = await pool.execute(
        'INSERT INTO pacientes (nome, cpf, contato) VALUES (?, ?, ?)', [nome, cpf, contato]
      );
      return this.findById(result.insertId);
    },
    async update(id, values = {}) {
      const assignments = [];
      const params = [];
      for (const field of ['nome', 'cpf', 'contato']) {
        if (!Object.hasOwn(values, field) || values[field] === undefined) continue;
        assignments.push(`${field} = ?`);
        params.push(field === 'contato' ? values[field] ?? null : values[field]);
      }
      if (!assignments.length) return this.findById(id);
      await pool.execute(`UPDATE pacientes SET ${assignments.join(', ')} WHERE id = ?`, [...params, id]);
      return this.findById(id);
    },
  };
}

module.exports = { createPacienteRepository };
