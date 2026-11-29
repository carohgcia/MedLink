// src/services/matcherService.js
// Compara expedientes normalizados y detecta posibles coincidencias.

const { similarity, normalizeText } = require('./stringUtils');

const HIGH = 85;
const MEDIUM = 50;

function scorePair(a, b) {
  let score = 0;
  const reasons = [];

  const sameBirth = a.birthDate && b.birthDate && a.birthDate === b.birthDate;
  if (sameBirth) {
    score += 40;
    reasons.push('Misma fecha de nacimiento (+40)');
  }

  const nameSim = similarity(a.name, b.name);
  const namePoints = Math.round(nameSim * 30);
  if (namePoints > 0) {
    score += namePoints;
    reasons.push(`Nombre ${Math.round(nameSim * 100)}% similar (+${namePoints})`);
  }

  if (a.bloodType && b.bloodType) {
    if (a.bloodType === b.bloodType) {
      score += 15;
      reasons.push('Mismo tipo de sangre (+15)');
    } else {
      reasons.push('Tipo de sangre distinto (+0)');
    }
  }

  const setA = new Set((a.allergies || []).map(normalizeText));
  const common = (b.allergies || []).map(normalizeText).filter((x) => setA.has(x));
  if (common.length > 0) {
    score += 15;
    reasons.push('Alergias en común (+15)');
  }

  // Regla de seguridad: sin la misma fecha de nacimiento, nunca es confiable
  let capped = false;
  if (!sameBirth && score > MEDIUM - 1) {
    score = MEDIUM - 1;
    capped = true;
    reasons.push('Limitado: la fecha de nacimiento no coincide');
  }

  const level = score >= HIGH ? 'alta' : score >= MEDIUM ? 'media' : 'baja';
  return { score, level, reasons, capped };
}

// Índice: Map<fechaNacimiento, expedientes[]>
function buildBirthIndex(records) {
  const index = new Map();
  for (const r of records) {
    if (!r.birthDate) continue;
    if (!index.has(r.birthDate)) index.set(r.birthDate, []);
    index.get(r.birthDate).push(r);
  }
  return index;
}

// Solo compara candidatos con la misma fecha (evita O(n^2))
function findMatches(records) {
  const index = buildBirthIndex(records);
  const seen = new Set();
  const matches = [];

  for (const group of index.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a.source === b.source) continue;

        const key = [a.sourceRecordId, b.sourceRecordId].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);

        const result = scorePair(a, b);
        if (result.level !== 'baja') {
          matches.push({
            id: key,
            recordA: a.sourceRecordId,
            recordB: b.sourceRecordId,
            ...result,
            status: 'pendiente',
          });
        }
      }
    }
  }
  return matches.sort((x, y) => y.score - x.score);
}

module.exports = { scorePair, findMatches, buildBirthIndex, HIGH, MEDIUM };
