// src/services/normalizerService.js
// Normaliza expedientes de cualquier hospital al esquema universal.
// Usa caché en SQLite: cada expediente se normaliza con la IA una sola vez.

const crypto = require('crypto');
const { askAI } = require('./aiClient');
const { validateNormalized } = require('./schemaValidator');
const db = require('../db/database');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SYSTEM_PROMPT = `Eres un componente de normalización de expedientes médicos FICTICIOS para un prototipo académico.
Recibes un expediente JSON de un hospital y lo conviertes al esquema universal.

REGLAS ESTRICTAS:
- Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional ni bloques de código.
- NO inventes datos. Si un dato no existe en el expediente, usa null (o [] para allergies) y agrégalo a "missingFields".
- NO realices diagnósticos ni interpretes clínicamente. Solo traduce y estandariza los términos tal cual.
- Fechas: formato YYYY-MM-DD. Las fechas con diagonales (ej. 05/07/2024) son DD/MM/AAAA. Si una fecha es ambigua o no se puede interpretar con certeza, usa null y márcala en "reviewReasons".
- Tipo de sangre: solo uno de A+, A-, B+, B-, AB+, AB-, O+, O-. ("O positivo" -> "O+").
- Idioma: normaliza alergias y diagnóstico al ESPAÑOL, sin alterar su significado (Penicillin -> Penicilina, Hypertension -> Hipertensión, "Presión arterial alta" -> "Hipertensión").
- Nombres: conserva el nombre, solo corrige mayúsculas y acentos evidentes.
- "normalizedFields": lista de campos cuyo valor cambiaste respecto al original (formato, idioma o equivalencia).
- "needsReview": true si hay ambigüedad o un término médico que no puedas equiparar con certeza.

ESQUEMA DE SALIDA:
{
  "name": string|null,
  "birthDate": "YYYY-MM-DD"|null,
  "bloodType": string|null,
  "allergies": string[],
  "diagnosis": string|null,
  "visitDate": "YYYY-MM-DD"|null,
  "missingFields": string[],
  "needsReview": boolean,
  "reviewReasons": string[],
  "normalizedFields": string[]
}`;

function extractJSON(text) {
  const cleaned = text.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

// Clave de caché: si cambia el contenido del expediente, cambia la clave
function cacheKey(rawRecord, hospitalName, sourceRecordId) {
  const content = `${hospitalName}|${sourceRecordId}|${JSON.stringify(rawRecord)}`;
  return crypto.createHash('sha256').update(content).digest('hex');
}

async function normalizeRecord(rawRecord, hospitalName, sourceRecordId) {
  // 1. ¿Ya se normalizó antes? Se usa la caché y no se llama a la IA
  const key = cacheKey(rawRecord, hospitalName, sourceRecordId);
  const cached = db.getCached(key);
  if (cached) return cached;

  // 2. Llamada a la IA con reintentos y espera creciente
  const userMessage = `Hospital de origen: ${hospitalName}\nExpediente original:\n${JSON.stringify(rawRecord, null, 2)}`;
  let lastErrors = [];

  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const text = await askAI(SYSTEM_PROMPT, userMessage);
      const normalized = extractJSON(text);
      const { valid, errors } = validateNormalized(normalized);

      if (valid) {
        // Estos campos los agrega el sistema, no la IA
        const result = { ...normalized, source: hospitalName, sourceRecordId };
        db.setCached(key, result); // solo se cachean respuestas VÁLIDAS
        return result;
      }
      lastErrors = errors;
    } catch (err) {
      lastErrors = [err.message];
    }
    if (attempt < 4) await sleep(attempt * 2000);
  }

  const error = new Error('La IA no devolvió una respuesta válida');
  error.status = 502;
  error.details = lastErrors;
  throw error;
}

module.exports = { normalizeRecord };
