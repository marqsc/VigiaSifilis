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

function createApiRoutes({ authService, jwtSecret, pool }) {
  const router = express.Router();

  const auditoriaRepository = createAuditoriaRepository(pool);
  const auditoriaService = createAuditoriaService({ auditoriaRepository });
  const auditoriaController = createAuditoriaController(auditoriaService);

  router.use(
    '/auth',
    createAuthRoutes({
      authController: createAuthController(authService, auditoriaService), // NOVO: + auditoriaService
      authenticate: createAuthenticate({ jwtSecret }),
    })
  );

  router.use(
    '/auditoria',
    createAuditoriaRoutes({
      auditoriaController,
      authenticate: createAuthenticate({ jwtSecret }),
    })
  );

  router.use(
    '/casos',
    createCasoRoutes({
      casoController: createCasoController(createCasoService({ pool })),
      authenticate: createAuthenticate({ jwtSecret }),
    })
  );

  return router;
}

module.exports = { createApiRoutes };
