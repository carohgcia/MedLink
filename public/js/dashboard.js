// public/js/dashboard.js
const STATUS_LABELS = {
  asignado: ['Asignado', 'ok'],
  pendiente_coincidencia: ['Pendiente de revisión', 'warn'],
  requiere_revision: ['Requiere revisión', 'danger'],
};

function statCard(iconName, value, label, cls = '', href = '#/dashboard') {
  return `<a class="card stat link ${cls}" href="${href}"><div class="icon">${icon(iconName, 22)}</div><div class="value">${esc(value)}</div><div class="label">${esc(label)}</div></a>`;
}

async function renderDashboard(view) {
  view.innerHTML = '<p class="empty">Cargando…</p>';
  const [summary, records] = await Promise.all([api.summary(), api.records()]);
  const pending = summary.pendingMatches;
  const alert = pending > 0
    ? `<div class="alert"><div><strong>${pending} coincidencia(s) pendiente(s) de revisión.</strong> Se requiere confirmación humana antes de unir expedientes.</div><a class="btn" href="#/integracion">Revisar ahora</a></div>`
    : `<div class="alert ok"><div><strong>Sin coincidencias pendientes.</strong> Todos los expedientes están resueltos.</div></div>`;

  const recent = records.slice().sort((a, b) => b.importedAt.localeCompare(a.importedAt)).slice(0, 8);
  const rows = recent.length
    ? recent.map((r) => {
        const [label, cls] = STATUS_LABELS[r.status] || [r.status, ''];
        return `<tr><td><strong>${esc(r.recordId)}</strong></td><td>${esc(r.hospital)}</td><td>${r.patientId ? esc(r.patientId) : '—'}</td><td><span class="badge ${cls}">${esc(label)}</span></td><td>${esc(new Date(r.importedAt).toLocaleString('es-MX'))}</td></tr>`;
      }).join('')
    : '<tr><td colspan="5" class="empty">Aún no hay expedientes importados.</td></tr>';

  view.innerHTML = `
    <div class="grid grid-5">
      ${statCard('pacientes', summary.patients, 'Pacientes', '', '#/pacientes')}
      ${statCard('hospitales', summary.hospitals, 'Hospitales registrados', 'teal', '#/hospitales')}
      ${statCard('importados', summary.importedRecords, 'Expedientes importados', '', '#/integracion')}
      ${statCard('normalizados', summary.normalizedRecords, 'Expedientes normalizados', 'teal', '#/integracion')}
      ${statCard('pendientes', summary.pendingMatches, 'Coincidencias pendientes', pending > 0 ? 'warn' : '', '#/integracion')}
    </div>
    ${alert}
    <div class="card"><h2>Actividad reciente</h2>
      <table><thead><tr><th>Expediente</th><th>Hospital</th><th>Paciente</th><th>Estado</th><th>Importado</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
}

window.Views = window.Views || {};
window.Views.dashboard = { title: 'Dashboard', render: renderDashboard };
