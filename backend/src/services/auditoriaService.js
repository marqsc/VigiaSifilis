const EVENTOS = {
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILURE: 'LOGIN_FAILURE',
  LOGOUT: 'LOGOUT',
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  USER_ACTIVATED: 'USER_ACTIVATED',
  USER_DEACTIVATED: 'USER_DEACTIVATED',
  USER_UNIT_LINKED: 'USER_UNIT_LINKED',
  USER_UNIT_UNLINKED: 'USER_UNIT_UNLINKED',
  UNIT_CREATED: 'UNIT_CREATED',
  UNIT_UPDATED: 'UNIT_UPDATED',
  UNIT_ACTIVATED: 'UNIT_ACTIVATED',
  UNIT_DEACTIVATED: 'UNIT_DEACTIVATED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  DOSE_REGISTRADA: 'DOSE_REGISTRADA',
  FICHA_MATERNA_ATUALIZADA: 'FICHA_MATERNA_ATUALIZADA',
  PENDENCIA_CRIADA: 'PENDENCIA_CRIADA',
  PENDENCIA_RESOLVIDA: 'PENDENCIA_RESOLVIDA',
  POS_PARTO_CRIADO: 'POS_PARTO_CRIADO',
  POS_PARTO_SITUACAO_ALTERADA: 'POS_PARTO_SITUACAO_ALTERADA',
  POS_PARTO_REABERTO: 'POS_PARTO_REABERTO',
};

function createAuditoriaService({ auditoriaRepository }) {
  async function registrarEvento({
    usuarioId,
    entidade,
    entidadeId,
    acao,
    detalhes,
    request,
  }) {
    if (!Object.values(EVENTOS).includes(acao)) {
      console.warn(
        '[auditoria] tentativa de registrar evento não catalogado'
      );
      return;
    }

    const ipOrigem = request
      ? (
          request.get?.('x-forwarded-for') ||
          request.socket?.remoteAddress ||
          null
        )
      : null;

    try {
      await auditoriaRepository.registrar({
        usuarioId,
        entidade,
        entidadeId,
        acao,
        detalhes,
        ipOrigem,
      });
    } catch {
      console.error(
        '[auditoria] falha ao registrar evento de auditoria'
      );
    }
  }

  async function listarHistorico(filtros) {
    return auditoriaRepository.listar(filtros);
  }

  return { registrarEvento, listarHistorico };
}

module.exports = { createAuditoriaService, EVENTOS };
