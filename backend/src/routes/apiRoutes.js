const express = require('express');
const { createAuthRoutes } = require('./authRoutes');
const { createAuthController } = require('../controllers/authController');
const { createAuthenticate } = require('../middlewares/authenticate');

function createApiRoutes({ authService, jwtSecret }) {
  const router = express.Router();
  router.use('/auth', createAuthRoutes({ authController: createAuthController(authService), authenticate: createAuthenticate({ jwtSecret }) }));
  return router;
}

module.exports = { createApiRoutes };
