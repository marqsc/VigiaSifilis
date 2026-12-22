const express = require('express');
const { authorize } = require('../middlewares/authorize');
const { createAuthorizePendencias } = require('../middlewares/authorizePendencias');
const { authorizePosPartoWrite } = require('../middlewares/authorizePosParto');
const { createAuthorizeFichaMaterna } = require('../middlewares/authorizeFichaMaterna');

const CASE_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA', 'PROFISSIONAL_UNIDADE'];
const CASE_CREATE_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA'];
// Contrato SCRUM-50 §5: PROFISSIONAL_UNIDADE não tem permissão de escrita no módulo de doses.
const DOSE_WRITE_PROFILES = ['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA'];

function createCasoRoutes({ casoController, authenticate, pendenciaController, posPartoController, auditoriaService }) {
  const router = express.Router();
  const authorizeFichaMaterna = createAuthorizeFichaMaterna(auditoriaService);
  if (pendenciaController) {
    const authorizePendencias = createAuthorizePendencias(auditoriaService);
    router.get('/:codigo/pendencias', authenticate, authorizePendencias, pendenciaController.listarPorCaso);
    router.post('/:codigo/pendencias', authenticate, authorizePendencias, pendenciaController.criar);
    router.patch('/:codigo/pendencias/:pendenciaId/resolver', authenticate, authorizePendencias, pendenciaController.resolver);
  }
  if (posPartoController) {
    router.get('/:codigo/pos-parto', authenticate, authorize(...CASE_PROFILES), posPartoController.consultar);
    router.post('/:codigo/pos-parto', authenticate, authorizePosPartoWrite, posPartoController.criar);
    router.patch('/:codigo/pos-parto/situacao', authenticate, authorizePosPartoWrite, posPartoController.alterarSituacao);
  }
  router.get('/:codigo/ficha-materna', authenticate, authorizeFichaMaterna, casoController.consultarFichaMaterna);
  router.patch('/:codigo/ficha-materna', authenticate, authorizeFichaMaterna, casoController.atualizarFichaMaterna);
  router.use(authenticate, authorize(...CASE_PROFILES));
  router.get('/', casoController.listar);
  router.post('/', authorize(...CASE_CREATE_PROFILES), casoController.cadastrar);
  router.get('/:codigo', casoController.consultar);
  router.patch('/:codigo', casoController.atualizar);
  router.put('/:codigo', casoController.atualizar);
  router.get('/:codigo/doses', casoController.listarDoses);
  router.post('/:codigo/doses', authorize(...DOSE_WRITE_PROFILES), casoController.registrarDose);
  router.post('/:codigo/busca-ativa', casoController.registrarBuscaAtiva);
  router.put('/:codigo/seguimento', casoController.salvarSeguimento);
  return router;
}

module.exports = { createCasoRoutes, CASE_PROFILES, CASE_CREATE_PROFILES, DOSE_WRITE_PROFILES };
