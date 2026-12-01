// public/js/api.js
async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch (e) {
    throw new Error('No se pudo conectar con el servidor');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.details ? ': ' + [].concat(data.details).join(', ') : '';
    throw new Error((data.error || 'Error ' + res.status) + detail);
  }
  return data;
}

const api = {
  health: () => request('/api/health'),
  summary: () => request('/api/integracion/resumen'),
  records: () => request('/api/integracion/expedientes'),
  matches: (status) => request('/api/integracion/coincidencias' + (status ? '?estado=' + status : '')),
  patients: (q) => request('/api/pacientes' + (q ? '?buscar=' + encodeURIComponent(q) : '')),
  profile: (id) => request('/api/integracion/historial/' + encodeURIComponent(id)),
  recordDetail: (id) => request('/api/integracion/expedientes/' + encodeURIComponent(id)),
  resolveMatch: (id, action) => request('/api/integracion/coincidencias/' + encodeURIComponent(id) + '/' + action, { method: 'POST' }),
  ask: (patientId, pregunta) => request('/api/asistente/' + encodeURIComponent(patientId) + '/preguntar', {
    method: 'POST', body: JSON.stringify({ pregunta }),
  }),
  summarize: (patientId) => request('/api/asistente/' + encodeURIComponent(patientId) + '/resumen'),
  hospitals: () => request('/api/hospitales'),
  hospitalRecords: (id) => request('/api/hospitales/' + encodeURIComponent(id) + '/expedientes'),
  importRecord: (hospitalId, recordId) => request('/api/integracion/importar', {
    method: 'POST', body: JSON.stringify({ hospitalId, recordId }),
  }),
};

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function toast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => el.classList.remove('show'), 3500);
}
