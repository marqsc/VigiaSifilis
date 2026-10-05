const { hashPassword } = require('./authService');
const { PERFIS, PERFIS_VALIDOS } = require('../config/permissoes');
const { ValidationError, NotFoundError, ConflictError } = require('../errors');
const { toAdminUser } = require('../models/user');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarNome(nome, campos) {
  const valor = typeof nome === 'string' ? nome.trim() : '';
  if (valor.length < 2 || valor.length > 150) campos.nome = 'Informe o nome (2 a 150 caracteres).';
  return valor;
}

function validarPerfil(perfil, campos) {
  if (!PERFIS_VALIDOS.includes(perfil)) campos.perfil = 'Perfil inválido.';
  return perfil;
}

function validarUnidadeIds(unidadeIds, perfil, campos) {
  const ids = unidadeIds === undefined ? [] : unidadeIds;
  if (!Array.isArray(ids) || !ids.every((id) => Number.isInteger(id) && id > 0)) {
    campos.unidadeIds = 'Lista de unidades inválida.';
    return [];
  }
  const unicos = [...new Set(ids)];
  if (perfil === PERFIS.PROFISSIONAL && unicos.length === 0) campos.unidadeIds = 'Profissional de unidade precisa estar vinculado a ao menos uma unidade.';
  return unicos;
}

function lancarSeInvalido(campos) {
  if (Object.keys(campos).length) throw new ValidationError('Dados inválidos.', campos);
}

function createUsuarioService({ usuarioRepository, passwordHasher = hashPassword }) {
  async function obterOuFalhar(id) {
    const usuario = await usuarioRepository.findById(id);
    if (!usuario) throw new NotFoundError('Usuário não encontrado.');
    return usuario;
  }

  // Garante que o sistema nunca fique sem administrador ativo.
  async function garantirOutroAdminAtivo(id) {
    if ((await usuarioRepository.countActiveAdministrators(id)) === 0) {
      throw new ConflictError('É necessário manter ao menos um administrador ativo.');
    }
  }

  return {
    async criar({ nome, email, senha, perfil, unidadeIds }) {
      const campos = {};
      const nomeValido = validarNome(nome, campos);
      const emailValido = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (emailValido.length > 254 || !emailPattern.test(emailValido)) campos.email = 'E-mail inválido.';
      if (typeof senha !== 'string' || senha.length < 12 || Buffer.byteLength(senha, 'utf8') > 72) campos.senha = 'A senha deve ter de 12 caracteres até 72 bytes.';
      validarPerfil(perfil, campos);
      const unidades = validarUnidadeIds(unidadeIds, perfil, campos);
      lancarSeInvalido(campos);

      const senhaHash = await passwordHasher(senha);
      const usuario = await usuarioRepository.create({ nome: nomeValido, email: emailValido, senhaHash, perfil, unidadeIds: unidades });
      return toAdminUser(usuario);
    },

    async listar(filtros = {}) {
      return (await usuarioRepository.listar(filtros)).map(toAdminUser);
    },

    async obter(id) {
      return toAdminUser(await obterOuFalhar(id));
    },

    async atualizar(id, { nome, perfil, unidadeIds }, atorId) {
      const antes = await obterOuFalhar(id);
      const campos = {};
      const nomeValido = nome === undefined ? antes.nome : validarNome(nome, campos);
      const perfilFinal = perfil === undefined ? antes.perfil : validarPerfil(perfil, campos);
      const unidadesFinais = unidadeIds === undefined ? antes.unidades.map((u) => u.id) : validarUnidadeIds(unidadeIds, perfilFinal, campos);
      if (unidadeIds === undefined && perfilFinal === PERFIS.PROFISSIONAL && unidadesFinais.length === 0) campos.unidadeIds = 'Profissional de unidade precisa estar vinculado a ao menos uma unidade.';
      lancarSeInvalido(campos);

      if (perfilFinal !== antes.perfil) {
        if (id === atorId) throw new ConflictError('Você não pode alterar o seu próprio perfil.');
        if (antes.perfil === PERFIS.ADMINISTRADOR && antes.ativo) await garantirOutroAdminAtivo(id);
      }

      const { usuario, vinculos } = await usuarioRepository.update(id, { nome: nomeValido, perfil: perfilFinal, unidadeIds: unidadesFinais });
      const mudancas = {};
      if (nomeValido !== antes.nome) mudancas.nome = { de: antes.nome, para: nomeValido };
      if (perfilFinal !== antes.perfil) mudancas.perfil = { de: antes.perfil, para: perfilFinal };
      return { usuario: toAdminUser(usuario), mudancas, unidadesAdicionadas: vinculos.adicionadas, unidadesRemovidas: vinculos.removidas };
    },

    async alterarStatus(id, ativo, atorId) {
      if (typeof ativo !== 'boolean') throw new ValidationError('Dados inválidos.', { ativo: 'Informe true ou false.' });
      const atual = await obterOuFalhar(id);
      if (atual.ativo === ativo) return { usuario: toAdminUser(atual), alterado: false };
      if (!ativo) {
        if (id === atorId) throw new ConflictError('Você não pode desativar a própria conta.');
        if (atual.perfil === PERFIS.ADMINISTRADOR) await garantirOutroAdminAtivo(id);
      }
      return { usuario: toAdminUser(await usuarioRepository.setActive(id, ativo)), alterado: true };
    },
  };
}

module.exports = { createUsuarioService };
