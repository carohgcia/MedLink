// public/js/hospitals.js
// Sección Hospitales: lista, expedientes originales e importación.

function recordIdOf(r) {
  return r.id_expediente || r.record_id || r.folio;
}

function plain(t) {
  return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Texto buscable de un expediente: nombre, ID y diagnóstico (cada hospital usa campos distintos)
function recordText(r) {
  const name = r.nombre_completo || r.patient_name || r.paciente || '';
  const dx = r.diagnostico || r.medical_diagnosis || r.padecimiento || '';
  return plain(name + ' ' + recordIdOf(r) + ' ' + dx);
}

async function renderHospitalList(view) {
  const [hospitals, imported] = await Promise.all([api.hospitals(), api.records()]);
  const importedCount = (name) => imported.filter((r) => r.hospital === name).length;

  view.innerHTML = `
    <p class="muted" style="margin-bottom:16px">Cada hospital guarda sus expedientes con una estructura distinta. Ábrelos para ver su formato original e importarlos.</p>
    <div class="grid grid-3">
      ${hospitals.map((h) => `
        <a class="card hospital-card" href="#/hospitales/${esc(h.id)}">
          <div class="stat"><div class="icon">${icon('hospitales', 22)}</div>
          <div class="patient-name">${esc(h.nombre)}</div>
          <div class="muted">${h.totalExpedientes} expediente(s) · ${importedCount(h.nombre)} importado(s)</div></div>
        </a>`).join('')}
    </div>`;
}

async function renderHospitalDetail(view, id, query = '') {
  const [records, imported] = await Promise.all([api.hospitalRecords(id), api.records()]);
  const importedIds = new Set(imported.map((r) => r.recordId));

  view.innerHTML = `
    <div class="toolbar"><a class="btn secondary small" href="#/hospitales">Volver a hospitales</a></div>
    <div class="toolbar">
      <input type="text" id="hosp-search" placeholder="Buscar por nombre del paciente, ID o diagnóstico…" value="${esc(query)}" autocomplete="off">
    </div>
    <p class="muted" id="hosp-count" style="margin-bottom:12px"></p>
    <div class="grid grid-2" id="hosp-records"></div>`;

  const box = document.getElementById('hosp-records');
  const count = document.getElementById('hosp-count');

  function cardHtml(r) {
    const rid = recordIdOf(r);
    const done = importedIds.has(rid);
    const name = r.nombre_completo || r.patient_name || r.paciente || '';
    return `
      <div class="card">
        <div class="toolbar" style="justify-content:space-between;margin-bottom:10px">
          <span><strong>${esc(rid)}</strong> <span class="muted">${esc(name)}</span></span>
          ${done
            ? '<span class="badge ok">Importado</span>'
            : `<button class="btn small" data-import="${esc(rid)}">Importar</button>`}
        </div>
        <div class="muted" style="margin-bottom:6px">Formato original del hospital</div>
        <pre class="json">${esc(JSON.stringify(r, null, 2))}</pre>
      </div>`;
  }

  function draw(q) {
    const term = plain(q.trim());
    const list = term ? records.filter((r) => recordText(r).includes(term)) : records;
    count.textContent = term
      ? `${list.length} de ${records.length} expediente(s) coinciden con "${q.trim()}"`
      : `${records.length} expediente(s)`;
    box.innerHTML = list.length
      ? list.map(cardHtml).join('')
      : '<div class="card" style="grid-column:1/-1"><p class="empty">Ningún expediente coincide con la búsqueda.</p></div>';

    box.querySelectorAll('[data-import]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Normalizando…';
        try {
          const res = await api.importRecord(id, btn.dataset.import);
          toast(res.newMatches.length
            ? 'Importado. Se detectó una posible coincidencia: requiere revisión.'
            : 'Importado correctamente.');
          await renderHospitalDetail(view, id, document.getElementById('hosp-search').value);
        } catch (err) {
          toast(err.message, true);
          btn.disabled = false;
          btn.textContent = 'Importar';
        }
      });
    });
  }

  draw(query);
  const input = document.getElementById('hosp-search');
  input.addEventListener('input', () => draw(input.value));
  if (query) { input.focus(); input.setSelectionRange(query.length, query.length); }
}

window.Views = window.Views || {};
window.Views.hospitales = {
  title: 'Hospitales',
  render: (view, param) => (param ? renderHospitalDetail(view, param) : renderHospitalList(view)),
};
