// src/routes/assistant.js
const express = require('express');
const service = require('../services/assistantService');

const router = express.Router();

// POST /api/asistente/:patientId/preguntar   { "pregunta": "..." }
router.post('/:patientId/preguntar', async (req, res, next) => {
  try {
    res.json(await service.ask(req.params.patientId, req.body.pregunta));
  } catch (err) {
    next(err);
  }
});

// GET /api/asistente/:patientId/resumen
router.get('/:patientId/resumen', async (req, res, next) => {
  try {
    res.json(await service.summarize(req.params.patientId));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
