// scripts/seed-visits.js
// Agrega consultas de seguimiento para pacientes existentes.
// Clona el expediente base (y su normalización en caché) cambiando fecha y diagnóstico.
// Estas normalizaciones las hace el script, NO la IA (se marcan con seeded: true).
// Uso: node scripts/seed-visits.js   (con el servidor detenido)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../src/db/database');

// [expediente base, nuevo id, fecha de atención, diagnóstico (es), diagnóstico (en, para el hospital B)]
const VISITS = [
  // Juan Pérez (1981)
  ['A-001', 'A-024', '2023-09-27', 'Control de hipertensión arterial', 'Hypertension follow-up'],
  ['A-001', 'A-025', '2023-12-12', 'Dislipidemia', 'Dyslipidemia'],
  ['A-001', 'A-026', '2025-02-18', 'Hipertensión arterial', 'Hypertension'],
  ['B-001', 'B-024', '2024-04-22', 'Lumbalgia', 'Low back pain'],
  ['B-001', 'B-025', '2024-10-09', 'Infección respiratoria aguda', 'Acute respiratory infection'],
  ['C-001', 'C-022', '2024-12-10', 'Control de presión arterial', 'Blood pressure check'],
  // María López Hernández
  ['A-002', 'A-027', '2023-11-14', 'Asma (control)', 'Asthma follow-up'],
  ['A-002', 'A-028', '2024-09-03', 'Rinitis alérgica', 'Allergic rhinitis'],
  ['B-002', 'B-026', '2024-06-11', 'Bronquitis aguda', 'Acute bronchitis'],
  // Ana Torres (2000)
  ['A-005', 'A-029', '2024-11-19', 'Cefalea tensional', 'Tension headache'],
  ['B-003', 'B-027', '2024-12-03', 'Migraña crónica', 'Chronic migraine'],
  ['C-003', 'C-023', '2025-02-11', 'Migraña (control)', 'Migraine follow-up'],
  // Héctor Salazar
  ['A-015', 'A-030', '2023-10-24', 'Hipertensión arterial', 'Hypertension'],
  ['B-014', 'B-028', '2024-05-14', 'Control de anticoagulación', 'Anticoagulation monitoring'],
  ['C-013', 'C-024', '2025-01-22', 'Fibrilación auricular (control)', 'Atrial fibrillation follow-up'],
  // Rosa María Olvera
  ['A-023', 'A-031', '2023-08-29', 'Diabetes mellitus tipo 2', 'Type 2 diabetes mellitus'],
  ['B-021', 'B-029', '2024-02-13', 'Insuficiencia cardiaca (control)', 'Heart failure follow-up'],
  ['C-021', 'C-025', '2024-11-12', 'Hipertensión arterial', 'Hypertension'],
  // Roberto Díaz Salinas
  ['A-008', 'A-032', '2024-03-05', 'Obesidad', 'Obesity'],
  ['B-007', 'B-030', '2024-09-17', 'Hipertensión arterial', 'Hypertension'],
  ['C-006', 'C-026', '2025-01-30', 'Neuropatía diabética', 'Diabetic neuropathy'],
  // Tomás Herrera
  ['A-019', 'A-033', '2024-02-28', 'Neumonía', 'Pneumonia'],
  ['C-016', 'C-027', '2025-02-06', 'EPOC (control)', 'COPD follow-up'],
  // Elena Castillo
  ['A-011', 'A-034', '2024-03-19', 'Hipertensión arterial', 'Hypertension'],
  ['C-009', 'C-028', '2025-01-08', 'Osteoartritis (control)', 'Osteoarthritis follow-up'],
  // Sofía Martínez Ruiz
  ['A-007', 'A-035', '2024-08-21', 'Hipotiroidismo (control)', 'Hypothyroidism follow-up'],
  ['B-006', 'B-031', '2025-01-28', 'Hipotiroidismo (control)', 'Hypothyroidism follow-up'],
  // Ricardo Mendoza
  ['A-012', 'A-036', '2024-02-14', 'Hipertensión arterial', 'Hypertension'],
  ['B-011', 'B-032', '2024-09-04', 'Anemia', 'Anemia'],
];

const FILES = { A: 'hospitalA.json', B: 'hospitalB.json', C: 'hospitalC.json' };
const dir = path.join(__dirname, '..', 'src', 'data');
const data = {};
for (const h of Object.keys(FILES)) data[h] = JSON.parse(fs.readFileSync(path.join(dir, FILES[h]), 'utf-8'));

const idOf = (r) => r.id_expediente || r.record_id || r.folio;
const dmy = (iso) => iso.split('-').reverse().join('/');
// Misma fórmula que normalizerService.js
const keyOf = (raw, hospitalName, id) =>
  crypto.createHash('sha256').update(`${hospitalName}|${id}|${JSON.stringify(raw)}`).digest('hex');

let added = 0, cached = 0;
const skipped = [];

for (const [baseId, newId, date, es, en] of VISITS) {
  const h = baseId[0];
  const hosp = data[h];
  const base = hosp.expedientes.find((r) => idOf(r) === baseId);
  if (!base) { skipped.push(`${newId}: no existe ${baseId}`); continue; }
  const baseNorm = db.getCached(keyOf(base, hosp.nombre, baseId));
  if (!baseNorm) { skipped.push(`${newId}: ${baseId} aún no está normalizado (ejecuta npm run preload)`); continue; }

  const raw = { ...base };
  if (h === 'A') { raw.id_expediente = newId; raw.fecha_atencion = date; raw.diagnostico = es; }
  if (h === 'B') { raw.record_id = newId; raw.visit_date = date; raw.medical_diagnosis = en; }
  if (h === 'C') { raw.folio = newId; raw.fecha_consulta = dmy(date); raw.padecimiento = es; }

  if (!hosp.expedientes.some((r) => idOf(r) === newId)) { hosp.expedientes.push(raw); added++; }

  const normalized = { ...baseNorm, diagnosis: es, visitDate: date, sourceRecordId: newId, seeded: true };
  db.setCached(keyOf(raw, hosp.nombre, newId), normalized);
  cached++;
}

for (const h of Object.keys(FILES)) {
  fs.writeFileSync(path.join(dir, FILES[h]), JSON.stringify(data[h], null, 2), 'utf-8');
}
console.log(`Expedientes agregados: ${added} | normalizaciones en caché: ${cached}`);
if (skipped.length) { console.log('Omitidos:'); skipped.forEach((s) => console.log('  -', s)); }
