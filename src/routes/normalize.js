// src/routes/normalize.js
const express = require('express');
const hospitalService = require('../services/hospitalService');
const { normalizeRecord } = require('../services/normalizerService');

const router = express.Router();

function getRecordId(record) {
  return record.id_expediente || record.record_id || record.folio || null;
}

// POST /api/normalizar  body: { "hospitalId": "B", "recordId": "B-001" }
router.post('/', async (req, res, next) => {
  try {
    const { hospitalId, recordId } = req.body;
    if (!hospitalId || !recordId) {
      const err = new Error('hospitalId y recordId son obligatorios');
      err.status = 400;
      throw err;
    }
    const hospital = hospitalService.getHospital(hospitalId);
    const raw = hospital.expedientes.find((r) => getRecordId(r) === recordId);
    if (!raw) {
      const err = new Error('Expediente no encontrado');
      err.status = 404;
      throw err;
    }
    const normalized = await normalizeRecord(raw, hospital.nombre, recordId);
    res.json({ original: raw, normalized });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

