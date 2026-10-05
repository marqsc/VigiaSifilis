// Política de acesso por papel e unidade, concentrada em um único lugar.
// ATENÇÃO: a matriz formal de permissões (US03) ainda não foi aprovada pela Vigilância.
// A regra abaixo é uma ASSUNÇÃO e deve ser revisada: Administrador e Vigilância enxergam
// toda a rede; Profissional de Unidade enxerga apenas as unidades às quais está vinculado.
const PERFIS = {
  ADMINISTRADOR: 'ADMINISTRADOR',
  VIGILANCIA: 'VIGILANCIA_EPIDEMIOLOGICA',
  PROFISSIONAL: 'PROFISSIONAL_UNIDADE',
};
const PERFIS_VALIDOS = Object.values(PERFIS);
const PERFIS_COM_ACESSO_A_REDE = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA];

// null = sem restrição de unidade; array = somente essas unidades.
function unidadesPermitidas(auth) {
  if (!auth) return [];
  return PERFIS_COM_ACESSO_A_REDE.includes(auth.perfil) ? null : (auth.unidadeIds || []);
}

function podeAcessarUnidade(auth, unidadeId) {
  const permitidas = unidadesPermitidas(auth);
  return permitidas === null || permitidas.includes(Number(unidadeId));
}

module.exports = { PERFIS, PERFIS_VALIDOS, unidadesPermitidas, podeAcessarUnidade };
