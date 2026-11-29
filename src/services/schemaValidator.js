// src/services/schemaValidator.js
// Valida que lo que devuelve la IA cumpla el esquema universal.

const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(str) {
  if (!DATE_RE.test(str)) return false;
  const d = new Date(str);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

function validateNormalized(n) {
  const errors = [];

  if (!n || typeof n !== 'object') {
    return { valid: false, errors: ['La respuesta no es un objeto'] };
  }
  if (n.name !== null && typeof n.name !== 'string') errors.push('name debe ser texto o null');
  if (n.birthDate !== null && !isValidDate(n.birthDate)) errors.push('birthDate debe ser YYYY-MM-DD o null');
  if (n.visitDate !== null && !isValidDate(n.visitDate)) errors.push('visitDate debe ser YYYY-MM-DD o null');
  if (n.bloodType !== null && !BLOOD_TYPES.includes(n.bloodType)) errors.push('bloodType inválido');
  if (!Array.isArray(n.allergies) || n.allergies.some((a) => typeof a !== 'string')) {
    errors.push('allergies debe ser un arreglo de textos');
  }
  if (n.diagnosis !== null && typeof n.diagnosis !== 'string') errors.push('diagnosis debe ser texto o null');
  if (!Array.isArray(n.missingFields)) errors.push('missingFields debe ser un arreglo');
  if (typeof n.needsReview !== 'boolean') errors.push('needsReview debe ser booleano');
  if (!Array.isArray(n.reviewReasons)) errors.push('reviewReasons debe ser un arreglo');
  if (!Array.isArray(n.normalizedFields)) errors.push('normalizedFields debe ser un arreglo');

  return { valid: errors.length === 0, errors };
}

module.exports = { validateNormalized, BLOOD_TYPES };

