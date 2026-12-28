// Escena 3D de la portada. Las barras son las ventas trimestrales reales del proyecto SARIMAX
// (2022–2024) y su forecast 2025 con la banda P10–P90 de Monte Carlo. Uso ilustrativo: eje truncado.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const MENSUAL = {
  hist: [1112,1035,1047,1002,958,1022,997,946,1013,1036,1138,1232,1119,1028,1093,1069,1043,1014,1065,1031,1118,1103,1108,1222,1117,1100,1138,1170,1070,1100,1037,1045,1038,1107,1189,1302],
  fc:   [1131,1131,1148,1152,1061,1140,1049,1049,1078,1133,1229,1348],
  p10:  [1109,1106,1124,1129,1038,1116,1024,1024,1055,1109,1206,1324],
  p90:  [1151,1154,1172,1175,1085,1163,1072,1073,1100,1158,1253,1372],
};
const trim = (a) => Array.from({ length: a.length / 3 }, (_, i) => a[3 * i] + a[3 * i + 1] + a[3 * i + 2]);
const H = trim(MENSUAL.hist), F = trim(MENSUAL.fc), P10 = trim(MENSUAL.p10), P90 = trim(MENSUAL.p90);
const VALORES = [...H, ...F], NH = H.length, N = VALORES.length;
const BASE = Math.min(...VALORES) * 0.9, TOPE = Math.max(...P90);
const alto = (v) => 0.35 + 3.4 * (v - BASE) / (TOPE - BASE);

export function iniciarEscena(canvas, { modoBanner = false } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: modoBanner }); }
  catch (e) { canvas.dataset.sinWebgl = "1"; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, modoBanner ? 1 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const escena = new THREE.Scene();
  escena.fog = new THREE.FogExp2(0x07101f, 0.045);
  const camara = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

  const CIAN = new THREE.Color(0x38bdf8), AZUL = new THREE.Color(0x2563eb), DORADO = new THREE.Color(0xd4b06a);
  const grupo = new THREE.Group(); escena.add(grupo);
  const ancho = 0.42, paso = 0.62, x0 = -((N - 1) * paso) / 2;

  // ── Plataforma con borde luminoso
  const plat = new THREE.Mesh(new THREE.BoxGeometry(N * paso + 1.2, 0.08, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x0b1a33, metalness: 0.6, roughness: 0.35, transparent: true, opacity: 0.85 }));
  plat.position.y = -0.04; grupo.add(plat);
  const borde = new THREE.LineSegments(new THREE.EdgesGeometry(plat.geometry), new THREE.LineBasicMaterial({ color: CIAN, transparent: true, opacity: 0.9 }));
  borde.position.copy(plat.position); grupo.add(borde);

  // ── Circuito en el piso: pistas ortogonales con pulsos que viajan (los "pipelines")
  const pistas = [], pulsos = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const matPista = new THREE.LineBasicMaterial({ color: 0x1e4f8f, transparent: true, opacity: 0.55 });
  for (let k = 0; k < 26; k++) {
    const pts = []; let x = -9 + rnd() * 18, z = 2.2 + rnd() * 4.5; pts.push(new THREE.Vector3(x, -0.12, z));
    for (let j = 0; j < 4; j++) { if (j % 2 === 0) x += (rnd() - 0.5) * 5; else z += (rnd() - 0.2) * 2.2; pts.push(new THREE.Vector3(x, -0.12, z)); }
    const g = new THREE.BufferGeometry().setFromPoints(pts); grupo.add(new THREE.Line(g, matPista));
    const curva = new THREE.CurvePath(); for (let j = 0; j < pts.length - 1; j++) curva.add(new THREE.LineCurve3(pts[j], pts[j + 1]));
    pistas.push(curva);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: k % 5 === 0 ? DORADO : CIAN }));
    p.userData = { curva, fase: rnd(), vel: (1 + Math.floor(rnd() * 2)) / 12 };  // periodo exacto de 12 s (bucle sin saltos) grupo.add(p); pulsos.push(p);
    const nodo = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ color: 0x2b6cb0 }));
    nodo.rotation.x = -Math.PI / 2; nodo.position.copy(pts[pts.length - 1]); grupo.add(nodo);
  }
  // espejo del circuito detrás de la plataforma
  pistas.length = Math.min(pistas.length, 26);

  // ── Barras de vidrio con aristas luminosas
  const barras = [];
  VALORES.forEach((v, i) => {
    const esFc = i >= NH, h = alto(v);
    const geo = new THREE.BoxGeometry(ancho, 1, ancho);
    const mat = new THREE.MeshPhysicalMaterial({ color: esFc ? AZUL : CIAN, transparent: true, opacity: esFc ? 0.16 : 0.28,
      roughness: 0.15, metalness: 0.1, transmission: 0.2, emissive: esFc ? AZUL : CIAN, emissiveIntensity: esFc ? 0.25 : 0.35, depthWrite: false });
    const caja = new THREE.Mesh(geo, mat);
    const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: esFc ? 0x7cc4ff : 0x9be7ff, transparent: true, opacity: esFc ? 0.75 : 1 }));
    const tapa = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 0.92, ancho * 0.92), new THREE.MeshBasicMaterial({ color: esFc ? 0x93c5fd : 0xbff3ff, transparent: true, opacity: 0.85 }));
    tapa.rotation.x = -Math.PI / 2;
    const b = new THREE.Group(); b.add(caja, aristas, tapa); b.position.set(x0 + i * paso, 0, 0); grupo.add(b);
    barras.push({ b, caja, aristas, tapa, h, retraso: i * 0.07 });
  });

  // ── Línea de tendencia sobre las barras + banda P10–P90 del forecast
  const ptsLinea = VALORES.map((v, i) => new THREE.Vector3(x0 + i * paso, alto(v) + 0.38, 0));
  const curvaLinea = new THREE.CatmullRomCurve3(ptsLinea, false, "catmullrom", 0.3);
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(curvaLinea, 240, 0.025, 8, false), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  grupo.add(tubo);
  const puntos = ptsLinea.map((p, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(i === N - 1 ? 0.11 : 0.06, 12, 12), new THREE.MeshBasicMaterial({ color: i === N - 1 ? 0xffffff : 0xbae6fd })); m.position.copy(p); grupo.add(m); return m; });
  const banda = new THREE.BufferGeometry(), vb = [];
  for (let i = NH - 1; i < N; i++) {
    const x = x0 + i * paso, lo = i < NH ? alto(H[NH - 1]) : alto(P10[i - NH]), hi = i < NH ? alto(H[NH - 1]) : alto(P90[i - NH]);
    vb.push(x, lo + 0.38, 0, x, hi + 0.38, 0);
  }
  banda.setAttribute("position", new THREE.Float32BufferAttribute(vb, 3));
  const idx = []; for (let k = 0; k < vb.length / 6 - 1; k++) { const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  banda.setIndex(idx);
  grupo.add(new THREE.Mesh(banda, new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })));

  // ── Partículas
  const np = 260, pp = new Float32Array(np * 3);
  for (let k = 0; k < np; k++) { pp[3 * k] = (rnd() - 0.5) * 22; pp[3 * k + 1] = rnd() * 7; pp[3 * k + 2] = (rnd() - 0.6) * 12; }
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const particulas = new THREE.Points(gp, new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.045, transparent: true, opacity: 0.7 }));
  escena.add(particulas);

  escena.add(new THREE.AmbientLight(0x6b8cff, 0.6));
  const luz = new THREE.PointLight(0x38bdf8, 40, 30); luz.position.set(-3, 6, 5); escena.add(luz);
  const luz2 = new THREE.PointLight(0x2563eb, 30, 30); luz2.position.set(6, 4, -3); escena.add(luz2);

  // ── Postproceso: brillo neón
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(escena, camara));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.62, 0.5, 0.18); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let raton = { x: 0, y: 0 }, objetivo = { x: 0, y: 0 };
  if (!modoBanner) addEventListener("pointermove", (e) => { objetivo.x = e.clientX / innerWidth - 0.5; objetivo.y = e.clientY / innerHeight - 0.5; });

  function tamano() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h); camara.aspect = w / h;
    camara.fov = w / h < 1 ? 55 : 38; camara.updateProjectionMatrix();
  }
  new ResizeObserver(tamano).observe(canvas); tamano();

  function dibujar(t) {
    raton.x += (objetivo.x - raton.x) * 0.05; raton.y += (objetivo.y - raton.y) * 0.05;
    const ang = -0.62 + Math.sin(t * 2 * Math.PI / 12) * 0.16 + raton.x * 0.35;
    const ancho_ = camara.aspect > 2.5, r = camara.aspect < 1 ? 17 : ancho_ ? 10.5 : 14.5;
    camara.position.set(Math.sin(ang) * r, 4.4 + Math.sin(t * 2 * Math.PI / 12 + 1) * 0.35 - raton.y * 1.2, Math.cos(ang) * r);
    camara.lookAt(camara.aspect < 1 ? 0 : ancho_ ? -5.6 : -3.6, ancho_ ? 1.9 : 1.7, 0);
    barras.forEach(({ b, caja, aristas, tapa, h, retraso }) => {
      const k = Math.min(Math.max((t - retraso) / 1.1, 0), 1), e = 1 - Math.pow(1 - k, 3), hh = Math.max(h * e, 0.001);
      caja.scale.y = hh; caja.position.y = hh / 2; aristas.scale.y = hh; aristas.position.y = hh / 2; tapa.position.y = hh + 0.002;
    });
    const kl = Math.min(Math.max((t - 1.2) / 1.2, 0), 1);
    tubo.material.opacity = kl; tubo.material.transparent = true;
    puntos.forEach((p, i) => { p.visible = kl > i / N; p.scale.setScalar(i === N - 1 ? 1 + 0.25 * Math.sin(t * 2 * Math.PI / 1.5) : 1); });
    pulsos.forEach((p) => { const u = (p.userData.fase + t * p.userData.vel) % 1; p.position.copy(p.userData.curva.getPointAt(u)); });
    particulas.rotation.y = Math.sin(t * 2 * Math.PI / 12) * 0.08;
    composer.render();
  }
  return { dibujar, tamano };
}
