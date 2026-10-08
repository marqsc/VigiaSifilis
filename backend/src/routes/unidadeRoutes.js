const express = require('express');
const { authorizeUnit } = require('../middlewares/authorize');

function createUnidadeRoutes({ unidadeController, authenticate }) {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', unidadeController.listar);
  router.get('/:unidadeId', authorizeUnit(), unidadeController.obter);
  return router;
}
module.exports = { createUnidadeRoutes };
