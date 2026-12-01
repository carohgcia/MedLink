// public/js/patients.js
// Sección Pacientes: buscador, directorio y perfil con línea de tiempo.

function fmtDate(d) {
  if (!d) return 'Sin fecha';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function patientCard(p) {
  const initials = p.fullName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return `
    <a class="card patient-card" href="#/pacientes/${esc(p.id)}">
      <div class="avatar">${esc(initials)}</div>
      <div>
        <div class="patient-name">${esc(p.fullName)}</div>
        <div class="muted">${esc(p.id)} · Nac. ${esc(fmtDate(p.birthDate))}</div>
        <div class="tags">
          ${p.bloodType ? `<span class="badge teal">${esc(p.bloodType)}</span>` : ''}
          <span class="badge">${p.records.length} expediente(s)</span>
        </div>
      </div>
    </a>`;
}

async function renderPatientList(view) {
  view.innerHTML = `
    <div class="toolbar"><input type="text" id="search" placeholder="Buscar paciente por nombre…"></div>
    <div id="patient-list" class="grid grid-3"></div>`;
  const list = document.getElementById('patient-list');

  async function load(q) {
    const patients = await api.patients(q);
    list.innerHTML = patients.length
      ? patients.map(patientCard).join('')
      : '<div class="card" style="grid-column:1/-1"><p class="empty">No se encontraron pacientes. Importa expedientes desde Hospitales.</p></div>';
  }
  await load('');

  let timer;
  document.getElementById('search').addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => load(e.target.value).catch((err) => toast(err.message, true)), 300);
  });
}

function sourcesText(item) {
  return item.sources.join(', ');
}

async function renderPatientProfile(view, id) {
  view.innerHTML = '<p class="empty">Cargando…</p>';
  const d = await api.profile(id);
  const p = d.patient;

  const conflicts = d.conflicts.length
    ? `<div class="alert"><div><strong>Datos contradictorios entre hospitales.</strong><br>${d.conflicts.map((c) =>
        `${esc(c.field === 'bloodType' ? 'Tipo de sangre' : 'Fecha de nacimiento')}: ` +
        c.values.map((v) => `${esc(v.value)} (${esc(sourcesText(v))})`).join(' / ')).join('<br>')}
        <br><span class="muted">Se conservan todos los valores; no se sobrescribe ninguno.</span></div></div>`
    : '';

  const allergies = d.allergies.length
    ? d.allergies.map((a) => `<span class="badge danger" title="${esc(sourcesText(a))}">${esc(a.value)}</span>`).join(' ')
    : '<span class="muted">Sin alergias registradas</span>';

  const blood = d.bloodTypes.length
    ? d.bloodTypes.map((b) => `<span class="badge teal">${esc(b.value)}</span> <span class="muted">${esc(sourcesText(b))}</span>`).join('<br>')
    : '<span class="muted">No registrado</span>';

  const timeline = d.timeline.map((t) => `
    <div class="timeline-item">
      <div><strong>${esc(fmtDate(t.visitDate))}</strong> <span class="badge">${esc(t.hospital)}</span>
        <span class="muted">${esc(t.recordId)}</span></div>
      <div>${t.diagnosis ? esc(t.diagnosis) : '<span class="muted">Sin diagnóstico</span>'}</div>
      ${t.normalizedFields.length ? `<div class="muted">Campos normalizados: ${esc(t.normalizedFields.join(', '))}</div>` : ''}
      ${t.missingFields.length ? `<div class="muted">Campos faltantes: ${esc(t.missingFields.join(', '))}</div>` : ''}
      ${t.needsReview ? '<span class="badge warn">Requiere revisión</span>' : ''}
    </div>`).join('');

  view.innerHTML = `
    <div class="toolbar">
      <a class="btn secondary small" href="#/pacientes">Volver al directorio</a>
      <a class="btn small" href="#/asistente/${esc(p.id)}">Consultar al asistente</a>
    </div>
    <div class="card profile-head">
      <div class="avatar big">${esc(p.fullName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase())}</div>
      <div>
        <h2 style="margin:0">${esc(p.fullName)}</h2>
        <div class="muted">${esc(p.id)} · Nacimiento: ${esc(fmtDate(p.birthDate))} · Sexo: ${esc(p.sex || 'No registrado')}</div>
        <div class="tags">${d.hospitals.map((h) => `<span class="badge">${esc(h)}</span>`).join('')}</div>
      </div>
    </div>
    ${conflicts}
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card"><h2>Alergias</h2>${allergies}</div>
      <div class="card"><h2>Tipo de sangre</h2>${blood}</div>
    </div>
    <div class="card" style="margin-top:16px">
      <h2>Historial médico unificado (${d.totalRecords} expediente(s))</h2>
      <div class="timeline">${timeline || '<p class="empty">Sin expedientes asociados.</p>'}</div>
    </div>`;
}

window.Views = window.Views || {};
window.Views.pacientes = {
  title: 'Pacientes',
  render: (view, param) => (param ? renderPatientProfile(view, param) : renderPatientList(view)),
};
