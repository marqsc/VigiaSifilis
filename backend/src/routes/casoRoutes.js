const express = require('express');
const { authorize } = require('../middlewares/authorize');

const CASE_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA', 'PROFISSIONAL_UNIDADE'];

function createCasoRoutes({ casoController, authenticate }) {
  const router = express.Router();
  router.use(authenticate, authorize(...CASE_PROFILES));
  router.get('/', casoController.listar);
  router.post('/', casoController.cadastrar);
  router.get('/:codigo', casoController.consultar);
  router.patch('/:codigo', casoController.atualizar);
  router.put('/:codigo', casoController.atualizar);
  router.post('/:codigo/doses', casoController.registrarDose);
  router.post('/:codigo/busca-ativa', casoController.registrarBuscaAtiva);
  router.put('/:codigo/seguimento', casoController.salvarSeguimento);
  return router;
}

module.exports = { createCasoRoutes, CASE_PROFILES };
