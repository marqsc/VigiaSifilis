const express = require('express');
const { health } = require('../controllers/healthController');

function createHealthRoutes() {
  const router = express.Router();
  router.get('/health', health);
  return router;
}

module.exports = { createHealthRoutes };
