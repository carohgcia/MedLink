// scripts/preload.js
// Normaliza todos los expedientes de los hospitales y los guarda en la caché.
// Ejecutar: node scripts/preload.js
require('dotenv').config();
const hospitalService = require('../src/services/hospitalService');
const { normalizeRecord } = require('../src/services/normalizerService');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getId = (r) => r.id_expediente || r.record_id || r.folio;

(async () => {
  for (const h of hospitalService.registry.getAll()) {
    for (const raw of h.expedientes) {
      const id = getId(raw);
      try {
        await normalizeRecord(raw, h.nombre, id);
        console.log('OK    ', id);
      } catch (err) {
        console.log('FALLÓ ', id, '-', (err.details || [err.message])[0].slice(0, 120));
      }
      await sleep(3000); // pausa para no saturar la cuota
    }
  }
  console.log('Listo. Los expedientes ya están en la caché.');
})();
