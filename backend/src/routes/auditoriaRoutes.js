const express = require('express');
const { authorize } = require('../middlewares/authorize');

function createAuditoriaRoutes({ auditoriaController, authenticate }) {
  const router = express.Router();

  router.get(
    '/',
    authenticate,
    authorize('Administrador', 'Vigilância Epidemiológica'),
    auditoriaController.listar
  );

  return router;
}

module.exports = { createAuditoriaRoutes };