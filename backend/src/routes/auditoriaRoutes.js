const express = require('express');
const { authorize } = require('../middlewares/authorize');
const { PERFIS } = require('../config/permissoes');

function createAuditoriaRoutes({ auditoriaController, authenticate }) {
  const router = express.Router();

  router.get(
    '/',
    authenticate,
    authorize(PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA),
    auditoriaController.listar
  );

  return router;
}

module.exports = { createAuditoriaRoutes };
