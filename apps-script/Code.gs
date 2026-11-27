/**
 * API de Semillas de crecimiento — Google Apps Script
 *
 * Pasos:
 * 1. Crea un Google Sheet llamado "Semillas BD".
 * 2. Extensiones > Apps Script. Pega este archivo completo en Code.gs.
 * 3. Cambia CLAVE_INICIAL por la clave del grupo.
 * 4. Ejecuta la función setup() una vez (te pedirá permisos).
 * 5. Implementar > Nueva implementación > Aplicación web
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier usuario
 * 6. Copia la URL que termina en /exec y pégala en js/config.js.
 */

const CLAVE_INICIAL = 'cambia-esta-clave';

const SEMILLAS = ['Kah', 'Rafa', 'Yanne', 'Mey'];
const TIPOS = ['Plan nuevo', 'Lugar para ir', 'Comentario'];
const ESTADOS_PLAN = ['Pendiente', 'Planeado', 'Hecho'];
const FRANJAS = ['Mañana', 'Tarde', 'Noche'];
const ESTADOS_HORARIO = ['', 'Libre', 'Ocupada'];

const HOJAS = {
  Ideas: ['id', 'fecha', 'autora', 'tipo', 'texto', 'likes'],
  Planes: ['id', 'nombre', 'lugar', 'presupuesto', 'estado', 'fecha'],
  Horarios: ['semilla', 'franja', 'dia', 'estado']
};

const PLANES_INICIALES = [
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
];

/* ---------- Instalación (ejecutar una vez) ---------- */

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HOJAS).forEach(function (nombre) {
    const hoja = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    if (hoja.getLastRow() === 0) {
      hoja.appendRow(HOJAS[nombre]);
      hoja.setFrozenRows(1);
      hoja.getRange(1, 1, 1, HOJAS[nombre].length).setFontWeight('bold');
    }
  });

  const planes = ss.getSheetByName('Planes');
  if (planes.getLastRow() === 1) {
    const filas = PLANES_INICIALES.map(function (p, i) {
      return ['p' + (i + 1), p[0], p[1], p[2], p[3], ''];
    });
    planes.getRange(2, 1, filas.length, 6).setValues(filas);
  }

  const horarios = ss.getSheetByName('Horarios');
  if (horarios.getLastRow() === 1) {
    const filas = [];
    SEMILLAS.forEach(function (s) {
      FRANJAS.forEach(function (f) {
        for (let d = 0; d < 7; d++) {
          const ocupada = s === 'Yanne' && d === 2 && f !== 'Noche';
          filas.push([s, f, d, ocupada ? 'Ocupada' : '']);
        }
      });
    });
    horarios.getRange(2, 1, filas.length, 4).setValues(filas);
  }

  const hojaInicial = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (hojaInicial && ss.getSheets().length > 1) ss.deleteSheet(hojaInicial);

  PropertiesService.getScriptProperties().setProperty('GROUP_KEY', CLAVE_INICIAL);
  Logger.log('Listo. Clave del grupo: ' + CLAVE_INICIAL);
}

/* ---------- Endpoints ---------- */

function doGet() {
  return json({ ok: true, mensaje: 'API Semillas activa' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'Solicitud inválida' });
  }

  const clave = PropertiesService.getScriptProperties().getProperty('GROUP_KEY');
  if (!clave || body.key !== clave) return json({ ok: false, error: 'Clave incorrecta' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = body.data || {};
    switch (body.action) {
      case 'getAll': break;
      case 'addIdea': addIdea(d); break;
      case 'likeIdea': likeIdea(d); break;
      case 'addPlan': addPlan(d); break;
      case 'setPlan': setPlan(d); break;
      case 'setHorario': setHorario(d); break;
      default: return json({ ok: false, error: 'Acción desconocida' });
    }
    return json({ ok: true, data: getAll() });
  } catch (err) {
    return json({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Acciones ---------- */

function getAll() {
  return {
    ideas: leer('Ideas').reverse(),
    planes: leer('Planes'),
    horarios: leer('Horarios')
  };
}

function addIdea(d) {
  validar(SEMILLAS.indexOf(d.autora) >= 0, 'Autora no válida');
  validar(TIPOS.indexOf(d.tipo) >= 0, 'Tipo no válido');
  const texto = limpiar(d.texto, 500);
  validar(texto.length > 0, 'La idea está vacía');
  hoja('Ideas').appendRow([Utilities.getUuid(), new Date().toISOString(), d.autora, d.tipo, texto, 0]);
}

function likeIdea(d) {
  const fila = buscarFila('Ideas', function (r) { return r[0] === d.id; });
  validar(fila > 0, 'Idea no encontrada');
  const celda = hoja('Ideas').getRange(fila, 6);
  celda.setValue(Number(celda.getValue() || 0) + 1);
}

function addPlan(d) {
  const nombre = limpiar(d.nombre, 120);
  validar(nombre.length > 0, 'El plan está vacío');
  hoja('Planes').appendRow(['p' + Date.now(), nombre, limpiar(d.lugar || 'Por definir', 120), limpiar(d.presupuesto || 'Por definir', 40), 'Pendiente', '']);
}

function setPlan(d) {
  validar(ESTADOS_PLAN.indexOf(d.estado) >= 0, 'Estado no válido');
  const fecha = d.fecha || '';
  validar(fecha === '' || /^\d{4}-\d{2}-\d{2}$/.test(fecha), 'Fecha no válida');
  const fila = buscarFila('Planes', function (r) { return r[0] === d.id; });
  validar(fila > 0, 'Plan no encontrado');
  hoja('Planes').getRange(fila, 5, 1, 2).setValues([[d.estado, fecha]]);
}

function setHorario(d) {
  validar(SEMILLAS.indexOf(d.semilla) >= 0, 'Semilla no válida');
  validar(FRANJAS.indexOf(d.franja) >= 0, 'Franja no válida');
  validar(ESTADOS_HORARIO.indexOf(d.estado) >= 0, 'Estado no válido');
  const dia = Number(d.dia);
  validar(dia >= 0 && dia <= 6, 'Día no válido');
  const fila = buscarFila('Horarios', function (r) {
    return r[0] === d.semilla && r[1] === d.franja && Number(r[2]) === dia;
  });
  if (fila > 0) hoja('Horarios').getRange(fila, 4).setValue(d.estado);
  else hoja('Horarios').appendRow([d.semilla, d.franja, dia, d.estado]);
}

/* ---------- Utilidades ---------- */

function hoja(nombre) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
}

function leer(nombre) {
  const valores = hoja(nombre).getDataRange().getValues();
  const cab = valores.shift();
  return valores.map(function (fila) {
    const o = {};
    cab.forEach(function (c, i) {
      const v = fila[i];
      o[c] = v instanceof Date ? Utilities.formatDate(v, 'America/Lima', c === 'fecha' && nombre === 'Planes' ? 'yyyy-MM-dd' : "yyyy-MM-dd'T'HH:mm:ss") : v;
    });
    return o;
  });
}

function buscarFila(nombre, condicion) {
  const valores = hoja(nombre).getDataRange().getValues();
  for (let i = 1; i < valores.length; i++) {
    if (condicion(valores[i])) return i + 1;
  }
  return -1;
}

function limpiar(texto, max) {
  let t = String(texto || '').trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t; // evita que el Sheet lo lea como fórmula
  return t;
}

function validar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
