// EL RELATO SE CUENTA SOLO (5-dic-2026). Al entrar a la portada, la película de home-scroll.js avanza sola,
// escena por escena, con el tiempo justo para leer cada frase, y termina en «¿En qué lugar te sentís hoy?».
// Cualquier gesto de la persona (rueda, dedo, teclas de scroll, un clic) la pausa y sigue a mano.
// El botón la retoma desde donde está o salta directo a la invitación.
// No corre con movimiento reducido, sin la película (sin WebGL), si se entra con un #ancla o ya bajando,
// ni cuando se vuelve a la portada desde otra página de la web o con el botón atrás.
// No guarda nada en el navegador (cookies.html lo promete): se fija de dónde viene la persona.
const cine = window.__egsCine;
const lenis = window.__egsLenis;
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const destino = document.getElementById('invitacion');
let visto = false;
try { visto = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { /* referrer raro: corre */ }
try {
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') visto = true;
} catch (e) { /* nada */ }

if (cine && destino && !reduce && document.body.classList.contains('cine-on') && window.scrollY < 40 && !location.hash && !visto) montar();

function montar() {
  const ESPERA = 3600;   // la portada (y sus dos puertas) se mira tranquila antes de que arranque
  const PRIMERO = 2700;  // de la portada a la primera frase: se abren las puertas y baja la luz
  const PASO = 1900;     // de una escena a la otra: la cámara viaja
  const FINAL = 2600;    // del nombre a la invitación (pasa por el destello)
  const lectura = (palabras) => Math.min(5600, Math.max(2600, 1100 + palabras * 290));
  const n = cine.escenas.length;
  // Dónde parar: la frase de la escena ya entró y todavía no empezó a irse. En el clímax, cuando ya está el botón.
  // El final tiene sus propias paradas (el nombre, la ronda de personas, las estrellas que bajan), con su propio tiempo de viaje
  const paradas = cine.escenas.flatMap((palabras, i) => (i === n - 1 ? (cine.paradasFinal || [{ t: i + 1.92, espera: 3400 }]) : [{ t: i + 1.6, espera: lectura(palabras) }]));
  const suave = (x) => -(Math.cos(Math.PI * x) - 1) / 2;

  const PAUSA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9M10.5 3.5v9"/></svg>';
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="lleno" d="M5 3.4v9.2l7.6-4.6z"/></svg>';
  const ui = document.createElement('div');
  ui.className = 'relato-control';
  ui.setAttribute('role', 'group');
  ui.setAttribute('aria-label', 'El relato de la portada');
  ui.innerHTML = '<button type="button" class="rc-play"></button><span class="rc-sep" aria-hidden="true"></span>' +
    '<button type="button" class="rc-saltar">Saltar</button><span class="rc-linea" aria-hidden="true"></span>';
  document.body.appendChild(ui);
  document.body.classList.add('relato-solo');
  const btnPlay = ui.querySelector('.rc-play');
  const btnSaltar = ui.querySelector('.rc-saltar');

  let estado = 'espera';   // espera, corre, pausa, fin
  let reloj = 0, tween = 0;

  function pintar() {
    const corre = estado === 'corre' || estado === 'espera';
    btnPlay.innerHTML = corre ? PAUSA + '<span>Pausar</span>' : PLAY + '<span>Seguir<span class="rc-largo"> el relato</span></span>';
    ui.classList.toggle('pausado', !corre);
  }

  // ---------- mover el scroll ----------
  function detener() {
    clearTimeout(reloj);
    cancelAnimationFrame(tween);
    if (lenis && typeof lenis.stop === 'function') { lenis.stop(); lenis.start(); }
  }
  function irA(y, ms, luego) {
    if (lenis && typeof lenis.scrollTo === 'function') {
      lenis.scrollTo(y, { duration: ms / 1000, easing: suave, force: true, onComplete: luego });
      return;
    }
    const y0 = window.scrollY, t0 = performance.now();
    const paso = (ahora) => {
      const k = Math.min(1, (ahora - t0) / ms);
      window.scrollTo(0, y0 + (y - y0) * suave(k));
      if (k < 1) tween = requestAnimationFrame(paso); else if (luego) luego();
    };
    tween = requestAnimationFrame(paso);
  }
  const yDestino = () => destino.getBoundingClientRect().top + window.scrollY - 70;

  function seguir() {
    if (estado !== 'corre') return;
    const y = window.scrollY;
    const k = paradas.findIndex((p) => cine.yDe(p.t) > y + 4);
    if (k < 0) { irA(yDestino(), FINAL, terminar); return; }
    irA(cine.yDe(paradas[k].t), y < 10 ? PRIMERO : (paradas[k].ms || PASO), () => {
      if (estado === 'corre') reloj = setTimeout(seguir, paradas[k].espera);
    });
  }

  function arrancar() {
    estado = 'corre';
    pintar();
    seguir();
  }
  function pausar() {
    if (estado !== 'corre' && estado !== 'espera') return;
    estado = 'pausa';
    detener();
    pintar();
  }
  function terminar() {
    if (estado === 'fin') return;
    estado = 'fin';
    clearTimeout(reloj);
    ui.classList.remove('ver');
    document.body.classList.remove('relato-solo');
    setTimeout(() => ui.remove(), 600);
  }

  btnPlay.addEventListener('click', () => { if (estado === 'pausa') arrancar(); else pausar(); });
  btnSaltar.addEventListener('click', () => {
    detener();
    estado = 'saltando';
    if (lenis && typeof lenis.scrollTo === 'function') lenis.scrollTo(yDestino(), { immediate: true, force: true });
    else window.scrollTo(0, yDestino());
    terminar();
  });

  // ---------- la persona toma el control ----------
  const afuera = (e) => !ui.contains(e.target);
  window.addEventListener('wheel', pausar, { passive: true });
  window.addEventListener('touchstart', (e) => { if (afuera(e)) pausar(); }, { passive: true });
  window.addEventListener('pointerdown', (e) => { if (afuera(e)) pausar(); });
  window.addEventListener('keydown', (e) => {
    if (!afuera(e)) return;
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Spacebar', 'Home', 'End'].includes(e.key)) pausar();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

  // Cuánto del relato pasó (la línea fina del botón) y, si la persona ya bajó más allá del relato, se va
  const marcar = () => {
    if (estado === 'fin') return;
    const fin = cine.fin();
    ui.style.setProperty('--avance', Math.max(0, Math.min(1, window.scrollY / Math.max(1, fin))).toFixed(4));
    if (estado === 'pausa' && window.scrollY > fin + 40) terminar();
    requestAnimationFrame(marcar);
  };
  requestAnimationFrame(marcar);

  pintar();
  setTimeout(() => { if (estado !== 'fin') ui.classList.add('ver'); }, 900);
  reloj = setTimeout(() => { if (estado === 'espera') arrancar(); }, ESPERA);
}
