// src/routes/hospitals.js
const express = require('express');
const service = require('../services/hospitalService');

const router = express.Router();

// GET /api/hospitales
router.get('/', (req, res) => {
  res.json(service.listHospitals());
});

// GET /api/hospitales/:id/expedientes
router.get('/:id/expedientes', (req, res, next) => {
  try {
    res.json(service.getRecords(req.params.id));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

