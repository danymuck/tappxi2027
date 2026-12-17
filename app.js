/* TAPPXI 2027 — la app. Lee y guarda en la hoja a través de Apps Script. */
'use strict';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Claves propias: las de la app actual (mismo dominio) solo se leen, nunca se cambian
const K = { clave: 'tappxi27_clave', datos: 'tappxi27_datos', wa: 'tappxi27_wa', objetivo: 'tappxi27_objetivo', otros: 'tappxi27_otros', fotos: 'tappxi27_fotos' };

const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* modo privado */ } };
const quitar = k => { try { localStorage.removeItem(k); } catch (e) { /* modo privado */ } };

// Estilos de la vista de años anteriores (van aquí para no tocar estilos.css)
document.head.insertAdjacentHTML('beforeend', `<style>
.franja-anio{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px 8px 14px;border-radius:14px;border:1px solid rgba(180,155,255,0.35);background:rgba(124,58,237,0.16);font-size:13px;font-weight:700;color:#D6CCFF}
.meses.anios{grid-template-columns:repeat(auto-fit,minmax(90px,1fr))}
.por-clasificar[role="alert"] small+small{margin-top:2px}
.visor.ajustada{flex:none !important;min-height:0;margin-top:auto;aspect-ratio:var(--r);width:min(100%,340px,calc(56svh * var(--r)))}
.visor.ajustada img{object-fit:cover}
.leyendo-pie{margin-bottom:auto}
#guardado-pop{position:fixed;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,0.55)}
#guardado-pop>div{width:min(100%,320px);display:flex;flex-direction:column;align-items:center;gap:10px;padding:22px 20px;border-radius:22px;background:#1A1329;border:1px solid rgba(180,155,255,0.45);box-shadow:0 12px 40px rgba(0,0,0,0.6);text-align:center}
#guardado-pop .ok{width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,#C4A6FF,#7C3AED)}
#guardado-pop strong{font-size:19px}
#guardado-pop p{margin:0;font-size:14px;color:#CBBEEF}
#guardado-pop button{margin-top:6px;min-height:46px;width:100%}
#pregunta-pop{position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,0.6)}
#pregunta-pop>div{width:min(100%,340px);display:flex;flex-direction:column;gap:8px;padding:22px 20px 18px;border-radius:22px;background:#1A1329;border:1px solid rgba(180,155,255,0.45);box-shadow:0 12px 40px rgba(0,0,0,0.6);text-align:center}
#pregunta-pop strong{font-size:18px}
#pregunta-pop p{margin:0;font-size:14px;color:#CBBEEF}
#pregunta-pop .botones{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
#pregunta-pop .botones button{min-height:48px;font-size:15px}
#pregunta-pop .peligro{border:0;border-radius:18px;background:#B4233C;color:#fff;font-weight:800}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
input,textarea,select{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
.fila-luz{align-items:flex-start}
.fila-luz h2{line-height:24px;margin:0}
.cifra-luz{display:flex;flex-direction:column;align-items:flex-end;gap:1px}
.cifra-luz strong{line-height:24px}
.desvio{font-size:11.5px;font-weight:700;color:var(--suave)}
.foto-marco:not(.ampliada) img{width:100%;height:max(100%,430px);max-width:none;max-height:none;object-fit:cover}
</style>`);

const app = document.getElementById('app');
const capa = document.getElementById('capa');
// datos: lo que se ve; actual: la hoja de este año; otros: años anteriores (solo consulta); verAnio: el que se está viendo
const E = { datos: null, actual: null, otros: {}, verAnio: null, mes: null, lunes: null, camara: null, turno: 0, momento: 0, luzDias: false, pidiendo: 0, cambios: 0 };


/* ═════════ Utilidades ═════════ */

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function num(n, dec = 0) {
  const [ent, frac] = Math.abs(n).toFixed(dec).split('.');
  const signo = n < 0 && (Number(ent) || Number(frac)) ? '-' : '';
  return signo + ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (frac ? ',' + frac : '');
}
const eur = n => num(n) + ' €';
const eur2 = n => num(n, 2) + ' €';
const importe = n => (Number.isInteger(n) ? eur(n) : eur2(n));

function numeroDe(texto) {
  let t = String(texto || '').replace(/[€\s]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return Number(t) || 0;
}

const dos = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
const fecha = s => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
const hoy = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const sumarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const diasEntre = (a, b) => Math.round((b - a) / 864e5);
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
const fechaCorta = s => Number(s.slice(8, 10)) + ' ' + MES[Number(s.slice(5, 7)) - 1];
const fechaLarga = s => { const d = fecha(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()].toLowerCase(); };

const svg = (d, tam = 22) => `<svg aria-hidden="true" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONO = {
  campana: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  gastos: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  hoja: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 9v12"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  adelante: '<path d="M9 5l7 7-7 7"/>',
  abajo: '<path d="M6 9l6 6 6-6"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  enviar: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  rayo: '<path d="M13 3L5 14h6l-1 7 9-12h-6z"/>',
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  coche: '<path d="M5 17v-5l2-5h10l2 5v5zM5 12h14M10 4h4M7 17v2M17 17v2"/>',
  papelera: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  hecho: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};

// Vibraciones: solo en momentos con significado (en Android; donde no se puede, no hace nada)
const VIBRA = { foto: [25], guardado: [35, 70, 35], borrar: [60], error: [90, 60, 90, 60, 90] };
function vibrar(tipo) {
  try { if (navigator.vibrate) navigator.vibrate(VIBRA[tipo]); } catch (e) { /* sin vibración */ }
}

let relojAviso;
function avisar(texto) {
  const caja = document.getElementById('aviso');
  caja.textContent = texto;
  caja.hidden = false;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => { caja.hidden = true; }, 4500);
}


/* ═════════ Conexión ═════════ */

async function llamar(accion, extra) {
  const resp = await fetch(window.TAPPXI_URL, {
    method: 'POST',
    body: JSON.stringify(Object.assign({ action: accion, clave: leer(K.clave) }, extra))
  });
  const json = await resp.json();
  if (!json.ok && json.error === 'Clave incorrecta') {
    quitar(K.clave);
    quitar(K.datos);
    quitar(K.otros);
    E.datos = E.actual = null;
    E.otros = {};
    E.verAnio = null;
    pantallaEntrada('La contraseña no es correcta');
    throw new Error('clave');
  }
  return json;
}

async function actualizar() {
  const cambios = E.cambios;
  const d = await llamar('datos');
  if (!d.ok) throw new Error(d.error || 'Error al leer la hoja');
  // Pedida antes de guardar un ticket: trae datos viejos. La que se pide después del guardado trae los buenos
  if (cambios !== E.cambios) return;
  const cambioDeAnio = E.actual && E.actual.anio !== d.anio;
  E.actual = d;
  E.momento = Date.now();
  guardar(K.datos, JSON.stringify(d));
  if (cambioDeAnio) E.verAnio = null;
  ponerVista();
  if (E.mes === null || cambioDeAnio) { E.mes = mesInicial(); E.lunes = null; }
  traerAnterior();
}

// Lo que se ve: este año, o uno anterior con los avisos, el banco y la luz de ahora
function ponerVista() {
  const otro = E.verAnio && E.otros[E.verAnio];
  E.datos = otro ? Object.assign({}, E.actual, { anio: otro.anio, dias: otro.dias, gastos: otro.gastos, pasado: true }) : E.actual;
}

async function traerAnio(a) {
  const r = await llamar('datosAnio', { anio: a });
  if (!r.ok) throw new Error(r.error || 'No pude leer ' + a);
  r.traido = Date.now();
  E.otros[a] = r;
  guardar(K.otros, JSON.stringify(E.otros));
  return r;
}

// El año pasado, para comparar cada mes con el mismo del año anterior. Se trae sin esperar, como mucho cada 12 h
function traerAnterior() {
  const a = E.actual.anio - 1;
  if (!(E.actual.anios || []).includes(a)) return;
  if (E.otros[a] && Date.now() - (E.otros[a].traido || 0) < 12 * 36e5) return;
  traerAnio(a).then(() => { if (ruta() === 'inicio' && !E.verAnio) pintar(); }).catch(() => {});
}

async function verAnio(a) {
  capa.hidden = true;
  if (a === E.actual.anio) a = null;
  if (a && !E.otros[a]) {
    avisar('Cargando ' + a + '…');
    try { await traerAnio(a); } catch (e) { if (e.message !== 'clave') avisar('No pude leer ' + a); return; }
  }
  E.verAnio = a;
  ponerVista();
  E.mes = mesInicial();
  E.lunes = null;
  pintar();
}

const VISTAS_DE_OTRO_ANIO = ['inicio', 'gastos', 'anio'];

const ruta = () => location.hash.slice(1) || 'inicio';
const DE_LECTURA = ['inicio', 'gastos', 'pendientes', 'anio', 'tareas'];

async function refrescar() {
  E.pidiendo++;
  try {
    await actualizar();
    if (DE_LECTURA.includes(ruta()) && !document.querySelector('#form-tarea:not([hidden])')) pintar();
  } catch (e) {
    if (e.message === 'clave') return;
    if (E.datos) avisar('Sin conexión: ves los últimos datos guardados');
    else pantallaError(e.message);
  } finally {
    E.pidiendo--;
  }
}


/* ═════════ Cálculos (las mismas fórmulas que la pestaña RESUMEN) ═════════ */

const anio = () => E.datos.anio;
const diasDelMes = m => new Date(anio(), m + 1, 0).getDate();
const enCurso = m => anio() === hoy().getFullYear() && m === hoy().getMonth();
const filasDelMes = m => E.datos.dias.filter(d => Number(d.f.slice(5, 7)) - 1 === m);
const porDia = () => new Map(E.datos.dias.map(d => [d.f, d]));

function resumen(m) {
  const r = { total: 0, tpv: 0, pend: 0, km: 0, serv: 0, min: 0, dias: 0, gastos: 0 };
  for (const d of filasDelMes(m)) {
    if (d.rec > 0) { r.total += d.rec; r.dias++; }
    r.tpv += d.tpv; r.pend += d.pend; r.km += d.km; r.serv += d.serv; r.min += d.min;
  }
  r.gastos = E.datos.gastos.reduce((t, g) => t + (g.meses[m] || 0), 0);
  r.neto = r.total - r.gastos;
  r.porDia = r.dias ? r.total / r.dias : 0;
  r.porHora = r.min ? r.total / (r.min / 60) : 0;
  r.porServicio = r.serv ? (r.total - r.pend) / r.serv : 0;
  return r;
}

const hayDatos = m => resumen(m).total > 0;

function mesInicial() {
  const ahora = hoy();
  if (anio() === ahora.getFullYear()) return ahora.getMonth();
  if (anio() > ahora.getFullYear()) return 0;
  for (let m = 11; m >= 0; m--) if (hayDatos(m)) return m;
  return 11;
}

function acumulado(m) {
  const porFecha = new Array(diasDelMes(m)).fill(0);
  filasDelMes(m).forEach(d => { porFecha[Number(d.f.slice(8)) - 1] += d.rec > 0 ? d.rec : 0; });
  let suma = 0;
  return porFecha.map(v => (suma += v));
}

// Lo mismo con los días de otro año (para comparar con el mismo mes del año anterior)
function acumuladoDe(datos, m) {
  const porFecha = new Array(new Date(datos.anio, m + 1, 0).getDate()).fill(0);
  datos.dias.filter(d => Number(d.f.slice(5, 7)) - 1 === m)
    .forEach(d => { porFecha[Number(d.f.slice(8)) - 1] += d.rec > 0 ? d.rec : 0; });
  let suma = 0;
  return porFecha.map(v => (suma += v));
}

// Hasta qué día contar: en el mes en curso, hoy (o el último día con datos si va por delante)
function ultimoDia(m) {
  if (!enCurso(m)) return diasDelMes(m);
  const conDatos = filasDelMes(m).filter(d => d.rec > 0).map(d => Number(d.f.slice(8)));
  return Math.max(hoy().getDate(), ...conDatos);
}

const objetivo = () => numeroDe(leer(K.objetivo));

function diasHasta(t) { return diasEntre(hoy(), fecha(t.fecha)); }
const tareaAvisa = t => !t.done && t.fecha && t.alerta && diasHasta(t) <= (t.diasAntes || 7);


/* ═════════ Piezas comunes ═════════ */

const porClasificar = () => (E.datos && E.datos.pendientesBanco) || [];

function avisoBanco() {
  const b = E.datos && E.datos.banco;
  if (!b || !b.conectado) return '';
  const dias = diasEntre(hoy(), fecha(b.hasta));
  if (!b.fallo && dias > 7) return '';
  const titulo = dias < 0 ? 'El permiso del banco ha caducado'
    : b.fallo ? 'No puedo leer el banco'
    : 'El permiso del banco caduca ' + (dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : 'en ' + dias + ' días');
  return `<a href="#ajustes" class="por-clasificar">${svg(ICONO.campana, 20)}<span><strong>${titulo}</strong><small>Toca para renovarlo</small></span>${svg(ICONO.adelante, 18)}</a>`;
}

// Procesos automáticos (TPV, banco, luz) que han fallado: salen en Inicio hasta que se arreglan
function avisoAutomaticos() {
  const lista = (E.actual && E.actual.alertas) || [];
  if (!lista.length) return '';
  return `<div class="por-clasificar" role="alert">${svg(ICONO.campana, 20)}<span><strong>Algo automático ha fallado</strong>${lista.map(a => `<small>${esc(a.que)}: ${esc(a.texto)}</small>`).join('')}</span></div>`;
}

// Al ver un año anterior: aviso fijo y vuelta al actual
function franjaAnio() {
  if (!E.datos.pasado) return '';
  return `<div class="franja-anio"><span>Viendo ${anio()} · solo consulta</span><button class="mini" data-accion="ver-anio" data-anio="${E.actual.anio}">Volver a ${E.actual.anio}</button></div>`;
}

function avisoCargos() {
  const n = porClasificar().length;
  return avisoBanco() + (n ? `<a href="#clasificar" class="por-clasificar">${svg(ICONO.campana, 20)}<span><strong>${n === 1 ? '1 cargo' : n + ' cargos'} por clasificar</strong><small>Toca para decir dónde va${n === 1 ? '' : 'n'}</small></span>${svg(ICONO.adelante, 18)}</a>` : '');
}

function nav(activo) {
  const chapa = (id) => (id === 'gastos' && porClasificar().length ? `<span class="chapa">${porClasificar().length}</span>` : '');
  const item = (id, texto, icono) => `<a href="#${id}" class="${activo === id ? 'activo' : ''}">${svg(ICONO[icono])}${chapa(id)}${texto}</a>`;
  const hoja = E.datos && E.datos.hoja;
  return `<nav>
    ${item('inicio', 'Inicio', 'inicio')}
    ${item('gastos', 'Gastos', 'gastos')}
    <a href="#escanear" class="camara" aria-label="Escanear ticket">${svg(ICONO.camara, 33)}</a>
    ${item('pendientes', 'Pendientes', 'reloj')}
    <a ${hoja ? `href="${esc(hoja)}" target="_blank" rel="noopener"` : 'href="#" data-accion="sin-hoja"'}>${svg(ICONO.hoja)}Hoja</a>
  </nav>`;
}

const cabeceraVolver = (destino, titulo, sub) => `<header class="volver">
  <a href="#${destino}" class="redondo" aria-label="Volver">${svg(ICONO.atras, 20)}</a>
  <div><h1>${titulo}</h1>${sub ? `<span class="sub">${sub}</span>` : ''}</div></header>`;

function poner(html) {
  const anterior = app.querySelector('.vista');
  const mismo = anterior && anterior.dataset.ruta === ruta();
  const scroll = mismo ? anterior.scrollTop : 0;
  app.innerHTML = html;
  const vista = app.querySelector('.vista');
  if (vista) { vista.dataset.ruta = ruta(); vista.scrollTop = scroll; }
}

function elegirMes() {
  const anios = [E.actual.anio, ...(E.actual.anios || [])];
  capa.innerHTML = `<div class="hoja-meses" role="dialog" aria-label="Elegir mes">
    <div class="fila"><h2>Mes de ${anio()}</h2><button class="redondo" data-accion="cerrar-capa" aria-label="Cerrar">${svg(ICONO.cerrar, 18)}</button></div>
    ${anios.length > 1 ? `<div class="meses anios">${anios.map(a => `<button data-accion="ver-anio" data-anio="${a}" class="${a === anio() ? 'activo' : ''}">${a}</button>`).join('')}</div>` : ''}
    <div class="meses">${MESES.map((n, m) => `<button data-accion="mes" data-mes="${m}" class="${m === E.mes ? 'activo' : (hayDatos(m) || resumen(m).gastos ? '' : 'sin')}">${n}</button>`).join('')}</div>
  </div>`;
  capa.hidden = false;
}


/* ═════════ Inicio ═════════ */

function tarta(parteTPV, hayTotal) {
  const cx = 80, cy = 44, rx = 66, ry = 36, h = 18;
  const rad = g => g * Math.PI / 180;
  const p = (g, dx = 0, dy = 0) => [(cx + dx + rx * Math.cos(rad(g))).toFixed(1), (cy + dy + ry * Math.sin(rad(g))).toFixed(1)];
  const defs = `<defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B79CFF"/><stop offset="1" stop-color="#7C3AED"/></linearGradient><linearGradient id="tw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6027C4"/><stop offset="1" stop-color="#3A1487"/></linearGradient><linearGradient id="e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6F3FF"/><stop offset="1" stop-color="#CFC2FF"/></linearGradient><linearGradient id="ew" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A491E6"/><stop offset="1" stop-color="#7562B8"/></linearGradient><radialGradient id="s"><stop offset="0.55" stop-color="#7C3AED" stop-opacity="0.28"/><stop offset="1" stop-color="#7C3AED" stop-opacity="0"/></radialGradient></defs><ellipse cx="85" cy="68" rx="76" ry="35" fill="url(#s)"/>`;

  // Pared visible de un arco: solo la mitad delantera (0°–180°)
  const pared = (a, b, dx, dy, color) => {
    let out = '';
    for (const base of [-360, 0, 360]) {
      const i = Math.max(a, base), f = Math.min(b, base + 180);
      if (f - i < 0.5) continue;
      const [x1, y1] = p(i, dx, dy), [x2, y2] = p(f, dx, dy);
      out += `<path d="M${x1} ${y1}A${rx} ${ry} 0 0 1 ${x2} ${y2}L${x2} ${+y2 + h}A${rx} ${ry} 0 0 0 ${x1} ${+y1 + h}Z" fill="${color}"/>`;
    }
    return out;
  };
  const disco = color => `${pared(0, 180, 0, 0, color === 'e' ? 'url(#ew)' : 'url(#tw)')}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${color})"/>`;
  const texto = (g, dx, dy, t, color) => `<text x="${(cx + dx + rx * 0.55 * Math.cos(rad(g))).toFixed(1)}" y="${(cy + dy + ry * 0.55 * Math.sin(rad(g)) + 5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="${color}">${t}</text>`;

  let cuerpo;
  const pct = Math.round(parteTPV * 100);
  if (!hayTotal) {
    cuerpo = `<ellipse cx="80" cy="62" rx="66" ry="36" fill="#17131F"/><ellipse cx="80" cy="44" rx="66" ry="36" fill="#221D2E"/>`;
  } else if (pct <= 0) {
    cuerpo = disco('e') + texto(90, 0, -14, '0 % TPV', '#2A1670');
  } else if (pct >= 100) {
    cuerpo = disco('t') + texto(90, 0, -14, '100 %', '#FFFFFF');
  } else {
    const arco = 360 * (1 - parteTPV), a = 36 - arco / 2, b = 36 + arco / 2;
    const dx = 5.7, dy = 2.3;
    const [x1, y1] = p(a), [x2, y2] = p(b);
    const corte = (x, y) => `<path d="M${cx} ${cy}L${x} ${y}L${x} ${+y + h}L${cx} ${cy + h}Z" fill="#4A1B9E"/>`;
    cuerpo = corte(x1, y1) + corte(x2, y2)
      + pared(b, a + 360, 0, 0, 'url(#tw)')
      + `<path d="M${cx} ${cy}L${x2} ${y2}A${rx} ${ry} 0 ${360 - arco > 180 ? 1 : 0} 1 ${x1} ${y1}Z" fill="url(#t)"/>`
      + pared(a, b, dx, dy, 'url(#ew)')
      + `<path d="M${cx + dx} ${cy + dy}L${p(a, dx, dy).join(' ')}A${rx} ${ry} 0 ${arco > 180 ? 1 : 0} 1 ${p(b, dx, dy).join(' ')}Z" fill="url(#e)"/>`
      + (pct >= 12 ? texto(216, 0, 0, pct + ' %', '#FFFFFF') : '')
      + (100 - pct >= 12 ? texto(36, dx, dy, (100 - pct) + ' %', '#2A1670') : '');
  }
  const etiqueta = hayTotal ? `${pct} por ciento con TPV y ${100 - pct} por ciento en efectivo` : 'Sin datos';
  return `<svg role="img" aria-label="${etiqueta}" width="148" height="94" viewBox="0 0 164 104" style="flex:none">${defs}${cuerpo}</svg>`;
}

// Días que quedan por trabajar este mes: libras los domingos. Si hoy aún no hay ticket, hoy también cuenta
function diasPorTrabajar(m) {
  const h = hoy();
  const conTicketHoy = filasDelMes(m).some(d => d.rec > 0 && Number(d.f.slice(8)) === h.getDate());
  let quedan = 0;
  for (let dia = h.getDate() + (conTicketHoy ? 1 : 0); dia <= diasDelMes(m); dia++) {
    if (new Date(h.getFullYear(), h.getMonth(), dia).getDay() !== 0) quedan++;
  }
  return quedan;
}

function ritmo(m, r) {
  const ancho = Math.max(260, Math.min(app.clientWidth || 390, 480) - 62);
  const alto = 84, base = 80, techo = 8;
  const n = diasDelMes(m);
  const actual = acumulado(m);
  const hasta = ultimoDia(m);
  const previo = m > 0 && hayDatos(m - 1) ? acumulado(m - 1) : null;
  const meta = objetivo();
  const llevado = actual[hasta - 1] || 0;
  // Cierre previsto: lo que llevas + la media de los días trabajados por los días que quedan (a partir de 3 días trabajados)
  const prevision = enCurso(m) && r.dias >= 3 ? r.total + r.porDia * diasPorTrabajar(m) : 0;
  const max = Math.max(llevado, previo ? previo[previo.length - 1] : 0, meta, prevision, 1);
  const x = i => (4 + i * (ancho - 8) / (n - 1)).toFixed(1);
  const y = v => (base - v / max * (base - techo)).toFixed(1);
  const linea = vals => vals.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join('');

  const camino = linea(actual.slice(0, hasta));
  let dibujo = `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A78BFA" stop-opacity="0.55"/><stop offset="1" stop-color="#7C3AED" stop-opacity="0"/></linearGradient><linearGradient id="trazo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${ancho}" y2="0"><stop offset="0" stop-color="#7C3AED"/><stop offset="1" stop-color="#D6CCFF"/></linearGradient></defs>`;
  if (meta) dibujo += `<path d="M4 ${y(meta)}H${ancho - 4}" stroke="#FBBF24" stroke-width="1.5" stroke-dasharray="2 4" fill="none"/>`;
  dibujo += `<path d="M4 ${base}H${ancho - 4}" stroke="rgba(255,255,255,0.12)" fill="none"/>`;
  if (previo) dibujo += `<path d="${linea(Array.from({ length: n }, (_, i) => previo[Math.min(i, previo.length - 1)]))}" stroke="#77738A" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/>`;
  if (r.total > 0) {
    const fx = x(hasta - 1), fy = y(llevado);
    dibujo += `<path d="${camino}L${fx} ${base}L4 ${base}Z" fill="url(#area)"/>
      <path d="${camino}" stroke="#8B5CF6" stroke-opacity="0.3" stroke-width="7" fill="none" stroke-linejoin="round"/>
      <path d="${camino}" stroke="url(#trazo)" stroke-width="2.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (prevision && hasta < n) dibujo += `<path d="M${fx} ${fy}L${x(n - 1)} ${y(prevision)}" stroke="#D6CCFF" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round" fill="none"/>`;
    dibujo += `<circle cx="${fx}" cy="${fy}" r="8" fill="#C4B5FD" fill-opacity="0.3"/><circle cx="${fx}" cy="${fy}" r="4" fill="#fff"/>`;
  }

  let diferencia = '';
  if (previo && r.total > 0) {
    const d = llevado - previo[Math.min(hasta, previo.length) - 1];
    const comparar = enCurso(m) ? d : r.total - previo[previo.length - 1];
    diferencia = `<span style="margin-left:auto;font-weight:800;color:var(--${comparar >= 0 ? 'sube' : 'baja'})">${comparar >= 0 ? '+' : '−'}${eur(Math.abs(comparar))} que en ${MES[m - 1]}</span>`;
  }
  const guia = (estilo, texto) => `<span><i style="border-top:${estilo}"></i>${texto}</span>`;
  return `<section class="tarjeta ritmo">
    <div class="fila"><h2>Ritmo del mes</h2><span class="sub">${prevision && hasta < n ? `Cierre previsto <strong style="font-size:13px;color:var(--claro)">≈ ${eur(Math.round(prevision / 10) * 10)}</strong>` : ''}</span></div>
    <svg role="img" aria-label="Facturación acumulada del mes: ${eur(r.total)}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" preserveAspectRatio="none">${dibujo}</svg>
    <div class="ejes"><span>1 ${MES[m]}</span><span>${Math.round(n / 2)}</span><span>${n}</span></div>
    <div class="guias">${guia('2.5px solid #A78BFA', MESES[m])}${previo ? guia('1.5px dashed #77738A', MESES[m - 1]) : ''}${meta ? guia('1.5px dotted #FBBF24', 'Objetivo') : ''}${diferencia}</div>
  </section>`;
}

const lunesDe = d => sumarDias(d, -((d.getDay() + 6) % 7));

function lunesInicial(m) {
  if (enCurso(m)) return lunesDe(hoy());
  const conDatos = filasDelMes(m).filter(d => d.rec > 0).map(d => d.f).sort();
  return lunesDe(conDatos.length ? fecha(conDatos[conDatos.length - 1]) : new Date(anio(), m + 1, 0));
}

function semana() {
  const dias = porDia();
  if (!E.lunes) E.lunes = lunesInicial(E.mes);
  const lunes = E.lunes;
  const ahora = hoy();
  const deAhora = lunesDe(ahora);
  const valor = d => { const f = dias.get(iso(d)); return f && f.rec > 0 ? f.rec : 0; };
  const fechas = [0, 1, 2, 3, 4, 5, 6].map(i => sumarDias(lunes, i));
  const vals = fechas.map(valor);
  const total = vals.reduce((a, b) => a + b, 0);
  const esta = +lunes === +deAhora;
  const cuantos = esta ? (ahora.getDay() + 6) % 7 + 1 : 7;
  const anterior = fechas.slice(0, cuantos).reduce((t, d) => t + valor(sumarDias(d, -7)), 0);
  const max = Math.max(1, ...E.datos.dias.map(d => d.rec));
  const hace = diasEntre(lunes, deAhora) / 7;
  const fin = fechas[6];
  const rango = lunes.getMonth() === fin.getMonth()
    ? `${lunes.getDate()} – ${fin.getDate()} ${MES[fin.getMonth()]}`
    : `${lunes.getDate()} ${MES[lunes.getMonth()]} – ${fin.getDate()} ${MES[fin.getMonth()]}`;
  const titulo = esta ? 'Esta semana' : (hace === 1 ? 'Semana pasada' : 'Semana');
  const ultimoDato = E.datos.dias.filter(d => d.rec > 0).reduce((u, d) => (d.f > u ? d.f : u), '');
  const tope = lunesDe(new Date(Math.max(ultimoDato ? fecha(ultimoDato) : 0, Math.min(ahora, new Date(anio(), 11, 31)))));
  let delta = '';
  if (anterior > 0 && total > 0) {
    const pct = Math.round((total - anterior) / anterior * 100);
    delta = `<span class="delta ${pct >= 0 ? 'sube' : 'baja'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)} %</span>`;
  }
  const columnas = fechas.map((d, i) => {
    const v = vals[i];
    const esHoy = +d === +ahora;
    const texto = v ? num(v) : (d < ahora && d.getFullYear() === anio() ? 'libre' : '');
    const cilindro = v
      ? `<div class="cilindro ${esHoy ? 'fuerte' : ''}" style="height:${Math.max(6, Math.round(v / max * 50))}px"><div class="luz"></div><div class="cuerpo"></div><div class="tapa"></div></div>`
      : '<div class="cilindro nada"><div class="tapa"></div></div>';
    return `<div class="col ${v ? 'hay' : ''}" aria-label="${fechaLarga(iso(d))}: ${v ? eur2(v) : 'sin recaudación'}"><span>${texto}</span>${cilindro}<span class="letra ${esHoy ? 'hoy' : ''}">${'LMXJVSD'[i]}</span></div>`;
  }).join('');

  return `<section class="tarjeta semana">
    <div class="fila">
      <button class="flecha" data-accion="semana" data-paso="-7" aria-label="Semana anterior" ${lunes <= new Date(anio(), 0, 1) ? 'disabled' : ''}>${svg(ICONO.atras, 18)}</button>
      <div class="semana-total" aria-live="polite"><h2>${titulo} · ${rango}</h2><span style="display:flex;align-items:center;gap:8px"><strong>${eur(total)}</strong>${delta}</span></div>
      <button class="flecha" data-accion="semana" data-paso="7" aria-label="Semana siguiente" ${lunes >= tope ? 'disabled' : ''}>${svg(ICONO.adelante, 18)}</button>
    </div>
    <div class="columnas">${columnas}</div>
  </section>`;
}

function vInicio() {
  const m = E.mes;
  const r = resumen(m);
  const avisos = (E.datos.tareas || []).filter(tareaAvisa).length;
  const meta = objetivo();

  let delta = '';
  if (m > 0 && r.total > 0) {
    const previo = acumulado(m - 1);
    const base = enCurso(m) ? previo[Math.min(ultimoDia(m), previo.length) - 1] : previo[previo.length - 1];
    if (base > 0) {
      const pct = Math.round((r.total - base) / base * 100);
      delta = `<span class="delta ${pct >= 0 ? 'sube' : 'baja'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)} % vs ${MES[m - 1]}</span>`;
    }
  }
  let deltaAnio = ''; // mismo mes del año anterior: debajo de la cifra, para no quitarle sitio
  const pasado = E.otros[anio() - 1];
  if (pasado && r.total > 0) {
    const previo = acumuladoDe(pasado, m);
    const base = enCurso(m) ? previo[Math.min(ultimoDia(m), previo.length) - 1] : previo[previo.length - 1];
    if (base > 0) {
      const pct = Math.round((r.total - base) / base * 100);
      deltaAnio = `<span class="delta ${pct >= 0 ? 'sube' : 'baja'}" style="align-self:flex-start;margin-top:4px">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)} % vs ${MES[m]} ${pasado.anio}</span>`;
    }
  }

  let pie;
  if (meta) {
    const pct = Math.round(r.total / meta * 100);
    pie = `<div style="display:flex;flex-direction:column;gap:4px">
      <div class="fila nota"><span>Objetivo ${eur(meta)}</span><span><strong style="color:#fff">${pct} %</strong>${r.total < meta ? ' · faltan ' + eur(meta - r.total) : ' · conseguido'}</span></div>
      <div class="barra"><div style="width:${Math.min(100, pct)}%"></div></div></div>`;
  } else {
    pie = '<a class="nota" href="#ajustes">Poner un objetivo para el mes ›</a>';
  }

  let sinDatos = '';
  if (!r.total) {
    let otro = null;
    for (let i = 11; i >= 0; i--) if (i !== m && hayDatos(i)) { otro = i; break; }
    sinDatos = `<div class="fila nota"><span>Aún no hay datos en ${MESES[m].toLowerCase()}</span>${otro !== null ? `<button class="mini" data-accion="mes" data-mes="${otro}">Ver ${MESES[otro].toLowerCase()} ›</button>` : ''}</div>`;
  }

  const parte = r.total ? Math.min(1, r.tpv / r.total) : 0;
  const caja = (titulo, icono, valor, detalle) => `<div><small>${titulo}${svg(ICONO[icono], 13)}</small><strong>${valor}</strong><em>${detalle}</em></div>`;

  poner(`<div class="vista">
    <header>
      <div><div class="marca">TAPPXI</div><h1><button class="titulo-boton" data-accion="elegir-mes">${MESES[m]} ${anio()}${svg(ICONO.abajo, 16)}</button></h1></div>
      <div style="display:flex;gap:8px">
        <a href="#ajustes" class="redondo" aria-label="Ajustes">${svg(ICONO.ajustes, 20)}</a>
        <a href="#tareas" class="redondo" aria-label="Tareas, ${avisos} avisos">${svg(ICONO.campana)}${avisos ? `<span class="chapa">${avisos}</span>` : ''}</a>
      </div>
    </header>
    ${franjaAnio()}
    ${avisoAutomaticos()}
    ${avisoCargos()}

    <section class="destacado">
      <div class="fila" style="align-items:flex-start">
        <div style="display:flex;flex-direction:column"><span class="etiqueta">Ingresos de ${MESES[m].toLowerCase()}</span><span class="cifra grande">${eur(r.total)}</span>${deltaAnio}</div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px"><a href="#anio" class="mini">Ver año ›</a>${delta}</div>
      </div>
      <div class="par"><div><span>Neto</span><strong>${eur(r.neto)}</strong></div><div><span>Gastos</span><strong>${eur(r.gastos)}</strong></div></div>
      ${sinDatos || pie}
    </section>

    <section class="tarjeta reparto">
      ${tarta(parte, r.total > 0)}
      <div class="leyenda">
        <div><span class="clave"><span class="punto" style="background:linear-gradient(135deg,#B79CFF,#7C3AED)"></span>TPV</span><strong>${eur(r.tpv)}</strong></div>
        <div><span class="clave"><span class="punto" style="background:linear-gradient(135deg,#F6F3FF,#CFC2FF)"></span>Efectivo</span><strong>${eur(r.total - r.tpv)}</strong></div>
      </div>
    </section>

    <div class="tres cajas">
      ${caja('Por día', 'calendario', r.dias ? eur2(r.porDia) : '—', r.dias + (r.dias === 1 ? ' día' : ' días'))}
      ${caja('Por hora', 'reloj', r.min ? eur2(r.porHora) : '—', num(r.min / 60) + ' h')}
      ${caja('Por servicio', 'coche', r.serv ? eur2(r.porServicio) : '—', num(r.serv) + ' servicios')}
    </div>

    ${ritmo(m, r)}
    ${semana()}
  </div>${nav('inicio')}`);
}


/* ═════════ Gastos ═════════ */

// Luz del garaje por mes natural: kWh de Datadis y coste estimado (consumo + parte fija, con impuestos)
function bloqueLuz(L, LZ, m) {
  const ultima = LZ.ultimoDia ? fechaCorta(LZ.ultimoDia) : '';
  const nota = L.sinLectura
    ? `Faltan ${L.sinLectura} ${L.sinLectura === 1 ? 'día' : 'días'} por leer en Datadis${ultima ? ' (última lectura: ' + ultima + ')' : ''}; la parte fija ya cuenta.`
    : 'Mes completo leído en Datadis.';
  const filas = L.dias.slice().reverse().map(([d, k, e]) =>
    `<span>${DIAS[new Date(anio(), m, d).getDay()].slice(0, 3)} ${d}</span><span class="${k === null ? 'sin' : ''}">${k === null ? 'sin lectura' : num(k, 1) + ' kWh'}</span><b>${eur2(e)}</b>`).join('');
  return `
      <div class="par"><div><span>Garaje</span><strong>${num(L.kwh)} kWh</strong></div><div><span>Estimado</span><strong>${eur2(L.total)}</strong></div></div>
      <span class="sub">Consumo ${eur2(L.variable)} + parte fija ${eur2(L.fijo)}, con impuestos y a precios de Bualá. Es lo consumido en el mes; el cargo del banco (arriba) entra cuando lo cobran. ${nota}</span>
      ${LZ.fallo ? `<span class="sub aviso-luz">No he podido leer Datadis: ${esc(LZ.fallo)}</span>` : ''}
      <button type="button" class="enlace-luz" data-accion="luz-dias">${E.luzDias ? 'Ocultar el día a día' : 'Ver el día a día'}</button>
      ${E.luzDias ? `<div class="luz-tabla">${filas}</div>` : ''}`;
}

// Luz del garaje: estimación del recibo que se cobra a final de este mes (consumo del 19 del mes anterior al 18 de este)
function bloquePeriodos(LZ, m) {
  const mes = anio() + '-' + dos(m + 1);
  const p = LZ.periodos.find(x => x.hasta.slice(0, 7) === mes);
  if (!p) return '';
  const filas = p.dias.slice().reverse().map(([d, k, e]) =>
    `<span>${DIAS[fecha(d).getDay()].slice(0, 3)} ${fechaCorta(d)}</span><span>${num(k || 0, 1)} kWh</span><b>${eur2(e)}</b>`).join('');
  return `
      <div class="par"><div><span>Estimado</span><strong>${eur2(p.total)}</strong></div><div><span>Garaje</span><strong>${num(p.kwh)} kWh</strong></div></div>
      ${LZ.fallo ? `<span class="sub aviso-luz">No he podido leer Datadis: ${esc(LZ.fallo)}</span>` : ''}
      <button type="button" class="enlace-luz" data-accion="luz-dias">${E.luzDias ? 'Ocultar el día a día' : 'Ver el día a día'}</button>
      ${E.luzDias ? `<div class="luz-tabla">${filas}</div>` : ''}`;
}

function vGastos() {
  const m = E.mes;
  const r = resumen(m);
  const esLuz = g => /combustible|electri|luz/i.test(g.categoria);
  const luz = E.datos.gastos.filter(esLuz).reduce((t, g) => t + (g.meses[m] || 0), 0);
  const resto = E.datos.gastos.filter(g => !esLuz(g) && g.meses[m])
    .map(g => ({ nombre: g.categoria, valor: g.meses[m] }))
    .sort((a, b) => b.valor - a.valor);
  const max = resto.length ? resto[0].valor : 1;
  const parte = re => E.datos.gastos.filter(g => esLuz(g) && re.test(g.categoria)).reduce((t, g) => t + (g.meses[m] || 0), 0);
  const separadas = E.datos.gastos.some(g => /electricidad casa/i.test(g.categoria));
  const LZ = E.datos.luz || null;
  const L = LZ && LZ.meses ? LZ.meses[anio() + '-' + String(m + 1).padStart(2, '0')] : null;
  const kwh100 = L && r.km && L.kwh && !L.sinLectura ? num(L.kwh / r.km * 100, 1) : '—';
  // Arriba: hasta que llega el recibo de Bualá, lo estimado; cuando llega, lo cobrado y cuánto se desvió la estimación
  const P = LZ && LZ.periodos ? LZ.periodos.find(x => x.hasta.slice(0, 7) === anio() + '-' + dos(m + 1)) : null;
  const casa = parte(/casa/i);
  // En 2026 (Mi Taxi App) el recibo va dentro de Combustible: ahí no se suma la estimación, o contaría la luz dos veces
  const conCombustible = parte(/combustible/i) > 0;
  const sumaEstimado = P && !casa && !conCombustible;
  const luzCoche = sumaEstimado ? luz + P.total : luz;
  const marcaLuz = !P ? '' : casa
    ? `<span class="desvio">${casa - P.total >= 0 ? '+' : '−'}${eur2(Math.abs(casa - P.total))} vs estimado</span>`
    : sumaEstimado ? '<span class="desvio">estimado</span>' : '';

  poner(`<div class="vista">
    <header><div><div class="marca">TAPPXI</div><h1>Gastos</h1></div>
      <button class="pildora" data-accion="elegir-mes">${MESES[m]} ${anio()} ▾</button></header>
    ${franjaAnio()}
    ${avisoCargos()}
    <section class="destacado">
      <div style="display:flex;flex-direction:column"><span class="etiqueta">Gastos de ${MESES[m].toLowerCase()}</span><span class="cifra">${eur(r.gastos)}</span></div>
      <div class="par"><div><span>Luz</span><strong>${eur2(luz)}</strong></div><div><span>Resto</span><strong>${eur2(r.gastos - luz)}</strong></div></div>
    </section>
    <section class="tarjeta">
      <div class="fila fila-luz"><h2 style="display:flex;align-items:center;gap:7px"><span style="display:flex;color:var(--claro)">${svg(ICONO.rayo, 17)}</span>Electricidad del coche</h2><div class="cifra-luz"><strong style="font-size:18px;color:var(--claro)">${eur2(luzCoche)}</strong>${marcaLuz}</div></div>
      <div class="tres planas">
        <div><small>Kilómetros</small><strong>${num(r.km)}</strong></div>
        <div><small>kWh/100 km</small><strong>${kwh100}</strong></div>
        <div><small>€/100 km</small><strong>${r.km && luzCoche ? num(luzCoche / r.km * 100, 2) : '—'}</strong></div>
      </div>
      ${separadas ? `<div class="par"><div><span>En casa</span><strong>${eur2(parte(/casa/i))}</strong></div><div><span>Fuera</span><strong>${eur2(parte(/fuera/i))}</strong></div></div>` : ''}
      ${LZ && LZ.periodos ? bloquePeriodos(LZ, m)
        : L ? bloqueLuz(L, LZ, m) : (LZ ? '' : `<span class="sub">${separadas ? 'Los kWh' : 'Casa, fuera y kWh'}: cuando conectemos el cargador.</span>`)}
    </section>
    <section class="tarjeta">
      <h2>Resto de gastos</h2>
      ${resto.length ? resto.map(g => `<div class="linea-gasto"><div class="fila"><span>${esc(g.nombre)}</span><strong>${eur2(g.valor)}</strong></div><div class="barra"><div style="width:${Math.max(3, g.valor / max * 100)}%"></div></div></div>`).join('')
        : `<div class="vacio">No hay otros gastos apuntados en ${MESES[m].toLowerCase()}</div>`}
    </section>
  </div>${nav('gastos')}`);
}


/* ═════════ Clasificar un cargo del banco ═════════ */

function vClasificar() {
  const lista = porClasificar();
  const mov = lista[0];
  if (!mov) {
    poner(`<div class="vista amplia">${cabeceraVolver('gastos', 'Clasificar')}<div class="vacio">No queda nada por clasificar</div></div>`);
    return;
  }
  const opciones = E.datos.gastos.map(g => g.categoria).filter(n => !/^combustible$/i.test(n)).concat('No es gasto');
  const concepto = mov.concepto.replace(/\d{4}X{4,}\d{4}(\s+\d\d\.\d\d)?\s*/i, '');
  const devolucion = mov.importe < 0;

  poner(`<form class="vista amplia" id="form-clasificar">
    ${cabeceraVolver('gastos', 'Clasificar', lista.length > 1 ? 'Quedan ' + lista.length : '')}
    <section class="destacado">
      <span class="etiqueta">${mayus(fechaLarga(mov.fecha))}${mov.grande ? ' · cargo grande' : devolucion ? ' · devolución' : ''}</span>
      <span class="cifra">${eur2(Math.abs(mov.importe))}</span>
      <span class="concepto">${esc(concepto)}</span>
    </section>
    <h2>¿Dónde va?</h2>
    <div class="opciones">${opciones.map(n => `<label><input type="radio" name="cat" value="${esc(n)}" ${n === mov.sugerida ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
    <label class="recordar"><input type="checkbox" id="recordar" ${mov.grande ? '' : 'checked'}>Hacer lo mismo la próxima vez</label>
    <div class="empuja"></div>
    <button class="principal" type="submit">Guardar</button>
  </form>`);

  const form = document.getElementById('form-clasificar');
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const elegida = form.querySelector('input[name="cat"]:checked');
    if (!elegida) return avisar('Elige una opción');
    const boton = form.querySelector('button[type="submit"]');
    boton.disabled = true;
    const turno = E.turno;
    try {
      const r = await llamar('clasificar', { id: mov.id, categoria: elegida.value, recordar: document.getElementById('recordar').checked });
      if (!r.ok) throw new Error(r.error);
      E.datos.pendientesBanco = r.pendientesBanco;
      await actualizar();
    } catch (e) {
      if (e.message === 'clave') return;
      boton.disabled = false;
      return avisar('No se pudo guardar. Inténtalo de nuevo.');
    }
    avisar(elegida.value === 'No es gasto' ? 'No se ha sumado' : 'Apuntado en ' + elegida.value);
    if (turno === E.turno) pintar();
  });
}


/* ═════════ Pendientes ═════════ */

function vPendientes() {
  const pagados = new Set(E.datos.pagados);
  const meses = [];
  for (let m = 11; m >= 0; m--) {
    const apuntes = filasDelMes(m).filter(d => d.pend > 0).sort((a, b) => b.f.localeCompare(a.f));
    if (!apuntes.length) continue;
    const clave = anio() + '-' + dos(m + 1);
    meses.push({ m, clave, apuntes, suma: apuntes.reduce((t, d) => t + d.pend, 0), pagado: pagados.has(clave) });
  }
  const porCobrar = meses.filter(x => !x.pagado).reduce((t, x) => t + x.suma, 0);

  poner(`<div class="vista amplia">
    <header><div><div class="marca">TAPPXI</div><h1>Pendientes</h1></div></header>
    <section class="destacado" style="flex-direction:row;justify-content:space-between;align-items:flex-end">
      <div style="display:flex;flex-direction:column"><span class="etiqueta">Por cobrar de abonados</span><span class="cifra" aria-live="polite">${importe(porCobrar)}</span></div>
      <span class="sub" style="color:#CBBEEF;padding-bottom:8px">Se cobra por mes</span>
    </section>
    ${meses.length ? meses.map(x => `<section class="mes-pend">
      <div class="fila"><h2>${MESES[x.m]} ${anio()}<span>${importe(x.suma)}</span></h2>
        <button class="pagar" data-accion="pagar" data-mes="${x.clave}" aria-pressed="${x.pagado}">${x.pagado ? '✓ Pagado' : 'Marcar pagado'}</button></div>
      ${x.pagado ? '' : x.apuntes.map(d => `<div class="apunte"><span>${mayus(DIAS[fecha(d.f).getDay()])} ${fecha(d.f).getDate()}</span><strong>${importe(d.pend)}</strong></div>`).join('')}
    </section>`).join('') : '<div class="vacio">No hay servicios de abonados apuntados</div>'}
    <div class="empuja"></div>
    <a href="#nuevo" class="principal">${svg(ICONO.mas, 20)}Nuevo servicio</a>
  </div>${nav('pendientes')}`);
}

async function marcarPagado(mes) {
  const antes = E.datos.pagados.slice();
  const pagar = !antes.includes(mes);
  E.datos.pagados = pagar ? antes.concat(mes) : antes.filter(x => x !== mes);
  pintar();
  try {
    const r = await llamar('marcarPagado', { mes, pagado: pagar });
    if (!r.ok) throw new Error(r.error);
    E.datos.pagados = r.pagados;
    guardar(K.datos, JSON.stringify(E.datos));
  } catch (e) {
    if (e.message === 'clave') return;
    E.datos.pagados = antes;
    avisar('No se pudo guardar. Inténtalo de nuevo.');
    if (ruta() === 'pendientes') pintar();
  }
}


/* ═════════ Nuevo servicio de abonado ═════════ */

const numeroWA = () => (leer(K.wa) ?? leer('wa_numero') ?? '').replace(/\D/g, '');

function mensajeWA(c) {
  const cantidad = numeroDe(c.importe);
  const p = c.fecha.split('-');
  const f = c.fecha ? Number(p[2]) + '/' + Number(p[1]) + '/' + p[0].slice(2) : '-';
  return 'Servicio Abonado ' + (c.cliente.trim() || '-').toUpperCase()
    + '\nRecogida: ' + (c.recogida.trim() || '-')
    + '\nDestino: ' + (c.destino.trim() || '-')
    + '\nImporte: ' + (cantidad ? cantidad.toFixed(2).replace('.', ',') : '-') + '€'
    + '\nFecha: ' + f;
}

function vNuevo() {
  const h = hoy();
  const inicial = h.getFullYear() === anio() ? iso(h) : anio() + '-01-01';
  const campo = (id, texto, extra) => `<label class="campo">${texto}<input id="${id}" ${extra}></label>`;
  poner(`<form class="vista amplia" id="form-servicio" autocomplete="off" novalidate>
    ${cabeceraVolver('pendientes', 'Nuevo servicio', 'Abonado')}
    ${campo('fecha', 'Fecha', `type="date" value="${inicial}" min="${anio()}-01-01" max="${anio()}-12-31"`)}
    ${campo('cliente', 'Cliente', 'type="text" autocapitalize="words"')}
    ${campo('recogida', 'Recogida', 'type="text" autocapitalize="sentences"')}
    ${campo('destino', 'Destino', 'type="text" autocapitalize="sentences"')}
    ${campo('importe', 'Importe (€)', 'type="text" inputmode="decimal"')}
    <section class="destacado" style="border-radius:18px;padding:12px 16px;gap:5px"><h2 style="font-size:12px;color:#D9CCFF">Mensaje para Radio Taxi</h2><p class="mensaje" id="mensaje"></p></section>
    <div class="empuja"></div>
    <button class="principal" type="submit">${svg(ICONO.enviar, 20)}Guardar y enviar por WhatsApp</button>
  </form>`);

  const form = document.getElementById('form-servicio');
  const campos = () => Object.fromEntries(['fecha', 'cliente', 'recogida', 'destino', 'importe'].map(id => [id, document.getElementById(id).value]));
  const previa = () => { document.getElementById('mensaje').textContent = mensajeWA(campos()); };
  form.addEventListener('input', previa);
  previa();

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const c = campos();
    const cantidad = numeroDe(c.importe);
    if (!c.fecha || c.fecha.slice(0, 4) !== String(anio())) return avisar('Elige una fecha de ' + anio());
    if (cantidad <= 0) return avisar('Escribe el importe');
    const boton = form.querySelector('button[type="submit"]');
    boton.disabled = true;
    const turno = E.turno;
    try {
      const r = await llamar('nuevoServicio', { fecha: c.fecha, importe: cantidad });
      if (!r.ok) { boton.disabled = false; vibrar('error'); return avisar(r.error); }
    } catch (e) {
      if (e.message === 'clave') return;
      boton.disabled = false;
      vibrar('error');
      return avisar('Falló la conexión. Mira en Pendientes si se guardó antes de repetirlo.');
    }
    actualizar().catch(() => {});
    if (turno !== E.turno) return;
    const enlace = 'https://wa.me/' + numeroWA() + '?text=' + encodeURIComponent(mensajeWA(c));
    window.open(enlace, '_blank', 'noopener');
    poner(`<div class="vista amplia">
      ${cabeceraVolver('pendientes', 'Guardado', fechaLarga(c.fecha))}
      <section class="destacado"><span class="etiqueta">Apuntado en Pendiente</span><span class="cifra">${eur2(cantidad)}</span></section>
      <p class="centrado">Si WhatsApp no se ha abierto solo, usa el botón.</p>
      <div class="empuja"></div>
      <a class="principal" href="${esc(enlace)}" target="_blank" rel="noopener">${svg(ICONO.enviar, 20)}Abrir WhatsApp</a>
      <a class="secundario" href="#pendientes">Listo</a>
    </div>`);
  });
}


/* ═════════ Escanear ticket ═════════ */

function pararCamara() {
  if (E.camara) E.camara.getTracks().forEach(t => t.stop());
  E.camara = null;
}

const cabeceraEscaner = titulo => `<header><div><div class="marca">TAPPXI</div><h1>${titulo}</h1></div><a href="#inicio" class="redondo" aria-label="Cerrar">${svg(ICONO.cerrar, 20)}</a></header>`;
const esquinas = '<div class="esquina a"></div><div class="esquina b"></div><div class="esquina c"></div><div class="esquina d"></div>';

async function vEscanear() {
  poner(`<div class="vista amplia" style="gap:14px">
    ${cabeceraEscaner('Escanear ticket')}
    <div class="visor">${esquinas}<video id="video" autoplay playsinline muted></video></div>
    <p class="centrado" id="pista">Encuadra el ticket entero</p>
    <button type="button" class="disparo" data-accion="disparar" aria-label="Hacer foto"><span></span></button>
    <label class="enlace">Elegir una foto de la galería<input type="file" accept="image/*" id="galeria" hidden></label>
  </div>`);
  document.getElementById('galeria').addEventListener('change', ev => {
    const archivo = ev.target.files[0];
    if (!archivo) return;
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => { leerFoto(reducir(img, img.naturalWidth, img.naturalHeight)); URL.revokeObjectURL(url); };
    img.onerror = () => avisar('No pude abrir esa foto');
    img.src = url;
  });

  const turno = E.turno;
  try {
    const camara = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1920 } } });
    if (turno !== E.turno) { camara.getTracks().forEach(t => t.stop()); return; }
    E.camara = camara;
    document.getElementById('video').srcObject = camara;
  } catch (e) {
    if (turno === E.turno) document.getElementById('pista').textContent = 'No puedo usar la cámara. Elige una foto de la galería.';
  }
}

function reducir(origen, ancho, alto) {
  const escala = Math.min(1, 1600 / Math.max(ancho, alto));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(ancho * escala);
  lienzo.height = Math.round(alto * escala);
  lienzo.getContext('2d').drawImage(origen, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL('image/jpeg', 0.85);
}

// Ancho entre alto de la foto, para que el marco tenga su misma forma
async function proporcion(src) {
  const img = new Image();
  img.src = src;
  try { await img.decode(); } catch (e) { return 0; }
  return img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
}

async function leerFoto(imagen) {
  pararCamara();
  const turno = ++E.turno;
  const r0 = await proporcion(imagen);
  if (turno !== E.turno) return;
  const ajuste = r0 ? ` ajustada" style="--r:${r0.toFixed(4)}` : '';
  poner(`<div class="vista amplia" style="gap:14px">
    ${cabeceraEscaner('Leyendo…')}
    <div class="visor${ajuste}">${esquinas}<img alt="Foto del ticket" src="${imagen}"></div>
    <div class="girando" role="status" aria-label="Leyendo el ticket"></div>
    <p class="centrado${r0 ? ' leyendo-pie' : ''}">Leyendo el ticket…</p>
  </div>`);
  let r;
  try {
    r = await llamar('leerTicket', { image: imagen });
  } catch (e) {
    if (e.message === 'clave') return;
    r = { ok: false, error: 'Falló la conexión.' };
  }
  if (turno !== E.turno) return;
  if (!r.ok) return resultadoEscaner('No se pudo leer', r.error);
  revisarTicket(r.datos, imagen);
}

function resultadoEscaner(titulo, detalle) {
  vibrar('error');
  poner(`<div class="vista amplia">
    ${cabeceraEscaner('Escanear ticket')}
    <div class="aviso-caja" role="alert"><strong>${esc(titulo)}</strong><span>${esc(detalle)}</span></div>
    <div class="empuja"></div>
    <button class="principal" data-accion="reescanear">${svg(ICONO.camara, 20)}Hacer otra foto</button>
    <a class="secundario" href="#inicio">Volver a Inicio</a>
  </div>`);
}

// La foto del ticket con zoom: se toca para ampliar y se arrastra para moverse
function activarZoom() {
  const marco = document.getElementById('foto-marco');
  const foto = document.getElementById('foto-ticket');
  const lupa = document.getElementById('lupa');
  const cambiar = (x, y) => { // x, y: punto de la foto (de 0 a 1) que queda en el centro
    const grande = marco.classList.toggle('ampliada');
    marco.scrollLeft = grande ? foto.offsetLeft + x * foto.offsetWidth - marco.clientWidth / 2 : 0;
    marco.scrollTop = grande ? foto.offsetTop + y * foto.offsetHeight - marco.clientHeight / 2 : 0;
    lupa.querySelector('span').textContent = grande ? 'Reducir' : 'Ampliar';
  };
  foto.addEventListener('click', ev => {
    const r = foto.getBoundingClientRect();
    let x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    if (!marco.classList.contains('ampliada') && foto.naturalWidth) { // sin ampliar, la foto rellena el hueco y no se ve entera
      const k = Math.max(r.width / foto.naturalWidth, r.height / foto.naturalHeight);
      const an = foto.naturalWidth * k, al = foto.naturalHeight * k;
      x = (x * r.width - (r.width - an) / 2) / an;
      y = (y * r.height - (r.height - al) / 2) / al;
    }
    cambiar(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)));
  });
  lupa.addEventListener('click', () => cambiar(0.5, 0.5));
  // al abrirse o cerrarse el teclado, deja centrado el ticket
  new ResizeObserver(() => {
    if (!marco.classList.contains('ampliada')) marco.scrollTop = (marco.scrollHeight - marco.clientHeight) / 2;
  }).observe(marco);
}

function revisarTicket(d, imagen) {
  let falloAlGuardar = false; // un intento sin respuesta: pudo guardarse igualmente
  const horas = String(d.tiempo || '').match(/(\d+)h\s*(\d+)m/);
  const campo = (id, texto, valor, extra = '') => `<label class="campo">${texto}<input id="${id}" value="${esc(valor)}" ${extra}></label>`;
  poner(`<form class="vista amplia revisar" id="form-ticket" autocomplete="off" novalidate>
    ${cabeceraEscaner('Revisa el ticket')}
    <div class="foto">
      <div class="foto-marco" id="foto-marco"><img id="foto-ticket" alt="Foto del ticket" src="${imagen}"></div>
      <button type="button" class="lupa" id="lupa">${svg(ICONO.lupa, 15)}<span>Ampliar</span></button>
    </div>
    <div class="campos2">
      ${campo('t-fecha', 'Fecha', d.fecha, 'inputmode="numeric"')}
      ${campo('t-serv', 'Servicios', d.servicios, 'inputmode="numeric"')}
    </div>
    <div class="campos3">
      ${campo('t-importe', 'Importe (€)', String(d.importe || '').replace(/\s*€/, ''), 'inputmode="decimal"')}
      ${campo('t-km', 'Kilómetros', d.kilometros, 'inputmode="decimal"')}
      ${campo('t-tiempo', 'Tiempo (h:min)', horas ? horas[1] + ':' + dos(horas[2]) : '')}
    </div>
    <div class="acciones">
      <button class="secundario" type="button" data-accion="reescanear">Repetir foto</button>
      <button class="principal" type="submit">Guardar en la hoja</button>
    </div>
  </form>`);
  activarZoom();

  const form = document.getElementById('form-ticket');
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const f = v('t-fecha').match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);
    if (!f) return avisar('Escribe la fecha así: 08/01/' + anio());
    if (numeroDe(v('t-importe')) <= 0) return avisar('Falta el importe');
    const t = v('t-tiempo').match(/^(\d+)\s*[:h.]\s*(\d{1,2})\s*m?$/);
    if (v('t-tiempo') && !t) return avisar('Escribe el tiempo así: 11:45');
    const datos = {
      fecha: dos(f[1]) + '/' + dos(f[2]) + '/' + (f[3].length === 2 ? '20' + f[3] : f[3]),
      importe: v('t-importe'), kilometros: v('t-km'), servicios: v('t-serv'),
      tiempo: t ? Number(t[1]) + 'h ' + Number(t[2]) + 'm' : ''
    };
    const boton = form.querySelector('button[type="submit"]');
    boton.disabled = true;
    const turno = E.turno;
    const delTicket = datos.fecha.split('/').reverse().join('-');
    let r;
    try {
      r = await llamar('guardarTicket', { datos }); // solo los números: la foto va después, aparte
    } catch (e) {
      if (e.message === 'clave') return;
      falloAlGuardar = true;
      boton.disabled = false;
      vibrar('error');
      return avisar('Falló la conexión. Vuelve a pulsar: si ya estaba guardado, te avisará.');
    }
    if (turno !== E.turno) return;
    if (r.repetido) {
      // Si el intento anterior sí llegó a guardarse (se cortó la respuesta), su foto aún no se ha mandado
      if (falloAlGuardar) { ponerFotoEnCola(delTicket, imagen); enviarFotos(); }
      return resultadoEscaner('Ticket repetido', 'Este ticket ya está guardado. No se ha vuelto a apuntar.');
    }
    if (!r.ok) { boton.disabled = false; vibrar('error'); return avisar(r.error); }
    ponerFotoEnCola(delTicket, imagen);

    const notas = [];
    if (r.dia !== delTicket) notas.push('El ticket es del ' + fechaLarga(delTicket) + ' (domingo), así que va a un día libre.');
    if (r.anteriorMovidoA) notas.push('El cierre que ya había ese día ha pasado al ' + fechaLarga(r.anteriorMovidoA) + '.');
    if (r.foto === false) notas.push('No se pudo guardar la foto en Drive; el ticket sí está guardado.');
    vibrar('guardado');
    sumarDia(r.dia, datos);
    history.replaceState(null, '', '#inicio'); // sin volver al escáner con «atrás»
    pintar();
    mostrarGuardado(notas);
    refrescar(); // trae la hoja tal como ha quedado y vuelve a pintar
    enviarFotos(); // la foto, en segundo plano
  });
}

/* Fotos de tickets ya guardados que faltan por subir a Drive. Se quedan en el móvil
   hasta que Drive confirma que las tiene; si falla, se reintenta al volver a abrir la app */
const fotosPendientes = () => { try { return JSON.parse(leer(K.fotos) || '[]') || []; } catch (e) { return []; } };
let fotosEnMemoria = null; // por si el móvil no deja guardarlas

function guardarCola(cola) {
  fotosEnMemoria = cola;
  if (!cola.length) return quitar(K.fotos);
  try { localStorage.setItem(K.fotos, JSON.stringify(cola)); } catch (e) { quitar(K.fotos); /* sin sitio: quedan en memoria mientras la app siga abierta */ }
}

function leerCola() {
  const cola = fotosPendientes();
  return cola.length ? cola : (fotosEnMemoria || []);
}

function ponerFotoEnCola(dia, imagen) {
  if (!imagen) return;
  const cola = leerCola();
  cola.push({ id: 'f' + Date.now() + Math.random().toString(36).slice(2, 7), dia, image: imagen, intentos: 0 });
  guardarCola(cola.slice(-10));
}

let enviandoFotos = false;
async function enviarFotos() {
  if (enviandoFotos || !leer(K.clave)) return;
  enviandoFotos = true;
  try {
    while (leerCola().length) {
      const foto = leerCola()[0];
      let r;
      try {
        r = await llamar('guardarFoto', { id: foto.id, dia: foto.dia, image: foto.image });
      } catch (e) {
        if (e.message !== 'clave') avisar('La foto del ticket no se ha subido aún. Se reintentará sola.');
        return;
      }
      const cola = leerCola();
      const i = cola.findIndex(f => f.id === foto.id);
      if (r.ok) { if (i !== -1) cola.splice(i, 1); guardarCola(cola); continue; }
      // Error de Drive o del programa: se reintenta más tarde; tras muchos intentos se deja
      if (i !== -1 && ++cola[i].intentos >= 8) {
        cola.splice(i, 1);
        guardarCola(cola);
        avisar('No se pudo subir la foto del ticket del ' + fechaLarga(foto.dia) + '. El ticket sí está guardado.');
        continue;
      }
      guardarCola(cola);
      avisar('La foto del ticket no se ha subido aún. Se reintentará sola.');
      return;
    }
  } finally {
    enviandoFotos = false;
  }
}

// Pone el ticket en los datos de la app al momento, sin esperar a la hoja
function sumarDia(dia, datos) {
  if (!E.actual || !dia) return;
  E.cambios++;
  const t = String(datos.tiempo).match(/(\d+)h\s*(\d+)m/);
  const nuevo = { rec: numeroDe(datos.importe), km: numeroDe(datos.kilometros), serv: Number(datos.servicios) || 0, min: t ? Number(t[1]) * 60 + Number(t[2]) : 0 };
  const hay = E.actual.dias.find(d => d.f === dia);
  if (hay) Object.assign(hay, nuevo);
  else E.actual.dias.push(Object.assign({ f: dia, tpv: 0, pend: 0 }, nuevo));
  E.verAnio = null;
  ponerVista();
}

// Pregunta con el aspecto de la app (en vez de la ventana del navegador). Devuelve true si se acepta
function preguntar(titulo, detalle, siTexto) {
  return new Promise(responder => {
    const viejo = document.getElementById('pregunta-pop');
    if (viejo) viejo.remove();
    const pop = document.createElement('div');
    pop.id = 'pregunta-pop';
    pop.setAttribute('role', 'alertdialog');
    pop.setAttribute('aria-modal', 'true');
    pop.setAttribute('aria-label', titulo);
    pop.innerHTML = `<div><strong>${esc(titulo)}</strong>${detalle ? `<p>${esc(detalle)}</p>` : ''}
      <div class="botones"><button type="button" class="secundario" data-r="no">Cancelar</button>
      <button type="button" class="peligro" data-r="si">${esc(siTexto)}</button></div></div>`;
    const cerrar = si => { pop.remove(); document.removeEventListener('keydown', tecla); responder(si); };
    const tecla = ev => { if (ev.key === 'Escape') cerrar(false); };
    pop.addEventListener('click', ev => {
      ev.stopPropagation();
      if (ev.target === pop) return cerrar(false);
      const b = ev.target.closest('button[data-r]');
      if (b) cerrar(b.dataset.r === 'si');
    });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(pop);
    pop.querySelector('[data-r="no"]').focus();
  });
}

// Aviso en el centro: se quita solo; si hay algo que leer, con botón
function mostrarGuardado(notas) {
  const viejo = document.getElementById('guardado-pop');
  if (viejo) viejo.remove();
  const pop = document.createElement('div');
  pop.id = 'guardado-pop';
  pop.setAttribute('role', 'alertdialog');
  pop.setAttribute('aria-label', 'Ticket guardado');
  pop.innerHTML = `<div><span class="ok">${svg(ICONO.hecho, 28)}</span><strong>Ticket guardado</strong>
    ${notas.map(n => `<p>${esc(n)}</p>`).join('')}
    ${notas.length ? '<button class="principal" type="button">Vale</button>' : ''}</div>`;
  document.body.appendChild(pop);
  const cerrar = () => pop.remove();
  pop.addEventListener('click', ev => { if (ev.target === pop || ev.target.closest('button')) cerrar(); });
  if (!notas.length) setTimeout(cerrar, 1600);
}


/* ═════════ Año completo ═════════ */

function vAnio() {
  const meses = MESES.map((_, m) => resumen(m));
  const total = meses.reduce((t, r) => ({ i: t.i + r.total, g: t.g + r.gastos }), { i: 0, g: 0 });
  const max = Math.max(1, ...meses.map(r => r.neto));
  const mejor = meses.reduce((b, r, i) => (r.neto > meses[b].neto ? i : b), 0);
  const sinGastos = meses.map((r, i) => (r.total && !r.gastos ? MES[i] : null)).filter(Boolean);

  poner(`<div class="vista amplia">
    ${cabeceraVolver('inicio', 'Año ' + anio())}
    ${franjaAnio()}
    <section class="destacado">
      <div style="display:flex;flex-direction:column"><span class="etiqueta">Beneficio del año</span><span class="cifra" style="font-size:40px">${eur(total.i - total.g)}</span></div>
      <div class="anual" role="img" aria-label="Beneficio por mes. El mejor, ${MESES[mejor]}, con ${eur(meses[mejor].neto)}">
        ${meses.map((r, i) => `<div>${r.neto > 0
          ? `<div class="cilindro ${i === mejor ? 'fuerte' : ''}" style="height:${Math.max(3, Math.round(r.neto / max * 52))}px"><div class="cuerpo"></div><div class="tapa"></div></div>`
          : '<div class="cilindro nada"><div class="tapa"></div></div>'}<span>${MESES[i][0]}</span></div>`).join('')}
      </div>
    </section>
    <table class="tabla">
      <thead><tr><th scope="col">Mes</th><th scope="col">Ingresos</th><th scope="col">Gastos</th><th scope="col">Beneficio</th></tr></thead>
      <tbody>${meses.map((r, i) => {
        const vacio = !r.total && !r.gastos;
        return `<tr><th scope="row">${mayus(MES[i])}</th><td>${vacio ? '—' : num(r.total)}</td><td>${vacio ? '—' : num(r.gastos)}</td><td>${vacio ? '—' : num(r.neto)}</td></tr>`;
      }).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>${num(total.i)}</td><td>${num(total.g)}</td><td>${num(total.i - total.g)}</td></tr></tfoot>
    </table>
    ${sinGastos.length ? `<span class="sub">Sin gastos apuntados en: ${sinGastos.join(', ')}. En esos meses el beneficio sale más alto de lo real.</span>` : ''}
  </div>`);
}


/* ═════════ Tareas ═════════ */

function tareasDeLaOtraApp() {
  try { const t = JSON.parse(leer('tappxi_tareas') || '[]'); return Array.isArray(t) ? t : []; } catch (e) { return []; }
}

function vTareas() {
  const tareas = (E.datos.tareas || []).slice().sort((a, b) =>
    (a.done - b.done) || (a.fecha || '9999').localeCompare(b.fecha || '9999'));
  const proxima = tareas.find(t => !t.done && t.fecha);
  const corta = s => fecha(s).getDate() + ' ' + MES[fecha(s).getMonth()];
  const cuando = n => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : n > 1 ? 'en ' + n + ' días' : n === -1 ? 'ayer' : 'hace ' + (-n) + ' días');
  const viejas = tareas.length ? [] : tareasDeLaOtraApp();

  poner(`<div class="vista amplia">
    ${cabeceraVolver('inicio', 'Tareas')}
    ${proxima ? `<section class="destacado" style="padding:12px 18px 14px;gap:0"><span class="etiqueta">Próxima tarea · ${fecha(proxima.fecha).getDate()} de ${MESES[fecha(proxima.fecha).getMonth()].toLowerCase()}</span><span class="cifra" style="font-size:38px">${cuando(diasHasta(proxima))}</span><strong style="font-size:15px">${esc(proxima.nombre)}</strong></section>` : ''}
    ${tareas.map(t => {
      const pronto = tareaAvisa(t);
      const n = t.fecha ? diasHasta(t) : null;
      const detalle = t.fecha ? corta(t.fecha) + (t.alerta ? ' · aviso ' + (t.diasAntes || 7) + ' días antes' : ' · sin aviso') : 'Sin fecha';
      return `<div class="tarea ${pronto ? 'pronto' : ''} ${t.done ? 'hecha' : ''}">
        <input type="checkbox" data-tarea="${esc(t.id)}" ${t.done ? 'checked' : ''} aria-label="Hecha: ${esc(t.nombre)}">
        <span class="texto"><strong>${esc(t.nombre)}</strong><span>${detalle}</span></span>
        ${pronto ? `<span class="estado">${n < 0 ? 'Vencida' : n === 0 ? 'Hoy' : 'Pronto'}</span>` : ''}
        <button class="borrar" data-accion="borrar-tarea" data-id="${esc(t.id)}" aria-label="Borrar ${esc(t.nombre)}">${svg(ICONO.papelera, 18)}</button>
      </div>`;
    }).join('')}
    ${tareas.length ? '' : '<div class="vacio">No tienes tareas</div>'}
    ${viejas.length ? `<button class="secundario" data-accion="traer-tareas">Traer las tareas de tu app actual (${viejas.length})</button>` : ''}
    <div class="empuja"></div>
    <form id="form-tarea" class="tarjeta" hidden autocomplete="off" novalidate>
      <label class="campo">Tarea<input id="n-nombre" type="text" autocapitalize="sentences"></label>
      <div class="campos2">
        <label class="campo">Fecha<input id="n-fecha" type="date"></label>
        <label class="campo">Aviso (días antes)<input id="n-dias" type="text" inputmode="numeric" placeholder="sin aviso"></label>
      </div>
      <button class="principal" type="submit">Guardar tarea</button>
    </form>
    <button class="principal" data-accion="nueva-tarea" id="boton-nueva">${svg(ICONO.mas, 20)}Nueva tarea</button>
  </div>`);

  document.getElementById('form-tarea').addEventListener('submit', ev => {
    ev.preventDefault();
    const nombre = document.getElementById('n-nombre').value.trim();
    if (!nombre) return avisar('Escribe la tarea');
    const f = document.getElementById('n-fecha').value;
    const dias = parseInt(document.getElementById('n-dias').value, 10);
    const nueva = { id: Date.now(), nombre, fecha: f || null, alerta: Boolean(f) && dias > 0, diasAntes: dias > 0 ? dias : 7, done: false };
    ponerTareas((E.datos.tareas || []).concat(nueva));
  });
}

async function ponerTareas(lista) {
  const antes = E.datos.tareas || [];
  E.datos.tareas = lista;
  pintar();
  try {
    const r = await llamar('guardarTareas', { tareas: lista });
    if (!r.ok) throw new Error(r.error);
    guardar(K.datos, JSON.stringify(E.datos));
  } catch (e) {
    if (e.message === 'clave') return;
    E.datos.tareas = antes;
    avisar('No se pudo guardar. Inténtalo de nuevo.');
    if (ruta() === 'tareas') pintar();
  }
}


/* ═════════ Ajustes ═════════ */

function bloqueBanco() {
  const b = E.datos && E.datos.banco;
  if (!b) return '';
  let estado = 'Sin conectar';
  if (b.conectado) {
    const d = fecha(b.hasta);
    estado = diasEntre(hoy(), d) < 0 ? 'El permiso ha caducado'
      : `Permiso hasta el ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}${b.cuenta ? ' · cuenta ··' + esc(b.cuenta) : ''}`;
  }
  return `<section class="tarjeta">
      <span class="etiqueta">Banco Sabadell</span>
      <span class="sub">${estado}${b.fallo ? '. La última lectura falló.' : ''}</span>
      <button class="secundario" type="button" data-accion="banco-iniciar">${b.conectado ? 'Renovar banco' : 'Conectar banco'}</button>
      <a class="principal" id="banco-enlace" target="_blank" rel="noopener" hidden>Abrir el Sabadell</a>
      <label class="campo">Después de autorizar, pega aquí la dirección a la que te devuelve<input id="banco-direccion" type="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://danymuck.github.io/?…"></label>
      <button class="secundario" type="button" data-accion="banco-conectar">Conectar con esa dirección</button>
      <p class="error" id="banco-mensaje" role="status"></p>
    </section>`;
}

function mensajeBanco(texto, bien) {
  const caja = document.getElementById('banco-mensaje');
  if (!caja) return avisar(texto);
  caja.className = bien ? 'centrado' : 'error';
  caja.textContent = texto;
}

async function iniciarBanco(boton) {
  const rotulo = boton.textContent;
  boton.disabled = true;
  boton.textContent = 'Pidiendo el enlace…';
  mensajeBanco('');
  try {
    const r = await llamar('bancoIniciar');
    if (!r.ok) throw new Error(r.error);
    const enlace = document.getElementById('banco-enlace');
    enlace.href = r.url;
    enlace.hidden = false;
    boton.hidden = true;
    // Cada enlace vale una sola vez: al abrirlo se retira y vuelve el botón
    enlace.onclick = () => setTimeout(() => {
      enlace.hidden = true;
      enlace.removeAttribute('href');
      boton.hidden = false;
    }, 500);
  } catch (e) {
    if (e.message === 'clave') return;
    mensajeBanco(e.message);
  }
  boton.disabled = false;
  boton.textContent = rotulo;
}

async function conectarBanco(boton) {
  const direccion = document.getElementById('banco-direccion').value.trim();
  if (!direccion) return mensajeBanco('Pega primero la dirección');
  const rotulo = boton.textContent;
  boton.disabled = true;
  boton.textContent = 'Conectando y leyendo…';
  mensajeBanco('');
  try {
    const r = await llamar('bancoAutorizar', { direccion });
    if (!r.ok) throw new Error(r.error);
    await actualizar();
    pintar();
    const l = r.lectura;
    mensajeBanco(l.ok ? `Conectado. Gastos apuntados: ${l.apuntados}. Por clasificar: ${l.pendientes}.`
      : 'Conectado, pero la primera lectura falló: ' + l.error, l.ok);
    return;
  } catch (e) {
    if (e.message === 'clave') return;
    mensajeBanco(e.message);
  }
  boton.disabled = false;
  boton.textContent = rotulo;
}

function vAjustes() {
  const meta = objetivo();
  const cuando = E.momento ? new Date(E.momento) : null;
  poner(`<form class="vista amplia" id="form-ajustes" autocomplete="off" novalidate>
    ${cabeceraVolver('inicio', 'Ajustes')}
    <label class="campo">WhatsApp de Radio Taxi (con prefijo)<input id="a-wa" type="tel" inputmode="numeric" value="${esc(numeroWA())}" placeholder="34600000000"></label>
    <label class="campo">Objetivo de ingresos al mes (€)<input id="a-meta" type="text" inputmode="numeric" value="${meta ? num(meta) : ''}" placeholder="sin objetivo"></label>
    <button class="principal" type="submit">Guardar</button>
    ${bloqueBanco()}
    <div class="empuja"></div>
    <button class="secundario" type="button" data-accion="actualizar">Actualizar datos ahora</button>
    ${cuando ? `<p class="centrado sub">Última lectura de la hoja: ${dos(cuando.getHours())}:${dos(cuando.getMinutes())}</p>` : ''}
    <button class="secundario" type="button" data-accion="salir">Olvidar la contraseña en este móvil</button>
  </form>`);
  document.getElementById('form-ajustes').addEventListener('submit', ev => {
    ev.preventDefault();
    guardar(K.wa, document.getElementById('a-wa').value.replace(/\D/g, ''));
    guardar(K.objetivo, String(numeroDe(document.getElementById('a-meta').value) || ''));
    avisar('Guardado');
  });
  const direccion = document.getElementById('banco-direccion');
  if (direccion) direccion.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter') return;
    ev.preventDefault(); // que no guarde los ajustes
    conectarBanco(document.querySelector('[data-accion="banco-conectar"]'));
  });
}


/* ═════════ Entrada y arranque ═════════ */

function pantallaEntrada(error = '') {
  pararCamara();
  capa.hidden = true;
  app.innerHTML = `<form class="vista entrada" id="form-entrada" novalidate>
    <img src="icono-192.png" alt="">
    <h1>TAPPXI</h1>
    <p class="centrado">${window.TAPPXI_URL ? 'Escribe la contraseña de tu app' : 'La app todavía no está conectada a la hoja'}</p>
    <input type="text" name="username" value="TAPPXI" autocomplete="username" hidden>
    <label class="campo">Contraseña<input id="clave" type="password" autocomplete="current-password"></label>
    <button class="principal" type="submit" ${window.TAPPXI_URL ? '' : 'disabled'}>Entrar</button>
    <p class="error" role="alert">${esc(error)}</p>
  </form>`;
  document.getElementById('form-entrada').addEventListener('submit', async ev => {
    ev.preventDefault();
    const clave = document.getElementById('clave').value;
    if (!clave) return;
    guardar(K.clave, clave);
    pantallaCarga();
    try {
      await actualizar();
      pintar();
    } catch (e) {
      if (e.message === 'clave') return;
      quitar(K.clave);
      pantallaEntrada('No pude conectar. Revisa la conexión e inténtalo otra vez.');
    }
  });
}

function pantallaCarga() {
  app.innerHTML = '<div class="vista entrada"><div class="girando" role="status" aria-label="Cargando"></div><p class="centrado">Cargando tus datos…</p></div>';
}

function pantallaError(detalle) {
  app.innerHTML = `<div class="vista entrada"><div class="aviso-caja" role="alert"><strong>No pude leer la hoja</strong><span>${esc(detalle)}</span></div><button class="principal" data-accion="reintentar">Reintentar</button></div>`;
}

const VISTAS = { inicio: vInicio, gastos: vGastos, pendientes: vPendientes, nuevo: vNuevo, escanear: vEscanear, anio: vAnio, tareas: vTareas, ajustes: vAjustes, clasificar: vClasificar };

function pintar() {
  E.turno++;
  pararCamara();
  capa.hidden = true;
  if (!leer(K.clave)) return pantallaEntrada();
  if (!E.datos) return pantallaCarga();
  if (E.verAnio && !VISTAS_DE_OTRO_ANIO.includes(ruta())) { // apuntar, escanear, pendientes…: siempre en el año actual
    E.verAnio = null;
    ponerVista();
    E.mes = mesInicial();
    E.lunes = null;
  }
  (VISTAS[ruta()] || vInicio)();
}

document.addEventListener('click', ev => {
  if (ev.target === capa) { capa.hidden = true; return; }
  const el = ev.target.closest('[data-accion]');
  if (!el) return;
  const a = el.dataset.accion;
  if (a === 'elegir-mes') elegirMes();
  else if (a === 'cerrar-capa') capa.hidden = true;
  else if (a === 'mes') { E.mes = Number(el.dataset.mes); E.lunes = null; pintar(); }
  else if (a === 'semana') { E.lunes = sumarDias(E.lunes, Number(el.dataset.paso)); pintar(); }
  else if (a === 'pagar') marcarPagado(el.dataset.mes);
  else if (a === 'disparar') {
    const video = document.getElementById('video');
    if (E.camara && video.videoWidth) { vibrar('foto'); leerFoto(reducir(video, video.videoWidth, video.videoHeight)); }
    else document.getElementById('galeria').click();
  }
  else if (a === 'reescanear') pintar();
  else if (a === 'nueva-tarea') {
    document.getElementById('form-tarea').hidden = false;
    el.hidden = true;
    document.getElementById('n-nombre').focus();
  }
  else if (a === 'borrar-tarea') {
    const id = el.dataset.id;
    const t = E.datos.tareas.find(x => String(x.id) === id);
    preguntar('¿Borrar esta tarea?', t ? t.nombre : '', 'Borrar').then(si => {
      if (si) vibrar('borrar');
      if (si) ponerTareas(E.datos.tareas.filter(x => String(x.id) !== id));
    });
  }
  else if (a === 'traer-tareas') ponerTareas(tareasDeLaOtraApp());
  else if (a === 'actualizar') actualizar().then(() => { avisar('Datos actualizados'); pintar(); }).catch(e => { if (e.message !== 'clave') avisar('No pude conectar'); });
  else if (a === 'salir') { quitar(K.clave); quitar(K.datos); quitar(K.otros); E.datos = E.actual = null; E.otros = {}; E.verAnio = null; E.mes = null; location.hash = 'inicio'; pintar(); }
  else if (a === 'reintentar') { pantallaCarga(); refrescar().then(() => { if (E.datos) pintar(); }); }
  else if (a === 'ver-anio') verAnio(Number(el.dataset.anio));
  else if (a === 'luz-dias') { E.luzDias = !E.luzDias; pintar(); }
  else if (a === 'banco-iniciar') iniciarBanco(el);
  else if (a === 'banco-conectar') conectarBanco(el);
  else if (a === 'sin-hoja') { ev.preventDefault(); avisar('Todavía no tengo la dirección de la hoja'); }
});

document.addEventListener('change', ev => {
  const id = ev.target.dataset && ev.target.dataset.tarea;
  if (id === undefined) return;
  ponerTareas(E.datos.tareas.map(t => (String(t.id) === id ? Object.assign({}, t, { done: ev.target.checked }) : t)));
});

window.addEventListener('hashchange', pintar);

// Al volver a la app, trae lo que haya cambiado (TPV de la noche, etc.)
document.addEventListener('visibilitychange', () => {
  // si ya hay una lectura en marcha (por ejemplo, la de abrir la app), no se pide otra
  if (!document.hidden && leer(K.clave) && !E.pidiendo && Date.now() - E.momento > 60000) refrescar();
  if (!document.hidden) enviarFotos();
});

(function arrancar() {
  if (leer(K.clave)) {
    try {
      const cache = leer(K.datos);
      if (cache) {
        E.actual = JSON.parse(cache);
        try { E.otros = JSON.parse(leer(K.otros) || '{}') || {}; } catch (e) { E.otros = {}; }
        ponerVista();
        E.mes = mesInicial();
      }
    } catch (e) { quitar(K.datos); E.datos = E.actual = null; }
    pintar();
    refrescar();
    enviarFotos();
  } else {
    pintar();
  }
})();
