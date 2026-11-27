// Comunicación con la API de Apps Script.
// Sin API_URL, usa una base de datos de demostración en memoria.

(function () {
  const SEMILLAS = ['Kah', 'Rafa', 'Yanne', 'Mey'];
  const FRANJAS = ['Mañana', 'Tarde', 'Noche'];

  function demoDB() {
    const planes = [
      ['Día de collage', 'Casa de Kah', 'Bajo', 'Planeado'],
      ['Comer en Isolina sin mirar el precio', 'Barranco', 'Alto', 'Pendiente'],
      ['Conocer el castillo de Yanne', 'Chancay', 'Medio', 'Pendiente'],
      ['Coworking', 'Cafetería con wifi', 'Bajo', 'Pendiente'],
      ['Ir a una cafetería', 'Lima Norte o Centro', 'Bajo', 'Pendiente'],
      ['Enseñar lo que aprendemos', 'Presencial o remoto', 'Gratis', 'Pendiente'],
      ['Reflexionando con Mey', 'Presencial o remoto', 'Gratis', 'Pendiente'],
      ['Ir de viaje', 'Por definir', 'Alto', 'Pendiente'],
      ['Jironear con Mey', 'Centro de Lima', 'Bajo', 'Pendiente'],
      ['Comprar ropa en Gamarra', 'La Victoria', 'Variable', 'Pendiente'],
      ['Películas en casa de Kah', 'Casa de Kah', 'Bajo', 'Pendiente'],
      ['Hacer un postre', 'Casa de una', 'Bajo', 'Pendiente'],
      ['Picnic en la playa', 'Chancay', 'Bajo', 'Pendiente'],
      ['Restaurantes temáticos', 'Por definir', 'Medio', 'Pendiente'],
      ['Sesión de fotos', 'Parque, playa o Centro', 'Bajo', 'Planeado']
    ].map((p, i) => ({ id: 'p' + (i + 1), nombre: p[0], lugar: p[1], presupuesto: p[2], estado: p[3], fecha: '' }));

    const horarios = [];
    SEMILLAS.forEach((s) => FRANJAS.forEach((f) => {
      for (let d = 0; d < 7; d++) horarios.push({ semilla: s, franja: f, dia: d, estado: s === 'Yanne' && d === 2 && f !== 'Noche' ? 'Ocupada' : '' });
    }));

    const ahora = Date.now();
    const ideas = [
      { id: 'i3', fecha: new Date(ahora - 3600e3).toISOString(), autora: 'Mey', tipo: 'Plan nuevo', texto: 'Hagamos nuestra sesión de fotos con un color por semilla.', likes: 3 },
      { id: 'i2', fecha: new Date(ahora - 86400e3).toISOString(), autora: 'Yanne', tipo: 'Plan nuevo', texto: 'Una cápsula del tiempo: cada una escribe una carta para abrir en un año.', likes: 2 }
    ];
    return { ideas, planes, horarios };
  }

  let demo = null;

  function demoCall(action, d) {
    if (!demo) demo = demoDB();
    if (action === 'addIdea') {
      const texto = String(d.texto || '').trim().slice(0, 500);
      if (!texto) throw new Error('La idea está vacía');
      demo.ideas.unshift({ id: 'i' + Date.now(), fecha: new Date().toISOString(), autora: d.autora, tipo: d.tipo, texto, likes: 0 });
    } else if (action === 'likeIdea') {
      const i = demo.ideas.find((x) => x.id === d.id); if (i) i.likes++;
    } else if (action === 'addPlan') {
      demo.planes.push({ id: 'p' + Date.now(), nombre: String(d.nombre).slice(0, 120), lugar: 'Por definir', presupuesto: 'Por definir', estado: 'Pendiente', fecha: '' });
    } else if (action === 'setPlan') {
      const p = demo.planes.find((x) => x.id === d.id); if (p) { p.estado = d.estado; p.fecha = d.fecha || ''; }
    } else if (action === 'setHorario') {
      const h = demo.horarios.find((x) => x.semilla === d.semilla && x.franja === d.franja && Number(x.dia) === Number(d.dia));
      if (h) h.estado = d.estado;
    }
    return JSON.parse(JSON.stringify(demo));
  }

  async function call(action, data, key) {
    if (!window.CONFIG.API_URL) return demoCall(action, data || {});
    const res = await fetch(window.CONFIG.API_URL, {
      method: 'POST',
      // text/plain evita la verificación previa de CORS que Apps Script no soporta
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key, action, data: data || {} })
    });
    if (!res.ok) throw new Error('No se pudo conectar con la API');
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Error desconocido');
    return json.data;
  }

  window.API = { call, isDemo: () => !window.CONFIG.API_URL, SEMILLAS, FRANJAS };
})();
