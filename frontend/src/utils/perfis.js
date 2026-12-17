export const PERFIS = {
  ADMINISTRADOR: 'ADMINISTRADOR',
  VIGILANCIA: 'VIGILANCIA_EPIDEMIOLOGICA',
  PROFISSIONAL: 'PROFISSIONAL_UNIDADE',
}

export const PERFIL_LABEL = {
  ADMINISTRADOR: 'Administrador',
  VIGILANCIA_EPIDEMIOLOGICA: 'Vigilância Epidemiológica',
  PROFISSIONAL_UNIDADE: 'Profissional de Unidade',
}

export function podeAcessarPendencias(perfil) {
  return perfil === PERFIS.ADMINISTRADOR || perfil === PERFIS.VIGILANCIA;
}

export function podeCadastrarCasos(perfil) {
  return perfil === PERFIS.ADMINISTRADOR || perfil === PERFIS.VIGILANCIA;
}
