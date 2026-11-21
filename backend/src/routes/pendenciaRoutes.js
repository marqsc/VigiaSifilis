const express = require('express');
const { createAuthorizePendencias } = require('../middlewares/authorizePendencias');

function createPendenciaRoutes({ pendenciaController, authenticate, auditoriaService }) {
  const router = express.Router();
  router.use(authenticate, createAuthorizePendencias(auditoriaService));
  router.get('/', pendenciaController.listarFila);
  router.patch('/:pendenciaId/resolucao', pendenciaController.resolver);
  return router;
}

module.exports = { createPendenciaRoutes };
