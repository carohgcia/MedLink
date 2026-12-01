// public/js/hospitals.js
// Sección Hospitales: lista, expedientes originales e importación.

function recordIdOf(r) {
  return r.id_expediente || r.record_id || r.folio;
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

async function renderHospitalDetail(view, id) {
  const [records, imported] = await Promise.all([api.hospitalRecords(id), api.records()]);
  const importedIds = new Set(imported.map((r) => r.recordId));

  view.innerHTML = `
    <div class="toolbar"><a class="btn secondary small" href="#/hospitales">Volver a hospitales</a></div>
    <div class="grid grid-2">
      ${records.map((r) => {
        const rid = recordIdOf(r);
        const done = importedIds.has(rid);
        return `
          <div class="card">
            <div class="toolbar" style="justify-content:space-between;margin-bottom:10px">
              <strong>${esc(rid)}</strong>
              ${done
                ? '<span class="badge ok">Importado</span>'
                : `<button class="btn small" data-import="${esc(rid)}">Importar</button>`}
            </div>
            <div class="muted" style="margin-bottom:6px">Formato original del hospital</div>
            <pre class="json">${esc(JSON.stringify(r, null, 2))}</pre>
          </div>`;
      }).join('')}
    </div>`;

  view.querySelectorAll('[data-import]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Normalizando…';
      try {
        const res = await api.importRecord(id, btn.dataset.import);
        toast(res.newMatches.length
          ? 'Importado. Se detectó una posible coincidencia: requiere revisión.'
          : 'Importado correctamente.');
        await renderHospitalDetail(view, id);
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
        btn.textContent = 'Importar';
      }
    });
  });
}

window.Views = window.Views || {};
window.Views.hospitales = {
  title: 'Hospitales',
  render: (view, param) => (param ? renderHospitalDetail(view, param) : renderHospitalList(view)),
};
