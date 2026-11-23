const express = require('express');
const { createAuthorizePendencias } = require('../middlewares/authorizePendencias');

function createPendenciaRoutes({ pendenciaController, authenticate, auditoriaService }) {
  const router = express.Router();
  router.use(authenticate, createAuthorizePendencias(auditoriaService));
  router.get('/', pendenciaController.listarFila);
  return router;
}

module.exports = { createPendenciaRoutes };
