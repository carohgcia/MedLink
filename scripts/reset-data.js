// scripts/reset-data.js
// Borra pacientes, expedientes importados y coincidencias. Conserva la caché de la IA.
// Detén el servidor antes de ejecutarlo. Uso: node scripts/reset-data.js
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, '..', 'medlink.db'));
db.exec('DELETE FROM patients; DELETE FROM records; DELETE FROM matches;');
console.log('Datos reiniciados (la caché de normalización se conservó).');
