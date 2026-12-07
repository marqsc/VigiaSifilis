function createPosPartoController(posPartoService) {
  return {
    async consultar(request, response) {
      const result = await posPartoService.consultar(request.params.codigo.toUpperCase());
      return response.status(200).json(result);
    },
    async criar(request, response) {
      const result = await posPartoService.criar(request.params.codigo.toUpperCase(), request.body, request.auth.userId, request);
      return response.status(201).json(result);
    },
    async alterarSituacao(request, response) {
      const result = await posPartoService.alterarSituacao(request.params.codigo.toUpperCase(), request.body, request.auth.userId, request);
      return response.status(200).json(result);
    },
  };
}
module.exports = { createPosPartoController };
