const { toPaciente, PACIENTE_COLUMN_MAP } = require('../models/paciente');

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
      for (const [field, column] of Object.entries(PACIENTE_COLUMN_MAP)) {
        if (!Object.hasOwn(values, field) || values[field] === undefined) continue;
        assignments.push(`${column} = ?`);
        params.push(values[field] ?? null);
      }
      if (!assignments.length) return this.findById(id);
      await pool.execute(`UPDATE pacientes SET ${assignments.join(', ')} WHERE id = ?`, [...params, id]);
      return this.findById(id);
    },
  };
}

module.exports = { createPacienteRepository };
