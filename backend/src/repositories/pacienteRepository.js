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
    async update(id, { nome, cpf, contato }) {
      await pool.execute(
        'UPDATE pacientes SET nome = ?, cpf = ?, contato = ? WHERE id = ?', [nome, cpf, contato ?? null, id]
      );
      return this.findById(id);
    },
  };
}

module.exports = { createPacienteRepository };
