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

function createApiRoutes({ authService, jwtSecret, pool, usuarioRepository, unidadeRepository, auditoriaRepository }) {
  const router = express.Router();

  const auditoriaRepositoryResolvido = auditoriaRepository || createAuditoriaRepository(pool);
  const auditoriaService = createAuditoriaService({ auditoriaRepository: auditoriaRepositoryResolvido });
  const auditoriaController = createAuditoriaController(auditoriaService);

  router.use(
    '/auth',
    createAuthRoutes({
      authController: createAuthController(authService, auditoriaService), // NOVO: + auditoriaService
      authenticate: createAuthenticate({ jwtSecret, authService }),
    })
  );

  router.use(
    '/auditoria',
    createAuditoriaRoutes({
      auditoriaController,
      authenticate: createAuthenticate({ jwtSecret, authService }),
    })
  );

  router.use(
    '/casos',
    createCasoRoutes({
      casoController: createCasoController(createCasoService({ pool, auditoriaService })),
      authenticate: createAuthenticate({ jwtSecret, authService }),
    })
  );

  if (usuarioRepository && unidadeRepository) {
    const authenticate = createAuthenticate({ jwtSecret, authService });
    const usuarioService = createUsuarioService({ usuarioRepository });
    const usuarioController = createUsuarioController(usuarioService, auditoriaService);
    const unidadeController = createUnidadeController(unidadeRepository, createUnidadeService(unidadeRepository));

    router.use('/usuarios', createUsuarioRoutes({ usuarioController, authenticate }));
    router.use('/unidades', createUnidadeRoutes({ unidadeController, authenticate }));
  }

  return router;
}

module.exports = { createApiRoutes };
