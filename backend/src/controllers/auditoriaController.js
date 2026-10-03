function createAuditoriaController(auditoriaService) {
  async function listar(request, response) {
    const { usuarioId, entidade, dataInicio, dataFim, pagina, tamanhoPagina } = request.query;

    try {
      const resultado = await auditoriaService.listarHistorico({
        usuarioId,
        entidade,
        dataInicio,
        dataFim,
        pagina,
        tamanhoPagina,
      });

      return response.json(resultado);
    } catch (erro) {
      console.error('[auditoriaController] erro ao listar historico', erro);
      return response.status(500).json({ erro: 'Erro ao consultar histórico de auditoria.' });
    }
  }

  return { listar };
}

module.exports = { createAuditoriaController };