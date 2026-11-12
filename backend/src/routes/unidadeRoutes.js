const express = require('express');
const { authorize, authorizeUnit } = require('../middlewares/authorize');
const { PERFIS } = require('../config/permissoes');

function createUnidadeRoutes({ unidadeController, authenticate }) {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', unidadeController.listar);
  router.post('/', authorize(PERFIS.ADMINISTRADOR), unidadeController.criar);
  router.get('/:unidadeId', authorizeUnit(), unidadeController.obter);
  router.patch('/:unidadeId/status', authorize(PERFIS.ADMINISTRADOR), unidadeController.alterarStatus);
  router.patch('/:unidadeId', authorize(PERFIS.ADMINISTRADOR), unidadeController.atualizar);
  return router;
}
module.exports = { createUnidadeRoutes };
