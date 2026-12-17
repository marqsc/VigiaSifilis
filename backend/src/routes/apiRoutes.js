const express = require('express');
const { createAuthRoutes } = require('./authRoutes');
const { createAuthController } = require('../controllers/authController');
const { createAuthenticate } = require('../middlewares/authenticate');
const { createAuditoriaRoutes } = require('./auditoriaRoutes');
const { createAuditoriaController } = require('../controllers/auditoriaController');
const { createAuditoriaService } = require('../services/auditoriaService');
const { createAuditoriaRepository } = require('../repositories/auditoriaRepository');
const { createCasoRoutes } = require('./casoRoutes');
const { createCasoController } = require('../controllers/casoController');
const { createCasoService } = require('../services/casoService');
const { createUsuarioRoutes } = require('./usuarioRoutes');
const { createUsuarioController } = require('../controllers/usuarioController');
const { createUsuarioService } = require('../services/usuarioService');
const { createUnidadeRoutes } = require('./unidadeRoutes');
const { createUnidadeController } = require('../controllers/unidadeController');
const { createUnidadeService } = require('../services/unidadeService');
const { createPendenciaRoutes } = require('./pendenciaRoutes');
const { createPendenciaController } = require('../controllers/pendenciaController');
const { createPendenciaService } = require('../services/pendenciaService');
const { createPosPartoController } = require('../controllers/posPartoController');
const { createPosPartoService } = require('../services/posPartoService');

function createApiRoutes({ authService, jwtSecret, pool, usuarioRepository, unidadeRepository, auditoriaRepository }) {
  const router = express.Router();

  const auditoriaRepositoryResolvido = auditoriaRepository || createAuditoriaRepository(pool);
  const auditoriaService = createAuditoriaService({ auditoriaRepository: auditoriaRepositoryResolvido });
  const auditoriaController = createAuditoriaController(auditoriaService);
  const pendenciaService = createPendenciaService({ pool, auditoriaService });
  const pendenciaController = createPendenciaController(pendenciaService);
  const posPartoController = createPosPartoController(createPosPartoService({ pool, auditoriaService }));
  const authenticate = createAuthenticate({ jwtSecret, authService });

  router.use(
    '/auth',
    createAuthRoutes({
      authController: createAuthController(authService, auditoriaService), // NOVO: + auditoriaService
      authenticate,
    })
  );

  router.use(
    '/auditoria',
    createAuditoriaRoutes({
      auditoriaController,
      authenticate,
    })
  );

  router.use('/pendencias', createPendenciaRoutes({
    pendenciaController,
    authenticate,
    auditoriaService,
  }));

  router.use(
    '/casos',
    createCasoRoutes({
      casoController: createCasoController(createCasoService({ pool, auditoriaService })),
      pendenciaController,
      posPartoController,
      auditoriaService,
      authenticate,
    })
  );

  if (usuarioRepository && unidadeRepository) {
    const usuarioService = createUsuarioService({ usuarioRepository });
    const usuarioController = createUsuarioController(usuarioService, auditoriaService);
    const unidadeController = createUnidadeController(unidadeRepository, createUnidadeService(unidadeRepository));

    router.use('/usuarios', createUsuarioRoutes({ usuarioController, authenticate }));
    router.use('/unidades', createUnidadeRoutes({ unidadeController, authenticate }));
  }

  return router;
}

module.exports = { createApiRoutes };
