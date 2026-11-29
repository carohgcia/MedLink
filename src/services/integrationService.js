// src/services/integrationService.js
// Importa expedientes, detecta coincidencias, procesa la decisión humana
// y construye el historial médico unificado.

const hospitalService = require('./hospitalService');
const patientService = require('./patientService');
const { normalizeRecord } = require('./normalizerService');
const { findMatches } = require('./matcherService');
const { normalizeText } = require('./stringUtils');
const ImportStore = require('../data-structures/ImportStore');

const store = new ImportStore();

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function getRecordId(r) {
  return r.id_expediente || r.record_id || r.folio || null;
}

// Crea un paciente nuevo a partir de un expediente normalizado
function createPatientFrom(rec) {
  const n = rec.normalized;
  return patientService.registerPatient({
    fullName: n.name,
    birthDate: n.birthDate,
    bloodType: n.bloodType || undefined,
    allergies: n.allergies || [],
  });
}

// Asocia un expediente importado a un paciente (Set evita duplicados)
function attach(rec, patient) {
  if (rec.patientId) return;
  rec.patientId = patient.id;
  rec.status = 'asignado';
  patientService.store.addRecord(patient.id, {
    recordId: rec.recordId,
    hospital: rec.hospital,
    visitDate: rec.normalized.visitDate,
    diagnosis: rec.normalized.diagnosis,
  });
}

// Un expediente sin coincidencias genera un paciente nuevo
function assignNew(rec) {
  const n = rec.normalized;
  if (!n.name || !n.birthDate) {
    rec.status = 'requiere_revision'; // faltan datos para identificar a la persona
    return;
  }
  attach(rec, createPatientFrom(rec));
}

function hasPendingMatches(recordId) {
  return store.allMatches().some(
    (m) => m.status === 'pendiente' && (m.recordA === recordId || m.recordB === recordId)
  );
}

// Compara el expediente recién importado con los ya existentes
function detectMatches(rec) {
  const all = store.allRecords().map((r) => r.normalized);
  const found = findMatches(all); // usa el índice Map por fecha de nacimiento
  const created = [];
  for (const m of found) {
    if (m.recordA !== rec.recordId && m.recordB !== rec.recordId) continue;
    const match = { ...m, id: m.id.replace('|', '_'), createdAt: new Date().toISOString() };
    if (store.addMatch(match)) created.push(match);
  }
  return created;
}

// ---------- Importar ----------
async function importRecord(hospitalId, recordId) {
  const hospital = hospitalService.getHospital(hospitalId);
  const raw = hospital.expedientes.find((r) => getRecordId(r) === recordId);
  if (!raw) throw httpError(404, 'Expediente no encontrado');
  if (store.hasRecord(recordId)) throw httpError(409, 'Ese expediente ya fue importado');

  // La IA normaliza; el original se conserva intacto
  const normalized = await normalizeRecord(raw, hospital.nombre, recordId);

  const rec = {
    recordId,
    hospitalId: hospital.id,
    hospital: hospital.nombre,
    original: raw,
    normalized,
    importedAt: new Date().toISOString(),
    patientId: null,
    status: 'pendiente_coincidencia',
  };
  store.addRecord(rec);

  const newMatches = detectMatches(rec);
  if (newMatches.length === 0) assignNew(rec);

  return { record: rec, newMatches };
}

// ---------- Confirmación humana ----------
function resolveMatch(matchId, decision) {
  const m = store.getMatch(matchId);
  if (!m) throw httpError(404, 'Coincidencia no encontrada');
  if (m.status !== 'pendiente') throw httpError(409, 'Esa coincidencia ya fue resuelta');

  const a = store.getRecord(m.recordA);
  const b = store.getRecord(m.recordB);

  if (decision === 'rechazar') {
    m.status = 'rechazada';
    m.resolvedAt = new Date().toISOString();
    // Si un expediente quedó sin ninguna coincidencia pendiente, se vuelve paciente propio
    for (const r of [a, b]) {
      if (!r.patientId && !hasPendingMatches(r.recordId)) assignNew(r);
    }
    return m;
  }

  // Confirmar
  if (a.patientId && b.patientId && a.patientId !== b.patientId) {
    throw httpError(409, 'Los expedientes pertenecen a pacientes distintos; se requiere fusión manual');
  }
  let patient;
  const existingId = a.patientId || b.patientId;
  if (existingId) {
    patient = patientService.getPatient(existingId);
  } else {
    const base = [a, b].find((r) => r.normalized.name && r.normalized.birthDate);
    if (!base) throw httpError(422, 'Faltan datos para crear el paciente');
    patient = createPatientFrom(base);
  }
  attach(a, patient);
  attach(b, patient);

  m.status = 'confirmada';
  m.resolvedAt = new Date().toISOString();

  // Coincidencias que ya quedaron resueltas por transitividad
  for (const other of store.allMatches()) {
    if (other.status !== 'pendiente') continue;
    const x = store.getRecord(other.recordA);
    const y = store.getRecord(other.recordB);
    if (x.patientId && x.patientId === y.patientId) {
      other.status = 'redundante';
      other.resolvedAt = new Date().toISOString();
    }
  }
  return m;
}

// ---------- Historial unificado ----------
// Agrupa valores iguales (sin acentos ni mayúsculas) y recuerda su procedencia
function groupBySource(items) {
  const map = new Map(); // Map<claveNormalizada, { value, sources:Set }>
  for (const { value, source } of items) {
    if (!value) continue;
    const key = normalizeText(value);
    if (!map.has(key)) map.set(key, { value, sources: new Set() });
    map.get(key).sources.add(source);
  }
  return Array.from(map.values()).map((g) => ({ value: g.value, sources: Array.from(g.sources) }));
}

function getUnifiedProfile(patientId) {
  const patient = patientService.getPatient(patientId);
  const recs = store.allRecords().filter((r) => r.patientId === patientId);

  // Línea de tiempo cronológica (fechas nulas al final)
  const timeline = recs
    .map((r) => ({
      recordId: r.recordId,
      hospital: r.hospital,
      visitDate: r.normalized.visitDate,
      diagnosis: r.normalized.diagnosis,
      allergies: r.normalized.allergies,
      bloodType: r.normalized.bloodType,
      normalizedFields: r.normalized.normalizedFields,
      missingFields: r.normalized.missingFields,
      needsReview: r.normalized.needsReview,
      original: r.original, // dato original intacto
    }))
    .sort((x, y) => {
      if (!x.visitDate && !y.visitDate) return 0;
      if (!x.visitDate) return 1;
      if (!y.visitDate) return -1;
      return x.visitDate.localeCompare(y.visitDate);
    });

  const allergies = groupBySource(
    recs.flatMap((r) => (r.normalized.allergies || []).map((value) => ({ value, source: r.hospital })))
  );
  const diagnoses = groupBySource(recs.map((r) => ({ value: r.normalized.diagnosis, source: r.hospital })));
  const bloodTypes = groupBySource(recs.map((r) => ({ value: r.normalized.bloodType, source: r.hospital })));
  const birthDates = groupBySource(recs.map((r) => ({ value: r.normalized.birthDate, source: r.hospital })));

  // Contradicciones: se muestran, nunca se eliminan
  const conflicts = [];
  if (bloodTypes.length > 1) conflicts.push({ field: 'bloodType', values: bloodTypes });
  if (birthDates.length > 1) conflicts.push({ field: 'birthDate', values: birthDates });

  return {
    patient: { id: patient.id, fullName: patient.fullName, birthDate: patient.birthDate, sex: patient.sex },
    hospitals: Array.from(new Set(recs.map((r) => r.hospital))),
    totalRecords: recs.length,
    timeline,
    allergies,
    diagnoses,
    bloodTypes,
    conflicts,
  };
}

function listMatches(status) {
  const all = store.allMatches();
  return status ? all.filter((m) => m.status === status) : all;
}

function listRecords() {
  return store.allRecords().map((r) => ({
    recordId: r.recordId,
    hospital: r.hospital,
    status: r.status,
    patientId: r.patientId,
    importedAt: r.importedAt,
  }));
}

// Contadores para el dashboard
function getSummary() {
  return {
    patients: patientService.store.count(),
    hospitals: hospitalService.registry.count(),
    importedRecords: store.records.size,
    normalizedRecords: store.allRecords().filter((r) => r.normalized.normalizedFields.length > 0).length,
    pendingMatches: store.allMatches().filter((m) => m.status === 'pendiente').length,
  };
}

module.exports = { importRecord, resolveMatch, getUnifiedProfile, listMatches, listRecords, getSummary };
