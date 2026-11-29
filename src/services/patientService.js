// src/services/patientService.js
// Lógica de negocio de pacientes: validación y operaciones sobre el store.

const PatientStore = require('../data-structures/PatientStore');
const db = require('../db/database');

// Una única instancia compartida por toda la aplicación
const store = new PatientStore();

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Valida los datos de un paciente. Devuelve un arreglo de errores.
function validate(data) {
  const errors = [];

  if (!data.fullName || typeof data.fullName !== 'string' || !data.fullName.trim()) {
    errors.push('fullName es obligatorio');
  }

  if (!data.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(data.birthDate)) {
    errors.push('birthDate es obligatorio con formato YYYY-MM-DD');
  } else if (isNaN(new Date(data.birthDate).getTime())) {
    errors.push('birthDate no es una fecha válida');
  }

  if (data.bloodType && !BLOOD_TYPES.includes(data.bloodType)) {
    errors.push('bloodType debe ser uno de: ' + BLOOD_TYPES.join(', '));
  }

  if (data.allergies && !Array.isArray(data.allergies)) {
    errors.push('allergies debe ser un arreglo');
  }

  return errors;
}

function registerPatient(data) {
  const errors = validate(data);
  if (errors.length > 0) {
    const err = new Error('Datos inválidos');
    err.status = 400;
    err.details = errors;
    throw err;
  }
    const patient = store.add({
    ...data,
    fullName: data.fullName.trim(),
  });
  db.savePatient(patient);
  return patient;
}

function getPatient(id) {
  const patient = store.getById(id);
  if (!patient) {
    const err = new Error('Paciente no encontrado');
    err.status = 404;
    throw err;
  }
  return patient;
}

function listPatients() {
  return store.getAll();
}

// Búsqueda por nombre (parcial, sin distinguir mayúsculas). O(n)
function searchByName(text) {
  const q = text.trim().toLowerCase();
  return store.getAll().filter((p) => p.fullName.toLowerCase().includes(q));
}

module.exports = { store, registerPatient, getPatient, listPatients, searchByName };