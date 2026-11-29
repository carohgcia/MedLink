// server.js
// Punto de entrada de MediLink AI.

require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const patientRoutes = require('./src/routes/patients');
app.use('/api/pacientes', patientRoutes);

const hospitalRoutes = require('./src/routes/hospitals');
app.use('/api/hospitales', hospitalRoutes);

const normalizeRoutes = require('./src/routes/normalize');
app.use('/api/normalizar', normalizeRoutes);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'MediLink AI', hora: new Date().toISOString() });
});

const integrationRoutes = require('./src/routes/integration');
app.use('/api/integracion', integrationRoutes);

const assistantRoutes = require('./src/routes/assistant');
app.use('/api/asistente', assistantRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    error: err.message || 'Error interno del servidor',
    details: err.details || undefined,
  });
});

app.listen(PORT, () => {
  console.log(`MediLink AI corriendo en http://localhost:${PORT}`);
});

