// src/routes/patients.js
const express = require('express');
const service = require('../services/patientService');

const router = express.Router();

// Convierte un paciente a JSON (un Set no se puede serializar directamente)
function toJSON(p) {
  return {
    id: p.id,
    fullName: p.fullName,
    birthDate: p.birthDate,
    sex: p.sex,
    bloodType: p.bloodType,
    allergies: p.allergies,
    records: p.records,
  };
}

// GET /api/pacientes?buscar=juan  -> lista o busca por nombre
router.get('/', (req, res) => {
  const list = req.query.buscar
    ? service.searchByName(req.query.buscar)
    : service.listPatients();
  res.json(list.map(toJSON));
});

// GET /api/pacientes/:id -> un paciente por ID
router.get('/:id', (req, res, next) => {
  try {
    res.json(toJSON(service.getPatient(req.params.id)));
  } catch (err) {
    next(err);
  }
});

// POST /api/pacientes -> registrar paciente
router.post('/', (req, res, next) => {
  try {
    const patient = service.registerPatient(req.body);
    res.status(201).json(toJSON(patient));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
