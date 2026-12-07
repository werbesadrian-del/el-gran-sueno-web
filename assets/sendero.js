// EL SENDERO: la barra de arriba de todas las páginas es un camino con una pequeña historia.
// Archivo compartido (lo carga egs.js). En la home se sincroniza con la luz del relato 3D.
// Caminar en el vacío (7-dic-2026): arriba no hay nada hasta que se baja. El camino no está trazado: el suelo
// aparece bajo los pies del mochilero a medida que avanza, lo de atrás se va apagando y a unos centímetros se
// desprende y cae; las escenas asoman poco antes de que llegue y también caen cuando quedan atrás. En las
// subidas va más lento y se le escapan piedritas. Si se sube la página, el viaje vuelve y el suelo se rearma.
// La historia: duerme junto a la carpa, levanta la piedrita de luz, trepa una montaña, cruza un bosque, nada un
// lago, encuentra a alguien acostado que se levanta y lo acompaña, en el pueblo se suma otro, los tres suben a
// un auto, después a un barco y llegan a una isla.
(function () {
 // Si la página no lo trae, se arma acá (todas las páginas comparten el mismo sendero)
 if (!document.querySelector('.sendero-top')) {
  var envoltura = document.createElement('div');
  envoltura.innerHTML = '<div class="sendero-top" aria-hidden="true"><canvas class="sendero-lienzo"></canvas><div class="escenas"></div><div class="viajeros"></div></div>';
  document.body.insertBefore(envoltura.firstElementChild, document.body.firstChild);
 }
 var tira = document.querySelector('.sendero-top');
 if (!tira) return;
 var nav = document.getElementById('navbar');
 var peli = document.getElementById('pelicula');
 var capaEscenas = tira.querySelector('.escenas'), capaViajeros = tira.querySelector('.viajeros');
 var lienzo = tira.querySelector('.sendero-lienzo');
 if (!lienzo) { lienzo = document.createElement('canvas'); lienzo.className = 'sendero-lienzo'; tira.insertBefore(lienzo, tira.firstChild); }
 var ctx = lienzo.getContext('2d');
 var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Dibujos (todos miran a la derecha, en el color del sendero)
 var D = {
  caminante: '<svg viewBox="0 0 17 23" width="17" height="23" fill="currentColor"><g class="cuerpo"><circle cx="9.6" cy="2.6" r="2.2"/><rect x="2.4" y="5.6" width="4.6" height="7.6" rx="1.6"/><path d="M7.4 5.8h3.2a1.3 1.3 0 0 1 1.3 1.3v5.9H7.4z"/><path d="M11.6 7.4l2.6 3.4-0.9 0.7-2.4-2.9z"/></g><rect class="pierna pierna-a" x="8.1" y="12.6" width="1.9" height="9.6" rx="0.95"/><rect class="pierna pierna-b" x="9.5" y="12.6" width="1.9" height="9.6" rx="0.95"/><rect x="14.2" y="8.6" width="0.9" height="14" rx="0.45" transform="rotate(10 14.6 15.6)"/></svg>',
  companero: '<svg viewBox="0 0 17 23" width="16" height="22" fill="currentColor"><g class="cuerpo"><circle cx="9" cy="2.6" r="2.2"/><path d="M6.6 5.8h3.6a1.3 1.3 0 0 1 1.3 1.3v5.9H6.6z"/><path d="M11 7.4l2.4 3.2-0.9 0.7-2.2-2.7z"/></g><rect class="pierna pierna-a" x="7.4" y="12.6" width="1.9" height="9.6" rx="0.95"/><rect class="pierna pierna-b" x="8.8" y="12.6" width="1.9" height="9.6" rx="0.95"/></svg>',
  nadador: '<svg viewBox="0 0 20 10" width="20" height="10" fill="currentColor"><circle cx="13" cy="4" r="2.2"/><path class="brazo" d="M4 6 q4 -6 8 -1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  acostado: '<svg viewBox="0 0 22 8" width="22" height="8" fill="currentColor"><circle cx="3" cy="5" r="2.2"/><rect x="5.6" y="3.6" width="15" height="3.2" rx="1.6"/></svg>',
  sentado: '<svg viewBox="0 0 14 16" width="14" height="16" fill="currentColor"><circle cx="6" cy="2.6" r="2.2"/><path d="M4 5.6h4a1.2 1.2 0 0 1 1.2 1.2v5H4z"/><rect x="6" y="10.4" width="7" height="1.9" rx="0.9"/><rect x="11.4" y="10.4" width="1.9" height="5.4" rx="0.9"/></svg>',
  motorhome: '<svg viewBox="0 0 44 18" width="44" height="18" fill="currentColor"><rect x="5" y="0" width="14" height="2.6" rx="1"/><path d="M1 14V5C1 3.6 2.1 2.6 3.5 2.6H30c1 0 1.9 0.5 2.4 1.3L36 10l5 1.2c1.2 0.3 2 1.3 2 2.5V14z"/><rect x="5" y="5.2" width="6" height="3.6" rx="0.8" fill="rgba(0,0,0,0.4)"/><rect x="13" y="5.2" width="6" height="3.6" rx="0.8" fill="rgba(0,0,0,0.4)"/><path d="M31.5 5.2l3 4.8h-6V5.2z" fill="rgba(0,0,0,0.4)"/><circle class="rueda" cx="10" cy="15" r="2.8"/><circle class="rueda" cx="33" cy="15" r="2.8"/></svg>',
  carpa: '<svg viewBox="0 0 26 14" width="26" height="14" fill="currentColor"><path fill-rule="evenodd" d="M0 14L13 0l13 14zM11 14l2-6 2 6z"/></svg>',
  dormido: '<svg viewBox="0 0 24 9" width="24" height="9" fill="currentColor"><circle cx="3" cy="6" r="2.2"/><rect x="5.4" y="4.4" width="17" height="3.6" rx="1.8"/></svg>',
  luz: '<svg viewBox="0 0 10 10" width="10" height="10"><circle cx="5" cy="5" r="2.4" fill="currentColor"/></svg>',
  agachado: '<svg viewBox="0 0 17 23" width="17" height="23" fill="currentColor"><circle cx="12" cy="9.4" r="2.2"/><rect x="3" y="9" width="4.6" height="7" rx="1.6"/><path d="M7.4 10.6h3.4l2 4.4-1.4 0.7-1.6-3H7.4z"/><path d="M7.4 15.4h4.6l0.8 6.8h-1.9l-0.6-4.8H7.4z"/><rect x="5" y="16" width="1.9" height="6.2" rx="0.9"/></svg>',
  caido: '<svg viewBox="0 0 24 10" width="24" height="10" fill="currentColor"><circle cx="21" cy="7" r="2.2"/><rect x="4" y="5.2" width="15" height="3.4" rx="1.7"/><rect x="7" y="1.4" width="7" height="4.2" rx="1.5"/><rect x="0" y="7" width="5" height="1.8" rx="0.9"/></svg>',
  barco: '<svg viewBox="0 0 30 22" width="30" height="22" fill="currentColor"><path d="M2 15h26l-3.4 5.2H5.4z"/><path d="M15 1v13H6z"/><path d="M16.4 3v11h7.6z" opacity="0.75"/></svg>',
  pino: '<svg viewBox="0 0 12 18" width="12" height="18" fill="currentColor"><path d="M6 0l5 7H8.4l3.6 6H7v5H5v-5H0l3.6-6H1z"/></svg>',
  casa: '<svg viewBox="0 0 12 11" width="12" height="11" fill="currentColor"><path d="M0 11V5L6 0l6 5v6z"/></svg>',
  palmera: '<svg viewBox="0 0 16 20" width="16" height="20" fill="currentColor"><path d="M8 20c0-6 0.6-10 1.6-13l-1-0.4C7.4 9.8 6.8 14 6.6 20z"/><path d="M9 6C7 3 3 3 0.5 5 3 4.6 5.4 5 8 6.8 5.6 6.6 3 8.4 2 11 4.6 8.8 7 7.6 9 7.4 9.6 9 10.6 11.8 11 14 11.6 11 11 8.4 9.8 7 12 7 14 7.8 16 9.6 14.8 6.6 12 5.4 9.8 5.8 11.6 4 13.8 3.4 15.6 3.8 13 1.8 10.4 2.6 9 6z"/></svg>'
 };
 // La historia sobre el sendero (x de 0 a 1000)
 var ESCENAS = [
  ['carpa', 22],
  ['pino', 262], ['pino', 274], ['pino', 286], ['pino', 297], ['pino', 307],
  ['acostado', 462, 'p1'],
  ['casa', 512], ['casa', 527], ['casa', 545], ['casa', 560], ['sentado', 584, 'p2'], ['casa', 600],
  ['palmera', 946]
 ];
 var TRAMOS = { lago: [334, 416], auto: [640, 766], barco: [770, 896] };
 var SE_SUMA = [462, 584];   // dónde se suman los compañeros
 var POSES = { duerme: [0, 14], encuentra: [37, 49], cae: [224, 238] }, LUZ_X = 47, FIN = 980;   // termina en la isla, sin salirse del borde

 // El relieve: puntos (x, alto; 33 es el llano, menos es más arriba) unidos con curvas suaves. Cada punto es un
 // descanso, así la montaña se trepa por escalones de roca; el camino del auto ondula; la isla tiene su loma.
 var TERRENO = [[0, 33], [84, 33], [100, 31], [114, 31.5], [128, 26.5], [140, 25.5], [152, 19.5], [164, 18], [177, 11.5], [190, 9], [203, 12], [218, 20], [234, 29], [256, 33],
  [418, 33], [440, 31], [466, 33], [620, 33], [648, 30], [676, 33], [706, 29.5], [738, 33], [898, 33], [916, 33], [945, 25], [975, 33], [1000, 33]];
 var AGUA = [[334, 416], [770, 896]];
 function altoEn(xv) {
  for (var k = 1; k < TERRENO.length; k++) if (TERRENO[k][0] >= xv) {
   var a = TERRENO[k - 1], b = TERRENO[k], t = Math.max(0, Math.min(1, (xv - a[0]) / Math.max(0.001, b[0] - a[0])));
   return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * t)) / 2;
  }
  return 33;
 }
 function enAgua(xv) { for (var k = 0; k < AGUA.length; k++) if (xv > AGUA[k][0] && xv < AGUA[k][1]) return true; return false; }
 function ola(xv) { return 34 - 1.2 * Math.sin(Math.PI * (xv - 334) / 9); }
 function suave(a, b, v) { var t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
 function en(tramo, x) { return x >= tramo[0] && x <= tramo[1]; }

 // Lo que cuesta cada tramo: en las subidas y bajadas avanza más lento (el scroll se reparte por esfuerzo)
 var COSTO = [0];
 (function () { for (var i = 1, c = 0; i <= 1000; i++) { c += 1 + (enAgua(i - 0.5) ? 0 : 2.4 * Math.abs(altoEn(i) - altoEn(i - 1))); COSTO.push(c); } })();
 function xDeCosto(c) {
  var lo = 0, hi = 1000;
  while (hi - lo > 1) { var m = (lo + hi) >> 1; if (COSTO[m] < c) lo = m; else hi = m; }
  return lo + (c - COSTO[lo]) / Math.max(1e-6, COSTO[hi] - COSTO[lo]);
 }

 // El suelo en piezas cortas: cada una aparece bajo los pies y, cuando queda lejos atrás, se desprende y cae
 var PASO = 2.5, piezas = [];
 for (var xi = 0; xi < 1000; xi += PASO) piezas.push({ a: xi, b: xi + PASO, x: xi + PASO / 2, agua: enAgua(xi + PASO / 2), pisado: -1e9, vivo: false, nace: 0, cae: -1e9, vx: 0, vy: 0, gi: 0, a0: 0, ult: 0, r: Math.random() });

 function crear(tipo, capa) {
  var d = document.createElement('div'); d.className = 'sprite s-' + tipo; d.innerHTML = D[tipo]; capa.appendChild(d);
  d._w = d.firstChild.getAttribute('width') * 1; d._h = d.firstChild.getAttribute('height') * 1;
  return d;
 }
 // Las cosas del camino (escenas, auto, barco, piedrita): mismo ciclo que el suelo
 function cosa(el, x, extra) { var o = { el: el, x: x, dy: 0, pisado: -1e9, vivo: false, nace: 0, cae: -1e9, vx: 0, vy: 0, gi: 0, a0: 0, ult: 0 }; for (var k in extra) o[k] = extra[k]; return o; }
 var cosas = ESCENAS.map(function (e) { return cosa(crear(e[0], capaEscenas), e[1], { id: e[2] || '', dy: e[2] === 'p1' ? 1 : 0 }); });
 var auto = cosa(crear('motorhome', capaEscenas), TRAMOS.auto[0], { vehiculo: true });
 var barco = cosa(crear('barco', capaEscenas), TRAMOS.barco[0] + 8, { vehiculo: true, dyH: 4 });
 var luzSuelo = cosa(crear('luz', capaEscenas), LUZ_X, { dyH: -1 });
 cosas.push(auto, barco, luzSuelo);
 var nadador = crear('nadador', capaViajeros), yo = crear('caminante', capaViajeros);
 var dormido = crear('dormido', capaViajeros), agachado = crear('agachado', capaViajeros), caido = crear('caido', capaViajeros);
 var amigos = [crear('companero', capaViajeros), crear('companero', capaViajeros)];
 amigos.forEach(function (a) { a.classList.add('con-luz'); });

 // ¿Está de noche debajo del menú? En la home lo decide el relato; en el resto, el fondo de lo que pasa por
 // debajo del sendero (se mide su luz, así sirve para cualquier sección oscura sin anotarla)
 function luz(txt) {
  var p = txt.split(',').map(parseFloat);
  if (p.length > 3 && p[3] < 0.5) return -1;
  return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255;
 }
 function fondoOscuro(el) {
  for (; el && el !== document.documentElement; el = el.parentElement) {
   var cs = getComputedStyle(el), m, l;
   // Primero el color de fondo (las estrellas de la noche son una imagen encima); si no tiene, el degradé
   if ((m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/))) { l = luz(m[1]); if (l >= 0) return l < 0.4; }
   if (cs.backgroundImage && cs.backgroundImage !== 'none' && (m = cs.backgroundImage.match(/gradient\([^)]*?rgba?\(([^)]+)\)/))) { l = luz(m[1]); if (l >= 0) return l < 0.4; }
  }
  return false;
 }
 function esNoche(y) {
  if (document.body.classList.contains('cine-on') && peli) return y < peli.offsetTop + peli.offsetHeight - window.innerHeight * 2.2;
  var nb = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
  return fondoOscuro(document.elementFromPoint(window.innerWidth / 2, Math.min(window.innerHeight - 1, nb + 48)));
 }

 var ARRIBA = 10, ABAJO = 46;          // el lienzo sobra por arriba (la cima) y por abajo (lo que cae)
 var G = 150, VIDA = 950, VIDA_C = 1100; // gravedad en px/s², cuánto dura lo que cae (suelo y cosas)
 var ultimoY = window.scrollY, quieto = null, pedido = false, mira = 1, desplaza = 0;
 var odo = 0, xPrev = null, polvo = 0, piedras = [], tNoche = 0, yNoche = -1;

 // Pisar: lo que queda entre el paso anterior y este se marca con la distancia recorrida (en px de pantalla);
 // así un salto grande de scroll deja igual un rastro parejo detrás
 function pisar(lista, x, esc, pie) {
  var lo = Math.min(x, xPrev) - pie, hi = Math.max(x, xPrev) + pie;
  for (var i = 0; i < lista.length; i++) { var p = lista[i], px = p.xv !== undefined ? p.xv : p.x; if (px >= lo && px <= hi) p.pisado = Math.max(p.pisado, odo - Math.abs(x - px) * esc); }
 }
 function nacerOCaer(o, vis, ahora, esCosa) {
  if (vis && !o.vivo) { o.vivo = true; o.nace = ahora; o.cae = -1e9; }
  else if (!vis && o.vivo) {
   o.vivo = false; o.cae = ahora; o.a0 = o.ult;
   // se desmorona en terrones: piezas vecinas caen juntas (mismo envión), con un poco de azar cada una
   var terron = esCosa ? Math.random() : Math.sin(o.x * 0.9) * 0.5 + 0.5;
   o.vx = (terron - 0.5) * (esCosa ? 24 : 30) + (Math.random() - 0.5) * 10; o.vy = -2 - Math.random() * (esCosa ? 14 : 7);
   o.gi = (Math.random() - 0.5) * (esCosa ? 160 : 9);
  }
 }
 function colocar(el, xv, yp, W, op, ang, m) {
  el.style.opacity = op > 0.005 ? op.toFixed(3) : '0';
  if (op <= 0.005) return;
  var xp = xv / 1000 * W - desplaza;
  el.style.transform = 'translate(' + (xp - el._w / 2).toFixed(1) + 'px,' + (yp - el._h).toFixed(1) + 'px) rotate(' + (ang || 0).toFixed(1) + 'deg) scaleX(' + (m || 1) + ')';
 }
 function poner(el, xv, W, H, op, ang) { colocar(el, xv, altoEn(xv) / 40 * H, W, op, ang, mira); }

 function pintar() {
  pedido = false;
  var ahora = performance.now();
  var y = window.scrollY, doc = document.documentElement;
  var max = Math.max(1, doc.scrollHeight - doc.clientHeight);
  var Wp = tira.clientWidth || window.innerWidth, H = tira.clientHeight || 30;
  // Todas las lecturas primero y las escrituras después: así no se fuerza el layout a mitad del cuadro
  var nbH = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0, color = getComputedStyle(tira).color, borde = tira.clientTop;
  var cineOn = document.body.classList.contains('cine-on');
  var noche = (y !== yNoche || ahora - tNoche > 380) ? esNoche(y) : null;
  // En el celular el camino mide más que la pantalla (cada escena con su espacio) y se desliza con él
  var W = Math.max(Wp, 1000), esc = W / 1000;
  // Arriba de todo no hay nada: aparece apenas se empieza a bajar
  var aparece = suave(2, 46, y);
  // Al empezar camina rápido hasta la piedrita (la toca al 15 % de la portada); el resto de la historia ocupa
  // hasta las tres cuartas partes de la página, más lento en las subidas
  var y0 = (peli && cineOn) ? peli.offsetTop * 0.15 : max * 0.04;
  var x = y < y0 ? 6 + 40 * (y / y0) : xDeCosto(COSTO[46] + Math.min(1, (y - y0) / Math.max(1, max * 0.74 - y0)) * (COSTO[FIN] - COSTO[46]));
  tira.style.setProperty('--nav-b', nbH + 'px');
  if (noche !== null) { document.body.classList.toggle('en-noche', noche); yNoche = y; tNoche = ahora; }
  if (y !== ultimoY) {
   mira = y < ultimoY ? -1 : 1;
   tira.classList.add('camina');
   clearTimeout(quieto);
   quieto = setTimeout(function () { tira.classList.remove('camina'); }, 220);
  }
  ultimoY = y;
  // (ya no hay camino trazado a la derecha: puede seguir corriéndose hasta el final y él no se sale del borde)
  desplaza = W > Wp ? Math.max(0, x * esc - Wp * 0.38) : 0;

  // Cuánto rastro queda detrás (unos centímetros) y cuánto asoma adelante
  var D0 = Math.max(110, Math.min(230, Wp * 0.12)), AH = 12, AHS = Math.max(70, Math.min(150, Wp * 0.09));
  if (xPrev === null) xPrev = x;
  var anduvo = Math.abs(x - xPrev) * esc;
  odo += anduvo;
  var enAuto = en(TRAMOS.auto, x), enBarco = en(TRAMOS.barco, x), nadando = en(TRAMOS.lago, x);
  auto.xv = x < TRAMOS.auto[0] ? TRAMOS.auto[0] : Math.min(x, TRAMOS.auto[1]);
  barco.xv = x < TRAMOS.barco[0] ? TRAMOS.barco[0] + 8 : Math.min(x, TRAMOS.barco[1]);
  pisar(piezas, x, esc, 0);
  pisar(cosas, x, esc, 0);
  if (auto.xv === x) auto.pisado = odo;
  if (barco.xv === x) barco.pisado = odo;
  xPrev = x;

  // EL SUELO, en el lienzo
  var dpr = Math.min(2, window.devicePixelRatio || 1), cw = Wp, ch = H + ARRIBA + ABAJO;
  if (lienzo.width !== Math.round(cw * dpr) || lienzo.height !== Math.round(ch * dpr)) { lienzo.width = Math.round(cw * dpr); lienzo.height = Math.round(ch * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineCap = 'butt';
  var X = function (xv) { return xv * esc - desplaza; }, Y = function (yv) { return ARRIBA + yv / 40 * H; };
  var activo = false, frente = null;
  function trazo(p, dx, dy, ang, al) {
   if (al <= 0.01) return;
   var x0 = X(p.a), x1 = X(p.b);
   if (x1 < -20 || x0 > cw + 20) return;
   var y0 = Y(p.agua ? ola(p.a) : altoEn(p.a)), y1 = Y(p.agua ? ola(p.b) : altoEn(p.b));
   var cx = (x0 + x1) / 2 + dx, cy = (y0 + y1) / 2 + dy, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, c = Math.cos(ang), s = Math.sin(ang);
   ctx.globalAlpha = al;
   ctx.lineWidth = p.agua ? 1.2 : (Math.abs(hy) > 0.6 ? 1.7 : 1.5);
   ctx.beginPath(); ctx.moveTo(cx - hx * c + hy * s, cy - hx * s - hy * c); ctx.lineTo(cx + hx * c - hy * s, cy + hx * s + hy * c); ctx.stroke();
  }
  for (var i = 0; i < piezas.length; i++) {
   var p = piezas[i], dist = Math.abs(p.x - x) * esc, edad = (odo - p.pisado) / D0;
   nacerOCaer(p, aparece > 0 && (edad < 1 || dist <= AH), ahora, false);
   if (p.vivo) {
    var f = calmo ? 1 : Math.min(1, (ahora - p.nace) / 170), fe = 1 - (1 - f) * (1 - f) * (1 - f);
    if (f < 1) activo = true;
    // atrás se apaga de a poco; adelante asoma tenue
    var al = (p.agua ? 0.62 : 1) * (edad < 1 ? 1 - 0.72 * suave(0.18, 1, edad) : 1 - 0.5 * dist / AH);
    var dy = (1 - fe) * 4;
    // justo antes de soltarse, tiembla
    if (!p.agua && !calmo && edad > 0.8 && edad < 1) dy += Math.sin(ahora * 0.05 + p.r * 40) * 0.5 * suave(0.8, 0.95, edad);
    p.ult = al * fe * aparece;
    trazo(p, 0, dy, 0, p.ult);
    if (p.x > x && (!frente || p.x > frente.x)) frente = p;
   } else if (ahora - p.cae < VIDA) {
    activo = true;
    var t = Math.max(0, (ahora - p.cae) / 1000 - p.r * 0.16), k = (ahora - p.cae) / VIDA;
    if (calmo) trazo(p, 0, 0, 0, p.a0 * (1 - k));
    else if (p.agua) trazo(p, 0, 6 * t, 0, p.a0 * (1 - k) * (1 - k));
    else trazo(p, p.vx * t, p.vy * t + 0.5 * G * t * t, p.gi * t, p.a0 * Math.pow(1 - k, 1.4));
   }
  }
  // La luz que lleva arma el suelo: un brillo chico en el borde de adelante
  var tieneLuz = x >= LUZ_X - 2;
  if (frente && tieneLuz && !frente.agua && aparece > 0) {
   var fx = X(frente.b), fy = Y(altoEn(frente.b)), gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, 3.5);
   gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
   ctx.globalAlpha = 0.35 * aparece; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(fx, fy, 3.5, 0, Math.PI * 2); ctx.fill();
   ctx.fillStyle = color;
  }
  // Piedritas: se le escapan al caminar, más en las cuestas, y caen al vacío
  var cuestaU = (altoEn(x + 4) - altoEn(x - 4)) / 8;
  var libre = !nadando && !enAuto && !enBarco;
  if (!calmo && libre && anduvo > 0 && anduvo < 200 && aparece > 0.5) {
   polvo += anduvo * (1 + 4 * Math.abs(cuestaU));
   while (polvo > 9 && piedras.length < 70) {
    polvo -= 9;
    piedras.push({ x: X(x) - mira * (2 + Math.random() * 4), y: Y(altoEn(x)), vx: -mira * (6 + Math.random() * 22), vy: -(4 + Math.random() * 14), t0: ahora, r: 0.55 + Math.random() * 0.55, v: 600 + Math.random() * 400, d: desplaza });
   }
  }
  if (polvo > 9) polvo = 0;
  for (var j = piedras.length - 1; j >= 0; j--) {
   var q = piedras[j], tq = (ahora - q.t0) / 1000;
   if (ahora - q.t0 > q.v) { piedras.splice(j, 1); continue; }
   activo = true;
   ctx.globalAlpha = 0.75 * (1 - (ahora - q.t0) / q.v) * aparece;
   ctx.beginPath(); ctx.arc(q.x + q.vx * tq - (desplaza - q.d), q.y + q.vy * tq + 0.5 * 260 * tq * tq, q.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // LAS COSAS: asoman antes de que llegue, se ven plenas al pasar y caen cuando quedan atrás
  cosas.forEach(function (o) {
   var xo = o.xv !== undefined ? o.xv : o.x;
   var unido = (o.id === 'p1' && x >= SE_SUMA[0]) || (o.id === 'p2' && x >= SE_SUMA[1]);
   var oculta = unido || (o === luzSuelo && (cineOn || tieneLuz));
   var dist = Math.abs(xo - x) * esc, edad = (odo - o.pisado) / D0;
   if (oculta && o.vivo) { o.vivo = false; o.cae = -1e9; }     // se fue con él: no cae, se suma
   if (!oculta) nacerOCaer(o, aparece > 0 && (edad < 1 || dist <= AHS), ahora, true);
   var yb = altoEn(xo) / 40 * (H + (o.dyH || 0)) + o.dy;
   var ang = o === auto ? Math.max(-14, Math.min(14, Math.atan((altoEn(xo + 10) - altoEn(xo - 10)) / 40 * H / (20 * esc)) * 180 / Math.PI)) : 0;
   if (o.vivo) {
    var f = calmo ? 1 : Math.min(1, (ahora - o.nace) / 320), fe = 1 - Math.pow(1 - f, 3);
    if (f < 1) activo = true;
    var op = edad < 1 ? 1 - 0.55 * suave(0.3, 1, edad) : 0.42 * suave(0, 0.35, (AHS - dist) / AHS);
    if (o.vehiculo && x > (o === auto ? TRAMOS.auto[1] : TRAMOS.barco[1]) + 30) op *= 0.6;
    o.ult = op * fe * aparece;
    colocar(o.el, xo, yb + (1 - fe) * 6, W, o.ult, ang, 1);
   } else if (ahora - o.cae < VIDA_C) {
    activo = true;
    var t = (ahora - o.cae) / 1000, k = (ahora - o.cae) / VIDA_C;
    if (calmo) colocar(o.el, xo, yb, W, o.a0 * (1 - k), ang, 1);
    else colocar(o.el, xo + o.vx * t / esc, yb + o.vy * t + 0.5 * G * t * t, W, o.a0 * Math.pow(1 - k, 1.3), ang + o.gi * t, 1);
   } else o.el.style.opacity = '0';
  });
  tira.classList.toggle('andando', enAuto || enBarco);

  // El viajero: camina, nada o va en el vehículo; inclinado según la cuesta
  var cuesta = (altoEn(x + 8) - altoEn(x - 8)) / 40 * H / (16 * esc);
  var angY = Math.max(-28, Math.min(28, Math.atan(cuesta) * 180 / Math.PI * 0.75));
  var pose = en(POSES.duerme, x) ? 'duerme' : en(POSES.encuentra, x) ? 'encuentra' : en(POSES.cae, x) ? 'cae' : '';
  var brillo = tieneLuz ? 1 : 0.5, recien = tieneLuz && x < LUZ_X + 28;
  poner(yo, x, W, H, libre && !pose ? aparece * brillo : 0, angY);
  poner(dormido, x + 8, W, H, pose === 'duerme' ? aparece * brillo : 0, 0);
  poner(agachado, x, W, H, pose === 'encuentra' ? aparece * brillo : 0, 0);
  poner(caido, x, W, H, pose === 'cae' ? aparece * brillo : 0, 0);
  [yo, dormido, agachado, caido].forEach(function (s) { s.classList.toggle('con-luz', tieneLuz); s.classList.toggle('recien', recien); });
  colocar(nadador, x, altoEn(x) / 40 * (H + 3), W, nadando ? aparece : 0, 0, mira);
  // Los compañeros caminan detrás; en el auto y el barco van adentro
  amigos.forEach(function (a, i) {
   var xa = x - (i + 1) * 16 * mira / esc;
   var oculto = en(TRAMOS.auto, xa) || en(TRAMOS.barco, xa) || enAuto || enBarco || en(TRAMOS.lago, xa);
   poner(a, xa, W, H, x >= SE_SUMA[i] && !oculto ? aparece : 0, 0);
  });
  // La piedrita de luz: desde acá sale la luz grande que baja a la Tierra (la escena 3D lee este punto)
  window.__luzSendero = { x: LUZ_X * esc - desplaza, y: nbH + borde + altoEn(LUZ_X) / 40 * H - 5 };
  if (activo) pedir();
 }
 function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(pintar); } }
 window.addEventListener('scroll', pedir, { passive: true });
 window.addEventListener('resize', pedir);
 setInterval(pedir, 400);
 pintar();
})();
