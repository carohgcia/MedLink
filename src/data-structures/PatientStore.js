// src/data-structures/PatientStore.js
// Almacén central de pacientes en memoria.
// Usa un Map (hash map) para buscar pacientes por ID en O(1).

class PatientStore {
  constructor() {
    // Map<id, paciente>: la estructura principal
    this.patients = new Map();
    // Contador para generar IDs internos: P-0001, P-0002...
    this.counter = 0;
  }

  // Genera un identificador interno único
  _generateId() {
    this.counter += 1;
    return 'P-' + String(this.counter).padStart(4, '0');
  }

  // Registra un paciente nuevo. O(1)
  add(data) {
    const id = this._generateId();
    const patient = {
      id,
      fullName: data.fullName,
      birthDate: data.birthDate,
      sex: data.sex || null,
      bloodType: data.bloodType || null,
      allergies: data.allergies || [],      // Array
      records: [],                          // Array de expedientes asociados
      recordIds: new Set(),                 // Set para evitar duplicados
    };
    this.patients.set(id, patient);
    return patient;
  }

  // Busca por ID. O(1)
  getById(id) {
    return this.patients.get(id) || null;
  }

  // Devuelve todos los pacientes como arreglo. O(n)
  getAll() {
    return Array.from(this.patients.values());
  }

  // Cantidad de pacientes. O(1)
  count() {
    return this.patients.size;
  }
  
   // Restaura un paciente guardado (reconstruye el Set y el contador de IDs)
  restore(p) {
    p.recordIds = new Set(p.records.map((r) => r.recordId));
    this.patients.set(p.id, p);
    const n = parseInt(p.id.slice(2), 10);
    if (n > this.counter) this.counter = n;
  }

  // Asocia un expediente a un paciente, sin duplicados.
  // Devuelve false si el expediente ya estaba asociado.
  addRecord(patientId, record) {
    const patient = this.getById(patientId);
    if (!patient) return null;

    // Set.has es O(1): evita asociar dos veces el mismo expediente
    if (patient.recordIds.has(record.recordId)) return false;

    patient.recordIds.add(record.recordId);
    patient.records.push(record);
    return true;
  }
}

module.exports = PatientStore;

