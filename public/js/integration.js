// public/js/integration.js
// Sección Integración: original vs normalizado y confirmación humana.

const FIELD_MAP = {
  name: 'Nombre', birthDate: 'Fecha de nacimiento', bloodType: 'Tipo de sangre',
  allergies: 'Alergias', diagnosis: 'Diagnóstico', visitDate: 'Fecha de atención',
};

const MATCH_STATUS = {
  pendiente: ['Pendiente', 'warn'], confirmada: ['Confirmada', 'ok'],
  rechazada: ['Rechazada', 'danger'], redundante: ['Redundante', ''],
};

function normalizedTable(n) {
  const changed = new Set(n.normalizedFields || []);
  const rows = Object.keys(FIELD_MAP).map((k) => {
    const v = Array.isArray(n[k]) ? (n[k].join(', ') || '—') : (n[k] ?? '—');
    const mark = changed.has(k) ? ' class="changed"' : '';
    return `<tr${mark}><td>${esc(FIELD_MAP[k])}</td><td>${esc(v)}${changed.has(k) ? ' <span class="badge teal">Normalizado</span>' : ''}</td></tr>`;
  }).join('');
  const missing = (n.missingFields || []).length
    ? `<p style="margin-top:10px"><span class="badge warn">Campos faltantes</span> ${esc(n.missingFields.join(', '))}</p>` : '';
  const review = n.needsReview
    ? `<p style="margin-top:10px"><span class="badge danger">Requiere revisión humana</span> ${esc((n.reviewReasons || []).join('; '))}</p>` : '';
  return `<table><tbody>${rows}</tbody></table>${missing}${review}`;
}

function matchCard(m) {
  const [label, cls] = MATCH_STATUS[m.status] || [m.status, ''];
  const level = m.level === 'alta' ? 'ok' : 'warn';
  const actions = m.status === 'pendiente'
    ? `<div class="toolbar" style="margin:14px 0 0">
         <button class="btn success small" data-resolve="confirmar" data-id="${esc(m.id)}">Confirmar misma persona</button>
         <button class="btn danger small" data-resolve="rechazar" data-id="${esc(m.id)}">Rechazar</button>
       </div>` : '';
  return `
    <div class="card">
      <div class="toolbar" style="justify-content:space-between;margin-bottom:8px">
        <strong>${esc(m.recordA)} &harr; ${esc(m.recordB)}</strong>
        <span><span class="badge ${level}">Confianza ${esc(m.level)} · ${esc(m.score)}/100</span>
        <span class="badge ${cls}">${esc(label)}</span></span>
      </div>
      <ul class="reasons">${m.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      ${actions}
    </div>`;
}

async function renderIntegration(view, param) {
  const [records, matches] = await Promise.all([api.records(), api.matches()]);
  const selected = param || (records[0] && records[0].recordId);

  let detailHtml = '<div class="card"><p class="empty">Aún no hay expedientes importados. Ve a Hospitales para importar.</p></div>';
  if (selected && records.length) {
    const d = await api.recordDetail(selected);
    detailHtml = `
      <div class="split">
        <div class="card"><h2>Expediente original (${esc(d.hospital)})</h2>
          <pre class="json">${esc(JSON.stringify(d.original, null, 2))}</pre></div>
        <div class="card"><h2>Resultado de la normalización</h2>${normalizedTable(d.normalized)}
          <p class="muted" style="margin-top:12px">Los campos marcados fueron modificados por la IA. El original se conserva sin cambios.</p></div>
      </div>`;
  }

  const options = records.map((r) =>
    `<option value="${esc(r.recordId)}" ${r.recordId === selected ? 'selected' : ''}>${esc(r.recordId)} · ${esc(r.hospital)}</option>`).join('');

  const pending = matches.filter((m) => m.status === 'pendiente');
  const resolved = matches.filter((m) => m.status !== 'pendiente');

  view.innerHTML = `
    <div class="toolbar">
      <label class="muted" for="rec-select">Expediente importado:</label>
      <select id="rec-select" style="max-width:320px">${options}</select>
    </div>
    ${detailHtml}
    <h2 style="margin:26px 0 12px">Coincidencias pendientes de revisión (${pending.length})</h2>
    <div class="grid grid-2">${pending.length ? pending.map(matchCard).join('')
      : '<div class="card"><p class="empty">No hay coincidencias pendientes.</p></div>'}</div>
    ${resolved.length ? `<h2 style="margin:26px 0 12px">Coincidencias resueltas</h2>
    <div class="grid grid-2">${resolved.map(matchCard).join('')}</div>` : ''}`;

  const sel = document.getElementById('rec-select');
  if (sel) sel.addEventListener('change', (e) => { location.hash = '#/integracion/' + e.target.value; });

  view.querySelectorAll('[data-resolve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await api.resolveMatch(btn.dataset.id, btn.dataset.resolve);
        toast(btn.dataset.resolve === 'confirmar' ? 'Coincidencia confirmada: expedientes unidos.' : 'Coincidencia rechazada.');
        await renderIntegration(view, param);
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    });
  });
}

window.Views = window.Views || {};
window.Views.integracion = { title: 'Integración', render: renderIntegration };
