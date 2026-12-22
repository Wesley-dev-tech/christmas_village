import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const melding = $('melding');
let meldTimer;
function meld(tekst, ms = 2600) {
  melding.textContent = tekst; melding.classList.remove('weg');
  clearTimeout(meldTimer); meldTimer = setTimeout(() => melding.classList.add('weg'), ms);
}

// Vaste toevalsreeks: het dorp ziet er bij elk bezoek hetzelfde uit
let zaad = 20261224;
const rnd = (a = 1, b) => {
  zaad = (zaad + 0x6D2B79F5) | 0;
  let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
const kies = a => a[Math.floor(rnd(a.length))];
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const meng = (a, b, t) => a + (b - a) * t;
const glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- Basis: renderer, scene, camera ---------- */
// We tekenen rechtstreeks naar het scherm, zonder nabewerking: die gaf een flikkerend beeld
const mobiel = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);
const doek = renderer.domElement, scherm = { w: innerWidth, h: innerHeight, kop: 152, knop: 330 };
doek.setAttribute('role', 'img');
doek.setAttribute('aria-label', 'Draaibaar 3D-kerstdorp met kerstboom, kerk, markt, vijver en trein');

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c9a0a8', 80, 220);
const camera = new THREE.PerspectiveCamera(40, 1, .5, 900);
const controls = new OrbitControls(camera, doek);
Object.assign(controls, { enableDamping: true, dampingFactor: .07, enablePan: false, minDistance: 7, maxDistance: 120, maxPolarAngle: 1.52, minPolarAngle: .25, autoRotateSpeed: .35 });

const hemi = new THREE.HemisphereLight('#fff', '#888', 1);
const zon = new THREE.DirectionalLight('#fff', 1);
zon.castShadow = true;
zon.shadow.mapSize.set(2048, 2048);
Object.assign(zon.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 10, far: 220 });
zon.shadow.bias = -.0006; zon.shadow.normalBias = .08;
scene.add(hemi, zon);

/* ---------- Dansende gebouwen: elk gebouw vervormt rond zijn eigen spil, in de shader ---------- */
const PLEK = 24, uDans = { value: 0 }, uSlag = { value: 0 }, uWind = { value: 0 }, uStuiter = { value: new Float32Array(PLEK) };
const VERVORM = `uniform float uDans,uSlag; uniform float uStuiter[${PLEK}]; attribute vec3 spil;
uniform float uWind;
vec3 vervorm(vec3 p){ if(spil.z<-.01){ float g=-spil.z, wf=spil.x*.21+spil.y*.17, wb=g*pow(max(p.y/g+.1,0.)*.22,1.6);
  return p+vec3(wb*(.07*sin(uWind*1.4+wf)+uDans*.75*sin(uSlag*3.1416+wf)),0.,wb*(.05*cos(uWind*1.1+wf*1.3)+uDans*.3*cos(uSlag*3.1416+wf))); }
  int n=int(spil.z+.5); if(n<1) return p; float f=float(n)*1.7, y=max(p.y,0.);
  float rek=1.+uDans*.17*sin(uSlag*6.2832+f)+uStuiter[n]; vec2 q=(p.xz-spil.xy)/sqrt(rek);
  float dr=n==15?0.:uDans*.05*y*sin(uSlag*3.1416+f*2.); q=mat2(cos(dr),sin(dr),-sin(dr),cos(dr))*q;
  float k=uDans*1.5*pow(y*.1,1.3); return vec3(spil.x+q.x+k*sin(uSlag*3.1416+f),p.y*rek,spil.y+q.y+k*.5*cos(uSlag*3.1416+f)); }`;
function dansbaar(m) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uDans, uSlag, uStuiter, uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERVORM).replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifndef USE_INSTANCING\ntransformed=vervorm(transformed);\n#endif'); };
  m.customProgramCacheKey = () => 'dansbaar'; return m;
}
const vastMat = dansbaar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 }));
const lichtMat = dansbaar(new THREE.MeshBasicMaterial({ vertexColors: true }));
const popMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
const woudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }); // dennen wiegen in de wind
woudMat.onBeforeCompile = s => { Object.assign(s.uniforms, { uDans, uSlag, uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uDans,uSlag,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  float wf=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17, wb=pow(max(position.y,0.)*.22,1.6);
  transformed.x+=wb*(.07*sin(uWind*1.4+wf)+uDans*.75*sin(uSlag*3.1416+wf)); transformed.z+=wb*(.05*cos(uWind*1.1+wf*1.3)+uDans*.3*cos(uSlag*3.1416+wf));`); };
woudMat.customProgramCacheKey = () => 'woud';
// Dezelfde vervorming op de processor, voor losse delen zoals klokwijzers en de ster
function vervorm(p, n, sx, sz, uit) {
  const f = n * 1.7, pi = Math.PI, d = uDans.value, b = uSlag.value, y = Math.max(p.y, 0), rek = 1 + d * .17 * Math.sin(b * 2 * pi + f) + uStuiter.value[n], k = d * 1.5 * (y * .1) ** 1.3, w = Math.sqrt(rek);
  return uit.set(sx + (p.x - sx) / w + k * Math.sin(b * pi + f), p.y * rek, sz + (p.z - sz) / w + k * .5 * Math.cos(b * pi + f));
}

/* ---------- Bouwdoos: alles wordt per laag tot een mesh samengevoegd ---------- */
class Bouw {
  constructor() { this.m = new THREE.Matrix4(); this.vast = []; this.licht = []; this.id = -1; this.spil = [0, 0, 0]; }
  met(x, y, z, ry, fn, rx = 0, rz = 0) {
    const oud = this.m;
    this.m = oud.clone().multiply(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1)));
    fn(); this.m = oud;
  }
  punt(x, y, z) { return new V3(x, y, z).applyMatrix4(this.m); }
  geo(g, kleur, x = 0, y = 0, z = 0, r = {}, laag = 'vast') {
    g = g.index ? g.toNonIndexed() : g;
    for (const naam of Object.keys(g.attributes)) if (naam !== 'position' && naam !== 'normal') g.deleteAttribute(naam);
    if (r.schaal) g.scale(...r.schaal);
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r.rx || 0, r.ry || 0, r.rz || 0)), new V3(1, 1, 1)));
    const p = g.attributes.position, c = new THREE.Color(kleur), k = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const f = r.voet ? r.voet + (1 - r.voet) * klem(p.getY(i) / 4, 0, 1) : 1; // donkerder aan de voet
      k[i * 3] = c.r * f; k[i * 3 + 1] = c.g * f; k[i * 3 + 2] = c.b * f;
    }
    g.setAttribute('color', new THREE.BufferAttribute(k, 3));
    const sp = new Float32Array(p.count * 3); if (this.spil[2]) for (let i = 0; i < p.count; i++) sp.set(this.spil, i * 3);
    g.setAttribute('spil', new THREE.BufferAttribute(sp, 3));
    g.applyMatrix4(this.m);
    g.userData.id = this.id;
    this[laag].push(g);
  }
  // Doos met de onderkant op y
  doos(w, h, d, x, y, z, kleur, r = {}, laag) { this.geo(new THREE.BoxGeometry(w, h, d), kleur, x, y + h / 2, z, r, laag); }
  sneeuw(w, h, d, x, y, z, r = {}) { this.geo(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .48), WIT, x, y + h / 2, z, r); }
  cil(r1, r2, h, x, y, z, kleur, seg = 12, r = {}, laag) { this.geo(new THREE.CylinderGeometry(r1, r2, h, seg), kleur, x, y + h / 2, z, r, laag); }
  bol(s, x, y, z, kleur, r = {}, laag) { this.geo(new THREE.SphereGeometry(s, 14, 10), kleur, x, y, z, r, laag); }
  vorm(punten, diep, kleur, z, r = {}) {
    const s = new THREE.Shape(punten.map(p => new THREE.Vector2(...p)));
    this.geo(new THREE.ExtrudeGeometry(s, { depth: diep, bevelEnabled: false }), kleur, 0, 0, z, r);
  }
  klaar(ouder, schaduw = true, mat = vastMat) {
    const uit = {};
    if (this.vast.length) {
      const m = uit.vast = new THREE.Mesh(mergeGeometries(this.vast), mat);
      m.castShadow = m.receiveShadow = schaduw; ouder.add(m);
    }
    if (this.licht.length) {
      uit.bereik = {}; let start = 0;
      for (const g of this.licht) {
        const n = g.attributes.position.count;
        if (g.userData.id >= 0) (uit.bereik[g.userData.id] ||= []).push([start, n]);
        start += n;
      }
      uit.licht = new THREE.Mesh(mergeGeometries(this.licht), lichtMat); ouder.add(uit.licht);
    }
    return uit;
  }
}
const WIT = '#f2f6ff', HOUT = '#6b4630', GOUD = '#e8b54a', DENGROEN = '#1f5a3c', KERSTROOD = '#b3202f';
const WARM = ['#ffb04e', '#ffbd63', '#ffa443', '#ffc672'];

/* ---------- Lampjes, rook en sneeuw: puntenwolken met eigen shader ---------- */
const uTijd = { value: 0 }, uSchaal = { value: 800 }, uLamp = { value: 1 };
function lampjes(lijst, ouder, maat = .2, kern = 1, grens = .035) {
  const g = new THREE.BufferGeometry(), n = lijst.length, kl = new Float32Array(n * 3), fase = new Float32Array(n), c = new THREE.Color();
  g.setFromPoints(lijst.map(l => l.p));
  const sp = new Float32Array(n * 3);
  lijst.forEach((l, i) => { c.set(l.k); kl.set([c.r, c.g, c.b], i * 3); if (l.s) sp.set(l.s, i * 3); fase[i] = l.f ?? (i * 2.399) % TAU; });
  g.setAttribute('kleur', new THREE.BufferAttribute(kl, 3));
  g.setAttribute('fase', new THREE.BufferAttribute(fase, 1)); g.setAttribute('spil', new THREE.BufferAttribute(sp, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTijd, uSchaal, uLamp, uDans, uSlag, uStuiter, uWind, uMaat: { value: maat }, uKern: { value: kern }, uGrens: { value: grens } },
    vertexShader: VERVORM + `attribute vec3 kleur; attribute float fase; uniform float uTijd,uSchaal,uMaat,uGrens; varying vec3 vK;
      void main(){ vec4 mv=modelViewMatrix*vec4(vervorm(position),1.); gl_Position=projectionMatrix*mv;
      vK=kleur*(.84+.16*sin(uTijd*1.6+fase)); gl_PointSize=clamp(uMaat*4.*uSchaal/-mv.z,3.,uSchaal*uGrens); }`,
    fragmentShader: `varying vec3 vK; uniform float uLamp,uKern; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      float kern=uKern*smoothstep(.34,.2,d), gloed=pow(1.-d,2.6);
      gl_FragColor=vec4((vK*(kern*1.7+gloed*.4)+vec3(kern*.1))*uLamp,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; ouder.add(p); return p;
}
const lampLijst = [];
const BONT = ['#ff3b3b', '#ffb52e', '#38d66b', '#3d8bff', '#ff6fd0'];
const zetLamp = (b, x, y, z, k) => lampLijst.push({ p: b.punt(x, y, z), k, s: b.spil[2] ? [...b.spil] : null });
function slinger(b, a, c, n, kleuren, door = 0) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    zetLamp(b, a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - door * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t, kleuren[i % kleuren.length]);
  }
}

/* ---------- Terrein ---------- */
const MOLEN = [-34, -41];
function hoogte(x, z) {
  const r = Math.hypot(x, z), t = glad(42, 105, r), achter = .5 - .5 * z / (r || 1);
  const golf = Math.sin(x * .061 + 1.3) * Math.cos(z * .053) + .5 * Math.sin(x * .13 + z * .09);
  const weg = z > 0 ? 1 - .75 * Math.exp(-((x / 9) ** 2)) : 1;
  const bult = 5.5 * Math.exp(-((x - MOLEN[0]) ** 2 + (z - MOLEN[1]) ** 2) / 110) * glad(40, 46, r);
  return t * (4 + 17 * achter + golf * 4.5) * weg + bult;
}

/* ---------- Plattegrond: hoek in graden (0 = vooraan), straal ---------- */
const HUIZEN = [
  { a: 48, r: 18.5, type: 'trap', w: 6, d: 6.5, h: 5.2, g: 3.6, muur: '#a5483a', dak: '#5a3a3a' },
  { a: 79, r: 18.5, type: 'vak', w: 6.4, d: 6.4, h: 5, g: 3.6, muur: '#efe0c4', dak: '#6d3b2f' },
  { a: 109, r: 18.5, type: 'trap', w: 5.6, d: 6.5, h: 5.6, g: 3.6, muur: '#d9a24e', dak: '#4d4450' },
  { a: 139, r: 19, type: 'lang', w: 6.8, d: 5.6, h: 4.2, g: 3, muur: '#5f8a96', dak: '#5a3a3a' },
  { a: -48, r: 18.5, type: 'lang', w: 7.2, d: 5.8, h: 4.2, g: 3.1, muur: '#e9d3b8', dak: '#7a3a30' },
  { a: -79, r: 18.5, type: 'trap', w: 6.2, d: 6.5, h: 5.4, g: 3.8, muur: '#7c2f3c', dak: '#4d4450' },
  { a: -109, r: 18.5, type: 'vak', w: 6.2, d: 6.4, h: 5, g: 3.5, muur: '#f3ead9', dak: '#5b3630' },
  { a: -139, r: 19, type: 'trap', w: 5.8, d: 6, h: 5.2, g: 3.6, muur: '#c9785a', dak: '#5a3a3a' },
  { a: 63, r: 29, type: 'lang', w: 7, d: 5.6, h: 3.6, g: 3, muur: '#b65a48', dak: '#4d4450' },
  { a: 94, r: 29.5, type: 'vak', w: 6, d: 6, h: 4.8, g: 3.4, muur: '#e6cfa6', dak: '#6d3b2f' },
  { a: 124, r: 29.5, type: 'lang', w: 7, d: 5.6, h: 3.8, g: 3, muur: '#efe6da', dak: '#7a3a30' },
  { a: -66, r: 30, type: 'lang', w: 6.8, d: 5.6, h: 3.6, g: 3, muur: '#6f8f7d', dak: '#5b3630' },
  { a: -94, r: 29.5, type: 'trap', w: 5.8, d: 6, h: 5, g: 3.4, muur: '#b98a5c', dak: '#4d4450' },
  { a: -124, r: 29.5, type: 'vak', w: 6.2, d: 6, h: 4.8, g: 3.4, muur: '#ecd9c0', dak: '#7a3a30' }
].map((h, i) => { const a = h.a * Math.PI / 180; return { ...h, id: i, x: Math.sin(a) * h.r, z: Math.cos(a) * h.r, ry: a + Math.PI }; });
const VIJVER = { x: -15, z: 23.5, r: 7.2 }, CAROUSEL = { x: 14.5, z: 23.5 }, SPOOR = 38;

/* ---------- Grondtekening: sneeuw, paden, kasseien ---------- */
function grondTextuur() {
  const S = 2048, W = 96, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), P = v => (v + W / 2) / W * S, L = v => v / W * S;
  g.fillStyle = '#f3f6fd'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 500; i++) { // zachte tint in de sneeuw
    const a = rnd(TAU), r = rnd(41), x = P(Math.sin(a) * r), y = P(Math.cos(a) * r), s = L(rnd(1, 4));
    const v = g.createRadialGradient(x, y, 0, x, y, s); v.addColorStop(0, rnd() < .5 ? '#dfe6f540' : '#ffffff50'); v.addColorStop(1, '#ffffff00');
    g.fillStyle = v; g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  g.lineCap = 'round';
  const pad = (x1, z1, x2, z2, b) => [[b * 1.35, '#dfe3ee'], [b, '#c3c4d2'], [b * .55, '#b2b1c0']].forEach(([w, k]) => {
    g.strokeStyle = k; g.lineWidth = L(w); g.beginPath(); g.moveTo(P(x1), P(z1)); g.lineTo(P(x2), P(z2)); g.stroke();
  });
  for (const h of HUIZEN) {
    const vx = -Math.sin(h.a * Math.PI / 180), vz = -Math.cos(h.a * Math.PI / 180), v = h.d / 2;
    if (h.r < 25) pad(h.x + vx * v, h.z + vz * v, vx * -10, vz * -10, 1.3);
    else { const b = h.a * Math.PI / 180 + (h.a > 0 ? -.27 : .27); pad(h.x + vx * v, h.z + vz * v, Math.sin(b) * 22, Math.cos(b) * 22, 1.2); pad(Math.sin(b) * 22, Math.cos(b) * 22, Math.sin(b) * 11, Math.cos(b) * 11, 1.2); }
  }
  pad(0, 10, 0, 60, 3.2); pad(0, -10, 0, -16, 3);
  pad(0, 21, -8, 23, 1.5); pad(0, 21, 10, 23, 1.5);
  // Dorpsplein: kasseien in ringen rond de boom
  g.fillStyle = '#cfd1dd'; g.beginPath(); g.arc(P(0), P(0), L(12.6), 0, TAU); g.fill();
  g.fillStyle = '#75707f'; g.beginPath(); g.arc(P(0), P(0), L(12), 0, TAU); g.fill();
  const grijs = ['#8f8a98', '#9a95a2', '#858090', '#a39ca6', '#94898f', '#aaa6b2'];
  for (let r = 2; r < 12; r += .5) {
    const n = Math.round(TAU * r / .62);
    for (let i = 0; i < n; i++) {
      const a = (i + (r * 2 % 2) * .5) / n * TAU;
      g.save(); g.translate(P(Math.sin(a) * r), P(Math.cos(a) * r)); g.rotate(-a);
      g.fillStyle = rnd() < .13 ? '#d9deea' : kies(grijs); g.fillRect(-L(.26), -L(.2), L(.52), L(.4)); g.restore();
    }
  }
  for (let i = 0; i < 70; i++) { // opgewaaide sneeuw op het plein
    const a = rnd(TAU), r = 12.4 - rnd(1) ** 2 * 6, x = P(Math.sin(a) * r), y = P(Math.cos(a) * r), s = L(rnd(.5, 1.7));
    const v = g.createRadialGradient(x, y, 0, x, y, s); v.addColorStop(0, '#eef2fbcc'); v.addColorStop(1, '#eef2fb00');
    g.fillStyle = v; g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  // Zachte contactschaduw onder gebouwen
  g.filter = 'none';
  const schaduw = (x, z, ry, w, d) => {
    g.save(); g.translate(P(x), P(z)); g.rotate(-ry);
    for (let i = 6; i > 0; i--) { g.fillStyle = 'rgba(70,70,120,.09)'; const m = i * .22; g.beginPath(); g.roundRect(-L(w / 2 + m), -L(d / 2 + m), L(w + 2 * m), L(d + 2 * m), L(m)); g.fill(); }
    g.restore();
  };
  HUIZEN.forEach(h => schaduw(h.x, h.z, h.ry, h.w, h.d));
  schaduw(0, -26, 0, 9, 16); schaduw(0, -17.5, 0, 5.4, 5.4);
  for (let i = 0; i < 26; i++) { // voetstappen in de verse sneeuw
    let a = rnd(TAU), x = Math.sin(a) * rnd(14, 34), z = Math.cos(a) * rnd(14, 34), b = rnd(TAU);
    for (let s = 0; s < 22; s++) {
      x += Math.sin(b) * .42; z += Math.cos(b) * .42; b += rnd(-.12, .12);
      if (Math.hypot(x, z) > 36) break;
      const k = s % 2 ? .13 : -.13;
      g.fillStyle = '#c9d2e8'; g.beginPath(); g.ellipse(P(x + Math.cos(b) * k), P(z - Math.sin(b) * k), L(.07), L(.14), -b, 0, TAU); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
{
  const g = new THREE.PlaneGeometry(380, 380, 190, 190); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, hoogte(x, z)); uv.setXY(i, x / 96 + .5, .5 - z / 96);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: grondTextuur(), roughness: .95 }));
  m.receiveShadow = true; scene.add(m);
}

/* ---------- Gebouwen ---------- */
const dorp = new Bouw(), schouwen = [], gloedPlekken = [], raakvlakken = [];
function raakvlak(naam, w, h, d, x, y, z, ry = 0, extra = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial());
  m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.updateMatrixWorld(); m.userData = { naam, ...extra }; raakvlakken.push(m); return m;
}
// Zadeldak met de nok langs z, plus een dik pak sneeuw
function dak(b, w, d, h, g, kleur, o = .5, voor = .4) {
  const a = Math.atan2(g, w / 2), L = Math.hypot(w / 2, g) + o;
  for (const s of [1, -1]) {
    const leg = (dik, lang, diep, op, fn) => fn(s * (Math.cos(a) * lang / 2 + Math.sin(a) * op), h + g - Math.sin(a) * lang / 2 + Math.cos(a) * op, lang, dik, diep, -s * a);
    leg(.2, L, d + voor * 2, .1, (x, y, l, k, q, rz) => b.doos(l, k, q, x, y - k / 2, 0, kleur, { rz }));
    leg(.34, L - .3, d + voor * 2 - .16, .33, (x, y, l, k, q, rz) => b.sneeuw(l, k, q, x, y - k / 2, 0, { rz }));
  }
  b.geo(new THREE.CapsuleGeometry(.3, d + voor * 2 - .8, 4, 10), WIT, 0, h + g + .36, 0, { rx: Math.PI / 2 });
  return { a, voetX: Math.cos(a) * L, voetY: h + g - Math.sin(a) * L };
}
// Raam op een gevel die naar +z kijkt
function raam(b, x, y, z, w = .95, h = 1.25, luik) {
  b.doos(w + .22, h + .22, .1, x, y - .11, z, '#f7efe4');
  b.doos(w, h, .06, x, y, z + .05, kies(WARM), {}, 'licht');
  b.doos(.07, h, .05, x, y, z + .09, '#f7efe4'); b.doos(w, .07, .05, x, y + h * .58, z + .09, '#f7efe4');
  b.sneeuw(w + .34, .14, .28, x, y - .16, z + .1);
  if (luik) for (const s of [-1, 1]) b.doos(w * .42, h + .14, .08, x + s * (w * .72 + .1), y - .07, z + .02, luik);
}
function deur(b, x, z, kleur) {
  b.doos(1.4, 2.3, .14, x, 0, z, '#f7efe4'); b.doos(1.1, 2.05, .12, x, 0, z + .07, kleur);
  b.geo(new THREE.TorusGeometry(.27, .09, 6, 14), DENGROEN, x, 1.42, z + .17); b.bol(.08, x, 1.16, z + .24, '#e03040');
  b.doos(1.6, .14, .7, x, 0, z + .35, '#a9a4b0'); b.sneeuw(1.7, .22, .5, x, 2.3, z + .15);
  b.bol(.12, x + .95, 2.05, z + .2, '#ffd595', {}, 'licht');
  gloedPlekken.push([b.punt(x, 0, z + 1.8), 3.4, b.id]);
}
function schouw(b, x, y, z, h, kleur = '#8c4a3c') {
  b.doos(.8, h, .8, x, y, z, kleur); b.doos(.96, .16, .96, x, y + h - .1, z, '#6b3a32'); b.sneeuw(1, .24, 1, x, y + h + .02, z);
  schouwen.push(b.punt(x, y + h + .3, z));
}
function huis(b, H) {
  const { w, d, h, g, muur, type } = H, bont = H.id % 3 === 0, slingerKleuren = bont ? BONT : ['#ffd08a', '#ffe2b0'];
  const deurKleur = ['#8b1e2d', '#1f5a3c', '#2d4f73', '#7a4a26'][H.id % 4];
  b.id = H.id; b.spil = [H.x, H.z, H.id + 1];
  b.met(H.x, 0, H.z, H.ry, () => {
    b.doos(w + .16, .5, d + .16, 0, 0, 0, '#7d7684');
    b.doos(w, h, d, 0, 0, 0, muur, { voet: .78 });
    const vr = h > 4.4 ? [1, 3.35] : [1];
    if (type === 'lang') {
      b.met(0, 0, 0, Math.PI / 2, () => {
        b.vorm([[-d / 2, h], [d / 2, h], [0, h + g]], w - .1, muur, -(w - .1) / 2);
        const k = dak(b, d, w, h, g, H.dak);
        for (const s of [-1, 1]) slinger(b, [s * (k.voetX + .05), k.voetY + .12, -w / 2 - .4], [s * (k.voetX + .05), k.voetY + .12, w / 2 + .4], 15, slingerKleuren);
        raam(b, 0, h + .35, w / 2, .8, 1); b.met(0, 0, 0, Math.PI, () => raam(b, 0, h + .35, w / 2, .8, 1));
        for (const s of [0, Math.PI]) b.met(0, 0, 0, s, () => [-1.3, 1.3].forEach(x => raam(b, x, 1.1, w / 2)));
      });
      deur(b, 0, d / 2, deurKleur);
      [-1, 1].forEach(s => raam(b, s * w * .32, 1.1, d / 2, 1.1, 1.3, deurKleur));
      b.met(0, 0, 0, Math.PI, () => [-.3, 0, .3].forEach(x => raam(b, x * w, 1.1, d / 2, 1, 1.3)));
      [-1, 1].forEach(s => b.met(s * w * .24, h - .1, d / 2 - .95, 0, () => { // dakkapel
        b.doos(1.4, 1.5, 1.6, 0, 0, 0, muur); b.vorm([[-.7, 1.5], [.7, 1.5], [0, 2.15]], 1.6, muur, -.8);
        dak(b, 1.4, 1.5, 1.5, .65, H.dak, .22, .18); raam(b, 0, .4, .8, .7, .9);
      }));
      schouw(b, w * .32, h + g * .45, -d * .16, g * .55 + 1.1);
    } else if (type === 'trap') {
      dak(b, w, d - .9, h, g, H.dak, .3, 0);
      const n = 4, gg = g + .7, stap = (w / 2 + .1) / (n + .45), punten = [[-w / 2 - .1, 0]];
      for (let i = 0; i < n; i++) punten.push([-w / 2 - .1 + stap * i, h + gg / n * i + .35], [-w / 2 - .1 + stap * (i + 1), h + gg / n * i + .35]);
      punten.push([-stap * .45, h + gg + .35]);
      punten.push(...punten.map(([x, y]) => [-x, y]).reverse());
      for (const s of [1, -1]) {
        b.vorm(punten, .5, muur, s > 0 ? d / 2 - .45 : -d / 2 - .05, {});
        for (let i = 0; i < n; i++) for (const t of [1, -1]) {
          const x = t * (w / 2 + .1 - stap * (i + .5)), y = h + gg / n * i + .33;
          b.sneeuw(stap + .1, .24, .66, x, y, s * (d / 2 - .2));
          if (s > 0) zetLamp(b, x, y - .12, d / 2 + .12, slingerKleuren[i % slingerKleuren.length]);
        }
        b.sneeuw(stap * .9 + .16, .28, .66, 0, h + gg + .33, s * (d / 2 - .2));
        b.met(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
          const z = d / 2 + .05;
          for (const y of [2.85, h + .2]) b.doos(w + .24, .16, .1, 0, y, z, '#efe2cf'); // speklagen
          if (s > 0) { deur(b, 0, z, deurKleur); [-1, 1].forEach(t => raam(b, t * w * .33, 1, z, .95, 1.35)); }
          else [-1, 1].forEach(t => raam(b, t * w * .25, 1, z, .95, 1.35));
          [-.31, 0, .31].forEach(t => raam(b, t * w, 3.4, z, .9, 1.25));
          raam(b, 0, h + 1, z, .85, 1.2);
        });
      }
      for (const s of [1, -1]) b.met(0, 0, 0, s * Math.PI / 2, () => vr.forEach(y => [-.25, .2].forEach(t => raam(b, t * d, y, w / 2))));
      schouw(b, w * .22, h + g * .35, -d * .12, g * .65 + 1.2);
    } else {
      const balk = '#5b3a2a', bw = w + .5, bd = d + .5, y0 = 2.55, bh = h - y0;
      b.doos(w + .02, y0, d + .02, 0, 0, 0, '#a89c98', { voet: .75 });
      b.doos(bw, bh, bd, 0, y0, 0, muur);
      b.vorm([[-bw / 2, h], [bw / 2, h], [0, h + g]], bd - .04, muur, -(bd - .04) / 2);
      const k = dak(b, bw, bd, h, g, H.dak);
      for (const s of [1, -1]) {
        slinger(b, [s * k.voetX, k.voetY + .12, bd / 2 + .4], [0, h + g + .12, bd / 2 + .45], 11, slingerKleuren);
        slinger(b, [s * (k.voetX + .05), k.voetY + .12, -bd / 2 - .3], [s * (k.voetX + .05), k.voetY + .12, bd / 2 + .3], 13, slingerKleuren);
      }
      [[0, bw, bd, 1], [Math.PI, bw, bd, 1], [Math.PI / 2, bd, bw, 0], [-Math.PI / 2, bd, bw, 0]].forEach(([ry, br, di, gevel]) => b.met(0, 0, 0, ry, () => {
        const z = di / 2 + .02;
        for (const y of [y0, h - .16]) b.doos(br + .06, .2, .12, 0, y, z, balk);
        for (const x of [-.5, -.17, .17, .5]) b.doos(.2, bh, .12, x * br - Math.sign(x) * .08, y0, z, balk);
        for (const s of [-1, 1]) b.doos(.15, 1.9, .1, s * br * .333, y0 + bh / 2 - .95, z - .01, balk, { rz: s * .62 });
        raam(b, 0, y0 + .6, z, 1, 1.2);
        if (gevel) {
          for (const s of [-1, 1]) b.doos(.18, g * .62, .12, s * br * .17, h, z, balk);
          b.doos(br * .5, .16, .12, 0, h + g * .5, z, balk); raam(b, 0, h + .35, z, .8, 1);
        }
        b.met(0, 0, -.25, 0, () => {
          if (ry === 0) { deur(b, -w * .18, z, deurKleur); raam(b, w * .24, 1, z, 1.3, 1.25); }
          else [-.24, .24].forEach(x => raam(b, x * br, .95, z, 1, 1.2));
        });
      }));
      schouw(b, -w * .24, h + g * .35, -d * .15, g * .65 + 1.1);
    }
  });
  raakvlak('huis', w + .8, h + g + .8, d + .8, H.x, 0, H.z, H.ry, { id: H.id });
  b.id = -1; b.spil = [0, 0, 0];
}
HUIZEN.forEach(h => huis(dorp, h));

/* ---------- Kerk ---------- */
const boogVorm = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return new THREE.ShapeGeometry(s, 10); };
const klokken = [], wijzers = [];
{
  const b = dorp, steen = '#c4b8b0', donker = '#9b9099', lei = '#4b5568';
  b.spil = [0, -17.5, 15];
  b.met(0, 0, -17.5, 0, () => {
    b.met(0, 0, -9.4, 0, () => { // schip
      b.doos(8.6, .6, 14, 0, 0, 0, donker); b.doos(8.2, 6, 13.6, 0, 0, 0, steen, { voet: .75 });
      b.vorm([[-4.1, 6], [4.1, 6], [0, 10.4]], 13.5, steen, -6.75);
      const k = dak(b, 8.2, 13.6, 6, 4.4, lei, .5, .3);
      for (const s of [1, -1]) {
        slinger(b, [s * (k.voetX + .05), k.voetY + .1, -7], [s * (k.voetX + .05), k.voetY + .1, 7], 24, ['#ffe2b0']);
        b.met(0, 0, 0, s * Math.PI / 2, () => {
          for (let i = -2; i <= 2; i++) {
            const x = i * 2.6;
            b.geo(boogVorm(1.35, 3.5), '#efe6dc', x, 1.5, 4.13);
            [['#ff7a4a', 0, 1.1], ['#ffc65a', 1.05, 1.1], ['#5fa8ff', 2.05, 1.15]].forEach(([kl, y, h]) => i % 2 ? b.geo(boogVorm(1.05, 3.2), y ? '#ffc65a' : '#ffb24a', x, 1.62, 4.16 + y * .005, {}, 'licht') : b.geo(y > 2 ? boogVorm(1.05, h) : new THREE.PlaneGeometry(1.05, h).translate(0, h / 2, 0), kl, x, 1.62 + y, 4.17, {}, 'licht'));
            b.doos(.07, 3.1, .05, x, 1.62, 4.16, '#5b5560');
            if (i < 2) { b.doos(.5, 4.6, .8, x + 1.3, 0, 4.3, donker); b.sneeuw(.7, .25, 1, x + 1.3, 4.55, 4.35); }
          }
        });
      }
    });
    // toren
    b.doos(5.5, .7, 5.5, 0, 0, 0, donker); b.doos(5, 14, 5, 0, 0, 0, steen, { voet: .75 });
    for (const y of [5.6, 9.7, 13.8]) b.doos(5.35, .3, 5.35, 0, y, 0, donker);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.doos(.8, 13.8, .8, x * 2.35, 0, z * 2.35, donker, { voet: .8 }); b.cil(0, .55, 1.6, x * 2.35, 14, z * 2.35, lei, 4, { ry: Math.PI / 4 }); b.bol(.16, x * 2.35, 15.7, z * 2.35, WIT); }
    b.cil(.05, 3.3, 9.5, 0, 14.1, 0, lei, 8, { ry: Math.PI / 8 });
    for (let i = 0; i < 4; i++) b.cil(3.05 - i * .72, 3.32 - i * .72, .5, 0, 14.12 + i * 2.1, 0, WIT, 8, { ry: Math.PI / 8 });
    b.doos(.12, 1.7, .12, 0, 23.4, 0, GOUD); b.doos(.9, .12, .12, 0, 24.4, 0, GOUD);
    for (let i = 0; i < 4; i++) b.met(0, 0, 0, i * Math.PI / 2, () => {
      b.geo(new THREE.CircleGeometry(1.35, 32), '#e7c471', 0, 8, 2.53);
      b.geo(new THREE.CircleGeometry(1.2, 32), '#d9b27a', 0, 8, 2.55, {}, 'licht');
      for (let u = 0; u < 12; u++) { const a = u / 12 * TAU; b.doos(.07, u % 3 ? .15 : .28, .03, Math.sin(a) * 1.02, 8 + Math.cos(a) * 1.02 - (u % 3 ? .075 : .14), 2.57, '#3a2a35', { rz: -a }); }
      for (const x of [-.95, .95]) { b.geo(boogVorm(1.3, 3), '#4a3f4d', x, 10.3, 2.52); b.geo(boogVorm(1.1, 2.8), '#c98440', x, 10.35, 2.53, {}, 'licht'); for (let l = 0; l < 5; l++) b.doos(1.1, .12, .1, x, 10.5 + l * .45, 2.54, '#5a4c56'); }
      const g = new THREE.Group(); g.position.copy(b.punt(0, 8, 2.6)); g.rotation.y = i * Math.PI / 2; scene.add(g);
      const maak = (br, l) => { const m = new THREE.Mesh(new THREE.BoxGeometry(br, l, .03).translate(0, l / 2 - .12, 0), new THREE.MeshBasicMaterial({ color: '#2b1c28' })); g.add(m); return m; };
      g.userData.rust = g.position.clone(); wijzers.push([maak(.13, .8), maak(.09, 1.12), g]);
    });
    b.geo(boogVorm(2.5, 3.9), '#efe6dc', 0, .1, 2.54); b.geo(boogVorm(2, 3.5), '#6d2a2a', 0, .1, 2.6); b.doos(.06, 3.3, .04, 0, .1, 2.61, '#3b1618');
    b.geo(new THREE.TorusGeometry(.42, .13, 6, 16), DENGROEN, 0, 2.4, 2.7); b.bol(.12, 0, 2, 2.8, '#e03040');
    b.doos(3.4, .2, 1.4, 0, 0, 3, '#a9a4b0');
    gloedPlekken.push([b.punt(0, 0, 5), 5, -1]);
  });
  b.spil = [0, 0, 0];
  raakvlak('kerk', 6, 24, 6, 0, 0, -17.5); raakvlak('kerk', 9.4, 10.5, 14, 0, 0, -27);
}
function zetKlok() {
  const n = new Date(), m = n.getMinutes() + n.getSeconds() / 60, u = n.getHours() % 12 + m / 60;
  for (const [a, b] of wijzers) { a.rotation.z = -u / 12 * TAU; b.rotation.z = -m / 60 * TAU; }
}

/* ---------- Kerstmarkt, lantaarns en decor ---------- */
let kraamNr = 16;
function kraam(b, x, z, ry, kleur, waar) {
  b.spil = [x, z, kraamNr]; raakvlak('kraam', 3.6, 3.3, 2.8, x, 0, z, ry, { n: kraamNr++, waar });
  b.met(x, 0, z, ry, () => {
    b.doos(3.2, .95, 1.1, 0, 0, .45, '#8a5a38', { voet: .7 }); b.doos(3.4, .1, 1.3, 0, .95, .45, '#b07a4c');
    b.doos(3.2, 2.4, .1, 0, 0, -1, '#7a4e32'); b.doos(2.9, 1.1, .05, 0, 1.15, -.92, '#ffbf6e', {}, 'licht');
    for (const s of [-1, 1]) { b.doos(.12, 2.5, .12, s * 1.6, 0, .95, HOUT); b.doos(.1, 1.4, 1.9, s * 1.6, 1, 0, '#7a4e32'); }
    for (let i = 0; i < 7; i++) {
      const k = i % 2 ? '#f6ece0' : kleur, px = -1.62 + i * .54;
      b.doos(.54, .09, 1.5, px, 2.72, .72, k, { rx: .42 }); b.doos(.54, .09, 1.35, px, 2.74, -.58, k, { rx: -.42 });
      b.doos(.54, .34, .06, px, 2.08, 1.42, k);
    }
    b.sneeuw(3.5, .24, 1.05, 0, 2.86, .5, { rx: .42 }); b.sneeuw(3.5, .24, 1.15, 0, 2.84, -.52, { rx: -.42 });
    for (let i = 0; i < 9; i++) {
      const gx = -1.35 + i * .335;
      if (waar === 'bal') b.bol(.13, gx, 1.18, .45 + (i % 2) * .25, kies(['#d8263a', GOUD, '#3a7fc0', '#2f8f5a']));
      else if (waar === 'brood') b.geo(new THREE.CapsuleGeometry(.1, .28, 3, 8), '#c98a45', gx, 1.16, .5 + (i % 2) * .22, { rz: Math.PI / 2, ry: .5 });
      else b.cil(.1, .08, .22, gx, 1.05, .45 + (i % 2) * .28, i % 2 ? '#d8263a' : '#f4ead8', 8);
    }
    slinger(b, [-1.65, 2.05, 1.48], [1.65, 2.05, 1.48], 10, BONT);
    gloedPlekken.push([b.punt(0, 0, 1.9), 3.6, -1]);
  });
  b.spil = [0, 0, 0];
}
[[52, KERSTROOD, 'bal'], [88, '#2c6b49', 'beker'], [124, '#c77f22', 'brood'], [-52, '#2f5f8f', 'brood'], [-88, KERSTROOD, 'beker'], [-124, '#2c6b49', 'bal']].forEach(([a, k, w]) => {
  a *= Math.PI / 180; kraam(dorp, Math.sin(a) * 9.4, Math.cos(a) * 9.4, a + Math.PI, k, w);
});
function lantaarn(b, x, z, ry = 0) {
  b.met(x, 0, z, ry, () => {
    b.cil(.16, .24, .4, 0, 0, 0, '#2c3a3a', 8); b.cil(.06, .08, 3, 0, .3, 0, '#2c3a3a', 6); b.cil(.3, .16, .1, 0, 3.25, 0, '#2c3a3a', 6);
    b.cil(.24, .15, .5, 0, 3.35, 0, '#ffd48c', 6, {}, 'licht'); b.cil(.04, .34, .26, 0, 3.85, 0, '#2c3a3a', 6); b.sneeuw(.5, .2, .5, 0, 3.98, 0);
    b.geo(new THREE.TorusGeometry(.2, .07, 6, 12), DENGROEN, 0, 2.6, .1); b.bol(.06, 0, 2.42, .18, '#e03040');
  });
  gloedPlekken.push([new V3(x, 0, z), 4.6, -1]);
}
for (const z of [17, 24.5, 30.7]) for (const s of [-1, 1]) lantaarn(dorp, s * 2.9, z);
[[34, 24], [-34, 24.5], [78, 24], [-80, 24.2], [109, 24.5], [-109, 24.5]].forEach(([a, r]) => { a *= Math.PI / 180; lantaarn(dorp, Math.sin(a) * r, Math.cos(a) * r); });
for (const s of [-1, 1]) lantaarn(dorp, s * 4, -13);
{ // palen met lichtslingers rond het plein
  const N = 10, top = 5, paal = i => { const a = (i + .5) / N * TAU; return [Math.sin(a) * 12.1, top, Math.cos(a) * 12.1]; };
  for (let i = 0; i < N; i++) {
    const p = paal(i); dorp.cil(.07, .1, top + .1, p[0], 0, p[2], '#5b3a2a', 6); dorp.bol(.17, p[0], top + .15, p[2], GOUD);
    slinger(dorp, p, paal(i + 1), 14, ['#ffdf9e', '#ffc873'], 1.1);
  }
  for (let i = 0; i < N; i += 1) slinger(dorp, paal(i), [0, 9.4, 0].map((v, j) => v + (j === 1 ? 0 : paal(i)[j] * .13)), 13, i % 2 ? BONT : ['#ffe2b0'], .9);
}
{ // toegangspoort aan de weg
  const b = dorp;
  b.met(0, 0, 14.2, 0, () => {
    for (const s of [-1, 1]) { b.doos(.5, 4.2, .5, s * 2.7, 0, 0, '#8b1e2d'); for (let i = 0; i < 5; i++) b.doos(.53, .3, .53, s * 2.7, .4 + i * .8, 0, '#f6ece0'); b.sneeuw(.8, .3, .8, s * 2.7, 4.15, 0); }
    b.geo(new THREE.TorusGeometry(2.7, .2, 8, 28, Math.PI), DENGROEN, 0, 4.1, 0);
    for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI; zetLamp(b, Math.cos(a) * 2.7, 4.1 + Math.sin(a) * 2.7, .24, BONT[i % 5]); zetLamp(b, Math.cos(a) * 2.7, 4.1 + Math.sin(a) * 2.7, -.24, BONT[(i + 2) % 5]); }
  });
}
{ // pakjes onder de boom, houtstapels en sneeuwhopen
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + rnd(-.1, .1), r = rnd(3.2, 4), w = rnd(.45, .9), h = rnd(.35, .8), k = kies(['#c22b3c', '#2f7d57', '#e0a63c', '#3f77ad', '#f0e6da', '#8f3f7a']), l = k === '#f0e6da' ? '#c22b3c' : '#fbe7b2';
    dorp.met(Math.sin(a) * r, 0, Math.cos(a) * r, rnd(TAU), () => { dorp.doos(w, h, w, 0, 0, 0, k); dorp.doos(w + .02, h + .02, .1, 0, 0, 0, l); dorp.doos(.1, h + .02, w + .02, 0, 0, 0, l); dorp.bol(.1, .07, h + .06, 0, l); dorp.bol(.1, -.07, h + .06, 0, l); });
  }
  for (const h of HUIZEN) dorp.met(h.x, 0, h.z, h.ry, () => {
    for (const s of [-1, 1]) dorp.geo(new THREE.SphereGeometry(1, 12, 8, 0, TAU, 0, Math.PI / 2), WIT, s * (h.w / 2 + .3), -.05, h.d * rnd(-.3, .4), { schaal: [rnd(.7, 1.1), rnd(.35, .65), rnd(1.1, 1.9)] });
    if (h.id % 2) for (let i = 0; i < 9; i++) dorp.cil(.15, .15, 1, h.w / 2 + .55, .15 + Math.floor(i / 3) * .28 - .5, -h.d * .32 + (i % 3) * .31, i % 2 ? '#9a6a42' : '#7f5434', 7, { rz: Math.PI / 2 });
    if (h.r > 25) for (let i = 0; i < 9; i++) { // houten hekje
      const x = (i - 4) * 1.15; if (Math.abs(x) < 1.2) continue;
      dorp.doos(.12, 1, .12, x, 0, h.d / 2 + 2.6, '#8a5f44'); dorp.sneeuw(.2, .1, .2, x, 1, h.d / 2 + 2.6);
      if (i !== 3 && i !== 8 && i !== 4) for (const y of [.35, .72]) dorp.doos(1.15, .1, .06, x + .57, y, h.d / 2 + 2.6, '#8a5f44');
    }
  });
}

/* ---------- Kerstboom ---------- */
const boomLampen = [];
{
  const b = dorp; b.spil = [0, 0, 22];
  b.cil(2.6, 2.9, .5, 0, 0, 0, '#8c8593', 20); b.cil(2.55, 2.65, .14, 0, .46, 0, WIT, 20); b.cil(.45, .55, 1.6, 0, .4, 0, '#5b3a2a', 10);
  const lagen = 8;
  for (let i = 0; i < lagen; i++) {
    const t = i / lagen, r = 3.6 * (1 - t) ** .92 + .35, h = 2.7 - t * .9, y = 1.5 + i * 1.18, seg = 30;
    for (const [sch, dy, k] of [[1, 0, i % 2 ? '#1c5638' : '#236342'], [.8, .5, WIT]]) {
      const g = new THREE.ConeGeometry(r * sch, h * sch, seg, 1, true), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { // getande, doorhangende takken
        const n = j % (seg + 1) % seg, f = n % 2 ? 1 : sch < 1 ? .66 : .82; p.setX(j, p.getX(j) * f); p.setZ(j, p.getZ(j) * f); p.setY(j, p.getY(j) - (n % 2 ? .28 : 0) + Math.sin(n * 5 + i) * .07);
      }
      g.computeVertexNormals(); b.geo(g, k, 0, y + h / 2 + dy, 0, { ry: i * .7 });
    }
    const n = Math.max(5, Math.round(r * 5));
    for (let j = 0; j < n; j++) { const a = j / n * TAU + i * .5; if (j % 2) b.bol(.17, Math.sin(a) * r * .9, y + .05, Math.cos(a) * r * .9, ['#d8263a', GOUD, '#e9eef8'][(i + j) % 3]); }
  }
  for (let i = 0; i < 230; i++) { const t = i / 230, y = 1.6 + t * 9.7, r = 3.75 * (1 - t) ** .95 + .22, a = i * .245; boomLampen.push({ p: new V3(Math.sin(a) * r, y, Math.cos(a) * r), k: '#ffd58a', f: i * .7, s: [0, 0, 22] }); }
  b.spil = [0, 0, 0]; raakvlak('boom', 6, 12.5, 6, 0, 0, 0);
}
const boomLicht = lampjes(boomLampen, scene, .17);
const ster = new THREE.Group();
{
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? .42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelSize: .1, bevelThickness: .16, bevelSegments: 1 }).translate(0, 0, -.05);
  ster.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc94d').multiplyScalar(1.7) }))); ster.position.y = 12.5; scene.add(ster);
}

/* ---------- Vijver ---------- */
{
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const v = g.createRadialGradient(256, 256, 30, 256, 256, 256); v.addColorStop(0, '#86b3cf'); v.addColorStop(.8, '#a9cde0'); v.addColorStop(1, '#e4eef7'); g.fillStyle = v; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#e9f4fb99'; for (let i = 0; i < 70; i++) { g.lineWidth = rnd(.6, 1.8); g.beginPath(); g.arc(rnd(512), rnd(512), rnd(30, 190), rnd(TAU), rnd(TAU)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const ijs = new THREE.Mesh(new THREE.CircleGeometry(VIJVER.r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: .22, metalness: .1 }));
  ijs.position.set(VIJVER.x, .05, VIJVER.z); ijs.receiveShadow = true; scene.add(ijs);
  dorp.met(VIJVER.x, 0, VIJVER.z, 0, () => {
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; dorp.geo(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), WIT, Math.sin(a) * (VIJVER.r + .3), -.08, Math.cos(a) * (VIJVER.r + .3), { ry: a, schaal: [.95, rnd(.28, .52), rnd(.6, .95)] }); }
    for (const a of [-2.4, 2.9]) dorp.met(Math.sin(a) * 9, 0, Math.cos(a) * 9, a + Math.PI, () => { dorp.doos(2.2, .12, .6, 0, .5, 0, '#8a5a38'); dorp.doos(2.2, .5, .1, 0, .75, -.3, '#8a5a38'); for (const s of [-.9, .9]) dorp.doos(.1, .5, .5, s, 0, 0, '#2c3a3a'); dorp.sneeuw(2.1, .15, .5, 0, .6, 0); });
  });
  raakvlak('vijver', 13, .3, 13, VIJVER.x, 0, VIJVER.z);
}

/* ---------- Sneeuwman ---------- */
const sneeuwman = new THREE.Group();
{
  const b = new Bouw();
  b.bol(.85, 0, .7, 0, WIT); b.bol(.6, 0, 1.8, 0, WIT); b.bol(.43, 0, 2.62, 0, WIT);
  b.cil(.02, .09, .5, 0, 2.38, .6, '#ee7a2a', 8, { rx: Math.PI / 2 });
  for (const s of [-1, 1]) { b.bol(.055, s * .16, 2.75, .39, '#1b1b26'); b.cil(.03, .04, 1, s * .95, 1.6, 0, '#5b3a2a', 5, { rz: -s * 1.05 }); }
  for (const y of [1.55, 1.85, 2.1]) b.bol(.06, 0, y, y > 2 ? .53 : .59, '#1b1b26');
  b.geo(new THREE.TorusGeometry(.42, .12, 8, 18), KERSTROOD, 0, 2.27, 0, { rx: Math.PI / 2 }); b.doos(.22, .7, .1, .25, 1.6, .52, KERSTROOD);
  b.cil(.6, .6, .07, 0, 2.95, 0, '#22222e', 18); b.cil(.36, .38, .6, 0, 3, 0, '#22222e', 18); b.cil(.39, .39, .12, 0, 3.03, 0, KERSTROOD, 18);
  b.klaar(sneeuwman); sneeuwman.position.set(6.2, 0, 17.6); sneeuwman.rotation.y = .5; scene.add(sneeuwman);
  raakvlak('sneeuwman', 2.2, 3.8, 2.2, 6.2, 0, 17.6);
}

/* ---------- Draaimolen ---------- */
const draaimolen = new THREE.Group();
{
  const vast = dorp, { x, z } = CAROUSEL;
  vast.cil(4.3, 4.5, .35, x, 0, z, '#8b1e2d', 32); vast.cil(4.35, 4.35, .06, x, .33, z, GOUD, 32);
  const b = new Bouw(), pl = [];
  b.cil(4, 4, .12, 0, .38, 0, '#c99a62', 32); b.cil(.75, .75, 3.4, 0, .4, 0, '#f6ece0', 12);
  for (let i = 0; i < 6; i++) b.doos(.3, 2.4, .06, Math.sin(i / 6 * TAU) * .74, .9, Math.cos(i / 6 * TAU) * .74, i % 2 ? KERSTROOD : GOUD, { ry: i / 6 * TAU });
  for (let i = 0; i < 16; i++) {
    b.geo(new THREE.ConeGeometry(4.5, 1.7, 2, 1, true, i / 16 * TAU, TAU / 16), i % 2 ? '#f6ece0' : KERSTROOD, 0, 4.75, 0);
    b.geo(new THREE.CylinderGeometry(4.5, 4.4, .5, 2, 1, true, i / 16 * TAU, TAU / 16), i % 2 ? KERSTROOD : GOUD, 0, 3.7, 0);
  }
  b.geo(new THREE.CircleGeometry(4.4, 32).rotateX(Math.PI / 2), '#d8b98c', 0, 3.6, 0); b.bol(.3, 0, 5.75, 0, GOUD); b.geo(new THREE.ConeGeometry(2.6, .95, 20, 1, true), WIT, 0, 5.25, 0);
  for (let i = 0; i < 32; i++) pl.push({ p: new V3(Math.sin(i / 32 * TAU) * 4.52, 3.72, Math.cos(i / 32 * TAU) * 4.52), k: i % 2 ? '#ffd58a' : '#ff8a5a' });
  b.klaar(draaimolen); lampjes(pl, draaimolen, .17);
  draaimolen.paarden = [];
  for (let i = 0; i < 8; i++) {
    const p = new Bouw(), k = ['#f7f1e8', '#a9693c', '#d9c4a4', '#5b4038'][i % 4], man = ['#c22b3c', '#2f7d57', '#3f77ad', GOUD][i % 4];
    p.cil(.05, .05, 3.2, 0, -1.15, 0, GOUD, 6); p.geo(new THREE.CapsuleGeometry(.27, .75, 4, 10), k, 0, 0, 0, { rz: Math.PI / 2 });
    p.geo(new THREE.CapsuleGeometry(.15, .5, 4, 8), k, .62, .42, 0, { rz: -.55 }); p.geo(new THREE.CapsuleGeometry(.13, .28, 4, 8), k, .9, .72, 0, { rz: 1.1 }); p.doos(.1, .65, .08, .48, .2, 0, man, { rz: -.55 });
    p.doos(.5, .1, .6, 0, .2, 0, man); for (const s of [-1, 1]) { p.doos(.1, .65, .1, .42, -.75, s * .15, k, { rz: .5 }); p.doos(.1, .65, .1, -.42, -.75, s * .15, k, { rz: -.4 }); }
    p.geo(new THREE.CapsuleGeometry(.06, .4, 3, 6), man, -.75, -.05, 0, { rz: -.5 });
    const g = new THREE.Group(), a = i / 8 * TAU; p.klaar(g, false); g.position.set(Math.sin(a) * 2.9, 1.65, Math.cos(a) * 2.9); g.rotation.y = a; draaimolen.add(g); draaimolen.paarden.push(g);
  }
  draaimolen.position.set(x, .05, z); scene.add(draaimolen);
  gloedPlekken.push([new V3(x, 0, z), 9, -1]); raakvlak('draaimolen', 1, 5.6, 1, x, 0, z).geometry = new THREE.CylinderGeometry(4, 4.4, 5.6, 14);
}

/* ---------- Standerdmolen op de heuvel ---------- */
const wieken = new THREE.Group();
{
  const [mx, mz] = MOLEN, my = hoogte(mx, mz) - .3, ry = .55, b = dorp;
  b.met(mx, my, mz, ry, () => {
    for (const s of [0, Math.PI / 2]) b.doos(5.4, .4, .5, 0, .2, 0, '#5b3a2a', { ry: s });
    for (let i = 0; i < 4; i++) b.met(0, 0, 0, i * Math.PI / 2, () => b.doos(.32, 3.4, .32, 1.25, .1, 0, '#6b4630', { rz: .7 }));
    b.cil(.4, .45, 3.4, 0, .3, 0, '#5b3a2a', 10);
    b.doos(3.8, 5.4, 4.6, 0, 3, 0, '#8d5a44', { voet: .95 }); for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) b.doos(.06, 5.4, .04, i * .42, 3, s * 2.32, '#6b4132');
    b.vorm([[-1.9, 8.4], [1.9, 8.4], [0, 10.6]], 4.6, '#8d5a44', -2.3); dak(b, 3.8, 4.6, 8.4, 2.2, '#4d4450', .35, .2);
    raam(b, .9, 4.2, 2.32, .7, .9); raam(b, -.9, 4.2, 2.32, .7, .9); for (const s of [1, -1]) b.met(0, 0, 0, s * Math.PI / 2, () => raam(b, 0, 5, 1.92, .8, 1));
    b.cil(.22, .22, 1.4, 0, 7.6, 2.8, '#3e2a24', 8, { rx: Math.PI / 2 });
    wieken.position.copy(b.punt(0, 8.3, 3.4)); wieken.rotation.y = ry;
  });
  const w = new Bouw(), wl = []; w.bol(.35, 0, 0, 0, '#3e2a24');
  for (let i = 0; i < 4; i++) w.met(0, 0, 0, 0, () => {
    w.doos(.2, 7.2, .16, 0, 0, 0, '#5b3a2a'); for (let j = 0; j < 9; j++) w.doos(1.5, .08, .07, .6, 1.5 + j * .68, .05, '#7a5440'); for (const x of [.55, 1.3]) w.doos(.07, 5.6, .07, x, 1.4, .05, '#7a5440');
    w.doos(1.1, 5.3, .03, .68, 1.5, 0, '#e9dccb'); for (let j = 1; j < 14; j++) wl.push({ p: w.punt(0, j * .54, .16), k: '#ffd58a' });
  }, 0, i * Math.PI / 2);
  w.klaar(wieken, false); lampjes(wl, wieken, .19); scene.add(wieken);
  raakvlak('molen', 9, 15, 9, mx, my, mz);
}

/* ---------- Spoor en trein ---------- */
const trein = { hoek: .6, snelheid: .085, delen: [] };
{
  const n = 190, dw = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, .12, .42), new THREE.MeshStandardMaterial({ color: '#6b4c3c', roughness: 1 }), n), o = new THREE.Object3D();
  // dwarsliggers: de lange kant wijst naar het middelpunt van het dorp
  for (let i = 0; i < n; i++) { const a = i / n * TAU; o.position.set(Math.sin(a) * SPOOR, .06, Math.cos(a) * SPOOR); o.rotation.y = a - Math.PI / 2; o.updateMatrix(); dw.setMatrixAt(i, o.matrix); }
  dw.receiveShadow = true; scene.add(dw);
  for (const r of [SPOOR - .7, SPOOR + .7]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .07, 5, 200).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8d93a3', roughness: .35, metalness: .7 })); m.position.y = .17; scene.add(m); }
  const wiel = (b, x, r, k = '#2a2a34') => { for (const s of [-1, 1]) { b.cil(r, r, .14, x, r + .16 - .07, s * .74, k, 16, { rx: Math.PI / 2 }); b.cil(r * .45, r * .45, .18, x, r + .16 - .09, s * .76, KERSTROOD, 10, { rx: Math.PI / 2 }); } };
  // Bewegende delen staan niet in de vaste schaduwkaart; de trein krijgt een eigen zachte schaduw
  const wagenSchaduw = new THREE.MeshBasicMaterial({ color: '#23234a', transparent: true, opacity: .32, depthWrite: false });
  const deel = (fn, lengte) => { const b = new Bouw(), g = new THREE.Group(); fn(b, g); b.klaar(g, false); const v = new THREE.Mesh(new THREE.PlaneGeometry(lengte + .2, 2.1).rotateX(-Math.PI / 2), wagenSchaduw); v.position.y = .14; g.add(v); scene.add(g); const vorig = trein.delen.at(-1); trein.delen.push({ g, achter: vorig ? vorig.achter + (vorig.lengte + lengte) / 2 + .35 : 0, lengte }); };
  const gr = '#1f5a45';
  deel((b, g) => { // locomotief, neus naar +x
    b.doos(4.6, .3, 1.5, 0, .75, 0, '#2a2a34'); b.cil(.68, .68, 2.7, .75, .35, 0, gr, 20, { rz: Math.PI / 2 }); b.cil(.7, .7, .3, 2.15, 1.55, 0, '#2a2a34', 20, { rz: Math.PI / 2 });
    for (const x of [0, .9, 1.7]) b.cil(.7, .7, .08, x, 1.66, 0, GOUD, 20, { rz: Math.PI / 2 });
    b.doos(1.5, 1.9, 1.7, -1.45, 1, 0, gr); b.doos(1.9, .14, 2, -1.45, 2.9, 0, KERSTROOD); b.sneeuw(1.8, .24, 1.9, -1.45, 3, 0);
    for (const s of [-1, 1]) b.doos(.8, .7, .06, -1.45, 1.95, s * .86, '#ffc97c', {}, 'licht');
    b.cil(.3, .2, .9, 1.65, 2.3, 0, '#2a2a34', 14); b.cil(.34, .34, .12, 1.65, 3.12, 0, GOUD, 14); b.bol(.28, .55, 2.4, 0, GOUD);
    b.cil(.2, .2, .2, 2.4, 2.05, 0, GOUD, 14, { rz: Math.PI / 2 }); b.cil(.15, .15, .05, 2.53, 2.12, 0, '#fff0c0', 14, { rz: Math.PI / 2 }, 'licht');
    b.geo(new THREE.TorusGeometry(.4, .1, 6, 16), DENGROEN, 2.33, 1.62, 0, { ry: Math.PI / 2 }); b.doos(.5, .5, 1.5, 2.5, .2, 0, KERSTROOD, { rz: .5 });
    wiel(b, -1.5, .5); wiel(b, -.3, .5); wiel(b, .8, .34); wiel(b, 1.7, .34);
  }, 5);
  deel(b => { b.doos(2.3, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(2.2, 1, 1.5, 0, .9, 0, gr); for (let i = 0; i < 12; i++) b.bol(.28, rnd(-.8, .8), 1.95, rnd(-.45, .45), '#24222c'); wiel(b, -.65, .32); wiel(b, .65, .32); }, 2.4);
  deel(b => { // wagon met pakjes
    b.doos(3.5, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(3.4, .8, 1.6, 0, .9, 0, KERSTROOD); b.doos(3.5, .12, 1.7, 0, 1.65, 0, GOUD); wiel(b, -1.1, .32); wiel(b, 1.1, .32);
    for (let i = 0; i < 9; i++) { const s = rnd(.5, .8), x = -1.3 + (i % 5) * .65, y = i < 5 ? 1.5 : 2.05, k = kies(['#2f7d57', '#e0a63c', '#3f77ad', '#f0e6da', '#8f3f7a']); b.doos(s, s, s, x + (i > 4 ? .3 : 0), y, rnd(-.3, .3), k, { ry: rnd(1) }); }
  }, 3.6);
  deel(b => { // wagon met dennenbomen
    b.doos(3.5, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(3.4, .35, 1.6, 0, .9, 0, '#8a5a38'); wiel(b, -1.1, .32); wiel(b, 1.1, .32);
    for (const x of [-1.1, 0, 1.1]) { for (let i = 0; i < 3; i++) { b.geo(new THREE.ConeGeometry(.62 - i * .15, .8, 9), DENGROEN, x, 1.6 + i * .45, 0); b.geo(new THREE.ConeGeometry(.42 - i * .1, .5, 9), WIT, x, 1.8 + i * .45, 0); } }
  }, 3.6);
  deel(b => { // reizigerswagon
    b.doos(4, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(3.9, 1.7, 1.65, 0, .92, 0, KERSTROOD); b.doos(3.94, .35, 1.69, 0, 1.05, 0, '#f3e6d2'); b.doos(4.2, .14, 1.95, 0, 2.62, 0, '#2a2a34'); b.sneeuw(4.1, .28, 1.85, 0, 2.72, 0); wiel(b, -1.3, .32); wiel(b, 1.3, .32);
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) b.doos(.52, .72, .05, i * .72, 1.65, s * .84, '#ffc97c', {}, 'licht');
  }, 4.2);
  // overweg
  for (const s of [-1, 1]) dorp.met(s * 2.8, 0, SPOOR + (s < 0 ? -1.75 : 2.2), 0, () => { dorp.cil(.08, .1, 2.6, 0, 0, 0, '#f6ece0', 8); for (const r of [.8, -.8]) dorp.doos(1.3, .17, .06, 0, 2.3, .1, r > 0 ? KERSTROOD : '#f6ece0', { rz: r }); });
}
function zetTrein() { // ook tijdens het feest blijft de trein gewoon op de rails
  for (const d of trein.delen) {
    const a = trein.hoek - d.achter / SPOOR;
    d.g.position.set(Math.sin(a) * SPOOR, 0, Math.cos(a) * SPOOR); d.g.rotation.y = a;
  }
}

/* ---------- Vliegroute van de slee: vertrek vooraan in het dorp aan de toegangsweg, twee ronden, landen op dezelfde plek ---------- */
const VLUCHT = { start: -14, R: 34, punten: [], L: 0, VAN: -6, TOT: 742, STAP: .25, S: 1.25 };
{ // d = afgelegde hoek in graden. De baan ligt net binnen het spoor; bij de landing zwenkt ze ruim om de vijver heen
  const helling = (x, m, s) => x <= 0 ? 0 : x < s ? m * x * x / (2 * s) : m * (x - s / 2), top = y => y - Math.max(8 - Math.abs(y - 20.5), 0) ** 2 / 32 + Math.min(0, 20.5 - y);
  const plek = d => {
    const a = (VLUCHT.start + d) * Math.PI / 180, r = 34 - glad(35, 110, d) * (1 - glad(610, 668, d)) + 1.45 * glad(640, 680, d) * (1 - glad(700, 718, d)) + .8 * glad(22, 38, d) * (1 - glad(58, 92, d));
    const y = Math.min(top(helling((d - 21.5) * .593, .46, 10)), top(helling((719 - d) * .605, .58, 5))), op = klem(y / 20.5, 0, 1);
    const x = Math.sin(a) * r, z = Math.cos(a) * r; return { p: new V3(x, hoogte(x, z) * (1 - op) + y + Math.sin(d / 720 * TAU * 5) * 2.2 * glad(.93, 1, op), z), op, d };
  };
  let vorig = null, l = 0;
  for (let d = VLUCHT.VAN; d <= VLUCHT.TOT; d += VLUCHT.STAP) { const q = plek(d); if (vorig) l += q.p.distanceTo(vorig.p); q.l = l; VLUCHT.punten.push(q); vorig = q; }
  const nul = VLUCHT.punten[-VLUCHT.VAN / VLUCHT.STAP].l; VLUCHT.punten.forEach(q => { q.l -= nul; }); VLUCHT.L = VLUCHT.punten[(720 - VLUCHT.VAN) / VLUCHT.STAP].l;
}
function opRoute(l, uit) { // l = afstand vanaf de start, geeft de hoogtefactor terug
  const P = VLUCHT.punten; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].l <= l) a = m; else b = m; }
  const u = klem((l - P[a].l) / (P[b].l - P[a].l), 0, 1); uit.lerpVectors(P[a].p, P[b].p, u); return meng(P[a].op, P[b].op, u);
}
// Staat een boom met top y te dicht bij de route?
const opVliegroute = (x, z, straal, top) => VLUCHT.punten.some((q, i) => i % 4 === 0 && q.p.y - 1.6 < top && Math.hypot(q.p.x - x, q.p.z - z) < straal + 3.4);

/* ---------- Dennenbos ---------- */
// x, z, grootte en kleur van de lichtjes
const SIER = [[-28.5, 19.5, .8, 'warm'], [-32.5, 5.5, .9, 'bont'], [9.4, 28.9, .7, 'warm'], [21.2, 22.6, .7, 'ijs'], [27.5, 20, .75, 'bont'], [32.5, 4.5, .9, 'warm'], [11, -30.5, 1.1, 'rood'], [15.5, -28, .9, 'ijs'], [-10.5, -31, 1.1, 'warm'], [-15, -28.5, .9, 'bont'], [8.5, -22.5, .8, 'warm'], [-8.5, -22.5, .8, 'ijs'],
  ...[[62, 'warm'], [82, 'rood'], [102, 'bont'], [122, 'warm'], [142, 'ijs'], [162, 'warm'], [198, 'bont'], [242, 'warm'], [262, 'ijs'], [282, 'rood'], [302, 'warm']].map(([g, kl]) => [Math.sin(g * Math.PI / 180) * 43, Math.cos(g * Math.PI / 180) * 43, 1.15, kl])];
const SIERKLEUR = { warm: ['#ffd58a'], bont: BONT, ijs: ['#8fd0ff', '#f2f9ff'], rood: ['#ff4a4a', '#fff1dc'] };
{
  const b = new Bouw(), c = new Bouw(), lijst = [];
  b.cil(.16, .24, 1, 0, 0, 0, '#4d3428', 6);
  for (let i = 0; i < 4; i++) { b.geo(new THREE.ConeGeometry(1.55 - i * .34, 1.9 - i * .15, 9), ['#1e4b3a', '#23553f', '#295f46', '#2f6a4d'][i], 0, 1.5 + i * 1, 0, { ry: i }); b.geo(new THREE.ConeGeometry(1.17 - i * .27, 1.35 - i * .12, 9), WIT, 0, 1.86 + i * 1, 0, { ry: i + .3 }); }
  c.cil(.14, .2, .9, 0, 0, 0, '#4d3428', 6);
  for (let i = 0; i < 3; i++) { c.geo(new THREE.ConeGeometry(1.15 - i * .28, 2, 8), ['#1b4a44', '#21574c', '#286455'][i], 0, 1.6 + i * 1.25, 0, { ry: i }); c.geo(new THREE.ConeGeometry(.8 - i * .2, 1.35, 8), WIT, 0, 2.05 + i * 1.25, 0, { ry: i }); }
  let pog = 0;
  while (lijst.length < 620 && pog++ < 9000) {
    const a = rnd(TAU), r = 42.5 + rnd(1) ** 1.35 * 95, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.abs(x) < 5 && z > 0 || Math.hypot(x - MOLEN[0], z - MOLEN[1]) < 12) continue;
    if (z > 15 && r < 80 && x > -20) continue; // vrij zicht vanaf de camera
    if (Math.sin(x * .09 + 2) * Math.cos(z * .08) + rnd(-.6, .9) < (z > 10 ? .45 : -.1)) continue;
    lijst.push([x, z, rnd(.75, 1.75)]);
  }
  // Versierde bomen: binnen het spoor, en een krans net erbuiten. Ze blijven ruim van het spoor (straal 38) af
  for (const [x, z, sch, kl] of SIER) lijst.push([x, z, sch, kl]);
  for (let i = lijst.length - 1; i >= 0; i--) { const [x, z, sch, kl] = lijst[i], r = Math.hypot(x, z); if (!kl && (Math.abs(r - SPOOR) < 2.2 + sch * 1.6 || opVliegroute(x, z, 1.6 * sch, hoogte(x, z) + 7 * sch) || SIER.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4))) lijst.splice(i, 1); }
  lampjes(SIER.flatMap(([x, z, sch, kl]) => { // slinger van beneden naar boven, met een ster in de top
    const uit = [], n = 40, basis = hoogte(x, z) - .1, spil = [x, z, -sch];
    for (let i = 0; i < n; i++) { const t = i / n, y = .75 + t * 4.1, r = (1.62 * (1 - t) ** .9 + .06), a = i * .78; uit.push({ p: new V3(x + Math.sin(a) * r * sch, basis + y * sch, z + Math.cos(a) * r * sch), k: SIERKLEUR[kl][i % SIERKLEUR[kl].length], s: spil }); }
    return uit;
  }), scene, .13);
  lampjes(SIER.map(([x, z, sch]) => ({ p: new V3(x, hoogte(x, z) - .1 + 5.35 * sch, z), k: '#ffc94d', s: [x, z, -sch] })), scene, .34, 1, .06);
  const o = new THREE.Object3D(), kl = new THREE.Color();
  [b, c].forEach((bw, s) => {
    const deel = lijst.filter((q, i) => q[3] ? s === 0 : i % 2 === s), g = mergeGeometries(bw.vast), m = new THREE.InstancedMesh(g, woudMat, deel.length);
    deel.forEach(([x, z, sch, sier], i) => { const lang = rnd(.9, 1.25), draai = rnd(TAU); o.position.set(x, hoogte(x, z) - .1, z); o.scale.set(sch, sier ? sch : sch * lang, sch); o.rotation.y = sier ? 0 : draai; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, kl.setScalar(rnd(.82, 1))); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  });
}
const dorpDelen = dorp.klaar(scene);
lampjes(gloedPlekken.filter(g => g[1] === 4.6).map(([p]) => ({ p: new V3(p.x, 3.6, p.z), k: '#c9762f' })), scene, .75, 0, .2);
lampjes(lampLijst, scene, .15);

/* ---------- Houdingen: heupen, knieën, schouders, ellebogen en hoofd ---------- */
// Eén herbruikbaar houdingsobject. Hoeken in radialen, negatief = naar voren
const H = {};
function rust() {
  H.x = H.z = H.y = H.ry = H.lx = H.lz = 0; H.hx = H.hy = H.hz = 0; H.romp = 0;
  H.b = [[0, .04, .03], [0, .04, .03]]; // been: heup, knie, spreiding (links, rechts)
  H.a = [[0, .16, -.25], [0, .16, -.25]]; // arm: zwaai, spreiding, elleboog
}
function stap(f, kracht = 1) { // f = fase in de pas, gekoppeld aan de afgelegde weg
  for (const k of [0, 1]) {
    const p = f + k * Math.PI;
    H.b[k][0] = -Math.sin(p) * .56 * kracht; H.b[k][1] = .06 + Math.max(0, Math.cos(p)) * .85 * kracht;
    H.a[k][0] = Math.sin(p) * .5 * kracht; H.a[k][2] = -.3 - Math.max(0, -Math.sin(p)) * .35 * kracht;
  }
  H.y += Math.abs(Math.cos(f)) * .045 * kracht; H.lz += Math.sin(f) * .035 * kracht; H.romp += Math.sin(f) * .1 * kracht; H.lx += .05 * kracht;
}
function zwaai(t, k = 1, w = 1) { H.a[k] = [meng(H.a[k][0], -.25, w), meng(H.a[k][1], 2.45 + Math.sin(t * 9) * .28, w), meng(H.a[k][2], -.35 - Math.sin(t * 9) * .2, w)]; H.hz += .08 * w; }
function dans(slag, stijl, w) { // vier danspassen, op de maat van de muziek
  const s = slag * Math.PI, op = Math.abs(Math.sin(s)); H.y += op * .2 * w; H.lz += Math.sin(s) * .16 * w; H.hz -= Math.sin(s) * .18 * w; H.romp += Math.sin(s) * .35 * w;
  for (const k of [0, 1]) {
    const q = k ? 1 : -1, z = Math.sin(s + (stijl % 2 ? k * Math.PI : 0));
    const arm = [[-.3, 2.5 + z * .35, -.3], [-1.5 + z * .6, .3, -.9], [-.6, 1.5 + z * .5, -.8 - z * .4], [-2.4 + z * .5, .35, -.4]][stijl % 4];
    for (let i = 0; i < 3; i++) H.a[k][i] = meng(H.a[k][i], arm[i], w);
    H.b[k][0] = meng(H.b[k][0], -Math.max(0, Math.sin(s) * q) * .8, w); H.b[k][1] = meng(H.b[k][1], Math.max(0, Math.sin(s) * q) * 1.1, w); H.b[k][2] = meng(H.b[k][2], .1, w);
  }
}

/* ---------- Dorpelingen ---------- */
const mensen = [], figuur = {}, HEUP = .62, SCHOUDER = 1.13;
{
  const jas = new Bouw(), kop = new Bouw(), muts = new Bouw(), arm = new Bouw(), pols = new Bouw(), dij = new Bouw(), scheen = new Bouw();
  jas.cil(.16, .24, .34, 0, .88, 0, '#fff', 12); jas.cil(.24, .33, .42, 0, .48, 0, '#fff', 12); jas.cil(.335, .335, .05, 0, .47, 0, '#d9d4cc', 12); jas.bol(.165, 0, 1.2, 0, '#fff', { schaal: [1.1, .55, 1] });
  for (const y of [.66, .84, 1.02]) jas.bol(.025, 0, y, .31 - (y - .5) * .2, '#fbe7b2');
  // hoofd: draaipunt in de nek
  kop.bol(.2, 0, .2, 0, '#f0bf9d'); kop.bol(.035, 0, .18, .2, '#e39a80'); for (const s of [-1, 1]) { kop.bol(.026, s * .075, .235, .182, '#2a1f28'); kop.bol(.04, s * .11, .15, .155, '#ea9a86', { schaal: [1, .7, .5] }); }
  muts.geo(new THREE.SphereGeometry(.215, 12, 7, 0, TAU, 0, Math.PI / 2), '#fff', 0, .25, -.01); muts.cil(.02, .19, .26, 0, .4, -.02, '#fff', 10); muts.bol(.075, 0, .67, -.02, '#fff'); muts.geo(new THREE.TorusGeometry(.205, .04, 6, 14), '#fff', 0, .27, 0, { rx: Math.PI / 2 });
  muts.geo(new THREE.TorusGeometry(.17, .07, 6, 14), '#fff', 0, .02, 0, { rx: Math.PI / 2 }); muts.doos(.1, .34, .05, .1, -.34, .2, '#fff', { rx: -.12 });
  arm.geo(new THREE.CapsuleGeometry(.075, .2, 3, 8), '#fff', 0, -.13, 0);
  pols.geo(new THREE.CapsuleGeometry(.065, .16, 3, 8), '#fff', 0, -.11, 0); pols.bol(.08, 0, -.27, 0, '#4a3a4a');
  dij.geo(new THREE.CapsuleGeometry(.09, .2, 3, 8), '#34304a', 0, -.14, 0);
  scheen.geo(new THREE.CapsuleGeometry(.075, .16, 3, 8), '#34304a', 0, -.13, 0); scheen.doos(.15, .14, .27, 0, -.33, .045, '#5a3a2c'); 
  const zet = m => mensen.push({ s: rnd(.92, 1.08), f: rnd(20), stijl: mensen.length, actie: null, ...m });
  const typen = ['praat', 'drink', 'koud', 'kijk'];
  let nr = 0;
  for (const a of [52, 88, 124, -52, -88, -124]) for (let i = 0; i < 3; i++) { const h = (a + (i - 1) * 6.8 + rnd(-1, 1)) * Math.PI / 180, r = rnd(6.3, 7), kind = i === 1 && a > 0; zet({ soort: kind ? 'kind' : typen[nr++ % 4], x: Math.sin(h) * r, z: Math.cos(h) * r, ry: h + rnd(-.3, .3), ...(kind ? { s: .68 } : {}) }); }
  for (const a of [52, 88, 124, -52, -88, -124]) { const h = a * Math.PI / 180; zet({ soort: 'verkoop', x: Math.sin(h) * 9.75, z: Math.cos(h) * 9.75, ry: h + Math.PI }); }
  // schaatsers rijden in banen, allemaal in dezelfde richting
  [[1.2, 1], [2.9, 2], [4.4, 3], [5.9, 4]].forEach(([r, n], b) => { for (let i = 0; i < n; i++) zet({ soort: 'schaats', r, f: i / n * TAU + b * .8, v: (1.5 + b * .22) / r, ...(b === 1 && i === 1 || b === 3 && i === 2 ? { s: .7 } : {}) }); });
  [[-1.1, 13, -1.1, 30], [1.1, 30, 1.1, 12.5], [.2, 29, .4, 14], [-5.8, -10.6, -1.6, -13.6], [2, 21.6, 9.3, 22.8], [0, -9.5, .5, -13.5], [-13, 12, -8.5, 8], [15, 3, 11, 2], [-14.5, 3, -11.3, 2.2]].forEach(([x1, z1, x2, z2], i) => zet({ soort: 'loopt', x1, z1, x2, z2, L: Math.hypot(x2 - x1, z2 - z1), kop: Math.atan2(x2 - x1, z2 - z1), v: i === 2 ? 1.25 : rnd(.75, 1.05), pauze: rnd(2.5, 5), ...(i === 2 ? { s: .7 } : {}) }));
  for (let i = 0; i < 4; i++) zet({ soort: i % 2 ? 'kind' : 'praat', x: 7.8 + rnd(-.4, .4) + (i > 1 ? 3 : 0), z: 21.2 + i * 1.1 - (i > 1 ? 4 : 0), ry: Math.PI / 2 - (i > 1 ? 1.2 : 0), ...(i % 2 ? { s: .66 } : {}) });
  const maak = (b, n = 1) => { const m = new THREE.InstancedMesh(mergeGeometries(b.vast), popMat, mensen.length * n); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m; };
  Object.assign(figuur, { jas: maak(jas), kop: maak(kop), muts: maak(muts), arm: maak(arm, 2), pols: maak(pols, 2), dij: maak(dij, 2), scheen: maak(scheen, 2) });
  figuur.vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.42, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b2b55', transparent: true, opacity: .28, depthWrite: false }), mensen.length); figuur.vlek.frustumCulled = false; scene.add(figuur.vlek);
  const c = new THREE.Color();
  mensen.forEach((_, i) => {
    figuur.jas.setColorAt(i, c.set(['#b3202f', '#2d5f8c', '#2f7d57', '#8a4b7d', '#d08a2e', '#3c3f63', '#a8553a'][i * 3 % 7])); for (const k of [0, 1]) { figuur.arm.setColorAt(i * 2 + k, c); figuur.pols.setColorAt(i * 2 + k, c); }
    figuur.muts.setColorAt(i, c.set(['#f2efe8', '#d8263a', '#f0b63c', '#3f8f86', '#e88a9a'][i * 2 % 5]));
  });
}
const mB = new THREE.Matrix4(), mD = new THREE.Matrix4(), mO = new THREE.Matrix4(), qH = new THREE.Quaternion(), eH = new THREE.Euler(), vH = new V3(), sH = new V3(), een = new V3(1, 1, 1);
const maakM = (uit, x, y, z, rx, ry, rz, s) => uit.compose(vH.set(x, y, z), qH.setFromEuler(eH.set(rx, ry, rz, 'YXZ')), s ? sH.setScalar(s) : een);
const demp = (t, a, b, c, d) => glad(a, b, t) * (1 - glad(c, d, t)); // op- en afbouw

function leefHouding(m, i, t) {
  rust(); H.x = m.x; H.z = m.z; H.ry = m.ry; const f = m.f, w = uDans.value;
  H.y = Math.sin(t * 1.7 + f) * .006;
  if (m.soort === 'loopt') {
    const tw = m.L / m.v, c = 2 * (tw + m.pauze), u = (t + f * 3) % c, terug = u >= c / 2, v = terug ? u - c / 2 : u, x = klem(v / tw, 0, 1), e = meng(x, glad(0, 1, x), .45), weg = e * m.L;
    const d = terug ? 1 - e : e; H.x = meng(m.x1, m.x2, d); H.z = meng(m.z1, m.z2, d);
    H.ry = m.kop + (terug ? Math.PI : 0); const loopt = Math.min(glad(0, .06, x), 1 - glad(.94, 1, x));
    stap(weg / (1.18 * m.s) * TAU, loopt);
    if (v > tw) { const p = v - tw, P = m.pauze; H.ry += Math.PI * glad(P - 1.1, P, p); const k = demp(p, .2, .6, P - 1.6, P - 1.2); if (i % 2) zwaai(t, 1, k); else { H.hy += Math.sin(p * 2.2) * .7 * k; H.lz += Math.sin(p * 1.5) * .05 * k; } if (p > P - 1.1) stap(p * 9, .35 * (1 - glad(P - .2, P, p))); }
    else H.hy = Math.sin(t * .6 + f) * .35;
  } else if (m.soort === 'schaats') {
    const ph = t * 2.5 + f * 3, s = Math.sin(ph), a = m.f + t * m.v + Math.sin(ph * 2) * .02, r = m.r + s * .16;
    H.x = VIJVER.x + Math.sin(a) * r; H.z = VIJVER.z + Math.cos(a) * r; H.ry = a + Math.PI / 2 + s * .22; H.y = .07 - Math.abs(s) * .03;
    H.lx = .3; H.lz = -.1 + s * .1; H.hx = -.22; H.hy = -.15;
    for (const k of [0, 1]) { const duw = Math.max(0, k ? s : -s); H.b[k] = [-.3 + duw * .95, .55 - duw * .4, .05 + duw * .55]; H.a[k] = [(k ? -s : s) * .75 + .15, .35, -.45]; }
    let pir = m.pir !== undefined ? demp(t - m.pir, 0, .5, 2.6, 3.1) : 0, draai = m.pir !== undefined ? glad(0, 3.1, t - m.pir) * TAU * 4 : 0;
    if (m.pir === undefined || t - m.pir > 3.2) { m.pir = undefined; const q = (t + m.f * 7) % 17; if (q < 3.1 && i % 3 === 0) { pir = demp(q, 0, .5, 2.6, 3.1); draai = glad(0, 3.1, q) * TAU * 4; } }
    if (pir > 0) { H.ry += draai; H.lx *= 1 - pir; H.lz *= 1 - pir; H.hx *= 1 - pir; for (const k of [0, 1]) { H.a[k] = [meng(H.a[k][0], -.3, pir), meng(H.a[k][1], 2.75, pir), meng(H.a[k][2], -.5, pir)]; } H.b[0] = [meng(H.b[0][0], -.7, pir), meng(H.b[0][1], 1.5, pir), .05]; H.b[1] = [meng(H.b[1][0], 0, pir), meng(H.b[1][1], .02, pir), .02]; }
  } else {
    // gewicht verplaatsen van het ene been naar het andere
    const g = Math.sin(t * .55 + f); H.lz = g * .045; H.b[0][1] += Math.max(0, g) * .22; H.b[0][0] -= Math.max(0, g) * .1; H.b[1][1] += Math.max(0, -g) * .22; H.b[1][0] -= Math.max(0, -g) * .1;
    H.hy = Math.sin(t * .43 + f * 2) * .4 + Math.sin(t * 1.1 + f) * .12; H.hx = Math.sin(t * .8 + f) * .06;
    if (m.soort === 'praat' || m.soort === 'verkoop') { const p = .5 + .5 * Math.sin(t * .5 + f); H.a[1] = [-.75 * p + Math.sin(t * 3.1 + f) * .22 * p, .25, -1 * p - .25 + Math.sin(t * 4.3) * .2 * p]; H.a[0] = [-.5 * (1 - p), .22, -.9 * (1 - p) - .2 + Math.sin(t * 3.7 + f) * .2]; H.hx += Math.max(0, Math.sin(t * 2.6 + f)) * .12; if (m.soort === 'verkoop') { H.a[0][0] -= .5; H.lx = .06; } }
    else if (m.soort === 'drink') { const p = demp((t + f) % 6, 1, 1.9, 3.1, 3.9); H.a[1] = [-.65 - p * .75, .1, -1.35 - p * .75]; H.hx -= p * .2; H.hy *= 1 - p; }
    else if (m.soort === 'koud') { const p = demp((t + f) % 8, .5, 1, 5, 5.6), q = Math.sin(t * 11) * .16; H.a[0] = [-.9 * p + q * p, .02 + .1 * (1 - p), -1.25 * p - .2]; H.a[1] = [-.9 * p - q * p, .02 + .1 * (1 - p), -1.25 * p - .2]; H.b[0][0] -= Math.max(0, Math.sin(t * 6)) * .45 * p; H.b[0][1] += Math.max(0, Math.sin(t * 6)) * .7 * p; H.b[1][0] -= Math.max(0, -Math.sin(t * 6)) * .45 * p; H.b[1][1] += Math.max(0, -Math.sin(t * 6)) * .7 * p; }
    else if (m.soort === 'kijk') { const p = demp((t + f) % 9, .5, 1.4, 6, 7); H.ry += Math.PI * p; H.hx -= .42 * p; H.a[1] = [-1.9 * p, .3, -.25]; }
    else if (m.soort === 'kind') { const q = (t + f) % 5, p = q < 2.4 ? 1 : 0, s = Math.abs(Math.sin(q * Math.PI / .6)); H.y += s * .3 * p; for (const k of [0, 1]) { H.a[k] = [-.3 * p, .16 + 2.3 * s * p, -.3]; H.b[k][1] += (1 - s) * .35 * p; H.b[k][0] -= (1 - s) * .18 * p; } }
  }
  if (w > .01) dans(uSlag.value + (m.soort === 'loopt' || m.soort === 'schaats' ? .5 : 0), m.stijl, m.soort === 'loopt' || m.soort === 'schaats' ? w * .55 : w);
  if (m.actie) { // reactie op een tik of een sneeuwbal
    const q = t - m.actie.t; if (q > 3) m.actie = null;
    else if (m.actie.soort === 'groet') { const p = demp(q, 0, .3, 2.4, 3); H.ry = meng(H.ry, H.ry + Math.atan2(Math.sin(m.actie.ry - H.ry), Math.cos(m.actie.ry - H.ry)), p); H.hy *= 1 - p; zwaai(t, 1, p); H.y += Math.abs(Math.sin(q * 7)) * .22 * p; }
    else { const p = demp(q, 0, .28, 1.7, 2.6); H.lx = meng(H.lx, -1.45, p); H.y += .12 * p; H.b[0] = [meng(H.b[0][0], -.7 + Math.sin(q * 16) * .3, p), .5 * p, .2]; H.b[1] = [meng(H.b[1][0], -.7 - Math.sin(q * 16) * .3, p), .5 * p, .2]; for (const k of [0, 1]) H.a[k] = [-.4 * p, .3 + 1.5 * p, -.2]; }
  }
}
function zetMensen(t) {
  mensen.forEach((m, i) => {
    leefHouding(m, i, t); m.px = H.x; m.pz = H.z;
    maakM(mB, H.x, H.y + .04, H.z, H.lx, H.ry, H.lz, m.s);
    const lid = (mesh, n, ouder, x, y, z, rx, ry, rz) => { maakM(mD, x, y, z, rx, ry, rz).premultiply(ouder); mesh.setMatrixAt(n, mD); return mD; };
    lid(figuur.jas, i, mB, 0, 0, 0, 0, H.romp, 0);
    lid(figuur.kop, i, mB, 0, 1.24, 0, H.hx - H.lx * .4, H.hy, H.hz); figuur.muts.setMatrixAt(i, mD);
    for (const k of [0, 1]) {
      const q = k ? 1 : -1, b = H.b[k], a = H.a[k];
      mO.copy(lid(figuur.dij, i * 2 + k, mB, q * .1, HEUP, 0, b[0], 0, q * b[2])); lid(figuur.scheen, i * 2 + k, mO, 0, -.27, 0, b[1], 0, 0);
      mO.copy(lid(figuur.arm, i * 2 + k, mB, q * .2, SCHOUDER, 0, a[0], H.romp, q * a[1])); lid(figuur.pols, i * 2 + k, mO, 0, -.27, 0, a[2], 0, 0);
    }
    maakM(mD, H.x, .1, H.z, 0, 0, 0, m.s * (1 - klem(H.y, 0, .6) * .6)); figuur.vlek.setMatrixAt(i, mD);
  });
  for (const k in figuur) figuur[k].instanceMatrix.needsUpdate = true;
}

/* ---------- Kerstman en kerstvrouw op hun podium ---------- */
const PODIUM = { x: -6.3, z: 17.1, y: .32 };
const paar = {};
{
  const b = new Bouw(), g = new THREE.Group(), l = [];
  b.cil(2.5, 2.7, .28, 0, 0, 0, '#7a4e32', 28); b.cil(2.45, 2.45, .05, 0, .27, 0, KERSTROOD, 28); b.cil(2.72, 2.72, .1, 0, 0, 0, WIT, 28);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { // zuurstokken
    const u = i / 11, k = i % 2 ? '#f6ece0' : KERSTROOD, a = klem((u - .6) / .4, 0, 1) * Math.PI, x = s * (2.35 - (1 - Math.cos(a)) * .3), y = u < .6 ? .3 + u * 1.95 : 1.47 + Math.sin(a) * .32; // laag genoeg om vrij te zwaaien
    b.cil(.1, .1, .26, x, y, -1.1, k, 10, { rz: s * a });
  }
  b.bol(.62, -1.75, .75, -1, '#8a5a38', { schaal: [1, 1.1, 1] }); b.cil(.2, .34, .3, -1.75, 1.2, -1, '#8a5a38', 10); // zak
  for (const [x, y, z, w, k] of [[-1.55, 1.32, -.9, .32, '#3f77ad'], [-1.95, 1.3, -.95, .3, '#e0a63c'], [1.85, .32, -.8, .6, '#2f7d57'], [1.95, .92, -.85, .36, '#c22b3c'], [1.45, .32, -1.2, .45, '#8f3f7a']]) { b.doos(w, w, w, x, y, z, k, { ry: x }); b.doos(w * 1.03, w * 1.03, .07, x, y, z, '#fbe7b2', { ry: x }); }
  for (let i = 0; i < 30; i++) l.push({ p: new V3(Math.sin(i / 30 * TAU) * 2.68, .26, Math.cos(i / 30 * TAU) * 2.68), k: BONT[i % 5] });
  b.klaar(g, true, popMat); lampjes(l, g, .13); g.position.set(PODIUM.x, 0, PODIUM.z); g.rotation.y = .32; scene.add(g); paar.podium = g;

  const huid = '#f0bf9d', bont = '#fbf7f2', rood = '#c3192b', haar = '#eceaea';
  const pop = vrouw => {
    const p = { a: [], b: [], anker: new THREE.Group(), wortel: new THREE.Group() }, deel = (ouder, x, y, z, fn) => { const o = new THREE.Group(), w = new Bouw(); fn(w); w.klaar(o, true, popMat); o.traverse(m => { m.castShadow = false; }); o.position.set(x, y, z); ouder.add(o); return o; };
    p.anker.add(p.wortel);
    p.romp = deel(p.wortel, 0, 0, 0, w => {
      if (vrouw) {
        w.cil(.24, .56, .74, 0, .18, 0, rood, 20); w.geo(new THREE.TorusGeometry(.55, .07, 8, 24), bont, 0, .2, 0, { rx: Math.PI / 2 }); w.cil(.2, .25, .34, 0, .88, 0, rood, 16); w.bol(.21, 0, 1.18, 0, rood, { schaal: [1.1, .5, 1] });
        w.geo(new THREE.CylinderGeometry(.262, .52, .6, 10, 1, true, -.62, 1.24), bont, 0, .57, .02); w.geo(new THREE.CylinderGeometry(.215, .262, .3, 8, 1, true, -.45, .9), bont, 0, 1.0, .02); // schort
        w.cil(.262, .262, .07, 0, .86, 0, '#8d1220', 16); w.geo(new THREE.TorusGeometry(.18, .055, 8, 18), bont, 0, 1.22, 0, { rx: Math.PI / 2 }); w.bol(.05, 0, 1.16, .2, GOUD);
      } else {
        w.bol(.45, 0, .84, .03, rood, { schaal: [1, .98, .98] }); w.cil(.24, .38, .4, 0, .92, 0, rood, 18); w.cil(.42, .47, .22, 0, .42, 0, rood, 18); w.geo(new THREE.TorusGeometry(.46, .075, 8, 24), bont, 0, .42, 0, { rx: Math.PI / 2 });
        w.cil(.458, .458, .11, 0, .74, .03, '#1d1a22', 24); w.doos(.2, .17, .05, 0, .71, .475, GOUD); w.doos(.11, .09, .06, 0, .75, .48, '#1d1a22'); w.geo(new THREE.CapsuleGeometry(.05, .3, 4, 8), bont, 0, 1.02, .37, { rx: -.42 }); w.geo(new THREE.TorusGeometry(.2, .07, 8, 18), bont, 0, 1.24, 0, { rx: Math.PI / 2 });
      }
    });
    p.kop = deel(p.wortel, 0, 1.27, 0, w => {
      w.bol(.23, 0, .22, 0, huid); w.bol(.05, 0, .2, .235, vrouw ? '#eba48c' : '#e0826c'); for (const s of [-1, 1]) { w.bol(.03, s * .085, .27, .205, '#2a1f28'); w.bol(.055, s * .135, .17, .17, '#ec8f80', { schaal: [1, .75, .5] }); w.geo(new THREE.CapsuleGeometry(.016, .06, 3, 6), haar, s * .09, .34, .2, { rz: Math.PI / 2 - s * .2 }); }
      if (vrouw) {
        w.geo(new THREE.SphereGeometry(.25, 16, 10, 0, TAU, 0, 1.75), haar, 0, .25, -.045, { rx: -.35 }); w.bol(.13, 0, .5, -.14, haar); for (const s of [-1, 1]) { w.geo(new THREE.TorusGeometry(.062, .011, 6, 18), GOUD, s * .085, .265, .225); w.bol(.05, s * .24, .1, .03, '#d8263a'); }
        w.doos(.06, .012, .012, 0, .265, .235, GOUD); w.geo(new THREE.TorusGeometry(.05, .014, 6, 12, Math.PI), '#b5303c', 0, .13, .2, { rz: Math.PI }); w.geo(new THREE.TorusGeometry(.235, .035, 8, 20), rood, 0, .36, -.03, { rx: Math.PI / 2 - .3 }); w.bol(.06, .2, .42, .06, DENGROEN); w.bol(.035, .22, .45, .1, '#e03040');
      } else {
        for (let i = 0; i < 9; i++) { const h = (i - 4) * .33; w.bol(.105, Math.sin(h) * .19, .07 - Math.cos(h) * .035, Math.cos(h) * .17, haar); }
        for (const s of [-1, 1]) w.geo(new THREE.CapsuleGeometry(.042, .1, 4, 8), '#fff', s * .075, .145, .235, { rz: Math.PI / 2 + s * .35 });
        w.geo(new THREE.TorusGeometry(.215, .06, 8, 22), bont, 0, .36, 0, { rx: Math.PI / 2 }); w.cil(.13, .22, .24, 0, .37, 0, rood, 16); w.cil(.05, .135, .24, .06, .57, -.01, rood, 12, { rz: -.55 }); w.bol(.08, .2, .72, -.01, bont);
      }
    });
    if (!vrouw) {
      p.mond = deel(p.kop, 0, .1, .247, w => { w.bol(.05, 0, 0, 0, '#7d1a24', { schaal: [1, .62, .5] }); });
      p.baard = deel(p.kop, 0, 0, 0, w => { for (let i = 0; i < 5; i++) w.bol(.1, (i - 2) * .08, -.05 - (2 - Math.abs(i - 2)) * .04, .27 - Math.abs(i - 2) * .035, haar); for (const s of [-1, 1]) w.bol(.085, s * .06, -.2, .31, haar); w.bol(.075, 0, -.29, .35, haar); });
    }
    if (vrouw) p.mond = deel(p.kop, 0, .098, .212, w => { w.bol(.045, 0, 0, 0, '#8f1f2b', { schaal: [1, .8, .45] }); });
    for (const k of [0, 1]) {
      const q = k ? 1 : -1, x = vrouw ? .24 : .32;
      p.a.push([deel(p.wortel, q * x, 1.14, 0, w => { w.geo(new THREE.CapsuleGeometry(.095, .2, 4, 10), rood, 0, -.13, 0); })]); p.a[k].push(deel(p.a[k][0], 0, -.29, 0, w => { w.geo(new THREE.CapsuleGeometry(.085, .12, 4, 10), rood, 0, -.09, 0); w.cil(.105, .105, .08, 0, -.25, 0, bont, 14); w.bol(.09, 0, -.31, 0, vrouw ? bont : '#1d1a22'); w.bol(.04, -q * .08, -.28, .03, vrouw ? bont : '#1d1a22'); }));
      p.b.push([deel(p.wortel, q * .15, .6, 0, w => { w.geo(new THREE.CapsuleGeometry(.12, .16, 4, 10), vrouw ? '#f3e9e4' : rood, 0, -.12, 0); })]); p.b[k].push(deel(p.b[k][0], 0, -.27, 0, w => { w.cil(.115, .11, .26, 0, -.27, 0, '#1d1a22', 12); w.cil(.125, .125, .06, 0, -.04, 0, bont, 12); w.geo(new RoundedBoxGeometry(.2, .13, .34, 2, .06), '#1d1a22', 0, -.27, .06); }));
    }
    p.zet = () => {
      p.wortel.position.set(0, H.y, 0); p.wortel.rotation.set(H.lx, H.ry, H.lz, 'YXZ'); p.romp.rotation.y = H.romp; p.kop.rotation.set(H.hx, H.hy, H.hz, 'YXZ');
      for (const k of [0, 1]) { const q = k ? 1 : -1; p.a[k][0].rotation.set(H.a[k][0], H.romp, q * H.a[k][1], 'YXZ'); p.a[k][1].rotation.x = H.a[k][2]; p.b[k][0].rotation.set(H.b[k][0], 0, q * H.b[k][2], 'YXZ'); p.b[k][1].rotation.x = H.b[k][1]; }
    };
    scene.add(p.anker); return p;
  };
  paar.man = pop(false); paar.vrouw = pop(true); paar.rijder = pop(false); // de rijder zit in de slee
}
Object.assign(paar, { actie: 'rust', t0: 0, reus: 1, dansT: 0, praat: 0, spreekt: 0, praatV: 0, spreektV: 0 });
function zetPaar(t, dt) {
  const q = t - paar.t0, feest = Math.max(uDans.value, paar.actie === 'dansen' ? demp(q, 0, .8, 13, 14) : 0), slag = uSlag.value;
  if (paar.actie !== 'rust' && q > ({ dansen: 14, reus: 13, groet: 7 }[paar.actie] ?? 1e9)) paar.actie = 'rust';
  const doel = paar.actie === 'reus' ? demp(q, .3, 2, 10.5, 12.5) : 0; paar.reus = 1.45 + doel * 5; paar.dansT += dt * feest * 1.7;
  // mondopening volgt het volume van de ingesproken zin
  const zin = voor.naam && STEM[voor.naam], nu = zin && !voor.el.paused ? voor.el.currentTime : -1, mond = m => nu >= 0 && m ? +(m[Math.floor(nu * 15)] ?? 0) / 9 : 0, zij = zin && zin.vrouw !== undefined && nu >= zin.vrouw - .1;
  paar.praat += (mond(zin?.mond) - paar.praat) * Math.min(1, dt * 22); paar.spreekt += ((zin && !zij ? 1 : 0) - paar.spreekt) * Math.min(1, dt * 4);
  paar.praatV += (mond(zin?.mondV) - paar.praatV) * Math.min(1, dt * 22); paar.spreektV += ((zij ? 1 : 0) - paar.spreektV) * Math.min(1, dt * 4);
  for (const m of [paar.man, paar.rijder]) { m.mond.scale.set(1 + paar.praat * .25, .25 + paar.praat * 1.5, 1); m.baard.position.y = -paar.praat * .05; }
  paar.vrouw.mond.scale.set(1, .02 + paar.praatV * 1.25, 1);
  for (const [i, p] of [paar.man, paar.vrouw].entries()) {
    const z = i ? 1 : -1, basis = .32; rust(); H.y = 0;
    let x = z * .85, zz = .1;
    if (i === 0) { // kerstman: brede lach, buik schudt mee
      const l = Math.max(paar.actie === 'groet' ? demp(q, 0, .2, 2.2, 2.8) : 0, demp((t + 3) % 11, 0, .4, 2, 2.6)); H.a[0] = [-.35, .55, -1.5]; H.a[1] = [-.2, .4, -.5]; H.lx = -.05 - l * .1; H.hx = -l * .16; H.y += Math.abs(Math.sin(t * 9)) * .035 * l; H.lz = Math.sin(t * .8) * .035; H.romp = Math.sin(t * .8) * .06; H.hy = Math.sin(t * .5) * .3;
      const gw = Math.max(l, paar.actie === 'groet' ? demp(q, 0, .3, 6.4, 7) : 0); zwaai(t, 0, gw); H.hx += paar.praat * .07; H.hy *= 1 - paar.spreekt * .7; H.a[1][0] -= paar.spreekt * (.35 + Math.sin(t * 2.7) * .25); H.a[1][1] += paar.spreekt * (.1 + Math.sin(t * 1.9) * .1); paar.man.romp.scale.set(1 + Math.sin(t * 18) * .025 * l, 1 - Math.sin(t * 18) * .02 * l, 1 + Math.sin(t * 18) * .03 * l);
    } else { // kerstvrouw: knikt, wijst en blaast een kushandje
      H.lz = Math.sin(t * .9 + 1) * .05; H.hy = -.2 + Math.sin(t * .6 + 2) * .35; H.hz = Math.sin(t * .7) * .08; H.a[0] = [-.55, .1, -1.35]; H.a[1] = [-.55, .1, -1.35]; const k = demp((t + 1) % 9, 0, .5, 1, 1.9) * (1 - paar.spreektV); H.a[1] = [meng(-.55, -1.1, k), .1 + k * .1, meng(-1.35, -2.1, k)]; const g = Math.max(paar.actie === 'groet' ? demp(q, .2, .6, 6.4, 7) : 0, slee.t >= 0 ? 1 : 0); zwaai(t + .4, 1, g); H.hy = meng(H.hy, .05, paar.spreektV); H.hx += paar.praatV * .07; H.a[0][0] -= paar.spreektV * (.3 + Math.sin(t * 2.4) * .22); H.a[0][1] += paar.spreektV * .2;  if (slee.t >= 0) H.hx = -.4;
    }
    if (feest > .01) { // samen rond draaien op de maat
      const h = paar.dansT, r = .82; x = meng(x, Math.sin(h + (i ? Math.PI : 0)) * r, feest); zz = meng(zz, Math.cos(h + (i ? Math.PI : 0)) * r, feest);
      const kijk = h + (i ? 0 : Math.PI); H.ry = Math.atan2(Math.sin(kijk - basis), Math.cos(kijk - basis)) * feest; dans(slag, i ? 0 : 3, feest * .8); H.hy *= 1 - feest;
    }
    let y = PODIUM.y, s = 1.45;
    if (i === 0) { s = paar.reus; if (doel > .01) { stap(t * 5, doel * .8); x = meng(x, 0, doel); zz = meng(zz, -.6, doel); y = meng(y, 0, doel); H.a[0] = [-.3, 1.2 + Math.sin(t * 5) * .4, -.5]; zwaai(t * .6, 1, doel); const v = Math.floor(t * 5 / Math.PI); if (v !== paar.voet) { paar.voet = v; schok = Math.max(schok, .55 * doel); for (let n = 1; n < 23; n++) if (rnd() < .4) stuiter(n, .35 * doel); regenVonken(new V3(PODIUM.x + rnd(-1.5, 1.5), .3, PODIUM.z), 14, ['#ffffff', '#dfe8ff'], 5); } } }
    else if (doel > .01) { x = meng(x, 4.2, doel); zz = meng(zz, 1.6, doel); y = meng(y, 0, doel); H.hx = -.7 * doel; for (const k of [0, 1]) H.a[k] = [-.6, .3 + 1.8 * doel, -.6]; H.y += Math.abs(Math.sin(t * 7)) * .15 * doel; }
    p.anker.position.set(PODIUM.x + x * Math.cos(basis) + zz * Math.sin(basis), y, PODIUM.z - x * Math.sin(basis) + zz * Math.cos(basis)); p.anker.rotation.y = basis; p.anker.scale.setScalar(s); p.zet();
  }
  paar.man.anker.visible = slee.t < 0;
}

/* ---------- Vonken: vuurwerk, confetti, sterretjes en opspattende sneeuw ---------- */
const vonk = { n: mobiel ? 2600 : 4200, i: 0 };
{
  const n = vonk.n, g = vonk.g = new THREE.BufferGeometry(); vonk.a = {};
  for (const [k, m] of [['position', 3], ['snel', 3], ['kleur', 3], ['info', 4]]) { vonk.a[k] = new THREE.BufferAttribute(new Float32Array(n * m), m).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, vonk.a[k]); }
  vonk.a.info.array.fill(-99);
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { uTijd, uSchaal },
    // info: starttijd, levensduur, grootte, soort (0 = vuur, 1 = papier of sneeuw)
    vertexShader: `attribute vec3 snel,kleur; attribute vec4 info; uniform float uTijd,uSchaal; varying vec4 vK; varying float vS;
      void main(){ float a=uTijd-info.x, u=a/max(info.y,.01); if(a<0.||u>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
      float rem=mix(1.5,1.1,info.w), zw=mix(2.6,5.,info.w); vec3 p=position+snel*(1.-exp(-rem*a))/rem; p.y-=zw*(a-(1.-exp(-rem*a))/rem)/rem; if(info.w>.5){ p.y=max(p.y,.12); p.x+=sin(a*5.+position.x*9.)*.12; }
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(info.z*uSchaal/-mv.z*mix(1.-u*.5,abs(cos(a*6.+snel.x*3.))*.6+.4,info.w),1.5,uSchaal*.05);
      vS=info.w; vK=vec4(kleur,mix(pow(1.-u,1.3),1.-smoothstep(.75,1.,u),info.w)); }`,
    fragmentShader: `varying vec4 vK; varying float vS; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      gl_FragColor=vec4(mix(vK.rgb*(smoothstep(.45,.1,d)*1.5+pow(1.-d,2.)*.8),vK.rgb,vS),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float s=vK.a*mix(1.,smoothstep(1.,.75,d),vS); gl_FragColor=vec4(gl_FragColor.rgb*s,s*vS); }` }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p);
}
const kV = new THREE.Color();
function schiet(p, vx, vy, vz, kleur, leven, maat, soort, wacht = 0) {
  const i = vonk.i = (vonk.i + 1) % vonk.n; kV.set(kleur);
  vonk.a.position.setXYZ(i, p.x, p.y, p.z); vonk.a.snel.setXYZ(i, vx, vy, vz); vonk.a.kleur.setXYZ(i, kV.r, kV.g, kV.b); vonk.a.info.setXYZW(i, uTijd.value + wacht, leven, maat, soort); vonk.vers = true;
}
const willekeur = (a, b) => a + Math.random() * (b - a), pak = l => l[Math.floor(Math.random() * l.length)];
function regenVonken(p, n, kleuren, kracht = 7) { for (let i = 0; i < n; i++) { const a = willekeur(0, TAU), k = willekeur(.2, 1) * kracht; schiet(p, Math.sin(a) * k, willekeur(.1, 1) * kracht, Math.cos(a) * k, pak(kleuren), willekeur(1.6, 3.2), willekeur(.12, .26), 1); } }

/* ---------- Vuurwerk ---------- */
const VUURTIJDEN = [.9, 1.8, 2.5, 3.5, 4.1, 4.7, 5.6, 6.4, 7, 7.5, 8.2, 8.5, 8.8, 9.1, 9.4].map(t => t + .9); // het geluid volgt dezelfde tijden
const pijlen = []; const flits = new THREE.PointLight('#fff', 0, 130, 1.4); flits.position.set(0, 24, 0); scene.add(flits);
const VUURKLEUR = [['#ff4a4a', '#ffd08a'], ['#5cff8a', '#f4ffcf'], ['#5aa8ff', '#e8f4ff'], ['#ff7ad9', '#ffe0f5'], ['#ffc23d', '#fff1c4'], ['#a27bff', '#7af0ff']];
function vuurwerk() { const zij = new V3().subVectors(new V3(...ZICHT.dorp[1]), new V3(...ZICHT.dorp[0])).setY(0).normalize(), diep = zij.clone().negate(); zij.set(zij.z, 0, -zij.x); VUURTIJDEN.forEach((t, i) => { const b = Math.min(20, 17 * camera.aspect), p = new V3(b < 12 ? -1.5 : 0, 0, 0).addScaledVector(zij, ((i * .618) % 1 * 2 - 1) * b).addScaledVector(diep, willekeur(8, 26)).setY(willekeur(24, 35)); pijlen.push({ t: uTijd.value + t, p, i }); for (let k = 0; k < 16; k++) schiet(new V3(p.x + willekeur(-.1, .1), 4 + (p.y - 4) * (k / 16), p.z), 0, .4, 0, '#ffd08a', .7, .22, 0, t - .8 + k * .05); }); }
function zetVuurwerk(dt) {
  flits.intensity *= Math.exp(-dt * 3.2); // zacht uitdoven, geen stroboscoop
  for (let j = pijlen.length - 1; j >= 0; j--) if (uTijd.value >= pijlen[j].t) {
    const { p, i } = pijlen[j]; pijlen.splice(j, 1); const [k1, k2] = VUURKLEUR[i % 6], vorm = ['bol', 'hart', 'bol', 'ster', 'ring', 'bol'][i % 6], n = mobiel ? 120 : 190, rechts = new V3().setFromMatrixColumn(camera.matrixWorld, 0), op = new V3().setFromMatrixColumn(camera.matrixWorld, 1);
    flits.color.set(k1); flits.position.copy(p); flits.intensity = 900 * (sfeerNaam === 'dag' ? .3 : 1);
    for (let q = 0; q < n; q++) {
      const a = q / n * TAU; let v;
      if (vorm === 'hart') v = rechts.clone().multiplyScalar(16 * Math.sin(a) ** 3).addScaledVector(op, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)).multiplyScalar(.75);
      else if (vorm === 'ster') { const s = a / TAU * 10, f = s % 1, h = Math.floor(s), r = k => k % 2 ? 5 : 12.5, A = k => k / 10 * TAU; v = rechts.clone().multiplyScalar(meng(Math.sin(A(h)) * r(h), Math.sin(A(h + 1)) * r(h + 1), f)).addScaledVector(op, meng(Math.cos(A(h)) * r(h), Math.cos(A(h + 1)) * r(h + 1), f)); }
      else if (vorm === 'ring') v = rechts.clone().multiplyScalar(Math.sin(a) * 12).addScaledVector(op, Math.cos(a) * 5).add(new V3(0, 0, Math.cos(a) * 9));
      else v = new V3().randomDirection().multiplyScalar(willekeur(9, 13));
      schiet(p, v.x, v.y, v.z, q % 3 ? k1 : k2, willekeur(1.8, 2.9), willekeur(.75, 1.15), 0);
    }
  }
}

/* ---------- Cadeautjes die vallen, stuiteren en openbarsten ---------- */
const cadeaus = []; let gevangen = 0, regenTot = 0, regenKlok = 0;
const cadeauMesh = (() => { const b = new Bouw(); b.doos(1, 1, 1, 0, -.5, 0, '#fff'); for (const r of [0, Math.PI / 2]) b.doos(1.03, 1.03, .2, 0, -.515, 0, '#ffe9a8', { ry: r }); b.bol(.18, .14, .58, 0, '#ffe9a8'); b.bol(.18, -.14, .58, 0, '#ffe9a8'); const m = new THREE.InstancedMesh(mergeGeometries(b.vast), popMat, 60); m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color()); scene.add(m); return m; })();
const CADEAUKLEUR = ['#d8263a', '#2f9d67', '#3f8fdc', '#e06ab8', '#8a5bd8', '#f08a2e'];
function gooiCadeau(p, v) { if (cadeaus.length >= 60) cadeaus.shift(); cadeaus.push({ p, v, r: new THREE.Euler(willekeur(0, 6), willekeur(0, 6), 0), d: new V3(willekeur(-3, 3), willekeur(-3, 3), willekeur(-3, 3)), s: willekeur(.65, 1.1), k: pak(CADEAUKLEUR), t: 0 }); }
function bodem(x, z) { // grond of besneeuwd dak
  for (const h of HUIZEN) { const d = Math.hypot(x - h.x, z - h.z); if (d < 3.7) return { y: h.h + h.g + .4 - d * 1.05, nx: (x - h.x) / (d || 1), nz: (z - h.z) / (d || 1) }; }
  return { y: hoogte(x, z), nx: 0, nz: 0 };
}
function zetCadeaus(dt) {
  if (uTijd.value < regenTot && (regenKlok -= dt) < 0) { regenKlok = .16; const a = willekeur(0, TAU), r = Math.sqrt(Math.random()) * 27; gooiCadeau(new V3(Math.sin(a) * r, willekeur(24, 32), Math.cos(a) * r + 4), new V3(willekeur(-1, 1), -4, willekeur(-1, 1))); }
  for (let i = cadeaus.length - 1; i >= 0; i--) {
    const c = cadeaus[i]; c.t += dt; if (c.t > 26) { cadeaus.splice(i, 1); continue; }
    c.v.y -= 13 * dt; c.p.addScaledVector(c.v, dt); const g = bodem(c.p.x, c.p.z), y = g.y + c.s * .5;
    if (c.p.y < y) { c.p.y = y; if (c.v.y < -1.6) { c.v.y *= -.48; c.v.x = c.v.x * .7 + g.nx * 3; c.v.z = c.v.z * .7 + g.nz * 3; c.d.multiplyScalar(.6); if (-c.v.y < 9 && c.t < 6) regenVonken(new V3(c.p.x, g.y + .1, c.p.z), 4, ['#ffffff'], 2.4); } else { c.v.y = 0; const w = Math.exp(-dt * 5); c.v.x = g.nx ? g.nx * 3 : c.v.x * w; c.v.z = g.nz ? g.nz * 3 : c.v.z * w; c.d.multiplyScalar(w); c.r.x += (Math.round(c.r.x / (Math.PI / 2)) * Math.PI / 2 - c.r.x) * Math.min(1, dt * 9); c.r.z += (Math.round(c.r.z / (Math.PI / 2)) * Math.PI / 2 - c.r.z) * Math.min(1, dt * 9); } }
    c.r.x += c.d.x * dt; c.r.y += c.d.y * dt; c.r.z += c.d.z * dt;
  }
  cadeauMesh.count = cadeaus.length;
  cadeaus.forEach((c, i) => { const s = c.s * (c.t > 24 ? klem((26 - c.t) / 2, .001, 1) : 1) * (1 + Math.sin(c.t * 5) * .04); cadeauMesh.setMatrixAt(i, maakM(mD, c.p.x, c.p.y, c.p.z, c.r.x, c.r.y, c.r.z, s)); cadeauMesh.setColorAt(i, kV.set(c.k)); });
  cadeauMesh.instanceMatrix.needsUpdate = true; cadeauMesh.instanceColor.needsUpdate = true;
}

/* ---------- Sneeuwballen ---------- */
const ballen = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 9), new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: .9 })); m.visible = false; scene.add(m); return { m, t: -1 }; }); let balNr = 0;
function gooiSneeuwbal(doelPunt, raakt) {
  const b = ballen[balNr = (balNr + 1) % 8], start = camera.position.clone().add(new V3(0, -1.2, 0).applyQuaternion(camera.quaternion)).addScaledVector(camera.getWorldDirection(new V3()), 2.5);
  Object.assign(b, { a: start, b: doelPunt.clone(), t: 0, duur: klem(start.distanceTo(doelPunt) / 55, .35, .95), raakt }); b.m.visible = true; geluid('gooi');
}
function zetBallen(dt) {
  for (const b of ballen) if (b.t >= 0) {
    b.t += dt / b.duur; const u = Math.min(1, b.t); b.m.position.lerpVectors(b.a, b.b, u); b.m.position.y += Math.sin(u * Math.PI) * b.a.distanceTo(b.b) * .1; b.m.scale.setScalar(1 + (1 - u) * .2);
    if (b.t >= 1) {
      b.t = -1; b.m.visible = false; regenVonken(b.b, 34, ['#ffffff', '#e4ecff'], 4.5);
      let n = 0; mensen.forEach(m => { if (Math.hypot(m.px - b.b.x, m.pz - b.b.z) < 1.35 && b.b.y < 2.5) { m.actie = { soort: 'val', t: uTijd.value }; n++; } });
      if (n) meld(n > 1 ? `Raak! ${n} dorpelingen omver` : 'Raak!', 1500); b.raakt?.();
    }
  }
}

/* ---------- Stuiterende gebouwen na een tik ---------- */
const veren = new Map();
function stuiter(n, kracht = .3) { veren.set(n, { t: 0, k: kracht }); }
function zetVeren(dt) { for (const [n, v] of veren) { v.t += dt; uStuiter.value[n] = v.t > 1.8 ? 0 : v.k * Math.exp(-3.2 * v.t) * Math.sin(v.t * 15); if (v.t > 1.8) veren.delete(n); } }

/* ---------- Vlucht van de slee: aanloop, opstijgen, twee ronden, landen en uitrijden ---------- */
const sleeRichting = new V3(1, 0, 0), sA = new V3(), sB = new V3(), sR = new V3(), sU = new V3(), TOP = 16.3;
// Stand op de route: neus volgt de baan, in de lucht leunt alles naar binnen, met een schroef in de tweede ronde
function frame(l, uit, plek = sA) {
  const op = opRoute(l, plek); opRoute(l + .35, sR); opRoute(l - .35, sB); sR.sub(sB).normalize();
  const lucht = glad(.03, .3, op), rol = glad(.55, .61, l / VLUCHT.L) * TAU + (Math.sin(uTijd.value * 1.3 - l * .02) * .07 - .2) * lucht;
  sU.set(0, 1, 0).addScaledVector(sR, -sR.y).normalize(); const zij = sB.crossVectors(sR, sU); uit.makeBasis(sR, sU, zij); uit.multiply(rZm.makeRotationX(rol)).setPosition(plek); return op;
}
function roepKerstman() { if (slee.t >= 0) return false; slee.t = 0; slee.l = 0; slee.klok = 1.5; tover(); return true; }
function tover() { for (const p of [paar.man.anker.position, slee.position]) regenVonken(p.clone().add(new V3(0, 1.8, 0)), 40, ['#ffe9a8', '#ffffff', '#ffd0dc'], 4); }
function zetSlee(dt) {
  const vliegt = slee.t >= 0; let v = 0;
  if (vliegt) {
    v = Math.min(TOP, Math.sqrt(2 * 5.2 * slee.l) + .5, Math.sqrt(2 * 4.2 * Math.max(0, VLUCHT.L - slee.l)) + .3); slee.l += v * dt; slee.t = slee.l / VLUCHT.L;
    if (slee.t >= 1) { slee.t = -1; slee.l = 0; v = 0; paar.actie = 'groet'; paar.t0 = uTijd.value; tover(); if (zicht === 'slee') gaNaar('kerstman'); }
  }
  slee.op = frame(slee.l, sleeM); slee.position.copy(sA); sleeRichting.copy(sR); slee.quaternion.setFromRotationMatrix(sleeM); slee.scale.setScalar(VLUCHT.S);
  slee.staart.visible = slee.op > .5; zetRijder(dt); zetRendieren(dt, v); zetTeugels(); zetSleeSchaduw();
  if (slee.t < 0) return;
  if (slee.op > .25 && Math.random() < dt * 40) schiet(slee.position.clone().addScaledVector(sleeRichting, -2.5), willekeur(-1, 1), willekeur(-1, .5), willekeur(-1, 1), pak(['#ffd58a', '#fff2cf', '#ff9ad0', '#9ad8ff']), 1.6, .5, 0);
  if (slee.op < .3 && Math.random() < v * dt * 3) schiet(slee.position.clone().add(new V3(willekeur(-.8, .8), .15, willekeur(-.8, .8))), willekeur(-1.5, 1.5), willekeur(.8, 2.4), willekeur(-1.5, 1.5), '#ffffff', 1.1, .22, 1); // opstuivende sneeuw
  if ((slee.klok -= dt) < 0 && slee.op > .97) { slee.klok = .45; gooiCadeau(slee.position.clone().add(new V3(0, -1, 0)), sleeRichting.clone().multiplyScalar(5).add(new V3(willekeur(-3, 3), 1, willekeur(-3, 3)))); }
}

/* ---------- Aftelbord aan de poort ---------- */
const bord = { c: document.createElement('canvas'), oud: '' };
{
  bord.c.width = 1024; bord.c.height = 288; bord.g = bord.c.getContext('2d'); bord.t = new THREE.CanvasTexture(bord.c); bord.t.colorSpace = THREE.SRGBColorSpace; bord.t.anisotropy = 4;
  const b = new Bouw(), g = new THREE.Group(); b.geo(new RoundedBoxGeometry(5, 1.55, .3, 2, .12), '#6b4630', 0, 0, 0); b.sneeuw(4.9, .3, .5, 0, .72, 0); for (const s of [-1, 1]) b.cil(.03, .03, 1, s * 1.7, .7, 0, '#2c3a3a', 6); b.klaar(g, false, popMat);
  for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 1.32), new THREE.MeshBasicMaterial({ map: bord.t })); m.rotation.y = s; m.position.set(0, 0, s ? -.17 : .17); g.add(m); }
  g.position.set(0, 5, 14.2); scene.add(g); bord.groep = g;
}
function zetBord() {
  const k = window.aftellen(), sleutel = JSON.stringify(k); if (sleutel === bord.oud) return; bord.oud = sleutel; const g = bord.g;
  g.fillStyle = '#7d1022'; g.fillRect(0, 0, 1024, 288); g.strokeStyle = '#e8b54a'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 264); g.textAlign = 'center'; g.fillStyle = '#fff3dc';
  if (k.feest) { g.font = '600 130px "Grenze Gotisch",Georgia,serif'; g.fillText('Zalig kerstfeest', 512, 186); }
  else [[k.d, 'dagen'], [k.u, 'uur'], [k.m, 'min'], [k.s, 'sec']].forEach(([w, n], i) => { const x = 140 + i * 248; g.fillStyle = '#fff3dc'; g.font = '700 158px "Alegreya Sans",Arial,sans-serif'; g.fillText(w, x, 168); g.fillStyle = '#f0c36a'; g.font = '700 58px "Alegreya Sans",Arial,sans-serif'; g.fillText(n, x, 240); });
  bord.t.needsUpdate = true;
}

/* ---------- Warme gloed op de sneeuw ---------- */
const gloedMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false });
let gloedMesh;
{
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  v.addColorStop(0, '#ffffff'); v.addColorStop(.35, '#8a8a8a'); v.addColorStop(.7, '#2a2a2a'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); gloedMat.map = new THREE.CanvasTexture(c);
  gloedMesh = new THREE.Mesh(mergeGeometries(gloedPlekken.map(([p, r]) => { const q = new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).translate(p.x, .09, p.z); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); return q; })), gloedMat); scene.add(gloedMesh);
}
// Enkele echte lichtbronnen voor warme kleur op gevels en boom
let schok = 0;
const puntLichten = [['#ffb25e', 95, 0, 7, 7, 32], ['#ffb25e', 90, 0, 7, -9.5, 28], ['#ffa550', 60, -10, 6, 1, 24], ['#ffa550', 60, 10, 6, 1, 24], ['#ffb060', 70, CAROUSEL.x, 9.5, CAROUSEL.z + 5, 24], ['#ffc48a', 60, -4, 5.5, 23, 15]].map(([k, i, x, y, z, d]) => { const l = new THREE.PointLight(k, i, d, 1.9); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l; });

/* ---------- Rook ---------- */
const uTrein = { value: new THREE.Vector3() }, uRook = { value: new THREE.Color('#fff') };
{
  const per = 12, tr = 26, n = schouwen.length * per + tr, pos = new Float32Array(n * 3), d = new Float32Array(n * 2); let i = 0;
  schouwen.forEach((s, j) => { for (let k = 0; k < per; k++, i++) { pos.set([s.x, s.y, s.z], i * 3); d.set([(k + (j * .37) % 1) / per, 0], i * 2); } });
  for (let k = 0; k < tr; k++, i++) d.set([k / tr, 1], i * 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('d', new THREE.BufferAttribute(d, 2));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTijd, uSchaal, uTrein, uRook },
    vertexShader: `attribute vec2 d; uniform float uTijd,uSchaal; uniform vec3 uTrein; varying float vA;
      void main(){ float trein=d.y, duur=mix(7.,3.4,trein), u=fract(uTijd/duur+d.x), s=u*duur; vec3 p=position;
      if(trein>.5){ float a=uTrein.x+1.65/uTrein.z-uTrein.y*s; p=vec3(sin(a)*uTrein.z,3.3,cos(a)*uTrein.z); }
      p.y+=s*mix(.62,.8,trein); p.x+=u*u*2.6+sin(s*1.3+d.x*40.)*.14*s*.5; p.z+=sin(s+d.x*70.)*.12*s*.4;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min((.45+u*1.9)*uSchaal/-mv.z,260.);
      vA=smoothstep(0.,.1,u)*pow(1.-u,1.5)*.42; }`,
    fragmentShader: `varying float vA; uniform vec3 uRook; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d)*vA; if(a<.004) discard; gl_FragColor=vec4(uRook,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  })); p.frustumCulled = false; scene.add(p);
}

/* ---------- Vallende sneeuw ---------- */
const uDrift = { value: new V3() }, uSneeuw = { value: 1 }, uDoel = { value: new V3() }, uVlok = { value: new THREE.Color('#fff') };
{
  const n = mobiel ? 2400 : 3600, pos = new Float32Array(n * 3), w = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.set([Math.random() * 90, Math.random() * 46, Math.random() * 90], i * 3); w[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('w', new THREE.BufferAttribute(w, 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTijd, uSchaal, uDrift, uSneeuw, uDoel, uVlok },
    vertexShader: `attribute float w; uniform float uTijd,uSchaal,uSneeuw; uniform vec3 uDoel,uDrift; varying float vA;
      void main(){ vec3 p=position; p.y-=uDrift.y*(1.5+w*1.6); p.x+=uDrift.x*(.6+w*.8)+sin(uTijd*.8+w*50.)*.7; p.z+=cos(uTijd*.6+w*90.)*.6;
      vec3 b=vec3(90.,46.,90.), o=uDoel-vec3(45.,0.,45.); o.y=-1.; p=o+mod(p-o,b);
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp((.11+w*.11)*uSchaal/-mv.z,1.4,22.);
      vA=step(fract(w*7.31),uSneeuw)*smoothstep(1.5,6.,-mv.z)*.85; }`,
    fragmentShader: `varying float vA; uniform vec3 uVlok; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.35,d)*vA; if(a<.01) discard; gl_FragColor=vec4(uVlok,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  })); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
}

/* ---------- Hemel, sterren, maan, verre heuvels ---------- */
const hemel = { boven: { value: new THREE.Color() }, midden: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, uTijd, uGek: { value: 0 }, uPool: { value: 0 } };
const lucht = new THREE.Group(); scene.add(lucht);
{
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: hemel,
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; uniform vec3 boven,midden,horizon; uniform float uTijd,uGek,uPool; void main(){ vec3 n=normalize(v); float y=n.y; vec3 c=mix(horizon,midden,smoothstep(-.02,.2,y)); c=mix(c,boven,smoothstep(.14,.62,y)); c*=mix(vec3(1.),vec3(.55,.45,.8),uGek); float g=sin(n.x*5.+uTijd*.35+sin(n.z*4.+uTijd*.22)*1.6); float band=exp(-pow((y-mix(.3,.2,uGek)-.09*g)*mix(7.,5.,uGek),2.))*(.55+.45*sin(n.x*31.+n.z*17.+uTijd*.9+g*3.)); vec3 regen=.5+.5*cos(6.2832*(n.x*.7+n.z*.3+uTijd*.07+vec3(0.,.33,.67))); c+=band*(regen*uGek*.75+vec3(.1,.75,.45)*uPool*.3); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.; gl_FragColor=vec4(max(c,0.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.renderOrder = -10; lucht.add(m);
}
const sterMat = new THREE.PointsMaterial({ color: '#fff', size: 2.1, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
{ const p = []; for (let i = 0; i < 900; i++) { const v = new V3().setFromSphericalCoords(560, Math.acos(rnd(.06, 1)), rnd(TAU)); p.push(v); } lucht.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(p), sterMat)); }
const maanMat = new THREE.MeshBasicMaterial({ color: '#fff3d8', transparent: true, fog: false, depthWrite: false });
{ const m = new THREE.Mesh(new THREE.CircleGeometry(24, 48), maanMat); m.position.set(-400, 190, -290); m.lookAt(0, 0, 0); lucht.add(m); }
const bergen = [[300, 26, 34, 3], [240, 12, 24, 8]].map(([r, basis, top, f]) => {
  const n = 200, p = [], ix = [];
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, h = basis + top * (.5 + .5 * Math.sin(a * f + r) * Math.cos(a * (f + 2))) + 5 * Math.sin(a * 23 + r) + 2.5 * Math.sin(a * 51); p.push(Math.sin(a) * r, -30, Math.cos(a) * r, Math.sin(a) * r, h, Math.cos(a) * r); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false })); scene.add(m); return m.material;
});

/* ---------- Kerstman met slee ---------- */
const slee = new THREE.Group(); slee.t = -1; slee.l = 0; slee.op = 0;
const sleeM = new THREE.Matrix4(), buis = (b, punten, dik, kleur, z = 0, n = 40) => b.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punten.map(([x, y, q = 0]) => new V3(x, y, q))), n, dik, 7), kleur, 0, 0, z);
{
  const b = new Bouw(), lak = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .08 }), ROOD = '#b0172a', DIEP = '#7a0f1e', GROEN = '#1f5a3c', FLUWEEL = '#27503f', LEER = '#4a2a1c';
  const boog = (p, n) => new THREE.CatmullRomCurve3(p.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getPoints(n).map(v => [v.x, v.y]);
  // zijkant: hoge gekrulde rug, lage instap, neus die omhoog krult
  const rand = boog([[1.62, 1.36], [1.4, 1.28], [1.12, 1.06], [.62, .93], [.12, .93], [-.38, 1.06], [-.82, 1.42], [-1.18, 1.82], [-1.5, 1.98]], 44), neus = boog([[.95, .4], [1.35, .5], [1.66, .8], [1.76, 1.12], [1.62, 1.36]], 18), rug = boog([[-1.5, 1.98], [-1.52, 1.6], [-1.42, 1.1], [-1.3, .7], [-1.12, .4]], 18);
  const zij = [...neus, ...rand.slice(1), ...rug.slice(1)], W = .7;
  for (const q of [-1, 1]) {
    b.vorm(zij, .07, ROOD, q * W - .035); const zb = q * (W + .045);
    b.vorm(boog([[1.0, .52], [1.36, .68], [1.44, .98], [1.1, .92], [.62, .8], [.1, .8], [-.42, .92], [-.86, 1.24], [-1.22, 1.56], [-1.3, 1.1], [-1.12, .52]], 50), .012, DIEP, q > 0 ? W + .036 : -W - .048); // ingelegd paneel
    for (const p of [rand, neus, rug]) buis(b, p.map(([x, y]) => [x, y]), .042, GOUD, q * W);
    buis(b, [[-1.12, .4], [0, .38], [.95, .4]], .036, GOUD, q * W);
    // gouden krullen op de flank
    const krul = (x, y, r, s, w) => buis(b, Array.from({ length: 16 }, (_, i) => { const h = w + s * i * .52, m = r * (1 - i / 17); return [x + Math.cos(h) * m, y + Math.sin(h) * m]; }), .02, GOUD, zb, 48);
    krul(.72, .62, .16, 1, 2.6); krul(.3, .62, .16, -1, .5); krul(-.86, .92, .24, 1, 4.4); krul(-.42, .66, .15, -1, .8);
    buis(b, [[.62, .5], [.5, .47], [.4, .5]], .02, GOUD, zb); for (let i = 0; i < 6; i++) b.geo(new THREE.BoxGeometry(.028, .3, .02), '#fff3d2', -.06, .62, zb, { rz: i * Math.PI / 6 }); b.bol(.04, -.06, .62, zb, GOUD);
    // glijder met krul vooraan, op gebogen stijlen
    buis(b, [[-1.85, .2], [-1.6, .07], [-1.1, .045], [0, .045], [1.1, .045], [1.75, .1], [2.18, .36], [2.3, .76], [2.08, 1.04], [1.84, .92], [1.9, .72], [2.02, .76]], .048, GOUD, q * .62, 80);
    for (const [x, k] of [[-1.0, -.12], [-.1, .1], [.85, .14]]) { buis(b, [[x - k, .05, q * .62], [x + k * .6, .22, q * .66], [x, .42, q * .6]], .034, GOUD); }
    buis(b, [[1.5, .62], [1.8, .52], [2.12, .34]], .03, GOUD, q * .62);
    // dennenslinger met strikken en kerstballen langs de rand
    for (let i = 0; i <= 30; i++) { const u = i / 30, x = meng(1.18, -1.12, u), h = Math.abs(Math.sin(u * Math.PI * 3)), y = rand.reduce((m, p) => Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)[1] - .06 - h * .13; b.geo(new THREE.ConeGeometry(.075, .17, 5), i % 2 ? GROEN : '#2c7a50', x, y, q * (W + .07), { rx: q * (.7 + i % 3 * .3), rz: i * 1.9 }); b.bol(.062, x, y, q * (W + .055), i % 2 ? '#256a45' : GROEN); if (i % 5 === 2) b.bol(.052, x, y - .07, q * (W + .1), [GOUD, '#e8354a', '#dfe9ff'][i % 3]); }
    for (const u of [0, 1 / 3, 2 / 3, 1]) { const x = meng(1.18, -1.12, u), y = rand.reduce((m, p) => Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)[1] - .05; for (const w of [-1, 1]) { b.bol(.075, x + w * .075, y + .03, q * (W + .1), '#e02840', { schaal: [1.1, .7, .5] }); b.doos(.045, .17, .02, x + w * .045, y - .18, q * (W + .1), '#c41f36', { rz: w * .25 }); } b.bol(.036, x, y + .02, q * (W + .13), '#f04a60'); }
    // lantaarn vooraan
    b.doos(.03, .2, .03, 1.34, 1.2, q * .66, GOUD); b.doos(.15, .03, .15, 1.34, 1.4, q * .66, GOUD); b.doos(.11, .17, .11, 1.34, 1.43, q * .66, '#ffd27a', {}, 'licht'); for (const [m, n] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.doos(.018, .18, .018, 1.34 + m * .06, 1.43, q * .66 + n * .06, GOUD); b.cil(.02, .11, .1, 1.34, 1.61, q * .66, GOUD, 4, { ry: Math.PI / 4 }); b.bol(.022, 1.34, 1.73, q * .66, GOUD);
  }
  // bodem, neus en rug als doorlopende gebogen plaat
  const plaat = (p, dik, kleur, binnen = 0, w = W * 2 - .06) => { for (let i = 0; i < p.length - 1; i++) { const [x1, y1] = p[i], [x2, y2] = p[i + 1], l = Math.hypot(x2 - x1, y2 - y1), h = Math.atan2(y2 - y1, x2 - x1); b.geo(new THREE.BoxGeometry(l + .03, dik, w), kleur, (x1 + x2) / 2 - Math.sin(h) * binnen, (y1 + y2) / 2 + Math.cos(h) * binnen, 0, { rz: h }); } };
  plaat(neus, .05, ROOD); plaat(rug, .05, ROOD); b.doos(2.1, .06, W * 2 - .06, -.08, .38, 0, LEER);
  for (const x of [-1, -.1, .85]) buis(b, [[x, .28, -.62], [x, .33, 0], [x, .28, .62]], .03, GOUD);
  buis(b, [[1.62, 1.36, -W], [1.62, 1.36, 0], [1.62, 1.36, W]], .045, GOUD); buis(b, [[-1.5, 1.98, -W], [-1.5, 2.06, 0], [-1.5, 1.98, W]], .05, GOUD);
  for (const q of [-1, 1]) b.bol(.075, -1.5, 2.02, q * W, GOUD); b.bol(.08, 1.64, 1.38, 0, GOUD);
  // zitbank met doorgestikt fluweel
  b.geo(new RoundedBoxGeometry(.78, .2, W * 2 - .16, 3, .08), FLUWEEL, -.12, .76, 0); b.doos(.7, .32, W * 2 - .2, -.12, .42, 0, DIEP);
  for (let i = 0; i < 5; i++) b.geo(new RoundedBoxGeometry(.16, .8, .235, 3, .07), i % 2 ? FLUWEEL : '#2f5f4b', -.56, 1.16, (i - 2) * .24, { rz: .16 });
  for (const y of [.98, 1.26]) for (let i = 0; i < 4; i++) b.bol(.024, -.47 - (y - .98) * .16, y, (i - 1.5) * .24, GOUD);
  // zak vol cadeaus achter de bank
  b.bol(.52, -.98, 1.1, 0, '#8a5a38', { schaal: [.72, 1.15, 1.12] }); b.geo(new THREE.TorusGeometry(.3, .07, 7, 16), '#a06c45', -.98, 1.62, 0, { rx: Math.PI / 2 }); b.geo(new THREE.TorusGeometry(.33, .028, 6, 18), GOUD, -.98, 1.54, 0, { rx: Math.PI / 2 });
  const cadeau = (x, y, z, m, k, l, h) => b.met(x, y, z, h, () => { b.doos(m, m, m, 0, 0, 0, k); b.doos(m * 1.03, m * 1.03, m * .18, 0, -.004, 0, l); b.doos(m * .18, m * 1.03, m * 1.03, 0, -.004, 0, l); for (const w of [-1, 1]) b.bol(m * .16, w * m * .15, m * 1.08, 0, l, { schaal: [1.2, .7, .6] }); }, .12, .1);
  cadeau(-.98, 1.6, -.22, .32, '#2f9d67', '#ffe9a8', .4); cadeau(-1.02, 1.62, .2, .36, '#3f7fd0', '#ffffff', 1.1); cadeau(-.84, 1.74, 0, .28, '#d8263a', '#ffe9a8', .2); cadeau(-1.14, 1.8, -.02, .24, '#8a5bd8', '#ffd0dc', .8);
  for (let i = 0; i < 5; i++) b.geo(new THREE.CylinderGeometry(.03, .03, .1, 8), i % 2 ? '#fff' : '#d8263a', -.8, 1.78 + i * .095, .3); buis(b, [[-.8, 2.2, .3], [-.76, 2.32, .3], [-.66, 2.32, .3], [-.64, 2.22, .3]], .03, '#d8263a', 0, 14);
  // teugelrail en deken
  buis(b, [[1.3, 1.1, -W], [1.3, 1.16, 0], [1.3, 1.1, W]], .026, GOUD);
  b.klaar(slee, false, lak); scene.add(slee);
  const deken = new Bouw(); deken.geo(new RoundedBoxGeometry(.74, .2, 1.02, 4, .09), '#1f6b46', .42, .98, 0, { rz: -.12 }); deken.geo(new RoundedBoxGeometry(.14, .52, 1.02, 3, .06), '#1f6b46', .76, .72, 0, { rz: .1 }); for (const z of [-.3, 0, .3]) deken.geo(new RoundedBoxGeometry(.75, .205, .07, 2, .03), '#d8263a', .42, .984, z, { rz: -.12 }); deken.geo(new RoundedBoxGeometry(.12, .23, 1.05, 3, .05), '#fbf7f2', .1, 1.02, 0);
  slee.deken = new THREE.Group(); deken.klaar(slee.deken, false); slee.add(slee.deken);
  const licht = []; for (const q of [-1, 1]) { licht.push({ p: new V3(1.34, 1.51, q * .66), k: '#ffcf7a', f: 0 }); }
  lampjes(licht, slee, .5, .4, .09); const kl = []; for (const q of [-1, 1]) for (let i = 0; i <= 14; i++) { const x = meng(1.14, -1.1, i / 14), y = rand.reduce((m, p) => Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)[1] - .06 - Math.abs(Math.sin(i / 14 * Math.PI * 3)) * .13; kl.push({ p: new V3(x, y, q * (W + .14)), k: BONT[i % 5] }); } lampjes(kl, slee, .07);
  const st = []; for (let i = 0; i < 60; i++) st.push({ p: new V3(-1.9 - rnd(1) ** 1.4 * 11, .7 + rnd(-1, 1) * .4, rnd(-1, 1)), k: kies(['#ffd58a', '#fff2cf', '#ffb84a']) }); slee.staart = lampjes(st, slee, .16);
  slee.add(paar.rijder.anker); paar.rijder.anker.position.set(-.05, .2, 0); paar.rijder.anker.rotation.set(0, Math.PI / 2, 0); paar.rijder.anker.scale.setScalar(1.06);
}
function zetRijder(dt) { // zit op de bank, teugels in de ene hand, zwaait met de andere
  const p = paar.rijder, aan = slee.t >= 0, t = uTijd.value; p.anker.visible = slee.deken.visible = aan; if (!aan) return;
  rust(); H.b = [[-1.42, 1.25, .12], [-1.42, 1.25, .12]]; H.y = Math.abs(Math.sin(t * 5.5)) * .012; H.lx = -.06 + Math.sin(t * 1.3) * .03; H.hy = Math.sin(t * .55) * .5; H.hx = Math.sin(t * .8) * .06 + paar.praat * .07;
  const ruk = Math.max(0, Math.sin(t * 2.2)) ** 6 * .22; H.a[1] = [-.95 - ruk, .06, -.55 + ruk]; H.a[0] = [-.8, .12, -.75]; zwaai(t, 0, glad(.06, .1, slee.t) * (1 - glad(.88, .93, slee.t)) * demp(t % 7, .5, 1, 4.6, 5.2)); p.zet();
}
/* ---------- Rendieren: zes dieren in galop, met draaiende heupen, schouders, knieën, sprongen en hals ---------- */
const RENDIER = [], RSCHOUDER = [.46, .84], RHEUP = [-.5, .88], RHALS = [.5, 1.02];
for (let i = 0; i < 3; i++) for (const s of [-1, 1]) RENDIER.push({ rij: i, z: s * .72, f: [.0, .13, .31, .22, .52, .43][RENDIER.length] });
const kudde = {};
{
  const VACHT = '#8d5c3c', DONKER = '#5f3b28', LICHT = '#cdb592', GEWEI = '#d9c4a4', HOEF = '#2b1c18';
  const maak = (naam, n, fn) => { const b = new Bouw(); fn(b); const m = kudde[naam] = new THREE.InstancedMesh(mergeGeometries(b.vast), vastMat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); };
  const stang = (b, [x1, y1, z1], [x2, y2, z2], r1, r2, k) => { // taps toelopend stuk tussen twee punten
    const a = new V3(x1, y1, z1), r = new V3(x2, y2, z2).sub(a), l = r.length(), g = new THREE.CylinderGeometry(r2, r1, l, 7);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(r, .5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), r.normalize()), new V3(1, 1, 1))); b.geo(g, k);
  };
  maak('romp', 6, b => {
    b.bol(.33, .3, .98, 0, VACHT, { schaal: [1.15, 1.05, .86] }); b.bol(.3, -.38, .98, 0, VACHT, { schaal: [1.2, 1.02, .86] }); b.geo(new THREE.CapsuleGeometry(.285, .55, 4, 10), VACHT, -.03, .97, 0, { rz: Math.PI / 2 });
    b.bol(.12, -.72, 1.06, 0, '#f2e6d2', { schaal: [1.1, .8, .8] }); // wit staartje
    b.geo(new THREE.TorusGeometry(.31, .045, 6, 16), KERSTROOD, .12, .97, 0, { ry: Math.PI / 2 }); for (const z of [-.2, 0, .2]) b.bol(.045, .16, 1.27 - z * z * 1.6, z, GOUD);
  });
  maak('hoofd', 6, b => { // draaipunt onderaan de hals
    stang(b, [-.08, -.1, 0], [.34, .44, 0], .22, .13, LICHT); b.bol(.17, .06, -.04, 0, LICHT, { schaal: [1, 1.3, .9] });
    b.bol(.155, .42, .5, 0, VACHT, { schaal: [1.25, 1, .9] }); stang(b, [.46, .48, 0], [.74, .4, 0], .12, .085, VACHT); b.bol(.09, .74, .4, 0, LICHT); b.bol(.05, .82, .42, 0, HOEF);
    for (const q of [-1, 1]) {
      b.bol(.026, .53, .555, q * .115, HOEF); b.bol(.075, .3, .58, q * .17, DONKER, { schaal: [.6, .5, 1.5] });
      const P = [[.36, .62, .07], [.2, .86, .22], [.16, 1.1, .3], [.3, 1.32, .3]].map(([x, y, z]) => [x, y, z * q]); // gewei: gebogen stang met takken
      for (let i = 0; i < 3; i++) stang(b, P[i], P[i + 1], .034 - i * .006, .028 - i * .006, GEWEI);
      stang(b, P[0], [.58, .82, .1 * q], .026, .012, GEWEI); stang(b, P[1], [.4, 1.02, .26 * q], .024, .012, GEWEI); stang(b, P[2], [-.02, 1.24, .36 * q], .02, .01, GEWEI);
    }
  });
  maak('voorBoven', 12, b => { stang(b, [0, .06, 0], [0, -.42, 0], .11, .055, VACHT); b.bol(.06, 0, -.42, 0, VACHT); });
  maak('voorOnder', 12, b => { stang(b, [0, 0, 0], [0, -.36, 0], .05, .038, DONKER); stang(b, [0, -.35, 0], [.03, -.45, 0], .045, .06, HOEF); });
  maak('achterBoven', 12, b => { stang(b, [0, .06, 0], [0, -.46, 0], .15, .055, VACHT); b.bol(.058, 0, -.46, 0, VACHT); });
  maak('achterOnder', 12, b => { stang(b, [0, 0, 0], [0, -.36, 0], .05, .038, DONKER); stang(b, [0, -.35, 0], [.03, -.45, 0], .045, .06, HOEF); });
}
let galop = 0; const tuig = RENDIER.map(() => new THREE.Matrix4());
// Teugels en trekriemen: stukjes riem van de slee naar elk paar, elke beeldje opnieuw gespannen
const riem = new THREE.InstancedMesh(new THREE.CylinderGeometry(.02, .02, 1, 5), new THREE.MeshStandardMaterial({ color: '#3b1618', roughness: .7 }), 24); riem.frustumCulled = false; scene.add(riem);
const tA = new V3(), tB = new V3(), tQ = new THREE.Quaternion(), OP = new V3(0, 1, 0);
function zetTeugels() {
  let n = 0; const span = (a, b) => { const l = a.distanceTo(b); tB.subVectors(b, a).divideScalar(l || 1); riem.setMatrixAt(n++, rEm.compose(vH.addVectors(a, b).multiplyScalar(.5), tQ.setFromUnitVectors(OP, tB), sH.set(1, l, 1))); };
  slee.updateMatrixWorld(true); const hand = slee.t >= 0 ? paar.rijder.a[1][1].localToWorld(new V3(0, -.31, .04)) : slee.localToWorld(new V3(1.3, 1.15, 0));
  for (const q of [0, 1]) {
    let vorig = slee.localToWorld(new V3(1.72, .86, q ? .5 : -.5)), teugel = hand;
    for (let i = 0; i < 3; i++) {
      const m = tuig[i * 2 + q], borst = new V3(.12, .92, q ? -.29 : .29).applyMatrix4(m), rug = new V3(.14, 1.31, q ? -.08 : .08).applyMatrix4(m);
      span(vorig, borst); span(teugel, rug); vorig = borst; teugel = rug;
      if (i === 2) { span(rug, new V3(.86, 1.42, q ? -.1 : .1).applyMatrix4(m)); }
    }
  }
  riem.count = n; riem.instanceMatrix.needsUpdate = true;
}
const sleeSchaduw = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#23234a', transparent: true, opacity: .3, depthWrite: false }), 7); sleeSchaduw.frustumCulled = false; scene.add(sleeSchaduw);
function zetSleeSchaduw() { // vervaagt en krimpt zodra ze opstijgen
  const leg = (i, x, z, y, h, l, b) => { const g = hoogte(x, z), k = klem(1 - (y - g) / 5, .001, 1); sleeSchaduw.setMatrixAt(i, rEm.compose(vH.set(x, g + .07, z), tQ.setFromAxisAngle(OP, h), sH.set(l * k, 1, b * k))); };
  leg(0, slee.position.x, slee.position.z, slee.position.y, Math.atan2(-sleeRichting.z, sleeRichting.x), 2.3, 1.15);
  tuig.forEach((m, i) => { const e = m.elements; leg(i + 1, e[12], e[14], e[13], Math.atan2(-e[2], e[0]), 1.05, .5); }); sleeSchaduw.instanceMatrix.needsUpdate = true; sleeSchaduw.visible = slee.op < .6;
}
const rRm = new THREE.Matrix4(), rDm = new THREE.Matrix4(), rEm = new THREE.Matrix4(), rZm = new THREE.Matrix4(), rijM = [0, 1, 2].map(() => new THREE.Matrix4()), rijP = [0, 1, 2].map(() => ({ p: new V3(), op: 0 })), RIJ = i => (3.75 + i * 2.6) * VLUCHT.S;
const scharnier = (uit, ouder, x, y, z, hoek) => uit.multiplyMatrices(ouder, rZm.makeRotationZ(hoek).setPosition(x, y, z));
function zetRendieren(dt, v) {
  const g = glad(.3, 7, v); if (v > 0) galop += dt * meng(1.05, 1.8, glad(2, TOP, v)); // passen per seconde, g = van stilstaan naar galop
  for (let i = 0; i < 3; i++) { rijP[i].op = frame(slee.l + RIJ(i), rijM[i], rijP[i].p); rijM[i].scale(sH.setScalar(VLUCHT.S)); } // elk paar volgt zelf de route
  RENDIER.forEach((r, n) => {
    const p = (galop + r.f) * TAU, t = uTijd.value + n * 2.1, zweef = rijP[r.rij].op;
    // de romp veert en kantelt één keer per pas, elk dier zweeft ook een beetje op zichzelf
    rZm.makeRotationZ(.085 * g * Math.sin(p + .4)).setPosition(Math.sin(t * .7) * .07 * g, .035 + g * (.2 + .075 * Math.sin(p - .9)) + Math.sin(t * 1.1) * .04 * zweef + Math.sin(t * 1.6) * .006, r.z + Math.sin(t * .9) * .03 * zweef); rRm.multiplyMatrices(rijM[r.rij], rZm);
    kudde.romp.setMatrixAt(n, rRm);
    // in galop knikt het hoofd tegen de romp in, in rust kijkt het rond en snuffelt af en toe aan de sneeuw
    const snuffel = demp((t * .8 + n * 3.7) % 17, 2, 4, 8, 10) * (1 - g);
    scharnier(rDm, rRm, RHALS[0], RHALS[1], 0, g * (-.12 - .13 * Math.sin(p - .1)) + .03 * Math.sin(t * .8) - snuffel * 1.02 + (1 - g) * .1); rDm.multiply(rZm.makeRotationY(Math.sin(t * .45 + n) * .35 * (1 - g) * (1 - snuffel)));
    kudde.hoofd.setMatrixAt(n, rDm);
    const schraap = n % 3 === 1 ? demp((t + n) % 11, 1, 1.4, 3.4, 3.8) * (1 - g) * Math.max(0, Math.sin(t * 4.5)) : 0; // met de hoef in de sneeuw
    for (let q = 0; q < 2; q++) {
      const z = q ? .15 : -.15, k = n * 2 + q;
      let f = p - TAU * (.5 + q * .13), zw = Math.sin(f), buig = Math.max(0, Math.cos(f)) ** 1.4; // naar voren zwaaien met gebogen knie, gestrekt terug
      scharnier(rDm, rRm, RSCHOUDER[0], RSCHOUDER[1], z, g * (.12 + .72 * zw + .2 * buig) + (q ? schraap * .75 : 0)); kudde.voorBoven.setMatrixAt(k, rDm);
      scharnier(rEm, rDm, 0, -.42, 0, g * (-.1 - 1.45 * buig - .25 * Math.max(0, -zw)) - (q ? schraap * 1.1 : 0)); kudde.voorOnder.setMatrixAt(k, rEm);
      f = p - TAU * q * .11; zw = Math.sin(f); buig = Math.max(0, Math.cos(f)) ** 1.4;
      scharnier(rDm, rRm, RHEUP[0], RHEUP[1], z, meng(-.26, -.3 + .66 * zw, g)); kudde.achterBoven.setMatrixAt(k, rDm);
      scharnier(rEm, rDm, 0, -.46, 0, meng(.26, .42 + .2 * zw + .75 * buig, g)); kudde.achterOnder.setMatrixAt(k, rEm);
    }
    tuig[n].copy(rRm);
  });
  for (const m of Object.values(kudde)) if (m.isInstancedMesh) m.instanceMatrix.needsUpdate = true;
}
/* ---------- Vertrekplaats van de slee ---------- */
// Plek naast de startbaan: l = afstand langs de route vanaf de slee, q = dwars erop (+ is weg van het dorp)
const strook = (l, q) => { const a = VLUCHT.start * Math.PI / 180 + l / VLUCHT.R, r = VLUCHT.R + q, x = Math.sin(a) * r, z = Math.cos(a) * r; return { x, z, a, y: hoogte(x, z) }; };
{
  const b = new Bouw(), licht = [], bij = (l, q, fn, dr = 0) => { const s = strook(l, q); b.met(s.x, s.y, s.z, s.a + dr, fn); return s; }; // in fn wijst +x mee met de route en +z weg van het dorp
  const toeval = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  // lichtjes in de sneeuw langs beide kanten van de baan
  for (let l = -12; l <= 28; l += 2) for (const q of [-2.3, 2.3]) {
    if (q < 0 && (l < 3.5 || l === 12) || q > 0 && (l > 5 && l < 11 || l < -5 && l > -11)) continue; // ruimte voor de vijver, de elfen en de weg
    const s = bij(l, q, () => { b.geo(new THREE.SphereGeometry(.2, 8, 5, 0, TAU, 0, Math.PI / 2), WIT, 0, -.03, 0); b.cil(.05, .07, .13, 0, .12, 0, GOUD, 8); b.bol(.065, 0, .29, 0, '#ffdf9a', {}, 'licht'); });
    licht.push({ p: new V3(s.x, s.y + .3, s.z), k: '#ffcf7a', f: l * .35 });
  }
  // zuurstokken met een dennenkoord, met openingen voor de elfen
  const stok = () => { for (let i = 0; i < 9; i++) { const u = i / 8, k = i % 2 ? '#f6ece0' : KERSTROOD, h = klem((u - .62) / .38, 0, 1) * Math.PI; b.cil(.055, .055, .15, (1 - Math.cos(h)) * .13, u < .62 ? u * 1.28 : .79 + Math.sin(h) * .14, 0, k, 8, { rz: -h }); } b.geo(new THREE.SphereGeometry(.17, 8, 5, 0, TAU, 0, Math.PI / 2), WIT, 0, -.02, 0); };
  const koord = (l1, l2, q) => { const n = 11; for (let i = 0; i <= n; i++) { const u = i / n, l = meng(l1, l2, u), s = strook(l, q), y = .56 - Math.sin(u * Math.PI) * .2; bij(l, q, () => { b.geo(new THREE.ConeGeometry(.075, .19, 6), i % 2 ? DENGROEN : '#2c7a50', 0, y, 0, { rz: 1.4 + i * .5, rx: i }); if (i % 4 === 2) b.bol(.055, 0, y - .07, .04, i % 8 === 2 ? '#e03048' : GOUD); }); if (i % 2) licht.push({ p: new V3(s.x, s.y + y + .02, s.z), k: BONT[i % 5], f: i }); } };
  for (const rij of [[-3, -1, 1, 3, 5], [11.3, 13.3, 15.3, 17.3]]) { for (const l of rij) bij(l, 2.32, stok); for (let i = 0; i < rij.length - 1; i++) koord(rij[i] + .1, rij[i + 1], 2.32); }
  // wegwijzer, van de weg en van boven goed leesbaar
  const bord = { x: 5.4, y: 0, z: 28.9, a: .12 };
  b.met(bord.x, bord.y, bord.z, bord.a, () => {
    for (const x of [-1.02, 1.02]) { b.cil(.08, .1, 3.05, x, -.1, 0, HOUT, 8); b.sneeuw(.24, .13, .24, x, 2.93, 0); b.geo(new THREE.SphereGeometry(.3, 9, 6, 0, TAU, 0, Math.PI / 2), WIT, x, -.05, 0); }
    b.doos(2.5, .82, .12, 0, 1.99, 0, '#7a4e32'); for (const y of [1.94, 2.78]) b.doos(2.58, .06, .17, 0, y, 0, GOUD); b.sneeuw(2.66, .2, .34, 0, 2.81, 0);
    for (let i = 0; i <= 16; i++) { const u = i / 16; b.geo(new THREE.ConeGeometry(.08, .2, 6), i % 2 ? DENGROEN : '#2c7a50', -1.2 + u * 2.4, 1.9 - Math.abs(Math.sin(u * Math.PI * 2)) * .13, .1, { rz: i * 1.3 }); if (i % 4 === 2) b.bol(.055, -1.2 + u * 2.4, 1.74, .15, i % 8 === 2 ? '#e03048' : GOUD); }
  });
  {
    const c = document.createElement('canvas'); c.width = 768; c.height = 220; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const teken = () => { g.fillStyle = '#8f1626'; g.fillRect(0, 0, 768, 220); g.strokeStyle = '#e8b54a'; g.lineWidth = 6; g.strokeRect(12, 12, 744, 196); g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 88px "Grenze Gotisch", serif'; g.fillText('Vertrek kerstman', 384, 90, 640); g.font = '700 42px "Alegreya Sans", sans-serif'; g.fillStyle = '#ffd58a'; g.fillText('Tik op de slee en vlieg mee', 384, 164, 640); t.needsUpdate = true; };
    teken(); Promise.all(['600 104px "Grenze Gotisch"', '700 42px "Alegreya Sans"'].map(f => document.fonts.load(f))).then(teken, () => {});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.42, .72), new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .28 })); m.position.set(bord.x + Math.sin(bord.a) * .075, bord.y + 2.4, bord.z + Math.cos(bord.a) * .075); m.rotation.y = bord.a; scene.add(m);
  }
  // hooi en een drinkbak bij de voorste rendieren
  bij(16.2, -3.1, () => {
    b.geo(new RoundedBoxGeometry(1.25, .6, .7, 2, .09), '#d8b052', 0, .3, 0, { ry: .15 }); for (const x of [-.32, .32]) b.geo(new RoundedBoxGeometry(.05, .62, .72, 1, .02), '#8a5a38', x, .3, -x * .15, { ry: .15 });
    for (let i = 0; i < 26; i++) b.doos(.02, .02, .3 + toeval(i) * .3, (toeval(i + 40) - .5) * 1.7, i < 10 ? .59 : .03 + toeval(i + 9) * .04, (toeval(i + 80) - .5) * (i < 10 ? .6 : 1.7), i % 2 ? '#e3c063' : '#c99f43', { ry: toeval(i + 20) * 6, rx: (toeval(i + 60) - .5) * .5 });
  });
  bij(14.35, -2.95, () => { b.doos(1.5, .1, .6, 0, .2, 0, '#7a4e32'); for (const z of [-.3, .3]) b.doos(1.6, .36, .08, 0, .2, z, '#8a5a38', { rx: z * .5 }); for (const x of [-.78, .78]) { b.doos(.08, .4, .62, x, .18, 0, '#7a4e32'); b.doos(.1, .22, .5, x * .8, 0, 0, HOUT); } b.doos(1.44, .02, .54, 0, .46, 0, '#7fb2d6'); });
  // stapel cadeaus en een zak brieven, klaar om in te laden
  const pak1 = (l, q, y, m, h, k, s, dr) => bij(l, q, () => { b.doos(m, h, m, 0, y, 0, k); b.doos(m + .02, h + .02, m * .16, 0, y, 0, s); b.doos(m * .16, h + .02, m + .02, 0, y, 0, s); for (const w of [-1, 1]) b.bol(m * .13, w * m * .13, y + h + .03, 0, s, { schaal: [1.25, .7, .6] }); }, dr);
  [[-1.1, -4.05, 0, .6, .5, '#2f7d57', '#ffe9a8', .2], [-.35, -4.2, 0, .56, .46, '#c22b3c', '#fff3dc', .8], [-.75, -4.15, .5, .46, .4, '#f0e6da', '#c22b3c', .5], [2.2, -4.1, 0, .6, .48, '#3f77ad', '#ffffff', .1], [2.95, -4.3, 0, .62, .5, '#2f9d8a', '#ffe9a8', .9], [3.7, -4.05, 0, .66, .54, '#e0a63c', '#c22b3c', .4], [2.6, -4.2, .5, .46, .38, '#d8263a', '#ffe9a8', .3], [3.35, -4.2, .52, .44, .38, '#8f3f7a', '#ffd0dc', .7]].forEach(a => pak1(...a));
  bij(.95, -4.5, () => { b.bol(.5, 0, .45, 0, '#8a5a38', { schaal: [1, 1, .9] }); b.cil(.3, .2, .22, 0, .84, 0, '#a06c45', 12); b.geo(new THREE.TorusGeometry(.22, .035, 6, 14), GOUD, 0, .87, 0, { rx: Math.PI / 2 }); for (let i = 0; i < 5; i++) b.doos(.24, .17, .015, (i - 2) * .07, 1, (i % 2) * .08 - .04, i % 2 ? '#fff6e6' : '#ffe1d2', { rz: (i - 2) * .22, ry: i * .6 }); });
  // begin- en eindpunt van de drager, en de sneeuwman die de elfen maken
  for (const [x, z] of [[-4.75, 21.3]]) b.met(x, 0, z, .4, () => { b.doos(.5, .42, .5, 0, 0, 0, '#c22b3c'); b.doos(.52, .44, .09, 0, 0, 0, '#fff3dc'); b.doos(.45, .36, .45, .55, 0, .1, '#2f7d57', { ry: .5 }); b.doos(.47, .38, .08, .55, 0, .1, '#ffe9a8', { ry: .5 }); b.doos(.36, .3, .36, .2, .42, 0, '#3f77ad', { ry: .3 }); b.doos(.38, .32, .07, .2, .42, 0, '#ffffff', { ry: .3 }); });
  b.met(-9.4, hoogte(-9.4, 42.9), 42.9, .1, () => {
    b.bol(.62, 0, .5, 0, WIT); b.bol(.45, 0, 1.3, 0, WIT); for (const y of [1.15, 1.35]) b.bol(.045, 0, y, .43, '#2a2430');
    for (const s of [-1, 1]) b.geo(new THREE.CylinderGeometry(.02, .035, .8, 5), '#5b3a2a', s * .68, 1.5, 0, { rz: -s * 1.05 });
    b.bol(.3, 1.35, .26, .5, WIT); b.cil(.17, .12, .26, .95, 0, .85, '#b9862f', 12); b.geo(new THREE.ConeGeometry(.045, .3, 8), '#ef7d2a', .93, .3, .85, { rz: .6 });
  });
  { const s = strook(4, 2), l = new THREE.PointLight('#ffc07a', 48, 20, 1.9); l.position.set(s.x, s.y + 4.6, s.z); l.userData.i = 48; scene.add(l); puntLichten.push(l); }
  b.klaar(scene);
  lampjes(licht.filter(q => !q.m), scene, .15, .8, .03); lampjes(licht.filter(q => q.m), scene, .8, .15, .12);
  const gloed = mergeGeometries([[.6, -1, 3.4], [5.6, 0, 3], [10.6, 0, 3], [15.5, -.6, 2.8], [-5, .6, 2.6]].map(([l, q, r]) => { const s = strook(l, q), v = new THREE.PlaneGeometry(r * 2, r * 2, 6, 6).rotateX(-Math.PI / 2).translate(s.x, 0, s.z), p = v.attributes.position, sterk = .4; for (let i = 0; i < p.count; i++) p.setY(i, hoogte(p.getX(i), p.getZ(i)) + .1); v.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(sterk), 3)); return v; }));
  scene.add(new THREE.Mesh(gloed, gloedMat));
}

/* ---------- Kerstelfen ---------- */
// Kleiner dan de dorpelingen: 1,1 hoog tot de haarlijn. Handen zoeken zelf hun plek (twee botjes per arm)
const elfen = [], elfDeel = {}, E = { heup: .43, dij: .19, scheen: .18, voet: .06, schouder: .735, arm: .17, pols: .165, nek: .8 };
{
  const GOED = '#ffffff', stang = (b, [x1, y1, z1], [x2, y2, z2], r1, r2, k, seg = 9) => { const a = new V3(x1, y1, z1), r = new V3(x2, y2, z2).sub(a), l = r.length(), g = new THREE.CylinderGeometry(r2, r1, l, seg); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(r, .5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), r.normalize()), new V3(1, 1, 1))); b.geo(g, k); };
  const zigzag = (b, r1, y1, r2, y2, n, k) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, h = Math.PI / n * 1.02, P = (r, y, w) => [Math.sin(w) * r, y, Math.cos(w) * r], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...P(r1, y1, a + h), ...P(r1, y1, a - h), ...P(r2, y2, a), ...P(r1, y1, a - h), ...P(r1, y1, a + h), ...P(r2, y2, a)], 3)); g.computeVertexNormals(); b.geo(g, k); } };
  const vormen = {
    tuniek(b) { b.cil(.115, .15, .17, 0, .6, 0, GOED, 18); b.cil(.148, .235, .26, 0, .345, 0, GOED, 18); b.bol(.118, 0, .765, 0, GOED, { schaal: [1.12, .55, .95] }); },
    kraag(b) { zigzag(b, .1, .8, .215, .705, 9, GOED); b.cil(.085, .115, .05, 0, .775, 0, GOED, 16); zigzag(b, .238, .362, .262, .27, 11, GOED); b.geo(new THREE.CylinderGeometry(.236, .242, .03, 20, 1, true), GOED, 0, .36, 0); },
    vast(b) { b.cil(.156, .162, .05, 0, .575, 0, '#3a2419', 20); b.doos(.075, .065, .025, 0, .567, .155, GOUD); b.doos(.04, .034, .03, 0, .583, .157, '#3a2419'); for (const y of [.655, .71]) b.bol(.013, 0, y, .148 - (y - .6) * .12, GOUD); b.bol(.02, 0, .705, .195, GOUD); },
    huid(b) {
      b.cil(.05, .055, .09, 0, -.02, 0, GOED, 10); b.bol(.135, 0, .15, 0, GOED, { schaal: [.96, 1.04, .96] }); b.bol(.06, 0, .065, .06, GOED, { schaal: [1.1, .7, .9] }); b.bol(.021, 0, .14, .135, GOED, { schaal: [.95, .85, 1.15] });
      for (const s of [-1, 1]) { b.geo(new THREE.ConeGeometry(.036, .15, 8), GOED, s * .165, .185, -.015, { rz: -s * 1.08, ry: s * .35, schaal: [1, 1, .5] }); b.bol(.034, s * .125, .145, -.005, GOED, { schaal: [.8, 1.1, .5] }); }
    },
    gezicht(b) {
      for (const s of [-1, 1]) { b.bol(.0235, s * .048, .172, .113, '#fffdf8', { schaal: [.9, 1.1, .5] }); b.bol(.0135, s * .046, .17, .1235, s ? '#3b6b52' : '', { schaal: [1, 1.1, .5] }); b.bol(.0068, s * .045, .171, .1298, '#17131a'); b.bol(.0028, s * .045 + .004, .176, .1345, '#ffffff'); b.bol(.027, s * .08, .118, .1, '#f0907f', { schaal: [1, .7, .4] }); }
      b.geo(new THREE.TorusGeometry(.034, .0062, 6, 14, Math.PI * .8), '#a8323a', 0, .112, .123, { rz: Math.PI * 1.1, rx: -.18 });
    },
    haarKort(b) { b.geo(new THREE.SphereGeometry(.142, 16, 10, 0, TAU, 0, 1.75), GOED, 0, .158, -.014, { rx: -.42 }); for (let i = 0; i < 7; i++) { const h = (i - 3) * .3; b.bol(.032, Math.sin(h) * .117, .232 + (i % 2) * .008, Math.cos(h) * .112, GOED, { schaal: [1.15, .8, .7] }); } for (const s of [-1, 1]) { b.bol(.03, s * .122, .15, .035, GOED, { schaal: [.6, 1.5, .8] }); b.geo(new THREE.CapsuleGeometry(.0065, .028, 3, 6), GOED, s * .048, .213, .122, { rz: Math.PI / 2 - s * .2 }); } },
    haarLang(b) { b.geo(new THREE.SphereGeometry(.143, 16, 10, 0, TAU, 0, 1.95), GOED, 0, .158, -.016, { rx: -.42 }); for (const s of [-1, 1]) { b.bol(.05, s * .05, .24, .1, GOED, { schaal: [1.3, .6, .6] }); for (let i = 0; i < 6; i++) b.bol(.033 - i * .0022, s * (.128 + Math.min(i, 3) * .006), .1 - i * .045, .025 + i * .012, GOED, { schaal: [1, .85, 1] }); b.bol(.016, s * .146, -.158, .09, GOED); b.geo(new THREE.CapsuleGeometry(.0055, .026, 3, 6), GOED, s * .048, .214, .122, { rz: Math.PI / 2 - s * .24 }); } },
    muts(b) { const P = [[0, .235, -.01, .142], [0, .32, -.015, .118], [.012, .4, -.035, .09], [.04, .465, -.07, .062], [.09, .5, -.11, .038], [.145, .49, -.14, .018]]; for (let i = 0; i < 5; i++) { const [x, y, z, r] = P[i], [x2, y2, z2, r2] = P[i + 1]; stang(b, [x, y, z], [x2, y2, z2], r, r2, GOED, 16); if (i) b.bol(r * .99, x, y, z, GOED); } b.bol(.018, .145, .49, -.14, GOED); },
    mutsVast(b) { b.geo(new THREE.TorusGeometry(.137, .031, 8, 22), '#fbf7f2', 0, .24, -.01, { rx: Math.PI / 2 + .06 }); b.bol(.03, .152, .462, -.143, GOUD); b.bol(.009, .152, .435, -.143, '#6b4a14'); },
    arm(b) { b.bol(.062, 0, 0, 0, GOED); stang(b, [0, 0, 0], [0, -E.arm, 0], .058, .046, GOED); b.bol(.046, 0, -E.arm, 0, GOED); },
    pols(b) { stang(b, [0, 0, 0], [0, -.115, 0], .046, .05, GOED); },
    want(b) { b.geo(new THREE.TorusGeometry(.047, .017, 6, 14), '#fbf7f2', 0, -.115, 0, { rx: Math.PI / 2 }); b.bol(.042, 0, -.16, 0, '#7a4a2e', { schaal: [.8, 1.15, .95] }); b.bol(.018, 0, -.145, .038, '#7a4a2e', { schaal: [.8, 1.4, .8] }); },
    schoen(b) { b.bol(.055, 0, -.035, .02, GOED, { schaal: [.95, .72, 1.35] }); b.cil(.044, .05, .05, 0, -.035, -.005, GOED, 12); const P = [[0, -.04, .075, .034], [0, -.036, .12, .026], [0, -.012, .152, .018], [0, .018, .15, .012], [0, .03, .13, .008]]; for (let i = 0; i < 4; i++) { stang(b, P[i].slice(0, 3), P[i + 1].slice(0, 3), P[i][3], P[i + 1][3], GOED, 8); b.bol(P[i + 1][3], ...P[i + 1].slice(0, 3), GOED); } },
    schoenVast(b) { b.bol(.0185, 0, .04, .122, GOUD); b.geo(new THREE.TorusGeometry(.044, .014, 6, 14), '#fbf7f2', 0, .018, -.005, { rx: Math.PI / 2 }); }
  };
  const been = (kl, l, r1, r2) => b => { const n = 6; for (let i = 0; i < n; i++) stang(b, [0, -i / n * l, 0], [0, -(i + 1) / n * l - .002, 0], meng(r1, r2, i / n), meng(r1, r2, (i + 1) / n), i % 2 ? '#fbf6ee' : kl, 10); };
  for (const [n, k] of [['R', '#c3192b'], ['G', '#23784e']]) { vormen['dij' + n] = been(k, E.dij, .068, .05); vormen['scheen' + n] = been(k, E.scheen, .05, .038); }
  const R = '#bf1f30', G = '#1f7a4c', D = '#155c3a', W = '#fbf2e2', Y = '#e8b54a';
  // rol, kleding (tuniek, kraag, muts), haar en kleur, huid
  [['laadt', G, R, G, 0, '#7a3f1e', '#f2c4a2', { l: -.75, q: -3.35, n: 0 }], ['laadt', R, W, R, 1, '#d99a3a', '#f0bb98', { l: 2.6, q: -3.4, n: 1 }], ['borstelt', D, Y, D, 0, '#2b1c18', '#a86d48', { l: 8.05, q: -1.66, veilig: -3.0 }], ['voert', R, G, G, 1, '#b5431f', '#f4cdb0', { l: 12.75, q: -1.78, veilig: -3.1 }],
    ['ladder', R, W, R, 0, '#b97a2c', '#f3c7a6', { g: 330 }], ['hangt', G, W, G, 1, '#4a2a1a', '#c98e68', { g: 17 }], ['draagt', G, Y, R, 0, '#c0562a', '#f2c4a2', {}], ['trein', R, G, R, 0, '#3a2418', '#e8b48e', {}], ['veegt', D, R, R, 1, '#8a4a24', '#f0bb98', {}],
    ['gooit', R, W, G, 0, '#d99a3a', '#f4cdb0', { x: -6.3, z: 46.3, n: 0 }], ['gooit', G, R, R, 1, '#2b1c18', '#8d5a3c', { x: -12.4, z: 46.7, n: 1 }], ['klopt', G, W, G, 1, '#b5431f', '#f2c4a2', {}], ['rolt', R, Y, R, 0, '#7a3f1e', '#e8b48e', {}], ['klapt', G, R, G, 0, '#9a9088', '#f0bb98', { x: -3.35, z: 18.9 }]
  ].forEach(([rol, tuniek, kraag, muts, lang, haar, huid, extra], i) => elfen.push({ rol, i, f: i * 1.73, s: 1 + ((i * 7) % 5 - 2) * .018, tuniek, kraag, muts, lang, haar, huid, sok: i % 2 ? 'G' : 'R', k: 0, p: new V3(), hand: [null, null], actie: -9, ...extra }));
  const n = elfen.length, dubbel = ['arm', 'pols', 'want', 'schoen', 'schoenVast', 'dijR', 'dijG', 'scheenR', 'scheenG'], c = new THREE.Color();
  for (const [naam, fn] of Object.entries(vormen)) { const b = new Bouw(); fn(b); const m = elfDeel[naam] = new THREE.InstancedMesh(mergeGeometries(b.vast), popMat, n * (dubbel.includes(naam) ? 2 : 1)); m.frustumCulled = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  elfen.forEach((e, i) => {
    for (const [d, k] of [['tuniek', e.tuniek], ['kraag', e.kraag], ['huid', e.huid], ['muts', e.muts], ['haarKort', e.haar], ['haarLang', e.haar]]) elfDeel[d].setColorAt(i, c.set(k));
    for (const q of [0, 1]) { elfDeel.arm.setColorAt(i * 2 + q, c.set(e.tuniek)); elfDeel.pols.setColorAt(i * 2 + q, c); elfDeel.schoen.setColorAt(i * 2 + q, c.set(i % 3 ? '#8a2433' : '#2a5c40')); }
  });
  elfDeel.vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.27, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b2b55', transparent: true, opacity: .28, depthWrite: false }), n); elfDeel.vlek.frustumCulled = false; scene.add(elfDeel.vlek);
}
// Losse spullen in elfenhanden
const elfSpul = {};
{
  const los = (naam, fn) => { const b = new Bouw(), m = new THREE.Group(); fn(b); b.klaar(m, false, popMat); m.matrixAutoUpdate = false; m.traverse(o => { o.frustumCulled = false; }); scene.add(m); elfSpul[naam] = m; };
  const cadeau = (b, m, h, k, l, y = 0, dr = 0) => b.met(0, y, 0, dr, () => { b.doos(m, h, m, 0, 0, 0, k); b.doos(m + .012, h + .012, m * .17, 0, -.003, 0, l); b.doos(m * .17, h + .012, m + .012, 0, -.003, 0, l); for (const w of [-1, 1]) b.bol(m * .14, w * m * .14, h + .02, 0, l, { schaal: [1.2, .7, .6] }); });
  los('pakje0', b => cadeau(b, .3, .26, '#d8263a', '#ffe9a8')); los('pakje1', b => cadeau(b, .28, .28, '#3f8fdc', '#ffffff'));
  los('stapel', b => { cadeau(b, .36, .22, '#2f7d57', '#ffe9a8'); cadeau(b, .3, .2, '#d8263a', '#fff3dc', .225, .25); cadeau(b, .24, .18, '#e0a63c', '#8f3f7a', .43, -.2); });
  los('borstel', b => { b.doos(.14, .035, .07, 0, 0, 0, '#8a5a38'); b.doos(.13, .035, .06, 0, -.033, 0, '#e9d9b8'); });
  los('wortel', b => { b.geo(new THREE.ConeGeometry(.024, .2, 8), '#ef7d2a', 0, 0, .1, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) b.geo(new THREE.ConeGeometry(.012, .1, 5), '#3f9a4a', (i - 1.5) * .014, .01, -.05, { rx: -Math.PI / 2 + (i - 1.5) * .15 }); });
  los('bal0', b => { b.bol(.075, 0, 0, 0, GOUD); b.cil(.02, .02, .03, 0, .07, 0, '#f6ece0', 8); }); los('bal1', b => { b.bol(.075, 0, 0, 0, '#e0263c'); b.cil(.02, .02, .03, 0, .07, 0, GOUD, 8); });
  los('bezem', b => { b.cil(.016, .016, 1.05, 0, .2, 0, '#a9774a', 8); b.cil(.03, .085, .2, 0, .03, 0, '#d8b052', 10, { schaal: [1.5, 1, .7] }); b.cil(.036, .036, .025, 0, .2, 0, KERSTROOD, 10); });
  los('worp', b => b.bol(.075, 0, 0, 0, WIT)); los('worp1', b => b.bol(.075, 0, 0, 0, WIT));
  los('rolbal', b => { const g = new THREE.SphereGeometry(.38, 26, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .045 * (Math.sin(x * 17 + y * 9) + Math.sin(y * 15 - z * 11) + Math.sin(z * 19 + x * 7)) * .8; p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); b.geo(g, WIT); for (let i = 0; i < 9; i++) b.bol(.05, Math.sin(i * 2.4) * Math.cos(i * 1.3) * .355, Math.sin(i * 1.3) * .355, Math.cos(i * 2.4) * Math.cos(i * 1.3) * .355, '#d3def2'); });
  // de ladder staat tussen de pakjes en leunt tegen de onderste takken
  const e = elfen.find(q => q.rol === 'ladder'), a = e.g * Math.PI / 180; e.a = a; const b = new Bouw();
  b.met(Math.sin(a) * 4.2, 0, Math.cos(a) * 4.2, a, () => b.met(0, 0, 0, 0, () => { for (const s of [-1, 1]) b.doos(.055, 2.35, .06, s * .2, 0, 0, '#a9774a'); for (let i = 0; i < 8; i++) b.doos(.4, .035, .05, 0, .22 + i * .28, 0, '#8a5a38'); }, -.22));
  b.klaar(scene);
}
const eW = new THREE.Matrix4(), eT = new THREE.Matrix4(), eM = new THREE.Matrix4(), eL = new THREE.Matrix4(), eB = new THREE.Matrix4(), eNul = new THREE.Matrix4().makeScale(0, 0, 0), eS = new V3(), eD = new V3(), eE = new V3(), eQ = new THREE.Quaternion(), eO = new V3(0, -1, 0), eH1 = new V3(1, 1, 1), eV = new V3();
let elfWeg = 0;
const elfHand = [new V3(), new V3()], elfHandWereld = [new THREE.Matrix4(), new THREE.Matrix4()];
function zetElf(e, buk, op, t) { // houding H toepassen, voeten op de grond, handen naar hun doel
  const i = e.i, reik = k => (E.dij * Math.cos(H.b[k][0]) + E.scheen * Math.cos(H.b[k][0] + H.b[k][1])) * Math.cos(H.b[k][2]) + E.voet;
  const y = (op === null ? hoogte(H.x, H.z) + .035 : op) + (e.zit ? 0 : Math.max(reik(0), reik(1)) - E.heup) + H.y;
  maakM(eW, H.x, y, H.z, H.lx, H.ry, H.lz, e.s); if (e.ouder) eW.premultiply(e.ouder);
  maakM(eT, 0, E.heup, 0, buk, 0, 0).premultiply(eW); eT.multiply(maakM(eM, 0, -E.heup, 0, 0, H.romp, 0).setPosition(0, -E.heup, 0));
  for (const d of ['tuniek', 'kraag', 'vast']) elfDeel[d].setMatrixAt(i, eT);
  maakM(eM, 0, E.nek, 0, H.hx - (H.lx + buk) * .55, H.hy, H.hz).premultiply(eT); for (const d of ['huid', 'gezicht', 'muts', 'mutsVast']) elfDeel[d].setMatrixAt(i, eM); elfDeel.haarKort.setMatrixAt(i, e.lang ? eNul : eM); elfDeel.haarLang.setMatrixAt(i, e.lang ? eM : eNul);
  for (const k of [0, 1]) {
    const q = k ? 1 : -1, n = i * 2 + k, h = H.b[k];
    maakM(eL, q * .068, E.heup, 0, h[0], 0, q * h[2]).premultiply(eW); elfDeel['dij' + e.sok].setMatrixAt(n, eL); elfDeel['dij' + (e.sok === 'R' ? 'G' : 'R')].setMatrixAt(n, eNul);
    maakM(eM, 0, -E.dij, 0, h[1], 0, 0).premultiply(eL); elfDeel['scheen' + e.sok].setMatrixAt(n, eM); elfDeel['scheen' + (e.sok === 'R' ? 'G' : 'R')].setMatrixAt(n, eNul);
    const plat = klem(-(h[0] + h[1]) * .8, -.7, .7); maakM(eL, 0, -E.scheen, 0, plat, q * .12, 0).premultiply(eM); elfDeel.schoen.setMatrixAt(n, eL); elfDeel.schoenVast.setMatrixAt(n, eL);
    // arm
    eS.set(q * .125, E.schouder, 0); const doel = elfHand[k], a = H.a[k];
    // zonder doel volgt de hand de gewone armhoeken
    const v = eV.set(0, -E.arm, 0).applyEuler(eH.set(a[0], 0, q * a[1], 'YXZ')); eE.copy(eS).add(v); const vrij = eD.set(0, -E.pols, 0).applyEuler(eH.set(a[2], 0, 0)).applyEuler(eH.set(a[0], 0, q * a[1], 'YXZ')).add(eE);
    const w = e.hand[k] ?? 0; if (w > 0) { vrij.lerp(doel, w); const r = vrij.clone().sub(eS), l = klem(r.length(), .1, E.arm + E.pols - .004), u = r.normalize(), m = (E.arm ** 2 - E.pols ** 2 + l * l) / (2 * l), hh = Math.sqrt(Math.max(0, E.arm ** 2 - m * m)), wijs = new V3(q * .75, -.75, -.45); wijs.addScaledVector(u, -wijs.dot(u)).normalize(); const el = eS.clone().addScaledVector(u, m).addScaledVector(wijs, hh); eE.lerp(el, w); vrij.copy(eS).addScaledVector(u, l); }
    eD.subVectors(eE, eS).normalize(); eM.compose(eS, eQ.setFromUnitVectors(eO, eD), eH1).premultiply(eT); elfDeel.arm.setMatrixAt(n, eM);
    const r2 = vrij.sub(eE).normalize(); eM.compose(eE, eQ.setFromUnitVectors(eO, r2), eH1).premultiply(eT); elfDeel.pols.setMatrixAt(n, eM); elfDeel.want.setMatrixAt(n, eM);
    elfHandWereld[k].copy(eM).multiply(eL.makeTranslation(0, -.165, 0));
  }
  const g = op === null && !e.ouder ? hoogte(H.x, H.z) + .08 : -5; maakM(eM, H.x, g, H.z, 0, 0, 0, e.s * (1 - klem(H.y, 0, .5) * .7)); elfDeel.vlek.setMatrixAt(i, eM); e.p.setFromMatrixPosition(eW).add(eV.set(0, .7, 0));
}
const aanSpul = (naam, m) => { elfSpul[naam].matrix.copy(m); elfSpul[naam].matrixWorldNeedsUpdate = true; elfSpul[naam].visible = true; };
const hoekNaar = (a, b, w) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * w;
function elfLoopt(x1, z1, x2, z2, u, achteruit) { // wandelt van punt naar punt, stappen horen bij de afstand
  const l = Math.hypot(x2 - x1, z2 - z1), e = glad(0, 1, u), k = Math.min(glad(0, .15, u), 1 - glad(.85, 1, u)); H.x = meng(x1, x2, e); H.z = meng(z1, z2, e); const y = H.y; stap((achteruit ? -1 : 1) * e * l / .84 * TAU, k); H.y = y; return Math.atan2(x2 - x1, z2 - z1) + (achteruit ? Math.PI : 0);
}
function zetElfen(t, dt) {
  const vliegt = slee.t >= 0; elfWeg = klem(elfWeg + (vliegt ? dt / 1.15 : -dt / 1.9), 0, 1); const weg = glad(0, 1, elfWeg), w = uDans.value;
  for (const n of ['pakje0', 'pakje1']) elfSpul[n].visible = false;
  for (const e of elfen) {
    rust(); e.hand[0] = e.hand[1] = 0; let buk = 0, op = null, feest = w, zwaait = 0, na = null; const f = e.f, adem = Math.sin(t * 1.8 + f) * .004;
    H.hy = Math.sin(t * .5 + f) * .3; H.hx = Math.sin(t * .8 + f) * .05; const g = Math.sin(t * .6 + f); H.lz = g * .03; H.b[0][1] += Math.max(0, g) * .16; H.b[0][0] -= Math.max(0, g) * .08; H.b[1][1] += Math.max(0, -g) * .16; H.b[1][0] -= Math.max(0, -g) * .08; H.y = adem;
    if (e.rol === 'laadt') { // pakje van de stapel, naar de slee, erin leggen en terug
      const A = strook(e.l, e.q), B = strook(.5, -1.72), T = 11; if (elfWeg > 0 && !e.stil) { e.stil = { x: e.x ?? A.x, z: e.z ?? A.z, ry: e.ry ?? A.a + Math.PI }; } if (elfWeg === 0) { if (e.stil) { e.stil = null; e.k = e.n * T / 2 + 9.4; } e.k += dt; }
      const naarSlee = A.a, stapel = A.a + Math.PI;
      if (e.stil) { const u = Math.min(1, elfWeg * 1), d = Math.hypot(A.x - e.stil.x, A.z - e.stil.z); H.x = A.x; H.z = A.z; if (d > .1 && u < 1 && vliegt) elfLoopt(e.stil.x, e.stil.z, A.x, A.z, u, true); H.ry = hoekNaar(e.stil.ry, naarSlee, glad(0, .5, u)); zwaait = weg; }
      else {
        const k = (e.k + (e.start ??= e.n * T / 2)) % T, u1 = klem((k - 1.9) / 2.3, 0, 1), u2 = klem((k - 6.2) / 2.3, 0, 1), heeft = k > .95 && k < 5.25; let ry;
        if (k < 1.9) { H.x = A.x; H.z = A.z; buk = demp(k, .15, .85, 1, 1.7) * .75; ry = hoekNaar(stapel, naarSlee, glad(1.15, 1.9, k)); if (k > 1.2) { const y = H.y; stap(k * 8, .35 * demp(k, 1.2, 1.4, 1.7, 1.9)); H.y = y; } }
        else if (k < 4.2) { elfLoopt(A.x, A.z, B.x, B.z, u1); ry = Math.atan2(B.x - A.x, B.z - A.z); ry = hoekNaar(naarSlee, ry, demp(u1, 0, .2, .75, 1)); }
        else if (k < 6.2) { H.x = B.x; H.z = B.z; ry = hoekNaar(naarSlee, stapel, glad(5.5, 6.2, k)); if (k > 5.5) { const y = H.y; stap(k * 8, .35 * demp(k, 5.5, 5.7, 6, 6.2)); H.y = y; } }
        else { elfLoopt(B.x, B.z, A.x, A.z, u2); ry = Math.atan2(A.x - B.x, A.z - B.z); ry = hoekNaar(stapel, ry, demp(u2, 0, .2, .75, 1)); if (k > 8.6) { H.y += Math.abs(Math.sin((k - 8.6) * 6)) * .09 * demp(k, 8.6, 8.8, 9.6, 9.9); zwaai(t, 1, demp(k, 8.6, 8.9, 10, 10.5)); H.hy *= 1 - demp(k, 8.6, 8.9, 10, 10.5); } }
        H.ry = ry; const til = demp(k, 4.2, 4.75, 5.3, 5.8), pak = demp(k, .3, .85, 5.2, 5.6); H.hx -= til * .3; H.hy *= 1 - pak * .8; H.y += til * .05;
        const y = meng(meng(.62, .52, buk / .75), .96, til), z = meng(.27, .3, til); for (const q of [0, 1]) { elfHand[q].set(q ? .155 : -.155, y, z); e.hand[q] = pak; }
        if (heeft) na = () => aanSpul('pakje' + e.n, eM.copy(eT).multiply(eL.makeTranslation(0, y - .1, z + .05))); feest *= .35;
      }
      e.x = H.x; e.z = H.z; e.ry = H.ry;
    } else if (e.rol === 'borstelt' || e.rol === 'voert') {
      const A = strook(e.l, e.q), B = strook(e.l, e.veilig); if (vliegt || elfWeg < 1) elfLoopt(A.x, A.z, B.x, B.z, elfWeg, vliegt); H.x = meng(A.x, B.x, weg); H.z = meng(A.z, B.z, weg); H.ry = A.a; const bezig = 1 - glad(0, .35, elfWeg); zwaait = glad(.5, 1, elfWeg);
      if (e.rol === 'borstelt') { const s = Math.sin(t * 3.1), h = Math.sin(t * .5) * .5; H.hy = -h * .6 * bezig; H.hx = -.12; elfHand[1].set(.02 + s * .13 + h * .06, .93 + Math.cos(t * 3.1) * .035, .33); elfHand[0].set(-.16, .84, .32); e.hand[1] = bezig; e.hand[0] = bezig; H.romp = s * .08 * bezig; H.lx = .05 * bezig; H.y += .02 * bezig; }
      else { H.ry -= .15 * bezig; elfHand[1].set(.03, .97 + Math.sin(t * 2.2) * .015, .24); e.hand[1] = bezig; H.hx = -.1; H.hy = Math.sin(t * .7) * .12; H.a[0] = [-.35, .3, -1]; }
      const wat = e.rol === 'borstelt' ? 'borstel' : 'wortel'; na = () => aanSpul(wat, eM.copy(elfHandWereld[1]).multiply(maakM(eL, 0, -.03, .03, e.rol === 'borstelt' ? -1.4 : .6, 0, 0))); feest *= .4;
    } else if (e.rol === 'ladder') { // staat op de vijfde sport en hangt een bal in de boom
      const r = 4.2 - Math.sin(.22) * 1.06 + .1; H.x = Math.sin(e.a) * r; H.z = Math.cos(e.a) * r; H.ry = e.a + Math.PI; op = 1.075; H.lx = 0; H.lz = 0; H.b = [[-.06, .1, .02], [-.5, .95, .02]]; const p = demp((t + f) % 9, 1, 2.4, 5.5, 6.8), s = Math.sin(t * 1.3) * .03; buk = .06 + p * .1; H.hx = -.3 * p; H.hy = -.35 * p + .3 * (1 - p) * Math.sin(t * .6);
      elfHand[0].set(-.19, .66, .24); e.hand[0] = 1; elfHand[1].set(meng(.12, .2, p) + s, meng(.62, 1.02, p), meng(.2, .27, p)); e.hand[1] = 1; na = () => aanSpul('bal0', eM.copy(elfHandWereld[1]).multiply(eL.makeTranslation(0, -.09, .02))); feest *= .15;
    } else if (e.rol === 'hangt') {
      const a = e.g * Math.PI / 180, k = (t + f) % 10, p = demp(k, .5, 1.6, 5.4, 6.4), r = 4.12; H.x = Math.sin(a) * r; H.z = Math.cos(a) * r; H.ry = a + Math.PI; H.y += p * .035; H.hx = -.42 * p; H.hy *= 1 - p; H.lx = .04 * p; const s = Math.sin(t * 2.4) * .02 * p;
      for (const q of [0, 1]) { elfHand[q].set(q ? .06 + s : -.07 + s, 1.02, .2); e.hand[q] = p; } if (k > 6.6) { const c = demp(k, 6.7, 7, 8.8, 9.4); for (const q of [0, 1]) { elfHand[q].set((q ? 1 : -1) * (.04 + Math.abs(Math.sin(t * 9)) * .07), .8, .27); e.hand[q] = c; } H.y += Math.abs(Math.sin(t * 6)) * .05 * c; } na = () => aanSpul('bal1', eM.copy(elfHandWereld[1]).multiply(eL.makeTranslation(-.04, -.05, .05))); if (k > 6.4) na = () => aanSpul('bal1', maakM(eM, Math.sin(a) * 3.93, 1.17, Math.cos(a) * 3.93, 0, 0, 0)); feest *= .6;
    } else if (e.rol === 'draagt') { // brengt pakjes van het podium naar de slee
      const A = [-3.75, 21.4], B = [-3.75, 28.7], T = 25, k = (t + 4) % T, heen = k < T / 2, u = heen ? k : k - T / 2, x = klem((u - 2.2) / 7.4, 0, 1), [P, Q] = heen ? [A, B] : [B, A]; const kop = elfLoopt(P[0], P[1], Q[0], Q[1], x), vorig = kop + Math.PI; const pl = heen ? [-4.75, 21.3] : [-4.4, 29.6], kijk = Math.atan2(pl[0] - P[0], pl[1] - P[1]), eind = heen ? [-4.4, 29.6] : [-4.75, 21.3], ek = Math.atan2(eind[0] - Q[0], eind[1] - Q[1]);
      H.ry = u < 2.2 ? hoekNaar(kijk, kop, glad(1.2, 2.2, u)) : hoekNaar(kop, ek, glad(9.4, 10, u)); if (u > 1.2 && u < 2.2) { const y = H.y; stap(u * 8, .35 * demp(u, 1.2, 1.4, 2, 2.2)); H.y = y; }
      const heeft = heen ? u > .75 && u < 11 : false; buk = (heen ? demp(u, .1, .7, .8, 1.3) : 0) * .7 + (heen ? demp(u, 10.1, 10.8, 11.1, 11.8) * .7 : 0); const vast = heen ? demp(u, .2, .7, 11, 11.5) : 0; H.lx -= vast * .07; H.hy = meng(H.hy, Math.sin(t * .9) * .5, vast); H.hz = vast * .12;
      for (const q of [0, 1]) { elfHand[q].set(q ? .15 : -.15, .5, .25); e.hand[q] = vast; } if (heeft) na = () => aanSpul('stapel', eM.copy(eT).multiply(maakM(eL, 0, .47 , .27, 0, 0, Math.sin(t * 6) * .012))); else elfSpul.stapel.visible = false; if (!heen) zwaai(t, 1, demp(x, .3, .36, .55, .62)); feest *= .3;
    } else if (e.rol === 'trein') { // zit op het dak van de laatste wagon
      e.ouder = trein.delen.at(-1).g.updateMatrixWorld() || trein.delen.at(-1).g.matrixWorld; e.zit = true; op = 3.04 - E.heup * e.s; H.x = -.9; H.z = .8; H.ry = 0; H.lz = Math.sin(t * 2.1) * .03; const sw = Math.sin(t * 2.6) * .28; H.b = [[-1.5, 1.35 + sw, .06], [-1.5, 1.35 - sw, .06]]; H.a[0] = [.1, .45, -.1]; zwaai(t, 1, demp(t % 9, .5, 1, 6.5, 7.2)); H.hx = -.05; H.hy = Math.sin(t * .6) * .5; feest = 0; H.y += Math.abs(Math.sin(uSlag.value * Math.PI)) * .05 * w;
    } else if (e.rol === 'veegt') {
      const T = 26, k = t % T, heen = k < T / 2, u = klem((heen ? k : k - T / 2) / (T / 2 - 1.4), 0, 1), z1 = heen ? 23.8 : 27.4, z2 = heen ? 27.4 : 23.8, l = 3.6 * (u - Math.sin(u * TAU * 5) / (TAU * 5)); H.x = 5 + Math.sin(u * Math.PI) * .25; H.z = meng(z1, z2, l / 3.6); const y = H.y; stap(l / .84 * TAU, .45 * (1 - glad(.97, 1, u))); H.y = y; H.ry = (heen ? 0 : Math.PI) + (u >= 1 ? glad(T / 2 - 1.3, T / 2, heen ? k : k - T / 2) * Math.PI : 0);
      const s = Math.sin(t * 2.42); buk = .2; H.romp = s * .32; H.hx = .05; H.hy = -s * .2; elfHand[1].set(.08, .78, .17); elfHand[0].set(.05 + s * .055, .6, .27); e.hand[0] = e.hand[1] = 1;
      const vx = H.x, vz = H.z, vr = H.ry; na = () => { const a = new V3().setFromMatrixPosition(elfHandWereld[1]), voor = .47, opzij = -s * .27, laag = new V3(vx + Math.sin(vr) * voor + Math.cos(vr) * opzij, 0, vz + Math.cos(vr) * voor - Math.sin(vr) * opzij); laag.y = hoogte(laag.x, laag.z) + .05; const r = a.sub(laag).normalize(); aanSpul('bezem', eM.compose(laag, eQ.setFromUnitVectors(eV.set(0, 1, 0), r), eH1)); if (Math.random() < dt * 9 * Math.abs(Math.cos(t * 2.42))) schiet(laag, willekeur(-.6, .6) + Math.cos(t * 2.42) * (heen ? 1 : -1), willekeur(.4, 1), willekeur(-.4, .4), '#ffffff', .7, .1, 1); }; feest *= .3;
    } else if (e.rol === 'gooit') { // sneeuwballengevecht, om de beurt
      const ander = e.n ? elfen[9] : elfen[10], T = 6.4, k = (t + e.n * T / 2) % T, raak = (t + (1 - e.n) * T / 2) % T; H.x = e.x + Math.sin(t * .7 + f) * .25; H.z = e.z + Math.cos(t * .9 + f) * .2; H.ry = Math.atan2(ander.x - e.x, ander.z - e.z); H.hy = 0;
      const raap = demp(k, 0, .5, .8, 1.3), kneed = demp(k, 1, 1.4, 2, 2.3), haal = demp(k, 2, 2.5, 2.62, 2.8), werp = demp(k, 2.62, 2.75, 3, 3.5); buk = raap * .85 + werp * .3; H.b[0] = [H.b[0][0] - raap * .7 - haal * .5, H.b[0][1] + raap * 1.2 + haal * .7, .06]; H.b[1] = [H.b[1][0] - raap * .7, H.b[1][1] + raap * 1.2, .06]; H.romp = haal * .7 - werp * .5;
      for (const q of [0, 1]) if (raap > 0 || kneed > 0) { elfHand[q].set(q ? .06 : -.06, meng(.72 + Math.sin(t * 13) * .012 * (q ? 1 : -1), .42, raap), .27); e.hand[q] = Math.max(raap, kneed); }
      H.a[0] = [meng(H.a[0][0], -1.3, haal), .3, -.2]; H.a[1] = [meng(meng(H.a[1][0], -3.6, haal), -1.1, werp), .25, meng(meng(H.a[1][2], -1.2, haal), -.1, werp)];
      const au = demp(raak, 3.42, 3.5, 3.9, 4.4), lach = demp(raak, 4, 4.3, 5.4, 5.8); H.lx -= au * .22; H.hx -= au * .25; for (const q of [0, 1]) { H.a[q][0] -= au * 1.2; H.a[q][1] += au * .7; } H.y += Math.abs(Math.sin(t * 8)) * .05 * lach; if (k > 4.4 && k < 5.6) { const j = demp(k, 4.4, 4.6, 5.3, 5.6); for (const q of [0, 1]) H.a[q] = [meng(H.a[q][0], -.2, j), meng(H.a[q][1], 2.6, j), -.2]; H.y += Math.abs(Math.sin(t * 8)) * .1 * j; }
      const naam = e.n ? 'worp1' : 'worp'; na = () => { const bal = elfSpul[naam]; if (k > .7 && k < 2.72) { aanSpul(naam, eM.copy(elfHandWereld[1]).multiply(eL.makeTranslation(0, -.05, .04))); e.van = (e.van || new V3()).setFromMatrixPosition(bal.matrix); } else if (k >= 2.72 && k < 3.44 && e.van) { const u = (k - 2.72) / .72, d = eV.set(ander.x, hoogte(ander.x, ander.z) + .72, ander.z); aanSpul(naam, eM.makeTranslation(meng(e.van.x, d.x, u), meng(e.van.y, d.y, u) + Math.sin(u * Math.PI) * .9, meng(e.van.z, d.z, u))); e.los = true; } else { bal.visible = false; if (e.los && k < 4) for (let n = 0; n < 16; n++) schiet(new V3(ander.x, hoogte(ander.x, ander.z) + .75, ander.z), willekeur(-1.6, 1.6), willekeur(.4, 2), willekeur(-1.6, 1.6), '#ffffff', .9, .12, 1); e.los = false; } }; feest *= .3;
    } else if (e.rol === 'klopt') { // strijkt de sneeuwman glad
      const h = .95 + Math.sin(t * .35) * .75; H.x = -9.4 + Math.sin(h) * .98; H.z = 42.9 + Math.cos(h) * .98; H.ry = h + Math.PI; const y = H.y; stap(h / .84 * TAU * .98, .3 * Math.abs(Math.cos(t * .35))); H.y = y; H.hy = 0; H.hx = -.15; for (const q of [0, 1]) { const s = Math.max(0, Math.sin(t * 7 + q * Math.PI)); elfHand[q].set(q ? .13 : -.13, .88 + q * .06 + Math.sin(t * .8) * .08, .32 - s * .07); e.hand[q] = 1; } feest *= .4;
    } else if (e.rol === 'rolt') { // rolt een grote bal voor het hoofd van de sneeuwman
      const R = 1.55, h = -t * .36, x = -14.4, z = 43.2; H.x = x + Math.sin(h) * R; H.z = z + Math.cos(h) * R; H.ry = h - Math.PI / 2; const y = H.y; stap(t * .36 * R / .84 * TAU, .8); H.y = y; buk = .5; H.hx = .05; H.hy = 0; for (const q of [0, 1]) { elfHand[q].set(q ? .12 : -.12, .74, .32); e.hand[q] = 1; }
      const h2 = h - .74 / R * 1.03, bx = x + Math.sin(h2) * R, bz = z + Math.cos(h2) * R; na = () => { maakM(eM, bx, hoogte(bx, bz) + .37, bz, 0, h2 - Math.PI / 2, 0); eM.multiply(eL.makeRotationX(t * .36 * R / .38)); aanSpul('rolbal', eM); }; feest *= .1;
    } else { // bij het podium: klapt mee en zwaait naar de bezoekers
      const k = (t + f) % 12; H.x = e.x; H.z = e.z; H.ry = .1 + Math.sin(t * .4) * .3; const c = demp(k, .5, .9, 5, 5.6); for (const q of [0, 1]) { elfHand[q].set((q ? 1 : -1) * (.03 + Math.abs(Math.sin(t * 6.5)) * .09), .76, .26); e.hand[q] = c; } H.y += Math.abs(Math.sin(t * 6.5)) * .035 * c; zwaai(t, 1, demp(k, 6.5, 7, 10.5, 11.2));
    }
    if (zwaait > 0) { // nakijken en uitwuiven, het hoofd volgt de slee
      const d = eV.copy(slee.position).sub(e.p), h = Math.atan2(d.x, d.z), v = Math.atan2(Math.sin(h - H.ry), Math.cos(h - H.ry)); H.ry += v * .75 * zwaait; H.hy = meng(H.hy, v * .25, zwaait); H.hx = meng(H.hx, -klem(Math.atan2(d.y, Math.hypot(d.x, d.z)), 0, .8), zwaait); zwaai(t + f, 1, zwaait * demp((t + f) % 9, 0, .5, 6.8, 7.6)); H.y += Math.abs(Math.sin(t * 5 + f)) * .04 * zwaait; e.hand[0] *= 1 - zwaait; e.hand[1] *= 1 - zwaait;
    }
    const q = t - e.actie; if (q < 2.6 && !e.zit) { const p = demp(q, 0, .25, 2, 2.6), h = Math.atan2(camera.position.x - H.x, camera.position.z - H.z); if (e.rol !== 'ladder') { H.ry = hoekNaar(H.ry, h, p); H.y += Math.abs(Math.sin(q * 7)) * .2 * p; } H.hy *= 1 - p; const k = e.rol === 'ladder' ? 1 : 0; zwaai(t, k, p); e.hand[k] *= 1 - p; }
    if (feest > .01) dans(uSlag.value + (e.i % 2) * .5, e.i, feest);
    zetElf(e, buk, op, t); na?.();
  }
  for (const k in elfDeel) elfDeel[k].instanceMatrix.needsUpdate = true;
}

/* ---------- Sferen ---------- */
const SFEREN = {
  dag: { naam: 'Dag', boven: '#3f86c6', midden: '#9cc8e6', horizon: '#f3e4d8', hs: '#c3dcff', hg: '#a9a2b0', hi: .82, zon: '#ffe6c2', zi: 1.75, zp: [-48, 58, 40], licht: .75, lamp: .4, gloed: 0, punt: 0, ster: 0, maan: 0, vlok: '#ffffff', rook: '#f2f4fa', belicht: 1.3 },
  schemer: { naam: 'Schemer', boven: '#223c78', midden: '#8b6cab', horizon: '#f2a58e', hs: '#8fa0ea', hg: '#6a5680', hi: .92, zon: '#ffa283', zi: 1.4, zp: [-68, 32, 36], licht: 1.45, lamp: 1, gloed: .42, punt: .8, ster: .35, maan: .55, vlok: '#f4ecff', rook: '#c9b6d6', belicht: 1 },
  nacht: { naam: 'Nacht', boven: '#040919', midden: '#10244c', horizon: '#33517f', hs: '#5674c8', hg: '#232f52', hi: .8, zon: '#a8c0ff', zi: 1, zp: [-55, 50, -28], licht: 1.55, lamp: 1.05, gloed: .5, punt: 1, ster: 1, maan: 1, vlok: '#cfdcff', rook: '#7f8fb8', belicht: 1.05 }
};
const kleurSleutels = ['boven', 'midden', 'horizon', 'hs', 'hg', 'zon', 'vlok', 'rook'], getalSleutels = ['hi', 'zi', 'licht', 'lamp', 'gloed', 'punt', 'ster', 'maan', 'belicht'];
const alsSfeer = s => { const u = { zp: new V3(...s.zp) }; kleurSleutels.forEach(k => u[k] = new THREE.Color(s[k])); getalSleutels.forEach(k => u[k] = s[k]); return u; };
const SNEEUWKLEUR = { dag: '#dfdfe0', schemer: '#a893bb', nacht: '#6f83bd' };
let sfeerNaam = 'schemer', sfeer = alsSfeer(SFEREN.schemer), van = null, naar = null, sfeerT = 1;
function pasSfeerToe() {
  hemel.boven.value.copy(sfeer.boven); hemel.midden.value.copy(sfeer.midden); hemel.horizon.value.copy(sfeer.horizon);
  scene.fog.color.copy(sfeer.horizon).lerp(sfeer.midden, .35);
  hemi.color.copy(sfeer.hs); hemi.groundColor.copy(sfeer.hg); hemi.intensity = sfeer.hi * 1.6;
  zon.color.copy(sfeer.zon); zon.intensity = sfeer.zi * 1.5; zon.position.copy(sfeer.zp).multiplyScalar(1.3);
  lichtMat.color.setScalar(sfeer.licht); uLamp.value = sfeer.lamp; gloedMat.color.set('#ff9a45').multiplyScalar(sfeer.gloed);
  puntLichten.forEach(l => { l.intensity = l.userData.i * sfeer.punt; l.visible = sfeer.punt > .01; });
  sterMat.opacity = sfeer.ster; maanMat.opacity = sfeer.maan; uVlok.value.copy(sfeer.vlok); uRook.value.copy(sfeer.rook); renderer.toneMappingExposure = sfeer.belicht;
  bergen[0].color.copy(sfeer.horizon).lerp(sfeer.midden, .62); bergen[1].color.copy(sfeer.horizon).lerp(sfeer.midden, .45).lerp(sfeer.boven, .22);
  hemel.uPool.value = sfeer.ster > .5 ? (sfeer.ster - .5) * 2 : 0;
  renderer.shadowMap.needsUpdate = true;
  document.documentElement.style.setProperty('--sneeuw', SNEEUWKLEUR[sfeerNaam]);
}
function kiesSfeer(naam, direct) {
  sfeerNaam = naam; van = alsSfeer(SFEREN[naam]); kleurSleutels.forEach(k => van[k].copy(sfeer[k])); getalSleutels.forEach(k => van[k] = sfeer[k]); van.zp.copy(sfeer.zp);
  naar = alsSfeer(SFEREN[naam]); sfeerT = direct ? .9999 : 0; $('t-sfeer').textContent = SFEREN[naam].naam; $('k-sfeer').setAttribute('aria-label', `Tijdstip: ${SFEREN[naam].naam}. Tik om te wisselen`);
}
function zetSfeer(dt) {
  if (sfeerT >= 1) return;
  sfeerT = Math.min(1, sfeerT + dt / 1.8); const u = glad(0, 1, sfeerT);
  kleurSleutels.forEach(k => sfeer[k].copy(van[k]).lerp(naar[k], u)); getalSleutels.forEach(k => sfeer[k] = van[k] + (naar[k] - van[k]) * u); sfeer.zp.copy(van.zp).lerp(naar.zp, u); pasSfeerToe();
}

/* ---------- Beeld en formaat ---------- */
const teken = () => renderer.render(scene, camera);
let pr = Math.min(devicePixelRatio || 1, 2), moetMeten = true, vorigFormaat = '';
// Alleen aanroepen vlak voor het tekenen: een formaatwissel maakt het canvas leeg
function meet() {
  moetMeten = false;
  const w = scherm.w = doek.clientWidth, h = scherm.h = doek.clientHeight; scherm.kop = $('aftellen').getBoundingClientRect().bottom + 8; scherm.knop = $('knoppen').getBoundingClientRect().bottom + 12;
  const f = [w, h, pr].join(); if (!w || !h || f === vorigFormaat) return; vorigFormaat = f;
  const oud = camera.aspect, a = w / h;
  camera.aspect = a; camera.fov = a < .8 ? 50 : 38; camera.updateProjectionMatrix();
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  uSchaal.value = h * pr / (2 * Math.tan(camera.fov * Math.PI / 360));
  if (gestart && zicht === 'dorp' && Math.abs(oud - a) > .2) gaNaar('dorp', true);
}
let gestart = false;
new ResizeObserver(() => { moetMeten = true; }).observe(doek);
doek.addEventListener('webglcontextlost', e => { e.preventDefault(); meld('Even geduld, het dorp wordt hersteld', 9e4); });
doek.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; meld('Het dorp is terug'); });

/* ---------- Uitzichten ---------- */
const ZICHT = {
  dorp: [[0, 4.6, 0], [32, 26, 64]], markt: [[7.6, 3, -3], [-1.6, 3.4, 11]], kerk: [[0, 9.5, -17.5], [10.5, 5.5, 6.5]],
  vijver: [[-15, 1.2, 22.8], [-3.2, 6.2, 33.5]], trein: null, slee: null,
  kerstman: [[PODIUM.x + .1, 1.15, PODIUM.z], [PODIUM.x + 3.1, 3.1, PODIUM.z + 8.4]], reus: [[PODIUM.x + 1, 4.6, PODIUM.z], [PODIUM.x + 10, 8.5, PODIUM.z + 25]]
};
let zicht = 'dorp', vlucht = null, treinVorig = null;
const treinPunt = () => { const a = trein.hoek - .08; return new V3(Math.sin(a) * SPOOR, 2.2, Math.cos(a) * SPOOR); };
function standpunt(naam) {
  const smal = klem(1.15 / camera.aspect, 1, 2.1);
  if (naam === 'trein') { const a = trein.hoek - .08, doel = treinPunt(), k = Math.min(smal, 1.45); return [doel, doel.clone().add(new V3(Math.sin(a) * 9 - Math.cos(a) * 9, 6, Math.cos(a) * 9 + Math.sin(a) * 9).multiplyScalar(k))]; }
  if (naam === 'slee') { const f = sleeRichting, k = Math.min(smal, 1.5); const c = new V3(-slee.position.x, 0, -slee.position.z).normalize(); return [slee.position.clone().addScaledVector(f, 5).addScaledVector(c, -.8).add(new V3(0, -1.2, 0)), slee.position.clone().addScaledVector(f, -9 * k).addScaledVector(c, -7.5 * k).add(new V3(0, 6 * k, 0))]; /* wat naar buiten, met zicht op het dorp */ }
  const [d, p] = ZICHT[naam].map(v => new V3(...v)), f = naam === 'dorp' ? 1 + (smal - 1) * .42 : naam === 'markt' ? 1 : naam === 'kerstman' ? 1 + (smal - 1) * .12 : 1 + (smal - 1) * .22;
  if (naam === 'dorp' && smal > 1.3) { // smal scherm: dorp in het midden, van iets meer links bekeken zodat ook de slee helemaal in beeld staat
    d.y = 9; const w = glad(1.3, 1.9, smal), v = p.clone().sub(new V3(0, 4.6, 0)).applyAxisAngle(new V3(0, 1, 0), -22 * Math.PI / 180 * w); p.set(v.x, v.y + 4.6, v.z); d.x -= 2.5 * w;
  }
  return [d, d.clone().add(p.sub(d).multiplyScalar(f))];
}
function gaNaar(naam, direct) {
  controls.enabled = naam !== 'slee';
  zicht = naam; document.querySelectorAll('[data-zicht]').forEach(b => b.setAttribute('aria-pressed', b.dataset.zicht === naam));
  const [doel, plek] = standpunt(naam); treinVorig = null;
  if (direct || rustig) { controls.target.copy(doel); camera.position.copy(plek); vlucht = null; }
  else vlucht = { t: 0, d0: controls.target.clone(), p0: camera.position.clone() };
}
function zetCamera(dt) {
  if (vlucht) {
    vlucht.t = Math.min(1, vlucht.t + dt / 1.9); const u = glad(0, 1, vlucht.t), [d, p] = standpunt(zicht);
    controls.target.lerpVectors(vlucht.d0, d, u); camera.position.lerpVectors(vlucht.p0, p, u); camera.position.y += Math.sin(u * Math.PI) * vlucht.p0.distanceTo(p) * .12;
    if (vlucht.t >= 1) vlucht = null;
  } else if (zicht === 'slee') { const [d, p] = standpunt('slee'), k = 1 - Math.exp(-dt * 5); controls.target.lerp(d, k); camera.position.lerp(p, k);
  } else if (zicht === 'trein') { // meerijden: standpunt draait mee, slepen blijft werken
    const nu = treinPunt(), a = trein.hoek;
    if (treinVorig !== null) camera.position.sub(controls.target).applyAxisAngle(new V3(0, 1, 0), a - treinVorig).add(nu);
    controls.target.copy(nu); treinVorig = a;
  }
  controls.update(dt);
  const bodem = hoogte(camera.position.x, camera.position.z) + 1.4; if (camera.position.y < bodem) { camera.position.y = bodem; camera.lookAt(controls.target); }
  const afst = camera.position.distanceTo(controls.target); scene.fog.near = afst + 22; scene.fog.far = afst + 190;
  camera.near = klem(afst * .035, .25, 2.2); camera.updateProjectionMatrix();
  if (schok > .001 && !rustig) { camera.position.x += Math.sin(uTijd.value * 61) * schok * .35; camera.position.y += Math.sin(uTijd.value * 53) * schok * .35; schok *= Math.exp(-dt * 5); }
  lucht.position.copy(camera.position); uDoel.value.copy(controls.target).lerp(camera.position, .45);
}

/* ---------- Geluid ---------- */
// We berekenen alle klanken zelf en spelen ze af via gewone audio-elementen.
// Die blijven op een iPhone hoorbaar, ook als de stilstand-schakelaar aan staat.
const SR = 22050;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* niet ondersteund */ }
function toon(b, f, t, duur, vol, rond = false) { // sinus die uitsterft; rond = de staart loopt door aan het begin van de lus
  const n = Math.floor(duur * SR), s = Math.floor(t * SR), w = TAU * f / SR, c = 2 * Math.cos(w), d = Math.exp(-5.5 / n), op = SR * .004; let y1 = 0, y2 = -Math.sin(w), e = vol;
  for (let i = 0; i < n; i++) { let j = s + i; if (j >= b.length) { if (!rond) break; j %= b.length; } b[j] += y1 * e * (i < op ? i / op : 1); const y = c * y1 - y2; y2 = y1; y1 = y; e *= d; }
}
function ruis(b, t, duur, vol, laag = 0) { let v = 0; const n = Math.floor(duur * SR), s = Math.floor(t * SR); for (let i = 0; i < n && s + i < b.length; i++) { v += ((Math.random() * 2 - 1) - v) * (1 - laag); b[s + i] += v * vol * Math.exp(-5 * i / n) * Math.min(1, i / 60); } }
function glij(b, t, duur, f1, f2, vol, vorm = x => Math.sin(x)) { const n = Math.floor(duur * SR), s = Math.floor(t * SR); let h = 0; for (let i = 0; i < n && s + i < b.length; i++) { const u = i / n; h += TAU * f1 * (f2 / f1) ** u / SR; b[s + i] += vorm(h) * vol * Math.min(1, i / 90) * Math.min(1, (n - i) / 300); } }
const bel = (b, t, v, rond) => { for (const f of [3120, 4180, 5260, 6750]) toon(b, f * (1 + Math.random() * .01), t, .13, v, rond); };
function galm(b, m = .16) { const uit = b.slice(); for (const s of [.0297, .0371, .0411, .0437]) { const d = Math.floor(s * SR), l = new Float32Array(d); let j = 0; for (let i = 0; i < b.length; i++) { const y = l[j]; l[j] = b[i] + y * .74; if (++j === d) j = 0; uit[i] += y * m; } } return uit; }
function alsWav(b, piek) {
  let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); const k = piek / (m || 1) * 32767, d = new DataView(new ArrayBuffer(44 + b.length * 2)), t = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); d.setUint32(4, 36 + b.length * 2, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, 'data'); d.setUint32(40, b.length * 2, true);
  for (let i = 0; i < b.length; i++) d.setInt16(44 + i * 2, b[i] * k, true); return new Blob([d], { type: 'audio/wav' });
}
const hz = n => 261.63 * 2 ** (n / 12);
// Liedjes uit het publieke domein. Noten in halve tonen vanaf do, lengte in tellen
const leesNoten = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n === '-' ? null : { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n[0]] + (n.includes("'") ? 12 : 0) - (n.includes(',') ? 12 : 0), +(d || 1)]; });
const DRIE = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14], D: [2, 6, 9] };
const zinA = 'G:1.5 A:.5 G E:3', zinB = "A:2 A C':1.5 B:.5 A " + zinA, vers = "G, E D C G,:3 G,:.5 G,:.5 G, E D C A,:4 A, F E D B,:4 G G F D E:4 G, E D C G,:4 G, E D C A,:3 A, A, F E D G G G G A G F D C:2 G:2", refrein = 'E E E:2 E E E:2 E G C:1.5 D:.5 E:4 F F F:1.5 F:.5 F E E E:.5 E:.5';
const boomA = 'C:.5 C:.5 C:1.5 D:.5 E:.5 E:.5 E:1.5 E:.5 D:.5 E:.5 F B, D C';
const LIEDJES = [
  { naam: 'Jingle Bells', maat: 4, tel: .29, slag: 2, bellen: true, noten: `${vers} ${refrein} E D D E D:2 G:2 ${refrein} G G F D C:4`, akkoord: 'CCCFFGGCCCCFFGGCCCCCFCDGCCCCFCGC' },
  { naam: 'Stille Nacht', maat: 3, tel: .62, slag: 1, noten: `${zinA} ${zinA} D':2 D' B:3 C':2 C' G:3 ${zinB} ${zinB} D':2 D' F':1.5 D':.5 B C':3 E':3 C' G E G:1.5 F:.5 D C:6`, akkoord: 'CCCCGGCCFFCCFFCCGGCCCGCC' },
  { naam: 'O dennenboom', maat: 3, tel: .5, slag: 1, noten: `-:2.5 G,:.5 ${boomA.slice(0, -2)} C:1.5 G,:.5 ${boomA.slice(0, -2)} C:1.5 G:.5 G:.5 E:.5 A:1.5 G:.5 G:.5 F:.5 F:1.5 F:.5 F:.5 D:.5 G:1.5 F:.5 F:.5 E:.5 E:1.5 G,:.5 ${boomA.slice(0, -2)} C:2`, akkoord: 'CCCGCCCGCCGGCCCGC' }
];
function maakLied(L) {
  const noten = leesNoten(L.noten), tellen = noten.reduce((a, n) => a + n[1], 0); L.tellen = tellen; const b = new Float32Array(Math.round(tellen * L.tel * SR)); let t = 0;
  for (const [n, d] of noten) { if (n !== null) { const f = hz(n + 12), T = t * L.tel, l = L.bellen ? 1.3 : 2.4; toon(b, f, T, l, .3, true); toon(b, f * 2, T, l * .7, .1, true); toon(b, f * 4.02, T, l * .4, .045, true); } t += d; }
  [...L.akkoord].forEach((k, m) => { const a = DRIE[k]; for (let i = 0; i < L.maat; i++) { const T = (m * L.maat + i) * L.tel; if (T * SR >= b.length) return; toon(b, hz(a[i % 3]), T, 1.1, .09, true); if (i % 2 === 0) toon(b, hz(a[0] - 12), T, .9, .15, true); if (L.bellen) { bel(b, T, .022, true); bel(b, T + L.tel / 2, .012, true); } } });
  return alsWav(galm(b), .85);
}
const leeg = s => new Float32Array(Math.floor(s * SR));
const EFFECT = {
  plop: () => { const b = leeg(.35); glij(b, 0, .12, 300, 900, .8); toon(b, 1320, .06, .25, .3); return [b, .5]; },
  boing: () => { const b = leeg(.8); glij(b, 0, .7, 130, 420, .6, x => Math.sin(x + 2.5 * Math.sin(x * .13))); return [b, .55]; },
  tover: () => { const b = leeg(1.3); for (let i = 0; i < 26; i++) bel(b, Math.random() ** 1.6, .05 * (1 - i / 40)); return [galm(b, .1), .4]; }, // glinstering zonder melodie, zodat ze niet botst met een liedje
  klok: () => { const b = leeg(6.5); for (let i = 0; i < 3; i++) for (const [f, v] of [[.5, .5], [1, 1], [1.19, .5], [1.5, .35], [2, .5], [2.74, .2], [4.1, .1]]) toon(b, 196 * f, i * 1.35, 3.6 / Math.sqrt(f), v * .3); return [b, .85]; },
  gooi: () => { const b = leeg(.9); ruis(b, 0, .22, .5, .6); ruis(b, .42, .3, 1, .75); return [b, .5]; },
  pling: () => { const b = leeg(.7); bel(b, 0, .3); bel(b, .07, .2); ruis(b, 0, .12, .25); return [b, .6]; },
  fluit: () => { const b = leeg(1.7); for (const [t, d] of [[0, .35], [.5, 1.05]]) for (const f of [466, 587, 698]) glij(b, t, d, f, f * .985, .25, x => Math.sin(x) + .3 * Math.sin(2 * x)); ruis(b, 0, .4, .3, .3); ruis(b, .5, 1, .3, .3); return [galm(b), .6]; },
  hoi: () => { const b = leeg(.6); const v = 1 + Math.random() * .4; glij(b, 0, .13, 420 * v, 620 * v, .5, x => Math.sin(x) + .4 * Math.sin(2 * x)); glij(b, .17, .22, 640 * v, 470 * v, .5, x => Math.sin(x) + .4 * Math.sin(2 * x)); return [b, .45]; },
  wind: () => { const b = leeg(3); let l = 0; for (let i = 0; i < b.length; i++) { const u = i / b.length; l += ((Math.random() * 2 - 1) - l) * (.02 + .06 * Math.sin(u * Math.PI)); b[i] = l * Math.sin(u * Math.PI); } return [b, .7]; },
  vuur: () => { const b = leeg(13); VUURTIJDEN.forEach((t, i) => { glij(b, Math.max(0, t - .75), .7, 700, 2300, .05); glij(b, t, .5, 110, 35, .8); ruis(b, t, .9, 1.4, .9); if (i % 2) for (let k = 0; k < 26; k++) ruis(b, t + .35 + Math.random() * .9, .025, .28); }); return [galm(b, .1), .9]; },
  draai: () => { // draaiorgel: We wish you a merry Christmas, als wals
    const t = .28, a = "C' C':.5 D':.5 C':.5 B:.5 A A A D' D':.5 E':.5 D':.5 C':.5 B G G E' E':.5 F':.5 E':.5 D':.5 C' A G:.5 G:.5 A D' B C':2 ", r = "C' C' C' B:2 B C' B A G:2 D' E' D' C' G' G G:.5 G:.5 A D' B C':2 ";
    const noten = leesNoten(`-:2 G ${a} G ${r} G ${a}`), ak = 'CCFDGCFGCCGDGCGGCCFDGCFGC', b = leeg(75 * t + .6); let p = 0;
    const pijp = (n, T, d, v) => { for (const [f, k] of [[1, .5], [2, .3], [3, .14], [4, .08]]) glij(b, T, d, hz(n) * f, hz(n) * f, v * k); };
    for (const [n, d] of noten) { if (n !== null) pijp(n, p * t, d * t * .92, .36); p += d; }
    [...ak].forEach((k, m) => { const c = DRIE[k]; pijp(c[0] - 12, m * 3 * t, t * .8, .3); for (const q of [1, 2]) for (const n of c) pijp(n - 12, (m * 3 + q) * t, t * .45, .11); });
    return [galm(b, .06), .6];
  }
};
// De stem van de kerstman: ingesproken zinnen in stem/*.mp3. mond = hoe ver de mond openstaat, 15 keer per seconde
const STEM = {'dans': {duur: 2.24, mond: '0987252010000003866454674778234100'}, 'cadeau': {duur: 3.2, mond: '086520009885676541000039634949996318739778766400'}, 'lucht': {duur: 4.11, mond: '07674298219757776235410000027517784026531462200499975454320100'}, 'reus': {duur: 11.0, mond: '000000000000000000000655100496419753100000287489295698563276710000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'}, 'samen1': {duur: 5.79, vrouw: 3.21, mond: '08662001598864765200007855788663285315640000', mondV: '000000000000000000000000000000000000000000000000088755702337210000000039640761046311000'}, 'samen2': {duur: 3.99, vrouw: 2.72, mond: '0766412977286410000188723842146521000', mondV: '000000000000000000000000000000000000000001753078250997785200'}, 'samen3': {duur: 6.21, vrouw: 4.82, mond: '08662000296531587742000007757578577644235442542200000001982189988600', mondV: '0000000000000000000000000000000000000000000000000000000000000000000000000292188834582163677200'}, 'samen4': {duur: 5.13, vrouw: 3.65, mond: '047640000017977769731000004833658753173645854302000', mondV: '00000000000000000000000000000000000000000000000000000001969995590994466432100'}, 'vrouw1': {duur: 1.16, vrouw: 0, mond: '', mondV: '096491793447574200'}, 'vrouw2': {duur: 1.11, vrouw: 0, mond: '', mondV: '03906685851176100'}, 'vrouw3': {duur: 1.24, vrouw: 0, mond: '', mondV: '0006468258833962100'}, 'vlucht': {duur: 30, mond: '000000076630028766387652000000678728531752665640000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000018776002963137531196676663000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'}};
for (const n in STEM) fetch(`stem/${n}.mp3`).then(a => a.ok ? a.blob() : Promise.reject()).then(b => { STEM[n].url = URL.createObjectURL(b); }).catch(() => { /* dan speelt het bestand rechtstreeks */ });
const klanken = {}, stil = { muziek: null, lied: -1 };
function klank(naam) { if (!klanken[naam]) { const [b, piek] = EFFECT[naam](); const url = URL.createObjectURL(alsWav(b, piek)); klanken[naam] = { rij: [new Audio(url)], url }; } return klanken[naam]; }
let gemeld = false;
const mislukt = e => { if (e?.name === 'AbortError' || gemeld) return; gemeld = true; meld('Geluid is geblokkeerd. Tik nog eens of open de pagina in Safari', 5000); };
// Er zijn precies twee sporen: het liedje op de achtergrond en een voorgrond (draaimolen, kerkklok, slee, stem).
// Zodra de voorgrond speelt, pauzeert het liedje. Nadien gaat het verder waar het gebleven was.
const voor = { el: new Audio(), naam: null, nr: 0 }, VOORGROND = ['draai', 'klok'];
function hervat() { const m = stil.muziek; if (m && stil.lied >= 0 && !voor.naam && !document.hidden) { m.muted = false; m.play().catch(mislukt); } }
function stopVoor() { voor.nr++; voor.naam = null; voor.el.pause(); }
function speelVoor(naam, url) {
  const nr = ++voor.nr, klaar = () => { if (nr === voor.nr && voor.naam) { voor.naam = null; hervat(); } };
  stil.muziek?.pause(); voor.el.pause(); voor.naam = naam; voor.el.onended = voor.el.onerror = klaar; voor.el.src = url;
  voor.el.play().then(() => { gemeld = false; }).catch(e => { if (nr === voor.nr) { mislukt(e); klaar(); } });
}
const spreek = naam => speelVoor(naam, STEM[naam].url || `stem/${naam}.mp3`);
function geluid(naam) { // altijd vanuit een tik aangeroepen: dan laat iOS het afspelen toe
  if (VOORGROND.includes(naam)) { try { speelVoor(naam, klank(naam).url); } catch (e) { mislukt(e); } return; }
  try { const k = klank(naam); let a = k.rij.find(x => x.paused || x.ended); if (!a) { if (k.rij.length < 3) k.rij.push(a = new Audio(k.url)); else a = k.rij[0]; } a.currentTime = 0; a.play().catch(mislukt); } catch (e) { mislukt(e); }
}
const liedUrl = i => LIEDJES[i].url ||= URL.createObjectURL(maakLied(LIEDJES[i]));
function speelLied(i) {
  if (!stil.muziek) { stil.muziek = new Audio(); stil.muziek.loop = true; stil.muziek.preload = 'auto'; }
  const m = stil.muziek; stil.lied = i; $('k-muziek').setAttribute('aria-pressed', i >= 0);
  if (i < 0) { m.pause(); return; }
  m.src = liedUrl(i);
  // Speelt de voorgrond nog? Dan zetten we het liedje gedempt klaar en start het pas als de voorgrond klaar is
  m.muted = !!voor.naam;
  m.play().then(() => { gemeld = false; if (voor.naam) { m.pause(); m.currentTime = 0; } m.muted = false; }).catch(e => { if (e?.name === 'AbortError') return; mislukt(e); stil.lied = -1; $('k-muziek').setAttribute('aria-pressed', false); });
}
// Elke tik op Muziek kiest het volgende liedje, daarna weer stil
$('k-muziek').onclick = () => { const i = stil.lied + 1 >= LIEDJES.length ? -1 : stil.lied + 1; stopVoor(); speelLied(i); meld(i < 0 ? 'Muziek uit' : `Je hoort: ${LIEDJES[i].naam}`); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stil.muziek?.pause(); voor.el.pause(); }
  else if (voor.naam) voor.el.play().catch(() => { voor.naam = null; hervat(); });
  else hervat();
});
// Klanken op voorhand klaarzetten, telkens in een rustig moment
const klaarzetten = [() => liedUrl(0), ...['plop', 'hoi', 'gooi', 'pling', 'boing', 'tover', 'klok', 'draai', 'vuur', 'fluit', 'wind'].map(n => () => klank(n)), () => liedUrl(1), () => liedUrl(2)];
function zetKlaar() { const f = klaarzetten.shift(); if (!f) return; try { f(); } catch { /* wordt bij de tik opnieuw geprobeerd */ } setTimeout(zetKlaar, 160); }

/* ---------- Tikken op het dorp ---------- */
const uitHuizen = new Set(), origineel = dorpDelen.licht.geometry.attributes.color.array.slice();
function schakelHuis(id) {
  const uit = !uitHuizen.has(id); uitHuizen[uit ? 'add' : 'delete'](id);
  const k = dorpDelen.licht.geometry.attributes.color, donker = new THREE.Color('#39415f');
  for (const [s, n] of dorpDelen.bereik[id]) for (let i = s; i < s + n; i++) uit ? k.setXYZ(i, donker.r * .5, donker.g * .5, donker.b * .5) : k.setXYZ(i, origineel[i * 3], origineel[i * 3 + 1], origineel[i * 3 + 2]);
  k.needsUpdate = true; stuiter(id + 1); geluid('plop');
  const g = gloedMesh.geometry.attributes.color; gloedPlekken.forEach((p, i) => { if (p[2] === id) for (let j = 0; j < 4; j++) g.setXYZ(i * 4 + j, +!uit, +!uit, +!uit); }); g.needsUpdate = true;
  meld(`Huis nummer ${id + 1}: licht ${uit ? 'uit' : 'aan'}`, 1600);
}
const BOOMKLEUREN = [['#ffd58a'], BONT, ['#ff4a4a', '#fff1dc'], ['#7fc4ff', '#f0f8ff']], BOOMNAMEN = ['warm wit', 'bont', 'rood en wit', 'ijsblauw']; let boomStand = 0;
function kleurBoom() { boomStand = (boomStand + 1) % 4; const a = boomLicht.geometry.attributes.kleur, c = new THREE.Color(), l = BOOMKLEUREN[boomStand]; for (let i = 0; i < a.count; i++) { c.set(l[i % l.length]); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; stuiter(22); geluid('tover'); regenVonken(ster.position, 90, BOOMKLEUREN[boomStand]); meld(`Kerstboom: ${BOOMNAMEN[boomStand]}`, 1600); }
const extra = { molen: 1, carrousel: 1, paardFase: 0, molenTot: 0, treinTot: 0, sprong: -1, trein: 1, storm: 0, feest: 0, sneeuwman: 1 };
/* ---------- Tekstwolkje boven een figuur ---------- */
const wolk = { el: $('wolk'), tot: 0, plek: null };
function zeg(tekst, plek, duur = 3) { wolk.straks = null; wolk.el.textContent = tekst; wolk.plek = plek; wolk.tot = performance.now() + duur * 1000; }
function zetWolk() {
  const s = wolk.straks; if (s && performance.now() >= s.tot) { wolk.straks = null; if (voor.naam === s.stem || !voor.naam) zeg(s.tekst, s.plek, s.duur); }
  const aan = wolk.plek && performance.now() < wolk.tot; if (!aan) { wolk.el.hidden = true; return; }
  const p = wolk.plek().project(camera); if (p.z > 1 || Math.abs(p.x) > 1.3) { wolk.el.hidden = true; return; }
  wolk.el.hidden = false; const w = wolk.el.offsetWidth, h = wolk.el.offsetHeight;
  wolk.el.style.transform = `translate(${klem((p.x + 1) / 2 * scherm.w - w / 2, 8, scherm.w - w - ((1 - p.y) / 2 * scherm.h - h < scherm.knop ? 92 : 8))}px,${klem((1 - p.y) / 2 * scherm.h - h - 10, scherm.kop, scherm.h - 200)}px)`;
}
const boven = p => () => p.anker.position.clone().add(new V3(0, 2.25 * p.anker.scale.y, 0));
const GROETEN = ['Zalig kerstfeest!', 'Wat een prachtige boom!', 'Brr, koud vandaag', 'Heb jij de kerstman gezien?', 'Nog een warme chocomelk?', 'Kom je mee schaatsen?', 'Gelukkig nieuwjaar!', 'Ik ruik verse wafels', 'Sneeuwballengevecht?', 'Mooi weer voor een wandeling'];

/* ---------- Wat er gebeurt bij een tik ---------- */
function tik(o, punt) {
  const n = o.userData.naam;
  if (n === 'huis') schakelHuis(o.userData.id);
  else if (n === 'boom') kleurBoom();
  else if (n === 'kerk') { const t = new Date(); meld(`De klok slaat. Het is ${t.getHours()}.${String(t.getMinutes()).padStart(2, '0')} uur`); stuiter(15, .16); geluid('klok'); }
  else if (n === 'molen') { extra.molenTot = uTijd.value + 5; geluid('wind'); meld('De wind steekt op', 1600); }
  else if (n === 'draaimolen') { if (voor.naam === 'draai') { meld('De draaimolen draait al', 1600); return; } geluid('draai'); meld('Alles instappen voor een ritje!', 2000); }
  else if (n === 'sneeuwman') { extra.sprong = 0; geluid('boing'); zeg('Joepie!', () => sneeuwman.position.clone().add(new V3(0, 3.9 * sneeuwman.scale.y, 0)), 1.6); }
  else if (n === 'kraam') { stuiter(o.userData.n, .35); geluid('pling'); const p = o.position.clone().setY(3); regenVonken(p, 26, ['#ffd58a', '#d8263a', '#ffffff', '#3f8fdc']); zeg({ bal: 'Een kerstbal voor jou!', beker: 'Warme chocomelk!', brood: 'Verse broodjes!' }[o.userData.waar], () => p.clone().setY(3.9), 2.2); }
  else if (n === 'vijver') { mensen.forEach((m, i) => { if (m.soort === 'schaats') m.pir = uTijd.value + (i % 4) * .12; }); geluid('tover'); meld('Pirouette!', 1600); }
}
const straal = new THREE.Raycaster(), muis = new THREE.Vector2(), grond = new THREE.Plane(new V3(0, 1, 0), 0), kT = new V3(); let neer = null;
// Kleine en bewegende dingen: we zoeken wat het dichtst bij de tik ligt
function dichtbij(lijst, plek, marge, grens) { let beste = null, d0 = 1e9; for (const o of lijst) { plek(o, kT); const d = straal.ray.distanceToPoint(kT), l = kT.distanceTo(straal.ray.origin), extraMarge = l * (mobiel ? .014 : .006); if (l < grens && d < marge + extraMarge && d < d0) { d0 = d; beste = o; } } return beste; }
function richt(e) { muis.set(e.clientX / scherm.w * 2 - 1, 1 - e.clientY / scherm.h * 2); straal.setFromCamera(muis, camera); const r = straal.intersectObjects(raakvlakken, false)[0]; return { vlak: r?.object, punt: r?.point, ver: r ? r.distance + .8 : 200 }; }
function tikOp(e) {
  const { vlak, punt, ver } = richt(e), t = uTijd.value;
  const c = dichtbij(cadeaus, (o, v) => v.copy(o.p), .75, ver + 3);
  if (c) { cadeaus.splice(cadeaus.indexOf(c), 1); gevangen++; geluid('pling'); regenVonken(c.p, 60, [...CADEAUKLEUR, '#ffe9a8'], 8); meld(gevangen === 1 ? 'Je eerste cadeau!' : `${gevangen} cadeaus gevangen`, 1500); return; }
  if (slee.t < 0 || paar.vrouw) { const p = dichtbij([paar.man, paar.vrouw].filter(q => q.anker.visible), (o, v) => v.copy(o.anker.position).add(new V3(0, o.anker.scale.y, 0)), .8 * (paar.reus > 2.5 ? 3 : 1), ver); if (p === paar.man) { openKerstman(); return; } if (p) { paar.actie = 'groet'; paar.t0 = t; for (let i = 0; i < 26; i++) schiet(p.anker.position.clone().add(new V3(willekeur(-.5, .5), 2.4, .4)), willekeur(-1.6, 1.6), willekeur(2, 5), willekeur(-1, 1.6), pak(['#ff5a7a', '#ff9ab0', '#ffd0dc']), 2.2, .3, 1); const nr = Math.floor(Math.random() * 3); spreek(`vrouw${nr + 1}`); zeg(['Een kushandje van mij!', 'Koekje erbij, schat?', 'Vergeet je muts niet!'][nr], boven(p), 3); return; } }
  if (slee.t < 0 && dichtbij([slee, ...rijP], (o, v) => v.copy(o.p || o.position).add(new V3(0, 1.4, 0)), 1.8, ver + 2)) { ACTIES.mee(); return; }
  const elf = dichtbij(elfen, (o, v) => v.copy(o.p), .5, ver + 1);
  if (elf) { elf.actie = t; geluid('pling'); zeg(pak(['Alles op tijd voor Kerstmis!', 'Nog zoveel pakjes te strikken!', 'Heb jij ook een belletje aan je muts?', 'De rendieren zijn er klaar voor!', 'Wij elfen slapen pas na Kerstmis', 'Vrolijk kerstfeest!']), () => elf.p.clone().add(new V3(0, .95, 0)), 2.6); return; }
  const m = dichtbij(mensen, (o, v) => v.set(o.px, .95 * o.s, o.pz), .55, ver);
  if (m) { m.actie = { soort: 'groet', t, ry: Math.atan2(camera.position.x - m.px, camera.position.z - m.pz) }; geluid('hoi'); zeg(pak(GROETEN), () => new V3(m.px, 2.3 * m.s, m.pz), 2.8); return; }
  const w = dichtbij(trein.delen, (o, v) => v.copy(o.g.position).add(new V3(0, 1.4, 0)), 1.7, ver + 2);
  if (w) { extra.treinTot = t + 6; geluid('fluit'); meld('Tuut tuut! De trein versnelt', 1600); return; }
  if (vlak) { tik(vlak, punt); return; }
  const g = straal.ray.intersectPlane(grond, new V3()); if (g && Math.hypot(g.x, g.z) < 75) { g.y = Math.max(0, hoogte(g.x, g.z)); gooiSneeuwbal(g); }
}
const vingers = new Set();
doek.addEventListener('pointerdown', e => { vingers.add(e.pointerId); neer = vingers.size > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; controls.autoRotate = false; if (zicht !== 'slee') vlucht = null; });
for (const soort of ['pointerup', 'pointercancel']) addEventListener(soort, e => vingers.delete(e.pointerId));
doek.addEventListener('click', e => { if (neer && Math.hypot(e.clientX - neer.x, e.clientY - neer.y) < 10 && performance.now() - neer.t < 500) tikOp(e); neer = null; });
doek.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) doek.style.cursor = richt(e).vlak ? 'pointer' : 'grab'; });
doek.addEventListener('wheel', () => { controls.autoRotate = false; vlucht = null; }, { passive: true });

/* ---------- Kerstman roepen: eerst een groet, dan kiezen ---------- */
const keuze = $('keuze');
const GROET = [['samen1', 'Ho ho ho! Welkom in ons kerstdorp!', 'Fijn dat je er bent. Vrolijk kerstfeest!'], ['samen2', 'Ho ho ho! Vrolijk kerstfeest!', 'En een gelukkig nieuwjaar!'], ['samen3', 'Ho ho ho! Mijn rendieren staan klaar. Vlieg je mee?', 'Trek je warme jas maar aan!'], ['samen4', 'Ho ho ho! Wat gezellig dat je er bent!', 'Kom je lekker opwarmen bij ons?']]; let groetNr = 0;
function openKerstman() {
  keuze.hidden = false; $('k-kerstman').setAttribute('aria-expanded', 'true'); melding.classList.add('weg');
  const [stem, tekst, antwoord] = GROET[groetNr++ % GROET.length]; spreek(stem); paar.actie = 'groet'; paar.t0 = uTijd.value; controls.autoRotate = false; if (slee.t < 0) gaNaar('kerstman');
  zeg(tekst, slee.t < 0 ? boven(paar.man) : () => slee.position.clone().add(new V3(0, 5, 0)), STEM[stem].vrouw);
  wolk.straks = { tekst: antwoord, plek: boven(paar.vrouw), duur: STEM[stem].duur - STEM[stem].vrouw + 1.3, tot: performance.now() + STEM[stem].vrouw * 1000, stem }; // eerst hij, dan zij
}
function sluitKeuze() { keuze.hidden = true; $('k-kerstman').setAttribute('aria-expanded', 'false'); }
const ACTIES = {
  dansen() { paar.actie = 'dansen'; paar.t0 = uTijd.value; spreek('dans'); if (stil.lied < 0) speelLied(0); gaNaar('kerstman'); zeg('Muziek! Kom, we gaan dansen!', boven(paar.man), 3); },
  vliegen() { if (!roepKerstman()) return; spreek('vlucht'); gaNaar('dorp'); meld('Tik de vallende cadeaus open', 3500); },
  mee() { if (roepKerstman()) spreek('vlucht'); gaNaar('slee'); zeg('Ho ho ho! Hou je vast, daar gaan we!', () => slee.position.clone().add(new V3(0, 5, 0)), 3.6); },
  cadeaus() { regenTot = uTijd.value + 9; spreek('cadeau'); gaNaar('dorp'); zeg('Ho ho ho! Kerstcadeaus voor iedereen!', boven(paar.man), 3.4); meld('Tik de vallende cadeaus open', 3500); },
  vuurwerk() { kiesSfeer('nacht'); vuurwerk(); geluid('vuur'); spreek('lucht'); gaNaar('dorp'); zeg('Kijk eens naar boven! Wat een prachtig vuurwerk!', boven(paar.man), 4.4); },
  reus() { paar.actie = 'reus'; paar.t0 = uTijd.value; spreek('reus'); gaNaar('reus'); zeg('Ho ho ho! Kijk eens hoe groot ik ben!', boven(paar.man), 5); }
};
keuze.querySelectorAll('button').forEach(b => b.onclick = () => { sluitKeuze(); ACTIES[b.dataset.actie](); });

/* ---------- Knoppen ---------- */
$('k-sfeer').onclick = () => { const r = ['schemer', 'nacht', 'dag']; kiesSfeer(r[(r.indexOf(sfeerNaam) + 1) % 3], rustig); geluid('plop'); };
let sneeuwStand = 1; // 0 = droog, 1 = sneeuw, 2 = storm
$('k-sneeuw').onclick = () => { sneeuwStand = (sneeuwStand + 1) % 3; $('k-sneeuw').setAttribute('aria-pressed', sneeuwStand > 0); if (sneeuwStand === 2) geluid('wind'); else geluid('plop'); meld(['Geen sneeuw', 'Het sneeuwt', 'Sneeuwstorm!'][sneeuwStand], 1500); };
$('k-kerstman').onclick = () => keuze.hidden ? openKerstman() : sluitKeuze();
let feest = false;
$('k-feest').onclick = () => {
  feest = !feest; $('k-feest').setAttribute('aria-pressed', feest); sluitKeuze();
  if (feest) { stopVoor(); if (stil.lied < 0) speelLied(0); else hervat(); if (sfeerNaam === 'dag') kiesSfeer('schemer'); regenVonken(new V3(0, 13, 0), 220, [...CADEAUKLEUR, '#ffe9a8'], 15); meld('Het hele dorp danst!', 2500); if (zicht === 'slee') gaNaar('dorp'); }
  else { meld('Iedereen even uitrusten', 1800); }
};
document.querySelectorAll('[data-zicht]').forEach(b => b.onclick = () => { controls.autoRotate = false; sluitKeuze(); gaNaar(b.dataset.zicht); });

/* ---------- Tijd ---------- */
let klokTik = 0, wasFeest = window.aftellen().feest;
const basisSter = new V3(0, 12.5, 0), naarDoel = (nu, doel, v) => nu + (doel - nu) * Math.min(1, v);
function werkBij(dt) {
  uTijd.value += dt; const t = uTijd.value, m = stil.muziek;
  extra.feest = naarDoel(extra.feest, feest ? 1 : 0, dt * 1.6); if (extra.feest < .004) extra.feest = 0;
  uDans.value = extra.feest * (rustig ? .35 : 1); hemel.uGek.value = extra.feest;
  // maat: volg de muziek als die speelt, anders een eigen tempo
  if (m && !m.paused && !m.muted && stil.lied >= 0) { const L = LIEDJES[stil.lied], mis = m.currentTime / (L.tel * L.slag) - uSlag.value; uSlag.value += dt / (L.tel * L.slag) + (mis - 2 * Math.round(mis / 2)) * Math.min(1, dt * 3); } else uSlag.value += dt / .6;
  extra.storm = naarDoel(extra.storm, sneeuwStand === 2 ? 1 : 0, dt * 1.2); uWind.value += dt * (1 + extra.storm * 2.5);
  uDrift.value.y += dt * (1 + extra.storm * 2.2); uDrift.value.x += dt * (.55 + extra.storm * 13);
  extra.trein = naarDoel(extra.trein, 1 + extra.feest * 1.3 + (t < extra.treinTot ? 1.2 : 0), dt * .7); trein.hoek += trein.snelheid * extra.trein * dt; zetTrein(); uTrein.value.set(trein.hoek, trein.snelheid * extra.trein, SPOOR);
  zetMensen(t); zetPaar(t, dt); zetVeren(dt); zetCadeaus(dt); zetBallen(dt); zetVuurwerk(dt); zetSlee(dt); zetElfen(t, dt);
  extra.molen = naarDoel(extra.molen, 1 + extra.storm * 2.5 + extra.feest + (t < extra.molenTot ? 2 : 0), dt * .7); extra.carrousel = naarDoel(extra.carrousel, 1 + (voor.naam === 'draai' ? .6 : extra.feest * .4), dt * .8); // hooguit 6 toeren per minuut
  extra.paardFase += dt * 2 * extra.carrousel;
  wieken.rotation.z -= dt * .42 * extra.molen; draaimolen.rotation.y += dt * .38 * extra.carrousel;
  draaimolen.paarden.forEach((p, i) => p.position.y = 1.7 + Math.sin(extra.paardFase + i * 1.6) * .28);
  ster.rotation.y += dt * (.5 + extra.feest * 2.5); vervorm(basisSter, 22, 0, 0, ster.position);
  for (const [, , g] of wijzers) vervorm(g.userData.rust, 15, 0, -17.5, g.position);
  bord.groep.rotation.x = Math.sin(uWind.value * 1.3) * (.035 + extra.storm * .12);
  { // sneeuwman: springt na een tik, groeit en danst op het feest
    let s = 1 + extra.feest * .9, y = 0, plet = 0; if (extra.sprong >= 0) { extra.sprong += dt / 1.8; const u = extra.sprong, h = Math.abs(Math.sin(u * Math.PI * 3)); y = h * 1.6 * (1 - u); plet = (1 - h) * .22 * (1 - u); sneeuwman.rotation.y = .5 + glad(0, .7, u) * TAU; if (u >= 1) { extra.sprong = -1; sneeuwman.rotation.y = .5; } }
    const d = Math.sin(uSlag.value * TAU) * extra.feest; sneeuwman.position.y = y + Math.abs(Math.sin(uSlag.value * Math.PI)) * .5 * extra.feest; sneeuwman.scale.set(s * (1 + plet * .5 - d * .05), s * (1 - plet + d * .09), s * (1 + plet * .5 - d * .05)); sneeuwman.rotation.z = Math.sin(uSlag.value * Math.PI) * .16 * extra.feest + Math.sin(t * .9) * .015;
  }
  if (extra.feest > .5 && Math.random() < dt * 9) { const a = willekeur(0, TAU), r = willekeur(2, 24); schiet(new V3(Math.sin(a) * r, willekeur(12, 20), Math.cos(a) * r), willekeur(-2, 2), 0, willekeur(-2, 2), pak([...CADEAUKLEUR, '#ffe9a8']), 5, .28, 1); }
  uSneeuw.value = naarDoel(uSneeuw.value, sneeuwStand ? .55 + .45 * extra.storm : 0, dt * 1.6);
  if (vonk.vers) { vonk.vers = false; for (const k in vonk.a) vonk.a[k].needsUpdate = true; }
  zetSfeer(dt); zetCamera(dt); zetWolk();
  if ((klokTik -= dt) < 0) { klokTik = .25; zetKlok(); zetBord(); const nu = window.aftellen().feest; if (nu && !wasFeest) { vuurwerk(); meld('Zalig kerstfeest!', 9000); } wasFeest = nu; }
}
// De kwaliteit past zich hooguit twee keer aan, en altijd vlak voor het tekenen
let duur = 0, beelden = 0, vorige = 0, stappen = 0;
function lus(nu) {
  const echt = (nu - vorige) / 1000; vorige = nu; if (moetMeten) meet();
  werkBij(Math.min(echt, .05)); teken();
  if (stappen < 2 && nu > 5000 && echt < .3) { duur += echt; if (++beelden === 90) { if (duur / beelden > .027 && pr > 1.25) { pr = Math.max(1.25, pr * .8); moetMeten = true; } stappen++; duur = beelden = 0; } }
}
meet(); pasSfeerToe(); kiesSfeer('schemer', true); uSneeuw.value = .55; gestart = true; gaNaar('dorp', true); controls.autoRotate = !rustig; werkBij(.001);
document.fonts?.ready.then(() => { bord.oud = ''; });
clearTimeout(window.laadTimer);
window.kerstdorp = { elfen, elfDeel, strook, rijP, kudde, scene, hoogte, VLUCHT, riem, sleeSchaduw, SIER, trein, HUIZEN, werkBij, beeld: teken, meet, gaNaar, kiesSfeer, roepKerstman, renderer, raakvlakken, tik, camera, ACTIES, LIEDJES, EFFECT, klank, maakLied, leesNoten, mensen, paar, stil, voor, STEM, extra, cadeaus, draaimolen, slee, uDans, veren, liedUrl };
if (!window.__stil) renderer.setAnimationLoop(lus);
setTimeout(zetKlaar, 900);
meld('Tik op alles: huizen, mensen, kramen, trein, sneeuw. Of roep de kerstman', 6500);
