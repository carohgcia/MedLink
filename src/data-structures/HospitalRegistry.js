// src/data-structures/HospitalRegistry.js
// Registro de hospitales: Set evita duplicados, Map da acceso por ID.

class HospitalRegistry {
  constructor() {
    this.ids = new Set();        // Set: hospitales ya registrados
    this.hospitals = new Map();  // Map<id, hospital>
  }

  // Registra un hospital. Devuelve false si ya existía. O(1)
  register(hospital) {
    if (this.ids.has(hospital.id)) return false;
    this.ids.add(hospital.id);
    this.hospitals.set(hospital.id, hospital);
    return true;
  }

  getById(id) {
    return this.hospitals.get(id) || null;
  }

  getAll() {
    return Array.from(this.hospitals.values());
  }

  count() {
    return this.ids.size;
  }
}

module.exports = HospitalRegistry;


