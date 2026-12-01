// src/routes/integration.js
const express = require('express');
const service = require('../services/integrationService');

const router = express.Router();

// POST /api/integracion/importar  { hospitalId, recordId }
router.post('/importar', async (req, res, next) => {
  try {
    const { hospitalId, recordId } = req.body;
    if (!hospitalId || !recordId) {
      const err = new Error('hospitalId y recordId son obligatorios');
      err.status = 400;
      throw err;
    }
    res.status(201).json(await service.importRecord(hospitalId, recordId));
  } catch (err) {
    next(err);
  }
});

// GET /api/integracion/expedientes
router.get('/expedientes', (req, res) => res.json(service.listRecords()));

// GET /api/integracion/expedientes/:id  (original + normalizado)
router.get('/expedientes/:id', (req, res, next) => {
  try {
    res.json(service.getRecordDetail(req.params.id));
  } catch (err) {
    next(err);
  }
});

// GET /api/integracion/coincidencias?estado=pendiente
router.get('/coincidencias', (req, res) => res.json(service.listMatches(req.query.estado)));

// POST /api/integracion/coincidencias/:id/confirmar
router.post('/coincidencias/:id/confirmar', (req, res, next) => {
  try {
    res.json(service.resolveMatch(req.params.id, 'confirmar'));
  } catch (err) {
    next(err);
  }
});

// POST /api/integracion/coincidencias/:id/rechazar
router.post('/coincidencias/:id/rechazar', (req, res, next) => {
  try {
    res.json(service.resolveMatch(req.params.id, 'rechazar'));
  } catch (err) {
    next(err);
  }
});

// GET /api/integracion/historial/:patientId
router.get('/historial/:patientId', (req, res, next) => {
  try {
    res.json(service.getUnifiedProfile(req.params.patientId));
  } catch (err) {
    next(err);
  }
});

// GET /api/integracion/resumen
router.get('/resumen', (req, res) => res.json(service.getSummary()));

module.exports = router;
