(function () {
  const { SEMILLAS, FRANJAS } = window.API;
  const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const INFO = {
    Kah: { semilla: 'Frejol', lugar: 'Plaza Norte', color: 'var(--frejol)' },
    Rafa: { semilla: 'Pallar', lugar: 'San Juan de Lurigancho', color: 'var(--pallar)' },
    Yanne: { semilla: 'Lenteja', lugar: 'Chancay', color: 'var(--lenteja)' },
    Mey: { semilla: 'Alverja', lugar: 'Carabayllo', color: 'var(--alverja)' }
  };
  const TIPOS = ['Plan nuevo', 'Lugar para ir', 'Comentario'];

  const state = {
    data: { ideas: [], planes: [], horarios: [] },
    who: guardado('semillas.who'),
    key: guardado('semillas.key'),
    view: 'inicio',
    filtro: 'Todos',
    franja: 'Tarde',
    borrador: '',
    tipo: 'Plan nuevo',
    ocupado: false
  };

  const $app = document.getElementById('app');

  /* ---------- Utilidades ---------- */

  function guardado(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function haceCuanto(iso) {
    const t = new Date(iso).getTime();
    if (!t) return '';
    const min = Math.round((Date.now() - t) / 60000);
    if (min < 1) return 'Ahora';
    if (min < 60) return 'Hace ' + min + ' min';
    const h = Math.round(min / 60);
    if (h < 24) return 'Hace ' + h + ' h';
    const d = Math.round(h / 24);
    return d === 1 ? 'Ayer' : 'Hace ' + d + ' días';
  }

  function fechaBonita(f) {
    if (!f) return 'Fecha por definir';
    const [y, m, d] = f.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function aviso(texto) {
    const b = document.getElementById('banner');
    b.textContent = texto || '';
    b.hidden = !texto;
  }

  async function accion(nombre, datos) {
    if (state.ocupado) return false;
    state.ocupado = true;
    try {
      state.data = await window.API.call(nombre, datos, state.key);
      if (!window.API.isDemo()) aviso('');
      render();
      return true;
    } catch (err) {
      if (/clave/i.test(err.message)) { state.key = ''; guardar('semillas.key', ''); abrirLogin('La clave no es correcta.'); }
      else aviso('No se pudo guardar: ' + err.message + '. Revisa tu conexión e intenta otra vez.');
      return false;
    } finally {
      state.ocupado = false;
    }
  }

  /* ---------- Vistas ---------- */

  function vistaInicio() {
    const { planes, ideas } = state.data;
    const hechos = planes.filter((p) => p.estado === 'Hecho').length;
    const pct = planes.length ? Math.round((hechos / planes.length) * 100) : 0;
    const proximo = planes.filter((p) => p.estado === 'Planeado').sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9'))[0];

    return `
      <section class="hero">
        <div class="hero-text">
          <p class="eyebrow">Nuestro huerto de planes</p>
          <h1>Semillas de crecimiento</h1>
          <p class="lead">Cuatro amigas, un solo lugar para nuestras ideas, los planes que queremos cumplir y los días en que podemos vernos.</p>
          <div class="row">
            <a class="btn btn-primary" href="#bandeja">Proponer una idea</a>
            <a class="btn" href="#planes">Ver planes</a>
          </div>
        </div>
        <img class="hero-img" src="assets/semillas.jpg" alt="Las cuatro semillas tomadas de la mano en un camino de tierra">
      </section>

      <section style="display:flex;flex-direction:column;gap:20px">
        <h2>Las semillas</h2>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
          ${SEMILLAS.map((s) => `
            <div class="card">
              <div class="seed-shape" style="background:${INFO[s].color};${s === 'Rafa' ? 'box-shadow:inset 0 0 0 1.5px #C9B791' : ''}"></div>
              <p class="seed-name">${s}</p>
              <p class="muted">${INFO[s].semilla} · ${INFO[s].lugar}</p>
            </div>`).join('')}
        </div>
      </section>

      <section class="split">
        <div class="next-plan">
          <p class="eyebrow">Próximo plan</p>
          ${proximo ? `
            <p class="big">${esc(proximo.nombre)}</p>
            <p>${esc(proximo.lugar)} · ${esc(fechaBonita(proximo.fecha))}</p>`
          : `<p class="big">Aún no hay plan</p><p>Marca un plan como "Planeado" para verlo aquí.</p>`}
          <a class="btn" style="align-self:flex-start;margin-top:6px" href="#planes">Ver planes</a>
        </div>
        <div class="card" style="padding:28px;border-radius:24px;gap:14px">
          <p class="eyebrow">Nuestro avance</p>
          <p class="big">${hechos} de ${planes.length} planes cumplidos</p>
          <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${Math.max(pct, 2)}%"></div></div>
          <p class="muted">Cada plan cumplido hace crecer el huerto.</p>
        </div>
      </section>

      <section style="display:flex;flex-direction:column;gap:20px">
        <div class="row between"><h2>Últimas ideas en la bandeja</h2><a href="#bandeja" style="font-weight:700">Ver todas</a></div>
        ${ideas.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">${ideas.slice(0, 2).map(tarjetaIdea).join('')}</div>`
          : `<p class="empty">Todavía no hay ideas. ¡Siembra la primera!</p>`}
      </section>`;
  }

  function tarjetaIdea(i, conAcciones) {
    return `
      <article class="card">
        <div class="row">
          <span class="dot dot-${esc(i.autora)}"></span><strong>${esc(i.autora)}</strong>
          <span class="tag">${esc(i.tipo)}</span>
          <span class="when">${esc(haceCuanto(i.fecha))}</span>
        </div>
        <p class="idea-text">${esc(i.texto)}</p>
        ${conAcciones === true ? `
        <div class="row">
          <button type="button" class="btn btn-small" data-like="${esc(i.id)}">Me gusta · ${Number(i.likes) || 0}</button>
          ${i.tipo !== 'Comentario' ? `<button type="button" class="btn btn-small" data-to-plan="${esc(i.id)}">Pasar al checklist</button>` : ''}
        </div>` : ''}
      </article>`;
  }

  function vistaBandeja() {
    const ideas = state.data.ideas;
    return `
      <div class="inbox">
        <form class="card composer" id="ideaForm" style="padding:28px;gap:18px">
          <h1 style="font-size:32px">Siembra una idea</h1>
          <p class="muted">Propón un plan, un lugar o comenta algo. Queda guardado para que todas lo vean.</p>
          <p class="muted">Publicas como <strong><span class="dot dot-${esc(state.who)}"></span> ${esc(state.who)}</strong></p>
          <div class="field">
            <label for="tipo">Tipo</label>
            <select id="tipo">${TIPOS.map((t) => `<option ${t === state.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </div>
          <div class="field">
            <label for="texto">Tu idea</label>
            <textarea id="texto" maxlength="500" placeholder="Ej.: ¿y si hacemos noche de juegos después del postre?">${esc(state.borrador)}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Publicar en la bandeja</button>
        </form>
        <section class="feed">
          <div class="row between"><h2>Bandeja de ideas</h2><p class="muted">${ideas.length} ideas sembradas</p></div>
          ${ideas.length ? ideas.map((i) => tarjetaIdea(i, true)).join('') : `<p class="empty">Todavía no hay ideas. ¡Siembra la primera!</p>`}
        </section>
      </div>`;
  }

  function vistaPlanes() {
    const filtros = ['Todos', 'Pendiente', 'Planeado', 'Hecho'];
    const planes = state.data.planes.filter((p) => state.filtro === 'Todos' || p.estado === state.filtro);
    return `
      <section style="display:flex;flex-direction:column;gap:24px">
        <div class="row between" style="align-items:flex-end">
          <div style="display:flex;flex-direction:column;gap:8px">
            <h1 style="font-size:44px">Nuestros planes</h1>
            <p class="muted">Cambia el estado y la fecha de cada plan. Se guarda solo.</p>
          </div>
          <div class="row" role="group" aria-label="Filtrar por estado">
            ${filtros.map((f) => `<button type="button" class="pill" data-filtro="${f}" aria-pressed="${state.filtro === f}">${f}</button>`).join('')}
          </div>
        </div>
        ${planes.length ? `<div class="grid">${planes.map((p) => `
          <article class="card ${p.estado === 'Hecho' ? 'plan-done' : ''}">
            <div class="row between"><span class="status status-${esc(p.estado)}">${esc(p.estado)}</span><span class="muted" style="font-size:13px">Presupuesto ${esc(String(p.presupuesto).toLowerCase())}</span></div>
            <p class="plan-title">${esc(p.nombre)}</p>
            <p class="muted" style="font-size:15px">${esc(p.lugar)}</p>
            <div class="plan-controls">
              <label class="field"><span class="sr-label" style="font-size:13px;font-weight:700">Estado</span>
                <select data-estado="${esc(p.id)}">${['Pendiente', 'Planeado', 'Hecho'].map((e) => `<option ${e === p.estado ? 'selected' : ''}>${e}</option>`).join('')}</select>
              </label>
              <label class="field"><span style="font-size:13px;font-weight:700">Fecha</span>
                <input type="date" data-fecha="${esc(p.id)}" value="${esc(p.fecha)}">
              </label>
            </div>
          </article>`).join('')}</div>` : `<p class="empty">No hay planes con este estado.</p>`}
      </section>`;
  }

  function vistaHorarios() {
    const h = state.data.horarios;
    const valor = (s, d) => {
      const r = h.find((x) => x.semilla === s && x.franja === state.franja && Number(x.dia) === d);
      return r ? r.estado : '';
    };
    const franjas = [['Mañana', '8 am – 1 pm'], ['Tarde', '1 – 7 pm'], ['Noche', '7 pm +']];
    return `
      <section style="display:flex;flex-direction:column;gap:24px">
        <div class="row between" style="align-items:flex-end">
          <div style="display:flex;flex-direction:column;gap:8px">
            <h1 style="font-size:44px">¿Cuándo podemos todas?</h1>
            <p class="muted">Toca tus casillas para marcar libre u ocupada. La fila "Todas" se calcula sola.</p>
          </div>
          <div class="row" role="group" aria-label="Franja horaria">
            ${franjas.map(([f, hr]) => `<button type="button" class="pill" data-franja="${f}" aria-pressed="${state.franja === f}">${f} · ${hr}</button>`).join('')}
          </div>
        </div>
        <div class="schedule-box">
          <div class="schedule">
            <span></span>${DIAS.map((d) => `<span class="day">${d}</span>`).join('')}
            ${SEMILLAS.map((s) => `
              <span class="who"><span class="dot dot-${s}"></span>${s}</span>
              ${DIAS.map((dn, d) => {
                const v = valor(s, d);
                const mio = s === state.who;
                return `<button type="button" class="cell cell-${v || 'vacio'}" data-celda="${s}|${d}" ${mio ? '' : 'disabled'} aria-label="${s}, ${dn}: ${v || 'sin marcar'}">${v || '—'}</button>`;
              }).join('')}`).join('')}
            <span class="who" style="color:var(--brote-oscuro)">Todas</span>
            ${DIAS.map((_, d) => {
              const vals = SEMILLAS.map((s) => valor(s, d));
              const ok = vals.every((v) => v === 'Libre');
              const no = vals.some((v) => v === 'Ocupada');
              return `<span class="cell cell-all ${ok ? 'cell-podemos' : no ? 'cell-Ocupada' : ''}">${ok ? 'Podemos' : no ? 'No' : 'Falta info'}</span>`;
            }).join('')}
          </div>
        </div>
        <div class="legend">
          <span><i style="background:var(--libre)"></i>Libre</span>
          <span><i style="background:var(--ocupada)"></i>Ocupada</span>
          <span><i style="background:#F3EEE3"></i>Sin marcar</span>
          <span>Solo puedes editar tu fila.</span>
        </div>
      </section>`;
  }

  /* ---------- Render y eventos ---------- */

  function render() {
    const vistas = { inicio: vistaInicio, bandeja: vistaBandeja, planes: vistaPlanes, horarios: vistaHorarios };
    $app.innerHTML = (vistas[state.view] || vistaInicio)();
    document.querySelectorAll('#nav a').forEach((a) => {
      if (a.dataset.view === state.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const chip = document.getElementById('whoChip');
    chip.innerHTML = state.who ? `<span class="dot dot-${esc(state.who)}"></span>${esc(state.who)}` : 'Entrar';
  }

  $app.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.like) accion('likeIdea', { id: t.dataset.like });
    else if (t.dataset.toPlan) {
      const idea = state.data.ideas.find((i) => i.id === t.dataset.toPlan);
      if (idea) accion('addPlan', { nombre: idea.texto.slice(0, 120) }).then((ok) => { if (ok && !window.API.isDemo()) aviso('Se agregó al checklist de planes.'); });
    } else if (t.dataset.filtro) { state.filtro = t.dataset.filtro; render(); }
    else if (t.dataset.franja) { state.franja = t.dataset.franja; render(); }
    else if (t.dataset.celda) {
      const [s, d] = t.dataset.celda.split('|');
      const actual = (state.data.horarios.find((x) => x.semilla === s && x.franja === state.franja && Number(x.dia) === Number(d)) || {}).estado || '';
      const siguiente = { '': 'Libre', Libre: 'Ocupada', Ocupada: '' }[actual];
      accion('setHorario', { semilla: s, franja: state.franja, dia: Number(d), estado: siguiente });
    }
  });

  $app.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'tipo') state.tipo = t.value;
    if (t.dataset.estado || t.dataset.fecha) {
      const id = t.dataset.estado || t.dataset.fecha;
      const plan = state.data.planes.find((p) => p.id === id);
      if (!plan) return;
      accion('setPlan', { id, estado: t.dataset.estado ? t.value : plan.estado, fecha: t.dataset.fecha ? t.value : plan.fecha });
    }
  });

  $app.addEventListener('input', (e) => { if (e.target.id === 'texto') state.borrador = e.target.value; });

  $app.addEventListener('submit', (e) => {
    if (e.target.id !== 'ideaForm') return;
    e.preventDefault();
    const texto = state.borrador.trim();
    if (!texto) { document.getElementById('texto').focus(); return; }
    accion('addIdea', { autora: state.who, tipo: state.tipo, texto }).then((ok) => { if (ok) { state.borrador = ''; render(); } });
  });

  function ruta() {
    const v = location.hash.replace('#', '');
    state.view = ['inicio', 'bandeja', 'planes', 'horarios'].includes(v) ? v : 'inicio';
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', ruta);

  /* ---------- Ingreso ---------- */

  const dialog = document.getElementById('loginDialog');
  let eleccion = state.who;

  function abrirLogin(error) {
    const picker = document.getElementById('seedPicker');
    picker.innerHTML = '<legend>¿Quién eres?</legend>' + SEMILLAS.map((s) =>
      `<button type="button" class="pill" data-pick="${s}" aria-pressed="${eleccion === s}"><span class="dot dot-${s}"></span>${s}</button>`).join('');
    document.getElementById('keyField').hidden = window.API.isDemo();
    document.getElementById('loginError').textContent = error || '';
    if (!dialog.open) dialog.showModal();
  }

  document.getElementById('seedPicker').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    eleccion = b.dataset.pick;
    document.querySelectorAll('#seedPicker [data-pick]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.pick === eleccion));
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = document.getElementById('loginError');
    if (!eleccion) { err.textContent = 'Elige tu semilla.'; return; }
    const clave = window.API.isDemo() ? '' : document.getElementById('keyInput').value.trim();
    if (!window.API.isDemo() && !clave) { err.textContent = 'Escribe la clave del grupo.'; return; }
    try {
      state.data = await window.API.call('getAll', {}, clave);
      state.who = eleccion; state.key = clave;
      guardar('semillas.who', eleccion); guardar('semillas.key', clave);
      dialog.close();
      render();
    } catch (ex) {
      err.textContent = /clave/i.test(ex.message) ? 'La clave no es correcta.' : 'No se pudo conectar. Intenta de nuevo.';
    }
  });

  dialog.addEventListener('cancel', (e) => { if (!state.who) e.preventDefault(); });
  document.getElementById('whoChip').addEventListener('click', () => abrirLogin());

  /* ---------- Inicio ---------- */

  aviso.demo = 'Modo demo: los cambios no se guardan. Pega la URL de tu API en js/config.js para activar la base de datos.';

  async function iniciar() {
    if (window.API.isDemo()) aviso(aviso.demo);
    ruta();
    if (!state.who || (!window.API.isDemo() && !state.key)) { abrirLogin(); return; }
    try { state.data = await window.API.call('getAll', {}, state.key); render(); }
    catch (ex) { if (/clave/i.test(ex.message)) abrirLogin('La clave cambió. Escríbela otra vez.'); else aviso('No se pudo cargar la información. Revisa tu conexión.'); }
  }

  setInterval(async () => {
    if (window.API.isDemo() || !state.key || state.ocupado || document.hidden) return;
    const escribiendo = document.activeElement && ['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement.tagName);
    if (escribiendo) return;
    try { state.data = await window.API.call('getAll', {}, state.key); render(); } catch (e) { /* reintenta en el siguiente ciclo */ }
  }, (window.CONFIG.REFRESCO_SEGUNDOS || 30) * 1000);

  iniciar();
})();
