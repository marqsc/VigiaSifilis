const express = require('express');
const { authorize } = require('../middlewares/authorize');
const { PERFIS } = require('../config/permissoes');

// Toda a administração de usuários é exclusiva do perfil Administrador.
function createUsuarioRoutes({ usuarioController, authenticate }) {
  const router = express.Router();
  router.use(authenticate, authorize(PERFIS.ADMINISTRADOR));
  router.get('/', usuarioController.listar);
  router.post('/', usuarioController.criar);
  router.get('/:id', usuarioController.obter);
  router.patch('/:id', usuarioController.atualizar);
  router.patch('/:id/status', usuarioController.alterarStatus);
  return router;
}
module.exports = { createUsuarioRoutes };
