// src/services/hospitalService.js
// Carga los hospitales simulados y permite consultarlos.

const fs = require('fs');
const path = require('path');
const HospitalRegistry = require('../data-structures/HospitalRegistry');

const registry = new HospitalRegistry();

// Carga los archivos JSON de src/data al iniciar
function loadHospitals() {
  const dir = path.join(__dirname, '..', 'data');
  const files = ['hospitalA.json', 'hospitalB.json', 'hospitalC.json'];
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
    registry.register(JSON.parse(raw));
  }
}
loadHospitals();

// Lista sin los expedientes completos (solo resumen)
function listHospitals() {
  return registry.getAll().map((h) => ({
    id: h.id,
    nombre: h.nombre,
    totalExpedientes: h.expedientes.length,
  }));
}

function getHospital(id) {
  const hospital = registry.getById(id.toUpperCase());
  if (!hospital) {
    const err = new Error('Hospital no encontrado');
    err.status = 404;
    throw err;
  }
  return hospital;
}

// Expedientes en su formato ORIGINAL (sin normalizar)
function getRecords(id) {
  return getHospital(id).expedientes;
}

module.exports = { registry, listHospitals, getHospital, getRecords };

