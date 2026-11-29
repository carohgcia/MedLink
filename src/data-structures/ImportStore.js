// src/data-structures/ImportStore.js
// Guarda expedientes importados y coincidencias detectadas.

class ImportStore {
  constructor() {
    this.records = new Map();      // Map<recordId, expediente importado>
    this.matches = new Map();      // Map<matchId, coincidencia>
    this.importedIds = new Set();  // Set: evita importar dos veces el mismo expediente
  }

  hasRecord(recordId) {
    return this.importedIds.has(recordId); // O(1)
  }

  addRecord(rec) {
    this.importedIds.add(rec.recordId);
    this.records.set(rec.recordId, rec);
  }

  getRecord(recordId) {
    return this.records.get(recordId) || null;
  }

  allRecords() {
    return Array.from(this.records.values());
  }

  // Devuelve false si la coincidencia ya existía (no se duplica)
  addMatch(match) {
    if (this.matches.has(match.id)) return false;
    this.matches.set(match.id, match);
    return true;
  }

  getMatch(id) {
    return this.matches.get(id) || null;
  }

  allMatches() {
    return Array.from(this.matches.values());
  }
}

module.exports = ImportStore;
