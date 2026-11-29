// Ejecutar: node tests/matcher.test.js
const { scorePair, findMatches } = require('../src/services/matcherService');

const juanA = { name: 'Juan Pérez', birthDate: '1981-05-12', bloodType: 'O+', allergies: ['Penicilina'], source: 'Hospital A', sourceRecordId: 'A-001' };
const juanB = { name: 'Juan Pérez', birthDate: '1981-05-12', bloodType: 'O+', allergies: ['Penicilina'], source: 'Hospital B', sourceRecordId: 'B-001' };
const homonimo = { name: 'Juan Pérez', birthDate: '1975-09-30', bloodType: 'B+', allergies: ['Polen'], source: 'Hospital A', sourceRecordId: 'A-003' };
const mariaA = { name: 'María López Hernández', birthDate: '1990-11-03', bloodType: 'A+', allergies: [], source: 'Hospital A', sourceRecordId: 'A-002' };
const mariaB = { name: 'Maria Lopez Hernandez', birthDate: '1990-11-03', bloodType: 'A+', allergies: [], source: 'Hospital B', sourceRecordId: 'B-002' };

console.log('Juan A vs Juan B:', scorePair(juanA, juanB));
console.log('Juan vs homónimo:', scorePair(juanA, homonimo));
console.log('Maria A vs Maria B:', scorePair(mariaA, mariaB));
console.log('findMatches:', findMatches([juanA, juanB, homonimo, mariaA, mariaB]).map((m) => `${m.id} ${m.score} ${m.level}`));
