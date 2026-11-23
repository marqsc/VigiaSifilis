const { ValidationError } = require('../errors');

function parseId(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value) || /^0+$/.test(value)) {
    throw new ValidationError('Identificador de pendência inválido.');
  }
  return Number(value);
}

function createPendenciaController(pendenciaService) {
  return {
    async criar(request, response) {
      const pendencia = await pendenciaService.criar(
        request.params.codigo.toUpperCase(), request.body, request.auth.userId, request,
      );
      return response.status(201).json({ pendencia });
    },
    async listarPorCaso(request, response) {
      const pendencias = await pendenciaService.listarPorCaso(
        request.params.codigo.toUpperCase(), request.query, request.auth.userId, request,
      );
      return response.status(200).json({ pendencias });
    },
    async listarFila(request, response) {
      const pendencias = await pendenciaService.listarFila(
        request.query, request.auth.userId, request,
      );
      return response.status(200).json({ pendencias });
    },
    async resolver(request, response) {
      const pendencia = await pendenciaService.resolver(
        request.params.codigo.toUpperCase(),
        parseId(request.params.pendenciaId),
        request.body,
        request.auth.userId,
        request,
      );
      return response.status(200).json({ pendencia });
    },
  };
}

module.exports = { createPendenciaController, parseId };
