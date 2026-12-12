// CINE: la home cuenta, en un solo plano 3D, de la oscuridad a la luz y del cielo a la tierra.
// Guion en brand/web-home-guion-cine.md. Cinco actos:
//   1. Oscuridad: la Tierra sin luz y, arriba, una luz pequeña (El Gran Sueño de Dios).
//   2. La luz baja: al primer movimiento desciende, toca el planeta y el amanecer se extiende desde ahí.
//   3. Vida y color: el color aparece solo donde llegó la luz (verdes, montañas, mar).
//   4. Aventura: la cámara vuela bajo sobre el relieve y se dibuja un sendero, como alguien con mochila.
//   5. Gran Comisión: desde el final del sendero salen arcos a las naciones y las ciudades se encienden una
//      tras otra; aparece El Gran Sueño y la luz inunda la pantalla hasta volverse la página.
// Profundidad (6-dic-2026): la Tierra nunca va de un costado al otro. La cámara se aleja y se acerca, como respirando:
// se va hacia atrás entre estrellas que están a distintas distancias (pasan a los costados) y vuelve hacia adelante.
// Las frases también entran y salen en profundidad, en el mismo sentido en que viaja la cámara.
// Dos movimientos: la Tierra se aleja girando mientras la luz toca Israel y se extiende a todo el mundo, y después
// vuelve de a poco hacia quien mira hasta volar bajo por los Andes. Las frases viajan en el mismo sentido. Mientras
// se viaja, las estrellas vienen hacia quien mira en estelas y el cielo gira un poco. Al final la Tierra queda toda
// iluminada y entera, se separa en puntos de luz desde Israel hacia afuera y los puntos forman una ronda de personas
// tomadas de la mano donde estaba ella; si se sigue bajando, todas las estrellas bajan a las personas y quedan solo ellas
// y el nombre; al final la cámara entra en la ronda.
// Three.js 0.160 + postprocessing 6.35 (God Rays) + GSAP 3.12; texturas NASA (dominio público) en assets/tierra.
// Sin WebGL, sin GSAP o con movimiento reducido no se activa nada: la página se ve como siempre.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, GodRaysEffect, CopyPass } from 'postprocessing';

const peli = document.getElementById('pelicula');
const canvas = document.querySelector('.cine-tierra');
const alba = document.querySelector('.cine-alba');
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap;
let gl = null;
try { gl = canvas && canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
// Sin placa de video (6-dic-2026): si el navegador dibuja el 3D con el procesador, la película va a los saltos y gasta
// batería aun en su escalón más liviano (80 ms por cuadro medidos en el servidor de PageSpeed). Ahí se ve la portada de
// siempre, la misma de quien tiene activado reducir movimiento. Los celulares tienen todos placa: ven la película.
let placa = '';
try { const info = gl && gl.getExtension('WEBGL_debug_renderer_info'); placa = gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : ''; } catch (e) { placa = ''; }
const sinPlaca = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(placa);
if (sinPlaca) { try { const p = gl.getExtension('WEBGL_lose_context'); if (p) p.loseContext(); } catch (e) { /* nada */ } }
if (sinPlaca && /[?&]diag=1/.test(location.search)) setTimeout(() => console.error('diag sin placa: portada de siempre ' + JSON.stringify({ placa })), 3000);

if (peli && canvas && alba && !reduce && gsap && gl && !sinPlaca) iniciar();

function iniciar() {
  const escenario = peli.querySelector('.peli-escenario');
  const secciones = [...escenario.querySelectorAll(':scope > section')];
  const climax = secciones[secciones.length - 1];
  const nombre = climax.querySelector('.name-reveal');

  // La Tierra queda siempre al centro (6-dic-2026): las frases van arriba, nunca a un costado
  const LADOS = ['arriba', 'arriba', 'arriba', 'arriba', 'arriba', 'arriba', 'arriba', 'arriba', 'arriba', 'centro'];
  secciones.forEach((s, i) => s.setAttribute('data-lado', LADOS[i] || 'centro'));
  const renglones = secciones.map((s) => {
    const lista = [];
    s.querySelectorAll('.st-small, .st-big').forEach((p) => {
      p.innerHTML = p.innerHTML.split(/<br\s*\/?>/i).map((t) => '<span class="renglon"><span class="renglon-in">' + t.trim() + '</span></span>').join('');
      lista.push(...p.querySelectorAll('.renglon-in'));
    });
    return lista;
  });

  // Línea de tiempo: de 0 a 1 la portada; cada escena dura 1 (la escena i empieza en i + 1).
  // El final (el nombre) llega apenas se va la última frase; después la Tierra se vuelve personas de la mano
  const ESC = secciones.length + 2.8;   // el final tiene dos tramos más: la Tierra se vuelve personas y las estrellas bajan
  const DUR = 1 + ESC;
  const LARGO = 0.3;   // propuesta minimalista: el relato pide menos scroll (antes 0.5)
  document.body.classList.add('cine-on');
  peli.classList.add('peli-on');
  const siguiente = peli.nextElementSibling;
  // Todo lo que viene después del relato queda oculto hasta el corte (si no, asoma por debajo de la película)
  const despues = [];
  for (let n = siguiente; n; n = n.nextElementSibling) if (n.matches('section, footer')) despues.push(n);
  // Las secciones van dentro de <main> y el pie quedó afuera (5-dic-2026): el pie también espera al corte
  const pie = document.querySelector('body > footer');
  if (pie && !despues.includes(pie)) despues.push(pie);
  const medir = () => {
    peli.style.height = ((ESC * LARGO + 2) * window.innerHeight) + 'px';
    // La sección que sigue sube por encima de la luz que inundó la pantalla: sin escenario vacío entre medio
    // Queda montada justo donde termina el relato, invisible; aparece de golpe al terminar (un corte, sin scroll de por medio)
    if (siguiente) { Object.assign(siguiente.style, { marginTop: (-2 * window.innerHeight + 64) + 'px', paddingTop: '15vh', position: 'relative', zIndex: '7', transition: 'opacity 0.35s ease' }); }
  };
  medir();

  // ---------- Render ----------
  let movil = window.innerWidth < 700;
  const PR = Math.min(window.devicePixelRatio || 1, movil ? 1.4 : 1.6);
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true });
  // Calidad que se adapta al aparato (5 y 6-dic-2026). Donde la película va fluida no cambia nada. En la computadora
  // la resolución no se toca nunca: si no llega, primero se ahorra lo que no se ve y después el suavizado de bordes.
  // En un celular que no llega, la resolución baja de a un escalón (nunca vuelve a subir) para que vaya suave.
  // Sin placa de video la película no arranca (ver arriba).
  const MS = Math.min(movil ? 2 : 4, renderer.capabilities.maxSamples || 0);
  const NIVELES = movil
    ? [{ pr: PR, ms: MS }].concat([1.1, 0.85, 0.7].filter((x) => x < PR - 0.05).map((pr, i, a) => ({ pr, ms: i === a.length - 1 ? 0 : MS })))
    : [{ pr: PR, ms: MS }, { pr: PR, ms: Math.min(2, MS) }, { pr: PR, ms: 0 }].filter((n, i, a) => !i || n.ms !== a[i - 1].ms);
  let nivel = 0;
  renderer.setPixelRatio(PR);
  renderer.setClearColor(0x000000, 1);
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
  const tierra = new THREE.Group();
  escena.add(tierra);
  const aXYZ = (lon, lat, r = 1) => {
    const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo));   // misma convención que el mapa de la esfera
  };

  // La luz llega desde arriba y se extiende por el mundo desde donde toca
  const uSol = new THREE.Vector3(0.3, 0.62, 0.72).normalize();
  const uRevelaC = new THREE.Vector3(0, 1, 0.15).normalize();
  const vacia = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); vacia.needsUpdate = true;
  const uT = {
    uDia: { value: vacia }, uRelieve: { value: vacia }, uAgua: { value: vacia },
    uSol: { value: uSol }, uRevela: { value: 0 }, uRevelaC: { value: uRevelaC }, uListo: { value: 0 }, uVida: { value: 0 }, uGente: { value: 0 }, uCentro: { value: new THREE.Vector3(0, 0, 1) }, uBump: { value: movil ? 1.6 : 2.2 }
  };
  // Texturas NASA (dominio público, vía three-globe) comprimidas y guardadas en la web: 2k en el celular, 4k en computadora
  const IMG = '/assets/tierra/';
  const cargador = new THREE.TextureLoader();
  cargador.setCrossOrigin('anonymous');
  const textura = (archivo, srgb) => new Promise((ok) => cargador.load(IMG + archivo, (t) => {
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    ok(t);
  }, undefined, () => ok(null)));
  Promise.all([textura(movil ? 'tierra-dia-2k.webp' : 'tierra-dia-4k.webp', true), textura('tierra-relieve.webp', false), textura('tierra-agua.webp', false)])
    .then(([dia, relieve, agua]) => {
      if (!dia) return;
      uT.uDia.value = dia;
      if (relieve) uT.uRelieve.value = relieve;
      if (agua) uT.uAgua.value = agua;
      gsap.to(uT.uListo, { value: 1, duration: 1.2, ease: 'power2.out' });
    });

  const matTierra = new THREE.ShaderMaterial({
    uniforms: uT,
    vertexShader: `
      varying vec2 vUv; varying vec3 vNw; varying vec3 vPw; varying vec3 vLoc;
      void main(){ vUv = uv; vLoc = position; vNw = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vPw = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform sampler2D uDia, uRelieve, uAgua; uniform vec3 uSol, uRevelaC;
      uniform float uRevela, uListo, uBump, uVida, uGente; uniform vec3 uCentro;
      varying vec2 vUv; varying vec3 vNw; varying vec3 vPw; varying vec3 vLoc;
      void main(){
        // El final: la Tierra se separa en puntos de luz, primero Israel (donde empezó la luz) y de ahí hacia afuera;
        // el borde del mundo queda hasta el último, así se sigue viendo su forma
        float dLoc = 0.72 * clamp((1.0 - dot(normalize(vLoc), uCentro)) / 0.75, 0.0, 1.0) + 0.28 * (0.5 + 0.5 * sin(vLoc.x * 7.1 + 1.7 * sin(vLoc.y * 5.3)) * sin(vLoc.z * 6.3 + 3.1 * vLoc.y));
        float queda = dLoc - uGente / 0.55;
        if (uGente > 0.0005 && queda < 0.0) discard;
        vec3 ng = normalize(vNw);
        vec3 V = normalize(cameraPosition - vPw);
        // Relieve de las montañas (bump por derivadas del mapa de altura)
        float h = texture2D(uRelieve, vUv).r;
        vec3 dpx = dFdx(vPw), dpy = dFdy(vPw);
        float dhx = dFdx(h), dhy = dFdy(h);
        vec3 r1 = cross(dpy, ng), r2 = cross(ng, dpx);
        float det = dot(dpx, r1);
        vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
        vec3 n = normalize(abs(det) * ng - grad * uBump * 0.012);

        // Color de la línea de Adrián: natural, sombras frías, firma verde pino
        vec3 c = texture2D(uDia, vUv).rgb;
        float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(mix(vec3(L), c, 0.88 + 0.42 * uVida), 0.0);   // al final, más color: la vida
        float verde = smoothstep(0.0, 0.06, c.g - max(c.r, c.b));
        c = mix(c, c * vec3(0.84, 1.0, 0.9), verde * 0.65);
        float agua = texture2D(uAgua, vUv).r;
        c = mix(c, c * vec3(0.78, 0.9, 1.0) * 0.82, agua);

        // De la oscuridad a la luz: donde llegó la luz hay color; donde no, apenas una sombra gris
        float ang = acos(clamp(dot(ng, uRevelaC), -1.0, 1.0));
        float rev = max(smoothstep(uRevela, uRevela - 0.5, ang), uVida);
        float frente = uRevela > 0.001 ? smoothstep(0.22, 0.0, abs(ang - uRevela + 0.1)) * (1.0 - smoothstep(2.9, 3.3, uRevela)) : 0.0;
        vec3 base = mix(vec3(L) * 0.3, c, rev);
        float d = max(dot(n, uSol), 0.0);
        // El final: la luz ya no viene de un lado, la Tierra entera está iluminada, cálida, con brillo propio
        d = mix(d, 0.5 + 0.5 * max(dot(n, V), 0.0), uVida);
        vec3 luz = base * (0.006 + 1.2 * d * mix(0.1, 1.0, rev));
        luz = luz * mix(vec3(1.0), vec3(1.1, 1.04, 0.95), uVida) + c * 0.2 * uVida;
        luz += vec3(1.0, 0.98, 0.95) * pow(max(dot(reflect(-uSol, n), V), 0.0), 38.0) * agua * rev * 0.55;
        luz += c * frente * 0.35 + vec3(0.92, 0.96, 1.0) * frente * 0.05;

        // Borde de atmósfera: un hilo de luz en la oscuridad, pleno cuando llegó el día
        float fres = pow(1.0 - max(dot(ng, V), 0.0), 4.0);
        vec3 borde = mix(vec3(0.62, 0.78, 0.96), vec3(1.0, 0.93, 0.84), uVida) * fres * mix(0.14, 1.0, rev) * mix(0.2 + 0.8 * smoothstep(-0.4, 0.6, dot(ng, uSol)), 1.9, uVida);

        luz += vec3(1.0, 0.93, 0.8) * smoothstep(0.035, 0.0, queda) * step(0.0005, uGente) * 0.55;
        gl_FragColor = vec4(luz * uListo + borde, 1.0);
        #include <colorspace_fragment>
      }`
  });
  tierra.add(new THREE.Mesh(new THREE.SphereGeometry(1, 160, 160), matTierra));

  // Atmósfera exterior, que también se enciende con la luz
  const uAtm = { uSol: { value: uSol }, uFuerza: { value: 0.2 }, uVida: { value: 0 } };
  const atmosfera = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), new THREE.ShaderMaterial({
    uniforms: uAtm,
    vertexShader: 'varying vec3 vN; varying vec3 vNw; void main(){ vN = normalize(normalMatrix*normal); vNw = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uSol; uniform float uFuerza, uVida; varying vec3 vN; varying vec3 vNw; void main(){ float i = pow(clamp(-vN.z, 0.0, 1.0), 3.0); float s = mix(clamp(dot(vNw, uSol) * 0.6 + 0.55, 0.1, 1.1), 1.15, uVida); float a = i * s * uFuerza * (1.0 + 0.9 * uVida); gl_FragColor = vec4(mix(vec3(0.55,0.74,0.96), vec3(1.0,0.92,0.82), uVida) * a, a); }',
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  }));
  atmosfera.scale.setScalar(1.13);
  escena.add(atmosfera);

  const uComunes = { uPR: { value: PR }, uTiempo: { value: 0 } };

  // ---------- El final: la Tierra se deshace en una ronda de personas tomadas de la mano (6-dic-2026) ----------
  // Cada punto nace en un lugar de la Tierra, con su color, cuando ese lugar se separa (primero Israel y de ahí
  // hacia afuera); vuela poco y ocupa su sitio en una figura. Las figuras forman dos rondas donde estaba la Tierra,
  // con la cabeza hacia afuera, como alrededor del mundo: el planeta conserva su forma, hecho de personas. Las metas
  // van en radios de la Tierra desde su centro en pantalla (uCentroP, uRadioP, que se miden en cada cuadro), así la
  // ronda queda justo donde estaba ella en cualquier pantalla. Las dos rondas giran despacio, en sentidos contrarios.
  const uFin = { uCentroP: { value: new THREE.Vector2(0, -0.4) }, uRadioP: { value: 0.4 }, uAsp: { value: 1 } };
  const nGente = movil ? 7000 : 14000;
  const geoGente = new THREE.BufferGeometry();
  geoGente.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nGente * 3), 3));   // dónde nace, sobre la Tierra
  geoGente.setAttribute('aMeta', new THREE.BufferAttribute(new Float32Array(nGente * 4), 4));      // adónde llega, cuánto brilla, hacia dónde gira su ronda
  geoGente.setAttribute('aAzar', new THREE.BufferAttribute(new Float32Array(nGente * 4), 4));
  geoGente.setAttribute('aOrden', new THREE.BufferAttribute(new Float32Array(nGente), 1));          // cuándo se separa
  const uGente = { uP: { value: 0 }, uDia: uT.uDia };
  const gente = new THREE.Points(geoGente, new THREE.ShaderMaterial({
    uniforms: Object.assign(uGente, uFin, uComunes),
    vertexShader: `
      attribute vec4 aMeta; attribute vec4 aAzar; attribute float aOrden;
      uniform float uP, uAsp, uRadioP, uPR, uTiempo; uniform vec2 uCentroP; uniform sampler2D uDia;
      varying vec3 vC; varying float vA;
      void main(){
        vec3 d = normalize(position);
        float ini = aOrden * 0.55, e = clamp((uP - ini) / 0.42, 0.0, 1.0), es = e * e * (3.0 - 2.0 * e);
        vec4 cA = projectionMatrix * modelViewMatrix * vec4(d * 1.004, 1.0);
        float g = uTiempo * 0.035 * aMeta.w;
        vec2 m = mat2(cos(g), sin(g), -sin(g), cos(g)) * aMeta.xy, esc = vec2(uRadioP / uAsp, uRadioP);
        vec2 a = cA.xy / cA.w, b = uCentroP + m * esc;
        float arco = sin(es * 3.14159);
        // al separarse se abren un poco hacia afuera, como polvo de luz, y se vuelven a juntar en su lugar
        vec2 q = mix(a, b, es) + (vec2(sin(aAzar.x * 6.283 + es * 4.0), cos(aAzar.y * 6.283 + es * 3.0)) * 0.1 + m * 0.2) * arco * esc;
        gl_Position = vec4(q, mix(clamp(cA.z / cA.w, -1.0, 1.0), -0.5, es), 1.0);
        vec2 uv = vec2(fract(atan(d.z, -d.x) / 6.2831853), 1.0 - acos(clamp(d.y, -1.0, 1.0)) / 3.14159265);
        vec3 propio = texture2D(uDia, uv).rgb * 1.25 + 0.05;
        vC = mix(propio, mix(vec3(1.0, 0.94, 0.84), vec3(0.62, 0.8, 0.98), step(0.88, aAzar.w)), 0.72 * es) * (1.0 + 0.25 * es);
        vA = smoothstep(ini, ini + 0.03, uP) * mix(1.0, aMeta.z, es);
        gl_PointSize = mix(2.6, aAzar.z, es) * uPR;
      }`,
    fragmentShader: `
      varying vec3 vC; varying float vA;
      void main(){ vec2 q = gl_PointCoord - 0.5; float a = exp(-dot(q, q) * 20.0) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC, a);
        #include <colorspace_fragment>
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false
  }));
  gente.frustumCulled = false;
  gente.visible = false;
  gente.renderOrder = 5;
  tierra.add(gente);

  // Estrellas del viaje (6-dic-2026): repartidas en profundidad delante de quien mira, no pegadas a un fondo.
  // Quietas casi no se mueven (flotan hacia adelante muy despacio); cuando la cámara viaja, hacia atrás o hacia
  // adelante, todas vienen hacia quien mira, más rápido cuanto más rápido es el viaje, y se estiran en estelas:
  // la Tierra se va al fondo y el cielo pasa de largo. Cada estrella es una tira que va de donde está a donde
  // estaba un instante antes, con su luz repartida a lo largo. Nunca pasan por delante de la Tierra.
  // Repartidas en un disco (no en un rectángulo) para que el cielo pueda girar sin dejar rincones vacíos
  const nCerca = movil ? 3400 : 7000, nLejos = movil ? 2600 : 5000, nE = nCerca + nLejos;
  const xyf = new Float32Array(nE * 3), ce = new Float32Array(nE * 3), de = new Float32Array(nE * 4);
  for (let i = 0; i < nE; i++) {
    const cerca = i < nCerca;
    const rr = Math.sqrt(Math.random()), aa = Math.random() * Math.PI * 2;
    xyf.set([rr * Math.cos(aa), rr * Math.sin(aa), Math.random()], i * 3);
    const tono = Math.random(), brillante = Math.random() < 0.035;
    ce.set(tono < 0.15 ? [0.8, 0.88, 1.0] : tono < 0.23 ? [1.0, 0.9, 0.78] : [0.98, 0.97, 0.95], i * 3);
    de.set([brillante ? 1.25 : 0.28 + 0.72 * Math.pow(Math.random(), 2.5), (brillante ? 1.8 : 1) * (0.7 + Math.random() * 0.6), Math.random(), cerca ? 0 : 1], i * 4);
  }
  const ge = new THREE.InstancedBufferGeometry();
  ge.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3));   // x: de la estrella a su estela; y: el ancho
  ge.setIndex([0, 1, 2, 2, 1, 3]);
  ge.setAttribute('aXYF', new THREE.InstancedBufferAttribute(xyf, 3));
  ge.setAttribute('aColor', new THREE.InstancedBufferAttribute(ce, 3));
  ge.setAttribute('aDatos', new THREE.InstancedBufferAttribute(de, 4));
  ge.setAttribute('aMetaE', new THREE.InstancedBufferAttribute(new Float32Array(nE * 4), 4));   // al final: a qué persona baja
  ge.instanceCount = nE;
  const uEst = {
    uViaje: { value: 0 }, uEstela: { value: 0 }, uRapidez: { value: 0 }, uGiro: { value: 0 }, uGiroE: { value: 0 },
    uCam: { value: new THREE.Vector3() }, uMedio: { value: new THREE.Vector2(1, 1) }, uRes: { value: new THREE.Vector2(1, 1) },
    uTierra: { value: new THREE.Vector3(0, 0, -1) }, uTierraR: { value: 0 }, uBaja: { value: 0 }
  };
  const estrellas = new THREE.Mesh(ge, new THREE.ShaderMaterial({
    uniforms: Object.assign(uEst, uFin, uComunes),
    vertexShader: `
      attribute vec3 aXYF; attribute vec3 aColor; attribute vec4 aDatos; attribute vec4 aMetaE;
      uniform float uPR, uTiempo, uViaje, uEstela, uRapidez, uTierraR, uGiro, uGiroE, uBaja, uAsp, uRadioP;
      uniform vec3 uCam, uTierra; uniform vec2 uMedio, uRes, uCentroP;
      varying float vA, vLen, vR; varying vec3 vC; varying vec2 vQ;
      void main(){
        float lejos = aDatos.w;
        float dMin = mix(0.5, 45.0, lejos), largo = mix(72.0, 150.0, lejos), ritmo = mix(1.0, 0.6, lejos);
        float u = mod(aXYF.z * largo - uViaje * ritmo, largo);
        float d = dMin + u;
        // El cielo gira un poco mientras se viaja, como un remolino lento (las lejanas, menos)
        vec2 o = aXYF.xy * uMedio * (dMin + largo);
        float g = uGiro * ritmo, gT = g - uGiroE * ritmo;
        vec3 p = vec3(cos(g) * o.x - sin(g) * o.y, sin(g) * o.x + cos(g) * o.y, -d) + uCam;
        vec3 pT = vec3(cos(gT) * o.x - sin(gT) * o.y, sin(gT) * o.x + cos(gT) * o.y, -d - uEstela * ritmo) + uCam;
        vec4 cH = projectionMatrix * viewMatrix * vec4(p, 1.0);
        vec4 cT = projectionMatrix * viewMatrix * vec4(pT, 1.0);
        vec2 sH = cH.xy / cH.w * 0.5 * uRes, sT = cT.xy / cT.w * 0.5 * uRes;
        float tam = aDatos.y * 64.0 / d;
        float cercania = mix(5.0, 1.2, uRapidez);
        float a = aDatos.x * smoothstep(0.0, mix(1.5, 6.0, lejos), u) * smoothstep(0.0, 6.0, largo - u) * smoothstep(cercania * 0.3, cercania, d) * (1.0 - smoothstep(160.0, 200.0, d));
        a *= 0.84 + 0.16 * sin(uTiempo * (0.5 + aDatos.z * 1.7) + aDatos.z * 40.0);
        if (tam < 1.5) { a *= tam / 1.5; tam = 1.5; }
        tam = min(tam, 9.0);
        // Delante de la Tierra no hay estrellas: se apagan dentro de su disco
        if (d < uTierra.z) a *= smoothstep(uTierraR, uTierraR * 1.2 + 6.0, length(sH - uTierra.xy));
        // Al final todas las estrellas bajan a las personas: cada una va derecho a un punto de una figura, arranca
        // despacio, se apura y se posa suave, y se queda ahí como una luz más de esa persona
        vec3 col = aColor;
        if (uBaja > 0.0) {
          float e = clamp((uBaja - aMetaE.z * 0.5) / 0.5, 0.0, 1.0), e2 = max(0.0, e - 0.014 * (1.0 - e * e));   // una cola corta: se ven como puntos que caen, no como hilos
          float g = uTiempo * 0.035 * aMetaE.w;
          vec2 bP = (uCentroP + mat2(cos(g), sin(g), -sin(g), cos(g)) * aMetaE.xy * vec2(uRadioP / uAsp, uRadioP)) * 0.5 * uRes;
          vec2 sI = sH;
          sH = mix(sI, bP, e * e * (3.0 - 2.0 * e));
          sT = mix(sI, bP, e2 * e2 * (3.0 - 2.0 * e2));
          tam = mix(tam, 2.2, smoothstep(0.0, 1.0, e));
          a = mix(a, 0.34, smoothstep(0.0, 0.25, e));
          col = mix(aColor, vec3(1.0, 0.94, 0.85), e);
        }
        vec2 dir = sT - sH; float largoE = length(dir), len = min(largoE, 280.0);
        vec2 eje = largoE > 0.01 ? dir / largoE : vec2(1.0, 0.0), perp = vec2(-eje.y, eje.x);
        a *= pow(tam / (tam + len), 0.55);
        // Arriba están las frases: ahí las estelas se atenúan para que se lean bien
        a *= 1.0 - 0.55 * uRapidez * smoothstep(0.15, 0.6, sH.y / (0.5 * uRes.y));
        float R = tam * 0.5, along = -R + position.x * (len + 2.0 * R), across = position.y * R;
        vQ = vec2(along, across); vLen = len; vR = R; vA = a; vC = col;
        gl_Position = vec4((sH + eje * along + perp * across) / (0.5 * uRes) * cH.w, cH.z, cH.w);
      }`,
    fragmentShader: `
      varying float vA, vLen, vR; varying vec3 vC; varying vec2 vQ;
      void main(){ vec2 q = vec2(vQ.x - clamp(vQ.x, 0.0, vLen), vQ.y) / vR; float d2 = dot(q, q); float a = (exp(-d2 * 6.0) + 0.18 * exp(-d2 * 1.6)) * vA; if (a < 0.004) discard; gl_FragColor = vec4(vC, a); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  }));
  estrellas.frustumCulled = false;
  escena.add(estrellas);
  // El viaje: la cámara cuenta cuánto se mueve y eso empuja a las estrellas hacia quien mira
  const EMPUJE = 2.6;
  let viaje = 0, velSuave = 0, czPrevio = null, giroCielo = 0;
  const vTierra = new THREE.Vector3();
  const puntoLuz = (tam) => new THREE.ShaderMaterial({
    uniforms: Object.assign({ uA: { value: 0 }, uTam: { value: tam } }, uComunes),
    vertexShader: 'uniform float uPR, uA, uTiempo, uTam; varying float vA; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vA = uA*(0.88+0.12*sin(uTiempo*2.4)); gl_PointSize = uTam*uPR/(-mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = (exp(-d*d*140.)*1.5 + exp(-d*d*16.)*0.35) * vA; gl_FragColor = vec4(vec3(0.9,0.95,1.0)*a, a); }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  const unPunto = (mat, padre) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1.01], 3)); const p = new THREE.Points(g, mat); padre.add(p); return p; };

  // Tu lugar: un punto de luz que se enciende
  const matLugar = puntoLuz(420);   // se enciende con la Tierra ya lejos: más grande para que se vea
  const lugar = unPunto(matLugar, tierra);

  // El sendero: un camino sobre el relieve que se dibuja mientras la cámara vuela bajo
  const matSendero = new THREE.ShaderMaterial({
    uniforms: { uProg: { value: 0 } },
    vertexShader: 'attribute float aT; varying float vT; void main(){ vT = aT; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uProg; varying float vT; void main(){ if (vT > uProg) discard; float a = 0.7 + 0.9*smoothstep(uProg-0.12, uProg, vT); gl_FragColor = vec4(vec3(1.0,0.95,0.86)*a, a); }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  const sendero = new THREE.Line(new THREE.BufferGeometry(), matSendero);
  tierra.add(sendero);
  const matCaminante = puntoLuz(70);
  const caminante = unPunto(matCaminante, tierra);
  let caminoPts = [];

  // Ciudades de las naciones: se encienden una tras otra, cada una con un pulso
  const CIUDADES = [
    [-58.4, -34.6], [-3.7, 40.4], [19.8, 41.3], [36.3, 33.5], [35.9, 31.95], [35.5, 33.9], [31.2, 30.0], [36.16, 36.2], [23.7, 37.98], [12.5, 41.9], [-77.0, -12.0], [-99.1, 19.4], [-74.0, 40.7],
    [-0.1, 51.5], [36.8, -1.3], [3.4, 6.5], [77.2, 28.6], [37.6, 55.8], [116.4, 39.9], [139.7, 35.7],
    [106.8, -6.2], [151.2, -33.9], [-46.6, -23.5], [18.4, -33.9], [15.3, -4.3], [121.0, 14.6], [29.0, 41.0],
    [55.3, 25.2], [100.5, 13.7], [-118.2, 34.0], [-74.1, 4.7], [38.7, 9.0], [127.0, 37.6], [-70.6, -33.4]
  ];
  const JERUSALEN = aXYZ(35.2, 31.8);
  const nC = CIUDADES.length;
  const matCiudades = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uAvance: { value: 0 } }, uComunes),
    vertexShader: `
      attribute float aT; attribute float aLugar; uniform float uAvance, uPR, uTiempo;
      varying float vLit; varying float vOla; varying float vLugar;
      void main(){
        vec4 mv = modelViewMatrix*vec4(position,1.); vec3 vn = normalize(normalMatrix*position);
        float paso = (uAvance - aT) * (aLugar > 0.5 ? 1.0 : 3.0);
        vLugar = aLugar;
        vLit = clamp(paso, 0., 1.) * smoothstep(0.0, 0.3, vn.z) * (0.85 + 0.15*sin(uTiempo*2.0 + aT*9.0));
        vOla = (aLugar > 0.5 && paso > 0.0 && paso < 1.0) ? paso : -1.0;
        gl_PointSize = (aLugar > 0.5 ? 150.0 : 14.0) * uPR / (-mv.z);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vLit; varying float vOla; varying float vLugar;
      void main(){
        float d = length(gl_PointCoord-0.5) * 2.0;
        float a = vLugar > 0.5 ? (exp(-d*d*900.)*1.6 + exp(-d*d*90.)*0.45) * vLit : smoothstep(1.0, 0.2, d) * vLit * 0.95;
        if (vOla >= 0.0) a += smoothstep(0.05, 0.0, abs(d - vOla*0.95)) * (1.0 - vOla) * 0.9 * step(0.01, vLit);
        gl_FragColor = vec4(mix(vec3(1.0,0.96,0.9), vec3(0.72,0.86,1.0), vLugar)*a, a);
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  const gc = new THREE.BufferGeometry();
  tierra.add(new THREE.Points(gc, matCiudades));
  let arcos = [], generaciones = 1;

  // La fuente de luz: pequeña, arriba del mundo; al final queda en lo alto y sus rayos caen
  const fuente = new THREE.Mesh(new THREE.SphereGeometry(movil ? 0.022 : 0.035, 24, 24), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, depthWrite: false }));
  escena.add(fuente);
  const TAM_HALO = movil ? 34 : 60;
  const matHalo = puntoLuz(TAM_HALO);
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)), matHalo);
  escena.add(halo);
  const compositor = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: MS });   // bordes suaves
  compositor.addPass(new RenderPass(escena, camara));
  const rayos = new GodRaysEffect(camara, fuente, {
    density: 0.97, decay: 0.94, weight: 0.32, exposure: 0.42, samples: movil ? 48 : 72,
    clampMax: 1.0, resolutionScale: movil ? 0.5 : 0.6, blur: true
  });
  // Los rayos de luz se calculan solo cuando se ven (al principio y al final); el resto del viaje la imagen pasa
  // directo a la pantalla. Es lo que más pesaba en placas chicas y no cambia nada de lo que se ve (6-dic-2026).
  const pasoRayos = new EffectPass(camara, rayos);
  const pasoDirecto = new CopyPass(undefined, false);   // copia directa a la pantalla (sin buffer propio)
  compositor.addPass(pasoRayos);
  compositor.addPass(pasoDirecto);
  pasoRayos.renderToScreen = true;
  let conRayos = true;
  const usarRayos = (si) => { if (si === conRayos) return; conRayos = si; pasoRayos.enabled = si; pasoDirecto.enabled = !si; };
  pasoDirecto.enabled = false;

  // ---------- El viaje: la cámara va de un lugar real a otro ----------
  // mira: [longitud, latitud] del lugar que la cámara busca; tipo: 'vuelo' (bajo, como un dron sobre el relieve),
  // 'horizonte' (el mundo abajo) u 'orbita'. cz distancia; ey cuánto baja el planeta en pantalla para dejar lugar
  // a la frase de arriba. Nunca va a un costado. Son dos movimientos (6-dic-2026): de la portada a «invitados a
  // descubrir» la Tierra se aleja sin detenerse y gira; desde «comenzamos viendo» vuelve hacia quien mira hasta
  // volar bajo por los Andes. Del 1 al 5 la distancia es la de ese momento del viaje (sirve para las frases).
  const ARGENTINA = [-65, -32];
  const K = [
    { cz: 3.6, ey: -1.05, mira: [35.2, 31.8], tipo: 'horizonte' },               // portada: la luz sobre Israel
    { cz: 6.0, ey: -0.35, mira: [35.2, 31.8], tipo: 'orbita' },                  // antes de que nacieras: se aleja mientras la luz toca Israel
    { cz: 10.0, ey: -0.3, mira: [35.2, 31.8], tipo: 'orbita' },                  // tu lugar: sigue alejándose, girando
    { cz: 15.0, ey: -0.3, mira: [35.2, 31.8], tipo: 'orbita' },                  // nunca cambió: cada vez más al fondo
    { cz: 21.0, ey: -0.3, mira: [35.2, 31.8], tipo: 'orbita' },                  // invitados a descubrir: lo más hondo, el mundo girando entre las estrellas
    { cz: 17.0, ey: -0.3, mira: [-48, -16], tipo: 'orbita' },                    // comenzamos viendo: todavía lejos, empieza a volver
    { cz: 7.0, ey: -0.35, mira: [-60, -20], tipo: 'orbita' },                    // desde esa realidad vivimos: se acerca de a poco, América entera
    { cz: 2.3, ey: -1.1, mira: [-68, -30], tipo: 'vuelo', fov: 44 },             // quizás no lo estás haciendo tan mal: llega, vuelo por la cordillera
    { cz: 2.3, ey: -1.05, mira: [-71.5, -45], tipo: 'vuelo', fov: 42 },          // la Patagonia: no fuiste diseñado para recorrerlo solo
    { cz: 3.3, ey: -1.2, mira: [12, 16], tipo: 'horizonte' },                    // la red de luz: sube y cruza el Atlántico hacia la luz, los hilos se ven enteros
    { cz: 8.0, ey: -1.0, mira: [35.2, 31.8], tipo: 'orbita', fin: true }         // El Gran Sueño: se aleja un poco y se ve entera, toda iluminada, de frente a Israel
  ];
  // El final (6-dic-2026): la Tierra entera en el espacio libre que queda debajo del nombre y del botón, con lugar
  // para la ronda de personas (que sobresale un poco de su borde). Se mide en la pantalla real, no se adivina.
  let FIN = null;
  function medirFin() {
    const w = window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    const cta = climax.querySelector('.cine-cta');
    let arriba = h * 0.45;
    if (cta && cta.offsetHeight) { let y = cta.offsetHeight; for (let n = cta; n && n !== climax && n !== document.body; n = n.offsetParent) y += n.offsetTop; arriba = y; }
    const abajo = h - Math.max(72, h * 0.085), aire = h * 0.035;   // abajo queda el control del relato
    const alto = Math.max(h * 0.24, abajo - arriba - 2 * aire);
    const ronda = Math.min(alto / 2, w * 0.47), radio = ronda / 1.1;
    const T = Math.tan(35 * Math.PI / 360), rho = radio / (h / 2), yc = 1 - 2 * (arriba + aire + alto / 2) / h;
    const d = Math.sqrt(1 + 1 / ((rho * T) * (rho * T))), cz = d / Math.sqrt(1 + yc * yc * T * T);
    FIN = { cz, ey: yc * T * cz };
  }
  const ajustar = (k) => {
    if (k.fin && FIN) return { cz: FIN.cz, cy: 0, ex: 0, ey: FIN.ey };
    const h = k.tipo !== 'orbita';
    if (movil) return { cz: h ? k.cz * 1.05 : k.cz * 1.55, cy: k.cy || 0, ex: 0, ey: h ? k.ey * 0.98 : (k.ey || 0) - 0.75 };
    return { cz: k.cz, cy: k.cy || 0, ex: 0, ey: k.ey || 0 };
  };
  // Giro e inclinación del planeta para que el lugar quede donde mira la cámara
  function orientar(k, rotPrevia) {
    const a = ajustar(k);
    const c = new THREE.Vector3(-a.ex, (a.cy || 0) - a.ey, a.cz).normalize();
    const meta = c.add(new THREE.Vector3(a.ex ? -Math.sign(a.ex) * 0.3 : 0, k.tipo === 'orbita' ? 0.35 : 0.95, 0)).normalize();
    const v = aXYZ(k.mira[0], k.mira[1]);
    let mejor = -2, rM = 0, iM = 0;
    for (let i = -0.7; i <= 0.7001; i += 0.02) {
      const ci = Math.cos(i), si = Math.sin(i);
      for (let r = 0; r < Math.PI * 2; r += 0.01) {
        const cr = Math.cos(r), sr = Math.sin(r);
        const x1 = v.x * cr + v.z * sr, z1 = -v.x * sr + v.z * cr;
        const y2 = v.y * ci - z1 * si, z2 = v.y * si + z1 * ci;
        const d = x1 * meta.x + y2 * meta.y + z2 * meta.z;
        if (d > mejor) { mejor = d; rM = r; iM = i; }
      }
    }
    if (rotPrevia !== undefined) { while (rM - rotPrevia > Math.PI) rM -= Math.PI * 2; while (rM - rotPrevia < -Math.PI) rM += Math.PI * 2; }
    return { rot: rM, incl: iM };
  }
  let giros = [];
  function calcularGiros() {
    giros = [];
    K.forEach((k, i) => { const g = orientar(k, i ? giros[i - 1].rot : undefined); if (k.giro) g.rot += k.giro; giros.push(g); });
  }

  // Los nombres de los lugares: un guiño discreto
  const rotulos = [['Argentina', [-66.5, -29]]].map(([texto, ll]) => {
    const el = document.createElement('div');
    el.className = 'cine-rotulo'; el.textContent = texto; el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    return { el, v: aXYZ(ll[0], ll[1], 1.01) };
  });

  // El sendero del mochilero por la cordillera: Humahuaca, Salta, Aconcagua, Neuquén, Bariloche, El Bolsón, El Chaltén
  const RUTA = [[-65.35, -23.2], [-65.4, -24.8], [-67.2, -28.5], [-69.9, -32.65], [-70.4, -36.5], [-70.9, -39.5], [-71.3, -41.1], [-71.5, -42.6], [-72.2, -45.6], [-72.9, -49.3]];
  function trazarSendero() {
    const curva = new THREE.CatmullRomCurve3(RUTA.map((p) => aXYZ(p[0], p[1], 1.004)));
    caminoPts = curva.getSpacedPoints(320).map((p) => p.normalize().multiplyScalar(1.0045));
    const pos = new Float32Array(caminoPts.length * 3), tt = new Float32Array(caminoPts.length);
    caminoPts.forEach((p, k) => { pos.set([p.x, p.y, p.z], k * 3); tt[k] = k / (caminoPts.length - 1); });
    sendero.geometry.dispose();
    sendero.geometry = new THREE.BufferGeometry();
    sendero.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sendero.geometry.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
    // Compañeros de camino: luces que aparecen junto al sendero (no fuiste diseñado para recorrerlo solo)
    const cp = [], cu = [];
    for (let k = 0; k < 70; k++) {
      const u = 0.25 + Math.random() * 0.75, p = caminoPts[Math.floor(u * (caminoPts.length - 1))];
      const e = new THREE.Vector3(0, 1, 0).cross(p).normalize(), n = p.clone().cross(e).normalize();
      const r = 0.006 + Math.random() * 0.03, a = Math.random() * Math.PI * 2;
      const q = p.clone().addScaledVector(e, Math.cos(a) * r).addScaledVector(n, Math.sin(a) * r).normalize().multiplyScalar(1.005);
      cp.push(q.x, q.y, q.z); cu.push(Math.random());
    }
    gCompania.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    gCompania.setAttribute('aU', new THREE.Float32BufferAttribute(cu, 1));
  }
  const gCompania = new THREE.BufferGeometry();
  const matCompania = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uComp: { value: 0 } }, uComunes),
    vertexShader: 'attribute float aU; uniform float uComp, uPR, uTiempo; varying float vA; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vA = clamp((uComp - aU) * 6.0, 0.0, 1.0) * (0.8 + 0.2*sin(uTiempo*2.6 + aU*40.0)); gl_PointSize = 22.0*uPR/(-mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = (exp(-d*d*120.)*1.4 + exp(-d*d*18.)*0.3) * vA; gl_FragColor = vec4(vec3(1.0,0.95,0.86)*a, a); }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  tierra.add(new THREE.Points(gCompania, matCompania));

  // La red de luz que se multiplica desde Jerusalén (Hch 1:8)
  function trazarRed() {
    // La luz se multiplica desde Jerusalén (Hch 1:8): llega a 3 lugares cercanos; cada uno la lleva a 2 o 3
    // más que todavía no la tienen, y así se abre como una red. Cada lugar se enciende cuando le llega
    // (generación g llega en g + 1) y alrededor se encienden sus personas.
    const lugares = [JERUSALEN.clone()].concat(CIUDADES.map((c) => aXYZ(c[0], c[1])));
    const llegada = new Array(lugares.length).fill(-1), uniones = [];
    llegada[0] = 0;
    const cola = [{ v: JERUSALEN, gen: 0, idx: 0 }];
    while (cola.length) {
      const nodo = cola.shift();
      const libres = lugares.map((v, i) => i).filter((i) => llegada[i] < 0).sort((a, b) => lugares[a].angleTo(nodo.v) - lugares[b].angleTo(nodo.v));
      const cuantos = nodo.gen === 0 ? 3 : (nodo.gen % 2 ? 2 : 3);
      libres.slice(0, cuantos).forEach((i) => {
        llegada[i] = nodo.gen + 1;
        uniones.push({ A: nodo.v, B: lugares[i], gen: nodo.gen });
        cola.push({ v: lugares[i], gen: nodo.gen + 1, idx: i });
      });
    }
    generaciones = Math.max(...llegada) + 1;
    const pts = [], tiempos = [], tam = [];
    lugares.forEach((v, i) => {
      const w = v.clone().multiplyScalar(1.006); pts.push(w.x, w.y, w.z); tiempos.push(llegada[i]); tam.push(1);
      const e = new THREE.Vector3(0, 1, 0).cross(v).normalize(), nn = v.clone().cross(e).normalize();
      for (let k = 0; k < 26; k++) {
        const r = 0.012 + Math.random() * 0.075, a = Math.random() * Math.PI * 2;
        const q = v.clone().addScaledVector(e, Math.cos(a) * r).addScaledVector(nn, Math.sin(a) * r).normalize().multiplyScalar(1.005);
        pts.push(q.x, q.y, q.z); tiempos.push(llegada[i] + 0.12 + (r / 0.087) * 0.7 + Math.random() * 0.15); tam.push(0);
      }
    });
    gc.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    gc.setAttribute('aT', new THREE.Float32BufferAttribute(tiempos, 1));
    gc.setAttribute('aLugar', new THREE.Float32BufferAttribute(tam, 1));
    arcos.forEach((a) => { tierra.remove(a.linea); a.linea.geometry.dispose(); a.m.dispose(); });
    arcos = uniones.map(({ A, B, gen }) => {
      const ang = A.angleTo(B), M = 72, p = new Float32Array(M * 3), t2 = new Float32Array(M);
      for (let k = 0; k < M; k++) {
        const t = k / (M - 1);
        const v = A.clone().lerp(B, t).normalize().multiplyScalar(1.004 + Math.sin(Math.PI * t) * (0.04 + ang * 0.14));
        p.set([v.x, v.y, v.z], k * 3); t2[k] = t;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('aT', new THREE.BufferAttribute(t2, 1));
      const m = new THREE.ShaderMaterial({
        uniforms: { uProg: { value: 0 }, uA: { value: 1 } },
        vertexShader: 'attribute float aT; varying float vT; void main(){ vT = aT; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform float uProg, uA; varying float vT; void main(){ if (vT > uProg) discard; float a = (0.3 + 1.1*smoothstep(uProg-0.2, uProg, vT)) * uA; gl_FragColor = vec4(vec3(0.78,0.9,1.0)*a, a); }',
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
      });
      const linea = new THREE.Line(g, m);
      tierra.add(linea);
      return { linea, m, gen };
    });
  }

  // Las personas (6-dic-2026): dos rondas de figuras tomadas de la mano, dibujadas en un lienzo en radios de la
  // Tierra, con la cabeza hacia afuera, como alrededor del mundo; se toman puntos de adentro. La ronda de adentro se
  // forma con lo que se separa primero (Israel y su alrededor), la de afuera con lo último (el borde del mundo).
  // Cada punto va a la persona que le queda en la misma dirección, así casi no cruza: la Tierra se vuelve la ronda.
  // Las estrellas también tienen su lugar en las figuras: al final bajan a las personas.
  const separa = (d, C) => 0.72 * Math.min(1, Math.max(0, (1 - d.dot(C)) / 0.75)) + 0.28 * (0.5 + 0.5 * Math.sin(d.x * 7.1 + 1.7 * Math.sin(d.y * 5.3)) * Math.sin(d.z * 6.3 + 3.1 * d.y));
  function prepararGente() {
    // Dónde nacen: la cara de la Tierra que se ve al final
    const kf = ajustar(K[K.length - 1]), gf = giros[giros.length - 1];
    const qI = new THREE.Quaternion().setFromEuler(new THREE.Euler(gf.incl, gf.rot, 0)).invert();
    const V = new THREE.Vector3(-kf.ex, (kf.cy || 0) - kf.ey, kf.cz).normalize().applyQuaternion(qI);
    const J = JERUSALEN.clone().normalize();
    uT.uCentro.value.copy(J);
    const arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(qI);
    arriba.addScaledVector(V, -arriba.dot(V)).normalize();
    const derecha = new THREE.Vector3().crossVectors(arriba, V).normalize();
    const nacen = [], d = new THREE.Vector3();
    while (nacen.length < nGente) {
      d.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
      const l = d.length(); if (l > 1 || l < 0.1) continue;
      d.divideScalar(l);
      if (d.dot(V) < 0.3) continue;
      nacen.push({ x: d.x, y: d.y, z: d.z, orden: separa(d, J), ang: Math.atan2(d.dot(arriba), d.dot(derecha)) });
    }
    nacen.sort((a, b) => a.orden - b.orden);
    // Adónde llegan: las dos rondas, en radios de la Tierra (x a la derecha, y hacia arriba)
    const L = 1.22, H = 640, lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = H;
    const c = lienzo.getContext('2d');
    const px = (x) => (x / L + 1) / 2 * H, py = (y) => (1 - y / L) / 2 * H, U = H / (2 * L);
    const rondas = [{ pie: 0.27, alto: 0.33, giro: -1, brillo: 0.85 }, { pie: 0.64, alto: 0.44, giro: 1, brillo: 1 }];   // adentro, afuera
    const colores = ['#f00', '#00f'];
    rondas.forEach((r, ri) => {
      const n = Math.round(2 * Math.PI * (r.pie + 0.74 * r.alto) / (r.alto * 0.6)), paso = 2 * Math.PI / n;
      const th = [], as = [];
      for (let k = 0; k < n; k++) { th.push((ri ? 0.5 : 0) * paso + k * paso + Math.PI / 2); as.push(r.alto * (0.92 + Math.random() * 0.14)); }
      // un punto de la persona k: a de costado y u hacia arriba (hacia afuera de la ronda), en altos de esa persona
      const P = (k, a, u) => { const t = th[k], h = as[k], rr = r.pie + u * h; return [px(Math.cos(t) * rr - Math.sin(t) * a * h), py(Math.sin(t) * rr + Math.cos(t) * a * h)]; };
      const mano = (k, s) => { const j = (k + s + n) % n, t = th[k] + s * paso / 2, rr = r.pie + 0.25 * (as[k] + as[j]); return [px(Math.cos(t) * rr), py(Math.sin(t) * rr)]; };
      c.fillStyle = c.strokeStyle = colores[ri]; c.lineCap = 'round'; c.lineJoin = 'round';
      for (let k = 0; k < n; k++) {
        const u = as[k] * U;
        let p = P(k, 0, 0.89); c.beginPath(); c.arc(p[0], p[1], 0.085 * u, 0, Math.PI * 2); c.fill();
        c.beginPath(); [[-0.12, 0.77], [0.12, 0.77], [0.09, 0.43], [-0.09, 0.43]].forEach(([a, v], i) => { p = P(k, a, v); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill();
        c.lineWidth = 0.075 * u; c.beginPath();
        [[-1], [1]].forEach(([s]) => { p = P(k, s * 0.05, 0.45); c.moveTo(p[0], p[1]); p = P(k, s * 0.085, 0.03); c.lineTo(p[0], p[1]); });
        c.stroke();
        c.lineWidth = 0.055 * u; c.beginPath();
        [-1, 1].forEach((s) => { p = P(k, s * 0.1, 0.74); c.moveTo(p[0], p[1]); p = mano(k, s); c.lineTo(p[0], p[1]); });
        c.stroke();
      }
    });
    const img = c.getImageData(0, 0, H, H).data;
    const porRonda = [[], []], deEstrellas = [];
    let intentos = 0;
    while (porRonda[0].length + porRonda[1].length + deEstrellas.length < nGente + nE && intentos < (nGente + nE) * 80) {
      intentos++;
      const X = Math.random() * H, Y = Math.random() * H, o = ((Y | 0) * H + (X | 0)) * 4;
      const ri = img[o + 2] > 128 ? 1 : img[o] > 128 ? 0 : -1;
      if (ri < 0) continue;
      const m = [(X / H * 2 - 1) * L, (1 - Y / H * 2) * L, ri];
      if (porRonda[0].length + porRonda[1].length < nGente) porRonda[ri].push(m); else deEstrellas.push(m);
    }
    // De adentro hacia afuera, y dentro de cada ronda por dirección: cada punto va a la persona que le queda enfrente
    const pos = geoGente.attributes.position.array, meta = geoGente.attributes.aMeta.array, azar = geoGente.attributes.aAzar.array, orden = geoGente.attributes.aOrden.array;
    const angulo = (m) => Math.atan2(m[1], m[0]);
    let i = 0;
    porRonda.forEach((metas, ri) => {
      metas.sort((a, b) => angulo(a) - angulo(b));
      const grupo = nacen.slice(i, i + metas.length).sort((a, b) => a.ang - b.ang);
      grupo.forEach((p, j) => {
        const k = i + j, m = metas[j];
        pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
        meta[k * 4] = m[0]; meta[k * 4 + 1] = m[1]; meta[k * 4 + 2] = rondas[ri].brillo; meta[k * 4 + 3] = rondas[ri].giro;
        azar[k * 4] = Math.random(); azar[k * 4 + 1] = Math.random(); azar[k * 4 + 2] = (movil ? 2.0 : 2.3) + Math.random() * (movil ? 0.8 : 1.1); azar[k * 4 + 3] = Math.random();
        orden[k] = p.orden;
      });
      i += metas.length;
    });
    for (; i < nGente; i++) { meta[i * 4 + 2] = 0; orden[i] = 2; }   // si sobran, no se ven
    ['position', 'aMeta', 'aAzar', 'aOrden'].forEach((n) => { geoGente.attributes[n].needsUpdate = true; });
    // Las estrellas: a qué punto de qué persona baja cada una y cuándo
    const mE = ge.attributes.aMetaE.array;
    for (let s = 0; s < nE; s++) {
      const m = deEstrellas.length ? deEstrellas[s % deEstrellas.length] : [0, 0, 1];
      mE[s * 4] = m[0]; mE[s * 4 + 1] = m[1]; mE[s * 4 + 2] = Math.random(); mE[s * 4 + 3] = rondas[m[2]].giro;
    }
    ge.attributes.aMetaE.needsUpdate = true;
  }

  // Un plano de frente a z de distancia, con perspectiva P, se ve escalado P / (P - z) desde su centro
  const prof = (P, z) => P / (P - z);
  const INICIO = { salto: 0, revela: 0, altura: 0.95, cielo: 0, rayos: movil ? 0.42 : 0.75, lugar: 0, sendero: 0, compania: 0, arcos: 0, alba: 0, jer: 0, arg: 0, fov: 35, roll: 0, vida: 0, gente: 0, baja: 0 };
  const S = {};

  let tl = null, avance = 0;
  function armar() {
    if (tl) tl.kill();
    medirFin();
    calcularGiros();
    Object.assign(S, INICIO, ajustar(K[0]), giros[0]);
    S.lz = Math.log(S.cz);
    tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    // Dos movimientos (6-dic-2026). La distancia va en escala logarítmica (lz): el planeta se achica y crece a ritmo
    // parejo, sin tirones. Uno: se aleja sin detenerse desde la portada hasta lo más hondo, mientras la luz toca
    // Israel y la Tierra empieza a girar. Dos: vuelve hacia quien mira hasta volar bajo sobre los Andes. El giro
    // es uno solo, en el sentido real de la Tierra y a velocidad pareja, de Israel a los Andes.
    // Llega (cerca, sobre los Andes) recién en la escena 7: el regreso dura dos escenas y media, sin golpe.
    const LLEGA = 7, TAU = Math.PI * 2, kA = ajustar(K[1]), kF = ajustar(K[4]), kV = ajustar(K[LLEGA]);
    const corre = giros[1].rot + (((giros[LLEGA].rot - giros[1].rot) % TAU) + TAU) % TAU - giros[LLEGA].rot;
    for (let i = LLEGA; i < giros.length; i++) giros[i].rot += corre;   // los tramos que siguen parten de ahí
    tl.to(S, { lz: Math.log(kF.cz), duration: 4.6, ease: 'sine.inOut' }, 0);
    tl.to(S, { cy: kA.cy, ex: kA.ex, ey: kA.ey, duration: 1.4, ease: 'sine.inOut' }, 0);
    tl.to(S, { rot: giros[1].rot, incl: giros[1].incl, duration: 1.0, ease: 'sine.inOut' }, 0);
    const G0 = 1.15, G1 = 7.3, R0 = giros[1].rot, R1 = giros[LLEGA].rot, vR = (R1 - R0) / (1.5 * 2 / Math.PI + (G1 - G0 - 1.5));
    tl.to(S, { rot: R0 + vR * 0.75 * 2 / Math.PI, duration: 0.75, ease: 'sine.in' }, G0);
    tl.to(S, { rot: R1 - vR * 0.75 * 2 / Math.PI, duration: G1 - G0 - 1.5, ease: 'none' }, G0 + 0.75);
    tl.to(S, { rot: R1, duration: 0.75, ease: 'sine.out' }, G1 - 0.75);
    tl.to(S, { incl: giros[LLEGA].incl, duration: G1 - G0, ease: 'sine.inOut' }, G0);
    tl.to(S, { lz: Math.log(kV.cz), duration: 2.5, ease: 'sine.inOut' }, 4.8);
    tl.to(S, { cy: kV.cy, ex: kV.ex, ey: kV.ey, duration: 1.0, ease: 'sine.inOut' }, 6.3);   // baja a medida que crece: nunca tapa la frase
    tl.to(S, { fov: K[LLEGA].fov || 35, duration: 0.7, ease: 'sine.inOut' }, 6.6);
    // Después, de cerca: el vuelo por la cordillera, la red de luz sobre el horizonte y El Gran Sueño
    for (let i = LLEGA + 1; i < K.length; i++) {
      const k = ajustar(K[i]);
      tl.to(S, { lz: Math.log(k.cz), cy: k.cy, ex: k.ex, ey: k.ey, rot: giros[i].rot, incl: giros[i].incl, fov: K[i].fov || 35, roll: K[i].roll || 0, duration: 1.0, ease: 'sine.inOut' }, i - 0.5);
    }
    // Las frases viajan con la Tierra (6-dic-2026). Mientras la Tierra se aleja, la frase llega desde adelante, se
    // va hundiendo despacio mientras se lee y se pierde en el fondo; mientras la Tierra viene, la frase llega desde
    // el fondo, se sigue acercando y pasa de largo. Nunca queda colgada: siempre está viajando, como todo lo demás.
    // El sentido sale de la cámara misma en ese tramo.
    const lzEn = (t) => { tl.seek(t, false); return S.lz; };
    const modos = secciones.map((sec, i) => { const a = lzEn(i + 1.05), b = lzEn(i + 1.75); return b - a > 0.04 ? 'aleja' : a - b > 0.04 ? 'viene' : 'quieto'; });
    tl.seek(0, false);
    // Profundidad sin 3D (12-dic-2026): en el iPhone (Safari), la letra con desenfoque dentro de una sección con
    // perspectiva se dibujaba un instante chiquita arriba a la izquierda, antes de entrar y al irse. Un plano de
    // frente, a z de distancia con perspectiva P, se ve igual que escalado P / (P - z) desde su centro: se anima esa
    // escala, que es 2D, y el viaje en profundidad se ve igual (prof, arriba). Las distancias de MOV siguen en z.
    const MOV = {
      aleja: { entra: 240, sale: -560, deriva: [50, -170] },
      viene: { entra: -560, sale: 320, deriva: [-110, 120] },
      quieto: { entra: -180, sale: -240, deriva: [0, -40] }
    };
    renglones.forEach((lista, i) => {
      if (!lista.length) return;
      const t0 = i + 1, tIn = t0 + 0.04 - (i === 0 ? 0.3 : 0), m = MOV[modos[i]];
      if (i === secciones.length - 1) {
        tl.fromTo(lista, { scale: prof(800, -420), opacity: 0, filter: 'blur(10px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.36, stagger: 0.06, ease: 'power3.out', force3D: false }, tIn);
        return;
      }
      tl.fromTo(secciones[i], { scale: prof(900, m.deriva[0]) }, { scale: prof(900, m.deriva[1]), duration: t0 + 1.02 - tIn, ease: 'none', force3D: false }, tIn);
      tl.fromTo(lista, { scale: prof(800, m.entra), opacity: 0, filter: 'blur(10px)' },
        { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.34, stagger: 0.06, ease: 'power3.out', force3D: false }, tIn);
      tl.to(lista, { scale: prof(800, m.sale), opacity: 0, filter: 'blur(8px)', duration: 0.28, stagger: 0.04, ease: 'power2.in', force3D: false }, t0 + 0.74);
    });
    window.__egsModos = modos;
    // La luz baja sobre Jerusalén, el amanecer se extiende con el viaje y llega el color
    tl.to(S, { altura: 0.015, duration: 0.65, ease: 'sine.inOut' }, 0.15);   // la luz sale de la piedrita y baja a la Tierra
    tl.to(S, { rayos: 0, duration: 0.7, ease: 'power1.out' }, 0.75);
    tl.to(S, { revela: 0.5, duration: 0.8, ease: 'power2.out' }, 0.78);
    tl.to(S, { revela: 3.4, duration: 3.6, ease: 'power1.inOut' }, 1.6);
    tl.to(S, { jer: 1, duration: 0.3 }, 1.0).to(S, { jer: 0, duration: 0.3 }, 1.75);
    tl.to(S, { lugar: 1, duration: 0.4, ease: 'power2.out' }, 2.2).to(S, { lugar: 0, duration: 0.5 }, 3.6);
    // Argentina: vuelo bajo por la cordillera y el sendero del mochilero; aparecen compañeros de camino
    tl.to(S, { arg: 1, duration: 0.3 }, 6.95).to(S, { arg: 0, duration: 0.3 }, 8.1);
    tl.to(S, { sendero: 1, duration: 2.0, ease: 'none' }, 6.9);
    tl.to(S, { compania: 1, duration: 0.9, ease: 'power1.out' }, 8.05);
    // La red de luz entre las naciones
    tl.to(S, { arcos: 1, duration: 1.8, ease: 'none' }, 8.9);
    // El Gran Sueño: la luz queda en lo alto, sus rayos caen, el nombre baja y la luz inunda la pantalla
    tl.set(S, { cielo: 1 }, 10.0);
    tl.to(S, { rayos: movil ? 0.6 : 0.9, duration: 0.4, ease: 'power2.out' }, 10.02);
    // La Tierra vuelve desde el fondo hacia quien mira y se llena de luz: toda iluminada, cálida, con color de vida
    tl.to(S, { vida: 1, duration: 1.0, ease: 'power2.inOut' }, 9.5);
    // El nombre llega desde lo hondo del cielo, mientras la cámara avanza hacia la luz
    tl.fromTo(nombre, { scale: prof(900, -900), opacity: 0, filter: 'blur(14px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.5, ease: 'power3.out', force3D: false }, 10.1);
    tl.fromTo(nombre.querySelector('span'), { filter: 'blur(10px)', opacity: 0.1 }, { filter: 'blur(0px)', opacity: 1, duration: 0.35, ease: 'power2.out' }, 10.3);
    const cta = climax.querySelector('.cine-cta');
    if (cta) tl.fromTo(cta, { scale: prof(700, -180), opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'power2.out', force3D: false }, 10.5);
    // La Tierra se separa en puntos de luz que se vuelven una ronda de personas de la mano: el Gran Sueño son
    // personas unidas. Si se sigue bajando, todas las estrellas del cielo bajan a las personas y la luz de lo alto
    // también baja, al centro de la ronda, y se apaga: quedan solo las personas y el nombre (6-dic-2026)
    tl.to(S, { gente: 1, duration: 1.3, ease: 'none' }, 10.75);
    tl.to(S, { baja: 1, duration: 1.2, ease: 'none' }, 12.0);
    tl.to(S, { rayos: 0, duration: 0.6, ease: 'power1.in' }, 12.2);
    // El final: la cámara entra en la ronda, hacia la luz que vuelve a encenderse en el centro, el nombre pasa junto
    // a quien mira y un destello deja la página clara
    tl.to(S, { salto: 1, duration: 0.4, ease: 'power3.in' }, DUR - 0.4);
    tl.to(S, { rayos: movil ? 0.9 : 1.25, duration: 0.4, ease: 'power2.in' }, DUR - 0.4);
    tl.to(S, { alba: 1, duration: 0.2, ease: 'power2.in' }, DUR - 0.2);
    prepararGente();
    tl.progress(avance);
  }

  function tamano() {
    const w = window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    movil = w < 700;
    renderer.setSize(w, h, false);
    compositor.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    const ta = Math.tan(27 * Math.PI / 180) * 1.08;   // las estrellas llenan la pantalla aunque se abra el ángulo
    uEst.uRes.value.set(w, h); uEst.uMedio.value.setScalar(ta * Math.max(1, w / h));
  }
  tamano(); trazarSendero(); trazarRed(); armar();
  // El final se mide con el nombre ya dibujado en su letra: si la letra llega después, se vuelve a medir
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => armar());

  // Las puertas de la portada se abren al empezar a bajar: las de la izquierda giran sobre su borde izquierdo
  // y salen hacia ese lado, las de la derecha al revés, como dos hojas; detrás queda la Tierra
  const marcoPuertas = document.querySelector('.portada-puertas');
  const puertas = marcoPuertas ? [...marcoPuertas.querySelectorAll('.puerta')] : [];
  let ladosPuertas = [], kPuertas = -1;
  const medirPuertas = () => {
    if (!marcoPuertas) return;
    // En el celular van una debajo de la otra: ahí la primera se abre hacia la izquierda y la segunda hacia la
    // derecha (12-dic-2026). Medidas por su lado en la pantalla, las dos daban «derecha» y salían juntas para ese lado.
    const apiladas = puertas.length > 1 && puertas.every((p) => Math.abs(p.offsetLeft - puertas[0].offsetLeft) < 2);
    ladosPuertas = puertas.map((p, i) => {
      const lado = apiladas ? (i % 2 ? 1 : -1) : (p.offsetLeft + p.offsetWidth / 2 < marcoPuertas.offsetWidth / 2 ? -1 : 1);
      p.style.transformOrigin = lado < 0 ? 'left center' : 'right center';
      return lado;
    });
    kPuertas = -1;
  };
  medirPuertas();
  function abrirPuertas(y, vh) {
    if (!marcoPuertas) return;
    const k = Math.min(1, Math.max(0, y / (vh * 0.42)));
    if (k === kPuertas) return;
    kPuertas = k;
    const e = k * k;
    puertas.forEach((p, i) => {
      const lado = ladosPuertas[i] || 1;
      p.style.translate = (lado * e * window.innerWidth * 0.6).toFixed(1) + 'px 0';
      p.style.rotate = 'y ' + (lado * e * 42).toFixed(1) + 'deg';
    });
    marcoPuertas.style.opacity = (1 - Math.pow(k, 1.4)).toFixed(3);   // se borran mientras se abren, no después
    marcoPuertas.style.pointerEvents = k > 0.5 ? 'none' : '';
  }

  // Al empezar a bajar, la frase de la portada se hunde hacia el fondo, junto con la Tierra que se aleja (6-dic-2026)
  const marcaPortada = document.querySelector('.hero-marca');
  let kMarca = -1;
  function hundirPortada(y, vh) {
    if (!marcaPortada) return;
    const k = Math.min(1, Math.max(0, y / (vh * 0.55)));
    if (k === kMarca) return;
    kMarca = k;
    const e = k * (2 - k);
    marcaPortada.style.transform = k ? 'scale(' + prof(900, -e * 520).toFixed(4) + ')' : '';   // igual que perspective(900px) translateZ, en 2D
    marcaPortada.style.opacity = k ? Math.max(0, 1 - k * 1.15).toFixed(3) : '';
    marcaPortada.style.filter = k ? 'blur(' + (k * 4).toFixed(2) + 'px)' : '';
  }

  // ---------- Cuadro a cuadro ----------
  const vMeta = new THREE.Vector3(), vSal = new THREE.Vector3();
  const vLugar = new THREE.Vector3(), vJer = new THREE.Vector3(), vRot = new THREE.Vector3(), vCam = new THREE.Vector3();
  const reloj = new THREE.Clock();
  let lugarFijo = false, activo = true, fovPrevio = 35, mostrado = null;

  // Dónde está la película: se mide cuando algo cambia de tamaño, no en cada cuadro (5-dic-2026). Leerlo en cada
  // cuadro obligaba al navegador a recalcular el diseño de toda la página después de los cambios de estilo.
  let pTop = peli.offsetTop, pAlto = peli.offsetHeight;
  const medirPeli = () => { pTop = peli.offsetTop; pAlto = peli.offsetHeight; };
  if (window.ResizeObserver) { const ro = new ResizeObserver(medirPeli); ro.observe(document.body); ro.observe(peli); }
  window.addEventListener('resize', medirPeli);

  // Vigía de fluidez (5 y 6-dic-2026): mira el ritmo real de los cuadros.
  // 1. Compás parejo. En pantallas rápidas (más de 90 refrescos por segundo, como las notebooks de 144 Hz) que no
  //    llegan a dibujar en cada refresco, los cuadros salían uno a 72 y otro a 48 por segundo: tirones. Ahí dibuja
  //    un refresco sí y uno no, siempre al mismo ritmo, que se ve más fluido. No toca la calidad.
  // 2. Si aun así muchos cuadros tardan de más (más de 24 ms, o más de lo que pide el compás), baja un escalón
  //    (NIVELES: en la computadora solo el suavizado de bordes, en el celular la resolución) y se fija si los
  //    cuadros mejoraron. Prueba hasta dos escalones; si va muy lento (más de 60 ms por cuadro) salta al último.
  //    Si no mejoró, el freno no era el 3D (una pantalla limitada a 30, como el modo de ahorro del iPhone, o el
  //    procesador ocupado en otra cosa): vuelve a donde estaba y deja de vigilar. Nunca sube por encima de lo que
  //    había. Las esperas van en milisegundos, para que un aparato lento no tarde siglos.
  let previo = 0, calmaHasta = 0, ventana = [], antes = 0, antesLentos = 0, desde = nivel, vigilando = true;
  let paso = 1, tic = 0, refresco = 99;
  const mediana = (a) => a.slice().sort((x, z) => x - z)[a.length >> 1];
  const ULTIMO = NIVELES.length - 1;
  function ponerNivel(n) {
    nivel = n;
    const N = NIVELES[n];
    renderer.setPixelRatio(N.pr); uComunes.uPR.value = N.pr;
    if (compositor.multisampling !== N.ms) compositor.multisampling = N.ms;
    tamano();
  }
  function vigilar(dt, ahora) {
    if (!vigilando) return;
    if (!calmaHasta) calmaHasta = ahora + 1500;   // el arranque (texturas, letras) no cuenta
    if (ahora < calmaHasta || dt > 500) return;   // lo recién cambiado tampoco; más de medio segundo es una pausa
    ventana.push(dt);
    const suma = ventana.reduce((s, d) => s + d, 0);
    if (ventana.length < 45 && !(suma >= 2500 && ventana.length >= 8)) return;
    const orden = ventana.slice().sort((x, z) => x - z), n = orden.length, m = orden[n >> 1];
    ventana = [];
    if (paso === 1) {
      refresco = Math.min(refresco, orden[Math.floor(n * 0.1)]);   // lo que tarda un refresco de la pantalla
      const p = Math.min(Math.floor(17.5 / refresco), Math.ceil(m / refresco - 0.15));   // nunca por debajo de 57 por segundo
      if (refresco < 11 && p > 1) { paso = p; calmaHasta = ahora + 600; return; }
    }
    const tope = paso > 1 ? Math.min(24, refresco * paso * 1.4) : 24;
    const lentos = orden.filter((d) => d > tope).length;
    if (nivel > desde) {
      if (m <= antes * 0.85 || lentos / n <= antesLentos * 0.5) desde = nivel;                 // mejoró: queda
      else if (nivel - desde < 2 && nivel < ULTIMO) { ponerNivel(nivel + 1); calmaHasta = ahora + 600; return; }   // uno más
      else { ponerNivel(desde); vigilando = false; return; }                                    // no era el 3D
    }
    if (lentos >= Math.max(3, Math.round(n * 0.27)) && nivel < ULTIMO) {
      antes = m; antesLentos = lentos / n; desde = nivel;
      ponerNivel(m > 60 ? ULTIMO : nivel + 1);
      calmaHasta = ahora + 600;
    }
  }

  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    if (document.hidden) { previo = 0; return; }
    if (paso > 1 && (++tic % paso)) return;   // compás parejo: un refresco sí y uno no
    ahora = ahora || performance.now();
    const dtReal = previo ? ahora - previo : 16.667, dt = Math.min(100, dtReal);
    previo = ahora;
    const y = window.scrollY, vh = window.innerHeight;
    const inicio = pTop, fin = inicio + pAlto - 2 * vh;
    const meta = y < inicio ? (y / Math.max(1, inicio)) / DUR : (1 + Math.min(1, (y - inicio) / Math.max(1, fin - inicio)) * ESC) / DUR;
    abrirPuertas(y, vh);
    hundirPortada(y, vh);
    // Al terminar el relato: corte a la sección siguiente, que ya estaba en su lugar
    const pasada = y - fin;
    const fuera = pasada >= 0;
    alba.style.visibility = escenario.style.visibility = fuera ? 'hidden' : 'visible';
    if (fuera !== mostrado) {
      mostrado = fuera;
      despues.forEach((el) => { el.style.transition = 'opacity 0.35s ease'; el.style.opacity = fuera ? '1' : '0'; el.style.pointerEvents = fuera ? '' : 'none'; });
      if (fuera && siguiente) siguiente.querySelectorAll('[data-reveal]').forEach((el) => { el.style.transitionDuration = '0.5s'; el.classList.add('in-view'); });
      if (fuera) window.dispatchEvent(new Event('cine-corte'));
    }
    const debe = !fuera;
    if (debe !== activo) {
      activo = debe;
      canvas.style.visibility = activo ? 'visible' : 'hidden';
      rotulos.forEach((r) => { r.el.style.visibility = activo ? 'visible' : 'hidden'; });
    }
    if (!activo) return;
    // La cámara acompaña igual a cualquier ritmo de pantalla: en el celular, 0,085 por cuadro a 60 (lo de siempre).
    // En la computadora la rueda ya llega suavizada (Lenis), así que la cámara la sigue más de cerca: si no, las dos
    // suavidades juntas se sentían pesadas, como trabadas (6-dic-2026).
    avance += (meta - avance) * (1 - Math.pow(1 - (movil ? 0.085 : 0.15), dt / 16.667));
    if (Math.abs(meta - avance) < 0.00003) avance = meta;
    tl.progress(Math.min(1, avance));
    S.cz = Math.exp(S.lz);
    // La Tierra nunca tapa la frase de arriba: si al acercarse su borde subiría hasta el texto, baja un poco
    const eyV = Math.min(S.ey, (movil ? 0.18 : 0.3) * S.cz * Math.tan(S.fov * Math.PI / 360) - 1);

    uComunes.uTiempo.value = reloj.getElapsedTime();
    tierra.position.set(S.ex, eyV, 0);
    tierra.rotation.set(S.incl, S.rot, 0);
    tierra.updateMatrixWorld();
    atmosfera.position.copy(tierra.position);
    // De lejos la atmósfera es un hilo pegado al borde; de cerca, la bruma del horizonte (6-dic-2026)
    const lejania = Math.min(1, Math.max(0, (Math.hypot(S.ex, S.cy - eyV, S.cz) - 4.2) / 3.8));
    atmosfera.scale.setScalar(1.13 - 0.085 * lejania * lejania * (3 - 2 * lejania));
    // Al terminar, la cámara entra en la ronda de personas, hacia su centro (6-dic-2026)
    camara.position.set(0, S.cy + (eyV - S.cy) * S.salto, S.cz - (S.cz - 1.5) * S.salto);
    camara.up.set(Math.sin(S.roll), Math.cos(S.roll), 0);
    camara.lookAt(0, S.cy * 0.5 + (eyV - S.cy * 0.5) * S.salto, 0);
    // El viaje: cuanto más rápido va la cámara (hacia atrás o hacia adelante), más rápido vienen las estrellas,
    // más largas sus estelas y un poco más se abre el ángulo, como cuando se acelera
    const czAhora = camara.position.z;
    if (czPrevio !== null) velSuave += (Math.min(25, Math.abs(Math.log(czAhora / czPrevio)) / (dt / 1000) * 28) - velSuave) * (1 - Math.exp(-dt / 90));
    czPrevio = czAhora;
    const velE = (0.45 + velSuave * EMPUJE) * (1 - Math.min(1, S.baja * 5));   // cuando las estrellas bajan, el cielo se queda quieto
    viaje = (viaje + velE * dt / 1000) % 1750;
    giroCielo = (giroCielo + velE * dt / 1000 * 0.003) % (Math.PI * 10);
    uEst.uViaje.value = viaje; uEst.uEstela.value = velE * 0.07; uEst.uRapidez.value = Math.min(1, velSuave * EMPUJE / 30);
    uEst.uGiro.value = giroCielo; uEst.uGiroE.value = velE * 0.07 * 0.003;
    const fovMeta = S.fov + 5 * (1 - Math.exp(-velSuave / 12));
    if (Math.abs(fovMeta - fovPrevio) > 0.01) { camara.fov = fovMeta; camara.updateProjectionMatrix(); fovPrevio = fovMeta; }
    camara.updateMatrixWorld();
    uEst.uCam.value.copy(camara.position);
    // La Tierra en pantalla, para que ninguna estrella le pase por delante
    const hCss = canvas.clientHeight || vh, dT = camara.position.distanceTo(tierra.position);
    vTierra.copy(tierra.position).project(camara);
    uEst.uTierra.value.set(vTierra.x * window.innerWidth * 0.5, vTierra.y * hCss * 0.5, camara.position.z - tierra.position.z);
    uEst.uTierraR.value = Math.tan(Math.asin(Math.min(0.999, 1.13 / dT))) / Math.tan(camara.fov * Math.PI / 360) * hCss * 0.5 * (1 - Math.min(1, S.gente * 2));
    // Dónde está la Tierra en pantalla y qué tamaño tiene: ahí se forma la ronda y ahí bajan las estrellas
    uFin.uCentroP.value.set(vTierra.x, vTierra.y);
    uFin.uRadioP.value = Math.tan(Math.asin(Math.min(0.999, 1 / dT))) / Math.tan(camara.fov * Math.PI / 360);
    uFin.uAsp.value = camara.aspect;
    uEst.uBaja.value = S.baja;

    // La luz: primero sobre Jerusalén y bajando hasta tocarla; al final, en lo alto de la pantalla
    vJer.copy(JERUSALEN).applyQuaternion(tierra.quaternion).normalize();
    // Sale de la piedrita del sendero (pequeña) y baja creciendo hasta tocar Jerusalén
    const k = Math.max(0, Math.min(1, (0.95 - S.altura) / 0.935)), ks = k * k * (3 - 2 * k);
    if (S.cielo > 0.5) {
      // El Gran Sueño: la luz asoma sobre el borde de arriba de la Tierra y sus rayos se abren; cuando las estrellas
      // bajan, ella también baja, al centro de la ronda, y se apaga; al final vuelve a encenderse ahí (6-dic-2026)
      const b = Math.min(1, S.baja * 1.6), bs = b * b * (3 - 2 * b);
      fuente.position.set(S.ex, eyV + 1.22, 0).lerp(tierra.position, bs);
      fuente.scale.setScalar(1 - 0.5 * bs);
      matHalo.uniforms.uTam.value = TAM_HALO * (1 - 0.4 * bs);
    }
    else {
      vMeta.set(S.ex, eyV, 0).addScaledVector(vJer, 1.015);
      const ls = window.__luzSendero;
      if (ls) {
        const zN = vCam.copy(vMeta).project(camara).z;
        vSal.set(ls.x / window.innerWidth * 2 - 1, -(ls.y / vh) * 2 + 1, zN).unproject(camara);
        fuente.position.copy(vSal).lerp(vMeta, ks);
      } else fuente.position.set(S.ex, eyV, 0).addScaledVector(vJer, 1 + S.altura);
      fuente.scale.setScalar(0.3 + 0.7 * ks);
      matHalo.uniforms.uTam.value = TAM_HALO * (0.36 + 0.64 * ks);
    }
    halo.position.copy(fuente.position);
    matHalo.uniforms.uA.value = S.cielo > 0.5 ? 0.9 * Math.max(S.salto, 1 - Math.min(1, Math.max(0, S.baja - 0.4) / 0.3)) : Math.max(0, 1 - S.revela * 1.4);
    rayos.blendMode.opacity.value = S.rayos * (S.cielo > 0.5 ? 1 : 0.12 + 0.88 * ks);
    fuente.visible = S.rayos > 0.01;
    uRevelaC.copy(vJer);
    uT.uRevela.value = S.revela;
    uT.uVida.value = uAtm.uVida.value = S.vida;
    // El final: mientras la Tierra se separa se apagan la atmósfera, la red y las ciudades; quedan las personas
    uT.uGente.value = uGente.uP.value = S.gente;
    gente.visible = S.gente > 0.0005;
    const sinRed = S.gente > 0.22;
    arcos.forEach((a) => { a.m.visible = !sinRed; });
    matCiudades.visible = sendero.visible = matCompania.visible = !sinRed;
    // En los vuelos bajos la atmósfera se nota más en el horizonte
    uAtm.uFuerza.value = (0.18 + Math.min(1, S.revela / 2.2)) * (1 + Math.max(0, (S.fov - 35) / 10) * 0.5) * (1 + 1.6 * lejania);
    uAtm.uFuerza.value *= 1 - Math.min(1, S.gente / 0.1);   // al separarse la Tierra, su atmósfera se apaga

    matLugar.uniforms.uA.value = S.lugar;
    if (S.lugar > 0.001 && !lugarFijo) {
      vLugar.set(S.ex - 0.5, eyV + 0.35, 0.8); tierra.worldToLocal(vLugar); vLugar.normalize().multiplyScalar(1.008);
      lugar.geometry.attributes.position.setXYZ(0, vLugar.x, vLugar.y, vLugar.z); lugar.geometry.attributes.position.needsUpdate = true;
      lugarFijo = true;
    }
    if (S.lugar <= 0.001) lugarFijo = false;

    // El mochilero por la cordillera y sus compañeros de camino
    matSendero.uniforms.uProg.value = S.sendero;
    const pC = caminoPts[Math.min(caminoPts.length - 1, Math.floor(S.sendero * (caminoPts.length - 1)))];
    if (pC) { caminante.geometry.attributes.position.setXYZ(0, pC.x * 1.002, pC.y * 1.002, pC.z * 1.002); caminante.geometry.attributes.position.needsUpdate = true; }
    matCaminante.uniforms.uA.value = S.sendero > 0.001 ? Math.max(0, 1 - S.arcos * 8) : 0;
    matCompania.uniforms.uComp.value = S.compania;

    // La luz se multiplica: cada generación de arcos sale cuando la anterior llegó
    const G = (generaciones + 0.9) * S.arcos;
    arcos.forEach((a) => { a.m.uniforms.uProg.value = Math.max(0, Math.min(1, G - a.gen)); });
    matCiudades.uniforms.uAvance.value = G;

    // Los nombres siguen a su lugar en pantalla y se apagan si el lugar queda del otro lado del mundo
    rotulos.forEach((r, i) => {
      const a = S.arg;
      if (a < 0.01) { r.el.style.opacity = '0'; return; }
      vRot.copy(r.v).applyMatrix4(tierra.matrixWorld);
      const frente = vCam.copy(camara.position).sub(tierra.position).normalize().dot(vRot.clone().sub(tierra.position).normalize());
      vRot.project(camara);
      r.el.style.transform = 'translate(' + ((vRot.x + 1) / 2 * window.innerWidth).toFixed(1) + 'px,' + ((1 - vRot.y) / 2 * vh).toFixed(1) + 'px)';
      r.el.style.opacity = (a * Math.max(0, Math.min(1, (frente - 0.1) * 4))).toFixed(3);
    });

    alba.style.opacity = S.alba.toFixed(3);
    if (S.salto > 0.001) {
      escenario.style.transform = 'scale(' + (1 + S.salto * 0.6).toFixed(3) + ')';
      escenario.style.opacity = (1 - S.salto).toFixed(3);
    } else if (escenario.style.transform) { escenario.style.transform = ''; escenario.style.opacity = ''; }
    usarRayos(S.rayos > 0.01);
    compositor.render();
    vigilar(dtReal, ahora);
  }
  // Antes de arrancar, unos refrescos en vacío para saber a cuántos Hz va la pantalla (para el compás parejo).
  // Son unos 100 ms, mientras la Tierra todavía no se ve.
  const marcas = [];
  const sondear = (t) => {
    marcas.push(t);
    if (marcas.length < 9) { requestAnimationFrame(sondear); return; }
    for (let i = 1; i < marcas.length; i++) refresco = Math.min(refresco, marcas[i] - marcas[i - 1]);
    cuadro();
  };
  requestAnimationFrame(sondear);

  // Para el relato que corre solo (assets/relato-solo.js): cuántas palabras tiene cada escena y en qué punto
  // del scroll cae un momento t de la línea de tiempo (0 a 1 la portada; la escena i va de i + 1 a i + 2).
  // Diagnóstico para PageSpeed (?diag=1 en la dirección): deja en la consola qué placa ve el navegador, cómo quedó
  // el vigía y a cuántos cuadros va la página. Sin ese parámetro no hace nada.
  if (/[?&]diag=1/.test(location.search)) [3000, 12000].forEach((ms) => setTimeout(() => {
    const dts = []; let u = 0;
    const medir = (t) => { if (u) dts.push(t - u); u = t; if (dts.length < 20) requestAnimationFrame(medir); else console.error('diag ' + ms + ' ' + JSON.stringify({ placa, sinPlaca, nivel, paso, refresco: +refresco.toFixed(1), vigilando, cuadroMs: Math.round(mediana(dts)) })); };
    requestAnimationFrame(medir);
  }, ms));
  // Banco de prueba (?diag=1): cuánto tarda la placa en dibujar un cuadro, con y sin rayos y con cada suavizado
  if (/[?&]diag=1/.test(location.search)) window.__egsBanco = (n = 30) => {
    const px = new Uint8Array(4), r = {}, msAntes = compositor.multisampling, rAntes = conRayos;
    const medir = () => { compositor.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) compositor.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return +((performance.now() - t0) / n).toFixed(2); };
    [MS, 2, 0].filter((x, i, a) => a.indexOf(x) === i && x <= MS).forEach((msx) => {
      compositor.multisampling = msx;
      usarRayos(true); r['rayos ms' + msx] = medir();
      usarRayos(false); r['directo ms' + msx] = medir();
    });
    compositor.multisampling = msAntes; usarRayos(rAntes);
    return r;
  };

  window.__egsCine = {
    calidad: () => ({ nivel, resolucion: NIVELES[nivel].pr, suavizado: NIVELES[nivel].ms, escalones: NIVELES.length, paso, refresco: +refresco.toFixed(1), viaje: +velSuave.toFixed(1), conRayos, sinPlaca, vigilando, placa }),   // para revisar el vigía
    escenas: secciones.map((s) => (s.textContent || '').trim().split(/\s+/).filter(Boolean).length),
    // Dónde se detiene el relato solo en el final: el nombre con la Tierra entera, la ronda formada, las estrellas abajo
    paradasFinal: [{ t: 10.85, espera: 1300 }, { t: 12.1, espera: 900, ms: 3400 }, { t: 13.25, espera: 3200, ms: 2800 }],
    fin: () => peli.offsetTop + peli.offsetHeight - 2 * window.innerHeight,
    yDe: (t) => {
      const inicio = peli.offsetTop, fin = inicio + peli.offsetHeight - 2 * window.innerHeight;
      return t <= 1 ? t * inicio : inicio + Math.min(1, (t - 1) / ESC) * (fin - inicio);
    }
  };

  let anchoPrevio = window.innerWidth;
  window.addEventListener('resize', () => {
    tamano(); medirPuertas();
    if (window.innerWidth !== anchoPrevio) { anchoPrevio = window.innerWidth; medir(); armar(); }
  });
}
