// public/js/app.js
const PLACEHOLDERS = { integracion: 'Integración', asistente: 'Asistente IA' };

async function navigate() {
  const [name, param] = (location.hash.replace('#/', '') || 'dashboard').split('/');
  const view = document.getElementById('view');
  const module = window.Views[name];

  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === name));

  if (!module) {
    const title = PLACEHOLDERS[name] || 'No encontrado';
    document.getElementById('page-title').textContent = title;
    view.innerHTML = `<div class="card"><p class="empty">Sección "${esc(title)}" próximamente.</p></div>`;
    return;
  }
  document.getElementById('page-title').textContent = module.title;
  try {
    await module.render(view, param);
  } catch (err) {
    view.innerHTML = `<div class="card"><p class="empty">${esc(err.message)}</p></div>`;
  }
}

async function checkServer() {
  const el = document.getElementById('server-status');
  try {
    await api.health();
    el.textContent = 'Servidor conectado';
    el.className = 'status ok';
  } catch (e) {
    el.textContent = 'Sin conexión';
    el.className = 'status error';
  }
}

function addNavIcons() {
  document.querySelectorAll('#nav a').forEach((a) => {
    a.insertAdjacentHTML('afterbegin', icon(a.dataset.view, 19));
  });
}

window.addEventListener('hashchange', navigate);
window.addEventListener('DOMContentLoaded', () => { addNavIcons(); checkServer(); navigate(); });
