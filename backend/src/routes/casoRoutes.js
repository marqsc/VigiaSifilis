const express = require('express');
const { authorize } = require('../middlewares/authorize');
const { createAuthorizePendencias } = require('../middlewares/authorizePendencias');

const CASE_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA', 'PROFISSIONAL_UNIDADE'];
// Contrato SCRUM-50 §5: PROFISSIONAL_UNIDADE não tem permissão de escrita no módulo de doses.
const DOSE_WRITE_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA'];

function createCasoRoutes({ casoController, authenticate, pendenciaController, auditoriaService }) {
  const router = express.Router();
  if (pendenciaController) {
    const authorizePendencias = createAuthorizePendencias(auditoriaService);
    router.get('/:codigo/pendencias', authenticate, authorizePendencias, pendenciaController.listarPorCaso);
    router.post('/:codigo/pendencias', authenticate, authorizePendencias, pendenciaController.criar);
    router.patch('/:codigo/pendencias/:pendenciaId/resolver', authenticate, authorizePendencias, pendenciaController.resolver);
  }
  router.use(authenticate, authorize(...CASE_PROFILES));
  router.get('/', casoController.listar);
  router.post('/', casoController.cadastrar);
  router.get('/:codigo', casoController.consultar);
  router.get('/:codigo/ficha-materna', casoController.consultarFichaMaterna);
  router.patch('/:codigo/ficha-materna', casoController.atualizarFichaMaterna);
  router.patch('/:codigo', casoController.atualizar);
  router.put('/:codigo', casoController.atualizar);
  router.get('/:codigo/doses', casoController.listarDoses);
  router.post('/:codigo/doses', authorize(...DOSE_WRITE_PROFILES), casoController.registrarDose);
  router.post('/:codigo/busca-ativa', casoController.registrarBuscaAtiva);
  router.put('/:codigo/seguimento', casoController.salvarSeguimento);
  return router;
}

module.exports = { createCasoRoutes, CASE_PROFILES, DOSE_WRITE_PROFILES };
