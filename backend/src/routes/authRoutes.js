const express = require('express');
function createAuthRoutes({ authController, authenticate }) {
  const router = express.Router();
  router.post('/login', authController.login);
  router.get('/me', authenticate, authController.me);
  router.post('/logout', authenticate, authController.logout);
  return router;
}
module.exports = { createAuthRoutes };
