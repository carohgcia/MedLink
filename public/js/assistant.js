// public/js/assistant.js
// Sección Asistente IA: preguntas en lenguaje natural sobre un paciente.

const SUGGESTIONS = [
  '¿En qué hospitales ha sido atendido?',
  '¿Qué alergias tiene registradas?',
  '¿Qué diagnósticos aparecen en su historial?',
  '¿Cuál fue su última atención registrada?',
];

async function renderAssistant(view, param) {
  const patients = await api.patients('');
  if (!patients.length) {
    view.innerHTML = '<div class="card"><p class="empty">Aún no hay pacientes. Importa expedientes primero.</p></div>';
    return;
  }
  const selected = param || patients[0].id;
  const options = patients.map((p) =>
    `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.id)} · ${esc(p.fullName)} (Nac. ${esc(fmtDate(p.birthDate))})</option>`).join('');

  view.innerHTML = `
    <div class="alert" style="margin-top:0">
      <div><strong>Aviso:</strong> el asistente responde solo con la información del expediente. No diagnostica, no receta y no sustituye la decisión de un profesional de la salud.</div>
    </div>
    <div class="toolbar">
      <label class="muted" for="pat-select">Paciente:</label>
      <select id="pat-select" style="max-width:380px">${options}</select>
      <button class="btn secondary" id="btn-summary">Resumen cronológico</button>
    </div>
    <div class="card">
      <div class="chat" id="chat">
        <div class="bubble ai">Hola. Puedo responder preguntas sobre el historial unificado del paciente seleccionado.</div>
      </div>
      <div class="tags" style="margin:14px 0">${SUGGESTIONS.map((s) => `<button class="btn secondary small" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <form id="ask-form" class="toolbar" style="margin:0">
        <input type="text" id="question" maxlength="500" placeholder="Escribe tu pregunta…" autocomplete="off">
        <button class="btn" type="submit" id="btn-send">Enviar</button>
      </form>
    </div>`;

  const chat = document.getElementById('chat');
  const input = document.getElementById('question');
  const patientId = () => document.getElementById('pat-select').value;

  const KEY = () => 'medlink-chat-' + patientId();
  function loadMessages() {
    try { return JSON.parse(sessionStorage.getItem(KEY())) || []; } catch (e) { return []; }
  }
  function saveMessage(m) {
    try {
      const all = loadMessages();
      all.push(m);
      sessionStorage.setItem(KEY(), JSON.stringify(all));
    } catch (e) { /* si el navegador no permite guardar, el chat sigue funcionando */ }
  }
  // Restaurar la conversación guardada de este paciente
  loadMessages().forEach((m) => {
    const div = document.createElement('div');
    div.className = 'bubble ' + m.cls;
    div.innerHTML = esc(m.text).replace(/\n/g, '<br>') +
      (m.sources && m.sources.length ? `<div class="muted" style="margin-top:6px">Fuentes: ${esc(m.sources.join(', '))}</div>` : '');
    chat.appendChild(div);
  });
  chat.scrollTop = chat.scrollHeight;

  function addBubble(text, cls, sources, temp = false) {
    const div = document.createElement('div');
    div.className = 'bubble ' + cls;
    div.innerHTML = esc(text).replace(/\n/g, '<br>') +
      (sources && sources.length ? `<div class="muted" style="margin-top:6px">Fuentes: ${esc(sources.join(', '))}</div>` : '');
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    if (!temp) saveMessage({ text, cls, sources });
    return div;
  }

  async function run(label, call) {
    addBubble(label, 'user');
    const wait = addBubble('Consultando el expediente…', 'ai', null, true);
    document.querySelectorAll('#btn-send, #btn-summary, [data-q]').forEach((b) => (b.disabled = true));
    try {
      const r = await call();
      wait.remove();
      addBubble(r.answer, 'ai', r.sources);
      if (!r.sufficientInfo) {
        chat.lastChild.insertAdjacentHTML('beforeend', '<div style="margin-top:6px"><span class="badge warn">Información insuficiente o fuera de alcance</span></div>');
      }
    } catch (err) {
      wait.remove();
      addBubble('No se pudo obtener respuesta: ' + err.message, 'ai');
    } finally {
      document.querySelectorAll('#btn-send, #btn-summary, [data-q]').forEach((b) => (b.disabled = false));
    }
  }

  document.getElementById('pat-select').addEventListener('change', (e) => { location.hash = '#/asistente/' + e.target.value; });
  document.getElementById('btn-summary').addEventListener('click', () => run('Genera un resumen cronológico.', () => api.summarize(patientId())));
  view.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => run(b.dataset.q, () => api.ask(patientId(), b.dataset.q))));
  document.getElementById('ask-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    run(q, () => api.ask(patientId(), q));
  });
}

window.Views = window.Views || {};
window.Views.asistente = { title: 'Asistente IA', render: renderAssistant };
