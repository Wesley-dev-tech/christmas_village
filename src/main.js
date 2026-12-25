import * as THREE from 'three';
import { maakBovenlucht } from './bovenlucht.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { been, plaats as plekOp, richting, vaart, draaiing } from './gang.js';
import { maakFilm, TITELS, NAMEN, TEKSTEN } from './verhalen.js';
import { bouwStation, rijtuig, leefStation, REIZIGERS, PERRONELFEN, BALKON } from './station.js';
import { VOLK, BRIEF } from './volk.js';
import { WIE, PAST, SOMS, sleutel } from './zinnen.js';
import { gelaatVorm, gelaatBlos } from './gelaat.js';
import { maakMonden, volgMond, LACH, OH, DICHT as MONDDICHT, PRAAT, maakKlanken, klankOp } from './mond.js';
import { maakBreisel, maakBreiwerk } from './sjaal.js';
import { maakKerk, kerkGevel, klokSlagen } from './kerk.js';
import { maakKoor, KOORVOLK, KOORPLEK, liedVan } from './koor.js';
import { LIEDEREN } from './koorklank.js';
import { rekT, rekA, maat, TOCHT, tochtT, knalA } from './showklok.js';
import { maakWegwijzers, PALEN } from './wegwijzer.js';
import { bouwPronkboom, maakGlans, sterVlakken, zetGlans } from './boomsier.js';
import { elfHoogte, DORPELFEN, EG } from './elfendorp.js';
import { HALTE, HALTEPAD, halteRijdt, halteWeg } from './halte.js';
import { maakSlagbomen } from './slagboom.js';
import { maakFonteinen } from './fontein.js';
import { VS, maakFeestfilm } from './feestfilm.js';
import filmKerst from './film-kerst.js';
import filmEindejaar from './film-eindejaar.js';
import filmNieuwjaar from './film-nieuwjaar.js';
import filmWinter from './film-winter.js';
import { maakLasers, maakBordvuur } from './laser.js';
import { FONTEIN } from './elfenfeest.js';
import { maakKermis, kermisHoogte, KG, KERMISVOLK, kermisGeluid } from './kermis.js';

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

// Het dorp wordt in stukken gebouwd. Na elk stuk gaan de volgende lichtjes op het startscherm aan (van de 32), en krijgt het scherm even de tijd om dat te tonen
const adem = async n => { if (window.__stil) return; window.laad?.(n); await new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); }); };
/* ---------- Basis: renderer, scene, camera ---------- */
// We tekenen rechtstreeks naar het scherm, zonder nabewerking: die gaf een flikkerend beeld
const mobiel = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.debug.checkShaderErrors = /^(localhost|127\.)/.test(location.hostname); // foutmeldingen van shaders ophalen houdt het beeld op, dat doen we enkel bij het ontwikkelen
document.body.prepend(renderer.domElement);
// Wat dezelfde shader deelt, komt na elkaar: anders wisselt de kaart tientallen keren per beeld heen en weer tussen figuren met en zonder eigen kleur
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.materialVariant - b.materialVariant || !!a.object.instanceColor - !!b.object.instanceColor || a.z - b.z || a.id - b.id);
const doek = renderer.domElement, scherm = { w: innerWidth, h: innerHeight, kop: 152, kopB: 270, knop: 330 };
doek.setAttribute('role', 'img');
doek.setAttribute('aria-label', 'Draaibaar 3D-kerstdorp met kerstboom, kerk, markt, vijver en trein');

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c9a0a8', 80, 220);
const camera = new THREE.PerspectiveCamera(40, 1, .5, 900);
const controls = new OrbitControls(camera, doek);
Object.assign(controls, { enableDamping: true, dampingFactor: .07, enablePan: false, rotateSpeed: .7, minDistance: 7, maxDistance: 340, maxPolarAngle: 1.52, minPolarAngle: .25, autoRotateSpeed: .35 });

const hemi = new THREE.HemisphereLight('#fff', '#888', 1);
const zon = new THREE.DirectionalLight('#fff', 1);
zon.castShadow = true;
zon.shadow.mapSize.set(2576, 2048); // aan de kant van de kermis wat breder, even fijn als voorheen
Object.assign(zon.shadow.camera, { left: -52, right: 79, top: 52, bottom: -52, near: 10, far: 220 });
zon.shadow.bias = -.0006; zon.shadow.normalBias = .08;
scene.add(hemi, zon);

// Stand van de kerstshow, zie verder bij 'De grote kerstshow'
const kshow = { aan: false, straks: 0, meld: false, gezien: false, t: 0, nr: 0, klok: null, m: 0, dans: 0, kijk: 0, arm: 0, tel: 0, sfeer: 'nacht', wacht: 0, vuil: false, P: periode(), T: 0, A: 0, s: 0, S: null }; // P = de periode op de kalender waarin de show begon, S = het script, T = tijd op de showklok (op oudejaarsavond eerst onder nul; t blijft dan op nul wachten)
const uT1 = { value: new THREE.Vector4() }, uT2 = { value: new THREE.Vector4() }, uTA = { value: new THREE.Color('#fff') }, uTB = { value: new THREE.Color('#fff') };
// Lichtregie per plek: uT1 = (show aan, doven 0-1, straal van de lichtgolf, hoogte in de boom), uT2 = (patroon sterk, tel, patroon nr, rand gloeit)
const TOON = `uniform vec4 uT1,uT2; uniform vec3 uTA,uTB;
float toon(vec3 w,vec2 cel,float f,out vec3 kl){ kl=uTA; if(uT1.x<-.001){ // kerstverhaal: alles dooft tot uT1.y, licht komt terug in een bol met straal uT1.z rond uT2.yzw, het podium blijft aan
    float ver=distance(w,uT2.yzw), pod=step(0.,uT1.w)*(1.-smoothstep(3.3,4.4,distance(w.xz,vec2(-6.3,17.1)))), aanV=1.-smoothstep(uT1.z*.5,uT1.z,ver), randV=exp(-pow((ver-uT1.z*.8)*.22,2.))*abs(uT1.w); return mix(1.,max(max(uT1.y,pod),aanV*1.12+randV),-uT1.x); }
  if(uT1.x<.001) return 1.;
  float d=length(w.xz), r=fract(sin(dot(cel,vec2(12.9898,78.233)))*43758.5453), uit=1.-smoothstep(r*.86,r*.86+.14,uT1.y), aan, rand;
  if(d<4.3&&w.y<13.5){ aan=1.-smoothstep(uT1.w-.8,uT1.w,w.y); rand=exp(-pow((w.y-uT1.w+.5)*1.2,2.)); } else { aan=1.-smoothstep(uT1.z-3.,uT1.z,d); rand=exp(-pow((d-uT1.z+2.)*.32,2.)); }
  float s=uT2.z<.5?cos(6.2832*(d*.055-uT2.y*.5)):uT2.z<1.5?cos(6.2832*(w.y*.15-uT2.y*.5)):uT2.z<2.5?cos(3.14159*(uT2.y+step(.5,fract(f*.41)))):cos(atan(w.x,w.z)*3.-uT2.y*3.14159); s=.5+.5*s;
  kl=mix(uTA,uTB,s); float h=(max(uit,aan)+rand*1.3*uT2.w)*mix(1.,.34+.95*s,uT2.x); return mix(1.,h,uT1.x); }
`;
/* ---------- Dansende gebouwen: elk gebouw vervormt rond zijn eigen spil, in de shader ---------- */
const PLEK = 24, uDans = { value: 0 }, uBouw = { value: 0 }, /* gebouwen en bomen dansen niet mee, enkel mensen en elfen */ uSlag = { value: 0 }, uWind = { value: 0 }, uStuiter = { value: new Float32Array(PLEK) };
const VERVORM = `uniform float uBouw,uSlag; uniform float uStuiter[${PLEK}]; attribute vec3 spil;
uniform float uWind;
vec3 vervorm(vec3 p){ if(spil.z<-.01){ float g=-spil.z, wf=spil.x*.21+spil.y*.17, wb=g*pow(max(p.y/g+.1,0.)*.22,1.6);
  return p+vec3(wb*(.07*sin(uWind*1.4+wf)+uBouw*.75*sin(uSlag*3.1416+wf)),0.,wb*(.05*cos(uWind*1.1+wf*1.3)+uBouw*.3*cos(uSlag*3.1416+wf))); }
  int n=int(spil.z+.5); if(n<1) return p; float f=float(n)*1.7, y=max(p.y,0.);
  float rek=1.+uBouw*.17*sin(uSlag*6.2832+f)+uStuiter[n]; vec2 q=(p.xz-spil.xy)/sqrt(rek);
  float dr=n==15?0.:uBouw*.05*y*sin(uSlag*3.1416+f*2.); q=mat2(cos(dr),sin(dr),-sin(dr),cos(dr))*q;
  float k=uBouw*1.5*pow(y*.1,1.3); return vec3(spil.x+q.x+k*sin(uSlag*3.1416+f),p.y*rek,spil.y+q.y+k*.5*cos(uSlag*3.1416+f)); }`;
function dansbaar(m) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uBouw, uSlag, uStuiter, uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERVORM).replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifndef USE_INSTANCING\ntransformed=vervorm(transformed);\n#endif'); };
  m.customProgramCacheKey = () => 'dansbaar'; return m;
}
// Warm licht op de slee, de kerstman en de rendieren als ze 's nachts vliegen: zachte gloed schuin van voren, zonder extra lamp
const uWarm = { value: 0 }, uHaard = { value: 0 }, warmMat = new Map();
// Gloed van het haardvuur op de kerstman en de kerstvrouw als ze een verhaal vertellen: gezicht, baard en jas blijven goed zichtbaar, zonder extra lamp
const haard = s => { s.uniforms.uHaard = uHaard; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHaard;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.46)*uHaard*(.16+.9*pow(max(dot(normal,normalize(vec3(.12,.25,.95))),0.),1.5));'); };
function warm(m) {
  if (!m.isMeshStandardMaterial) return m; if (warmMat.has(m)) return warmMat.get(m); const c = m.clone(), eerst = m.onBeforeCompile, sleutel = m.customProgramCacheKey();
  c.onBeforeCompile = (s, r) => { eerst.call(m, s, r); s.uniforms.uWarm = uWarm; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWarm;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.5)*uWarm*(.2+.95*pow(max(dot(normal,normalize(vec3(-.35,.5,.8))),0.),1.3));'); };
  c.customProgramCacheKey = () => sleutel + '-warm'; warmMat.set(m, c); return c;
}
const vastMat = dansbaar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 }));
const lichtMat = dansbaar(new THREE.MeshBasicMaterial({ vertexColors: true }));
function regie(m, naam, cel, laagst) { // voegt de lichtregie van de show toe aan een materiaal
  const eerst = m.onBeforeCompile; m.onBeforeCompile = s => {
    eerst?.(s); Object.assign(s.uniforms, { uT1, uT2, uTA, uTB });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TOON + 'varying vec4 vT;').replace('#include <project_vertex>', `vec4 wT=vec4(transformed,1.);
#ifdef USE_INSTANCING
wT=instanceMatrix*wT;
#endif
wT=modelMatrix*wT; vec3 kT; vT.a=toon(wT.xyz,${cel},wT.x+wT.z,kT); vT.rgb=kT;
#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uT1,uT2; varying vec4 vT;').replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,vT.rgb*max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),min(1.,uT1.x*uT2.x*1.05))*max(vT.a,${laagst});`);
  }; m.customProgramCacheKey = () => naam; return m;
}
regie(lichtMat, 'licht', 'spil.z>.5?spil.xy:floor(wT.xz*.45)', '.015');
const popMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), uKlaar = { value: 0 }, uAvond = { value: 0 }; // uKlaar en uAvond: warme gloed over de winterkermis en het elfendorp
const elfStof = popMat.clone(); elfStof.onBeforeCompile = q => { q.uniforms.uKlaar = uKlaar; q.uniforms.uAvond = uAvond; // elfen lopen overal: ze krijgen die gloed alleen aan die kant van het spoor
  q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vKlaar,vWerk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 plekK=modelMatrix*\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\nvec4(0.,0.,0.,1.); vKlaar=smoothstep(45.,48.,plekK.z); vWerk=step(50.,plekK.z)*step(plekK.z,53.4)*step(-15.6,plekK.x)*step(plekK.x,-6.2)+1.7*(1.-step(2.4,distance(plekK.xz,vec2(-10.45,68.95))));'); /* ook binnen in de bakkerij */
  q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKlaar,uAvond; varying float vKlaar,vWerk;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.68)*(max(uKlaar,uAvond)*vKlaar+.16*vWerk);'); };
const woudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }); // dennen wiegen in de wind
woudMat.onBeforeCompile = s => { Object.assign(s.uniforms, { uBouw, uSlag, uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBouw,uSlag,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  float wf=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17, wb=pow(max(position.y,0.)*.22,1.6);
  transformed.x+=wb*(.07*sin(uWind*1.4+wf)+uBouw*.75*sin(uSlag*3.1416+wf)); transformed.z+=wb*(.05*cos(uWind*1.1+wf*1.3)+uBouw*.3*cos(uSlag*3.1416+wf));`); };
woudMat.customProgramCacheKey = () => 'woud';
// Dezelfde vervorming op de processor, voor losse delen zoals klokwijzers en de ster
function vervorm(p, n, sx, sz, uit) {
  const f = n * 1.7, pi = Math.PI, d = 0, b = uSlag.value, y = Math.max(p.y, 0), rek = 1 + d * .17 * Math.sin(b * 2 * pi + f) + uStuiter.value[n], k = d * 1.5 * (y * .1) ** 1.3, w = Math.sqrt(rek);
  return uit.set(sx + (p.x - sx) / w + k * Math.sin(b * pi + f), p.y * rek, sz + (p.z - sz) / w + k * .5 * Math.cos(b * pi + f));
}

/* ---------- Bouwdoos: alles wordt per laag tot een mesh samengevoegd ---------- */
// Zachte blos: een vlakje dat precies de ronding van het gezicht volgt. E = eivormen [y, z, straal x, y, z] waaruit het hoofd bestaat
function blosVlak(E, x0, y0, R, los) {
  const g = new THREE.RingGeometry(.0004, R, 12, 3), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + x0, y = p.getY(i) * .85 + y0, d = Math.hypot(x - x0, (y - y0) / .85) / R; let z = -1, e = E[0]; for (const q of E) { const w = 1 - (x / q[2]) ** 2 - ((y - q[0]) / q[3]) ** 2; if (w > 0 && q[1] + q[4] * Math.sqrt(w) > z) { z = q[1] + q[4] * Math.sqrt(w); e = q; } }
    p.setXYZ(i, x, y, z + los * (1 - d)); const v = new V3(x / e[2] ** 2, (y - e[0]) / e[3] ** 2, (z - e[1]) / e[4] ** 2).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g;
}
const blosRand = (x0, y0, R) => (x, y) => glad(.1, 1, Math.hypot(Math.abs(x) - x0, (y - y0) / .85) / R);
const RUIMTE = 5; // extra marge rond een blok: de huizen veren mee tijdens het feest, en de dennen wiegen
function vakken(stukken, maat) { // verdeelt vormen over een raster; heel grote stukken krijgen samen een eigen vak
  const M = new Map(); for (const g of stukken) { g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere, k = r > maat * .6 ? 'groot' : Math.floor(c.x / maat + .5) + ',' + Math.floor(c.z / maat + .5); (M.get(k) || M.set(k, []).get(k)).push(g); }
  const L = [...M.values()], n = l => l.reduce((a, g) => a + g.attributes.position.count, 0); return L.sort((a, b) => n(b) - n(a));
}
function deelVan(g, punten) { // een stuk van een vorm, met dezelfde punten in het geheugen en een eigen lijst van welke
  const d = new THREE.BufferGeometry(), B = new THREE.Box3(), v = new V3(), P = g.attributes.position; for (const n in g.attributes) d.setAttribute(n, g.attributes[n]); d.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(punten) : new Uint16Array(punten), 1));
  for (const i of punten) B.expandByPoint(v.fromBufferAttribute(P, i)); d.boundingBox = B; const S = d.boundingSphere = new THREE.Sphere(); B.getCenter(S.center); let r = 0; for (const i of punten) r = Math.max(r, S.center.distanceToSquared(v.fromBufferAttribute(P, i))); S.radius = Math.sqrt(r) + RUIMTE; return d;
}
const GM = new THREE.Matrix4(), GL = new THREE.Matrix4(), GN = new THREE.Matrix3(), GP = new V3(), GS = new V3(), G1 = new V3(1, 1, 1), GQ = new THREE.Quaternion(), GE = new THREE.Euler(), GK = new THREE.Color();
const MALLEN = new Map(), mal = (soort, a, b, c, d) => { const s = soort + a + ',' + b + ',' + c + ',' + d; let g = MALLEN.get(s); if (!g) MALLEN.set(s, g = soort === 'd' ? new THREE.BoxGeometry(a, b, c) : soort === 's' ? new RoundedBoxGeometry(a, b, c, 2, d) : soort === 'c' ? new THREE.CylinderGeometry(a, b, c, d) : new THREE.SphereGeometry(a, b, c)); return g; }; // elke maat wordt maar een keer gemaakt
// Een iPhone sluit een pagina af die te veel geheugen vraagt, en dan begint het dorp opnieuw. Wat stilstaat, wordt daarom klein ingepakt en verdwijnt uit het gewone geheugen zodra de grafische kaart het heeft
const vasteVormen = new Set(), LEEG = new Float32Array(0);
const TABEL = new Int32Array(1 << 16), inpak = m => { if (m.geometry.attributes.position.count > 15000) zuinig(m.geometry); else vasteVormen.add(m); }; // de grootste meteen, dan loopt het geheugen ook tijdens het bouwen niet vol
function zuinig(g) {
  const A = g.attributes, n = A.position?.count; if (!n || g.userData.zuinig || g.morphAttributes.position) return; g.userData.zuinig = true; if (!g.boundingSphere) g.computeBoundingSphere();
  const klein = {}, pak = (naam, Soort, maal, laag) => { const a = A[naam]; if (!a || a.itemSize !== 3 || !(a.array instanceof Float32Array)) return; const f = a.array, d = new Soort(n * 4); for (let i = 0; i < f.length; i++) if (f[i] > 1.0001 || f[i] < laag) return; for (let i = 0, j = 0, k = 0; i < n; i++, j += 3, k += 4) { d[k] = Math.round(f[j] * maal); d[k + 1] = Math.round(f[j + 1] * maal); d[k + 2] = Math.round(f[j + 2] * maal); } klein[naam] = d; };
  pak('normal', Int8Array, 127, -1.0001); pak('color', Uint16Array, 65535, 0);
  if (A.spil && !A.spil.isInterleavedBufferAttribute) { let nul = true; const f = A.spil.array; for (let i = 0; i < f.length; i++) if (f[i]) { nul = false; break; } if (nul) g.deleteAttribute('spil'); } // geen spil: de grafische kaart leest dan vanzelf nul
  // Hoekpunten die meermaals voorkomen, worden een keer bewaard: minder geheugen, en de grafische kaart rekent ze ook maar een keer uit
  let m = n; const lijst = Object.entries(g.attributes);
  if (!g.index && n > 60 && !g.groups.length && g.drawRange.count === Infinity && lijst.every(([k, a]) => klein[k] || !a.isInterleavedBufferAttribute && a.array.BYTES_PER_ELEMENT === 4)) {
    const D = lijst.map(([k, a]) => { const f = klein[k] || a.array; return [new Int32Array(f.buffer, f.byteOffset, f.byteLength >> 2), (f.byteLength >> 2) / n]; }), ix = new Uint32Array(n), Q = D.length; m = 0; TABEL.fill(-1);
    for (let i = 0; i < n; i++) {
      let h = 7; for (let q = 0; q < Q; q++) { const [d, w] = D[q]; for (let k = i * w, e = k + w; k < e; k++) h = Math.imul(h ^ d[k], 0x5bd1e995) ^ h >>> 15; }
      h = (h ^ h >>> 16) & 65535; const o = TABEL[h]; let zelfde = o >= 0; for (let q = 0; zelfde && q < Q; q++) { const [d, w] = D[q]; for (let k = 0, x = i * w, y = o * w; k < w; k++) if (d[x + k] !== d[y + k]) { zelfde = false; break; } }
      if (zelfde) { ix[i] = o; continue; } if (m < i) for (let q = 0; q < Q; q++) { const [d, w] = D[q]; for (let k = 0; k < w; k++) d[m * w + k] = d[i * w + k]; } TABEL[h] = ix[i] = m++;
    }
    g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(ix) : ix, 1));
  }
  for (const [k, a] of lijst) { const f = klein[k] || a.array; if (klein[k]) g.setAttribute(k, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(m < n ? f.slice(0, m * 4) : f, 4), 3, 0, true)); else if (m < n) g.setAttribute(k, new THREE.BufferAttribute(f.slice(0, m * a.itemSize), a.itemSize, a.normalized)); }
  const weg = function () { this.array = LEEG; }; for (const a of Object.values(g.attributes)) (a.isInterleavedBufferAttribute ? a.data : a).onUpload(weg); g.index?.onUpload(weg);
}
class Bouw {
  constructor() { this.m = new THREE.Matrix4(); this.vast = []; this.licht = []; this.id = -1; this.spil = [0, 0, 0]; }
  met(x, y, z, ry, fn, rx = 0, rz = 0) {
    const oud = this.m;
    this.m = oud.clone().multiply(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1)));
    fn(); this.m = oud;
  }
  punt(x, y, z) { return new V3(x, y, z).applyMatrix4(this.m); }
  // Zet een vorm op haar plaats, met haar kleur. Alles in een keer uitgerekend (schaal, plaats, draaiing en waar de bouwer staat), want het dorp heeft er duizenden
  geo(g, kleur, x = 0, y = 0, z = 0, r = {}, laag = 'vast') {
    const P = g.attributes.position, N = g.attributes.normal, I = g.index?.array, n = I ? I.length : P.count, p = new Float32Array(n * 3), q = N && new Float32Array(n * 3), k = new Float32Array(n * 3), sp = new Float32Array(n * 3), A = P.array, B = N?.array, c = GK.set(kleur), voet = r.voet, verloop = r.verloop;
    GM.compose(GP.set(x, y, z), GQ.setFromEuler(GE.set(r.rx || 0, r.ry || 0, r.rz || 0)), G1); if (r.schaal) GM.scale(GS.set(...r.schaal)); const L = voet || verloop ? GL.copy(GM).elements : null, e = GM.premultiply(this.m).elements, m = GN.getNormalMatrix(GM).elements, S = this.spil[2] ? this.spil : null;
    for (let i = 0, o = 0; i < n; i++, o += 3) {
      const a = (I ? I[i] : i) * 3, px = A[a], py = A[a + 1], pz = A[a + 2]; p[o] = e[0] * px + e[4] * py + e[8] * pz + e[12]; p[o + 1] = e[1] * px + e[5] * py + e[9] * pz + e[13]; p[o + 2] = e[2] * px + e[6] * py + e[10] * pz + e[14];
      if (q) { const nx = B[a], ny = B[a + 1], nz = B[a + 2], u = m[0] * nx + m[3] * ny + m[6] * nz, v = m[1] * nx + m[4] * ny + m[7] * nz, w = m[2] * nx + m[5] * ny + m[8] * nz, l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); q[o] = u * l; q[o + 1] = v * l; q[o + 2] = w * l; }
      if (L) { // donkerder aan de voet, of naar de rand toe wit: dat gaat naadloos over in de huid
        const X = L[0] * px + L[4] * py + L[8] * pz + L[12], Y = L[1] * px + L[5] * py + L[9] * pz + L[13], Z = L[2] * px + L[6] * py + L[10] * pz + L[14], f = voet ? voet + (1 - voet) * klem(Y / 4, 0, 1) : 1, w = verloop ? verloop(X, Y, Z) : 0; k[o] = meng(c.r, 1, w) * f; k[o + 1] = meng(c.g, 1, w) * f; k[o + 2] = meng(c.b, 1, w) * f;
      } else { k[o] = c.r; k[o + 1] = c.g; k[o + 2] = c.b; }
      if (S) { sp[o] = S[0]; sp[o + 1] = S[1]; sp[o + 2] = S[2]; }
    }
    const uit = new THREE.BufferGeometry(); uit.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (q) uit.setAttribute('normal', new THREE.BufferAttribute(q, 3)); uit.setAttribute('color', new THREE.BufferAttribute(k, 3)); uit.setAttribute('spil', new THREE.BufferAttribute(sp, 3)); uit.userData.id = this.id; this[laag].push(uit);
  }
  // Doos met de onderkant op y
  doos(w, h, d, x, y, z, kleur, r = {}, laag) { this.geo(mal('d', w, h, d), kleur, x, y + h / 2, z, r, laag); }
  sneeuw(w, h, d, x, y, z, r = {}) { this.geo(mal('s', w, h, d, Math.min(w, h, d) * .48), WIT, x, y + h / 2, z, r); }
  cil(r1, r2, h, x, y, z, kleur, seg = 12, r = {}, laag) { this.geo(mal('c', r1, r2, h, seg), kleur, x, y + h / 2, z, r, laag); }
  bol(s, x, y, z, kleur, r = {}, laag) { this.geo(mal('b', s, 14, 10), kleur, x, y, z, r, laag); }
  vorm(punten, diep, kleur, z, r = {}) {
    const s = new THREE.Shape(punten.map(p => new THREE.Vector2(...p)));
    this.geo(new THREE.ExtrudeGeometry(s, { depth: diep, bevelEnabled: false }), kleur, 0, 0, z, r);
  }
  // blok: knip in vakken van zoveel meter, elk met zijn eigen omtrek, zodat wat buiten beeld valt niet getekend wordt. Stukken blijven heel en in dezelfde volgorde
  klaar(ouder, schaduw = true, mat = vastMat, blok = 0) {
    const uit = {};
    if (blok && this.vast.length) {
      for (const d of vakken(this.vast, blok)) { const m = new THREE.Mesh(mergeGeometries(d), mat); m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += RUIMTE; m.castShadow = m.receiveShadow = schaduw; ouder.add(m); (uit.blokken ||= []).push(m); inpak(m); }
    } else if (this.vast.length) {
      const m = uit.vast = new THREE.Mesh(mergeGeometries(this.vast), mat);
      m.castShadow = m.receiveShadow = schaduw; ouder.add(m); inpak(m);
    }
    if (this.licht.length) {
      uit.bereik = {}; let start = 0;
      for (const g of this.licht) {
        const n = g.attributes.position.count;
        if (g.userData.id >= 0) (uit.bereik[g.userData.id] ||= []).push([start, n]);
        start += n;
      }
      uit.licht = new THREE.Mesh(mergeGeometries(this.licht), lichtMat); if (!blok) ouder.add(uit.licht); else { // de kleuren blijven in een lijst, want ramen gaan aan en uit: elk vak wijst enkel zijn eigen punten aan
        let v = 0; const plek = new Map(this.licht.map(g => [g, (v += g.attributes.position.count) - g.attributes.position.count])); for (const d of vakken(this.licht, blok)) ouder.add(new THREE.Mesh(deelVan(uit.licht.geometry, d.flatMap(g => Array.from({ length: g.attributes.position.count }, (_, i) => plek.get(g) + i))), lichtMat)); }
    }
    this.vast = []; this.licht = []; // de losse stukken zijn opgegaan in het geheel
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
    uniforms: { uTijd, uSchaal, uLamp, uBouw, uSlag, uStuiter, uWind, uT1, uT2, uTA, uTB, uMaat: { value: maat }, uKern: { value: kern }, uGrens: { value: grens } },
    vertexShader: VERVORM + TOON + `attribute vec3 kleur; attribute float fase; uniform float uTijd,uSchaal,uMaat,uGrens,uKern; varying vec3 vK; varying float vF;
      void main(){ vec4 mv=modelViewMatrix*vec4(vervorm(position),1.); gl_Position=projectionMatrix*mv;
      vec3 w=(modelMatrix*vec4(position,1.)).xyz, kl; float h=toon(w,spil.z>.5?spil.xy:floor(w.xz*.45),fase,kl); vF=clamp(uT1.x*uT2.x*1.3,0.,1.); vK=mix(kleur,kl,vF)*h*(.84+.16*sin(uTijd*1.6+fase)); gl_PointSize=clamp(uMaat*4.*(1.+vF*.7)*(uKern>.7?mix(.55,1.,smoothstep(7.,34.,-mv.z)):1.)*uSchaal/-mv.z,3.,uSchaal*uGrens*(1.+vF*.5)); }`,
    fragmentShader: `varying vec3 vK; varying float vF; uniform float uLamp,uKern; uniform vec4 uT1; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      float kern=uKern*smoothstep(.34,.2,d), gloed=pow(1.-d,2.6);
      gl_FragColor=vec4((vK*mix(kern*1.7+gloed*.4,kern*.75+gloed*.75,vF)+vec3(kern*.1*(1.-vF))*(uT1.x<0.?smoothstep(0.,.05,vK.r+vK.g+vK.b):1.))*uLamp,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; ouder.add(p); return p;
}
const lampLijst = [];
const BONT = ['#ff3b3b', '#ffb52e', '#38d66b', '#3d8bff', '#ff6fd0'];
const zetLamp = (b, x, y, z, k) => lampLijst.push({ p: b.punt(x, y, z), k, s: b.spil[2] ? [...b.spil] : null });
// Het snoer van de lichtslingers: een lint dat altijd naar de camera kijkt, nooit dunner dan een beeldpunt. Onder elk lampje hangt een kleine fitting. Alles samen een tekenopdracht
const snoeren = [], FITTING = .075;
function maakSnoeren(lijst, ouder) {
  const N = lijst.reduce((q, l) => q + l.p.length - 1 + (l.lamp?.length || 0), 0), P = new Float32Array(N * 12), R = new Float32Array(N * 12), K = new Float32Array(N * 16), S = new Float32Array(N * 12), ix = new Uint32Array(N * 6), v = new V3(), c = new THREE.Color(); let n = 0;
  const vak = (a, b, br, g0, g1, kl, sp) => { v.subVectors(b, a); c.set(kl); for (let j = 0; j < 4; j++) { const q = j < 2 ? a : b, o = n * 4 + j; P.set([q.x, q.y, q.z], o * 3); R.set([v.x, v.y, v.z], o * 3); K.set([j % 2 ? br : -br, j < 2 ? g0 : g1, c.r * .99 + Math.floor(c.g * 255), c.b * .8], o * 4); S.set(sp, o * 3); } ix.set([0, 1, 2, 2, 1, 3].map(q => n * 4 + q), n * 6); n++; };
  for (const { p, lamp = [], dik = .014, k = '#ffd58a', spil = [0, 0, 0] } of lijst) { const bij = i => p.length < 3 ? 0 : lamp.length ? .15 : .1; for (let i = 0; i + 1 < p.length; i++) vak(p[i], p[i + 1], dik, bij(i), bij(i + 1), k, spil); for (const q of lamp) vak(v.clone().copy(q).setY(q.y + FITTING), q.clone().setY(q.y + .02), .03, .1, .8, k, spil); }
  const g = new THREE.BufferGeometry(); for (const [naam, a, m] of [['position', P, 3], ['richting', R, 3], ['kk', K, 4], ['spil', S, 3]]) g.setAttribute(naam, new THREE.BufferAttribute(a, m)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 999 }, uSchaal, uLamp, uBouw, uSlag, uStuiter, uWind, uT1, uT2, uTA, uTB },
    vertexShader: VERVORM + TOON + `attribute vec3 richting; attribute vec4 kk; uniform float uSchaal,uLamp,fogNear,fogFar; varying vec4 vS;
      void main(){ vec4 a=modelViewMatrix*vec4(vervorm(position),1.); vec3 d=(modelViewMatrix*vec4(richting,0.)).xyz, z=normalize(cross(d,a.xyz)+vec3(1e-5)); float b=abs(kk.x), w=max(b,.62*-a.z/uSchaal); a.xyz+=z*w*sign(kk.x); gl_Position=projectionMatrix*a;
        vec3 kl, k=vec3(fract(kk.z),floor(kk.z)/255.,kk.w); vec3 p=(modelMatrix*vec4(position,1.)).xyz; float h=min(1.,toon(p,floor(p.xz*.45),0.,kl))*uLamp; vS=vec4(vec3(.034,.030,.027)+k*kk.y*h*.32,clamp(b/w*1.25,.3,1.)*smoothstep(.8,2.4,-a.z)*(1.-smoothstep(fogNear,fogFar,-a.z))); }`, // in de sneeuwstorm verdwijnt het snoer mee in de mist
    fragmentShader: `varying vec4 vS; void main(){ gl_FragColor=vS;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -1; ouder.add(o); return o;
}
function slinger(b, a, c, n, kleuren, door = 0) {
  const op = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - door * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
  if (door) { const p = [], lamp = []; for (let i = 0; i <= n * 2; i++) p.push(b.punt(...op(i / n / 2))); for (let i = 1; i < n; i++) { const [x, y, z] = op(i / n); lamp.push(b.punt(x, y - FITTING, z)); lampLijst.push({ p: lamp.at(-1).clone(), k: kleuren[i % kleuren.length], s: b.spil[2] ? [...b.spil] : null }); } snoeren.push({ p, lamp, k: kleuren[0] }); return; } // hangt tussen twee haken: aan de haken zelf geen lampje
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    zetLamp(b, a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - door * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t, kleuren[i % kleuren.length]);
  }
}

/* ---------- Terrein ---------- */
const MOLEN = [-34, -41];
const hoogte = (x, z) => elfHoogte(x, z, kermisHoogte(x, z, hoogte0(x, z))); // met de sleeheuvel en het vlakke plein van de kermis erbij
function hoogte0(x, z) {
  if (x < -150) return 0; // de kamers uit de verhalen staan ver buiten het dorp, op een vlakke vloer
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
const randGloed = { mesh: null }; // de gloed van de lampjes in de sneeuwrand, op het ijs
const DRAAGPLEK = [[-5.62, 24.62, .75], [-4.9, 29.7, .4]]; // de stapeltjes pakjes waar de elf tussen loopt: x, z en draaiing
const VIJVER = { x: -15, z: 23.5, r: 7.2 }, CAROUSEL = { x: 14.5, z: 23.5 }, SPOOR = 38, STATION = 82 * Math.PI / 180;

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
  { const p = [[14.1, 4.3], [14.1, -2.6], [12.8, -3.5], [5, -3.4], [.6, -3.6], [-1.2, -5.2], [-1.3, -14.6], [6.5, -14.8], [8.6, -17], [7.5, -25]].map(([s, q]) => { const a = STATION + s / SPOOR, r = SPOOR + q; return [Math.sin(a) * r, Math.cos(a) * r]; }); for (let i = 1; i < p.length; i++) pad(...p[i - 1], ...p[i], 1.5); } // van het station over de overweg naar het plein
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
  schaduw(Math.sin(STATION) * 46.1, Math.cos(STATION) * 46.1, STATION, 9.6, 5); schaduw(0, -26, 0, 9, 16); schaduw(0, -17.5, 0, 5.4, 5.4);
  for (let i = 0; i < 26; i++) { // voetstappen in de verse sneeuw
    let a = rnd(TAU), x = Math.sin(a) * rnd(14, 34), z = Math.cos(a) * rnd(14, 34), b = rnd(TAU);
    for (let s = 0; s < 22; s++) {
      x += Math.sin(b) * .42; z += Math.cos(b) * .42; b += rnd(-.12, .12);
      if (Math.hypot(x, z) > 36) break;
      const k = s % 2 ? .13 : -.13;
      g.fillStyle = '#c9d2e8'; g.beginPath(); g.ellipse(P(x + Math.cos(b) * k), P(z - Math.sin(b) * k), L(.07), L(.14), -b, 0, TAU); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.vast = true; return t;
}
let grondVlak, boomVorm;
{
  const g = new THREE.PlaneGeometry(380, 380, 190, 190); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, hoogte(x, z)); uv.setXY(i, x / 96 + .5, .5 - z / 96);
  }
  g.computeVertexNormals();
  const m = grondVlak = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: grondTextuur(), roughness: .95 }));
  { const N = 190, V = 38, I = g.index.array; for (let a = 0; a < N; a += V) for (let b = 0; b < N; b += V) { const L = []; for (let z = a; z < a + V; z++) for (let x = b; x < b + V; x++) for (let q = 0; q < 6; q++) L.push(I[(z * N + x) * 6 + q]); const d = new THREE.Mesh(deelVan(g, L), m.material); d.receiveShadow = true; scene.add(d); } } // de grond zelf blijft enkel als meetvlak bestaan
}

await adem(8);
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
const raamLijst = []; // plaats van elk raam, voor de feestvierders tijdens de show
function raam(b, x, y, z, w = .95, h = 1.25, luik) {
  raamLijst.push({ m: b.m.clone(), x, y, z, w, h });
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
  const gevel = kerkGevel(THREE, b, steen, donker); // muren met echte openingen, zie kerk.js
  b.met(0, 0, -17.5, 0, () => {
    gevel.schip(); b.met(0, 0, -9.4, 0, () => { // schip
      const k = dak(b, 8.2, 13.6, 6, 4.4, lei, .5, .3);
      for (const s of [1, -1]) {
        slinger(b, [s * (k.voetX + .05), k.voetY + .1, -7], [s * (k.voetX + .05), k.voetY + .1, 7], 24, ['#ffe2b0']);
        b.met(0, 0, 0, s * Math.PI / 2, () => {
          for (let i = -2; i <= 2; i++) {
            const x = i * 2.6;
            b.geo(boogVorm(1.35, 3.5), '#efe6dc', x, 1.5, 4.13);
            [['#ff7a4a', 0, 1.1], ['#ffc65a', 1.05, 1.1], ['#5fa8ff', 2.05, 1.15]].forEach(([kl, y, h]) => i % 2 ? b.geo(boogVorm(1.05, 3.2), y ? '#ffc65a' : '#ffb24a', x, 1.62, 4.16 + y * .005, {}, 'licht') : b.geo(y > 2 ? boogVorm(1.05, h) : new THREE.PlaneGeometry(1.05, h).translate(0, h / 2, 0), kl, x, 1.62 + y, 4.17, {}, 'licht'));
            b.doos(.07, 3.1, .05, x, 1.62, 4.16, '#5b5560');
            if (i < 2) { b.doos(.5, 4.6, .6, x + 1.3, 0, 4.4, donker); b.sneeuw(.7, .25, .8, x + 1.3, 4.55, 4.44); }
          }
        });
      }
    });
    // toren
    gevel.toren();
    for (const y of [5.6, 9.7, 13.8]) b.doos(5.35, .3, 5.35, 0, y, 0, donker);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.doos(.8, 13.8, .8, x * 2.35, 0, z * 2.35, donker, { voet: .8 }); b.cil(0, .55, 1.6, x * 2.35, 14, z * 2.35, lei, 4, { ry: Math.PI / 4 }); b.bol(.16, x * 2.35, 15.7, z * 2.35, WIT); }
    b.cil(.05, 3.3, 9.5, 0, 14.1, 0, lei, 8, { ry: Math.PI / 8 });
    for (let i = 0; i < 4; i++) b.cil(3.16 - i * .72, 3.36 - i * .72, .5, 0, 14.12 + i * 2.1, 0, WIT, 8, { ry: Math.PI / 8 });
    b.doos(.12, 1.7, .12, 0, 23.4, 0, GOUD); b.doos(.9, .12, .12, 0, 24.4, 0, GOUD);
    for (let i = 0; i < 4; i++) b.met(0, 0, 0, i * Math.PI / 2, () => {
      b.geo(new THREE.CircleGeometry(1.35, 32), '#e7c471', 0, 8, 2.53);
      b.geo(new THREE.CircleGeometry(1.2, 32), '#d9b27a', 0, 8, 2.55, {}, 'licht');
      for (let u = 0; u < 12; u++) { const a = u / 12 * TAU; b.doos(.07, u % 3 ? .15 : .28, .03, Math.sin(a) * 1.02, 8 + Math.cos(a) * 1.02 - (u % 3 ? .075 : .14), 2.57, '#3a2a35', { rz: -a }); }
      const g = new THREE.Group(); g.position.copy(b.punt(0, 8, 2.6)); g.rotation.y = i * Math.PI / 2; scene.add(g);
      const maak = (br, l) => { const m = new THREE.Mesh(new THREE.BoxGeometry(br, l, .03).translate(0, l / 2 - .12, 0), new THREE.MeshBasicMaterial({ color: '#2b1c28' })); g.add(m); return m; };
      g.userData.rust = g.position.clone(); wijzers.push([maak(.13, .8), maak(.09, 1.12), g]);
    });
    gloedPlekken.push([b.punt(0, 0, 5), 5, -1, 0, .4]);
  });
  b.spil = [0, 0, 0];
  raakvlak('kerk', 6, 24, 6, 0, 0, -17.5); raakvlak('kerk', 9.4, 10.5, 14, 0, 0, -27);
}
const uKlok = { value: new THREE.Vector2() }; // stand van de wijzers, ook voor de lichtshow op de toren
const KLOKJE = `vec4 klokje(vec2 q,float b){ float l=length(q); if(l>2.4) return vec4(0.); float a=atan(q.x,q.y), sl=max(pow(1.-fract(b),2.),smoothstep(.7,1.,fract(b))), ua=a/6.2832*12., uu=fract(ua+.5)-.5, nr=mod(floor(ua+.5)+12.,12.);
        vec3 g=mix(vec3(.8,.4,.04),vec3(1.,.88,.5),.5+.5*sin(a*2.+l*3.+uTijd*.8)); float punt=1.-smoothstep(1.55,1.95+.32*step(.5,mod(nr+1.,2.))+.12*sl,l), str=smoothstep(.0,.05,punt*.5-abs(uu)); vec4 uit=vec4(g*(.75+.55*sl),str*step(1.5,l)*.95);
        uit=mix(uit,vec4(vec3(.1,.02,.08),.85),smoothstep(1.76,1.7,l)*step(uit.a,.5)*step(1.5,l)); float ring=smoothstep(1.66,1.62,l)*smoothstep(1.34,1.38,l); uit=mix(uit,vec4(g*1.08+.12*sl,1.),ring);
        float aan=step(.5,fract((nr+floor(b*2.))*.5)); uit.rgb=mix(uit.rgb,mix(vec3(.85,.06,.1),vec3(1.,.98,.9),aan),smoothstep(.085,.05,length(vec2(uu*.5236*l,l-1.5)))*ring);
        if(l<1.38){ vec3 w=mix(vec3(1.,.95,.8),vec3(1.,.72,.34),smoothstep(.1,1.38,l)); float gr=step(mod(nr,3.),.5), u=abs(uu)*.5236*l; w=mix(w,vec3(.17,.04,.1),smoothstep(mix(.045,.07,gr),mix(.03,.052,gr),u)*step(mix(1.1,.98,gr),l)*step(l,1.27));
          vec2 h1=vec2(dot(q,vec2(cos(uKlok.x),-sin(uKlok.x))),dot(q,vec2(sin(uKlok.x),cos(uKlok.x)))), h2=vec2(dot(q,vec2(cos(uKlok.y),-sin(uKlok.y))),dot(q,vec2(sin(uKlok.y),cos(uKlok.y)))); float wz=max(smoothstep(.1,.075,abs(h1.x)+max(0.,h1.y-.5)*.3)*step(-.18,h1.y)*step(h1.y,.78),smoothstep(.065,.045,abs(h2.x)+max(0.,h2.y-.8)*.15)*step(-.22,h2.y)*step(h2.y,1.12)); w=mix(w,vec3(.17,.04,.1),max(wz,smoothstep(.13,.1,l))); uit=vec4(w*(.98+.1*sl),1.); }
        return uit; }
`;
function zetKlok() {
  const n = new Date(), m = n.getMinutes() + n.getSeconds() / 60, u = n.getHours() % 12 + m / 60;
  uKlok.value.set(u / 12 * TAU, m / 60 * TAU); for (const [a, b] of wijzers) { a.rotation.z = -u / 12 * TAU; b.rotation.z = -m / 60 * TAU; }
}

await adem(10);
/* ---------- Kerstmarkt, lantaarns en decor ---------- */
let kraamNr = 16;
const zaadVoorMarkt = zaad; // de markt gebruikt een eigen toevalsreeks, zodat de rest van het dorp op zijn plaats blijft
const PLANK = ['#8a5a38', '#7b4d30', '#966443', '#845434', '#6f452b'], KLATER = '#c9853c', borden = [], damp = [];
const BORD = { bal: 'Kerstballen', beker: 'Glühwein', brood: 'Wafels', worst: 'Braadworst', snoep: 'Snoepgoed', hout: 'Speelgoed' };
// Kleur zoals ze in het warme lamplicht van de kraam oogt
const lamp = (k, f = .8) => '#' + new THREE.Color(k).multiply(new THREE.Color('#ffd9a6')).multiplyScalar(f).getHexString();
// Dun stuk tussen twee punten: takken, touwtjes, worstenlijnen
function stok(b, [x1, y1, z1], [x2, y2, z2], r, k, laag, seg = 4) {
  const a = new V3(x1, y1, z1), d = new V3(x2, y2, z2).sub(a), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, seg, 1, true);
  g.applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1))); b.geo(g, k, 0, 0, 0, {}, laag);
}
// Eenvoudige bouwstenen met weinig driehoeken
const kogel = (b, s, x, y, z, k, laag, schaal) => b.geo(new THREE.SphereGeometry(s, 8, 6), k, x, y, z, schaal ? { schaal } : {}, laag);
const rol = (b, r1, r2, h, x, y, z, k, laag, r = {}, seg = 9) => b.geo(new THREE.CylinderGeometry(r1, r2, h, seg), k, x, y + h / 2, z, r, laag);
const ring = (b, R, r, x, y, z, k, laag, ro = {}, boog = TAU, seg = 12) => b.geo(new THREE.TorusGeometry(R, r, 5, seg, boog), k, x, y, z, ro, laag);
// Dennengroen langs een lijn, met af en toe een bal of bes
function groen(b, van, tot, n, door = 0, dik = 1) {
  const p = t => [meng(van[0], tot[0], t), meng(van[1], tot[1], t) - door * 4 * t * (1 - t), meng(van[2], tot[2], t)];
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, [x, y, z] = p(t), h = i * 2.4;
    b.geo(new THREE.ConeGeometry(.095 * dik, .26 * dik, 5), ['#1f5a3c', '#2a6d49', '#184a31'][i % 3], x, y, z, { rx: Math.sin(h) * 1.2 + 1.2, rz: Math.cos(h) * 1.3 + 1.2 });
    b.geo(new THREE.ConeGeometry(.085 * dik, .24 * dik, 5), ['#2a6d49', '#1f5a3c'][i % 2], x, y, z + .03, { rx: -Math.sin(h) * 1.1, rz: Math.cos(h * 1.7) * 1.4 });
    if (i % 4 === 1) kogel(b, .05 * dik, x, y - .05, z + .09, i % 8 === 1 ? '#d8263a' : GOUD);
  }
}
function strik(b, x, y, z, s = 1, k = '#c81f34') {
  for (const w of [-1, 1]) { kogel(b, .1 * s, x + w * .095 * s, y + .02 * s, z, k, 'vast', [1.15, .75, .45]); b.doos(.06 * s, .24 * s, .02, x + w * .06 * s, y - .25 * s, z, k, { rz: w * .3 }); }
  kogel(b, .05 * s, x, y + .02 * s, z + .03, '#e8465a');
}
// Dik, ongelijk sneeuwpak op een dakvlak: (0,0) = nok, u loopt naar de goot
function sneeuwdek(b, zijde, L, diep, hoek, x0, y0, z0, zaadje) {
  const N = 9, M = 6, g = new THREE.PlaneGeometry(1, 1, N, M), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = .5 - p.getY(i), v = p.getX(i) + .5, rand = Math.min(1, Math.min(v, 1 - v) * 7) * Math.min(1, (1 - u) * 6), golf = Math.sin(v * 9 + zaadje) * .04 + Math.sin(u * 7 + v * 5 + zaadje * 2) * .035;
    const uit = 1 + Math.sin(v * 13 + zaadje) * .03 * u, d = (.13 + golf) * rand ** .5 + (rand < .05 ? .012 : .055), l = u * L * uit;
    p.setXYZ(i, zijde * (Math.cos(hoek) * l + Math.sin(hoek) * d), -Math.sin(hoek) * l + Math.cos(hoek) * d, (v - .5) * diep);
  }
  if (zijde > 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; }
  g.computeVertexNormals(); if (new V3().fromBufferAttribute(g.attributes.normal, 30).y < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
  b.geo(g, WIT, x0, y0, z0);
}
const HART = s => { const v = new THREE.Shape(); v.moveTo(0, -s); v.bezierCurveTo(-s * 1.5, 0, -s * .9, s * 1.05, 0, s * .4); v.bezierCurveTo(s * .9, s * 1.05, s * 1.5, 0, 0, -s); return v; };
const plat = (b, vorm, diep, k, x, y, z, r = {}, laag = 'vast') => b.geo(new THREE.ExtrudeGeometry(vorm, { depth: diep, bevelEnabled: false, curveSegments: 5 }), k, x, y, z, r, laag);
function kist(b, x, y, z, w, d, ry, vul) { // schuin gezette houten kist, fn vult de inhoud
  b.met(x, y, z, ry, () => { b.doos(w, .03, d, 0, 0, 0, PLANK[2]); for (const s of [-1, 1]) { b.doos(.025, .13, d, s * w / 2, 0, 0, PLANK[0]); b.doos(w, .13, .025, 0, 0, s * d / 2, PLANK[3]); } vul?.(b); }, .28);
}
function pop3(b, x, y, z, s, laag) { // notenkraker
  const L = k => laag ? lamp(k, .95) : k;
  b.met(x, y, z, 0, () => { rol(b, .1 * s, .1 * s, .04 * s, 0, 0, 0, L('#3a2a24'), laag); for (const w of [-1, 1]) { rol(b, .035 * s, .04 * s, .2 * s, w * .045 * s, .04 * s, 0, L('#f0ece2'), laag, {}, 6); rol(b, .03 * s, .03 * s, .2 * s, w * .125 * s, .26 * s, 0, L('#c0202f'), laag, {}, 6); kogel(b, .03 * s, w * .125 * s, .25 * s, 0, L('#f0bf9d'), laag); }
    rol(b, .09 * s, .08 * s, .22 * s, 0, .24 * s, 0, L('#c0202f'), laag); rol(b, .092 * s, .092 * s, .03 * s, 0, .28 * s, 0, L(GOUD), laag); kogel(b, .075 * s, 0, .53 * s, 0, L('#f0bf9d'), laag); b.doos(.07 * s, .07 * s, .03 * s, 0, .44 * s, .06 * s, L('#f7f4ee'), {}, laag); rol(b, .078 * s, .07 * s, .15 * s, 0, .58 * s, 0, L('#22222c'), laag); rol(b, .08 * s, .08 * s, .025 * s, 0, .58 * s, 0, L(GOUD), laag); });
}
const BALLEN = ['#d8263a', '#e8b54a', '#3a7fc0', '#2f8f5a', '#e9eef8', '#a63d8f'];
const opTak = (y, n, r, dr, h, y0, dy) => { let R = 0; for (let i = 0; i < n; i++) { const u = (y - y0 - i * dy) / h; if (u >= 0 && u < 1) R = Math.max(R, (r - i * dr) * (1 - u)); } return R; }; // hoe ver de takken van een boompje uit kegels op hoogte y reiken: zo hangt elke bal in de boom en zweeft er geen enkele naast
// De waren per kraam. Legplanken op y 1.12, 1.55 en 1.98 (z -1.1), toonbank op y 1.05 (z .5 tot 1.1), ophangbalk op y 2.3 (z .92)
const LEG = [1.12, 1.55, 1.98], hang = (b, x, l, z = .92) => stok(b, [x, 2.3, z], [x, 2.16 - l, z], .008, '#e9dcc0', 'vast', 3);
const WAREN = {
  bal(b) {
    LEG.forEach((y, j) => { for (let i = 0; i < 9; i++) { const x = -1.24 + i * .31, k = BALLEN[(i * 2 + j) % 6], s = j === 1 ? .115 : .1; if (j === 2 && i % 3 === 1) { b.geo(new THREE.ConeGeometry(.09, .3, 6), lamp(k), x, y + .15, -1.08, {}, 'licht'); kogel(b, .035, x, y + .31, -1.08, lamp(GOUD, 1), 'licht'); } else { kogel(b, s, x, y + s, -1.08, lamp(k, .9), 'licht'); rol(b, .03, .03, .04, x, y + s * 2 - .01, -1.08, lamp(GOUD, 1), 'licht', {}, 6); } } });
    for (const [x, n] of [[-1.12, 0], [-.38, 3], [.38, 1]]) kist(b, x, 1.08, .8, .64, .5, 0, () => { for (let i = 0; i < 12; i++) kogel(b, .078, -.23 + i % 4 * .153, .1, -.16 + Math.floor(i / 4) * .16, BALLEN[(n + (i >> 2) + (i % 2 ? n : 0)) % 6]); });
    b.met(1.12, 1.05, .82, 0, () => { rol(b, .03, .03, .5, 0, 0, 0, HOUT, 'vast', {}, 6); rol(b, .16, .18, .04, 0, 0, 0, HOUT); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, y = .3 + i % 2 * .17; stok(b, [0, y + .06, 0], [Math.sin(a) * .2, y, Math.cos(a) * .2], .012, HOUT); kogel(b, .066, Math.sin(a) * .2, y - .07, Math.cos(a) * .2, BALLEN[i]); } plat(b, sterVorm(.12, .05), .03, GOUD, 0, .6, 0); });
    [-1.36, -1.08, -.8, .8, 1.08, 1.36].forEach((x, i) => { const l = .14 + i % 2 * .16; hang(b, x, l); kogel(b, .1, x, 2.06 - l, .92, BALLEN[i]); rol(b, .03, .03, .04, x, 2.14 - l, .92, GOUD, 'vast', {}, 6); });
  },
  beker(b) {
    const mok = (x, y, z, k, laag) => { const c = laag ? lamp(k, .9) : k; rol(b, .062, .055, .13, x, y, z, c, laag, {}, 8); ring(b, .038, .012, x + .07, y + .065, z, c, laag, {}, TAU, 7); b.geo(new THREE.CircleGeometry(.05, 7), laag ? '#5a1420' : '#7a1426', x, y + .132, z, { rx: -Math.PI / 2 }, laag); };
    LEG.forEach((y, j) => { for (let i = 0; i < 11; i++) { const x = -1.25 + i * .25; if (j === 0 || (j === 1 && i % 5 > 2)) mok(x, y, -1.08, i % 2 ? '#d8263a' : '#f2e9da', 'licht'); else { const k = lamp(['#5a1f2c', '#2f5a3a', '#6b3a1c'][(i + j) % 3], .95); rol(b, .055, .055, .19, x, y, -1.08, k, 'licht', {}, 7); rol(b, .02, .045, .1, x, y + .19, -1.08, k, 'licht', {}, 6); rol(b, .024, .024, .03, x, y + .28, -1.08, lamp(GOUD, 1), 'licht', {}, 6); b.doos(.09, .08, .01, x, y + .05, -1.02, lamp('#f3e6c8', 1), {}, 'licht'); } } });
    for (const [x, s] of [[-1.08, 1], [-.36, .86]]) { // koperen ketels op een brander
      rol(b, .2 * s, .22 * s, .06, x, 1.05, .78, '#2b2a30'); rol(b, .27 * s, .23 * s, .34 * s, x, 1.11, .78, '#c8713a', 'vast', {}, 14); b.geo(new THREE.SphereGeometry(.27 * s, 14, 5, 0, TAU, 0, Math.PI / 2), '#d98549', x, 1.11 + .34 * s, .78, { schaal: [1, .5, 1] }); ring(b, .272 * s, .02, x, 1.11 + .34 * s, .78, '#f0a565', 'vast', { rx: Math.PI / 2 }, TAU, 14); ring(b, .25 * s, .014, x, 1.16, .78, '#f0a565', 'vast', { rx: Math.PI / 2 }, TAU, 14);
      kogel(b, .035, x, 1.13 + .5 * s, .78, '#3a2a24'); rol(b, .02, .02, .12, x, 1.17, 1.02, GOUD, 'vast', { rx: Math.PI / 2 }, 6); rol(b, .013, .013, .09, x, 1.2, 1.07, GOUD, 'vast', {}, 5); for (const w of [-1, 1]) ring(b, .055, .014, x + w * .28 * s, 1.11 + .22 * s, .78, '#8a4a24', 'vast', {}, TAU, 8);
      damp.push([b.punt(x + .06, 1.13 + .5 * s, .78), 1]);
    }
    for (let i = 0; i < 9; i++) { mok(.2 + i % 5 * .2, 1.05, .66 + (i > 4 ? .22 : 0) + (i % 2) * .03, ['#d8263a', '#f2e9da', '#2f7d57'][i % 3]); if (i % 4 === 0) damp.push([b.punt(.2 + i % 5 * .2, 1.18, .8), .4]); }
    [-1.38, -1.18, -.98, -.78, .78, .98, 1.18, 1.38].forEach((x, i) => { hang(b, x, .1); mok(x, 1.93, .92, i % 2 ? '#d8263a' : '#f2e9da'); });
  },
  brood(b) {
    const wafel = (x, y, z, r, laag, ry = .2) => b.met(x, y, z, ry, () => { const c = k => laag ? lamp(k, .95) : k; b.doos(.2, .035, .2, 0, 0, 0, c('#d99a4a'), {}, laag); for (const w of [-.05, .05]) { b.doos(.2, .045, .014, 0, 0, w, c('#a86a2a'), {}, laag); b.doos(.014, .045, .2, w, 0, 0, c('#a86a2a'), {}, laag); } }, r);
    const krakeling = (x, y, z, s, laag) => { const c = laag ? lamp('#b8702c', 1) : '#a8602a'; for (const w of [-1, 1]) ring(b, .062 * s, .022 * s, x + w * .058 * s, y + .02 * s, z, c, laag, {}, TAU, 9); ring(b, .1 * s, .024 * s, x, y + .01 * s, z, c, laag, { rz: Math.PI }, Math.PI, 8); };
    const hart = (x, y, z, s, laag, k = '#d8263a') => { const c = q => laag ? lamp(q, 1) : q; plat(b, HART(s), .03, c('#8f4f22'), x, y, z, {}, laag); plat(b, HART(s * .84), .034, c('#fff3e0'), x, y + .004, z, {}, laag); plat(b, HART(s * .74), .038, c('#a35e2a'), x, y + .004, z, {}, laag); kogel(b, s * .16, x, y + s * .06, z + .035, c(k), laag); };
    for (let i = 0; i < 8; i++) hart(-1.2 + i * .345, 1.3, -1.12, .13, 'licht', BALLEN[i % 4]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3 + i % 3; j++) wafel(-1.15 + i * .46, 1.55 + j * .045, -1.07, 0, 'licht', j * .3);
    for (let i = 0; i < 9; i++) if (i % 3 === 2) { rol(b, .08, .08, .2, -1.2 + i * .3, 1.98, -1.08, lamp('#e9dfcf', .9), 'licht'); rol(b, .085, .085, .04, -1.2 + i * .3, 2.17, -1.08, lamp('#c0202f', .9), 'licht'); } else krakeling(-1.2 + i * .3, 2.1, -1.1, 1.3, 'licht');
    b.met(-1.05, 1.05, .76, .15, () => { // wafelijzer, open
      rol(b, .24, .25, .1, 0, 0, 0, '#26262c', 'vast', {}, 14); rol(b, .2, .2, .02, 0, .1, 0, '#e0a24e', 'vast', {}, 14); for (let i = -2; i <= 2; i++) { b.doos(.36, .012, .012, 0, .118, i * .07, '#a86a2a'); b.doos(.012, .012, .36, i * .07, .118, 0, '#a86a2a'); }
      rol(b, .24, .24, .07, 0, .2, -.27, '#33333b', 'vast', { rx: 1.15 }, 14); rol(b, .018, .018, .2, 0, .02, .28, HOUT, 'vast', { rx: Math.PI / 2 }, 6); });
    damp.push([b.punt(-1.05, 1.25, .76), .7]);
    for (const [x, n] of [[-.48, 6], [-.2, 4]]) { rol(b, .16, .13, .025, x, 1.05, .8, '#f4efe6', 'vast', {}, 12); for (let j = 0; j < n; j++) wafel(x, 1.075 + j * .042, .8, 0, undefined, j * .35); kogel(b, .07, x, 1.1 + n * .042, .8, '#fffaf0', 'vast', [1, .7, 1]); kogel(b, .03, x + .02, 1.15 + n * .042, .8, '#d8263a'); }
    for (let i = 0; i < 5; i++) hart(.28 + i * .24, 1.21, .86, .13, undefined, BALLEN[i]); b.doos(1.25, .04, .12, .76, 1.05, .88, HOUT);
    stok(b, [.3, 1.05, .62], [.3, 1.42, .62], .015, HOUT); stok(b, [1.3, 1.05, .62], [1.3, 1.42, .62], .015, HOUT); stok(b, [.26, 1.42, .62], [1.34, 1.42, .62], .015, HOUT); for (let i = 0; i < 5; i++) krakeling(.4 + i * .2, 1.33, .64, .85);
    [-1.36, -1.02, .74, 1.05, 1.36].forEach((x, i) => { const l = .1 + i % 2 * .1; hang(b, x, l); hart(x, 2.03 - l, .9, .145, undefined, BALLEN[(i + 2) % 6]); });
  },
  worst(b) {
    const BRUIN = ['#9a4a24', '#b05c2e', '#7f3a1c', '#a8522a'], worst = (x, y, z, k, l = .2, r = {}, laag = 'vast') => b.geo(new THREE.CapsuleGeometry(.036, l, 3, 7), k, x, y, z, r, laag);
    const broodje = (x, y, z, ry = 0, laag) => b.met(x, y, z, ry, () => { const c = k => laag ? lamp(k, .95) : k; for (const q of [-1, 1]) b.geo(new THREE.CapsuleGeometry(.04, .15, 3, 7), c('#d79a4e'), 0, .035, q * .034, { rz: Math.PI / 2 }, laag); worst(0, .068, 0, c(BRUIN[1]), .19, { rz: Math.PI / 2 }, laag); for (let i = 0; i < 6; i++) kogel(b, .011, -.09 + i * .036, .104, i % 2 ? .009 : -.009, c('#f2c31e'), laag); });
    const fles = (x, y, z, k, laag) => { const c = q => laag ? lamp(q, .95) : q; rol(b, .042, .046, .17, x, y, z, c(k), laag); rol(b, .01, .036, .07, x, y + .17, z, c(k), laag); b.doos(.05, .07, .012, x, y + .05, z + .043, c('#fff6e2'), {}, laag); };
    // achteraan: broodjes in manden, flessen saus en worsten aan de haak
    LEG.slice(0, 2).forEach((y, j) => { for (let i = 0; i < 7; i++) { const x = -1.17 + i * .39; if ((i + j) % 2) { b.doos(.34, .07, .22, x, y, -1.07, lamp('#a8743c', .9), {}, 'licht'); for (let q = 0; q < 5; q++) b.geo(new THREE.CapsuleGeometry(.036, .09, 2, 6), lamp(q % 2 ? '#d79a4e' : '#c98a40', .95), x - .11 + q % 3 * .11, y + .085 + Math.floor(q / 3) * .05, -1.07, { rx: Math.PI / 2 }, 'licht'); } else for (let q = -1; q < 2; q++) fles(x + q * .1, y, -1.07, ['#c9241f', '#f0b81c', '#f4ead2'][(q + 1 + i) % 3], 'licht'); } });
    // grote grill met gloeiende kolen
    b.met(-.74, 1.05, .8, 0, () => {
      b.doos(1.16, .17, .6, 0, 0, 0, '#24242a'); b.doos(1.18, .035, .62, 0, .145, 0, '#3a3a42'); b.doos(1.06, .02, .5, 0, .165, 0, '#ff5a1e', {}, 'licht'); for (let i = 0; i < 16; i++) kogel(b, .035, -.48 + i % 8 * .137, .178, i < 8 ? -.13 : .13, i % 3 ? '#3a2420' : '#ff8a3a', i % 3 ? 'vast' : 'licht', [1.2, .6, 1]);
      for (let i = 0; i < 14; i++) b.doos(.014, .014, .56, -.52 + i * .08, .215, 0, '#8a8b92'); for (const z of [-.28, .28]) b.doos(1.1, .02, .02, 0, .212, z, '#8a8b92');
      for (let i = 0; i < 14; i++) worst(-.46 + i % 7 * .153, .262, i < 7 ? -.135 : .135, BRUIN[(i * 3) % 4], .19, { rx: Math.PI / 2, rz: .12 * (i % 3 - 1) });
      b.doos(.03, .02, .34, .5, .27, .12, '#b9bcc4', { ry: .5, rx: -.12 }); });
    for (const x of [-1.05, -.75, -.42]) damp.push([b.punt(x, 1.36, .8), .8]);
    // broodjes worst op een plank, mosterd en ketchup, servetten en bakjes
    b.doos(.62, .03, .42, .62, 1.05, .84, '#b07a4c'); for (let i = 0; i < 6; i++) broodje(.45 + i % 2 * .33, 1.08, .7 + Math.floor(i / 2) * .13, .06 * (i % 3 - 1)); damp.push([b.punt(.62, 1.2, .8), .4]);
    fles(1.08, 1.05, .74, '#c9241f'); fles(1.2, 1.05, .74, '#f0b81c'); fles(1.32, 1.05, .74, '#c9241f'); for (let i = 0; i < 5; i++) b.doos(.17, .014, .11, 1.18, 1.05 + i * .016, .97, i % 2 ? '#f4ead8' : '#d8353a', { ry: i * .05 });
    // slingers worst, uit de weg van de verkoper
    [-1.38, -1.14, -.9, .84, 1.1, 1.36].forEach((x, i) => { const n = 1 + i % 2; hang(b, x, .08); for (let q = 0; q <= n; q++) worst(x + (q % 2 ? .012 : -.012), 2.02 - q * .19 + (n === 2 ? .03 : 0), .92, BRUIN[(i + q) % 4], .12, { rz: q % 2 ? .14 : -.14 }); });
  },
  snoep(b) {
    const S = ['#e8465a', '#f7c948', '#58b368', '#4a9fe0', '#f08cc0', '#f4efe6'];
    const pot = (x, y, z, k, laag) => { const c = (q, f = .95) => laag ? lamp(q, f) : q; rol(b, .1, .1, .2, x, y, z, c(k), laag); for (let i = 0; i < 4; i++) kogel(b, .032, x + Math.sin(i * 1.6) * .055, y + .2, z + Math.cos(i * 1.6) * .055, c(S[(i + 2) % 6]), laag); rol(b, .102, .102, .02, x, y + .02, z, c('#ffffff', 1), laag); rol(b, .075, .1, .05, x, y + .23, z, c('#dfe9f2', 1), laag); kogel(b, .03, x, y + .3, z, c(GOUD, 1), laag); };
    const lolly = (x, y, z, k, laag) => { const c = q => laag ? lamp(q, 1) : q; rol(b, .009, .009, .24, x, y - .24, z, c('#f4efe6'), laag, {}, 4); rol(b, .085, .085, .03, x, y - .015, z, c(k), laag, { rx: Math.PI / 2 }, 12); ring(b, .05, .011, x, y, z + .018, c('#fff'), laag, {}, 5, 9); };
    const stokje = (x, y, z, s, laag, rz = 0) => b.met(x, y, z, 0, () => { for (let i = 0; i < 6; i++) rol(b, .018 * s, .018 * s, .05 * s, 0, i * .05 * s, 0, laag ? lamp(i % 2 ? '#fff' : '#d8263a', 1) : i % 2 ? '#ffffff' : '#d8263a', laag, {}, 6); ring(b, .05 * s, .018 * s, -.05 * s, .3 * s, 0, laag ? lamp('#d8263a', 1) : '#d8263a', laag, {}, Math.PI, 7); }, 0, rz);
    for (let i = 0; i < 10; i++) { pot(-1.24 + i * .275, 1.12, -1.08, S[i % 6], 'licht'); if (i % 2) pot(-1.24 + i * .275, 1.98, -1.08, S[(i + 3) % 6], 'licht'); else stokje(-1.22 + i * .275, 1.98, -1.08, .8, 'licht'); lolly(-1.24 + i * .275, 1.8, -1.08, S[(i + 1) % 6], 'licht'); }
    for (let i = 0; i < 4; i++) pot(-1.3 + i * .235, 1.05, .68, S[(i * 2 + 1) % 6]);
    for (let i = 0; i < 3; i++) kist(b, -1.18 + i * .36, 1.07, .97, .32, .22, 0, () => { for (let q = 0; q < 8; q++) kogel(b, .034, -.11 + q % 4 * .073, .1, -.05 + (q >> 2) * .09, S[(q + i) % 6]); });
    b.doos(.6, .1, .24, .48, 1.05, .84, HOUT); for (let i = 0; i < 9; i++) lolly(.25 + i % 5 * .12, 1.42 + (i > 4 ? .1 : 0), .88 - (i > 4 ? .1 : 0) + (i % 5 % 2) * .034, S[i % 6]);
    b.met(1.05, 1.05, .8, -.25, () => { // peperkoekhuisje
      b.doos(.5, .03, .42, 0, 0, 0, '#f4f1ea'); b.doos(.34, .22, .28, 0, .03, 0, '#a35e2a'); for (const s of [-1, 1]) { b.doos(.27, .03, .36, s * .105, .29, 0, '#8f4f22', { rz: -s * .75 }); b.doos(.27, .02, .32, s * .11, .315, 0, '#fff8ee', { rz: -s * .75 }); for (let i = 0; i < 3; i++) kogel(b, .024, s * (.05 + i * .055), .4 - i * .052, .17, S[i]); }
      b.doos(.08, .13, .01, 0, .03, .142, '#fff3e0'); for (const s of [-1, 1]) b.doos(.06, .06, .01, s * .11, .12, .142, '#ffd27a', {}, 'licht'); plat(b, HART(.035), .01, '#d8263a', 0, .24, .145); });
    [-1.36, -1.12, -.88, .88, 1.12, 1.36].forEach((x, i) => { hang(b, x, .1); if (i % 2) stokje(x + .03, 1.7, .92, 1.15); else lolly(x, 1.98, .92, S[i]); });
  },
  hout(b) {
    const H1 = '#c08a52', trein = (x, y, z, s, laag) => b.met(x, y, z, 0, () => { const c = k => laag ? lamp(k, .95) : k; for (let w = 0; w < 3; w++) { const q = (w - 1) * .3 * s; b.doos(.24 * s, .05 * s, .14 * s, q, .04 * s, 0, c(H1), {}, laag); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rol(b, .035 * s, .035 * s, .025 * s, q + i * .075 * s, .022 * s, j * .075 * s, c('#2f5f8f'), laag, { rx: Math.PI / 2 }, 7); if (w === 2) { rol(b, .05 * s, .05 * s, .15 * s, q + .03 * s, .065 * s, 0, c('#c0202f'), laag, { rz: Math.PI / 2 }, 8); b.doos(.08 * s, .15 * s, .12 * s, q - .08 * s, .09 * s, 0, c('#2f7d57'), {}, laag); rol(b, .025 * s, .018 * s, .07 * s, q + .07 * s, .18 * s, 0, c(GOUD), laag, {}, 6); } else b.doos(.2 * s, .08 * s, .12 * s, q, .09 * s, 0, c(w ? '#e8b54a' : '#3a7fc0'), {}, laag); } });
    const huisje = (x, y, z, k, laag) => { const c = q => laag ? lamp(q, .95) : q; b.doos(.17, .15, .13, x, y, z, c(k), {}, laag); b.geo(new THREE.CylinderGeometry(.115, .115, .16, 3), c('#8a3a2c'), x, y + .185, z, { rx: Math.PI / 2, ry: Math.PI }, laag); b.doos(.035, .07, .006, x, y, z + .068, laag ? '#ffcf7a' : '#5b3a2a', {}, laag); };
    for (let i = 0; i < 5; i++) pop3(b, -1.2 + i * .6, 1.12, -1.07, .52, 'licht'); for (let i = 0; i < 4; i++) kogel(b, .07, -.9 + i * .6, 1.19, -1.07, lamp(BALLEN[i], .9), 'licht');
    trein(-.7, 1.55, -1.07, 1.2, 'licht'); for (let i = 0; i < 4; i++) huisje(.25 + i * .32, 1.55, -1.08, ['#d99a4a', '#e9dfcf', '#c0504a', '#6f8f7d'][i], 'licht');
    for (let i = 0; i < 6; i++) { b.geo(new THREE.ConeGeometry(.09, .26, 6), lamp(['#2f7d57', '#e9dfcf'][i % 2], .95), -1.2 + i * .48, 2.13, -1.08, {}, 'licht'); plat(b, sterVorm(.045, .02), .015, lamp(GOUD, 1), -1.2 + i * .48, 2.29, -1.08, {}, 'licht'); }
    trein(-.9, 1.05, .92, 1.15); pop3(b, -1.3, 1.05, .66, .62); pop3(b, -.98, 1.05, .62, .56); 
    b.met(.2, 1.05, .8, .5, () => { // hobbelpaard
      for (const q of [-1, 1]) ring(b, .3, .018, 0, .32, q * .1, '#c0202f', 'vast', { rz: Math.PI + .5 }, Math.PI - 1, 9); for (const [x, q] of [[-.12, -1], [-.12, 1], [.12, -1], [.12, 1]]) stok(b, [x * 1.3, .06, q * .1], [x, .25, q * .05], .018, H1, 'vast', 5);
      b.geo(new THREE.CapsuleGeometry(.075, .2, 3, 8), '#d9a263', 0, .29, 0, { rz: Math.PI / 2 }); stok(b, [.12, .32, 0], [.22, .47, 0], .045, '#d9a263', 'vast', 7); b.geo(new THREE.CapsuleGeometry(.042, .09, 3, 7), '#d9a263', .26, .47, 0, { rz: 1.1 }); for (let i = 0; i < 4; i++) kogel(b, .032, .1 + i * .035, .38 + i * .047, 0, '#5b3a2a'); kogel(b, .05, -.2, .3, 0, '#5b3a2a', 'vast', [.7, 1.5, .7]); b.doos(.12, .03, .15, -.02, .36, 0, '#c0202f'); });
    for (let i = 0; i < 6; i++) b.doos(.11, .11, .11, .68 + (i < 3 ? i * .125 : i < 5 ? .06 + (i - 3) * .125 : .125), 1.05 + (i < 3 ? 0 : i < 5 ? .11 : .22), .86, ['#d8263a', '#e8b54a', '#3a7fc0', '#2f8f5a', '#f4efe6', '#a63d8f'][i], { ry: i * .12 }); huisje(1.22, 1.05, .8, '#d99a4a'); huisje(1.4, 1.05, .95, '#c0504a');
    [-1.36, -1.08, -.8, .8, 1.08, 1.36].forEach((x, i) => { const l = .12 + i % 2 * .14; hang(b, x, l); if (i % 3 === 1) huisje(x, 1.88 - l, .92, '#e9dfcf'); else plat(b, sterVorm(.12, .05), .025, i % 2 ? '#c0202f' : '#dcae6c', x, 2.04 - l, .91); });
  }
};
function sterVorm(R, r, n = 5) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } return s; }
function kraam(b, x, z, ry, kleur, waar) { // chalet: 3,4 breed, toonbank vooraan (+z), verkoper op z -.35
  b.spil = [x, z, kraamNr]; raakvlak('kraam', 3.7, 3.5, 2.6, x, 0, z, ry, { n: kraamNr++, waar });
  const W = 1.62, ACHTER = -1.25, VOOR = .98, GOOT = 2.42, NOK = 3.32, OVER = 1.92, hoek = Math.atan2(NOK - GOOT, W + .12), L = OVER / Math.cos(hoek), pl = i => PLANK[(i * 7 + kraamNr * 3) % 5];
  b.met(x, 0, z, ry, () => {
    // vloer, wanden van liggende planken, binnenwand in warm lamplicht
    b.doos(3.4, .08, 2.35, 0, 0, -.12, '#5f3d28');
    for (let i = 0; i < 8; i++) { const y = .08 + i * .295; for (const s of [-1, 1]) b.doos(.07, .285, VOOR - ACHTER, s * W, y, (VOOR + ACHTER) / 2, pl(i + (s > 0 ? 3 : 0)), { rz: s * .035 }); b.doos(W * 2, .285, .07, 0, y, ACHTER, pl(i + 1)); }
    for (let i = 0; i < 12; i++) b.doos(.262, 1.36, .02, -1.44 + i * .262, 1.05, ACHTER + .05, lamp(['#9a6236', '#8a552e', '#a56c3e'][(i * 5 + kraamNr) % 3], .62 + (i % 3) * .05), {}, 'licht');
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.doos(.02, .262, 1.2, s * (W - .05), 1.08 + i * .27, -.55, lamp('#9a6236', .46 + i * .04), {}, 'licht');
    for (const y of LEG) b.doos(3.05, .035, .24, 0, y - .035, -1.1, lamp('#b9804c', .8), {}, 'licht');
    for (const [px, pz] of [[-W, VOOR], [W, VOOR], [-W, ACHTER], [W, ACHTER]]) { b.doos(.15, GOOT + .05, .15, px, 0, pz, '#5f3a24'); b.doos(.2, .12, .2, px, 0, pz, '#4a2d1c'); }
    // toonbank
    for (let i = 0; i < 13; i++) b.doos(.238, .92, .06, -1.44 + i * .24, .06, 1.03, pl(i)); for (const y of [.16, .8]) b.doos(3.1, .09, .03, 0, y, 1.075, '#5f3a24');
    b.doos(3.44, .06, .68, 0, .99, .8, '#b98353'); b.doos(3.44, .035, .03, 0, 1.0, 1.15, '#d9a56e');
    b.doos(3.3, .16, .13, 0, 2.3, VOOR, '#5f3a24'); for (const s of [-1, 1]) stok(b, [s * W, 1.95, VOOR], [s * (W - .38), 2.32, VOOR], .045, '#6b4530');
    // gevel van staande planken, met het bord
    for (let i = 0; i < 14; i++) { const px = -1.58 + (i + .5) * .2257, h = NOK - .06 - Math.abs(px) * Math.tan(hoek) - GOOT; if (h > .05) b.doos(.22, h, .05, px, GOOT, VOOR, pl(i + 2)); }
    b.vorm([[-W, GOOT], [W, GOOT], [0, NOK - .05]], .05, '#7b4d30', ACHTER - .03);
    // dak: rijen houten leien, windveren, sneeuw en ijspegels
    for (const s of [-1, 1]) {
      for (let r = 0; r < 6; r++) { const l = (r + .5) / 6 * L, q = [Math.cos(hoek) * l * s, NOK - Math.sin(hoek) * l]; b.geo(new THREE.BoxGeometry(L / 6 + .07, .05, 2.72), pl(r + 2), q[0], q[1] + .03, -.13, { rz: -s * (hoek - .09) }); }
      for (const pz of [1.24, -1.5]) b.geo(new THREE.BoxGeometry(L + .04, .17, .055), '#e9d9bd', s * Math.cos(hoek) * L / 2, NOK - Math.sin(hoek) * L / 2, pz, { rz: -s * hoek });
      sneeuwdek(b, s, L * .97, 2.66, hoek, 0, NOK + .1, -.13, kraamNr * 1.7 + s);
      for (let i = 0; i < 11; i++) { const l = .1 + Math.abs(Math.sin(i * 2.3 + kraamNr)) * .24, pz = -1.35 + i * .25; b.geo(new THREE.ConeGeometry(.032, l, 4), '#dbe9fb', s * (OVER + .0), NOK - Math.sin(hoek) * L - .02 - l / 2, pz, { rx: Math.PI }); }
      for (let i = 0; i < 6; i++) { const u = .22 + i * .14, l = .07 + Math.abs(Math.sin(i * 3.1 + kraamNr * 2)) * .14; b.geo(new THREE.ConeGeometry(.024, l, 4), '#e6f0fd', s * Math.cos(hoek) * L * u, NOK - Math.sin(hoek) * L * u - .08 - l / 2, 1.25, { rx: Math.PI }); }
      // groen en lichtjes langs de windveer
      groen(b, [s * .1, NOK - .02, 1.3], [s * (OVER - .08), NOK - Math.sin(hoek) * L + .06, 1.3], 11);
      slinger(b, [s * .12, NOK + .02, 1.4], [s * (OVER - .06), NOK - Math.sin(hoek) * L + .08, 1.4], 8, ['#ffdf9e', '#ffc873']);
    }
    b.geo(new THREE.CapsuleGeometry(.14, 2.42, 3, 8), WIT, 0, NOK + .17, -.13, { rx: Math.PI / 2, schaal: [1.35, 1, .8] });
    // gestreepte luifel met schulprand
    for (let i = 0; i < 10; i++) { const k = i % 2 ? '#f6ece0' : kleur, px = -1.53 + i * .34; b.doos(.34, .035, .62, px, 2.29, 1.3, k, { rx: .24 }); b.doos(.34, .09, .025, px, 2.13, 1.595, k); b.geo(new THREE.CircleGeometry(.17, 6, Math.PI, Math.PI), k, px, 2.13, 1.608, { schaal: [1, .55, 1] }); b.geo(new THREE.CircleGeometry(.17, 6, Math.PI, Math.PI), k, px, 2.13, 1.582, { ry: Math.PI, schaal: [1, .55, 1] }); }
    slinger(b, [-1.65, 2.23, 1.64], [1.65, 2.23, 1.64], 13, BONT);
    b.geo(new THREE.CapsuleGeometry(.05, 3.1, 2, 6), WIT, 0, 2.38, 1.12, { rz: Math.PI / 2, schaal: [1, 1, 1.5] });
    // guirlande in bogen langs de toonbank
    for (let i = 0; i < 3; i++) groen(b, [-1.66 + i * 1.107, .97, 1.17], [-.553 + i * 1.107, .97, 1.17], 9, .16, .9); for (let i = 0; i < 4; i++) strik(b, -1.66 + i * 1.107, .95, 1.24, .95);
    for (let i = 0; i < 3; i++) slinger(b, [-1.6 + i * 1.107, .95, 1.27], [-.6 + i * 1.107, .95, 1.27], 5, ['#ffdf9e'], .16);
    strik(b, 0, NOK - .02, 1.42, 1.35);
    // lampen binnen
    for (const s of [-1, 1]) { stok(b, [s * .8, 2.62, .2], [s * .8, 2.42, .2], .01, '#2b2a30'); rol(b, .03, .11, .1, s * .8, 2.33, .2, '#3a3a42', 'vast', {}, 8); kogel(b, .05, s * .8, 2.32, .2, '#ffe2a8', 'licht'); zetLamp(b, s * .8, 2.31, .2, '#ffcf8a'); }
    WAREN[waar](b);
    // ton en kist naast de kraam
    const zij = kraamNr % 2 ? 1 : -1;
    b.met(zij * 2.0, 0, .55, .3, () => { b.doos(.52, .06, .42, 0, 0, 0, PLANK[1]); for (const [w, h] of [[-1, 0], [1, 0]]) for (let i = 0; i < 3; i++) { b.doos(.03, .1, .42, w * .25, .05 + i * .13, 0, PLANK[(i + 2) % 5]); b.doos(.52, .1, .03, 0, .05 + i * .13, w * .2, PLANK[(i + 1) % 5]); } for (let i = 0; i < 9; i++) kogel(b, .085, -.15 + i % 3 * .15, .42, -.12 + Math.floor(i / 3) * .12, waar === 'worst' ? '#d9a05a' : waar === 'bal' ? BALLEN[i % 6] : ['#d8353a', '#e07a2a', '#c92a34'][i % 3]); });
    ton(b, zij * 2.02, -.45, .27, .74, .1);
    // bord
    borden.push({ m: b.m.clone(), waar, spil: [...b.spil], y: 2.74, z: VOOR + .115 }); b.doos(2.02, .5, .05, 0, 2.49, VOOR + .055, '#3d2417');
    gloedPlekken.push([b.punt(0, 0, 1.9), 3.8, -1]);
  });
  b.spil = [0, 0, 0];
}
function ton(b, x, z, r, h, sneeuw = 0) { // houten ton met ijzeren hoepels
  b.met(x, 0, z, x * 3, () => {
    const p = [[.84, 0], [.97, .25], [1, .5], [.97, .75], [.84, 1]].map(([a, t]) => new THREE.Vector2(a * r, t * h)); b.geo(new THREE.LatheGeometry(p, 12), '#85552f', 0, 0, 0); b.geo(new THREE.CircleGeometry(r * .84, 12), '#a87446', 0, h - .005, 0, { rx: -Math.PI / 2 });
    for (const t of [.12, .36, .64, .88]) ring(b, r * (t < .2 || t > .8 ? .915 : .995), .014, 0, t * h, 0, '#3a3a42', 'vast', { rx: Math.PI / 2 }, TAU, 12);
    if (sneeuw) b.geo(new THREE.SphereGeometry(r * .8, 10, 4, 0, TAU, 0, Math.PI / 2), WIT, 0, h - .02, 0, { schaal: [1, sneeuw / (r * .8), 1] });
  });
}
[[52, KERSTROOD, 'bal'], [88, '#2c6b49', 'beker'], [124, '#c77f22', 'brood'], [-52, '#2f5f8f', 'worst'], [-88, KERSTROOD, 'snoep'], [-124, '#2c6b49', 'hout']].forEach(([a, k, w]) => {
  a *= Math.PI / 180; kraam(dorp, Math.sin(a) * 9.4, Math.cos(a) * 9.4, a + Math.PI, k, w);
});
for (const g of [70, 106, -70, -106]) { // statafels tussen de kramen, met een versierd sparretje erachter
  const a = g * Math.PI / 180, b = dorp;
  b.met(Math.sin(a) * 8.3, 0, Math.cos(a) * 8.3, a, () => {
    ton(b, 0, 0, .3, .98); rol(b, .44, .44, .05, 0, .98, 0, '#b98353', 'vast', {}, 14); ring(b, .44, .018, 0, 1.005, 0, '#7b4d30', 'vast', { rx: Math.PI / 2 }, TAU, 14);
    [[-.2, .12, '#d8263a'], [.18, .2, '#f2e9da'], [.05, -.22, '#2f7d57']].forEach(([x, z, k], i) => { rol(b, .06, .054, .13, x, 1.03, z, k, 'vast', {}, 8); ring(b, .036, .011, x + .07, 1.095, z, k, 'vast', {}, TAU, 7); b.geo(new THREE.CircleGeometry(.05, 7), '#6b1a22', x, 1.162, z, { rx: -Math.PI / 2 }); if (i < 2) damp.push([b.punt(x, 1.17, z), .4]); });
    rol(b, .05, .05, .12, -.02, 1.03, .02, '#f7f0e0', 'vast', {}, 7); b.geo(new THREE.ConeGeometry(.018, .06, 5), '#ffc861', -.02, 1.19, .02, {}, 'licht'); zetLamp(b, -.02, 1.2, .02, '#ffc873');
  });
  b.met(Math.sin(a) * 10.3, 0, Math.cos(a) * 10.3, a, () => {
    ton(b, 0, 0, .3, .42); for (let i = 0; i < 4; i++) { b.geo(new THREE.ConeGeometry(.62 - i * .13, .72, 9), ['#1e5a3c', '#266646', '#2c7350', '#32805a'][i], 0, .75 + i * .4, 0, { ry: i }); b.geo(new THREE.ConeGeometry(.42 - i * .09, .46, 9), WIT, 0, .93 + i * .4, 0, { ry: i + .4 }); }
    for (let i = 0; i < 14; i++) { const t = i / 14, h = i * 2.4, y = i % 2 ? .55 + t * 1.55 : .5 + t * 1.5, r = opTak(y, 4, .62, .13, .72, .39, .4) * .97 + .012; (i % 2 ? zetLamp(b, Math.sin(h) * r, y, Math.cos(h) * r, '#ffdf9e') : kogel(b, .055, Math.sin(h) * r, y, Math.cos(h) * r, BALLEN[i % 5])); }
    plat(b, sterVorm(.15, .065), .04, '#ffd27a', 0, 2.42, -.02, {}, 'licht');
  });
}
{ // naamborden: één beeld met zes regels, wiegt mee met de kraam
  const c = document.createElement('canvas'), R = 200; c.width = 1024; c.height = R * 6; const g = c.getContext('2d'), namen = Object.keys(BORD), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const teken = () => {
    namen.forEach((n, i) => {
      const y = i * R; g.fillStyle = '#5a1420'; g.fillRect(0, y, 1024, R); for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#ffffff0a' : '#0000001c'; g.fillRect(0, y + q * 40, 1024, 40); }
      g.strokeStyle = '#e8b54a'; g.lineWidth = 9; g.strokeRect(14, y + 14, 996, R - 28); g.lineWidth = 3; g.strokeRect(28, y + 28, 968, R - 56);
      let m = 132; do { g.font = `600 ${m}px "Grenze Gotisch", "Alegreya Sans", serif`; m -= 4; } while (g.measureText(BORD[n]).width > 900); g.fillStyle = '#ffedc4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BORD[n], 512, y + R / 2 + 6);
    }); t.needsUpdate = true;
  };
  teken(); document.fonts?.load('600 120px "Grenze Gotisch"').then(teken).catch(() => {});
  const delen = borden.map(o => {
    const q = new THREE.PlaneGeometry(1.96, .383).translate(0, o.y, o.z).applyMatrix4(o.m), i = namen.indexOf(o.waar), uv = q.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / 6);
    q.setAttribute('spil', new THREE.BufferAttribute(new Float32Array([...o.spil, ...o.spil, ...o.spil, ...o.spil]), 3)); return q;
  });
  scene.add(new THREE.Mesh(mergeGeometries(delen), dansbaar(new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3, roughness: .6 }))));
}
{ // damp boven ketels, wafelijzer, rooster en mokken
  const per = 7, n = damp.length * per, pos = new Float32Array(n * 3), d = new Float32Array(n * 2); damp.forEach(([p, s], j) => { for (let k = 0; k < per; k++) { pos.set([p.x, p.y, p.z], (j * per + k) * 3); d.set([(k + j * .37 % 1) / per, s], (j * per + k) * 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('d', new THREE.BufferAttribute(d, 2));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTijd, uSchaal },
    vertexShader: `attribute vec2 d; uniform float uTijd,uSchaal; varying float vA; void main(){ float u=fract(uTijd/2.6+d.x), m=d.y; vec3 p=position; p.y+=u*(.35+.6*m); p.x+=sin(u*5.+d.x*40.)*.07*u; p.z+=cos(u*4.+d.x*70.)*.06*u;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min((.1+u*.42)*(.45+.55*m)*uSchaal/-mv.z,140.); vA=smoothstep(0.,.15,u)*pow(1.-u,1.4)*.3; }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2., a=smoothstep(1.,.1,d)*vA; if(a<.004) discard; gl_FragColor=vec4(1.,.96,.92,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); p.frustumCulled = false; p.renderOrder = 4; scene.add(p);
}
zaad = zaadVoorMarkt; for (let i = 0; i < 18; i++) rnd();
function lantaarn(b, x, z, ry = 0) {
  b.met(x, 0, z, ry, () => {
    b.cil(.16, .24, .4, 0, 0, 0, '#2c3a3a', 8); b.cil(.06, .08, 3, 0, .3, 0, '#2c3a3a', 6); b.cil(.3, .16, .1, 0, 3.25, 0, '#2c3a3a', 6);
    b.cil(.24, .15, .5, 0, 3.35, 0, '#ffd48c', 6, {}, 'licht'); b.cil(.04, .34, .26, 0, 3.85, 0, '#2c3a3a', 6); b.sneeuw(.5, .2, .5, 0, 3.98, 0);
    b.geo(new THREE.TorusGeometry(.2, .07, 6, 12), DENGROEN, 0, 2.6, .1); b.bol(.06, 0, 2.42, .18, '#e03040');
  });
  gloedPlekken.push([new V3(x, 0, z), 4.6, -1]); raakvlak('lantaarn', .8, 3.9, .8, x, 0, z, 0, { laag: 1 });
}
for (const z of [17, 24.5, 30.7]) for (const s of [-1, 1]) if (z !== 24.5) lantaarn(dorp, s * 2.9, z); lantaarn(dorp, -7.6, 31); // in het midden geen paal: zo blijven de wachtrij en de kerstpost vrij in beeld
[[-47, 31], [78, 24], [-80, 24.2], [109, 24.5], [-109, 24.5]].forEach(([a, r]) => { a *= Math.PI / 180; lantaarn(dorp, Math.sin(a) * r, Math.cos(a) * r); });
for (const s of [-1, 1]) lantaarn(dorp, s * 4, -13);
{ // palen met lichtslingers rond het plein
  const N = 10, top = 5, paal = i => { const a = (i + .5) / N * TAU; return [Math.sin(a) * 12.1, top, Math.cos(a) * 12.1]; };
  for (let i = 0; i < N; i++) {
    const p = paal(i); dorp.cil(.07, .1, top + .1, p[0], 0, p[2], '#5b3a2a', 6); dorp.bol(.17, p[0], top + .15, p[2], GOUD);
    slinger(dorp, p, paal(i + 1), 14, ['#ffdf9e', '#ffc873'], 1.1);
  }
  for (let i = 0; i < N; i += 1) slinger(dorp, paal(i), [paal(i)[0] / 12.1 * 1.3, 8.62, paal(i)[2] / 12.1 * 1.3], 13, i % 2 ? BONT : ['#ffe2b0'], .9);
}
{ // toegangspoort aan de weg
  raakvlak('dorpspoort', 6.2, 3.4, .9, 0, 3.6, 14.2, 0, { laag: 1 });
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

await adem(11);
/* ---------- Kerstboom ---------- */
// waar ligt de buitenkant van een boom van kegels, op hoogte y en onder hoek a (gemeten vanaf de as)?
const boomRand = kegels => (a, y) => { let r = 0; for (const { top, rand } of kegels) { const n = rand.length; for (let i = 0; i < n; i++) { const p = rand[i], q = rand[(i + 1) % n], sx = Math.sin(a), cz = Math.cos(a), k = p[0] * cz - p[2] * sx, l = q[0] * cz - q[2] * sx; if (k * l > 0 || k === l) continue; const u = k / (k - l), x = meng(p[0], q[0], u), z = meng(p[2], q[2], u), R = x * sx + z * cz; if (R <= 0) continue; const ye = meng(p[1], q[1], u); if (y >= ye && y <= top) r = Math.max(r, R * (top - y) / (top - ye)); break; } } return r; };
const kegelRand = (g, y, ry) => { const p = g.attributes.position, c = Math.cos(ry), n = Math.sin(ry), rand = []; let top = -9; for (let j = 0; j < p.count; j++) top = Math.max(top, p.getY(j) + y); for (let j = 0; j < p.count; j++) { const px = p.getX(j), pz = p.getZ(j); if (Math.hypot(px, pz) < .01) continue; const x = px * c + pz * n, z = pz * c - px * n; if (!rand.some(q => Math.abs(q[0] - x) + Math.abs(q[2] - z) < 1e-4)) rand.push([x, p.getY(j) + y, z]); } rand.sort((q, w) => Math.atan2(q[0], q[2]) - Math.atan2(w[0], w[2])); return { top, rand }; };
const boomLampen = [];
{
  const b = dorp; b.spil = [0, 0, 22];
  b.cil(2.6, 2.9, .5, 0, 0, 0, '#8c8593', 20); b.cil(2.55, 2.65, .14, 0, .46, 0, WIT, 20); b.cil(.45, .55, 1.6, 0, .4, 0, '#5b3a2a', 10);
  const glans = new Bouw(); glans.spil = b.spil; // de takken, het lint, de ballen en de lichtjes: zie boomsier.js
  bouwPronkboom({ THREE, b, glans, y0: 1.2, y1: 12.15, R0: 3.95, s: 1.9, licht: (x, y, z) => boomLampen.push({ p: new V3(x, y, z), k: '#ffd58a', f: boomLampen.length * .7, s: [0, 0, 22] }), kleuren: ['#c21228', '#dba53a', '#e9e2d6', '#c21228', '#f0d3a0', '#8a1022'] });
  zetGlans(THREE, glans, scene, maakGlans(vastMat));
  b.spil = [0, 0, 0]; raakvlak('boom', 6, 12.5, 6, 0, 0, 0);
}
const boomLicht = lampjes(boomLampen, scene, .17);
const ster = new THREE.Group();
{
  const L = []; for (const ry of [0, Math.PI / 2]) sterVlakken(THREE, 1.12, .4, .27).forEach((g, i) => { g.rotateY(ry); const k = new Float32Array(g.attributes.position.count * 3).fill(i ? 1.05 : .74); if (!i) for (let j = 1; j < k.length; j += 3) k[j] = .62; g.setAttribute('color', new THREE.BufferAttribute(k, 3)); L.push(g); }); // vier punten rondom, met lichte en donkere vlakken: van elke kant een volle ster
  ster.add(new THREE.Mesh(mergeGeometries(L), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color('#ffc94d').multiplyScalar(1.7) }))); ster.position.y = 13; scene.add(ster);
}

/* ---------- Vijver ---------- */
{
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const v = g.createRadialGradient(256, 256, 30, 256, 256, 256); v.addColorStop(0, '#86b3cf'); v.addColorStop(.8, '#a9cde0'); v.addColorStop(1, '#e4eef7'); g.fillStyle = v; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#e9f4fb99'; for (let i = 0; i < 70; i++) { g.lineWidth = rnd(.6, 1.8); g.beginPath(); g.arc(rnd(512), rnd(512), rnd(30, 190), rnd(TAU), rnd(TAU)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const ijs = new THREE.Mesh(new THREE.CircleGeometry(VIJVER.r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: .22, metalness: .1 }));
  ijs.position.set(VIJVER.x, .05, VIJVER.z); ijs.receiveShadow = true; scene.add(ijs);
  const bulten = []; dorp.met(VIJVER.x, 0, VIJVER.z, 0, () => {
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, hh = rnd(.28, .52), dd = rnd(.6, .95); bulten.push([a, hh, dd]); dorp.geo(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), WIT, Math.sin(a) * (VIJVER.r + .3), -.08, Math.cos(a) * (VIJVER.r + .3), { ry: a, schaal: [.95, hh, dd] }); }
    for (const a of [-2.4, 2.9]) dorp.met(Math.sin(a) * 9, 0, Math.cos(a) * 9, a + Math.PI, () => { dorp.doos(2.2, .12, .6, 0, .5, 0, '#8a5a38'); dorp.doos(2.2, .5, .1, 0, .75, -.3, '#8a5a38'); for (const s of [-.9, .9]) dorp.doos(.1, .5, .5, s, 0, 0, '#2c3a3a'); dorp.sneeuw(2.1, .15, .5, 0, .6, 0); });
  });
{ // lampjes die half in de sneeuwbulten zitten: de sneeuw licht er warm rond op, en de gloed valt over de rand van het ijs
    const R = VIJVER.r + .06, top = a => { let y = 0; const x = Math.sin(a) * R, z = Math.cos(a) * R; for (const [b, hh, dd] of bulten) { const dx = x - Math.sin(b) * (VIJVER.r + .3), dz = z - Math.cos(b) * (VIJVER.r + .3), l = (dx * Math.cos(b) - dz * Math.sin(b)) / .95, q = (dx * Math.sin(b) + dz * Math.cos(b)) / dd, e = 1 - l * l - q * q; if (e > 0) y = Math.max(y, hh * Math.sqrt(e) * .965 - .08); } return y; };
    const P = bulten.map(([a]) => new V3(VIJVER.x + Math.sin(a) * R, top(a), VIJVER.z + Math.cos(a) * R)), kl = i => i % 3 ? '#ffbe62' : '#ffe3b0';
    P.forEach((p, i) => dorp.geo(new THREE.SphereGeometry(.05, 10, 8), kl(i), p.x, p.y + .012, p.z, {}, 'licht')); lampjes(P.map((p, i) => ({ p: new V3(p.x, p.y + .055, p.z), k: kl(i) })), scene, .2);
    const g = new THREE.RingGeometry(VIJVER.r - 2.3, VIJVER.r + .05, 80, 6).rotateX(-Math.PI / 2), q = g.attributes.position, k = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const v = glad(VIJVER.r - 2.3, VIJVER.r, Math.hypot(q.getX(i), q.getZ(i))) ** 1.6; k.set([v, v * .56, v * .22], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3));
    // de gloed op de sneeuw zelf: een dunne schil over elke bult, het felst vlak bij de lampjes
    const schil = bulten.map(([a, hh, dd]) => { const b = new THREE.SphereGeometry(1, 26, 14, 0, TAU, 0, Math.PI / 2).scale(.955, hh + .006, dd + .006).rotateY(a).translate(Math.sin(a) * (VIJVER.r + .3), -.146, Math.cos(a) * (VIJVER.r + .3)), z = b.attributes.position, kk = new Float32Array(z.count * 3); for (let i = 0; i < z.count; i++) { let v = 0; for (const p of P) { const d = Math.hypot(z.getX(i) + VIJVER.x - p.x, z.getY(i) + .066 - p.y, z.getZ(i) + VIJVER.z - p.z); if (d < .7) v += (1 - d / .7) ** 2.2; } v = Math.min(1, v); kk.set([v * .62, v * .27, v * .06], i * 3); } b.setAttribute('color', new THREE.BufferAttribute(kk, 3)); return b; });
    for (let i = 0; i < k.length; i++) k[i] *= .13 * [1, .85, .7][i % 3]; randGloed.mesh = new THREE.Mesh(mergeGeometries([g, ...schil]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); randGloed.mesh.position.set(VIJVER.x, .066, VIJVER.z); scene.add(randGloed.mesh);
  }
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
  const { x, z } = CAROUSEL, b = new Bouw(), pl = []; b.cil(4.3, 4.5, .35, 0, -.05, 0, '#8b1e2d', 32); b.cil(4.35, 4.35, .06, 0, .28, 0, GOUD, 32); // de vloer hoort bij de molen, zodat ze samen uit beeld kunnen
  b.cil(4, 4, .12, 0, .38, 0, '#c99a62', 32); b.cil(.75, .75, 3.4, 0, .4, 0, '#f6ece0', 12);
  for (let i = 0; i < 6; i++) b.doos(.3, 2.4, .06, Math.sin(i / 6 * TAU) * .74, .9, Math.cos(i / 6 * TAU) * .74, i % 2 ? KERSTROOD : GOUD, { ry: i / 6 * TAU });
  for (let i = 0; i < 16; i++) {
    b.geo(new THREE.ConeGeometry(4.5, 1.7, 2, 1, true, i / 16 * TAU, TAU / 16), i % 2 ? '#f6ece0' : KERSTROOD, 0, 4.75, 0);
    b.geo(new THREE.CylinderGeometry(4.5, 4.4, .5, 2, 1, true, i / 16 * TAU, TAU / 16), i % 2 ? KERSTROOD : GOUD, 0, 3.7, 0);
  }
  b.geo(new THREE.CircleGeometry(4.4, 32).rotateX(Math.PI / 2), '#d8b98c', 0, 3.6, 0); b.bol(.3, 0, 5.75, 0, GOUD); b.geo(new THREE.ConeGeometry(2.6, .95, 20, 1, true), WIT, 0, 5.25, 0);
  for (let i = 0; i < 32; i++) pl.push({ p: new V3(Math.sin(i / 32 * TAU) * 4.52, 3.72, Math.cos(i / 32 * TAU) * 4.52), k: i % 2 ? '#ffd58a' : '#ff8a5a' });
  for (const [r, n] of [[3.75, 28], [1.7, 14]]) for (let i = 0; i < n; i++) pl.push({ p: new V3(Math.sin(i / n * TAU) * r, 3.56, Math.cos(i / n * TAU) * r), k: i % 2 ? '#ffd58a' : '#ff8a5a' }); // lampjes onder het dak
  b.klaar(draaimolen); draaimolen.lampen = lampjes(pl, draaimolen, .17);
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
  w.klaar(wieken, false); wieken.lampen = lampjes(wl, wieken, .19); scene.add(wieken);
  raakvlak('molen', 9, 15, 9, mx, my, mz);
}

/* ---------- Spoor en trein ---------- */
const trein = { hoek: .6, snelheid: .085, delen: [] };
{
  const n = 190, dw = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, .12, .42), new THREE.MeshStandardMaterial({ color: '#6b4c3c', roughness: 1 }), n), o = new THREE.Object3D();
  // dwarsliggers: de lange kant wijst naar het middelpunt van het dorp
  for (let i = 0; i < n; i++) { const a = i / n * TAU; o.position.set(Math.sin(a) * SPOOR, .06, Math.cos(a) * SPOOR); o.rotation.y = a - Math.PI / 2; o.updateMatrix(); dw.setMatrixAt(i, o.matrix); }
  dw.receiveShadow = true; scene.add(dw); trein.bielzen = dw; trein.biels = dw.material.color.clone();
  // spoorstaaf met voet, lijf en een vlakke kop op 24 cm; daar rollen de wielen op
  const staal = new THREE.MeshStandardMaterial({ color: '#8d93a3', roughness: .35, metalness: .7 }); trein.rail = .24;
  for (const r of [SPOOR - .7, SPOOR + .7]) scene.add(new THREE.Mesh(toCreasedNormals(new THREE.LatheGeometry([[.095, .12], [.095, .138], [.024, .155], [.024, .19], [.055, .2], [.055, .232], [.046, .24], [-.046, .24], [-.055, .232], [-.055, .2], [-.024, .19], [-.024, .155], [-.095, .138], [-.095, .12]].map(([d, y]) => new THREE.Vector2(r + d, y)), 240), .6), staal));
  trein.wielen = []; const wiel = (b, x, r) => trein.wielen.push({ d: trein.delen.length, x, r }); // draaien echt mee, zie station.js
  // Bewegende delen staan niet in de vaste schaduwkaart; de trein krijgt een eigen zachte schaduw
  const wagenSchaduw = new THREE.MeshBasicMaterial({ color: '#23234a', transparent: true, opacity: .32, depthWrite: false });
  const deel = (fn, lengte, mat, rust_) => { // rust_ = de twee punten waarmee het op het spoor rust, gemeten vanaf het midden
    const b = new Bouw(), g = new THREE.Group(); fn(b, g); b.klaar(g, false, mat); const v = new THREE.Mesh(new THREE.PlaneGeometry(lengte + .2, 2.1).rotateX(-Math.PI / 2), wagenSchaduw); v.position.y = .14; g.add(v); scene.add(g); const vorig = trein.delen.at(-1); trein.delen.push({ g, achter: vorig ? vorig.achter + (vorig.lengte + lengte) / 2 + .35 : 0, lengte, rust: rust_ }); };
  const gr = '#1f5a45';
  deel((b, g) => { // locomotief, neus naar +x
    b.doos(4.6, .3, 1.5, 0, .75, 0, '#2a2a34'); b.cil(.68, .68, 2.7, .75, .35, 0, gr, 20, { rz: Math.PI / 2 }); b.cil(.7, .7, .3, 2.15, 1.55, 0, '#2a2a34', 20, { rz: Math.PI / 2 });
    for (const x of [0, .9, 1.7]) b.cil(.7, .7, .08, x, 1.66, 0, GOUD, 20, { rz: Math.PI / 2 });
    b.doos(1.5, 1.9, 1.7, -1.45, 1, 0, gr); b.doos(1.9, .14, 2, -1.45, 2.9, 0, KERSTROOD); b.sneeuw(1.8, .24, 1.9, -1.45, 3, 0);
    for (const s of [-1, 1]) b.doos(.8, .7, .06, -1.45, 1.95, s * .86, '#ffc97c', {}, 'licht');
    b.cil(.3, .2, .9, 1.65, 2.3, 0, '#2a2a34', 14); b.cil(.34, .34, .12, 1.65, 3.12, 0, GOUD, 14); b.bol(.28, .55, 2.4, 0, GOUD);
    b.cil(.2, .2, .2, 2.4, 2.05, 0, GOUD, 14, { rz: Math.PI / 2 }); b.cil(.15, .15, .05, 2.53, 2.12, 0, '#fff0c0', 14, { rz: Math.PI / 2 }, 'licht');
    b.geo(new THREE.TorusGeometry(.4, .1, 6, 16), DENGROEN, 2.33, 1.62, 0, { ry: Math.PI / 2 }); for (let i = 0; i < 10; i++) b.bol(.045, 2.42, 1.62 + Math.cos(i * TAU / 10) * .4, Math.sin(i * TAU / 10) * .4, i % 2 ? '#d8263a' : GOUD); for (const s of [-1, 1]) { b.geo(new THREE.ConeGeometry(.1, .24, 5), '#c81f34', 2.44, 1.2, s * .12, { rx: s * Math.PI / 2 }); for (let i = 0; i < 12; i++) b.bol(.042, -.55 + i * .235, 1.98 - Math.abs(Math.sin(i / 11 * Math.PI * 3)) * .12, s * .6, ['#ff5a4a', '#ffd25a', '#4fe07f', '#5aa8ff', '#ffb0e0'][i % 5], {}, 'licht'); for (let i = 0; i < 7; i++) b.bol(.045, -2.35 + i * .3, 2.86, s * 1.02, ['#ffd25a', '#ff5a4a', '#4fe07f'][i % 3], {}, 'licht'); } /* krans met strik, en lichtjes langs de ketel en het dak */
    wiel(b, -1.5, .5); wiel(b, -.3, .5); wiel(b, 1.05, .34); wiel(b, 1.95, .34); for (const s of [-1, 1]) { b.cil(.16, .16, .7, 1.95, .39, s * .92, '#3a3a46', 14, { rz: Math.PI / 2 }); b.cil(.17, .17, .06, 2.3, .71, s * .92, GOUD, 14, { rz: Math.PI / 2 }); }
  }, 5, vastMat, [-.9, 1.5]); // achteraan op zijn drijfwielen, vooraan op een draaistel
  { // koevanger: zit aan het draaistel en volgt het spoor, vlak boven de rails
    const b = new Bouw(), g = trein.schuif = new THREE.Group(); trein.schuifX = 2.5; b.doos(.3, .3, 1.5, -.03, .45, 0, '#2a2a34'); const S = [[-.2, .29], [.42, .29], [.3, .42], [.06, .68], [-.2, .68]], k = new THREE.Shape(S.map(q => new THREE.Vector2(...q))); for (const s of [-1, 1]) b.geo(new THREE.ExtrudeGeometry(k, { depth: .78, bevelEnabled: false }), KERSTROOD, 0, 0, s > 0 ? 0 : -.78); b.doos(.05, .035, 1.6, .43, .285, 0, GOUD); for (const z of [-.6, -.3, 0, .3, .6]) b.doos(.42, .03, .035, .24, .52, z, GOUD, { rz: -.82 }); b.klaar(g, false); scene.add(g);
  }
  deel(b => { b.doos(2.3, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(2.2, 1, 1.5, 0, .9, 0, gr); for (let i = 0; i < 12; i++) b.bol(.28, rnd(-.8, .8), 1.95, rnd(-.45, .45), '#24222c'); wiel(b, -.65, .32); wiel(b, .65, .32); }, 2.4, vastMat, [-.65, .65]);
  deel(b => { // wagon met pakjes
    b.doos(3.5, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(3.4, .8, 1.6, 0, .9, 0, KERSTROOD); b.doos(3.5, .12, 1.7, 0, 1.65, 0, GOUD); wiel(b, -1.1, .32); wiel(b, 1.1, .32);
    for (let i = 0; i < 9; i++) { const s = rnd(.5, .8), x = -1.3 + (i % 5) * .65, y = i < 5 ? 1.5 : 2.05, k = kies(['#2f7d57', '#e0a63c', '#3f77ad', '#f0e6da', '#8f3f7a']); b.doos(s, s, s, x + (i > 4 ? .3 : 0), y, rnd(-.3, .3), k, { ry: rnd(1) }); }
  }, 3.6, vastMat, [-1.1, 1.1]);
  deel(b => { // wagon met dennenbomen
    b.doos(3.5, .25, 1.4, 0, .7, 0, '#2a2a34'); b.doos(3.4, .35, 1.6, 0, .9, 0, '#8a5a38'); wiel(b, -1.1, .32); wiel(b, 1.1, .32);
    for (const x of [-1.1, 0, 1.1]) { for (let i = 0; i < 3; i++) { b.geo(new THREE.ConeGeometry(.62 - i * .15, .8, 9), DENGROEN, x, 1.6 + i * .45, 0); b.geo(new THREE.ConeGeometry(.42 - i * .1, .5, 9), WIT, x, 1.8 + i * .45, 0); } }
  }, 3.6, vastMat, [-1.1, 1.1]);
  for (const laatste of [0, 1]) deel(b => { rijtuig(b, laatste); wiel(b, -1.95, .32); wiel(b, 1.95, .32); }, 4.9, popMat, [-1.95, 1.95]); // twee rijtuigen voor reizigers
  // de overweg met zijn slagbomen staat in slagboom.js
}
const treinAs = trein.as = (n, x) => { const d = trein.delen[n]; return d.a + Math.atan((x - d.m) / d.r); }; // hoek op het spoor van een as op x meter van het midden van deel n
function zetTrein() { // ook tijdens het feest blijft de trein gewoon op de rails
  // elk deel rust op twee punten van het spoor: de as van het deel is de koorde tussen die twee punten, zo staat het in de bocht niet naast de rails
  for (const d of trein.delen) {
    const [p, q] = d.rust, m = (p + q) / 2, h = (q - p) / 2, a = d.a = trein.hoek + (m - d.achter) / SPOOR, r = d.r = Math.sqrt(SPOOR * SPOOR - h * h), c = Math.cos(a), s = Math.sin(a);
    d.m = m; d.g.position.set(s * r - c * m, 0, c * r + s * m); d.g.rotation.y = a;
  }
  { const a = treinAs(0, trein.schuifX); trein.schuif.position.set(Math.sin(a) * SPOOR, 0, Math.cos(a) * SPOOR); trein.schuif.rotation.y = a; }
  station.zetWielen(); station.zetDeuren();
}

let haast_ = 1; const haltHaast = dt => { const ver = ((((halteStop() - trein.hoek) % TAU) + TAU) % TAU) * SPOOR, wil = zicht === 'halte' && !loop.aan && !kaart.aan && ver > 52 ? 2.6 : 1; haast_ += klem(wil - haast_, -dt * .9, dt * .7); return haast_; }; // sta je op de halte, dan laat de trein je niet te lang wachten
const halteStop = () => HALTE.A + (trein.delen.at(-2).achter + trein.delen.at(-1).achter) / 2 / SPOOR, hPlan = { t: 0, van: null };
function showHalte(dt) { // in de show wuift iedereen op het perron naar de trein die komt aangereden, zonder dat hij voor hen schuift. Hij stopt als het beeld weg is en vertrekt pas als de slee al in de lucht is
  const A = kshow.A, S = TOCHT.eind + 6, A1 = TOCHT.halte - 1.4, W = S + 2.4; if (A > W + 3 || !EG.aan) { hPlan.van = null; return null; } const v0 = trein.snelheid;
  const REST = .6, rest = q => REST * ((S - q) / (S - TOCHT.eind + .1)) ** 2, d1 = rest(A1), v1 = 2 * d1 / (S - A1); // zo ver is hij nog van zijn plaats: op het einde van de opname is hij juist aan het perron
  if (hPlan.van === null || A < hPlan.t - .5) { let d = (((halteStop() - d1 - trein.hoek) % TAU) + TAU) % TAU; const L = A1 - A; if (L > 4) { while (d / L < .09) d += TAU; } else { trein.hoek = halteStop() - rest(klem(A, A1, S)); d = 0; } Object.assign(hPlan, { t: A, van: trein.hoek, d, v: extra.trein * v0, stop: trein.hoek + d + (L > 4 ? d1 : rest(klem(A, A1, S))) }); }
  if (A < S) { const L = A1 - hPlan.t, u = L > 0 ? klem((A - hPlan.t) / L, 0, 1) : 1, u2 = u * u, u3 = u2 * u, h = A < A1 && hPlan.d ? hPlan.van + (u3 - 2 * u2 + u) * L * hPlan.v + (3 * u2 - 2 * u3) * hPlan.d + (u3 - u2) * L * v1 : hPlan.stop - rest(Math.max(A, A1)); HALTE.fase = A > S - 9 ? 'remt' : ''; HALTE.nadert = A > S - 12 ? 1 : 0; HALTE.t = Math.max(0, A - S + 9); HALTE.open = false; return dt > 0 ? klem((h - trein.hoek) / (v0 * dt), 0, 12) : 0; }
  if (A < W) { HALTE.fase = 'staat'; HALTE.nadert = 1; HALTE.t = A - S; HALTE.open = HALTE.t > .5; return dt > 0 ? klem((hPlan.stop - trein.hoek) / (v0 * dt), 0, 1) : 0; }
  if (HALTE.fase === 'staat') HALTE.ronde++; HALTE.fase = 'vertrekt'; HALTE.open = false; HALTE.t = A - W; return 1.6 * glad(0, 3, A - W);
}
const overwegBouw = new Bouw();
/* ---------- Station: het gebouw hoort bij het dorp, de rest staat in station.js ---------- */
const station = (() => { // eigen toevalsreeks, zodat de rest van het dorp op zijn plaats blijft
  const z = zaad, n = raamLijst.length, l = lampLijst.length, S = bouwStation({ Bouw, mergeGeometries, scene, dorp, SPOOR, A: STATION, trein, dak, raam, schouw, slinger, groen, strik, zetLamp, kogel, stok, ton, plat, sterVorm, gloedPlekken, raakvlak, hoogte, meng, glad, klem, popMat, WIT, DENGROEN, BONT, rustig }); zaad = z; raamLijst.length = n; S.lampLijst = lampLijst.splice(l); return S; // de lampjes van het station krijgen hun eigen stand, zie station.js
})();

/* ---------- Vliegroute van de slee: vertrek net buiten het spoor, links van de toegangsweg, twee ronden, landen op dezelfde plek ---------- */
const VLUCHT = { start: -21, R: 43.5, punten: [], L: 0, VAN: -6, TOT: 742, STAP: .25, S: 1.25 };
{ // d = afgelegde hoek in graden. Pas hoog boven het spoor (trein van 4 m) zwenkt de baan naar binnen, en bij de landing op tijd weer naar buiten
  const helling = (x, m, s) => x <= 0 ? 0 : x < s ? m * x * x / (2 * s) : m * (x - s / 2), top = y => y - Math.max(8 - Math.abs(y - 20.5), 0) ** 2 / 32 + Math.min(0, 20.5 - y);
  const plek = d => {
    const a = (VLUCHT.start + d) * Math.PI / 180, r = 43.5 - 10.5 * glad(38, 108, d) * (1 - glad(612, 698, d));
    const y = Math.min(top(helling((d - 16.5) * .759, .46, 10)), top(helling((719 - d) * .759, .52, 5))), op = klem(y / 20.5, 0, 1);
    const x = Math.sin(a) * r, z = Math.cos(a) * r; return { p: new V3(x, hoogte(x, z) * (1 - op) + y + Math.sin(d / 720 * TAU * 5) * 2.2 * glad(.93, 1, op), z), op, d };
  };
  let vorig = null, l = 0;
  for (let d = VLUCHT.VAN; d <= VLUCHT.TOT; d += VLUCHT.STAP) { const q = plek(d); if (vorig) l += q.p.distanceTo(vorig.p); q.l = l; VLUCHT.punten.push(q); vorig = q; }
  const nul = VLUCHT.punten[-VLUCHT.VAN / VLUCHT.STAP].l; VLUCHT.punten.forEach(q => { q.l -= nul; }); VLUCHT.L = VLUCHT.punten[(720 - VLUCHT.VAN) / VLUCHT.STAP].l;
}
// Route tijdens de kerstshow: zelfde start en landing, maar de slee zwenkt twee keer traag voor het dorp langs, dicht bij het publiek en de camera
const SHOWVLUCHT = { punten: [], L: 0, show: true };
const vaartOp = (B, l, tempo) => Math.min(17.4 * tempo, Math.sqrt(2 * 5.2 * l) + .5, Math.sqrt(2 * 4.2 * Math.max(0, B.L - l)) + .3);
{
  const op_ = d => VLUCHT.punten[Math.round((d - VLUCHT.VAN) / VLUCHT.STAP)], V = (...q) => new V3(...q);
  // na het opstijgen een wijde lus uit beeld, dan een keer traag en laag voor het publiek langs, en weer uit beeld tot de landing
  const door = [V(41, 22.5, 2), V(62, 27, -13), V(84, 34, -28), V(97, 39, -52), V(88, 41, -78), V(62, 39, -88), V(26, 36, -78), V(-8, 32, -62), V(-34, 27, -36), V(-43, 22, -6), V(-36, 18, 19), V(-22, 15.2, 32), V(-9, 13.6, 37), V(3, 13.2, 38), V(15, 14.2, 36), V(28, 17.5, 27), V(42, 22, 8), V(62, 28, -14), V(84, 35, -34), V(92, 40, -62), V(72, 41, -86), V(38, 39, -86), V(6, 35, -70), V(-15, 27, -44)];
  const kr = new THREE.CatmullRomCurve3([op_(76).p, op_(82).p, op_(88).p, ...door, op_(616).p, op_(622).p, op_(628).p], false, 'centripetal'), n = kr.points.length - 1, P = SHOWVLUCHT.punten; let vorig = null, l = 0;
  const erbij = (p, op, tempo) => { if (vorig) l += p.distanceTo(vorig); P.push({ p, op, tempo, l }); vorig = p; };
  for (const q of VLUCHT.punten) if (q.d < 88) erbij(q.p, q.op, 1);
  for (let i = 2 * 110; i < (n - 2) * 110; i++) { const p = kr.getPoint(i / 110 / n); erbij(p, klem(p.y / 13, 0, 1), 1 - .68 * glad(14, 33, p.z) * (1 - glad(9, 30, Math.abs(p.x - 1)))); }
  for (const q of VLUCHT.punten) if (q.d >= 616) { if (q.d === 720) SHOWVLUCHT.L = l + q.p.distanceTo(vorig); erbij(q.p, q.op, 1); }
  const nul = P[-VLUCHT.VAN / VLUCHT.STAP].l; for (const q of P) q.l -= nul; SHOWVLUCHT.L -= nul;
  // waar hij vlak voor het publiek hangt
  let a = 0, t = 0, i = 0; while (a < SHOWVLUCHT.L && t < 200) { while (i < P.length - 2 && P[i + 1].l <= a) i++; if (!SHOWVLUCHT.midden && P[i].tempo < .5 && P[i].p.x > 1) SHOWVLUCHT.midden = P[i].l; a += vaartOp(SHOWVLUCHT, a, P[i].tempo ?? 1) / 60; t += 1 / 60; } SHOWVLUCHT.duur = t;
}
// De passage in de show loopt op de klok van de muziek: hij komt aanvliegen vanaf 38 s, hangt bijna stil vanaf 39,2 s, roept, en is weg bij de beeldwissel op 43,5 s
const MOLENBEELD = 2.07, PASSAGE = { stap: 35, weg: 36.5, op: 38, traag: [39.2, 43.5], af: 43.5, v: .3, l(t) {
  const [a, b] = PASSAGE.traag, m = SHOWVLUCHT.midden, v = PASSAGE.v; if (t < 38) return PASSAGE.l(38) - 27 * (38 - t);
  if (t < a) return m - v * (b - a) / 2 - v * (a - t) - 1.2 * 26 / 2.3 * ((a - t) / 1.2) ** 2.3; const na = m + v * (t - (a + b) / 2); return t <= b ? na : na + 1.6 * 30 / 2.4 * ((t - b) / 1.6) ** 2.4;
} };
let baan = VLUCHT;
function opRoute(l, uit, B = baan) { // l = afstand vanaf de start, geeft de hoogtefactor terug
  const P = B.punten; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].l <= l) a = m; else b = m; }
  const u = klem((l - P[a].l) / (P[b].l - P[a].l), 0, 1); slee.tempo = P[a].tempo ?? 1; uit.lerpVectors(P[a].p, P[b].p, u); return meng(P[a].op, P[b].op, u);
}
// Staat een boom met top y te dicht bij de route?
const opVliegroute = (x, z, straal, top) => VLUCHT.punten.some((q, i) => i % 4 === 0 && q.p.y - 1.6 < top && Math.hypot(q.p.x - x, q.p.z - z) < straal + 3.4);

await adem(12);
/* ---------- Dennenbos ---------- */
// x, z, grootte en kleur van de lichtjes
const SIER = [[-28.5, 19.5, .8, 'warm'], [-32.5, 5.5, .9, 'bont'], [21.2, 22.6, .7, 'ijs'], [27.5, 20, .75, 'bont'], [31.6, 10.3, .85, 'warm'], [11, -30.5, 1.1, 'rood'], [15.5, -28, .9, 'ijs'], [-10.5, -31, 1.1, 'warm'], [-15, -28.5, .9, 'bont'], [8.5, -22.5, .8, 'warm'], [-8.5, -22.5, .8, 'ijs'],
  ...[[82, 'rood', 53], [112, 'bont'], [122, 'warm'], [142, 'ijs'], [162, 'warm'], [198, 'bont'], [242, 'warm'], [262, 'ijs'], [282, 'rood'], [302, 'warm']].map(([g, kl, r = 43]) => [Math.sin(g * Math.PI / 180) * r, Math.cos(g * Math.PI / 180) * r, 1.15, kl])]; // achter het station staat de boom wat verder
// Kerstballen in elke versierde boom: glanzend, in kleuren die bij de lichtjes passen
const BALKLEUR = { warm: ['#d8a83a', '#c4263a', '#f3e6c4'], bont: ['#c4263a', '#e0a030', '#3b78b8', '#2f9d6a', '#8a4b9a'], ijs: ['#dfe9f6', '#5b9bd0', '#ffffff'], rood: ['#d22b3f', '#f6f1ea', '#e0b040'] }; let balVorm = null, balMat = null;
function hangBallen(bomen, ouder) {
  if (!balVorm) { balVorm = new THREE.SphereGeometry(1, 9, 7); balMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .24, metalness: .35, emissive: '#5a4636', emissiveIntensity: .55 }); }
  const N = 15, m = new THREE.InstancedMesh(balVorm, balMat, bomen.length * N), M = new THREE.Matrix4(), kl = new THREE.Color(); let i = 0;
  for (const [x, z, s, soort] of bomen) { const y0 = hoogte(x, z) - .1, K = BALKLEUR[soort] || BALKLEUR.bont; for (let j = 0; j < N; j++) { const laag = j < 6 ? 0 : j < 10 ? 1 : j < 13 ? 2 : 3, n = [6, 4, 3, 2][laag], a = (j + .5 * laag) / n * TAU + x, y = .55 + laag * 1.075 + .13, r = (1.55 - laag * .34) * .9, d = (.125 - laag * .012) * s; M.makeScale(d, d, d).setPosition(x + Math.sin(a) * r * s, y0 + y * s, z + Math.cos(a) * r * s); m.setMatrixAt(i, M); m.setColorAt(i++, kl.set(K[(j + laag) % K.length])); } }
  m.computeBoundingSphere(); ouder.add(m); return m;
}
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
    const m = rnd(.75, 1.75); lijst.push([x, z, m]);
  }
  for (let i = lijst.length - 1; i >= 0; i--) { const [x, z] = lijst[i]; if (x > -41 && x < -1 && z > 46.5 && z < 77) lijst.splice(i, 1); } // daar ligt het elfendorp, met zijn eigen dennen
  { const [hx, hz] = [Math.sin(HALTE.A) * 40.5, Math.cos(HALTE.A) * 40.5]; for (let i = lijst.length - 1; i >= 0; i--) { const [x, z, m] = lijst[i]; if (Math.hypot(x - hx, z - hz) < 7.5 + m * 1.6 || HALTEPAD.some(([a, b]) => Math.hypot(x - a, z - b) < 3.4 + m * 1.6)) lijst.splice(i, 1); } } // de treinhalte en het pad ernaartoe
  // Versierde bomen: binnen het spoor, en een krans net erbuiten. Ze blijven ruim van het spoor (straal 38) af
  for (const [x, z, sch, kl] of SIER) lijst.push([x, z, sch, kl]);
  for (const q of lijst) { const r = Math.hypot(q[0], q[1]), d = Math.atan2(q[0], q[1]) - STATION; if (!q[3] && Math.abs(d) < .36 && r < 53) { q[0] *= (r + 14) / r; q[1] *= (r + 14) / r; } } // het station heeft plaats nodig
  for (let i = lijst.length - 1; i >= 0; i--) { const [x, z, sch, kl] = lijst[i], r = Math.hypot(x, z); if (!kl && (Math.abs(r - SPOOR) < 2.2 + sch * 1.6 || opVliegroute(x, z, 1.6 * sch, hoogte(x, z) + 7 * sch) || SIER.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4))) lijst.splice(i, 1); }
  { // rond het hele dorp zijn ook de dennen aan de bosrand versierd, met genoeg donker bos ertussen
    const soorten = ['warm', 'bont', 'ijs', 'rood'], dicht = lijst.filter(q => !q[3] && Math.hypot(q[0], q[1]) < 68 && q[2] > .7).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])); let nr = 0;
    for (const q of dicht) { if (nr >= 44) break; if (SIER.some(e => Math.hypot(e[0] - q[0], e[1] - q[1]) < 5.2)) continue; q[3] = soorten[nr++ % 4]; SIER.push(q); }
  }
  const sierRand = boomRand([0, 1, 2, 3].flatMap(i => [kegelRand(new THREE.ConeGeometry(1.55 - i * .34, 1.9 - i * .15, 9), 1.5 + i, i), kegelRand(new THREE.ConeGeometry(1.17 - i * .27, 1.35 - i * .12, 9), 1.86 + i, i + .3)]));
  lampjes(SIER.flatMap(([x, z, sch, kl]) => { // slinger van beneden naar boven, met een ster in de top
    const uit = [], basis = hoogte(x, z) - .1, spil = [x, z, -sch];
    [14, 11, 9, 6].forEach((n, i) => { for (let j = 0; j < n; j++) { const a = (j + .5 * (i % 2)) / n * TAU, y = .55 + i * 1.075 + .3 + .1 * Math.sin(j * 2.6), r = sierRand(a, y) + .04; uit.push({ p: new V3(x + Math.sin(a) * r * sch, basis + y * sch, z + Math.cos(a) * r * sch), k: SIERKLEUR[kl][uit.length % SIERKLEUR[kl].length], s: spil }); } }); // op de takken van elke laag
    return uit;
  }), scene, .13);
  lampjes(SIER.map(([x, z, sch]) => ({ p: new V3(x, hoogte(x, z) - .1 + 5.35 * sch, z), k: '#ffc94d', s: [x, z, -sch] })), scene, .34, 1, .06);
  hangBallen(SIER, scene); for (const [x, z, sch, soort] of SIER) raakvlak('sierboom', 2.7 * sch, 5.4 * sch, 2.7 * sch, x, hoogte(x, z), z, 0, { laag: 1, sch, soort }); // ook aan elke kerstboom valt iets te beleven
  const o = new THREE.Object3D(), kl = new THREE.Color();
  [b, c].forEach((bw, s) => {
    const deel = lijst.filter((q, i) => q[3] ? s === 0 : i % 2 === s), g = mergeGeometries(bw.vast), sector = [[], [], [], [], [], []];
    deel.forEach(([x, z, sch, sier], i) => { const lang = rnd(.9, 1.25), draai = rnd(TAU); o.position.set(x, hoogte(x, z) - .1, z); o.scale.set(sch, sier ? sch : sch * lang, sch); o.rotation.y = sier ? 0 : draai; o.updateMatrix(); sector[Math.floor((Math.atan2(x, z) / TAU + 1) * 6) % 6].push([o.matrix.clone(), rnd(.82, 1)]); });
    for (const D of sector) { if (!D.length) continue; const m = new THREE.InstancedMesh(g, woudMat, D.length); D.forEach(([M, w], i) => { m.setMatrixAt(i, M); m.setColorAt(i, kl.setScalar(w)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += RUIMTE; scene.add(m); } if (!s) boomVorm = g;
  });
}
const dorpDelen = dorp.klaar(scene, true, vastMat, 26);
lampjes(gloedPlekken.filter(g => g[1] === 4.6).map(([p]) => ({ p: new V3(p.x, 3.6, p.z), k: '#c9762f' })), scene, .75, 0, .2);
maakSnoeren(snoeren, scene); lampjes(lampLijst, scene, .15); station.lampen = lampjes(station.lampLijst, scene, .15); station.lampen.frustumCulled = true; station.lampen.geometry.computeBoundingSphere();

await adem(14);
/* ---------- Houdingen: heupen, knieën, schouders, ellebogen en hoofd ---------- */
// Eén herbruikbaar houdingsobject. Hoeken in radialen, negatief = naar voren
const H = {};
function rust() {
  H.x = H.z = H.y = H.ry = H.lx = H.lz = 0; H.hx = H.hy = H.hz = 0; H.romp = 0; H.buk = 0; H.zij = 0; // zij = romp opzij, buk = buigen vanuit de heupen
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
// Maten van een volwassene (schaal 1 = 1,75 m). Elk lichaamsdeel is één InstancedMesh voor iedereen die het draagt.
const STOKKL = { value: ['#ffa62e', '#3fa9ff', '#ff4668', '#42dd92', '#b56bff', '#ffe03a'].map(k => new THREE.Color(k)) }; // de kleuren van de lichtstaafjes
const gezin = [], mensen = [], figuur = {}, DIJ = .4, SCHEEN = .38, ARM1 = .28, ARM2 = .25, SCHOUDER = 1.335, NEK = 1.45, HEUP = DIJ + SCHEEN + .08, KRING = 4.6; // KRING = straal van de wandeling rond de boom: net achter de camera van de marktwandeling, zodat niemand vlak voor de lens loopt
const alleMensen = []; // alle InstancedMeshes, om ze in één keer bij te werken
const kermisVolk = [], kermisMeshes = []; // wie op de kermis is, heeft eigen meshes: buiten beeld kosten ze niets
const koorVolk = [], koorDelen = []; // het kerstkoor: kleren uit dezelfde kast, de rest maakt koor.js zelf
{
  let zaad = 4711; const r1 = (a = 1, b) => { zaad = (zaad * 16807) % 2147483647; const u = zaad / 2147483647; return b === undefined ? u * a : a + u * (b - a); }, kies1 = l => l[Math.floor(r1(l.length))];
  const JASSEN = ['#8f2430', '#27496d', '#2f5d46', '#6b3f5c', '#a8692a', '#33364f', '#7c4a35', '#4f5a63', '#b98a4a', '#1f2a38', '#8a8f78', '#a33b4a'], BROEKEN = ['#2b3046', '#3a3a3f', '#4a3c30', '#26324a', '#565b63', '#35302c'], HAREN = ['#2a1b14', '#4a2f1d', '#7a4d2a', '#b98546', '#d9b36c', '#8c3b1e', '#8f8f92', '#d8d6d2', '#1a1618'], HUIDEN = ['#f1c7a8', '#e9b592', '#f5d3b8', '#f0bf9d', '#f1c7a8', '#d99f78', '#b87a52', '#8a5636', '#e9b592'], WOL = ['#f2efe8', '#c22b3c', '#e0a63c', '#3f8f86', '#d98a9a', '#39507a', '#6d7f5a', '#5a2d3c'], LEER = ['#2a2220', '#4a3021', '#1d1d22', '#6b4a32'];
  const feestNr = { kind: 0, groot: 0 }; let buitenRij = 0; // reizigers van het station tellen niet mee in de nummering, zo houdt iedereen zijn eigen loopje en kleren
  const zet = o => {
    const kind = o.soort === 'kind' || o.kind, vrouw = o.vrouw ?? r1() < .5, grijs = !kind && r1() < .24;
    const m = { s: kind ? r1(.6, .7) : vrouw ? r1(.9, .97) : r1(.96, 1.03), f: r1(20), stijl: mensen.length - buitenRij, actie: null, vrouw, kop: kind ? 1.26 : 1, dik: 1, zool: .08, huid: kies1(HUIDEN), haar: grijs ? kies1(['#8f8f92', '#d8d6d2']) : HAREN[Math.floor(r1(6))], jas: kies1(JASSEN), broek: kies1(BROEKEN), schoen: kies1(LEER), want: kies1([...LEER, ...WOL]), wol: kies1(WOL), wol2: kies1(WOL),
      romp: vrouw && !kind && r1() < .6 ? 'mantel' : !vrouw && !kind && r1() < .25 ? 'mantel' : 'jas', kapsel: vrouw ? kies1(['lang', 'lang', 'knot', 'staart', 'kort']) : 'kort', hoed: kies1(vrouw ? ['muts', 'baret', 'oor', 'muts', null] : ['muts', 'muts', 'baret', null, 'oor']), sjaal: r1() < .72, ding: [null, null], ...o };
    if (m.soort !== 'schaats') { // kerstspulletjes: om en om verdeeld, zodat het een bonte mix blijft en niet iedereen hetzelfde draagt
      const n = feestNr[kind ? 'kind' : 'groot']++; m.sjaal = kind ? n % 3 !== 1 : m.sjaal;
      m.hoed = m.soort === 'rijdt' ? m.hoed : m.soort === 'verkoop' ? (n % 3 ? 'kerstmuts' : 'muts') : kind ? ['gewei', 'kerstmuts', 'ster', 'elfmuts', 'kerstmuts', 'gewei'][n % 6] : [, 'kerstmuts', , 'gewei', , 'kerstmuts', , , 'ster', , 'kerstmuts'][n % 11] || m.hoed;
      if (m.soort === 'rijdt') { if (m.romp === 'trui') m.sjaal = false; } else if (m.romp !== 'schort' && (kind ? n % 2 === 0 : n % 6 === 2)) { m.romp = 'trui'; m.jas = ['#a81f2e', '#1f5a41', '#24476e', '#b3283a'][n % 4]; m.sjaal = false; }
      m.streep = m.sjaal && n % 5 < 3; if (m.streep) m.wol = n % 2 ? '#1f6b46' : '#b81f30'; if (n % 5 < 3) m.want = ['#b81f30', '#f2efe8', '#1f6b46'][n % 3];
      m.lampjes = m.romp !== 'schort' && n % 7 === (kind ? 0 : 4); m.broche = !m.lampjes && m.romp !== 'trui' && m.romp !== 'schort' && n % 4 === 1;
      m.mutskleur = m.hoed === 'elfmuts' ? '#1f6b46' : n % 9 === 5 ? '#1f6b46' : '#b8182b';
      if (!m.ding[0] && !m.ding[1] && m.soort !== 'rijdt' && m.soort !== 'ouder') { if (kind) m.ding = [null, ['lampion', 'zuurstok', 'lolly', 'lampion'][n % 4]]; else if (m.soort === 'loopt' && n % 2 || m.soort === 'praat' && n % 3 === 0) m.ding = [null, 'zuurstok']; }
    }
    if (m.kapsel === 'knot' && /muts/.test(m.hoed || '') && m.soort !== 'schaats') m.kapsel = 'lang'; mensen.push(m); return m;
  };
  // markt: r = afstand tot de boom, e = opzij langs de kraam
  const bij = (h, r, e, draai, o) => zet({ x: Math.sin(h) * r + Math.cos(h) * e, z: Math.cos(h) * r - Math.sin(h) * e, ry: h + draai, ...o });
  [52, 88, 124, -52, -88, -124].forEach((g, i) => {
    const h = g * Math.PI / 180;
    bij(h, 7.66, -.8, .14, { soort: 'koopt', doet: i % 3, s: .95 + i * .008 }); bij(h, 7.66, .8, -.14, { soort: 'koopt', doet: (i + 1) % 3, s: .93 + i * .01, ding: i % 2 ? ['tas', null] : [null, null] });
    { // man of vrouw volgens de stem van het kraam. De toevalsreeks loopt door alsof er niets veranderde, zo blijft iedereen anders wie hij was
      const o = { soort: 'verkoop', romp: 'schort', s: .97, sjaal: true, hoed: i % 3 === 2 ? 'baret' : 'muts' }, f0 = { ...feestNr }; bij(h, 9.72, i % 2 ? .18 : -.18, Math.PI, o); const z1 = zaad, f1 = { ...feestNr }, n = mensen.length - 1; mensen.pop(); Object.assign(feestNr, f0);
      bij(h, 9.72, i % 2 ? .18 : -.18, Math.PI, { ...o, vrouw: g === 52 || g === -88, kraam: { 52: 'kerstbal', 88: 'gluhwein', 124: 'wafelsM', '-52': 'braadworst', '-88': 'zuurstok', '-124': 'handgemaakt' }[g] }); if (mensen.length - 1 !== n) throw new Error('verkoper'); zaad = z1; Object.assign(feestNr, f1);
    }
    const t = [34, 70, 106, -34, -70, -106][i] * Math.PI / 180, R = 7.45; // wie niets koopt, staat tussen twee kramen bij de statafels: zo kijk je altijd vrij in het kraam
    if (i % 2 === 0) { bij(t, R, -.42, Math.PI / 2 - .25, { soort: 'praat', ding: [i ? 'mok' : null, null] }); bij(t, R, .42, -Math.PI / 2 + .25, { soort: 'praat', f: 3 + i }); }
    else if (i === 1) { bij(t, R, -.3, .1, { soort: 'drink' }); bij(t, R, .4, 0, { soort: 'kind' }); }
    else if (i === 3) { bij(t, R, .1, .15, { soort: 'koud' }); }
    else { bij(t, R, .3, -.2, { soort: 'kijk' }); bij(t, R, -.4, .1, { soort: 'kind' }); }
  });
  // wandelaars rond de boom: ze delen één groepshoek, dus niemand loopt iemand omver
  [[['m', -.25, 1], ['v', .25, 0]], [['v', -.24, 1], ['k', .26, 0]], [['m', 0, 0, ['tas', 'tas']]], [['v', -.25, 1], ['m', .25, 0]], [['v', 0, 0, ['cadeau', null]]]].forEach((u, n) => u.forEach(([w, e, hand, ding]) => zet({ soort: 'kuiert', eenheid: n, e, hand: u.length > 1 ? hand : -1, arm: u.length > 1 && u[1][0] !== 'k', vrouw: w === 'v' || w === 'k' && n % 2 > 0, kind: w === 'k', x: 0, z: 0, ry: 0, ...(w === 'k' ? { s: .66 } : { s: w === 'v' ? .94 : 1.01 }), ...(ding ? { ding } : {}), ...(n === 3 ? { haar: '#d8d6d2' } : {}) })));
  // kunstschaatsers: vier solisten en twee koppels op een kring, één koppel in het midden
  let nrS = 0; const UITERLIJK = [['#f5d3b8', '#4a2f1d'], ['#8a5636', '#1a1618'], ['#b87a52', '#1a1618'], ['#f0bf9d', '#7a4d2a'], ['#f1c7a8', '#8c3b1e'], ['#e9b592', '#2a1b14'], ['#f1c7a8', '#b98546'], ['#d99f78', '#1a1618'], ['#e9b592', '#4a2f1d'], ['#f5d3b8', '#d9b36c']].map(([huid, haar]) => ({ huid, haar }));
  const rijder = (vrouw, kleur, o) => zet({ soort: 'schaats', vrouw, romp: vrouw ? 'jurk' : 'pak', jas: kleur, broek: vrouw ? null : '#1b1d28', schoen: vrouw ? '#f4f2ee' : '#17171c', schaats: true, hoed: null, sjaal: false, dik: .8, zool: .135, want: null, s: vrouw ? .93 : 1.03, x: 0, z: 0, ry: 0, ...UITERLIJK[nrS++ % 10], ...o, kapsel: vrouw ? o.kapsel || 'knot' : 'kort' });
  // kerstkostuums: fluweel met wit bont, elk koppel in dezelfde kleur
  const ROODF = '#b3142a', GROENF = '#12573a', WITF = '#efe9e4', hoofdtooi = h => ({ hoed: h === 'kerstmuts' ? h : null, tooi: h === 'hulst' || h === 'strik' ? h : null, mutskleur: ROODF });
  [['s', 1, ROODF, 'knot', 'kerstmuts'], ['p', ROODF, 'kerstmuts', 'hulst'], ['s', 0, GROENF, 'kort', 'kerstmuts'], ['s', 1, GROENF, 'staart', 'strik'], ['p', GROENF, null, 'kerstmuts'], ['s', 1, WITF, 'staart', 'hulst']].forEach(([w, a, b, c, d], j) => { if (w === 's') rijder(!!a, b, { plek: j, solo: [0, 0, 1, 2, 0, 3][j], kapsel: c, ...hoofdtooi(d) }); else { rijder(false, a, { plek: j, paar: 0, ...hoofdtooi(b) }); rijder(true, a, { plek: j, paar: 1, ...hoofdtooi(c) }); } });
  rijder(false, WITF, { plek: 6, paar: 0, ...hoofdtooi('kerstmuts') }); rijder(true, WITF, { plek: 6, paar: 1, kapsel: 'knot', ...hoofdtooi('strik') });
  [[-.3, 13, -.3, 30], [1.15, 30, 1.15, 12.5], [.42, 28.5, .45, 14], [-5.8, -10.6, -1.6, -13.6], [6.9, 28.2, 6.1, 33.4], [-4.1, 34.6, 2.6, 34.7], [-13, 12, -8.5, 8], [4.6, 31.2, 4.3, 24.6], [-6.4, 26.2, -5.9, 32.4]].forEach(([x1, z1, x2, z2], i) => zet({ soort: 'loopt', kind: i === 2, x1, z1, x2, z2, L: Math.hypot(x2 - x1, z2 - z1), kop0: Math.atan2(x2 - x1, z2 - z1), v: i === 2 ? 1.25 : r1(.8, 1.1), pauze: r1(2.5, 5), ding: i === 1 ? ['tas', 'tas'] : i === 4 ? [null, 'tas'] : [null, null] }));
// draaimolen: zes kinderen te paard, hun ouders staan errond
  const ruiter = {}; [[0, true, 'trui', 'kerstmuts'], [1, false, 'jas', 'muts'], [3, true, 'jas', 'gewei'], [4, false, 'trui', 'elfmuts'], [5, true, 'jas', 'ster'], [7, false, 'jas', 'kerstmuts']].forEach(([paard, vrouw, romp, hoed], n) => { ruiter[paard] = zet({ soort: 'rijdt', kind: true, paard, vrouw, romp, hoed, s: .69, x: 0, z: 0, ry: 0, jas: ['#b3283a', '#2f5d8c', '#d0752e', '#1f5a41', '#8a4b9a', '#c23a4e'][n], huid: HUIDEN[(n * 4 + 1) % 9], haar: HAREN[(n * 2 + 1) % 6], zit: true, py: 2, mutskleur: hoed === 'elfmuts' ? '#1f6b46' : '#b8182b' }); });
  [[233, 6.1, true, 0], [197, 5.95, false, 1, { s: 1.0 }], [203.2, 5.95, true, 1, { s: .92 }], [166, 6.05, false, 3, { tel: 'kind' }], [131, 6.25, true, 4, { buggy: true }], [53, 6.1, true, 5, { haar: '#d8d6d2', s: .9 }], [59.2, 6.1, false, 5, { haar: '#8f8f92', s: .97 }], [19, 6.1, false, 7, { ding: ['tas', null] }], [338, 5.85, true, 7, { s: .93 }]].forEach(([g, r, vrouw, kindNr, o]) => { const h = g * Math.PI / 180; zet({ soort: 'ouder', vrouw, volgt: ruiter[kindNr], hoek: h, x: CAROUSEL.x + Math.sin(h) * r, z: CAROUSEL.z + Math.cos(h) * r, ry: h + Math.PI, ding: [null, null], ...o }); });
  zet({ soort: 'kind', x: CAROUSEL.x + Math.sin(5.785) * 5.75, z: CAROUSEL.z + Math.cos(5.785) * 5.75, ry: 5.785 + Math.PI, s: .6, wacht: true }); // te klein, die mag straks
  // fotografen: bij de vijver, het podium, de slee en de sneeuwman, en een koppel dat een selfie neemt met de boom achter zich
  const sta = (soort, x, z, naar, o) => zet({ soort, x, z, ry: Math.atan2(naar[0] - x, naar[1] - z), ding: [null, null], ...o }), rondV = (g, d) => [VIJVER.x + Math.sin(g * Math.PI / 180) * d, VIJVER.z + Math.cos(g * Math.PI / 180) * d];
  const samen = (a, b) => { a.partner = b; b.partner = a; }, V1 = rondV(236, 8.75), V2 = rondV(242.4, 8.75), KM = Math.sin(.5), KC = Math.cos(.5), bijMan = (opzij, voor) => [6.2 + KC * opzij + KM * voor, 17.6 - KM * opzij + KC * voor];
  samen(sta('foto', ...V1, [VIJVER.x, VIJVER.z], { vrouw: false, tel: 'vijver' }), sta('foto', ...V2, [VIJVER.x, VIJVER.z], { vrouw: true }));
  sta('foto', -6.8, 22.35, [-6.3, 17.1], { vrouw: true, tel: 'podium' }); sta('foto', -20.4, 42.3, [-13, 41], { vrouw: false, tel: 'slee', hoog: .27 });
  samen(sta('selfie', -3.32, 9.75, [-5.4, 16], { vrouw: false, s: 1, tel: 'selfie' }), sta('selfie', -2.9, 9.89, [-5.6, 15.4], { vrouw: true, s: .94 }));
  { const p = bijMan(.1, 3.9), k1 = bijMan(1.3, .75), k2 = bijMan(-1.3, .75); sta('foto', ...p, [6.2, 17.6], { vrouw: true, tel: 'kinderen' }); for (const [i, k] of [k1, k2].entries()) sta('poseert', ...k, p, { kind: true, s: [.68, .61][i], vrouw: !i, nr: i }); }
  mensen[27].soort = 'foto'; mensen[27].ry = Math.atan2(-mensen[27].x, -mensen[27].z); mensen[47].pauze = 7.5; for (const [n, t] of [[27, 'boom'], [19, 'kraam'], [14, 'toont'], [47, 'poort']]) { const m = mensen[n]; m.tel = t; m.ding = [null, null]; } samen(mensen[14], mensen[13]);
  for (const n of [1, 5, 11, 18, 20, 23, 24]) if (!mensen[n].ding[0] && !mensen[n].ding[1]) mensen[n].tel = 'show'; // halen hun toestel boven tijdens de kerstshow
  { const O = mensen.filter(m => m.soort === 'ouder'); for (const a of O) a.koppel = O.find(b => b !== a && b.volgt === a.volgt && Math.hypot(a.x - b.x, a.z - b.z) < 1); O[8].klein = mensen.find(m => m.wacht); O[8].klein.ouder = O[8]; }
  { const z = zaad, n = { ...feestNr }; for (const o of REIZIGERS) Object.assign(zet({ soort: 'perron', x: 0, z: 0, ry: 0, ...o }), o, { stijl: 400 + buitenRij++ }); zaad = z; Object.assign(feestNr, n); }
  { // kinderwagen bij de mama aan de achterkant
    const m = mensen.find(p => p.buggy), g = new THREE.Group(), b = new Bouw(), D = '#27496d', Z = '#2a2c33', rond = Math.PI / 2;
    for (const q of [-1, 1]) { for (const z of [.5, 1.02]) { b.geo(new THREE.TorusGeometry(.105, .018, 6, 16), Z, q * .22, .12, z, { ry: rond }); b.bol(.03, q * .22, .12, z, '#c9ced6'); } b.geo(new THREE.CylinderGeometry(.013, .013, 1.02, 6), '#c9ced6', q * .2, .57, .7, { rx: -.66 }); b.geo(new THREE.CylinderGeometry(.013, .013, .62, 6), '#c9ced6', q * .2, .32, .76, { rx: .85 }); }
    b.geo(new THREE.CylinderGeometry(.018, .018, .43, 7), Z, 0, .985, .385, { rz: rond }); b.geo(new THREE.CylinderGeometry(.01, .01, .44, 6), '#c9ced6', 0, .12, 1.02, { rz: rond }); b.geo(new THREE.CylinderGeometry(.01, .01, .44, 6), '#c9ced6', 0, .12, .5, { rz: rond });
    b.geo(new RoundedBoxGeometry(.36, .2, .62, 2, .08), D, 0, .54, .8); b.geo(new THREE.SphereGeometry(.2, 14, 8, 0, TAU, 0, rond), D, 0, .6, .64, { schaal: [.95, 1.25, .95], rx: -.35 }); b.geo(new THREE.TorusGeometry(.185, .014, 5, 16, Math.PI), '#f7f4f0', 0, .62, .72, { rx: .5 });
    b.geo(new RoundedBoxGeometry(.31, .1, .42, 2, .045), '#b3202f', 0, .665, .9); b.geo(new THREE.BoxGeometry(.315, .02, .03), '#f7f4f0', 0, .72, .78); b.bol(.075, 0, .73, .68, '#f1c7a8'); b.geo(new THREE.SphereGeometry(.082, 10, 5, 0, TAU, 0, 1.4), '#b8182b', 0, .745, .665, { rx: -.5 }); b.bol(.025, 0, .82, .62, '#f7f4f0');
    b.klaar(g, true, popMat); g.position.set(m.x, .04, m.z); g.rotation.y = m.ry; scene.add(g);
  }

  { // het volk van de kermis: uit dezelfde kleerkast, maar in een eigen lijst. De toevalsreeks gaat nadien verder waar ze was, zo verandert er niemand anders
    const z0 = zaad, n0 = mensen.length, f0 = { ...feestNr }; KERMISVOLK.forEach((o, i) => { const m = zet({ soort: 'kermis', x: 0, z: 0, ry: 0, ...o }); Object.assign(m, o, { ding: o.ding || [null, null], stijl: 200 + i }); if (m.kapsel === 'knot') m.kapsel = 'lang'; });
    kermisVolk.push(...mensen.splice(n0)); zaad = z0; Object.assign(feestNr, f0);
    KOORVOLK.forEach((o, i) => { Object.assign(zet({ soort: 'koor', ...o }), o, { ding: [null, null], stijl: 500 + i }); }); koorVolk.push(...mensen.splice(n0)); zaad = z0; Object.assign(feestNr, f0); // het koor op dezelfde manier
  }
  // negen families die op de foto willen met de kerstman en de kerstvrouw: [vrouw, kind, uiterlijk]
  [[[1, 0, { jas: '#2f6f73', kapsel: 'lang', haar: '#4a2f1d' }], [1, 1, { s: .64, jas: '#c8324a', haar: '#4a2f1d', kapsel: 'staart', hoed: 'kerstmuts' }]],
    [[0, 0, { jas: '#27496d', haar: '#7a4d2a' }], [0, 1, { s: .69, jas: '#d08a2e', haar: '#7a4d2a', hoed: 'elfmuts' }], [1, 0, { jas: '#8f2430', haar: '#b98546', kapsel: 'staart' }]],
    [[0, 0, { jas: '#4f5a63', haar: '#d8d6d2', s: .97 }], [1, 0, { jas: '#6b3f5c', haar: '#e4e1dc', kapsel: 'knot', s: .9 }]],
    [[1, 1, { s: .6, jas: '#2f8f63', haar: '#1a1618', kapsel: 'lang', huid: '#8a5636', hoed: 'gewei' }], [0, 1, { s: .7, jas: '#2f6fb0', haar: '#1a1618', huid: '#8a5636', hoed: 'kerstmuts' }], [0, 0, { jas: '#7c4a35', haar: '#1a1618', huid: '#8a5636' }]],
    [[0, 1, { s: .66, jas: '#a33b4a', haar: '#d9b36c', hoed: 'muts' }], [1, 1, { s: .61, jas: '#b8478f', haar: '#d9b36c', kapsel: 'staart', hoed: 'ster' }], [1, 0, { jas: '#2f5d46', haar: '#d9b36c', kapsel: 'lang' }]],
    [[1, 0, { jas: '#b98a4a', haar: '#8c3b1e', kapsel: 'staart' }], [0, 0, { jas: '#33364f', haar: '#2a1b14' }]],
    [[0, 0, { jas: '#1f5a41', haar: '#b98546' }], [1, 1, { s: .63, jas: '#e0a63c', haar: '#b98546', kapsel: 'lang', hoed: 'ster' }], [1, 0, { jas: '#3f5f8f', haar: '#4a2f1d', kapsel: 'lang' }]],
    [[1, 1, { s: .68, jas: '#5b56b8', haar: '#2a1b14', kapsel: 'staart', huid: '#d99f78', hoed: 'kerstmuts' }], [1, 1, { s: .6, jas: '#d4283a', haar: '#2a1b14', kapsel: 'lang', huid: '#d99f78', hoed: 'gewei' }], [1, 0, { jas: '#8a4b9a', haar: '#1a1618', kapsel: 'lang', huid: '#d99f78' }]],
    [[0, 0, { jas: '#6b4a30', haar: '#8f8f92', s: .98 }], [0, 1, { s: .67, jas: '#2f8f92', haar: '#8c3b1e', hoed: 'elfmuts' }]]
  ].forEach((F, n) => F.forEach(([v, k, o], j) => { const m = zet({ soort: 'rij', familie: n, nr: j, vrouw: !!v, kind: !!k, x: 0, z: 0, ry: 0, ...o }); Object.assign(m, o); m.ding = [null, null]; if (m.kapsel === 'knot') m.hoed = null; m.schuil = 1; }));
  // bij de kerstpost: een meisje schrijft aan het tafeltje terwijl mama kijkt, en kinderen en grote mensen komen om beurten hun brief posten
  [[-1, 1, 1, { s: .69, jas: '#c8324a', haar: '#b98546', kapsel: 'staart', hoed: 'kerstmuts' }], [-2, 1, 0, { jas: '#2f5d46', haar: '#b98546', kapsel: 'lang' }],
    [0, 0, 1, { s: .66, jas: '#2f6fb0', haar: '#b98546', hoed: 'elfmuts' }], [1, 1, 1, { s: .64, jas: '#e0a63c', haar: '#4a2f1d', kapsel: 'lang', hoed: 'ster' }], [1, 0, 0, { jas: '#4f5a63', haar: '#d8d6d2', s: .97 }], [2, 1, 0, { jas: '#8a4b9a', haar: '#8c3b1e', kapsel: 'lang' }],
    [3, 0, 1, { s: .7, jas: '#b3283a', haar: '#1a1618', huid: '#8a5636', hoed: 'kerstmuts' }], [3, 0, 0, { jas: '#27496d', haar: '#1a1618', huid: '#8a5636' }], [4, 1, 1, { s: .61, jas: '#2f8f92', haar: '#d9b36c', kapsel: 'staart', hoed: 'gewei' }]
  ].forEach(([bezoek, v, k, o]) => { const eerste = !mensen.some(q => q.soort === 'post' && q.bezoek === bezoek), m = zet({ soort: 'post', bezoek, eerste, vrouw: !!v, kind: !!k, x: 0, z: 0, ry: 0, ...o }); Object.assign(m, o); m.schuil = 1; m.ding = bezoek >= 0 && eerste ? ['envelop', null] : [null, null]; });
  // luisteraars bij het kerstverhaal: achteraan in elke reeks, zodat ze niets kosten zolang er niet verteld wordt
  for (let n = 0; n < 19; n++) zet({ soort: 'luistert', groep: 1, kind: n < 13, vrouw: [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0][n] > 0, x: 0, z: 0, ry: 0, haar: ['#6b3a1f', '#c08a3e', '#2b1c16', '#a8552a', '#4a2f1d', '#7a4d2a', '#1f1613', '#b0702f'][n % 8] }).ding = [null, null];
  // spelers in de verhalen: mevrouw met de sjaal, bakker, oma Roos, buren en vijf kinderen
  [[1, 0, { s: .94, jas: '#2f8f92', haar: '#b9803f', kapsel: 'dame', dame: true, hoed: null, sjaal: false, huid: '#fbdcc6' }], [0, 0, { romp: 'schort', jas: '#f0e6d6', haar: '#4a2f1d', hoed: null, sjaal: true, dik: 1.12 }], [1, 0, { s: .9, jas: '#7a4a86', haar: '#e4e1dc', kapsel: 'dame', dame: true, oma: true, hoed: null, sjaal: true, wol: '#d98a9a', huid: '#f6cdb4' }], [1, 0, {}], [0, 0, {}], [1, 0, {}],
    [1, 1, { s: .68, jas: '#c8324a', haar: '#b98546', kapsel: 'staart', hoed: null, sjaal: true, huid: '#f5d3b8' }], [0, 1, { s: .7, jas: '#2f6fb0', haar: '#7a4d2a', hoed: null, sjaal: true, huid: '#f1c7a8' }], [1, 1, { s: .62, jas: '#e0a63c', haar: '#1a1618', kapsel: 'lang', huid: '#8a5636' }], [0, 1, { s: .65, jas: '#2f8f63', haar: '#8c3b1e' }], [1, 1, { s: .6, jas: '#b8478f', haar: '#d9b36c', kapsel: 'lang' }], [0, 0, {}]].forEach(([v, kind, o], n) => {
    const m = zet({ soort: 'luistert', groep: 2, kind: !!kind, vrouw: !!v, x: 0, z: 0, ry: 0, ...o }); Object.assign(m, o); m.ding = [null, null]; if (o.jas) { m.romp = o.romp || (n === 2 ? 'mantel' : 'jas'); m.lampjes = m.broche = m.streep = false; if (n === 6) { m.hoed = 'oor'; m.wol2 = '#f2efe8'; } if (n === 7) { m.hoed = 'muts'; m.wol2 = '#e0a63c'; } }
  });
  { const z = zaad, n = { ...feestNr }; // het gezin uit de film: papa, mama, dochter en zoon. Verborgen zolang er geen plek is
    [[0, 0, { s: 1.0, jas: '#27496d', broek: '#2b3046', haar: '#4a2f1d', hoed: 'muts', wol: '#e0a63c', wol2: '#e0a63c', sjaal: true, huid: '#f1c7a8', romp: 'jas', kapsel: 'kort' }], [1, 0, { s: .93, jas: '#d9b88a', haar: '#7a4d2a', kapsel: 'lang', hoed: 'baret', wol: '#a81f2e', wol2: '#a81f2e', sjaal: true, huid: '#f5d3b8', romp: 'mantel' }],
      [1, 1, { s: .68, jas: '#d0243c', haar: '#d9b36c', kapsel: 'staart', hoed: 'muts', wol: '#f2efe8', wol2: '#f2efe8', sjaal: true, huid: '#f5d3b8', romp: 'jas' }], [0, 1, { s: .6, jas: '#2f8f63', haar: '#4a2f1d', hoed: 'muts', wol: '#e0a63c', wol2: '#e0a63c', sjaal: true, huid: '#f1c7a8', romp: 'jas' }]].forEach(([v, k, o], i) => {
      const m = zet({ soort: 'gezin', vrouw: !!v, kind: !!k, x: 0, z: 0, ry: 0, ...o }); Object.assign(m, o, { schuil: 1, nr: i, stijl: 700 + i, ding: [null, null], lampjes: false, broche: false, streep: false }); gezin.push(m); });
    for (const g of gezin.slice(0, 4)) { const m = zet({ soort: 'gezin', vrouw: g.vrouw, kind: g.kind, x: 0, z: 0, ry: 0 }); for (const n of ['s', 'jas', 'broek', 'haar', 'kapsel', 'hoed', 'wol', 'wol2', 'sjaal', 'huid', 'romp', 'mutskleur']) m[n] = g[n]; Object.assign(m, { schaats: true, schuil: 1, stijl: g.stijl + 10, ding: [null, null], lampjes: false, broche: false, streep: false }); gezin.push(m); } /* hetzelfde gezin, met schaatsen aan */ zaad = z; Object.assign(feestNr, n); }

  // ---- lichaamsdelen
  // Eén mesh per kledingstuk: b.eigen(...) tekent bont, goud en strepen die niet meekleuren met de drager
  const figMat = figuur.stof = popMat.clone(); figMat.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 spil;').replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(spil.z>.5) vColor.rgb=color.rgb;\n#endif'); q.uniforms.uKrans = drukte.krans; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uKrans;').replace('#include <opaque_fragment>', 'outgoingLight+=uKrans*(diffuseColor.rgb*.6+.04);\n#include <opaque_fragment>'); };
  const lathe = (b, p, k, diep = .7, o = {}) => b.geo(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 14), k, 0, 0, o.z || 0, { schaal: [1, 1, diep] });
  const maak = (naam, leden, n, fn, kleur, plek, stof = figMat) => { // n = stuks per persoon
    if (!leden.length && !leden.kermis?.length && !leden.koor?.length) return; const b = new Bouw(); b.bol = (r, x, y, z, k, o = {}) => { const n = r < .018 ? 4 : r < .036 ? 6 : r < .07 ? 7 : 11; b.geo(new THREE.SphereGeometry(r, n, Math.max(4, Math.round(n * .7))), k, x, y, z, o); }; b.eigen = f => { b.spil = [0, 0, 1]; f(); b.spil = [0, 0, 0]; }; fn(b); const vormen = mergeGeometries(b.vast), c = new THREE.Color(); if (leden.koor?.length && plek !== 'opGsm') koorDelen.push({ naam, vormen, leden: leden.koor, n, kleur, plek });
    for (const L of [leden.filter(p => !p.groep), leden.filter(p => p.groep), leden.kermis || []]) { if (!L.length) continue; const K_ = L === leden.kermis; const m = new THREE.InstancedMesh(vormen, stof, L.length * n); m.deel = naam; if (!K_) figuur[naam] ||= m; m.frustumCulled = false; m.receiveShadow = true; m.publiek = !!L[0].groep; scene.add(m); (K_ ? kermisMeshes : alleMensen).push(m); // dorp en publiek apart, zo valt een van de twee weg als er niemand van in beeld is
      L.forEach((p, i) => { (p[plek] ||= []).push([m, i * n]); if (kleur) for (let k = 0; k < n; k++) m.setColorAt(i * n + k, c.set(kleur(p, k))); }); }
  };
  const wie = f => Object.assign(mensen.filter(f), { kermis: kermisVolk.filter(f), koor: koorVolk.filter(f) }), iedereen = wie(() => true);
  const kraagEnKnopen = (b, onder, straal) => { b.geo(new THREE.TorusGeometry(.078, .034, 5, 11), '#dcdcdc', 0, 1.425, .004, { rx: Math.PI / 2 - .12 }); b.doos(.016, 1.36 - onder, .012, 0, onder, straal, '#8c8c8c'); for (let y = onder + .07; y < 1.34; y += .115) b.bol(.013, .028, y, straal + .006, '#4c4c4c'); for (const q of [-1, 1]) { b.bol(.074, q * .134, 1.35, 0, '#fff', { schaal: [1.35, .95, .95] }); b.doos(.075, .016, .012, q * .1, .93, straal * .93, '#a8a8a8', { ry: q * .45 }); } };
  maak('jas', wie(p => p.romp === 'jas'), 1, b => { lathe(b, [[.0, .8], [.205, .8], [.215, .86], [.2, 1.0], [.198, 1.12], [.212, 1.24], [.2, 1.34], [.14, 1.41], [.07, 1.45]], '#fff', .72); lathe(b, [[.208, .795], [.224, .8], [.224, .845], [.212, .855]], '#bdbdbd', .73); kraagEnKnopen(b, .83, .15); }, p => p.jas, 'opRomp');
  maak('mantel', wie(p => p.romp === 'mantel'), 1, b => { lathe(b, [[.0, .5], [.262, .48], [.25, .6], [.212, .85], [.172, 1.03], [.19, 1.2], [.195, 1.33], [.135, 1.41], [.07, 1.45]], '#fff', .74); lathe(b, [[.176, 1.0], [.184, 1.01], [.184, 1.05], [.176, 1.06]], '#777', .78); b.doos(.05, .045, .02, 0, 1.007, .137, '#d9c07a'); kraagEnKnopen(b, 1.07, .138); for (const q of [-1, 1]) b.doos(.012, .46, .01, q * .012, .52, .1635, '#9a9a9a', { rx: -.14 }); }, p => p.jas, 'opRomp');
  const BONTWIT = '#f7f4f0', GOUDKL = '#e3b341', rondom = (b, n, y, r, diep, fn, van = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + van; b.met(Math.sin(a) * r, y, Math.cos(a) * r * diep, Math.atan2(Math.sin(a) * diep, Math.cos(a)), () => fn(i)); } };
  maak('trui', wie(p => p.romp === 'trui'), 1, b => { // kersttrui met sneeuwrand en dennenboom
    lathe(b, [[.0, .8], [.186, .8], [.196, .85], [.184, 1.0], [.186, 1.12], [.2, 1.24], [.186, 1.34], [.12, 1.41], [.062, 1.45]], '#fff', .72); lathe(b, [[.188, .79], [.2, .795], [.2, .85], [.192, .86]], '#c9c9c9', .73); b.geo(new THREE.TorusGeometry(.066, .024, 5, 11), '#d5d5d5', 0, 1.428, .004, { rx: Math.PI / 2 - .12 }); for (const q of [-1, 1]) b.bol(.07, q * .13, 1.35, 0, '#fff', { schaal: [1.35, .95, .95] });
    b.eigen(() => {
      for (const y of [.895, 1.275]) lathe(b, [[y < 1 ? .1935 : .1965, y], [y < 1 ? .1965 : .2, y + .004], [y < 1 ? .1955 : .1985, y + .014], [y < 1 ? .1925 : .1945, y + .018]], BONTWIT, .725);
      rondom(b, 14, .945, .19, .725, () => b.geo(new THREE.BoxGeometry(.024, .024, .006), BONTWIT, 0, 0, 0, { rz: Math.PI / 4 })); rondom(b, 12, 1.248, .199, .725, i => { for (const h of [0, Math.PI / 2]) b.geo(new THREE.BoxGeometry(.026, .006, .006), BONTWIT, 0, 0, 0, { rz: h + .4 }); });
      for (const [y, w] of [[1.03, .085], [1.075, .066], [1.118, .045]]) b.geo(new THREE.ConeGeometry(w, .068, 4, 1), '#f1ead9', 0, y + .03, .134, { ry: Math.PI / 4, schaal: [1, 1, .16] }); b.doos(.018, .03, .01, 0, 1.012, .138, '#c98f3a'); b.geo(new THREE.OctahedronGeometry(.017), GOUDKL, 0, 1.19, .143, { schaal: [1, 1, .5] }); for (const [x, y] of [[-.03, 1.045], [.028, 1.05], [0, 1.085], [-.015, 1.125]]) b.bol(.0085, x, y, .147, '#e8c14a');
    });
  }, p => p.jas, 'opRomp');
  maak('schort', wie(p => p.romp === 'schort'), 1, b => { lathe(b, [[.0, .8], [.205, .8], [.21, .9], [.2, 1.1], [.21, 1.24], [.2, 1.34], [.14, 1.41], [.07, 1.45]], '#fff', .72); kraagEnKnopen(b, 1.2, .15); }, p => p.jas, 'opRomp');
  maak('voorschoot', wie(p => p.romp === 'schort'), 1, b => { b.geo(new THREE.CylinderGeometry(.212, .225, .5, 12, 1, true, -.95, 1.9), '#f3ece0', 0, .84, .012, { schaal: [1, 1, .76] }); b.geo(new THREE.CylinderGeometry(.212, .208, .26, 8, 1, true, -.55, 1.1), '#f3ece0', 0, 1.2, .012, { schaal: [1, 1, .76] }); lathe(b, [[.212, 1.06], [.218, 1.065], [.218, 1.09], [.212, 1.095]], '#b3202f', .76); for (const [y, w] of [[1.115, .062], [1.15, .048], [1.182, .032]]) b.geo(new THREE.ConeGeometry(w, .058, 4), '#1f6b46', 0, y + .025, .172, { ry: Math.PI / 4, schaal: [1, 1, .16] }); b.bol(.012, 0, 1.243, .176, '#e3b341'); for (const x of [-.02, .018]) b.bol(.008, x, 1.14, .182, '#d8263a'); for (let i = -3; i < 4; i++) b.bol(.011, i * .045, .875, .181 - Math.abs(i) * .008, i % 2 ? '#1f6b46' : '#d8263a'); }, null, 'opRomp');
  // sierlijke schaatskledij
  maak('jurk', wie(p => p.romp === 'jurk'), 1, b => { lathe(b, [[.0, .82], [.12, .84], [.142, .91], [.108, 1.06], [.13, 1.2], [.138, 1.28], [.118, 1.36], [.05, 1.41]], '#fff', .74); for (const q of [-1, 1]) { b.bol(.055, q * .048, 1.232, .058, '#fff', { schaal: [1, 1, .72] }); b.bol(.05, q * .135, 1.35, 0, '#fff'); } b.eigen(() => { // bont langs de hals, gouden riem met gesp en pailletten in sneeuwvlokvorm
      b.geo(new THREE.TorusGeometry(.098, .021, 6, 16), BONTWIT, 0, 1.372, .006, { rx: Math.PI / 2 + .2, schaal: [1.16, .92, 1] }); lathe(b, [[.11, 1.032], [.119, 1.036], [.119, 1.068], [.11, 1.074]], GOUDKL, .77); b.geo(new THREE.TorusGeometry(.02, .006, 5, 8), '#fff2c4', 0, 1.052, .094);
      for (let k = 0; k < 3; k++) for (let i = -2; i < 3; i++) { const h = k * Math.PI / 3; b.geo(new THREE.OctahedronGeometry(i ? .0065 : .011), i % 2 ? '#fff6d8' : GOUDKL, Math.cos(h) * i * .021, 1.165 + Math.sin(h) * i * .021, .107 + (Math.sin(h) * i > 0 ? .008 : 0)); }
      for (let i = 0; i < 16; i++) { const a = .8 + i * 2.4, y = 1.1 + (i % 6) * .034; if (Math.cos(a) > .6) continue; b.geo(new THREE.OctahedronGeometry(.0065), '#fff0c0', Math.sin(a) * (.112 + (y - 1.06) * .17), y, Math.cos(a) * (.112 + (y - 1.06) * .17) * .76); }
    }); }, p => p.jas, 'opRomp');
  maak('pak', wie(p => p.romp === 'pak'), 1, b => { lathe(b, [[.0, .82], [.135, .83], [.142, .9], [.135, 1.03], [.165, 1.2], [.178, 1.3], [.15, 1.38], [.06, 1.43]], '#fff', .7); for (const q of [-1, 1]) { b.bol(.066, q * .158, 1.352, 0, '#fff'); } b.geo(new THREE.TorusGeometry(.058, .02, 5, 9), '#e8e8e8', 0, 1.42, .004, { rx: Math.PI / 2 - .1 }); b.eigen(() => { // jasje met bontrand, gouden knopen en riem
      b.geo(new THREE.TorusGeometry(.066, .024, 6, 12), BONTWIT, 0, 1.408, .006, { rx: Math.PI / 2 - .15 }); lathe(b, [[.128, .825], [.151, .828], [.153, .86], [.142, .87]], BONTWIT, .74); b.geo(new THREE.CapsuleGeometry(.014, .2, 2, 6), BONTWIT, 0, 1.265, .118, { rx: -.12 }); b.geo(new THREE.CapsuleGeometry(.014, .12, 2, 6), BONTWIT, 0, 1.08, .105, { rx: -.16 });
      lathe(b, [[.135, .955], [.146, .96], [.146, .995], [.136, 1.0]], '#17171c', .74); b.doos(.05, .042, .012, 0, .956, .103, GOUDKL); for (const q of [-1, 1]) for (const y of [1.08, 1.17, 1.26]) b.bol(.0105, q * .04, y, .1 + (y - 1.08) * .1, GOUDKL);
    }); }, p => p.jas, 'opRomp');
  maak('rok', wie(p => p.romp === 'jurk'), 1, b => { const g = new THREE.LatheGeometry([[.108, .0], [.15, -.035], [.205, -.1], [.262, -.19]].map(([r, y]) => new THREE.Vector2(r, y)), 27), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), d = -p.getY(i) / .19, f = 1 + Math.sin(a * 9) * .09 * d; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); p.setY(i, p.getY(i) + Math.sin(a * 9) * .018 * d); } g.computeVertexNormals(); b.geo(g, '#fff'); const h = g.clone(); h.scale(-1, 1, 1); h.computeVertexNormals(); b.geo(h, '#cfcfcf', 0, -.004, 0, { schaal: [.985, 1, .985] });
    const z = new THREE.TorusGeometry(.262, .02, 5, 54).rotateX(Math.PI / 2), zp = z.attributes.position; for (let i = 0; i < zp.count; i++) { const a = Math.atan2(zp.getX(i), zp.getZ(i)), f = 1 + Math.sin(a * 9) * .09; zp.setXYZ(i, zp.getX(i) * f, zp.getY(i) - .19 + Math.sin(a * 9) * .018, zp.getZ(i) * f); } z.computeVertexNormals(); b.eigen(() => { b.geo(z, BONTWIT); }); }, p => p.jas, 'opRok');
  // hoofd: draaipunt onderaan de hals
  for (const [naam, wie_, nu, nv] of [['hoofd', p => !p.dame && !p.groep, 30, 22], ['hoofdP', p => !p.dame && p.groep, 56, 40]]) maak(naam, wie(wie_), 1, b => { b.cil(.046, .056, .13, 0, -.06, -.004, '#f6ece6', 14); b.geo(gelaatVorm(THREE, nu, nv), '#f0a796', 0, 0, 0, { verloop: gelaatBlos }); for (const q of [-1, 1]) { b.geo(new THREE.SphereGeometry(.027, 12, 9), '#f7dfd5', q * .103, .15, -.006, { schaal: [.45, 1, .7] }); b.geo(new THREE.SphereGeometry(.0165, 10, 7), '#ecc3b4', q * .1115, .15, -.003, { schaal: [.36, 1, .68] }); } }, p => p.huid, 'opKop');
  const oogMat = figMat.clone(); oogMat.onBeforeCompile = q => { figMat.onBeforeCompile(q); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 oogKijk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(color.r<.055) transformed.xy+=oogKijk;'); }; oogMat.customProgramCacheKey = () => 'ogen'; // enkel de irissen schuiven: omhoog kijken met de ogen
  maak('gezicht', wie(p => !p.dame), 1, b => { for (const q of [-1, 1]) { b.bol(.0195, q * .041, .172, .0955, '#f6f3ee', { schaal: [1.1, .72, .6] }); b.bol(.0115, q * .041, .172, .1045, '#3b2b22', { schaal: [1, 1, .55] }); b.geo(new THREE.CapsuleGeometry(.0046, .028, 2, 5), '#4a342a', q * .042, .2, .103, { rz: Math.PI / 2 - q * .16 }); } }, null, 'opKop', oogMat); for (const m of [...alleMensen, ...kermisMeshes]) if (m.material === oogMat) { m.geometry = m.geometry.clone(); m.geometry.setAttribute('oogKijk', new THREE.InstancedBufferAttribute(new Float32Array(m.count * 2), 2)); } for (const p of mensen) p.irisPlek = p.opKop?.find(q => q[0].material === oogMat);
  maak('glimlach', wie(p => !p.groep), 1, b => { b.geo(new THREE.TorusGeometry(.024, .0055, 5, 8, Math.PI), '#a9474c', 0, .1, .1025, { rz: Math.PI, rx: .1 }); }, null, 'opKop');
  const kap = (b, laag) => b.geo(new THREE.SphereGeometry(.127, 22, 12, 0, TAU, 0, laag), '#fff', 0, .172, -.012, { rx: -.42, schaal: [.93, 1.05, 1.02] });
  maak('kort', wie(p => p.kapsel === 'kort'), 1, b => { kap(b, 1.62); b.bol(.045, .025, .262, .05, '#f2f2f2', { schaal: [1.4, .5, .8] }); b.bol(.082, 0, .12, -.05, '#eee', { schaal: [1.08, .9, .8] }); }, p => p.haar, 'opKop');
  maak('lang', wie(p => p.kapsel === 'lang'), 1, b => { kap(b, 1.72); b.geo(new THREE.CapsuleGeometry(.086, .13, 2, 10), '#f0f0f0', 0, .055, -.052, { schaal: [1.12, 1, .62] }); for (const q of [-1, 1]) b.geo(new THREE.CapsuleGeometry(.032, .17, 2, 6), '#fff', q * .092, .075, .012, { rz: q * .1 }); }, p => p.haar, 'opKop');
  maak('knot', wie(p => p.kapsel === 'knot'), 1, b => { kap(b, 1.7); b.bol(.05, 0, .235, -.125, '#ececec'); b.geo(new THREE.TorusGeometry(.036, .01, 5, 9), '#ffffff', 0, .225, -.1, { rx: .5 }); }, p => p.haar, 'opKop');
  maak('staart', wie(p => p.kapsel === 'staart'), 1, b => { kap(b, 1.7); b.bol(.034, 0, .225, -.122, '#ddd'); b.geo(new THREE.CapsuleGeometry(.03, .16, 2, 7), '#fff', 0, .125, -.158, { rx: .22 }); b.geo(new THREE.ConeGeometry(.026, .09, 8), '#fff', 0, .01, -.186, { rx: Math.PI + .22 }); }, p => p.haar, 'opKop');
  maak('muts', wie(p => p.hoed === 'muts'), 1, b => { b.geo(new THREE.SphereGeometry(.14, 24, 10, 0, TAU, 0, Math.PI / 2), '#fff', 0, .2, -.012, { schaal: [.93, 1.08, 1] }); b.geo(new THREE.TorusGeometry(.128, .024, 8, 26), '#dedede', 0, .206, -.01, { rx: Math.PI / 2, schaal: [.95, 1.02, 1.5] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.geo(new THREE.CapsuleGeometry(.006, .09, 2, 5), '#ececec', Math.sin(a) * .115, .28, Math.cos(a) * .125 - .012, { rx: Math.cos(a) * -.62, rz: Math.sin(a) * .62 }); } b.bol(.045, 0, .375, -.014, '#fafafa'); }, p => p.wol2, 'opKop');
  maak('baret', wie(p => p.hoed === 'baret'), 1, b => { b.bol(.15, .022, .268, -.018, '#fff', { schaal: [1.06, .42, 1.02] }); b.geo(new THREE.TorusGeometry(.115, .014, 5, 12), '#aaa', 0, .238, -.014, { rx: Math.PI / 2 - .12 }); b.cil(.006, .009, .03, .03, .325, -.02, '#ddd', 6); }, p => p.wol2, 'opKop');
  maak('oor', wie(p => p.hoed === 'oor'), 1, b => { b.geo(new THREE.TorusGeometry(.13, .011, 5, 12, Math.PI), '#9a9a9a', 0, .172, -.008); for (const q of [-1, 1]) b.bol(.05, q * .115, .155, -.004, '#fff', { schaal: [.62, 1, 1] }); }, p => p.wol2, 'opKop');
  // kerstmuts: kegel die omvalt, met bontrand en pompon
  const punt = (b, hoog, val) => { const g = new THREE.LatheGeometry([[.133, 0], [.134, .055], [.119, .112], [.082, .172], [.045, .225], [.018, .27], [.0, .285]].map(([r, y]) => new THREE.Vector2(r, y * hoog)), 20), p = g.attributes.position; let top = new V3(); for (let i = 0; i < p.count; i++) { const y = p.getY(i), u = Math.max(0, y / hoog - .09) / .195, x = p.getX(i) + u ** 1.5 * val, n = y - u ** 2.2 * .085 * (val ? 1 : 0); p.setXYZ(i, x, n, p.getZ(i) - u * .035); if (y > .28 * hoog) top.set(val, n, -.035); } g.computeVertexNormals(); b.geo(g, '#fff', 0, .205, -.012, { schaal: [.95, 1, 1.03] }); return top; };
  maak('kerstmuts', wie(p => p.hoed === 'kerstmuts'), 1, b => { const t = punt(b, 1, .135); b.eigen(() => { b.geo(new THREE.TorusGeometry(.126, .026, 8, 26), BONTWIT, 0, .21, -.01, { rx: Math.PI / 2 - .06, schaal: [.97, 1.04, 1.25] }); b.bol(.037, t.x + .008, t.y + .2, t.z - .012, BONTWIT); }); }, p => p.mutskleur, 'opKop');
  maak('elfmuts', wie(p => p.hoed === 'elfmuts'), 1, b => { const t = punt(b, 1.25, .03); b.eigen(() => { rondom(b, 9, .205, .13, 1.05, i => b.geo(new THREE.ConeGeometry(.045, .07, 4), i % 2 ? '#c41f33' : BONTWIT, 0, -.004, 0, { rx: Math.PI, schaal: [1, 1, .3] })); b.bol(.022, t.x, t.y + .215, t.z - .01, GOUDKL); }); }, p => p.mutskleur, 'opKop');
  const band = (b, k) => b.geo(new THREE.TorusGeometry(.132, .01, 5, 12, Math.PI), k, 0, .176, -.004), stok = (b, x1, y1, x2, y2, r, k, z = 0) => { const l = Math.hypot(x2 - x1, y2 - y1); b.geo(new THREE.CylinderGeometry(r * .7, r, l, 5), k, (x1 + x2) / 2, (y1 + y2) / 2, z, { rz: -Math.atan2(x2 - x1, y2 - y1) }); };
  maak('gewei', wie(p => p.hoed === 'gewei'), 1, b => { band(b, '#a81f2e'); for (const q of [-1, 1]) { stok(b, q * .07, .285, q * .12, .4, .012, '#7a4a28'); stok(b, q * .12, .395, q * .1, .49, .01, '#8a5732'); stok(b, q * .095, .345, q * .165, .4, .009, '#8a5732'); stok(b, q * .118, .42, q * .175, .475, .008, '#8a5732'); b.geo(new THREE.ConeGeometry(.026, .07, 5), '#8a5732', q * .125, .29, .002, { rz: -q * 1.25, schaal: [1, 1, .5] }); } b.bol(.016, .055, .312, .012, '#e3b341'); b.bol(.016, -.055, .312, .012, '#e3b341'); }, null, 'opKop');
  const sterVorm = (r, d) => { const v = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, l = i % 2 ? r * .45 : r; v[i ? 'lineTo' : 'moveTo'](Math.sin(a) * l, Math.cos(a) * l); } return new THREE.ExtrudeGeometry(v, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
  maak('ster', wie(p => p.hoed === 'ster'), 1, b => { band(b, '#1f6b46'); for (const q of [-1, 1]) { stok(b, q * .055, .295, q * .085, .375, .0045, '#d9d9d9'); b.geo(sterVorm(.046, .014), '#f0c24a', q * .09, .405, 0, { rz: q * -.25 }); } }, null, 'opKop');
  // haartooi van de schaatssters
  maak('hulst', wie(p => p.tooi === 'hulst'), 1, b => { for (const [x, y, h] of [[.075, .262, .5], [.045, .285, 1.5], [.098, .238, -.4]]) b.geo(new THREE.OctahedronGeometry(.034), '#1c6b41', x, y, .045, { rz: h, schaal: [.45, 1, .3] }); for (const [x, y] of [[.07, .272], [.083, .262], [.074, .255]]) b.bol(.0125, x, y, .06, '#e01f38'); }, null, 'opKop');
  maak('strik', wie(p => p.tooi === 'strik'), 1, b => { for (const q of [-1, 1]) { b.geo(new THREE.ConeGeometry(.036, .075, 6), '#c4162d', q * .036, .262, -.13, { rz: q * Math.PI / 2, schaal: [1, 1, .5] }); b.geo(new THREE.BoxGeometry(.02, .1, .006), '#c4162d', q * .022, .205, -.155, { rz: q * .22, rx: .15 }); } b.bol(.017, 0, .262, -.135, '#e3b341'); }, null, 'opKop');
  // Een gebreide sjaal: twee lagen strak om de hals, vooraan overgeslagen, en twee uiteinden die de borst volgen en dan recht naar beneden hangen
  const VOORKANT = [[1.03, .214], [1.1, .217], [1.24, .222], [1.34, .206], [1.41, .15], [1.47, .1]], borst = (x, y) => { let r = VOORKANT[0][1]; for (let i = 1; i < VOORKANT.length; i++) { const [a, ra] = VOORKANT[i - 1], [c, rc] = VOORKANT[i]; if (y >= a) r = ra + (rc - ra) * Math.min(1, (y - a) / (c - a)); } return .76 * Math.sqrt(Math.max(.002, r * r - x * x)); };
  const lap = (b, m, n, dicht, kleur, fn) => { const pt = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) pt.push(...fn(i / m, j / n)); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, c = a + m + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pt, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pt.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); if (dicht) { const N = g.attributes.normal; for (let j = 0; j <= n; j++) { const a = j * (m + 1), c = a + m, v = new V3(N.getX(a) + N.getX(c), N.getY(a) + N.getY(c), N.getZ(a) + N.getZ(c)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(c, v.x, v.y, v.z); } } b.geo(g, kleur); };
  const LUSSEN = [[1.436, .098, .031, .036, .1, 0], [1.474, .087, .027, .031, -.05, .5]], EINDEN = [[.012, .06, 1.045, .0035], [-.012, -.038, 1.115, .001]]; // lus: hoogte, straal, dikte, hoogte van de stof, helling; einde: van x, naar x, tot welke hoogte
  const sjaalLus = (b, [y, r, d, h, hel, van], a0, a1, kleur) => lap(b, 7, Math.max(2, Math.round((a1 - a0) / TAU * 24)), true, kleur, (u, v) => { const a = (a0 + (a1 - a0) * v) + van, q = -u * TAU, w = 1 + .05 * Math.sin(a * 5 + y * 40) , R_ = r + Math.cos(q) * d * w; return [Math.sin(a) * R_ * 1.04, y + Math.sin(q) * h * w - Math.cos(a) * hel * r, Math.cos(a) * R_ + .008]; });
  const sjaalEind = (b, [x0, x1, laag, op], v0, v1, kleur) => lap(b, 7, Math.max(1, Math.round((v1 - v0) * 9)), true, kleur, (u, v) => { // doorsnede: een platte, afgeronde band
    const t = v0 + (v1 - v0) * v, y = 1.425 + (laag - 1.425) * t, x = x0 + (x1 - x0) * (1 - (1 - t) ** 2), q = u * TAU, br = (.026 + .01 * Math.min(1, t * 3)), ex = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** .55 * br, X = x + ex; let z = 0; for (const h of [y, y + .03, y + .07, y + .12]) z = Math.max(z, borst(X, Math.min(1.44, h))); return [X, y, z + op + .008 + (Math.sin(q) > 0 ? .009 : -.004) * Math.min(1, Math.abs(Math.sin(q)) * 1.6)]; });
  const franje = (b, [, x1, laag, op]) => { for (let i = -2; i < 3; i++) { const x = x1 + i * .0145; b.geo(new THREE.CylinderGeometry(.0052, .0036, .034, 5), '#d9d9d9', x, laag - .015, borst(x, laag + .1) + op + .011, { rz: i * .05 }); } };
  const sjaalKnoop = b => b.geo(new THREE.SphereGeometry(1, 12, 8), '#efefef', .002, 1.418, .122, { rx: -.35, rz: .12, schaal: [.04, .034, .026] });
  maak('streepsjaal', wie(p => p.streep), 1, b => { const N = 12, B = 7; const banen = f => { for (const L of LUSSEN) for (let i = 0; i < N; i++) if (f(i)) sjaalLus(b, L, i / N * TAU, (i + 1) / N * TAU, f(0) ? '#fff' : BONTWIT); for (const E of EINDEN) for (let i = 0; i < B; i++) if (f(i)) sjaalEind(b, E, i / B, (i + 1) / B, f(0) ? '#fff' : BONTWIT); }; banen(i => i % 2 === 0); sjaalKnoop(b); for (const E of EINDEN) franje(b, E); b.eigen(() => banen(i => i % 2 === 1)); }, p => p.wol, 'opRomp');
  maak('broche', wie(p => p.broche), 1, b => { b.geo(new THREE.TorusGeometry(.027, .0105, 5, 9), '#1c6b41', .098, 1.265, .146, { ry: .35 }); for (const [x, y] of [[.075, 1.275], [.115, 1.28], [.11, 1.245]]) b.bol(.0075, x, y, .16 - (x - .075) * .25, '#e01f38'); for (const q of [-1, 1]) b.bol(.014, .097 + q * .013, 1.236, .158, '#d01c33', { schaal: [1.2, .7, .5] }); }, null, 'opRomp');
  maak('lichtjes', wie(p => p.lampjes), 1, b => { for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.7, u = Math.cos(a); b.geo(new THREE.OctahedronGeometry(.0155), ['#ff4a4a', '#ffd25a', '#4fe07f', '#5aa8ff', '#ff86d8'][i % 5], Math.sin(a) * .15, 1.36 - Math.max(0, u) * .2, .06 + Math.max(0, u) * .115, { schaal: [.8, 1.25, .8] }); } }, null, 'opRomp', lichtMat);
  maak('sjaal', wie(p => p.sjaal && !p.streep), 1, b => { for (const L of LUSSEN) sjaalLus(b, L, 0, TAU, L[5] ? '#f4f4f4' : '#fff'); sjaalKnoop(b); for (const E of EINDEN) { sjaalEind(b, E, 0, 1, '#fff'); franje(b, E); } }, p => p.wol, 'opRomp');
  // armen, handen, benen en voeten
  const taps = (b, r1a, r2a, l, k) => { b.geo(new THREE.CylinderGeometry(r1a, r2a, l, 8, 1, true), k, 0, -l / 2, 0); b.geo(new THREE.SphereGeometry(r1a, 8, 5), k); b.geo(new THREE.SphereGeometry(r2a * 1.02, 7, 4), k, 0, -l, 0); };
  maak('arm', iedereen, 2, b => taps(b, .066, .054, ARM1, '#fff'), p => p.jas, 'opArm');
  maak('pols', iedereen, 2, b => { taps(b, .053, .046, ARM2 - .02, '#fff'); b.geo(new THREE.TorusGeometry(.044, .012, 5, 8), '#cfcfcf', 0, -ARM2 + .025, 0, { rx: Math.PI / 2 }); }, p => p.jas, 'opPols');
  maak('manchet', wie(p => p.schaats), 2, b => { b.geo(new THREE.TorusGeometry(.049, .0185, 6, 10), BONTWIT, 0, -ARM2 + .035, 0, { rx: Math.PI / 2, schaal: [1, 1, 1.25] }); }, null, 'opPols');
  maak('hand', iedereen, 2, b => { b.bol(.04, 0, -.035, 0, '#fff', { schaal: [.72, 1.12, 1.02] }); b.geo(new THREE.CapsuleGeometry(.021, .036, 2, 5), '#fff', 0, -.078, .01, { schaal: [1, 1, 1.5], rx: -.15 }); b.geo(new THREE.CapsuleGeometry(.0125, .032, 2, 5), '#fff', 0, -.038, .042, { rx: -.6 }); }, p => p.want || p.huid, 'opHand');
  maak('dij', iedereen, 2, b => taps(b, .084, .062, DIJ, '#fff'), p => p.broek || p.huid, 'opDij');
  maak('scheen', iedereen, 2, b => { taps(b, .06, .043, SCHEEN - .02, '#fff'); b.bol(.05, 0, -.11, -.014, '#fff', { schaal: [1, 1.9, 1] }); }, p => p.broek || p.huid, 'opScheen');
  maak('laars', wie(p => !p.schaats), 2, b => { b.cil(.062, .058, .17, 0, -.03, -.004, '#fff', 12); b.geo(new THREE.TorusGeometry(.062, .012, 5, 9), '#cfcfcf', 0, .135, -.004, { rx: Math.PI / 2 }); b.geo(new RoundedBoxGeometry(.1, .075, .25, 1, .034), '#fff', 0, -.026, .046); b.geo(new RoundedBoxGeometry(.104, .022, .254, 1, .01), '#a5a5a5', 0, -.068, .046); }, p => p.schoen, 'opVoet');
  maak('schaats', wie(p => p.schaats), 2, b => { b.cil(.056, .05, .17, 0, -.035, -.008, '#fff', 12); b.geo(new RoundedBoxGeometry(.078, .066, .225, 1, .03), '#fff', 0, -.03, .036); b.doos(.05, .03, .06, 0, -.084, -.045, '#6a6a6a'); b.doos(.05, .014, .1, 0, -.07, .08, '#6a6a6a'); for (let i = 0; i < 4; i++) b.doos(.05, .006, .01, 0, .0 + i * .035, .046 - i * .002, '#9a9a9a'); }, p => p.schoen, 'opVoet');
  maak('ijzer', wie(p => p.schaats), 2, b => { b.doos(.008, .03, .29, 0, -.135, .03, '#dfe6ee'); for (const z of [-.045, .085]) b.doos(.012, .03, .035, 0, -.108, z, '#b9c2cc'); b.geo(new THREE.TorusGeometry(.03, .004, 5, 8, Math.PI / 2), '#dfe6ee', 0, -.105, .172, { ry: -Math.PI / 2 }); }, null, 'opVoet');
  // spulletjes in de hand
  const met = w => wie(p => p.ding.includes(w) || w === 'mok' && p.soort === 'drink');
  mensen.forEach(p => { if (p.soort === 'drink') p.ding = ['mok', null]; });
  maak('mok', met('mok'), 1, b => { b.cil(.036, .03, .085, 0, -.03, 0, '#c22b3c', 12); b.cil(.031, .031, .004, 0, .052, 0, '#4a2413', 12); b.geo(new THREE.TorusGeometry(.024, .007, 5, 8), '#c22b3c', .042, .012, 0); b.geo(new THREE.TorusGeometry(.0362, .004, 5, 11), '#f5ead8', 0, .03, 0, { rx: Math.PI / 2 }); }, null, 'opDing');
  maak('tas', met('tas'), 2, b => { b.geo(new THREE.TorusGeometry(.055, .006, 5, 9, Math.PI), '#f3e2bb', 0, -.09, .02); b.geo(new THREE.TorusGeometry(.055, .006, 5, 9, Math.PI), '#f3e2bb', 0, -.09, -.02); b.doos(.21, .25, .1, 0, -.345, 0, '#fff'); b.doos(.214, .035, .104, 0, -.27, 0, '#f3e2bb'); b.eigen(() => { b.doos(.03, .25, .104, 0, -.345, 0, '#f3e2bb'); for (const q of [-1, 1]) { b.geo(new THREE.ConeGeometry(.026, .055, 5), GOUDKL, q * .027, -.235, .056, { rz: q * Math.PI / 2, schaal: [1, 1, .5] }); b.doos(.013, .06, .006, q * .014, -.3, .056, GOUDKL, { rz: q * .3 }); } b.doos(.075, .06, .05, .04, -.125, 0, '#1f6b46', { rz: .2 }); b.bol(.028, -.05, -.09, 0, '#d8263a'); }); }, (p, k) => ['#b3202f', '#2f6b4d', '#355a8a', '#c98a2e'][(p.stijl + k) % 4], 'opDing');
  maak('koffer', met('koffer'), 1, b => { b.geo(new THREE.TorusGeometry(.05, .011, 5, 9, Math.PI), '#4a2d1c', 0, -.085, 0); b.geo(new RoundedBoxGeometry(.46, .32, .16, 1, .03), '#7c4a2a', 0, -.25, 0); for (const x of [-.14, .14]) b.doos(.035, .325, .166, x, -.413, 0, '#4a2d1c'); for (const x of [-.14, .14]) b.doos(.045, .03, .172, x, -.2, 0, GOUDKL); b.doos(.09, .06, .164, .02, -.33, 0, '#c9dcef', { rz: .15 }); }, null, 'opDing');
  maak('cadeau', met('cadeau'), 1, b => { b.doos(.3, .22, .24, 0, -.11, 0, '#2f7d57'); b.doos(.306, .226, .05, 0, -.113, 0, '#f3d98a'); b.doos(.05, .226, .246, 0, -.113, 0, '#f3d98a'); for (const q of [-1, 1]) b.bol(.04, q * .04, .13, 0, '#f3d98a', { schaal: [1.2, .7, .6] }); }, null, 'opDing');
  maak('gsm', wie(p => p.tel), 1, b => { b.doos(.082, .165, .011, 0, -.0825, 0, '#1c1d22'); b.doos(.03, .034, .005, .02, .036, .007, '#3a3d46'); }, null, 'opGsm');
  maak('scherm', wie(p => p.tel), 1, b => { b.doos(.073, .152, .002, 0, -.076, -.0065, '#a9d4f2'); b.doos(.073, .045, .001, 0, -.076, -.0079, '#e9f3fb'); b.geo(new THREE.ConeGeometry(.024, .07, 3, 1), '#2f8a57', 0, .0, -.0085, { schaal: [1, 1, .06] }); b.doos(.012, .012, .001, 0, .034, -.0088, '#ffd76a'); }, null, 'opGsm', lichtMat);
  { // zachte flits: een rond lichtvlekje aan de voorkant van het toestel
    const g = new THREE.RingGeometry(0, .17, 14, 3), n = g.attributes.position.count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = .75 * Math.max(0, 1 - Math.hypot(g.attributes.position.getX(i), g.attributes.position.getY(i)) / .17) ** 2.4; k.set([f, f * .96, f * .86], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); const L = wie(p => p.tel), m = figuur.flits = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), L.length); m.frustumCulled = false; scene.add(m); alleMensen.push(m); L.forEach((p, i) => { p.opFlits = [[m, i]]; });
  }
  maak('envelop', met('envelop'), 1, b => { b.doos(.17, .115, .006, 0, -.03, 0, '#fffaf0'); const v = new THREE.Shape(); v.moveTo(-.083, .085); v.lineTo(.083, .085); v.lineTo(0, .018); b.geo(new THREE.ShapeGeometry(v), '#ecd7bd', 0, 0, .0045); b.bol(.014, 0, .024, .005, '#c21f33', { schaal: [1, 1, .4] }); }, null, 'opDing');
  maak('zuurstok', met('zuurstok'), 1, b => { for (let i = 0; i < 10; i++) { const h = Math.max(0, i - 5.5) * .72, x = h ? .034 - Math.cos(h) * .034 : 0, y = h ? .135 + Math.sin(h) * .034 : -.05 + i * .031; b.geo(new THREE.CylinderGeometry(.0115, .0115, .034, 6), i % 2 ? '#fbf6ee' : '#d01c33', x, y, 0, { rz: -h }); } }, null, 'opDing');
  maak('lolly', met('lolly'), 1, b => { b.geo(new THREE.CylinderGeometry(.005, .005, .2, 5), '#f7f1e4', 0, .03, 0); for (let i = 0; i < 4; i++) b.geo(new THREE.CylinderGeometry(.058 - i * .0145, .058 - i * .0145, .02 + i * .003, 14), i % 2 ? '#fbf6ee' : '#d01c33', 0, .175, 0, { rx: Math.PI / 2 }); for (const q of [-1, 1]) b.geo(new THREE.ConeGeometry(.017, .034, 5), '#1f6b46', q * .017, .105, .006, { rz: q * Math.PI / 2 }); }, null, 'opDing');
  maak('spin', met('spin'), 1, b => { b.geo(new THREE.ConeGeometry(.02, .2, 7), '#fbf6ee', 0, .03, 0, { rx: Math.PI }); for (let i = 0; i < 7; i++) b.bol(.075, Math.sin(i * 2.4) * .045, .19 + (i % 3) * .045, Math.cos(i * 2.4) * .045, ['#ffb3d1', '#ff9fc6', '#ffc7dd'][i % 3]); }, null, 'opDing'); // suikerspin
  maak('puntzak', met('puntzak'), 1, b => { b.geo(new THREE.ConeGeometry(.062, .17, 9, 1, true), '#f0e6da', 0, .03, 0, { rx: Math.PI }); b.geo(new THREE.ConeGeometry(.063, .06, 9, 1, true), '#c22b3c', 0, .03, 0, { rx: Math.PI }); for (let i = 0; i < 5; i++) { const a = i * 1.7, r = i < 4 ? .03 : 0; b.bol(.032, Math.sin(a) * r, .125 + (i > 3 ? .03 : 0), Math.cos(a) * r, '#b9702f'); b.bol(.022, Math.sin(a) * r, .147 + (i > 3 ? .03 : 0), Math.cos(a) * r, '#fbf4ec', { schaal: [1, .5, 1] }); } }, null, 'opDing'); // oliebollen
  maak('lampion', met('lampion'), 1, b => { b.geo(new THREE.CylinderGeometry(.0065, .0065, .42, 5), '#8a5732', 0, .13, 0); b.geo(sterVorm(.105, .035), '#ffd87a', 0, .42, 0); b.geo(sterVorm(.06, .045), '#fff6d2', 0, .42, 0); }, null, 'opDing', lichtMat);
  [...mensen, ...kermisVolk, ...koorVolk].forEach((m, i) => { // ieder loopt, staat en gebaart op een eigen manier
    const h = n => { const x = Math.sin((m.stijl + 1) * n) * 43758.5453; return x - Math.floor(x); }; m.gang = { pas: meng(.93, 1.05, h(12.9)), arm: meng(.7, 1.2, h(78.2)), fase: h(37.7), veer: meng(.8, 1.2, h(4.1)), wijd: meng(.015, .05, h(9.7)), buk: meng(.0, .06, h(5.3)) }; m.elleboog = [new V3(), new V3()]; m.armr = [new V3(), new V3()]; m.gsm = { s: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rol: 0, flits: 0 }; m.palm = [0, 0];
  });
  mensen[27].kindBij = mensen[28]; mensen[28].ouderBij = mensen[27]; // houden elkaars hand vast tijdens de show
  { const p = mensen.filter(m => m.soort === 'praat'); for (let i = 0; i + 1 < p.length; i += 2) { p[i].maat = p[i + 1]; p[i + 1].maat = p[i]; } }
  const vlek = figuur.vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b2b55', transparent: true, opacity: .28, depthWrite: false }), mensen.length); vlek.frustumCulled = false; scene.add(vlek); alleMensen.push(vlek);
}
const mB = new THREE.Matrix4(), mD = new THREE.Matrix4(), mO = new THREE.Matrix4(), qH = new THREE.Quaternion(), eH = new THREE.Euler(), vH = new V3(), sH = new V3(), een = new V3(1, 1, 1);
const maakM = (uit, x, y, z, rx, ry, rz, s) => uit.compose(vH.set(x, y, z), qH.setFromEuler(eH.set(rx, ry, rz, 'YXZ')), s ? sH.setScalar(s) : een);
const demp = (t, a, b, c, d) => glad(a, b, t) * (1 - glad(c, d, t)); // op- en afbouw
// Doelpunt voor een hand (k = 0 rechts, 1 links): w = gewicht, lok = in de ruimte van het bovenlichaam
const HAND = [0, 1].map(() => ({ p: new V3(), w: 0, lok: true }));
const reik = (k, x, y, z, w = 1, lok = true) => { HAND[k].p.set(x, y, z); HAND[k].w = w; HAND[k].lok = lok; };

/* ---------- Kunstschaatsen ---------- */
// Houding: [buk, lz, hx, hy, romp, armR×3, armL×3, beenR×3, beenL×3]. Pirouettes draaien op links, sprongen landen op rechts.
const POSE = {
  camel: [1.36, 0, -.85, 0, 0, .1, 1.5, -.12, .1, 1.5, -.12, 1.55, .06, .04, 0, .04, .02],
  zit: [.78, 0, -.25, 0, 0, -1.45, .12, -.12, -1.45, .12, -.12, -1.4, .1, .1, -1.36, 2.16, .03],
  schroef: [-.04, 0, 0, 0, 0, -.85, .02, -2.05, -.85, .02, -2.05, -.42, .62, -.13, 0, .02, .01],
  schroefHoog: [-.1, 0, -.18, 0, 0, -.12, 2.86, -.25, -.12, 2.86, -.25, -.42, .62, -.13, 0, .02, .01],
  achterover: [-.72, 0, -.75, 0, 0, -.5, 2.35, -.7, -.5, 2.35, -.7, .85, .95, .2, -.06, .12, .02],
  biel: [.3, 0, -.45, 0, 0, .3, 2.7, -.5, .3, 2.7, -.5, 2.42, .78, .04, 0, .03, .02],
  spiraal: [1.12, 0, -.95, 0, 0, -.15, 1.45, -.08, .15, 1.6, -.08, 1.72, .05, .06, 0, .06, .02],
  adelaar: [-.16, 0, -.18, .3, 0, -.12, 1.62, -.12, -.12, 1.62, -.12, .02, .06, .36, .02, .06, .36],
  bauer: [-.6, 0, -.5, 0, 0, -.1, 1.75, -.15, -.1, 2.0, -.15, -.3, 1.0, .4, .08, .05, .62],
  aanzet: [.34, 0, -.2, 0, 0, .75, .5, -.15, .75, .5, -.15, .75, .5, .08, -.62, 1.12, .03],
  prik: [.42, 0, -.35, 0, -.25, .35, 1.1, -.15, -.9, .9, -.15, -.72, 1.25, .03, .95, .1, .06],
  lucht: [0, 0, 0, 0, 0, -.8, .04, -2.0, -.8, .04, -2.0, .1, .22, -.07, -.1, .1, -.03],
  spagaat: [.16, 0, -.2, 0, 0, -.35, 1.85, -.1, .1, 1.85, -.1, 1.38, .1, .06, -1.42, .08, .06],
  landing: [.24, 0, -.28, .1, 0, -.45, 1.35, -.1, .1, 1.45, -.1, -.5, .84, .02, 1.02, .12, .12],
  slot: [-.08, 0, -.2, .35, .25, -.2, 1.35, -.15, -.15, 2.6, -.2, .3, .42, .16, 0, .04, .03],
  buiging: [.85, 0, .25, 0, 0, -.55, .1, -1.5, .25, 1.35, -.15, .38, .5, .14, -.12, .22, .03],
  pivot: [.42, 0, -.2, 0, 0, -1.1, .2, -.2, .35, 1.25, -.2, -1.22, 1.9, .16, .3, 1.35, .2],
  boogterug: [-.42, 0, -.55, 0, 0, -.6, 2.3, -.1, -.1, 1.55, -.1, 0, .3, .02, -.62, .95, .04],
  worpbij: [.3, 0, -.15, 0, 0, -.9, .2, -.5, -.9, .2, -.5, -.6, 1.05, .08, -.6, 1.05, .08],
  worpna: [.12, 0, -.2, 0, 0, -1.7, .25, -.15, -1.7, .25, -.15, -.12, .22, .1, .3, .35, .1],
  stil: [.02, 0, -.05, 0, 0, -.6, .3, -.6, -.6, .3, -.6, 0, .08, .05, 0, .08, .05]
};
function mengPose(p, w) {
  if (w <= 0) return; const l = (a, b) => a + (b - a) * w;
  H.buk = l(H.buk, p[0]); H.lz = l(H.lz, p[1]); H.hx = l(H.hx, p[2]); H.hy = l(H.hy, p[3]); H.romp = l(H.romp, p[4]);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { H.a[k][i] = l(H.a[k][i], p[5 + k * 3 + i]); H.b[k][i] = l(H.b[k][i], p[11 + k * 3 + i]); }
}
// De ijsshow duurt 40 seconden en loopt rond. Zeven groepjes (vier solisten, drie koppels) kruisen elkaar op vaste banen;
// de banen zijn vooraf uitgerekend met minstens 40 cm vrije ruimte tussen ieders volle bereik. Volgorde = m.plek.
const BANEN = [ // per groepje: x en z in cm, kijkrichting in honderdsten radiaal, en het aantal hele toeren per ronde
  ['258 241 166 89 58 79 106 89 32 -65 -255 -393 -479 -525 -503 -428 -346 -296 -266 -260 -258 -266 -260 -260 -262 -255 -280 -247 -263 -257 -264 -255 -175 -179 -259 -368 -461 -498 -464 -384 -317 -308 -339 -319 -244 -163 -133 -172 -279 -371 -395 -335 -226 -122 -16 74 163 246 326 391 420 413 378 322 258 216 220 220 220 220 220 220 220 220 220 220 219 222 216 230', '424 472 501 462 359 254 155 42 -17 -18 35 0 15 86 170 212 186 112 32 -7 3 -3 1 -2 -3 7 -17 -19 6 -2 0 -4 79 174 259 310 280 202 126 107 157 252 347 430 473 445 367 290 252 189 95 1 -21 54 54 -24 -69 -91 -76 -24 53 134 217 292 352 384 381 381 381 381 381 381 381 381 381 381 381 382 379 385', '17 -85 -144 -231 -283 -308 -275 -225 -130 -51 -74 -99 -4 86 177 265 354 405 426 448 471 495 518 541 552 548 464 317 260 283 318 337 300 205 174 135 55 -20 -104 -186 -268 -331 -318 -225 -138 -39 49 158 186 140 57 -4 -101 -111 8 27 5 -15 -59 -102 -146 -176 -195 -207 -213 -209 -190 -169 -146 -123 -99 -76 -52 -29 -5 18 41 61 75 73', -1],
  ['364 305 289 340 426 491 496 489 443 376 276 242 259 306 389 475 511 481 359 182 34 -14 -44 -171 -283 -347 -339 -274 -203 -135 -50 -6 9 39 34 11 -9 -3 3 -4 3 2 2 -3 -3 2 -2 2 1 -26 -73 -134 -202 -283 -314 -277 -169 -69 38 91 64 31 43 168 343 448 441 439 440 440 440 440 440 440 440 440 441 439 444 433', '-1 -37 -120 -190 -199 -144 -53 50 149 237 290 341 386 398 345 184 -5 -170 -270 -265 -146 36 172 249 250 319 417 465 449 495 475 402 313 240 154 97 72 0 -3 4 -27 29 0 1 5 -5 10 0 -6 46 125 207 251 279 355 434 472 505 474 372 299 221 124 24 -3 -1 0 0 0 0 0 0 0 0 0 0 0 0 0 2', '-177 -258 -335 -420 -497 -594 -632 -652 -682 -717 -737 -648 -543 -433 -378 -346 -321 -266 -185 -122 -54 -8 -56 -142 -137 -21 32 163 134 116 231 289 285 291 336 369 333 294 259 202 76 -73 -184 -194 -180 -152 -119 -85 -54 -48 -60 -72 -128 -90 3 101 126 144 228 302 369 332 252 192 162 154 136 115 92 70 47 24 1 -21 -44 -66 -89 -111 -133 -155', 0],
  ['119 8 -87 -102 -52 41 165 288 398 492 542 504 414 317 209 155 207 193 122 39 1 34 123 236 338 410 423 370 275 72 -109 -295 -403 -424 -344 -154 -22 123 259 369 441 443 382 301 253 168 65 -66 -131 -116 -43 55 118 208 297 340 313 216 71 -21 4 108 229 302 266 216 220 220 220 220 220 220 220 220 220 220 221 218 225 213', '-322 -245 -174 -86 -20 -9 -92 -168 -173 -118 -19 92 133 95 127 235 384 481 528 507 430 351 320 374 401 356 278 219 219 170 235 259 189 73 -31 -96 -233 -368 -408 -380 -318 -235 -182 -197 -274 -344 -362 -361 -435 -509 -545 -504 -349 -277 -291 -360 -440 -483 -421 -256 -110 -43 -72 -200 -316 -388 -380 -381 -381 -381 -381 -381 -381 -381 -381 -381 -381 -380 -383 -377', '531 528 557 655 732 829 851 825 758 709 632 566 455 453 542 638 663 574 489 403 316 234 136 106 160 258 334 454 453 471 512 459 375 289 196 209 247 216 161 112 55 -45 -125 -235 -254 -199 -152 -181 -282 -383 -472 -573 -585 -503 -416 -324 -235 -146 -78 -24 52 141 225 302 365 377 392 401 413 423 434 444 455 465 476 487 498 507 518 522', 0],
  ['-160 -85 -34 -47 -119 -203 -247 -229 -162 -76 -27 -44 -127 -185 -174 -86 90 286 443 490 437 292 112 -4 -15 -64 -163 -374 -505 -542 -484 -352 -187 -17 88 154 267 352 377 361 309 327 401 476 502 500 479 426 345 222 110 28 -2 -78 -158 -205 -295 -406 -481 -492 -447 -395 -320 -253 -225 -219 -220 -220 -220 -220 -220 -220 -220 -220 -220 -220 -220 -219 -222 -217', '-452 -450 -388 -301 -254 -276 -360 -458 -513 -502 -433 -344 -248 -127 -7 73 82 78 1 -118 -233 -283 -224 -69 85 184 215 215 145 8 -161 -295 -385 -418 -358 -237 -149 -65 21 102 178 259 294 259 173 93 14 -49 -77 -63 -32 -75 -174 -212 -182 -80 -20 -26 -112 -210 -276 -336 -377 -397 -391 -380 -381 -381 -381 -381 -381 -381 -381 -381 -381 -381 -380 -383 -376 -392', '206 115 42 -34 -109 -189 -255 -307 -380 -453 -530 -604 -600 -548 -478 -374 -346 -323 -257 -164 -67 14 77 147 184 107 48 47 -27 -98 -136 -165 -183 -212 -303 -287 -246 -282 -320 -377 -351 -233 -146 -37 23 51 93 151 217 253 249 130 147 254 362 376 308 244 185 124 86 78 54 42 3 3 14 31 49 69 89 109 129 150 170 191 211 230 243 246', -1],
  ['18 55 121 208 291 350 367 326 246 122 -20 -152 -263 -313 -273 -170 -73 -2 146 345 475 530 473 317 143 17 -7 3 60 153 223 290 291 180 101 21 -59 -141 -171 -129 -45 30 107 187 266 333 400 415 364 279 214 205 151 65 1 0 61 159 247 316 334 279 177 76 12 -1 0 0 0 0 0 0 0 0 0 0 0 0 -1 0', '23 56 90 128 176 237 320 394 424 372 263 191 225 325 430 472 427 301 257 260 175 5 -168 -278 -272 -161 12 221 416 486 461 391 420 475 475 475 518 493 420 354 345 410 431 436 414 370 319 235 166 157 214 297 362 369 311 225 164 143 148 196 280 361 377 299 111 -4 -5 2 -1 0 0 0 0 0 0 0 0 0 -1 1', '-551 -520 -497 -492 -502 -535 -597 -656 -741 -775 -774 -723 -618 -534 -438 -358 -245 -261 -337 -305 -217 -149 -77 -7 66 154 207 223 267 349 485 456 112 146 85 160 149 61 -25 -109 -205 -212 -150 -130 -74 -63 -16 78 169 254 357 379 296 228 152 79 8 -14 -42 -105 -180 -250 -330 -400 -418 -422 -428 -439 -449 -461 -472 -483 -494 -506 -517 -528 -539 -549 -558 -562', -1],
  ['-245 -270 -252 -184 -105 -26 23 59 99 144 207 303 417 455 402 296 202 176 198 262 267 254 258 263 257 264 278 250 267 260 261 261 312 362 360 263 85 -60 -153 -198 -177 -79 29 64 17 -63 -183 -308 -352 -325 -246 -168 -142 -114 -37 42 69 23 -118 -247 -390 -472 -450 -367 -275 -214 -220 -220 -220 -220 -220 -220 -220 -220 -220 -220 -220 -221 -218 -225', '342 373 450 501 517 491 422 329 223 106 -14 -107 -158 -262 -363 -391 -331 -197 -39 13 -3 1 3 1 0 3 -2 9 -43 2 6 3 -101 -242 -381 -471 -525 -532 -520 -454 -376 -328 -369 -466 -537 -545 -484 -444 -362 -282 -248 -284 -371 -468 -507 -475 -395 -311 -215 -80 41 160 268 340 374 382 381 381 381 381 381 381 381 381 381 381 382 379 386 370', '-141 -20 12 48 64 106 132 112 92 60 21 -55 -60 20 72 132 203 230 235 295 273 225 162 97 25 -49 -149 -280 -513 -670 -545 -451 -482 -489 -448 -393 -394 -404 -382 -304 -238 -184 -129 -62 6 83 50 41 119 176 236 305 334 263 144 37 -76 -182 -196 -212 -244 -210 -144 -122 -119 -130 -138 -148 -157 -166 -176 -185 -195 -205 -215 -226 -235 -246 -245 -237', 3],
  ['-453 -422 -345 -307 -337 -407 -441 -408 -328 -242 -149 -92 -3 79 112 73 -7 -86 -155 -163 -102 -107 -173 -251 -324 -339 -287 -204 -103 5 64 34 -41 -131 -182 -217 -293 -370 -401 -422 -423 -414 -402 -388 -390 -430 -477 -496 -499 -498 -482 -451 -405 -363 -291 -200 -109 -16 5 -43 -129 -198 -272 -348 -410 -444 -440 -440 -440 -440 -440 -440 -440 -440 -440 -440 -440 -441 -437 -447', '52 75 52 -27 -106 -149 -227 -306 -337 -295 -207 -47 5 -21 -98 -173 -188 -160 -204 -286 -348 -428 -473 -450 -405 -326 -265 -264 -335 -313 -213 -120 -89 -128 -271 -365 -396 -360 -282 -206 -125 -53 15 70 118 148 134 90 24 -58 -145 -222 -286 -362 -398 -365 -218 -50 47 116 129 86 51 26 8 -1 0 0 0 0 0 0 0 0 0 0 -1 2 -4 10', '37 161 229 306 397 403 309 240 140 95 48 43 147 226 321 403 502 471 372 261 257 369 462 518 554 660 737 843 822 716 647 556 468 373 333 380 476 561 602 610 639 642 650 649 584 489 396 323 317 305 289 258 260 248 157 70 48 53 -13 -102 -185 -217 -191 -189 -184 -181 -172 -164 -155 -146 -137 -128 -120 -111 -102 -94 -84 -75 -58 -35', 0]
].map(([x, z, k, w]) => ({ x: x.split(' ').map(v => v / 100), z: z.split(' ').map(v => v / 100), k: k.split(' ').map(v => v / 100), w }));
const KUNSTEN = [ // wat elk groepje doet: kunst, begin, einde
  [['axel', 2.4, 3.1], ['pir', 9.4, 15.4, 0], ['spiraal', 19.2, 22.2], ['dubbel', 26.0, 26.7], ['pir', 32.8, 38, 1], ['buig', 38, 39.8]],
  [['lift', 3.0, 7.4], ['wals', 10.2, 13.8], ['dood', 18.4, 24.0], ['worp', 28.2, 29.0], ['naast', 32.8, 38], ['buig', 38, 39.8]],
  [['spreid', 4.6, 5.2], ['adelaar', 11.0, 14.0], ['axel', 17.6, 18.3], ['dubbel', 22.8, 23.5], ['spreid', 29.4, 30.0], ['pir', 32.8, 38, 0], ['buig', 38, 39.8]],
  [['spiraal', 4.6, 7.6], ['axel', 10.9, 11.6], ['spreid', 15.2, 15.8], ['bauer', 19.4, 22.4], ['dubbel', 28.0, 28.7], ['pir', 32.8, 38, 1], ['buig', 38, 39.8]],
  [['worp', 6.2, 7.0], ['lift', 11.8, 16.0], ['wals', 19.4, 23.4], ['lift', 32.8, 38, 3], ['buig', 38, 39.8]],
  [['axel', 6.6, 7.3], ['biel', 9.4, 15.4], ['dubbel', 20.6, 21.3], ['spiraal', 24.8, 27.6], ['spreid', 30.2, 30.8], ['biel', 32.8, 38], ['buig', 38, 39.8]],
  [['wals', 1.2, 4.6], ['worp', 14.0, 14.8], ['lift', 19.8, 24.2], ['wals', 27.0, 30.4], ['paarspin', 32.8, 38], ['buig', 38, 39.8]]
];
const IJS = { C: 40, tijd: 0, t: -1, u: 0, n: 0, pir: -99, w: 0, spin: [] };
{ // verloop van een pirouette: rustig beginnen, versnellen als de armen naar binnen gaan, kort afremmen
  let s = 0; for (let i = 0; i <= 80; i++) { const v = i / 80; IJS.spin.push(s); s += (.5 + 1.9 * v ** 2.2) * glad(0, .07, v) * (1 - glad(.88, 1, v)); } IJS.spin = IJS.spin.map(x => x / IJS.spin[80]);
}
const spinHoek = v => { v = klem(v, 0, 1) * 80; const i = Math.min(79, Math.floor(v)); return meng(IJS.spin[i], IJS.spin[i + 1], v - i); };
function kromme(p, u, d) { // gesloten kubische B-spline: waarde (d = 0) of snelheid (d = 1)
  const n = p.length, D = IJS.C / n, s = u / D, i = Math.floor(s), f = s - i, a = p[(i - 1 + n) % n], b = p[i % n], c = p[(i + 1) % n], e = p[(i + 2) % n];
  return d ? (-((1 - f) ** 2) / 2 * a + (9 * f * f - 12 * f) / 6 * b + (-9 * f * f + 6 * f + 3) / 6 * c + f * f / 2 * e) / D : ((1 - f) ** 3 * a + (3 * f ** 3 - 6 * f * f + 4) * b + (-3 * f ** 3 + 3 * f * f + 3 * f + 1) * c + f ** 3 * e) / 6;
}
for (const b of BANEN) { // afgelegde weg, omgezet in een heel aantal schaatsslagen per ronde
  b.weg = [0]; for (let i = 1; i <= 800; i++) { const u = (i - .5) / 20; b.weg.push(b.weg[i - 1] + Math.hypot(kromme(b.x, u, 1), kromme(b.z, u, 1)) / 20); } const L = b.weg[800], s = Math.round(L / 3) * TAU / L; b.weg = b.weg.map(v => v * s);
}
function zetShow(t) {
  if (IJS.t < 0) IJS.t = t; const dt = klem(t - IJS.t, 0, .1); IJS.t = t;
  const A = IJSDANS.aan; if (A || kshow.aan) { IJS.pir = -99; IJS.w = 0; if (kshow.aan && kshow.t > .1 /* niet in het eerste beeld, dat heeft al werk genoeg */ && A?.soort !== 'show') { if (!A || A.t > 1.25 && A.t < A.duur - 1.25) startDans(dt); } else if (!kshow.aan && A?.soort === 'show' && A.t > A.t0 + 1.35) stopDans(); }
  if (IJSDANS.aan) { const d = IJSDANS.aan; if (d.soort === 'show') d.t = kshow.aan ? kshow.ijsT ?? (kshow.A > TOCHT.kermis && kshow.A < TOCHT.eind ? Math.min(44.5, 12.4 + kshow.A - TOCHT.kermis) : kshow.t) : d.t + dt; else { d.t += dt; IJS.tijd = IJS.n * IJS.C + d.u1 + d.t; IJS.n = Math.floor(IJS.tijd / IJS.C); IJS.u = IJS.tijd - IJS.n * IJS.C; if (d.t >= d.duur) IJSDANS.aan = null; } return; }
  IJS.w = demp(t - IJS.pir, 0, .7, 4.1, 4.9);
  IJS.tijd += dt * (1 - IJS.w); IJS.n = Math.floor(IJS.tijd / IJS.C); IJS.u = IJS.tijd - IJS.n * IJS.C;
}
function slagen(weg, kracht, bocht = 0) { // afzetten naar achter en opzij, glijden op een gebogen been; in een bocht kruisen de benen
  const s = Math.sin(weg); H.buk = .36 * kracht + .05; H.hx = -.3 * kracht; H.romp = s * .12 * kracht;
  for (const k of [0, 1]) { const d = Math.max(0, k ? s : -s) ** .85 * kracht, kruis = Math.max(0, bocht * (k ? -1 : 1)) * Math.max(0, k ? -s : s) * kracht; H.b[k] = [meng(-.42 * kracht, .72, d) - kruis * .35, meng(.75 * kracht + .05, .16, d), meng(.03, .42, d) - kruis * .32]; H.a[k] = [(k ? -s : s) * .55 * kracht - .1, .72 + .12 * Math.abs(s), -.28]; }
}
const VOORUIT = new V3();
function spat(m, n = 10) { if (IJS.w > .1 || IJS.stilte) return; for (let i = 0; i < n; i++) schiet(new V3(m.px, .1, m.pz), willekeur(-1.4, 1.4), willekeur(.5, 1.6), willekeur(-1.4, 1.4), '#ffffff', .6, .06, 1); }
function sprong(m, q, soort) { // q = tijd sinds het loskomen; geeft de draaiing om de eigen as terug
  if (q < -1.7 || q > 2.5) return 0; const L = soort === 'spreid' ? .72 : .68, hoog = { axel: .56, dubbel: .62, spreid: .5 }[soort], h = klem(q / L, 0, 1), eind = `${IJS.n}${soort}`; let r = 0;
  if (soort === 'dubbel') { // omdraaien, achterwaarts glijden, met de punt van de schaats in het ijs prikken
    r += Math.PI * glad(-1.6, -1, q); mengPose(POSE.landing, demp(q, -1.35, -.95, -.6, -.35) * .8); mengPose(POSE.prik, demp(q, -.6, -.22, -.06, .08)); r += TAU * 2 * glad(-.05, L + .02, q) + Math.PI * glad(1.45, 2.3, q);
  } else mengPose(POSE.aanzet, demp(q, -.8, -.25, -.08, .08));
  if (soort === 'axel') r += Math.PI * 3 * glad(-.05, L + .02, q) + Math.PI * glad(1.5, 2.3, q);
  if (soort === 'spreid') { mengPose(POSE.spagaat, demp(q, -.02, .26, L - .26, L + .02)); mengPose(POSE.landing, demp(q, L - .08, L + .12, 1.2, 1.9) * .85); }
  else { mengPose(POSE.lucht, demp(q, -.02, .16, L - .14, L + .04)); mengPose(POSE.landing, demp(q, L - .06, L + .12, 1.6, 2.3)); if (q > 0 && q < L) m.spin = .7; }
  H.y += 4 * h * (1 - h) * hoog * (1 - IJS.w); if (q >= L && q < L + .2 && m.land !== eind) { m.land = eind; spat(m); } return r;
}
function schaatsLus(m, t) { // de gewone ijsshow
  const u = IJS.u, W = IJS.w, B = BANEN[m.plek], cx = kromme(B.x, u, 0), cz = kromme(B.z, u, 0), v = Math.hypot(kromme(B.x, u, 1), kromme(B.z, u, 1)), draait = kromme(B.k, u, 1) + B.w * TAU / IJS.C, lean = Math.atan(v * draait / 9.8);
  let kop = kromme(B.k, u, 0) + B.w * TAU * u / IJS.C, x = 0, z = 0, ry = 0, rust1 = 0; const i = Math.min(799, Math.floor(u * 20)), weg = meng(B.weg[i], B.weg[i + 1], u * 20 - i);
  let hefW = 0; m.spin = 0; m.uit = 0; slagen(weg, glad(.35, 1.7, v), klem(draait / 1.2, -1, 1)); mengPose(POSE.stil, 1 - glad(.1, .8, v));
  const solo = m.paar === undefined, K = KUNSTEN[m.plek];
  if (solo) for (const [soort, a, b, o] of K) {
    const q = u - a, D = b - a; if (q < -2 || u > b + 2.6) continue;
    if (soort === 'axel' || soort === 'dubbel' || soort === 'spreid') ry += sprong(m, q, soort);
    else if (soort === 'spiraal') mengPose(POSE.spiraal, demp(q, 0, .7, D - .6, D));
    else if (soort === 'adelaar' || soort === 'bauer') { const w = demp(q, 0, .6, D - .6, D); mengPose(POSE[soort], w); ry += w * Math.PI / 2; m.uit = 1.5 * w; }
    else if (soort === 'pir' || soort === 'biel') {
      const w = demp(q, .2, .8, D - .5, D + .1), v1 = (q - .3) / (D - .6), N = Math.round(D * (soort === 'pir' ? 2 : 1.7)); rust1 = Math.max(rust1, w);
      if (soort === 'pir') { const A = o ? POSE.zit : POSE.camel, C = o ? POSE.camel : POSE.zit; mengPose(A, w); mengPose(C, demp(v1, .32, .41, 1, 1.1) * w); mengPose(m.vrouw && m.plek ? POSE.schroefHoog : POSE.schroef, glad(.62, .74, v1) * w); }
      else { // achterover, daarna het been met beide handen boven het hoofd trekken
        const g = glad(.46, .62, v1) * (1 - glad(.9, .99, v1)); mengPose(POSE.achterover, w); mengPose(POSE.biel, g * w); if (g > 0) { reik(0, -.05, 1.6, -.36, g * w * (1 - W)); reik(1, .05, 1.6, -.36, g * w * (1 - W)); } mengPose(POSE.schroefHoog, glad(.9, .99, v1) * w);
      }
      ry += spinHoek(v1) * TAU * N; m.spin = Math.max(m.spin, Math.min(1, .35 + klem(v1, 0, 1)) * w); mengPose(POSE.slot, demp(q, D - .5, D, D + .3, D + 1.1));
    } else if (soort === 'buig') { mengPose(POSE.slot, demp(q, -.3, .2, D - .5, D + .1)); mengPose(POSE.buiging, demp(q, .3, .8, 1.15, 1.6)); }
  } else { // ---- koppel: hij links (x < 0), zij rechts in het gezamenlijke assenstelsel, z = vooruit
    const zij = m.paar, s1 = zij ? 1 : -1, binnen = zij ? 0 : 1, los = 1 - W; let wals = 0, hef = 0, samen = 0, vrij = 0, dood = 0, naastx = .35, wz = 0, wx = 0, wv = 0, vast = 0;
    for (const [soort, a, b, o = 0] of K) {
      const q = u - a, D = b - a; if (q < -2 || u > b + 3) continue;
      if (soort === 'wals') { wals = Math.max(wals, demp(q, 0, .8, D - .8, D)); kop += TAU * glad(.4, D - .4, q); }
      else if (soort === 'lift') { wals = Math.max(wals, demp(q, 0, .8, D - .6, D)); hef = Math.max(hef, demp(q, .8, 2, D - 1.7, D - .5)); kop += TAU * (o || 2) * glad(.5, D - .4, q); }
      else if (soort === 'paarspin') { wals = Math.max(wals, demp(q, 0, .8, D - .6, D)); samen = Math.max(samen, demp(q, .7, 1.5, D - 1, D - .4)); kop += TAU * Math.round(D * 1.4) * spinHoek((q - .3) / (D - .7)); }
      else if (soort === 'naast') { // zij aan zij, precies gelijk
        const w = demp(q, .3, 1, D - .5, D + .1), v1 = (q - .5) / (D - .9); vrij = Math.max(vrij, demp(q, 0, .5, D - .1, D + .5)); naastx = meng(.35, .74, demp(q, 0, .8, D - .3, D + .5)); mengPose(POSE.zit, w); mengPose(POSE.schroef, glad(.55, .68, v1) * w); ry += TAU * Math.round(D * 1.9) * spinHoek(v1); m.spin = Math.min(1, .3 + klem(v1, 0, 1)) * w;
      } else if (soort === 'worp') { // hij gooit haar vooruit: 2,5 toer, ze landt achterwaarts en kijkt hem aan
        const L = .86, voor = glad(-1.6, -.6, q), terug = glad(1.7, 2.9, q), w = voor * (1 - terug), h = klem(q / L, 0, 1); vrij = Math.max(vrij, w); wx = w; wv = Math.max(wv, w);
        if (zij) {
          wz = meng(.4, 1.42, glad(-.02, L + .1, q)) * w; mengPose(POSE.aanzet, demp(q, -.9, -.35, -.1, .04)); mengPose(POSE.lucht, demp(q, -.02, .16, L - .15, L + .02)); mengPose(POSE.landing, demp(q, L - .06, L + .12, 1.6, 2.2)); H.y += 4 * h * (1 - h) * .78 * los; ry += TAU * 2.5 * glad(-.04, L + .02, q) + Math.PI * glad(1.5, 2.3, q); if (q > 0 && q < L) m.spin = .8;
          if (q >= L && q < L + .2 && m.land !== `${IJS.n}w${a}`) { m.land = `${IJS.n}w${a}`; spat(m, 14); }
        } else { wz = -.06 * w; mengPose(POSE.worpbij, demp(q, -1, -.4, -.12, .08)); mengPose(POSE.worpna, demp(q, -.05, .16, .75, 1.4)); vast = demp(q, -1.1, -.6, .02, .12); wv = glad(-.02, L + .1, q); }
      } else if (soort === 'dood') { dood = demp(q, .5, 1.7, D - 1.8, D - .5); vrij = Math.max(vrij, demp(q, .2, .8, D - .6, D)); kop += TAU * 2 * glad(.4, D - .3, q); }
      else if (soort === 'buig') { mengPose(POSE.buiging, demp(q, .3, .8, 1.15, 1.6)); if (zij) { const w = demp(q, 0, .4, D - .4, D + .1); H.a[1] = [meng(H.a[1][0], -.15, w), meng(H.a[1][1], 1.5, w), meng(H.a[1][2], -.1, w)]; } }
    }
    wals *= los; hef *= los; dood *= los; x = s1 * meng(naastx, meng(.25, 0, zij ? 0 : hef), wals) * (1 - wx); z = wz; ry -= s1 * Math.PI / 2 * wals;
    if (wals > 0) { mengPose(POSE.stil, wals); if (v > .2) { const s = Math.sin(weg * .8); for (const k of [0, 1]) { const d = Math.max(0, (k ? s : -s) * s1), g = wals * Math.min(1, v) * (1 - hef); H.b[k][0] += d * .5 * g; H.b[k][1] += (.15 + d * .5) * g; } } }
    samen *= los; if (samen > 0) { H.b[0] = [meng(H.b[0][0], 1.05, samen), meng(H.b[0][1], .35, samen), .1]; H.b[1] = [meng(H.b[1][0], -.16, samen), meng(H.b[1][1], .3, samen), .02]; H.buk = meng(H.buk, .14, samen); H.hx = meng(H.hx, -.35, samen); m.spin = Math.max(m.spin, .8 * samen); }
    // handen: punten in het assenstelsel van het koppel
    const c = Math.cos(kop), sn = Math.sin(kop), punt = (k, px, py, pz, w) => { if (w <= 0) return; const d = HAND[k], X = VIJVER.x + cx + px * c + pz * sn, Z = VIJVER.z + cz - px * sn + pz * c; if (d.w > 0) d.p.lerp(VOORUIT.set(X, py, Z), w / (d.w + w)); else d.p.set(X, py, Z); d.w = Math.min(1, d.w + w); d.lok = false; };
    punt(binnen, 0, .92, .16, (1 - wals) * los * (1 - vrij)); const houd = wals * (1 - hef);
    if (!zij) { punt(0, .3, 1.13, .13, houd); punt(1, .02, 1.28, -.52, houd); } else { punt(1, -.24, 1.4, .15, houd); punt(0, .02, 1.28, -.52, houd); }
    if (vast > 0) { punt(0, -.13, 1.0, .36, vast * los); punt(1, .13, 1.0, .36, vast * los); }
    hefW = Math.max(hef, samen, dood);
    if (hef > 0) {
      const hy = meng(HEUP * m.s, 2.15, hef);
      if (zij) { // plank boven zijn hoofd, armen en benen gespreid
        const g = glad(.25, .95, hef); H.lx = 1.5 * g; H.buk = meng(H.buk, -.32, g); H.hx = meng(H.hx, -.75, g); H.lz *= 1 - g; H.a[0] = [.1, meng(H.a[0][1], 1.5, g), -.1]; H.a[1] = [.1, meng(H.a[1][1], 1.5, g), -.1]; H.b[0] = [meng(H.b[0][0], .3, g), .06, .34 * g]; H.b[1] = [meng(H.b[1][0], .12, g), meng(H.b[1][1], .9, glad(.7, 1, hef)), .1];
        x = meng(x, meng(.25, 0, hef) + Math.sin(H.lx) * HEUP * m.s, glad(0, .15, hef)); H.y = hy - HEUP * m.s * Math.cos(H.lx); m.los = hef; HAND[0].w *= 1 - g; HAND[1].w *= 1 - g; m.spin = .3 * hef;
      } else { const hx = meng(.25, 0, hef), G = hef; H.b[0][0] -= .12 * Math.sin(Math.PI * hef); punt(0, hx - .03, hy - .1, .12, G); punt(1, hx - .03, hy - .1, -.12, G); HAND[0].p.y = meng(HAND[0].p.y, hy - .1, G); HAND[1].p.y = meng(HAND[1].p.y, hy - .1, G); H.hx = meng(H.hx, -.35, hef); H.buk *= 1 - hef; }
    }
    if (dood > 0) { // dodenspiraal: hij draait diep op zijn punt, zij cirkelt achterover met het hoofd vlak boven het ijs
      const g = glad(.15, 1, dood); if (zij) { x = meng(x, 1.92, dood); H.lx = -1.2 * g; H.y += .04 * g; mengPose(POSE.boogterug, g); m.uit = 1.5 * g; m.spin = .25 * g; } else { x = meng(x, 0, dood); mengPose(POSE.pivot, g); }
      ry += Math.PI / 2 * glad(0, .5, dood); punt(0, meng(zij ? .1 : 0, .47, dood), meng(.95, .7, g), .1, 1 - .999 * (1 - glad(0, .3, dood)));
    }
    x = meng(x, s1 * .5, W); z *= los;
  }
  // in de bocht leunen, ook achterwaarts of zijwaarts
  const lw = (1 - rust1) * (1 - m.los) * (H.lx ? 0 : 1) * (1 - W) * (1 - hefW); H.lz -= lean * Math.cos(ry) * lw; H.lx += lean * Math.sin(ry) * lw * (Math.abs(H.lx) > .01 ? 0 : 1);
  if (W > 0) { mengPose(m.vrouw ? POSE.schroefHoog : POSE.schroef, W); H.y *= 1 - W; H.lx *= 1 - W; m.uit *= 1 - W; m.los *= 1 - W; for (const d of HAND) d.w *= 1 - W; ry += TAU * 9 * glad(0, 4.9, t - IJS.pir); m.spin = Math.max(m.spin, W); }
  const c = Math.cos(kop), s = Math.sin(kop); H.x = VIJVER.x + cx + x * c + z * s; H.z = VIJVER.z + cz - x * s + z * c; H.ry = kop + ry;
}
/* ---------- Schaatsers in de grote kerstshow ---------- */
// Eigen choreografie, gelijk met kshow.t (muziek: tel van 0,5 s vanaf 12). Rollen 0-5: drie koppels (hij, zij), 6-9: solisten.
// Vaste figuren liggen vast; de stukken ertussen worden glad en zonder botsingen uitgerekend. Alles in meters rond het midden van de vijver
const DANS_STAP = .1, DANS_R = 5.35, NAAR_BOOM = Math.atan2(15, -23.5), NAAR_ZAAL = Math.atan2(15, 46), draai2 = (x, z, h) => [x * Math.cos(h) + z * Math.sin(h), -x * Math.sin(h) + z * Math.cos(h)]; // z = vooruit in richting h, x = links
const DPLEK = { boog: [0, 6, 4, 2, 9, 5, 8, 3, 7, 1], ring: [2, 3, 7, 0, 6, 8, 5, 9, 4, 1], buiten: [5, 0, 2, 4, 1, 3], molen: [1, 2, 0, 3], wiel: [9, 8, 4, 1, 5, 3, 7, 6, 0, 2], ster: [0, 9, 3, 8, 6, 2, 1, 5, 4, 7], drie: [0, 2, 1], solo: [1, 0, 3, 2], h: [-2.232, 1.288, -1.757, NAAR_ZAAL, NAAR_ZAAL, NAAR_ZAAL], ringH: 0.186, buitenH: -1.838, molenH: -3.121, wielH: -2.802, sterH: 2.528, drieH: 2.091, soloH: 3.067 }; // wie waar staat in elke figuur: zo gekozen dat de wegen kort zijn
const DANSLIFT = [[38.3, 43.3, 1], [59.1, 62.5, .5]]; // [begin, einde, toeren]
let hartLijn = null; // halve hartvorm als puntenlijst, met lengte
function maakHart() {
  const P = []; for (let i = 0; i <= 240; i++) { const t = i / 240 * Math.PI, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.4; P.push([x * .296, y * .296]); }
  // voorafgegaan door een lus: cirkel rond (2,55, -.2), aan de binnenkant omhoog, dan door de inkeping de vorm in
  const c = [2.62, -.35], r = 1.92;
  const lus = []; for (let i = 0; i <= 300; i++) { const a = Math.PI + (300 - i) / 300 * TAU * 1.55; lus.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } // met de klok mee, eindigt links (binnenkant), gaat omhoog
  let Q = [...lus, [.68, .4], [.66, .95], [.62, 1.45], ...P.filter((p, i) => i > 34)]; 
  const dicht = l => { const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return s; }, her = (l, stap) => { const s = dicht(l), n = Math.round(s.at(-1) / stap), u = []; let j = 0; for (let i = 0; i <= n; i++) { const v = s.at(-1) * i / n; while (j < l.length - 2 && s[j + 1] < v) j++; const f = (v - s[j]) / Math.max(1e-6, s[j + 1] - s[j]); u.push([meng(l[j][0], l[j + 1][0], f), meng(l[j][1], l[j + 1][1], f)]); } return u; };
  Q = her(Q, .1); for (let k = 0; k < 60; k++) Q = Q.map((p, i) => i && i < Q.length - 1 ? [(Q[i - 1][0] + p[0] * 2 + Q[i + 1][0]) / 4, (Q[i - 1][1] + p[1] * 2 + Q[i + 1][1]) / 4] : p); Q = her(Q, .1);
  let kerf = 0, best = 9; Q.forEach((p, i) => { const d = Math.hypot(p[0] - .62, p[1] - 1.9); if (i > 60 && d < best) { best = d; kerf = i; } }); hartLijn = { Q, kerf: kerf * .1, L: (Q.length - 1) * .1 };
}
const opHart = s => { const q = klem(s / .1, 0, hartLijn.Q.length - 1.001), i = Math.floor(q), f = q - i, a = hartLijn.Q[i], b = hartLijn.Q[i + 1]; return [meng(a[0], b[0], f), meng(a[1], b[1], f)]; };
// Vaste figuren: plek van rol r op tijd T, of null als hij onderweg is
function figuurPlek(r, T) {
  const D = DPLEK; if (T >= 5.2 && T <= 11.9) { const n = D.boog[r], voor = n > 5, x = voor ? (n - 7.5) * 1.5 : (n - 2.5) * 1.42; return draai2(x, voor ? .75 - .05 * x * x : -.95 - .06 * x * x, NAAR_BOOM); }
  if (T >= 14 && T <= 16.4) { const a = D.ringH + D.ring[r] / 10 * TAU + .5 * (T - 14); return [Math.sin(a) * 4.5, Math.cos(a) * 4.5]; }
  if (T >= 18.3 && T <= 22) { if (r < 6) { const a = D.buitenH + D.buiten[r] / 6 * TAU + .5 * (T - 18.3); return [Math.sin(a) * 4.7, Math.cos(a) * 4.7]; } const a = D.molenH + D.molen[r - 6] / 4 * TAU - 1.05 * (T - 18.3); return [Math.sin(a) * 1.02, Math.cos(a) * 1.02]; }
  if (T >= 24.1 && T <= 27.5) { const n = D.wiel[r], a = D.wielH + (n > 4 ? Math.PI : 0) + .62 * (T - 24.1), R = .78 + (n % 5) * 1.0; return [Math.sin(a) * R, Math.cos(a) * R]; }
  if (T >= 29.7 && T <= 35.9) { const n = D.ster[r], buiten = n < 5, a = D.sterH + (n % 5) / 5 * TAU + (buiten ? 0 : Math.PI / 5), d = glad(34.3, 35.9, T), R = buiten ? meng(4.75, 3.35, d) : meng(2.15, 1.05, d); return [Math.sin(a) * R, Math.cos(a) * R]; }
  if (T >= 38.2 && T <= 43.5) { if (r < 6) { const k = r >> 1, a = D.drieH + D.drie[k] / 3 * TAU, [x, z] = draai2((r % 2 ? 1 : -1) * .35, 0, koppelKop(k, T)); return [Math.sin(a) * 2.35 + x, Math.cos(a) * 2.35 + z]; } const a = D.soloH + D.solo[r - 6] / 4 * TAU + .47 * (T - 38.2); return [Math.sin(a) * 5.12, Math.cos(a) * 5.12]; }
  if (T >= 46.2 && T <= 57.4) { // twee spiegelende slierten, samen een hart
    if (!hartLijn) maakHart(); const zij = HARTZIJ[r], j = HARTNR[r], H = hartLijn, eind = H.L - H.kerf, s1 = H.kerf + eind * (.9 - j * .2), s0 = H.kerf - 12.9 - j * 1.12, u = klem((T - 51.4) / 5.9, 0, 1), a = s0 + 2.35 * 5.2, s = T < 51.4 ? s0 + 2.35 * (T - 46.2) : (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * 5.9 * 2.35 + (3 * u * u - 2 * u ** 3) * s1, [x, y] = opHart(s); return draai2(-x * zij, -y, NAAR_ZAAL); }
  if (T >= 59.1 && T <= 70) { const k = r >> 1; if (r < 6) { const [ax, az] = hartRust(k * 2), [bx, bz] = hartRust(k * 2 + 1), [x, z] = draai2((r % 2 ? 1 : -1) * .35, 0, koppelKop(k, T)); return [(ax + bx) / 2 * .92 + x, (az + bz) / 2 * .92 + z]; } return hartRust(r); }
  return null;
}
const HARTZIJ = [-1, -1, 1, 1, 1, -1, -1, 1, 1, -1], HARTNR = [2, 1, 2, 1, 0, 0, 3, 3, 4, 4]; // welke helft, en de hoeveelste in de sliert (0 rijdt voorop, tot aan de punt)
const hartRust = r => figuurPlek(r, 57.4);
const koppelKop = (k, T) => { const [a, b, n] = T < 50 ? DANSLIFT[0] : DANSLIFT[1]; return (T < 50 ? DPLEK.h[k] : DPLEK.h[k + 3] - Math.PI * n) + TAU * n * glad(a + .4, b - .3, T); };

// Planner: vult de open stukken met vloeiende bogen en houdt iedereen uit elkaar (partners mogen dichterbij)
function planBanen(X, vast, n, van = 0, tot = 130, minA = .98, minP = .62, rondes = 130) { // X[r] = Float64Array(2n), vast[r][k] = 1 als het punt vastligt. Kan in stukken: geeft de volgende ronde terug, of 0 als het klaar is
  const R = X.length, duw = X.map(() => new Float64Array(2 * n)), G = [1, .92, .74, .52, .32, .16, .07];
  const glij = (nr) => { for (let q = 0; q < nr; q++) for (let r = 0; r < R; r++) { const x = X[r], v = vast[r]; for (let k = 2; k < n - 2; k++) if (!v[k]) for (let c = 0; c < 2; c++) { const i = 2 * k + c; x[i] += ((4 * (x[i - 2] + x[i + 2]) - x[i - 4] - x[i + 4]) / 6 - x[i]) * .7; } } };
  for (let ronde = van; ronde < tot; ronde++) {
    duw.forEach(d => d.fill(0)); let raak = 0; for (let k = 0; k < n; k++) for (let a = 0; a < R; a++) for (let b = a + 1; b < R; b++) { const va = vast[a][k], vb = vast[b][k]; if (va && vb) continue; const dx = X[a][2 * k] - X[b][2 * k], dz = X[a][2 * k + 1] - X[b][2 * k + 1], m = (a < 6 && b === a + 1 && a % 2 === 0 ? minP : minA) + .06, d2 = dx * dx + dz * dz; if (d2 >= m * m) continue; raak++; const d = Math.sqrt(d2) || .01, f = (m - d) / d * .5, wa = va ? 0 : vb ? 2 : 1, wb = vb ? 0 : va ? 2 : 1;
      for (let j = -6; j <= 6; j++) { const i = k + j; if (i < 0 || i >= n) continue; const g = G[Math.abs(j)] * f * .3; duw[a][2 * i] += dx * g * wa; duw[a][2 * i + 1] += dz * g * wa; duw[b][2 * i] -= dx * g * wb; duw[b][2 * i + 1] -= dz * g * wb; } }
    for (let r = 0; r < R; r++) for (let k = 0; k < n; k++) if (!vast[r][k]) { const i = 2 * k; let dx = duw[r][i], dz = duw[r][i + 1]; if (dx * dx + dz * dz > .0143) { const l = Math.hypot(dx, dz); if (l > .12) { dx *= .12 / l; dz *= .12 / l; } } X[r][i] += dx; X[r][i + 1] += dz; if (X[r][i] ** 2 + X[r][i + 1] ** 2 < DANS_R * DANS_R - .01) continue; const q = Math.hypot(X[r][i], X[r][i + 1]); if (q > DANS_R) { X[r][i] *= DANS_R / q; X[r][i + 1] *= DANS_R / q; } }
    if (!raak && ronde > 3) return 0; glij(ronde < rondes - 12 ? 3 : 1);
  }
  return tot < rondes ? tot : 0;
}
const vulGat = (x, a, b, h) => { // a, b = laatste en eerste vaste punt; vijfdegraads boog met gelijke snelheid aan de randen
  const d = (b - a) * h; for (let c = 0; c < 2; c++) { const p0 = x[2 * a + c], p1 = x[2 * b + c], v0 = (p0 - x[2 * a - 2 + c]) / h, v1 = (x[2 * b + 2 + c] - p1) / h; for (let k = a + 1; k < b; k++) { const u = (k - a) / (b - a), u3 = u ** 3, u4 = u3 * u, u5 = u4 * u; x[2 * k + c] = p0 * (1 - 10 * u3 + 15 * u4 - 6 * u5) + v0 * d * (u - 6 * u3 + 8 * u4 - 3 * u5) + v1 * d * (-4 * u3 + 7 * u4 - 3 * u5) + p1 * (10 * u3 - 15 * u4 + 6 * u5); } }
};
// Alle banen van de show; wordt bij het opwarmen in stukjes uitgerekend, of meteen als de show al start
const IJSDANS = { X: null, vast: null, gat: [], n: 646, aan: null, licht: 0, rollen: null };
function dansKlaar(alles = true) {
  const n = IJSDANS.n; if (!IJSDANS.X) { IJSDANS.X = []; IJSDANS.vast = [];
    for (let r = 0; r < 10; r++) { const x = new Float64Array(2 * n), v = new Uint8Array(n); for (let k = 0; k < n; k++) { const p = figuurPlek(r, k * DANS_STAP + 1e-6); if (p) { x[2 * k] = p[0]; x[2 * k + 1] = p[1]; v[k] = 1; } } for (let k = 0; k < 52; k++) { x[2 * k] = x[104]; x[2 * k + 1] = x[105]; v[k] = 1; } IJSDANS.X.push(x); IJSDANS.vast.push(v); }
    for (let k = 1; k < n; k++) if (IJSDANS.vast.some(v => !v[k]) && IJSDANS.vast.every(v => v[k - 1])) { let b = k; while (IJSDANS.vast.some(v => !v[b])) b++; IJSDANS.gat.push([k - 1, b, 0]); k = b; } if (!alles) return false; }
  while (IJSDANS.gat.length) { const G = IJSDANS.gat[0], [a, b, ronde] = G, van = a - 3, m = b - a + 7; if (!ronde) for (let r = 0; r < 10; r++) { let i = a; while (i < b) { if (IJSDANS.vast[r][i + 1]) { i++; continue; } let j = i + 1; while (!IJSDANS.vast[r][j]) j++; vulGat(IJSDANS.X[r], i, j, DANS_STAP); i = j; } } G[2] = planBanen(IJSDANS.X.map(x => x.subarray(2 * van, 2 * (van + m))), IJSDANS.vast.map(v => v.subarray(van, van + m)), m, ronde, alles ? 130 : Math.min(130, ronde + 14)); if (!G[2]) IJSDANS.gat.shift(); if (!alles) return IJSDANS.gat.length === 0; }
  return true;
}
// Kijkrichting: schaatsen glijden vooruit of achteruit in de rijrichting; wie bijna stilstaat, draait naar zijn rusthouding
function richtingen(X, n, rust, achter, h0) {
  return X.map((x, r) => { const u = new Float64Array(n); let h = h0(r); for (let k = 0; k < n; k++) { const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), vx = (x[2 * b] - x[2 * a]) / (b - a) / DANS_STAP, vz = (x[2 * b + 1] - x[2 * a + 1]) / (b - a) / DANS_STAP, v = Math.hypot(vx, vz), vastH = rust(r, k * DANS_STAP); let d = vastH && vastH[1] ? vastH[0] : v > .5 ? Math.atan2(vx, vz) + (achter(r, k * DANS_STAP) ? Math.PI : 0) : vastH ? vastH[0] : h; h += Math.atan2(Math.sin(d - h), Math.cos(d - h)); u[k] = h; }
    let w = u; for (let q = 0; q < 3; q++) { const y = new Float64Array(n); for (let k = 0; k < n; k++) { let s = 0, g = 0; for (let j = -2; j <= 2; j++) { const i = klem(k + j, 0, n - 1), e = 3 - Math.abs(j); s += w[i] * e; g += e; } y[k] = s / g; } w = y; } return w; });
}
const rustHoek = (r, T) => { if (T < 12) return [NAAR_BOOM]; const k = r >> 1; if (r < 6 && (T > DANSLIFT[0][0] - .4 && T < DANSLIFT[0][1] + .2 || T > DANSLIFT[1][0] - .4 && T < 64.6)) return [koppelKop(k, T), 1]; if (T > 28 && T < 36.6) { const n = DPLEK.ster[r]; return [DPLEK.sterH + (n % 5) / 5 * TAU + (n < 5 ? 0 : Math.PI / 5), T > 29.8 && T < 35.9]; } if (T > 56) return [NAAR_ZAAL]; return null; };
const dP = { x: 0, z: 0, vx: 0, vz: 0, kop: 0, dk: 0 };
function baanPunt(P, r, T, uit = dP) { // gladde kromme door de punten
  let x = P.X[r], n = P.n, s = klem(T / DANS_STAP, 0, n - 1.001), k = Math.floor(s), f = s - k, a = Math.max(0, k - 1), d = Math.min(n - 1, k + 2), f2 = f * f, f3 = f2 * f, w0 = -.5 * f3 + f2 - .5 * f, w1 = 1.5 * f3 - 2.5 * f2 + 1, w2 = -1.5 * f3 + 2 * f2 + .5 * f, w3 = .5 * f3 - .5 * f2, g0 = k ? 0 : 1, g3 = k + 2 < n ? 0 : 1, d0 = (-1.5 * f2 + 2 * f - .5) / DANS_STAP, d1 = (4.5 * f2 - 5 * f) / DANS_STAP, d2 = (-4.5 * f2 + 4 * f + .5) / DANS_STAP, d3 = (1.5 * f2 - f) / DANS_STAP;
  if (g0) { w1 += 2 * w0; w2 -= w0; w0 = 0; d1 += 2 * d0; d2 -= d0; d0 = 0; } if (g3) { w2 += 2 * w3; w1 -= w3; w3 = 0; d2 += 2 * d3; d1 -= d3; d3 = 0; } // aan het begin en einde loopt de baan rechtdoor
  uit.x = x[2 * a] * w0 + x[2 * k] * w1 + x[2 * k + 2] * w2 + x[2 * d] * w3; uit.z = x[2 * a + 1] * w0 + x[2 * k + 1] * w1 + x[2 * k + 3] * w2 + x[2 * d + 1] * w3; uit.vx = x[2 * a] * d0 + x[2 * k] * d1 + x[2 * k + 2] * d2 + x[2 * d] * d3; uit.vz = x[2 * a + 1] * d0 + x[2 * k + 1] * d1 + x[2 * k + 3] * d2 + x[2 * d + 1] * d3;
  const h = P.kop[r]; uit.kop = h[a] * w0 + h[k] * w1 + h[k + 1] * w2 + h[d] * w3; uit.dk = h[a] * d0 + h[k] * d1 + h[k + 1] * d2 + h[d] * d3; return uit;
}
const armen = (w, a, b = a) => { if (w <= 0) return; for (let i = 0; i < 3; i++) { H.a[0][i] = meng(H.a[0][i], a[i], w); H.a[1][i] = meng(H.a[1][i], b[i], w); } };
const HOOG = [-.18, 2.62, -.18], WIJD = [-.1, 1.5, -.12], SCHUIN = [-.35, 2.05, -.2];
const eindHand = (k, x, y, z, w) => { if (w <= 0) return; const d = HAND[k]; x += VIJVER.x; z += VIJVER.z; if (d.w > 0) d.p.lerp(VOORUIT.set(x, y, z), w / (d.w + w)); else d.p.set(x, y, z); d.w = Math.min(1, d.w + w); d.lok = false; };
function hup(m, q, hoog = .34, L = .52) { // sprong recht omhoog, op de tel
  if (q < -.7 || q > 1.2) return; const door = demp(q, -.42, -.1, -.06, .06) + demp(q, L - .02, L + .1, L + .16, L + .5) * .9; H.b[0] = [H.b[0][0] - .62 * door, H.b[0][1] + 1.2 * door, H.b[0][2]]; H.b[1] = [H.b[1][0] - .62 * door, H.b[1][1] + 1.2 * door, H.b[1][2]]; H.buk += .24 * door; const h = klem(q / L, 0, 1); H.y += 4 * h * (1 - h) * hoog; if (q < -.4) m.land = null; if (q >= L && m.land !== 'hup') { m.land = 'hup'; spat(m, 8); }
}
function dansHouding(m, r, T, P) { // houding op tijd T van de show
  const p = baanPunt(P, r, T), v = Math.hypot(p.vx, p.vz), vooruit = p.vx * Math.sin(p.kop) + p.vz * Math.cos(p.kop), px = p.x, pz = p.z, kop = p.kop, D = DPLEK, solo = r > 5, zij = !solo && r % 2 === 1, k2 = r >> 1; let x = 0, z = 0, ry = 0, hef = 0, wals = 0;
  m.spin = m.uit = m.los = 0; slagen(Math.PI * (T - 12) + (solo && T > 17 && T < 23 ? Math.PI : 0), glad(.3, 2, v) * (vooruit < 0 ? .45 : .92), klem(p.dk / 1.2, -1, 1) * Math.sign(vooruit || 1)); mengPose(POSE.stil, 1 - glad(.1, .8, v));
  const rustig_ = 1 - glad(.1, .8, v); H.lz += Math.sin(T * 1.1 + r) * .012 * rustig_;
  // aftellen, meeglijden met het licht in de boom, en samen de lucht in als de ster aangaat
  if (T < 13) { let tel = 0; for (const q of SHOW.telT.slice(0, 3)) { tel = Math.max(tel, demp(T - q, -.26, .02, .32, .8)); const d = demp(T - q, -.5, -.28, -.22, .02) + demp(T - q, .1, .25, .3, .6) * .4; for (const k of [0, 1]) { H.b[k][0] -= .3 * d; H.b[k][1] += .58 * d; } } armen(tel, HOOG); H.hx -= .2 * glad(3.5, 4.5, T) * (1 - glad(11.9, 12.5, T)); const li = glad(8.3, 11.3, T) * (1 - glad(12.1, 13, T)); armen(li, [-.45, meng(.7, 2.55, glad(8.4, 11.4, T)), -.2]); H.hx -= .25 * li; if (T > 10.6) hup(m, T - 11.42, .42); }
  // ring met een golf van armen, daarna twee kringen tegen elkaar in, dan het grote wiel
  if (T > 12.4 && T < 24) { armen(demp(T, 12.6, 13.6, 17.4, 18.2), WIJD); const golf_ = 13.75 + D.ring[r] * .25; armen(demp(T - golf_, 0, .22, .3, .75), HOOG); armen(demp(T - golf_ - 2.5, 0, .22, .3, .75) * (T < 18.5 ? 1 : 0), HOOG); }
  if (T > 17.5 && T < 24) { if (solo) { const w = demp(T, 17.9, 18.6, 21.9, 22.4); armen(w, WIJD); eindHand(0, 0, 1.22, 0, w); } else { armen(demp(T, 17.8, 18.4, 22, 22.8), WIJD); ry += sprong(m, T - 18.98 - D.buiten[r] * .5, 'spreid'); } }
  if (T > 23 && T < 30.5) { const w = demp(T, 23.7, 24.3, 27.2, 27.65), n = D.wiel[r]; armen(w, WIJD); for (const [k, s] of [[1, -1], [0, 1]]) { const m2 = n % 5 + s, ander = m2 < 0 ? D.wiel.indexOf(n > 4 ? 0 : 5) : m2 > 4 ? -1 : D.wiel.indexOf(n + s); if (ander < 0) armen(0, WIJD); else { const q = baanPunt(P, ander, T, dP2); eindHand(k, (px + q.x) / 2, 1.08, (pz + q.z) / 2, w); } } armen(demp(T, 27.65, 28, 28.5, 29.3), HOOG); armen(demp(T, 28.9, 29.6, 30.6, 31), WIJD); }
  // vuurwerk: ster open, samen tollen, ster dicht
  if (T > 30 && T < 37.8) { const q = T - 30.9, L = 3.2, buiten = D.ster[r] < 5, w = demp(q, .1, .7, L - .45, L + .05), v1 = (q - .25) / (L - .5); if (w > 0) { mengPose(buiten ? POSE.camel : POSE.zit, w); mengPose(buiten ? POSE.zit : POSE.camel, demp(v1, .32, .42, 1, 1.1) * w); mengPose(m.vrouw ? POSE.schroefHoog : POSE.schroef, glad(.62, .74, v1) * w); m.spin = Math.min(1, .35 + klem(v1, 0, 1)) * w; } ry += spinHoek(v1) * TAU * 6; armen(demp(T, 33.75, 34.05, 34.4, 35), HOOG); armen(demp(T, 34.5, 35.2, 35.8, 36.4), [-1.15, .3, -.35]); armen(demp(T, 36.6, 37, 37.4, 38), HOOG); }
  if (solo && T > 37.8 && T < 46) { mengPose(POSE.spiraal, demp(T, 38.5, 39.2, 40, 40.5)); ry += sprong(m, T - [41, 41.5, 42, 43][r - 6], 'axel'); }
  if (T > 43.2 && T < 46) armen(demp(T, 43.7, 44, 44.6, 45.4), HOOG);
  // kalme sliert en hart: armen als vleugels die door de rij golven
  if (T > 45 && T < 58.6) { const j = HARTNR[r], w = demp(T, 45.4, 46.4, 57, 58.2), s = Math.sin(Math.PI * (T - 46) / 2 - j * .55); armen(w, [-.12 - .1 * s, 1.42 + .42 * s, -.16], [-.12 - .1 * s, 1.42 + .42 * s, -.16]); H.buk *= 1 - w * .35; mengPose(POSE.spiraal, demp(T, 53.6 + j * .12, 54.4 + j * .12, 55.4 + j * .1, 56 + j * .1) * glad(.8, 1.3, v)); }
  // slot: heffen en tollen, alle armen omhoog bij het laatste salvo, en een buiging
  if (solo && T > 57.6) { const q = T - 58.15, L = 1.8, w = demp(q, .05, .4, L - .3, L - .02), v1 = klem((q - .1) / (L - .15), 0, 1); mengPose(m.vrouw ? POSE.schroefHoog : POSE.schroef, w); m.spin = Math.max(m.spin, .9 * w); ry += spinHoek(v1) * TAU * 4; hup(m, T - 60.02, .4); }
  if (T > 57.6) armen(demp(T, 59.75, 60.05, 61.9, 62.5) * (solo ? 1 : 0), HOOG);
  if (!solo) for (const [a, b] of DANSLIFT) { // hij tilt haar boven zijn hoofd: assenstelsel van het koppel, zij links van hem (x > 0)
    if (T < a || T > b) continue; const kort = a > 50, q = T - a, L = b - a; wals = demp(q, 0, kort ? .45 : .7, L - .6, L); hef = kort ? demp(q, .25, 1.05, L - 1.2, L - .3) : demp(q, .7, 1.75, L - 1.6, L - .5); const s1 = zij ? 1 : -1, kk = koppelKop(k2, T), c = Math.cos(kk), sn = Math.sin(kk), o = baanPunt(P, zij ? r - 1 : r + 1, T, dP2), mx = (px + o.x) / 2, mz = (pz + o.z) / 2; x = s1 * meng(.35, meng(.25, 0, zij ? 0 : hef), wals); ry -= s1 * Math.PI / 2 * wals; mengPose(POSE.stil, wals);
    const punt = (k, X, Y, Z, w) => eindHand(k, mx + X * c + Z * sn, Y, mz - X * sn + Z * c, w), houd = wals * (1 - hef); if (!zij) { punt(0, .3, 1.13, .13, houd); punt(1, .02, 1.28, -.52, houd); } else { punt(1, -.24, 1.4, .15, houd); punt(0, .02, 1.28, -.52, houd); }
    if (hef > 0) { const hy = meng(HEUP * m.s, 2.15, hef);
      if (zij) { const g = glad(.25, .95, hef); H.lx = 1.5 * g; H.buk = meng(H.buk, -.32, g); H.hx = meng(H.hx, -.75, g); H.lz *= 1 - g; H.a[0] = [.1, meng(H.a[0][1], 1.5, g), -.1]; H.a[1] = [.1, meng(H.a[1][1], 1.5, g), -.1]; H.b[0] = [meng(H.b[0][0], .3, g), .06, .34 * g]; H.b[1] = [meng(H.b[1][0], .12, g), meng(H.b[1][1], .9, glad(.7, 1, hef)), .1]; x = meng(x, meng(.25, 0, hef) + Math.sin(H.lx) * HEUP * m.s, glad(0, .15, hef)); H.y = hy - HEUP * m.s * Math.cos(H.lx); m.los = hef; HAND[0].w *= 1 - g; HAND[1].w *= 1 - g; m.spin = .3 * hef; }
      else { const hx = meng(.25, 0, hef); punt(0, hx - .03, hy - .1, .12, hef); punt(1, hx - .03, hy - .1, -.12, hef); HAND[0].p.y = meng(HAND[0].p.y, hy - .1, hef); HAND[1].p.y = meng(HAND[1].p.y, hy - .1, hef); H.hx = meng(H.hx, -.35, hef); H.buk *= 1 - hef; } }
    H.x = VIJVER.x + mx + x * c; H.z = VIJVER.z + mz - x * sn; H.ry = kop + ry; return; }
  mengPose(POSE.slot, demp(T, 62.6, 62.9, 64.2, 64.6) * .8); mengPose(POSE.buiging, demp(T, 62.8, 63.15, 63.45, 63.85));
  H.lz -= Math.atan(v * p.dk / 9.8) * Math.sign(vooruit || 1) * (1 - m.spin); H.x = VIJVER.x + px; H.z = VIJVER.z + pz; H.ry = kop + ry;
}
const dP2 = { ...dP };
const glijHouding = (m, r, P, T) => { const p = baanPunt(P, r, T), v = Math.hypot(p.vx, p.vz); m.spin = m.uit = m.los = 0; slagen(Math.PI * T * 1.05 + r, glad(.3, 2, v) * .9, klem(p.dk / 1.2, -1, 1)); mengPose(POSE.stil, 1 - glad(.1, .8, v)); H.lz -= Math.atan(v * p.dk / 9.8); H.x = VIJVER.x + p.x; H.z = VIJVER.z + p.z; H.ry = p.kop; };
const nulHouding = m => { rust(); HAND[0].w = HAND[1].w = 0; m.los = m.spin = m.uit = 0; };
const vorm_ = () => ({ g: new Float64Array(10), a: [[0, 0, 0], [0, 0, 0]], b: [[0, 0, 0], [0, 0, 0]], h: [new V3(), new V3()], hw: [0, 0], s: [0, 0, 0], lok: [false, false] }), vA = vorm_();
function neemHouding(m, o) { o.g.set([H.x, H.z, H.y, H.ry, H.lx, H.lz, H.hx, H.hy, H.romp, H.buk]); for (const k of [0, 1]) { for (let i = 0; i < 3; i++) { o.a[k][i] = H.a[k][i]; o.b[k][i] = H.b[k][i]; } o.h[k].copy(HAND[k].p); o.hw[k] = HAND[k].w; o.lok[k] = HAND[k].lok; } o.s = [m.los, m.spin, m.uit || 0]; }
function mengHouding(m, o, w) { // w = aandeel van de huidige houding, de rest komt uit o. De plek blijft die van de huidige baan
  const l = (a, b) => meng(b, a, w); H.y = l(H.y, o.g[2]); let dh = Math.atan2(Math.sin(H.ry - o.g[3]), Math.cos(H.ry - o.g[3])); if (m.dhVan === IJSDANS.aan && m.dhDeel === o.deel) dh += TAU * Math.round((m.dh - dh) / TAU); m.dh = dh; m.dhVan = IJSDANS.aan; m.dhDeel = o.deel; H.ry = o.g[3] + dh * w; H.lx = l(H.lx, o.g[4]); H.lz = l(H.lz, o.g[5]); H.hx = l(H.hx, o.g[6]); H.hy = l(H.hy, o.g[7]); H.romp = l(H.romp, o.g[8]); H.buk = l(H.buk, o.g[9]); for (const k of [0, 1]) { for (let i = 0; i < 3; i++) { H.a[k][i] = l(H.a[k][i], o.a[k][i]); H.b[k][i] = l(H.b[k][i], o.b[k][i]); } const d = HAND[k], w1 = d.w * w, w2 = o.hw[k] * (1 - w); if (w2 > 0) { if (w1 > .001 && d.lok === o.lok[k]) d.p.lerp(o.h[k], w2 / (w1 + w2)); else if (w2 > w1) { d.p.copy(o.h[k]); d.lok = o.lok[k]; } } d.w = w1 + w2; } m.los = l(m.los, o.s[0]); m.spin = l(m.spin, o.s[1]); m.uit = l(m.uit || 0, o.s[2]);
}
const dansers = () => IJSDANS.rollen ||= [1, 4, 6].flatMap(q => [0, 1].map(z => mensen.find(m => m.soort === 'schaats' && m.plek === q && m.paar === z))).concat([0, 2, 3, 5].map(q => mensen.find(m => m.soort === 'schaats' && m.plek === q))), lusOp = (m, u) => { const o = IJS.u; IJS.u = ((u % IJS.C) + IJS.C) % IJS.C; nulHouding(m); IJS.stilte = true; schaatsLus(m, uTijd.value); IJS.stilte = false; IJS.u = o; return [H.x - VIJVER.x, H.z - VIJVER.z, H.ry]; };
// Baan van waar ieder nu is naar een nieuw doel: begin en einde zijn elk vier punten, zodat ook de snelheid klopt
function reisBaan(begin, eind, n, rest, kopVan, kopNaar) {
  const X = [], vast = []; for (let r = 0; r < 10; r++) { const x = new Float64Array(2 * n), v = new Uint8Array(n); for (let k = 0; k < 3; k++) { [x[2 * k], x[2 * k + 1]] = begin(r, k * DANS_STAP); v[k] = 1; const i = n - 3 + k; [x[2 * i], x[2 * i + 1]] = eind(r, k * DANS_STAP); v[i] = 1; } vulGat(x, 2, n - 3, DANS_STAP); X.push(x); vast.push(v); }
  planBanen(X, vast, n); return X;
}
const schaatstAchter = (r, T) => T > 34 && T < 36.3;
function dansKop() { if (IJSDANS.X && !IJSDANS.gat.length) IJSDANS.kop0 ||= richtingen(IJSDANS.X, IJSDANS.n, rustHoek, schaatstAchter, () => NAAR_BOOM); } // kijkrichtingen van de vaste banen, op voorhand
function kopVan(X, h0) { // enkel het begin (tot 12,4 s) hangt af van waar iedereen vertrekt, de rest is op een aantal volle toeren na gelijk
  dansKop(); const V = 124, kop = richtingen(X, V + 12, rustHoek, schaatstAchter, h0); return IJSDANS.kop0.map((k0, r) => { const k = k0.slice(), d = TAU * Math.round((kop[r][V] - k0[V]) / TAU); for (let i = V; i < k.length; i++) k[i] += d; k.set(kop[r].subarray(0, V)); return k; });
}
function startDans(dt) {
  dansKlaar(); const D = dansers(), oud = IJSDANS.aan, T0 = kshow.t, u0 = IJS.u + dt - T0, k0 = Math.max(0, Math.floor(T0 / DANS_STAP)), k1 = Math.min(117, Math.max(52, k0 + 44)), reist = T0 < 7.4, begin = oud ? (r, s) => { const p = baanPunt(oud.P, r, oud.t + dt - T0 + s); return [p.x, p.z, p.kop]; } : (r, s) => lusOp(D[r], u0 + s);
  const XX = IJSDANS.X.map(x => x.slice()); if (reist) { const X = reisBaan((r, s) => begin(r, k0 * DANS_STAP + s), (r, s) => { const k = 2 * (k1 + Math.round(s / DANS_STAP)); return [IJSDANS.X[r][k], IJSDANS.X[r][k + 1]]; }, k1 - k0 + 3); XX.forEach((y, r) => { y.set(X[r], 2 * k0); for (let k = 0; k < k0; k++) { y[2 * k] = X[r][0]; y[2 * k + 1] = X[r][1]; } }); }
  const P = { X: XX, n: IJSDANS.n, kop: kopVan(XX, r => begin(r, T0)[2]) }; IJSDANS.aan = { soort: 'show', P, t: T0, t0: reist ? T0 : T0 - 2, u0, van: oud && { P: oud.P, t: oud.t + dt - T0 } };
}
function stopDans() { // zoek een moment in de gewone ijsshow waar iedereen dichtbij is, en glijd daar vloeiend naartoe
  const D = dansers(), oud = IJSDANS.aan, T0 = oud.t, duur = 6.2, n = 65, nu = D.map((_, r) => { const p = baanPunt(oud.P, r, T0); return [p.x, p.z, p.vx, p.vz]; }); let best = 0, laag = 1e9;
  for (let u = 0; u < 40; u += 1) { let c = 0; const e = u + duur; for (const K of KUNSTEN) for (const [soort, a, b] of K) if (soort !== 'wals' && soort !== 'spiraal' && soort !== 'adelaar' && soort !== 'bauer') for (const q of [e - 40, e, e + 40]) if (q > a - 1.2 && q < b + (soort === 'worp' ? 2.6 : /axel|dubbel|spreid/.test(soort) ? 1.6 : .4)) c += /lift|dood|worp|spin/.test(soort) ? 40 : 14; if (c >= laag) continue; for (let r = 0; r < 10; r++) { const p = lusOp(D[r], e); const l = Math.hypot(p[0] - nu[r][0] - nu[r][2] * .8, p[1] - nu[r][1] - nu[r][3] * .8); c += l * l + 6 * Math.max(0, l - 5.5) ** 2; } if (c < laag) { laag = c; best = u; } }
  const X = reisBaan((r, s) => { const p = baanPunt(oud.P, r, T0 + s); return [p.x, p.z]; }, (r, s) => lusOp(D[r], best + duur + s), n);
  IJSDANS.aan = { soort: 'uit', P: { X, n, kop: richtingen(X, n, () => null, () => false, r => baanPunt(oud.P, r, T0).kop) }, t: 0, duur, u1: best, van: { P: oud.P, t: T0, show: oud.soort === 'show' } };
}
function schaatsHouding(m, t) {
  const A = IJSDANS.aan; if (!A) { schaatsLus(m, t); return; } const r = dansers().indexOf(m);
  if (A.soort === 'show') { const w = glad(A.t0, A.t0 + 1.3, A.t); if (w < 1) { if (A.van) glijHouding(m, r, A.van.P, Math.min(A.van.t + A.t, (A.van.P.n - 1) * DANS_STAP)); else { const o = IJS.u; IJS.u = (((A.u0 + A.t) % IJS.C) + IJS.C) % IJS.C; schaatsLus(m, t); IJS.u = o; } neemHouding(m, vA); vA.deel = 0; nulHouding(m); } dansHouding(m, r, A.t, A.P); if (w < 1) mengHouding(m, vA, w); return; }
  const w0 = glad(0, 1.2, A.t), w1 = glad(A.duur - 1.2, A.duur, A.t); if (w0 < 1) { if (A.van.show) dansHouding(m, r, Math.min(A.van.t + A.t, 64.4), A.van.P); else glijHouding(m, r, A.van.P, A.van.t + A.t); neemHouding(m, vA); vA.deel = 1; const o = baanPunt(A.van.P, r, Math.min(A.van.t + A.t, (A.van.P.n - 1) * DANS_STAP)), ox = (H.x - VIJVER.x - o.x) * (1 - w0), oz = (H.z - VIJVER.z - o.z) * (1 - w0); nulHouding(m); glijHouding(m, r, A.P, A.t); mengHouding(m, vA, w0); H.x += ox; H.z += oz; }
  else if (w1 > 0) { glijHouding(m, r, A.P, A.t); const X = H.x, Z = H.z; neemHouding(m, vA); vA.deel = 2; nulHouding(m); schaatsLus(m, t); mengHouding(m, vA, w1); H.x = X; H.z = Z; } else glijHouding(m, r, A.P, A.t);
}

// Licht: lichtstaafjes in de handen, een zachte gloed rond ieder en een spoor op het ijs
const ijsLicht = { n: 26, w: 0 };
{
  const n = ijsLicht.n * 10 + 150, g = new THREE.BufferGeometry(); for (const [k, d] of [['position', 3], ['kleur', 3], ['maat', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * d), d).setUsage(THREE.DynamicDrawUsage));
  const p = ijsLicht.punten = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSchaal }, vertexShader: 'attribute vec3 kleur; attribute float maat; uniform float uSchaal; varying vec3 vK; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(maat*uSchaal/-mv.z,2.,uSchaal*.3); vK=kleur; }',
    fragmentShader: 'varying vec3 vK; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(vK*pow(1.-d,2.2),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); p.frustumCulled = false; p.visible = false; p.renderOrder = 4; scene.add(p);
  const s = ijsLicht.staaf = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.018, .26, 2, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 20), c = new THREE.Color('#fff'); s.frustumCulled = false; s.visible = false; for (let i = 0; i < 20; i++) s.setColorAt(i, c); scene.add(s);
  const v = ijsLicht.vlak = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 10); { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.4, '#777'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); v.material.map = new THREE.CanvasTexture(k); } for (let i = 0; i < 10; i++) v.setColorAt(i, c); v.frustumCulled = false; v.visible = false; scene.add(v);
}
const hartKop = T => { const u = klem((T - 51.4) / 5.9, 0, 1), a = hartLijn.kerf - .68; return T < 51.4 ? a - 2.35 * (51.4 - T) : T > 57.3 ? hartLijn.L + 2 : (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * 13.865 + (3 * u * u - 2 * u ** 3) * (hartLijn.L + .3); }; // hoever de voorste het hart getekend heeft
const ijK = new THREE.Color(), ijW = new THREE.Color('#ffffff'), ijM = new THREE.Matrix4();
// 's nachts, buiten het feest: ieder een warm lampje in elke hand, een zachte lichtvlek onder zich op het ijs en een kort spoor
function nachtIjs(L, w, dt) {
  const D = dansers(), P = L.punten.geometry.attributes, nieuw = (L.spoorT = (L.spoorT || 0) + dt) >= .07; if (nieuw) L.spoorT = 0; let i = 0; const zet = (x, y, z, m, s) => { P.position.setXYZ(i, x, y, z); P.kleur.setXYZ(i, ijK.r * s, ijK.g * s, ijK.b * s); P.maat.setX(i++, m); };
  D.forEach((m, r) => { ijK.set(['#ffb347', '#59b8ff', '#ff5f7e', '#ffb347', '#5fe0a0', '#ffb347', '#59b8ff'][r < 6 ? r >> 1 : r - 3]); const S = m.lichtspoor ||= []; if (nieuw) { S.unshift([m.px, m.pz]); if (S.length > 18) S.pop(); }
    L.vlak.setMatrixAt(r, ijM.makeTranslation(m.px, .072 + r * .0004, m.pz)); L.vlak.setColorAt(r, eK.copy(ijK).multiplyScalar(w * .4));
    for (const k of [0, 1]) { const h = m.staaf?.[k]; if (!h) { zet(0, -5, 0, 0, 0); continue; } const q = w * m.staafW[k]; L.staaf.setMatrixAt(r * 2 + k, ijM.copy(h).scale(sH.setScalar(Math.max(.001, q * 1.05)))); L.staaf.setColorAt(r * 2 + k, eK.copy(ijK).lerp(ijW, .5).multiplyScalar(1.7)); aD.setFromMatrixPosition(h); zet(aD.x, aD.y, aD.z, .85, q * .8); }
    zet(m.px, 1.05 + (m.los ? 1.1 : 0), m.pz, 2.2, w * .17); for (let j = 1; j < 18; j++) { const p = S[j], v = S[j - 1]; if (!p) { zet(0, -5, 0, 0, 0); continue; } zet(p[0], .1, p[1], .36 - j * .012, w * klem(Math.hypot(p[0] - v[0], p[1] - v[1]) / .13, 0, 1) * .34 * (1 - j / 18) ** 1.4); } });
  while (i < P.maat.count) zet(0, -5, 0, 0, 0); for (const k in P) P[k].needsUpdate = true; L.staaf.instanceMatrix.needsUpdate = L.staaf.instanceColor.needsUpdate = L.vlak.instanceMatrix.needsUpdate = L.vlak.instanceColor.needsUpdate = true;
}
function zetIjslicht(dt = 0) {
  const A = IJSDANS.aan, L = ijsLicht, w = !A ? 0 : A.soort === 'show' ? glad(1.2, 3.5, A.t) * (1 - .4 * glad(63, 64, A.t)) * (kshow.ijsT ? .42 : 1) : L.stop * (1 - glad(0, 2.2, A.t)); if (A?.soort === 'show') L.stop = w; const aan = w > .004; L.nw = aan ? 0 : klem((L.nw || 0) + dt / 1.2, 0, glad(.5, .95, sfeer.ster)); const nacht = !aan && L.nw > .004, W = aan ? w : nacht ? L.nw * .7 : 0; L.punten.visible = L.staaf.visible = L.vlak.visible = aan || nacht; if (Math.abs(W - L.w) > .02 || !W && L.w > 0) { L.w = W; feller(W); } if (nacht) nachtIjs(L, L.nw, dt); if (!aan) return;
  const D = dansers(), P = L.punten.geometry.attributes, tel = A.soort === 'show' && A.t > 12 ? (A.t - 12) / .5 : 0, slag_ = tel ? Math.exp(-(tel % 2) * 1.4) : 0; let i = 0; const zet = (x, y, z, m, s) => { P.position.setXYZ(i, x, y, z); P.kleur.setXYZ(i, ijK.r * s, ijK.g * s, ijK.b * s); P.maat.setX(i++, m); };
  const wB = w; D.forEach((m, r, _q, w = wB * (VS.ijs ? VS.ijs[r] ?? 1 : 1)) => { const groep = A.t < 12 && A.soort === 'show' ? 0 : r < 6 ? r >> 1 & 1 : r & 1; ijK.copy(groep ? uTB.value : uTA.value); const mx = Math.max(ijK.r, ijK.g, ijK.b, .01); ijK.multiplyScalar(1 / mx).lerp(ijW, .12);
    L.vlak.setMatrixAt(r, ijM.makeTranslation(m.px, .072 + r * .0004, m.pz)); L.vlak.setColorAt(r, eK.copy(ijK).multiplyScalar(w * (.34 + .2 * slag_)));
    for (const k of [0, 1]) { const h = m.staaf[k], s = w * m.staafW[k]; L.staaf.setMatrixAt(r * 2 + k, ijM.copy(h).scale(sH.setScalar(Math.max(.001, s)))); L.staaf.setColorAt(r * 2 + k, eK.copy(ijK).lerp(ijW, .55).multiplyScalar(1.6)); aD.setFromMatrixPosition(h); zet(aD.x, aD.y, aD.z, .85, s * (.62 + .25 * slag_)); }
    zet(m.px, 1.0 + (m.los ? 1 : 0) * 1.1, m.pz, 2.1, w * .13); // gloed om het kostuum
    let ox = m.px, oz = m.pz; for (let j = 1; j <= L.n - 3; j++) { const T = A.t - j * .075, B = T >= 0 || !A.van?.P ? A.P : A.van.P, p = baanPunt(B, r, T >= 0 ? T : B === A.P ? 0 : A.van.t + T, dP2), x = VIJVER.x + p.x, z = VIJVER.z + p.z, d = klem(Math.hypot(x - ox, z - oz) / .13, 0, 1); ox = x; oz = z; zet(x, .1, z, .42 - j * .009, w * d * .5 * (1 - j / (L.n - 2)) ** 1.4); } });
  // lijnen van licht op het ijs: de ster tijdens het vuurwerk en het hart in de finale
  const T = A.t, ster_ = A.soort === 'show' ? demp(T, 29.4, 30.6, 34.2, 35) : 0, hart = A.soort === 'show' ? glad(51.8, 52.4, T) * (1 - glad(61.4, 63, T)) : 0; ijK.copy(uTA.value).multiplyScalar(1 / Math.max(uTA.value.r, uTA.value.g, uTA.value.b, .01)).lerp(ijW, .15); if (hart > 0) ijK.setRGB(1, .25, .3);
  for (let j = 0; j < 150; j++) { if (ster_ > 0) { const u = j / 15, q = Math.floor(u), f = u - q, a = DPLEK.sterH + q * Math.PI / 5, b = a + Math.PI / 5, R0 = q % 2 ? 2.15 : 4.75, R1 = q % 2 ? 4.75 : 2.15; zet(VIJVER.x + meng(Math.sin(a) * R0, Math.sin(b) * R1, f), .1, VIJVER.z + meng(Math.cos(a) * R0, Math.cos(b) * R1, f), .5, w * ster_ * glad(29.4 + (1 - Math.abs(f - (q % 2))) * .9, 30 + (1 - Math.abs(f - (q % 2))) * .9, T) * (.4 + .25 * slag_)); }
    else if (hart > 0) { const s = hartLijn.kerf + (hartLijn.L - hartLijn.kerf) * (j >> 1) / 74.5, [hx, hy] = opHart(s), [x, z] = draai2(j % 2 ? hx : -hx, -hy, NAAR_ZAAL), kop = hartKop(T); zet(VIJVER.x + x, .1, VIJVER.z + z, .55, w * hart * glad(0, .8, kop - s) * (.5 + .28 * slag_)); } else zet(0, -5, 0, 0, 0); }
  for (const k in P) P[k].needsUpdate = true; L.staaf.instanceMatrix.needsUpdate = L.staaf.instanceColor.needsUpdate = L.vlak.instanceMatrix.needsUpdate = L.vlak.instanceColor.needsUpdate = true;
}
const eK = new THREE.Color(); let felBasis = null;
function feller(w) { // kostuums vangen wat meer licht, zodat ze ook 's nachts goed te zien zijn
  if (!felBasis) { felBasis = []; const NM = new Map(Object.entries(figuur).map(([n, v]) => [v, n])); for (const [r, m] of dansers().entries()) for (const k in m) if (/^op[A-Z]/.test(k) && Array.isArray(m[k])) for (const [mesh, i] of m[k]) if (mesh.instanceColor && mesh !== figuur.vlek) for (let j = 0; j < (/Arm|Pols|Hand|Dij|Scheen|Voet/.test(k) ? 2 : 1); j++) { const c = new THREE.Color(); mesh.getColorAt(i + j, c); felBasis.push([mesh, i + j, c, c.clone(), r, k, NM.get(mesh)]); } }
  for (const [mesh, i, c] of felBasis) { mesh.setColorAt(i, eK.copy(c).multiplyScalar(1 + .9 * w).addScalar(.03 * w)); mesh.instanceColor.needsUpdate = true; }
}

function verkleed(f) { feller(ijsLicht.w || 0); for (const e of felBasis) { const c = f && f(e[4], e[5], e[6]); if (c) e[2].set(c); else e[2].copy(e[3]); } feller(ijsLicht.w || 0); } // een ander pak voor de schaatsers, en met null weer hun eigen kleren

// Rondje om de boom: samen wandelen, samen even stilstaan bij de kramen
function zetKuier(t) { const C = 15, n = Math.floor(t / C), u = t - n * C, L = 7.2; return { weg: L * (n + glad(0, 9.6, u)), loopt: demp(u, .1, 1, 8.7, 9.6), kijk: demp(u, 9.4, 10.4, 14, 15) }; }

/* ---------- Hoe mensen bewegen: stappen, staan, gebaren, zwaaien en dansen ---------- */
const VDRAAI = [0, 0]; // hoeveel een voet anders staat dan het lijf
const VOET = [null, null]; // stand van de voet in de wereld: hiel omhoog is positief, null = vanzelf
// Vloeiend toeval tussen -1 en 1: zo beweegt niemand als een metronoom of gelijk met een ander
const ruis1 = (t, z) => { const i = Math.floor(t), u = t - i, h = n => { const x = Math.sin((n + z * 57.3) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }; return meng(h(i), h(i + 1), u * u * (3 - 2 * u)); };
function zetBeen(k, z, y, D, spreid) { // enkel op afstand z voor de heup en y boven de grond, D = hoogte van de heup boven de enkel
  const h = D - y, l = klem(Math.hypot(z, h), .3, DIJ + SCHEEN - .002), a = Math.acos(klem((DIJ * DIJ + l * l - SCHEEN * SCHEEN) / (2 * DIJ * l), -1, 1)), c = Math.acos(klem((DIJ * DIJ + SCHEEN * SCHEEN - l * l) / (2 * DIJ * SCHEEN), -1, 1));
  H.b[k][0] = -Math.atan2(z, h) - a; H.b[k][1] = Math.PI - c; H.b[k][2] = spreid;
}
const STAP = [0, 1].map(() => ({ z: 0, y: 0, p: 0, steun: true }));
// Voet die p kantelt: over de tenen (hiel omhoog) of over de hiel (tenen omhoog). Zoveel schuift de enkel mee zonder dat de zool wegglijdt of in de grond zakt
const kantZ = p => p > 0 ? .17 * (1 - Math.cos(p)) + .08 * Math.sin(p) : -.1 * (1 - Math.cos(p)) + .08 * Math.sin(p), kantY = p => .08 * (Math.cos(p) - 1) + (p > 0 ? .17 : -.1) * Math.sin(p);
function stapt(m, weg, lengte, k, armen = 1) { // weg en paslengte (twee stappen) in lichaamsmaat: de voet op de grond blijft staan waar hij staat
  const G = m.gang, fase = weg / lengte + G.fase; let D = .768;
  for (const j of [0, 1]) {
    const f = fase + j * .5, u = f - Math.floor(f), S = STAP[j]; S.steun = u < .6;
    if (S.steun) { const v = u / .6; S.p = (-.3 * (1 - glad(0, .16, v)) + .8 * glad(.55, 1, v)) * k; S.z = meng(.27, -.33, v) * lengte * k + kantZ(S.p); S.y = kantY(S.p); }
    else { const v = (u - .6) / .4, e = .8 * k, c = -.3 * k; S.p = meng(e, c, glad(.02, .85, v)); S.z = meng(-.33 * lengte * k + kantZ(e), .27 * lengte * k + kantZ(c), v + Math.sin(v * TAU) * -.07); S.y = meng(kantY(e), kantY(c), v) + Math.sin(v * Math.PI) * .045 * k; }
    const R = Math.sqrt(Math.max(.3, .601 - S.z * S.z)) + S.y + (S.steun ? 0 : .09 * glad(1, .62, (u - .6) / .4) + .4 * (u < .8 ? 1 : 0) * 0), zacht = .007; D = -zacht * Math.log(Math.exp(-D / zacht) + Math.exp(-R / zacht)); /* zacht minimum: het bekken zakt vloeiend mee */
  }
  const vol = glad(0, .3, k), oud = H.b.map(b => [...b]); H.grond = vol; H.hoog = D;
  const s = Math.cos(fase * TAU - .5) * k; // s = 1: rechterbeen voor
  for (const j of [0, 1]) { const S = STAP[j], q = j ? 1 : -1; zetBeen(j, S.z, S.y, D, G.wijd); for (let n = 0; n < 3; n++) H.b[j][n] = meng(oud[j][n], H.b[j][n], vol); VOET[j] = S.p; if (armen) { const v = -q * -s * G.arm * armen; const A = [-.03 - v * .34, .13 + G.wijd, -.24 - Math.max(0, v) * .34]; for (let n = 0; n < 3; n++) H.a[j][n] = meng(H.a[j][n], A[n], vol); } }
  H.ry += s * .055; H.romp -= s * .13 * G.arm; H.lz += Math.sin(fase * TAU - .3) * .018 * k; H.buk += (.03 + G.buk) * k; H.hx -= (.02 + G.buk * .8) * k; H.hy += s * .05;
}
function staat(m, t, rust = 1) { // op één been leunen, af en toe wisselen, ademen en wat rondkijken
  const g = klem(ruis1(t * .17 + m.f, m.stijl) * 2.6, -1, 1);
  for (const k of [0, 1]) { const vrij = (k ? 1 - g : 1 + g) / 2; H.b[k] = [.012 - .2 * vrij, .035 + .34 * vrij, .025 + .055 * vrij]; }
  H.lz = -.024 * g; H.romp = .05 * g; H.buk = .012 + .008 * Math.sin(t * 1.55 + m.f) + m.gang.buk * .5; H.hz = .03 * ruis1(t * .4, m.stijl + 9);
  H.hy = klem(ruis1(t * .33 + m.f, m.stijl + 31) * 1.7, -1, 1) * .42 * rust; H.hx = .05 * ruis1(t * .45 + m.f, m.stijl + 77);
}
function grijp(k, x, y, z, w = 1) { // zoals reik, maar vloeit over uit wat de hand al deed
  const d = HAND[k]; if (w <= 0 || d.w > 0 && !d.lok) return; if (d.w > 0) { d.p.lerp(vH.set(x, y, z), w / (w + d.w * (1 - w))); d.w += w * (1 - d.w); } else reik(k, x, y, z, w);
}
function rustArmen(m, t, vrij = [1, 1]) { // hangen, in de zakken, gevouwen of over elkaar. Elke tien tot vijftien seconden iets anders
  const T = 12 + (m.stijl % 5), n = Math.floor(t / T + m.f), u = (t / T + m.f - n) * T, w = demp(u, .5, 1.5, T - 1.6, T - .5), pose = (n * 5 + m.stijl * 3) % 7, adem = .004 * Math.sin(t * 1.55 + m.f);
  for (const k of [0, 1]) if (vrij[k] > 0) {
    const q = k ? 1 : -1; const A = [-.05 + .04 * ruis1(t * .5, m.stijl + k * 13), .14 + m.gang.wijd, -.26 - .05 * ruis1(t * .4, m.stijl + 5 + k)]; for (let j = 0; j < 3; j++) H.a[k][j] = meng(H.a[k][j], A[j], vrij[k]);
    if (pose === 1 || pose === 4 || pose === 5 && k === m.stijl % 2) grijp(k, q * .172, .935 + adem, .07, w * vrij[k]); // hand in de jaszak
    else if (pose === 2 && vrij[1 - k]) grijp(k, q * .022, 1.0 + adem + (k ? .015 : 0), .2, w * Math.min(vrij[k], vrij[1 - k])); // handen gevouwen voor de buik
    else if (pose === 3 && vrij[1 - k]) grijp(k, k ? -.1 : .115, (k ? 1.16 : 1.2) + adem, k ? .185 : .15, w * Math.min(vrij[k], vrij[1 - k])); // armen over elkaar
  }
}
function wuif(m, t, k, w, gr = 0) { // onderarm zwaait vanuit de elleboog, handpalm naar voren, met korte pauzes
  if (w <= 0) return; const q = k ? 1 : -1, s = m.stijl, tempo = 6.4 + s % 4 * .55, slag = Math.sin(t * tempo + m.f) * (.35 + .65 * glad(-.5, .1, ruis1(t * .8 + m.f, s + 3))), hoog = 1.6 + (s % 3) * .06;
  grijp(k, q * ((m.kind ? .42 : .385) + .03 * gr + .085 * slag * (1 + gr * .4)), hoog + .14 * gr - Math.abs(slag) * .02, .17, w); m.palm[k] = q * 1.35 * w; H.lz -= q * .02 * w; H.hz += q * .05 * w;
}
function gebaar(m, t, k, w) { // praten met de handen: losse, korte gebaren met rust ertussen
  if (w <= 0) return; const q = k ? 1 : -1, n = m.stijl * 7 + k * 41, druk = glad(-.15, .35, ruis1(t * .55 + m.f, n)) * w; if (druk <= 0) return;
  grijp(k, q * (.15 + .07 * ruis1(t * 1.5, n + 1)), 1.12 + .09 * ruis1(t * 1.8, n + 2), .27 + .05 * ruis1(t * 1.4, n + 3), druk); m.palm[k] = -q * .5 * druk;
}
/* ---------- Kijken, klappen, wijzen en dansen ---------- */
const koersNaar = (x, z, ry) => { const d = Math.atan2(x - H.x, z - H.z) - ry; return Math.atan2(Math.sin(d), Math.cos(d)); };
function blik(m, x, y, z, w = 1, draai = .35) { // echt iemand aankijken: heupen, schouders en hoofd delen de draai, het hoofd kantelt mee
  if (w <= 0) return; const d = koersNaar(x, z, H.ry), rest = d * (1 - draai), r = klem(rest * .38, -.6, .6); H.ry += d * draai * w; H.romp = meng(H.romp, r, w); H.hy = meng(H.hy, klem(rest, -1.15 - Math.abs(r), 1.15 + Math.abs(r)), w); H.hx = meng(H.hx, klem(-Math.atan2(y - H.y - 1.62 * m.s, Math.hypot(x - H.x, z - H.z)) - H.buk, m.groep && kman.soort === 'verhaal' ? -1.25 : -.75, .7), w);
}
const lacht = (t, m, w) => { const s = Math.sin(t * 10.5 + m.f) * w; H.buk += s * .014; H.hx += -.07 * w + s * .025; H.lz += Math.sin(t * 5.2 + m.f) * .008 * w; };
function wijst(m, k, x, y, z, w) { const d = klem(koersNaar(x, z, H.ry), -1.3, 1.3), e = klem(Math.atan2(y - H.y - 1.34 * m.s, Math.hypot(x - H.x, z - H.z)), -.6, 1), q = k ? 1 : -1; grijp(k, q * .17 + Math.sin(d) * .51 * Math.cos(e), 1.335 + .51 * Math.sin(e), Math.cos(d) * .51 * Math.cos(e), w); }
// Waar iedereen naar opkijkt tijdens de show: de slee die overvliegt of de volgende vuurpijl
const opkijk = { t: -1, x: 0, y: 20, z: -14, w: 0, vx: 0, vy: 0, vz: 0, vw: 0 };
function zetOpkijk(t) {
  if (opkijk.t === t) return; const dt = klem(t - opkijk.t, 0, .1), O = opkijk; O.t = t; let x = O.x, y = O.y, z = O.z, w = 0;
  if (kshow.aan) { for (const v of kshow.S.vuur) { const q = (kshow.T - v[0]) * (kshow.rek || 1); if (q > -.75 && q < 1.9) { x = v[2] * 24; y = v[3] - 4; z = -17; w = demp(q, -.75, -.2, 1.1, 1.9); } } if (slee.t >= 0 && w < .3) { x = slee.position.x; y = slee.position.y; z = slee.position.z; w = .9; } }
  for (const [k, v, doel] of [['x', 'vx', x], ['y', 'vy', y], ['z', 'vz', z], ['w', 'vw', w]]) { O[v] += ((doel - O[k]) * 20 - O[v] * 8.9) * dt; O[k] += O[v] * dt; } // zachte veer: hoofden draaien mee, ze schieten niet
}
// Een danspas is een rij getallen: heupen (opzij, voor), knieën, draai, romp opzij, schouders, buiging, hoofd (3), sprong, voeten (x, z, hoogte, kanteling), handen (x, y, z, gewicht, palm) en blik
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const golf1 = x => .94 * (Math.sin(x) + .1 * Math.sin(3 * x)), kant = p => golf1((p + .5) * Math.PI); // gewicht van links naar rechts, met even rust op elk been
const veert = p => .5 + .5 * Math.cos((p - .13) * TAU); // knieën vangen op net na de tel
const DLEEG = [0, 0, .008, 0, 0, 0, .02, 0, 0, 0, 0, -.1, 0, 0, 0, .1, 0, 0, 0, -.2, 1, .1, 0, 0, .2, 1, .1, 0, 0, -.2, .35];
// hoe hoog het hoofd staat en hoe vaak er naar de lucht gekeken wordt, per pas
const HOOFD = { hoog: [-.24, .5], stap: [-.18, .5], wieg: [-.2, .8], klap: [-.18, .7], zwaai: [-.22, .6], draai: [-.1, .3], juich: [-.24, .8], oud: [-.08, .7], rust: [-.08, .4], wijs: [-.2, 1], spring: [-.1, 0], paar: [.02, .3], hand: [-.2, .8] };
const zetHand = (P, k, x, y, z, w = 1, palm = 0) => { const i = 19 + k * 5; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = w; P[i + 4] = palm; };
const zetVoet = (P, k, x, z, y = 0, p = 0) => { const i = 11 + k * 4; P[i] = x; P[i + 1] = z; P[i + 2] = y; P[i + 3] = p; };
function pasjes(P, p, pad) { // kleine passen op de tel: de voet blijft staan waar hij neerkomt, het lichaam gaat verder
  for (const k of [0, 1]) { const n = Math.floor((p - k) / 2), u = p - k - 2 * n, plek = j => { const [x, z, a] = pad(2 * j + k + 1.3), q = k ? .1 : -.1; return [x + Math.cos(a) * q, z - Math.sin(a) * q]; }, b = plek(n), e = glad(0, .86, u), s = u < .86 ? Math.sin(u / .86 * Math.PI) ** 2 : 0; if (e < 1) { const a = plek(n - 1); b[0] = meng(a[0], b[0], e); b[1] = meng(a[1], b[1], e); } zetVoet(P, k, b[0], b[1], s * .045, s * .28 * (1 - e * 1.4)); }
}
const DANS = {
  stap(P, p, A) { // zijpas, aansluiten, en terug: de armen zwaaien los na
    const d = .1 * A, q = ((p % 4) + 4) % 4, X = d * Math.cos(p * Math.PI / 2), sn = Math.sin((p - .3) * Math.PI / 2), R = q < 2 ? meng(d, -d, glad(0, .8, q)) : meng(-d, d, glad(3, 3.8, q)), L = q < 2 ? meng(d, -d, glad(1, 1.8, q)) : meng(-d, d, glad(2, 2.8, q)), til = a => { const u = (q - a) / .8; return u > 0 && u < 1 ? Math.sin(u * Math.PI) ** 2 : 0; };
    P[0] = X; P[2] = .014 + .03 * A * veert(p); P[4] = .055 * A * sn; P[5] = .13 * A * Math.sin((p - .55) * Math.PI / 2); P[3] = -.06 * A * sn; P[8] = -.1 * A * Math.sin((p - .85) * Math.PI / 2); P[9] = -.05 * A * Math.sin((p - 1) * Math.PI / 2); P[7] = .03 * veert(p - .35);
    const r = til(0) + til(3), l = til(1) + til(2); zetVoet(P, 0, R - .095, 0, r * .04, r * .2); zetVoet(P, 1, L + .095, 0, l * .04, l * .2);
    for (const k of [0, 1]) { const z = k ? 1 : -1, sw = Math.sin((p - .55) * Math.PI) * z, op = Math.cos((p - .8) * Math.PI / 2); zetHand(P, k, z * .215 + .055 * op * A, 1.07 + .035 * sw * A, .2 + .075 * sw * A); }
  },
  wieg(P, p, A, m, nr) { // rustig wiegen, handen gevouwen of los naast het lichaam
    const c = kant(p / 2), l = kant(p / 2 - .14), h = kant(p / 2 - .3); P[0] = .042 * A * c; P[2] = .012 + .012 * (1 - Math.abs(c)); P[4] = .05 * A * l; P[5] = -.06 * A * l; P[9] = -.05 * A * h; P[8] = .06 * h; if (nr % 2) { zetHand(P, 0, -.02 + .015 * l, 1.0, .205); zetHand(P, 1, .024 + .015 * l, 1.018, .2); }
  },
  klap(P, p, A, m, nr) { // meeklappen op twee en vier, het gewicht wiegt mee, een voet tikt
    const c = kant(p), l = kant(p - .16), dicht = (.5 + .5 * Math.cos((p - 1) * Math.PI)) ** 2.4, na = (.5 + .5 * Math.cos((p - 1.2) * Math.PI)) ** 2, hoog = 1.2 + (nr % 3) * .045; P[0] = .034 * A * c; P[2] = .012 + .022 * A * veert(p); P[4] = .035 * A * l; P[5] = -.05 * A * l; P[7] = .05 * na; P[9] = -.03 * kant(p - .35);
    for (const k of [0, 1]) { const z = k ? 1 : -1; zetHand(P, k, z * (.026 + .115 * (1 - dicht)) + .014 * l, hoog + .03 * (k ? na : 1 - na) - .02 * dicht, .285 - .02 * (1 - na)); } if (nr % 2) { const u = Math.max(0, Math.cos((p - .1) * Math.PI)) ** 2; zetVoet(P, nr % 4 < 2 ? 1 : 0, nr % 4 < 2 ? .11 : -.11, .03, 0, -.2 * u * A); }
  },
  zwaai(P, p, A, m, nr) { // armen omhoog, samen van links naar rechts zoals op een concert
    const c = kant(p / 2), l = kant(p / 2 - .16), h = kant(p / 2 - .32), een = nr % 3 === 0; P[0] = .05 * A * c; P[2] = .012 + .014 * (1 - Math.abs(c)); P[4] = -.045 * A * l; P[5] = -.05 * A * l; P[9] = -.05 * h; P[7] = -.04; for (const k of [0, 1]) { const z = k ? 1 : -1; if (een && k === m.stijl % 2) zetHand(P, k, z * .19, .97, .08, .8); else zetHand(P, k, z * .3 + .125 * A * h, 1.75 - .03 * Math.abs(h) + .012 * Math.sin(p * 2.1 + k), .1, 1, z * 1.1); }
  },
  draai(P, p, A) { // heupen draaien, schouders gaan de andere kant op, langzaam door de knieën en weer omhoog
    const c = Math.sin(p * Math.PI), l = Math.sin((p - .17) * Math.PI), h = Math.sin((p - .4) * Math.PI), laag = .5 - .5 * Math.cos(p * Math.PI / 8); P[0] = .022 * A * Math.sin((p + .25) * Math.PI); P[2] = .025 + .045 * laag * A + .008 * veert(p); P[3] = .24 * A * c; P[5] = -.36 * A * l; P[8] = .16 * A * h - .24 * A * c; P[6] = .04 + .05 * laag; P[7] = -.03;
    for (const k of [0, 1]) { const z = k ? 1 : -1; zetVoet(P, k, z * .115, k ? .02 : -.02, 0, .12 * Math.max(0, z * c) * A); zetHand(P, k, z * .185 - .04 * h * A, 1.1 + .03 * z * h, .235 - .075 * z * h * A); }
  },
  juich(P, p, A, m, nr) { // één arm losjes in de lucht, de andere hangt of zit in de zak
    const c = kant(p), l = kant(p - .18), h = Math.sin((p - .42) * Math.PI), k = nr % 2, z = k ? 1 : -1; P[0] = .03 * A * c; P[2] = .014 + .03 * A * veert(p); P[4] = .04 * A * l; P[5] = -.07 * A * l; P[7] = -.05 + .03 * veert(p - .3); P[9] = -.04 * h; zetHand(P, k, z * (.31 + .035 * h), 1.66 + .075 * A * Math.sin((p - .3) * TAU / 2 + 1), .12, 1, z * .9); zetHand(P, 1 - k, -z * .172, .935, .07, .9);
  },
  oud(P, p, A, m, nr) { // knikken, met de voet tikken en af en toe zachtjes klappen
    const c = kant(p / 4), tik = Math.max(0, Math.cos(p * Math.PI)) ** 2, na = (.5 + .5 * Math.cos((p - .2) * Math.PI)); P[0] = .03 * c; P[2] = .012; P[4] = .02 * kant(p / 4 - .1); P[7] = .055 * na * A; zetVoet(P, 1, .115, .05, 0, -.24 * tik); if (nr % 2) { const d = (.5 + .5 * Math.cos((p - 1) * Math.PI)) ** 2; for (const k of [0, 1]) zetHand(P, k, (k ? 1 : -1) * (.027 + .06 * (1 - d)), 1.09 + (k ? .012 : 0), .25); } else { zetHand(P, 0, -.02, 1.0, .205); zetHand(P, 1, .024, 1.018, .2); }
  },
  rust(P, p, A, m) { const c = kant(p / 6); P[0] = .035 * c; P[2] = .012 + .008 * veert(p / 2); P[4] = .03 * kant(p / 6 - .1); }, // even op adem komen
  wijs(P, p, A, m) { const c = kant(p / 5 + .3); P[0] = .03 * c; P[2] = .012; P[4] = .025 * c; P[6] = -.02; },
  hoog(P, p, A, m, nr) { // beide armen in de lucht, om beurten hoger, met veer uit de knieën
    const c = kant(p), l = kant(p - .17), h = Math.sin((p - .4) * Math.PI), v = veert(p); P[0] = .034 * A * c; P[2] = .016 + .034 * A * v; P[4] = -.045 * A * l; P[5] = -.09 * A * l; P[9] = -.05 * h; P[7] = -.06 + .04 * veert(p - .3); for (const k of [0, 1]) { const z = k ? 1 : -1; zetHand(P, k, z * (.27 + .03 * h) + .04 * h, 1.72 + .1 * Math.sin((p - .35) * Math.PI) * z - .03 * veert(p - .3), .1, 1, z); }
  },
  spring(P, p, A, m, nr, u) { // kind: hurken, springen met een kwartdraai, zacht landen
    const q = ((p % 2) + 2) % 2, hoog = q < .95 ? Math.sin(q / .95 * Math.PI) : 0, hurk = Math.max(demp(q, 1.4, 1.85, 2, 2.5), 1 - glad(0, .22, q)), land = demp(q, .9, 1.08, 1.12, 1.5), lag = Math.sin(klem((q - .15) / 1.35, 0, 1) * Math.PI) ** 2, z = nr % 2 ? 1 : -1, g = Math.max(0, u * .5), n = Math.floor(g), a = klem(n + glad(0, .48, g - n), 0, 4) * TAU / 4; P[10] = .13 * A * hoog; P[2] = .014 + .085 * A * hurk + .07 * A * land; P[6] = .03 + .1 * (hurk + land) * A; P[3] = Math.atan2(Math.sin(a * z), Math.cos(a * z)); P[7] = -.1 * hoog + .06 * land;
    for (const k of [0, 1]) { const w = k ? 1 : -1; zetVoet(P, k, w * .1, 0, P[10] * .97, .35 * demp(q, .02, .2, .6, .9)); zetHand(P, k, w * (.23 + .1 * lag), 1.12 + .5 * lag, .2 - .08 * lag); }
  }
};
const DEEL = [ // per deel van de show: dansers, klappers, kijkers, kinderen en ouderen. Jingle Bells is levendig, Joy to the World rustig met de armen omhoog
  [['stap', 'draai', 'klap', 'stap', 'juich', 'rust'], ['klap', 'wieg', 'klap', 'rust'], ['wieg', 'wijs', 'rust', 'klap'], ['spring', 'stap', 'spring', 'klap', 'rust'], ['oud', 'wieg', 'oud', 'rust']],
  [['stap', 'wijs', 'klap', 'wieg', 'juich'], ['wijs', 'klap', 'wieg'], ['wijs'], ['spring', 'wijs', 'juich', 'wijs'], ['wijs', 'oud']],
  [['zwaai', 'wieg', 'zwaai', 'stap'], ['wieg', 'zwaai', 'rust'], ['wijs', 'wieg'], ['zwaai', 'spring', 'wieg'], ['wieg', 'oud']]];
const DEELM = [ // de menigte op het voorplein beweegt groter, zodat het ook van ver te zien is
  [['hoog', 'stap', 'juich', 'zwaai', 'hoog', 'draai'], ['klap', 'hoog', 'zwaai', 'juich'], ['juich', 'klap', 'zwaai', 'stap'], ['spring', 'hoog', 'spring', 'zwaai'], ['klap', 'wieg', 'juich']],
  [['wijs', 'hoog', 'klap', 'wijs', 'juich'], ['wijs', 'klap', 'zwaai'], ['wijs', 'wijs', 'klap'], ['spring', 'wijs', 'hoog', 'wijs'], ['wijs', 'klap']],
  [['zwaai', 'zwaai', 'wieg'], ['zwaai'], ['zwaai', 'zwaai', 'wieg'], ['zwaai', 'hoog', 'zwaai'], ['zwaai', 'wieg']]];
function kiesDans(m, b, film = 0) { // welke pas in dit blok van 8 tot 16 tellen
  const D = m.feest ||= (() => { const h = n => hash(m.stijl * 3.17 + n), r = h(1), grijs = /^#(8f8f92|d8d6d2)$/.test(m.haar), kind = m.soort === 'kind' || m.kind; const rol = kind ? 3 : grijs ? 4 : r < .52 ? 0 : r < .8 ? 1 : 2; return { L: kind ? 8 : [8, 12, 16][Math.floor(h(2) * 3)], van: h(3) * 8, fase: (h(4) - .5) * .24, half: h(5) < .22 ? .5 : 1, maat: meng(.75, 1.05, h(6)) * [1.3, 1, .9, 1.15, .85][rol], rol, nr: Math.floor(h(7) * 90) }; })();
  const x = b + D.van, n = Math.floor(x / D.L), u = x - n * D.L, naam = j => { const s = j * D.L - D.van + 2, L = (m.menigte ? DEELM : DEEL)[s < 31 ? 0 : s < 63 ? 1 : 2][D.rol]; const w = L[((j + D.nr) % L.length + L.length) % L.length]; return m.soort === 'selfie' || m.draagt ? 'wieg' : film > 0 || m.tel && !m.kindBij ? 'rust' : w === 'spring' && s + D.L > 96 ? 'wieg' : w === 'klap' && (m.ding[0] || m.ding[1]) ? 'stap' : w; }; return { D, n, u, naam };
}
const PA = [...DLEEG], PB = [...DLEEG];
function pasVan(P, naam, m, D, b, n, u) { // één pas met eigen tempo, fase en uitslag, uitdovend op het einde zodat de voeten thuis zijn
  for (let i = 0; i < DLEEG.length; i++) P[i] = DLEEG[i]; const e = glad(0, 1.5, u) * (1 - glad(D.L - 1.5, D.L, u)), half = naam === 'klap' || naam === 'spring' ? 1 : D.half, p = (naam === 'spring' ? u : b + D.fase + .05 * ruis1(b * .13, m.stijl)) * half, A = D.maat * (.86 + .2 * ruis1(b * .11, m.stijl + 40)) * (rustig ? .4 : 1); DANS[naam](P, p, A * meng(.25, 1, e), m, D.nr + n * 7, u);
  [P[29], P[30]] = HOOFD[naam]; for (const i of [0, 1, 11, 12, 13, 14, 15, 16, 17, 18]) P[i] = meng(DLEEG[i], P[i], e); return P;
}
const rond3 = a => Math.atan2(Math.sin(a), Math.cos(a));
function feestdans(m, t, w, film = 0) { // blokken van passen die in één seconde in elkaar overvloeien
  zetOpkijk(t); const d = glad(0, .4, w), b = (kshow.s - SHOW.muziek) * 2, houdt = k => m.ding[k], { D, n, u, naam } = kiesDans(m, b, film); let P, soort = naam(n); m.pas = soort;
  const paarDans = m.maat && m.maat.maat === m && !m.tel && !m.maat.tel && m.soort === 'praat', hand = m.kindBij || m.ouderBij; let wereld = null;
  if (paarDans || hand) { // koppels en ouder met kind delen hun ritme
    const M = m.maat || hand, baas = m.stijl < M.stijl ? m : M, DB = kiesDans(baas, b).D, L = 16, x = b + 2, nr = Math.floor(x / L), v = x - nr * L, rustig3 = b > 63 || hand, los = nr % 3 === 2 && !hand, e = los ? 0 : glad(0, 2, v) * (1 - glad(L - 2, L, v)), p = b + DB.fase; P = PA; for (let i = 0; i < DLEEG.length; i++) P[i] = DLEEG[i];
    const mx = (m.x + M.x) / 2, mz = (m.z + M.z) / 2, zelf = m === baas ? 1 : -1, c = kant(hand || rustig3 ? p / 2 : p) * zelf * (hand ? zelf : 1), l = kant((hand || rustig3 ? p / 2 : p) - .16) * zelf * (hand ? zelf : 1); P[2] = .012 + .022 * veert(p); P[9] = -.04 * l; P[4] = .045 * l; P[5] = -.06 * l; soort = 'paar'; [P[29], P[30]] = HOOFD[hand ? 'hand' : 'paar'];
    if (hand) { P[0] = .04 * c * .9; wereld = [[m.kindBij ? 1 : 0, meng(m.kindBij ? m.x : M.x, m.kindBij ? M.x : m.x, .56), .74 + .02 * Math.abs(l), meng(m.kindBij ? m.z : M.z, m.kindBij ? M.z : m.z, .56), Math.sin((p / 2 - .2) * Math.PI) * .1]]; }
    else {
      const draait = nr % 2 === 0 && !rustig3 && nr >= 0 && nr * L + L - 2 < 62, hoek = g => draait ? TAU * glad(2, L - 2, g) : .28 * Math.sin(g * Math.PI / 8) * e, th = hoek(v), naar = rond3(Math.atan2(M.x - m.x, M.z - m.z) - H.ry), dx = m.x - mx, dz = m.z - mz, cy = Math.cos(H.ry), sy = Math.sin(H.ry), pad = q => { const a = hoek(v + q - p), ca = Math.cos(a), sa = Math.sin(a), X = mx + dx * ca + dz * sa - m.x, Z = mz - dx * sa + dz * ca - m.z; return [(X * cy - Z * sy) / m.s, (X * sy + Z * cy) / m.s, naar * e + a]; }, nu = pad(p);
      pasjes(P, p, pad); P[0] = nu[0] + .03 * c * Math.cos(nu[2]) * e; P[1] = nu[1] - .03 * c * Math.sin(nu[2]) * e; P[3] = rond3(nu[2]); P[8] = 0; const as = Math.atan2(M.x - m.x, M.z - m.z) + th, zw = .05 * Math.sin((p / (rustig3 ? 2 : 1) - .25) * Math.PI) * zelf; wereld = e > 0 ? [0, 1].filter(k => !houdt(k) && !M.ding[1 - k]).map(k => { const q = (k ? .17 : -.17) + zw; return [k, mx + Math.cos(as) * q, .97 + .03 * Math.sin((p - .3) * Math.PI) * (k ? zelf : -zelf), mz - Math.sin(as) * q, 0, e]; }) : null;
    }
  } else { const v = glad(0, 2, u); P = pasVan(PA, soort, m, D, b, n, u); if (v < 1) { const V = pasVan(PB, naam(n - 1), m, D, b, n - 1, u + D.L); P[3] = meng(V[3], P[3], v); for (const k of [0, 1]) { const i = 19 + k * 5; if (P[i + 3] < .01) for (let j = 0; j < 3; j++) P[i + j] = V[i + j]; else if (V[i + 3] < .01) for (let j = 0; j < 3; j++) V[i + j] = P[i + j]; } for (let i = 0; i < DLEEG.length; i++) if (i !== 3) P[i] = meng(V[i], P[i], v); } }
  // ---- toepassen: het bekken beweegt, de voeten blijven staan en de knieën vangen het verschil op
  const c = Math.cos(H.ry), s = Math.sin(H.ry), yaw = P[3], cy = Math.cos(yaw), sy = Math.sin(yaw); H.lz *= 1 - d; H.y *= 1 - d; let hoog = .764 - P[2] + P[10]; const B = [];
  for (const k of [0, 1]) { const i = 11 + k * 4, q = k ? 1 : -1, ax = P[i] - P[0], az = P[i + 1] - P[1], pk = P[i + 3], x = ax * cy - az * sy - q * .088, z = ax * sy + az * cy + kantZ(pk), y = P[i + 2] + kantY(pk); B.push([x, z, y, pk]); if (P[i + 2] < .02) hoog = Math.min(hoog, Math.sqrt(Math.max(.3, .6 - z * z - x * x)) + y); }
  for (const k of [0, 1]) { const [x, z, y, pk] = B[k], q = k ? 1 : -1, oud = [...H.b[k]], h = hoog - y; zetBeen(k, z, y, Math.hypot(h, x) + y, q * Math.atan2(x, h)); for (let j = 0; j < 3; j++) H.b[k][j] = meng(oud[j], H.b[k][j], d); VOET[k] = pk * d; }
  H.grond = Math.max(H.grond, d); H.hoog = hoog; H.x += (P[0] * c + P[1] * s) * m.s * d; H.z += (P[1] * c - P[0] * s) * m.s * d; H.ry += yaw * d; H.zij = P[4] * d; const dh = d * (1 - film); H.romp = meng(H.romp, P[5], dh); H.buk = meng(H.buk, P[6], dh);
  const O = opkijk, kijkt = P[30] * meng(glad(-.3, .2, ruis1(t * .23 + m.f, m.stijl + 60)), 1, glad(.75, 1, P[30])), vast = soort === 'paar' && !hand ? 0 : 1; H.hy = meng(H.hy, H.hy * .4 + vast * ruis1(t * .3 + m.f, m.stijl + 8) * .35 + P[8], dh); H.hx = meng(H.hx, P[29] + P[7], dh); H.hz = P[9] * dh;
  if (soort === 'rust' && m.maat) blik(m, m.maat.px, 1.55, m.maat.pz, dh * glad(1, 3, u) * (1 - glad(D.L - 2, D.L, u)), .25); m.vw = (m.vw || 0) + (O.w * kijkt - (m.vw || 0)) * (1 - Math.exp(-klem(t - (m.vt ?? t), 0, .1) * (3 + m.gang.arm * 2))); m.vt = t; const op = m.vw * dh * (1 - glad(1.5, 2.2, Math.abs(koersNaar(O.x, O.z, H.ry)))) * glad(3, 10, Math.hypot(O.x - H.x, O.z - H.z)); blik(m, O.x, O.y, O.z, op, 0);
  for (const k of [0, 1]) { const i = 19 + k * 5; if (P[i + 3] > .01 && !houdt(k)) { grijp(k, P[i], P[i + 1], P[i + 2], P[i + 3] * d * (1 - film)); m.palm[k] = P[i + 4] * P[i + 3] * d; } }
  if (soort === 'wijs') { const g = glad(.05, .35, ruis1(t * .28 + m.f, m.stijl + 21)) * op * glad(0, 2, u) * (1 - glad(D.L - 1.5, D.L, u)), k = m.stijl % 2, a = glad(.1, .4, ruis1(t * .3 + m.f, m.stijl + 90)) * op * (1 - g); H.buk -= .05 * op * glad(0, 2, u) * (1 - glad(D.L - 1.5, D.L, u)); if (!houdt(k)) wijst(m, k, O.x, O.y, O.z, g); if (a > 0 && !houdt(0) && !houdt(1)) for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .085, 1.47, .15, a * glad(0, 2, u) * (1 - glad(D.L - 1.5, D.L, u))); } // wijzen of met de handen aan de wangen: aah
  if (wereld) { const ch = Math.cos(H.ry), sh = Math.sin(H.ry); for (const [k, x, y, z, sw, e = 1] of wereld) { const X = (x - H.x) / m.s, Z = (z - H.z) / m.s; grijp(k, X * ch - Z * sh, y / m.s, X * sh + Z * ch + sw / m.s, e * d); } }
}

/* ---------- Foto's en filmpjes met het toestel ---------- */
const oog = m => (m.py ? m.py + .12 : 1.62 * m.s);
function lokReik(m, k, x, y, z, w = 1) { // wereldpunt omgerekend naar het bovenlichaam, zo kan de hand er vloeiend van weg en naar terug
  const c = Math.cos(H.ry), n = Math.sin(H.ry), dx = (x - H.x) / m.s, dz = (z - H.z) / m.s, X = dx * c - dz * n, Z = dx * n + dz * c, Y = (y - H.y - .04) / m.s - HEUP, cb = Math.cos(H.buk), sb = Math.sin(H.buk); reik(k, X, HEUP + Y * cb + Z * sb, Z * cb - Y * sb, w);
}
const flitst = (c, ...T) => rustig ? 0 : T.reduce((a, k) => Math.max(a, demp(c - k, 0, .06, .09, .36)), 0); // één zachte flits, nooit geflikker
function kiek(m, t) { // ritme van een fotograaf: boven halen, richten, laten zakken, terugkijken, wegsteken
  const T = 17 + m.stijl * 3 % 7, q = t + m.f * 5, n = Math.floor(q / T), c = q - n * T, b = T * .56; return { n, c, b, video: (n + m.stijl) % 2 === 1, uit: demp(c, .8, 2, T * .82, T * .82 + 1.2), hoog: demp(c, 2.1, 3.2, b, b + .9), klaar: demp(c, b + .7, b + 1.5, T * .82 - .5, T * .82 + .2) };
}
function toestel(m, uit, hoog, yaw, e, lig = 0, flits = 0, zij = 0) { // uit: van jaszak (0) naar de borst (1), hoog: voor de ogen, lig: dwars om te filmen
  if (uit <= 0) return; const G = m.gsm, w = glad(0, .3, uit), u = glad(.3, 1, uit), h = hoog * u, L = lig * h, R = .335 * Math.cos(e);
  G.x = meng(meng(-.15, .015 + zij * .1, u), Math.sin(yaw) * R, h); G.y = meng(meng(.94, 1.19, u), 1.545 + .335 * Math.sin(e), h); G.z = meng(meng(.055, .29, u), .05 + Math.cos(yaw) * R, h);
  G.rx = meng(.72, -e, h); G.ry = meng(zij * .35, yaw, h); G.rol = L * Math.PI / 2; G.s = glad(.28, .38, uit); G.flits = flits * h;
  for (const j of [0, 1]) { const q = j ? 1 : -1, ox = q * meng(.045, .094, L), oy = meng(-.055, -.012, L), oz = oy * Math.sin(G.rx) - .004, c = Math.cos(G.ry), n = Math.sin(G.ry); grijp(j, G.x + ox * c + oz * n, G.y + oy * Math.cos(G.rx), G.z - ox * n + oz * c, j ? glad(.55, 1, uit) : w); }
  H.romp = meng(H.romp, yaw * .5, h); H.hy = meng(H.hy, meng(zij * .25, yaw, h), u); H.hx = meng(H.hx, meng(.4, -e * .95, h), u); H.buk *= 1 - h * .7;
}
const schaatsers = [];
function telefoon(m, i, t) { // geeft terug hoe sterk de handen met het toestel bezig zijn
  const g = m.f % 2.5, sw = kshow.kijk > .01 && !m.kindBij ? kshow.kijk * glad(7 + g, 8.6 + g, kshow.t) * (1 - glad(58.3 + g * .6, 59.8 + g * .6, kshow.t)) : 0, vrij = 1 - glad(0, .4, kshow.kijk), K = kiek(m, t), dt = klem(t - (m.tv ?? t), 0, .1); m.tv = t;
  if (sw > 0) { // de kerstshow filmen
    H.ry += koersNaar(0, 0, H.ry) * kshow.kijk; const uit = m.tel === 'kind' ? 1 : glad(0, .55, sw), hoog = glad(.45, 1, sw) * (1 - .8 * demp((t + m.f * 4) % 19, 0, .8, 2.4, 3.2)); toestel(m, uit, hoog, ruis1(t * .16, i) * .3, .42 + .16 * ruis1(t * .2, i + 5), i % 3 ? 1 : 0); return uit;
  }
  if (m.tel === 'kind') return 1; if (m.tel === 'show' || vrij <= 0) return 0;
  let { uit, hoog } = K, lig = K.video ? 1 : 0, x, y, z, fl = K.video ? 0 : flitst(K.c, 4.6, K.n % 3 ? -9 : K.b - .7); const u = glad(3, K.b, K.c);
  if (m.tel === 'toont') { // foto's bekijken en ze aan de ander tonen
    const toon = demp(K.c, K.b * .75, K.b * .75 + .9, 12.4, 13.2) * vrij, G = m.gsm; toestel(m, uit * vrij, 0, 0, 0); H.hy *= 1 - toon; m.partner.toon = toon;
    if (toon > 0) { G.x = meng(G.x, -.05, toon); G.y = meng(G.y, 1.3, toon); G.z = meng(G.z, .4, toon); G.ry = Math.PI * toon; G.rx = meng(.72, .42, toon); for (const d of HAND) d.w *= d === HAND[1] ? 1 - toon : 1; HAND[0].p.lerp(vH.set(-.06, 1.245, .385), toon); H.hx = meng(H.hx, .06, toon); lacht(t, m, toon); } return uit * vrij;
  }
  if (m.tel === 'selfie') { // arm gestrekt, hoofden bij elkaar, daarna samen kijken
    const B = m.partner, G = m.gsm; toestel(m, uit * vrij, 0, 0, 0, 0, 0, .9); hoog *= vrij; G.x = meng(G.x, -.05, hoog); G.y = meng(G.y, 1.6, hoog); G.z = meng(G.z, .455, hoog); G.ry = meng(G.ry, .2, hoog); G.rx = meng(G.rx, .06, hoog); HAND[0].p.lerp(vH.set(-.07, 1.545, .435), hoog); HAND[1].w *= 1 - hoog; grijp(1, .47, 1.24, -.2, hoog);
    H.hy = meng(H.hy, -.08, hoog); H.hx = meng(H.hx, .02, hoog); H.hz = -.16 * hoog; H.lz -= .03 * hoog; lacht(t, m, Math.max(hoog, K.klaar) * .7); B.selfie = hoog; B.klaar = K.klaar * vrij; return uit * vrij;
  }
  if (m.tel === 'vijver') { if (!schaatsers.length) schaatsers.push(...mensen.filter(p => p.soort === 'schaats')); const s = schaatsers[(K.n * 3 + m.stijl) % schaatsers.length]; x = s.px; y = 1.1 + Math.max(0, (s.hoogte || 0)); z = s.pz; }
  else if (m.tel === 'podium') { x = PODIUM.x + (K.video ? Math.sin(t * .4) * 1.1 : K.n % 4 < 2 ? -.5 : .5); y = 1.75; z = PODIUM.z; }
  else if (m.tel === 'boom') { x = z = 0; y = K.video ? meng(2, 11, u) : 6.5; }
  else if (m.tel === 'kinderen') { x = 6.2; y = 1.25; z = 17.6; if (!K.video) fl = flitst(K.c, 5.2); }
  else if (m.tel === 'kraam') { x = H.x + Math.sin(m.ry + (K.video ? meng(-.5, .5, u) : .1)); z = H.z + Math.cos(m.ry + (K.video ? meng(-.5, .5, u) : .1)); y = 1.2; }
  else if (m.tel === 'slee') { // geparkeerd: rustig langs slee en rendieren. Stijgt hij op, dan filmt hij hem na
    const S = slee.position, ver = Math.hypot(S.x - H.x, S.z - H.z); m.vl = (m.vl || 0) + ((slee.t >= 0 && ver < 75 ? 1 : 0) - (m.vl || 0)) * (1 - Math.exp(-dt * 1.7)); uit = Math.max(uit, glad(.02, .5, m.vl)); hoog = Math.max(hoog, glad(.35, .95, m.vl)); if (m.vl > .5) lig = 1; lig = Math.max(lig, m.vl > .05 ? glad(.05, .5, m.vl) : 0);
    x = S.x + (1 - glad(0, .3, m.vl)) * (K.video ? meng(0, 9, u) : 1); y = S.y + 1.1; z = S.z + (1 - glad(0, .3, m.vl)) * (K.video ? meng(0, 2.5, u) : 0); m.kr ??= m.ry; const doel = m.vl > .1 ? Math.atan2(x - H.x, z - H.z) : m.ry, v = Math.atan2(Math.sin(doel - m.kr), Math.cos(doel - m.kr)); m.kr += klem(v * (1 - Math.exp(-dt * 2.2)), -dt * 1.8, dt * 1.8); H.ry = m.kr;
  }
  uit *= vrij; hoog *= vrij; const d = klem(koersNaar(x, z, H.ry), -1.7, 1.7), e = klem(Math.atan2(y - H.y - 1.55 * m.s, Math.hypot(x - H.x, z - H.z)), -.45, .62), zij = m.partner ? Math.sign(Math.cos(H.ry) * (m.partner.x - m.x) - Math.sin(H.ry) * (m.partner.z - m.z)) * K.klaar : 0;
  H.ry += d * .45 * hoog; toestel(m, uit, hoog, klem(d * .55 + ruis1(t * .7, i) * .015, -.85, .85), e, lig, fl, zij); if (K.klaar > 0) { H.ry += zij * .22; lacht(t, m, K.klaar * glad(0, .3, ruis1(t * .5, i))); } return uit;
}
function klapt(m, t, w, tempo = 9) { const o = .5 + .5 * Math.cos(t * tempo + m.f), a = glad(0, .4, w); for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * (.028 + .095 * o), 1.27, .29, a); }
function kushand(m, k, q, w) { // vanaf de lippen naar voren, twee keer
  const c = q / 1.25 % 1, u = demp(c, .3, .62, .8, 1), z = k ? 1 : -1; grijp(k, z * meng(.025, .1, u), meng(1.5, 1.47, u), meng(.175, .47, u), w); m.palm[k] = -z * 1.1 * (1 - u) * w; H.hx -= .1 * u * w;
}
function duim(m, t, k, w) { const z = k ? 1 : -1; grijp(k, z * .19, 1.31 + .02 * Math.sin(t * 7) * glad(.2, .6, ruis1(t, m.stijl)), .38, w); m.palm[k] = -z * .2 * w; H.hx += .06 * Math.max(0, Math.sin(t * 6)) * w; }
function fotoHouding(m, i, t) { // wie erbij staat, kijkt mee of poseert
  H.y = m.hoog || 0; rustArmen(m, t);
  if (m.soort === 'selfie' && !m.tel) { const A = m.partner, s = m.selfie || 0, k = m.klaar || 0; H.ry += -.2 * s; grijp(0, -.36, 1.03, -.19, s); H.hy = meng(H.hy, -.52, s); H.hx = meng(H.hx, -.1, s); H.hz = .14 * s; wuif(m, t, 1, s * .98); lacht(t, m, Math.max(s, k) * .8); blik(m, A.x + Math.sin(A.ry) * .3 + Math.cos(A.ry) * .1, 1.18, A.z + Math.cos(A.ry) * .3 - Math.sin(A.ry) * .1, k, .3); if (k > 0) wijst(m, 0, A.x + Math.sin(A.ry) * .3, 1.2, A.z + Math.cos(A.ry) * .3, k * .75 * glad(-.1, .2, ruis1(t * .6, i))); }
  else if (m.soort === 'foto' && !m.tel && m.partner) { // kijkt naar dezelfde schaatser, klapt en wijst, en bekijkt daarna het resultaat
    const A = m.partner, K = kiek(A, t), s = schaatsers[(K.n * 3 + A.stijl) % (schaatsers.length || 1)]; if (s) { const dt = klem(t - (m.tv ?? t), 0, .1), v = 1 - Math.exp(-dt * 3.5); m.tv = t; m.kx = (m.kx ?? s.px) + (s.px - (m.kx ?? s.px)) * v; m.kz = (m.kz ?? s.pz) + (s.pz - (m.kz ?? s.pz)) * v; blik(m, m.kx, 1.1, m.kz, 1 - K.klaar, .35); const w = demp(K.c, 4.5, 5.2, 6.4, 7.2), kl = demp(K.c, K.b - 1.6, K.b - 1.1, K.b + .3, K.b + .9); wijst(m, 0, m.kx, 1.1, m.kz, w); if (kl > 0) klapt(m, t, kl); } blik(m, A.x, 1.2, A.z, K.klaar, .3); H.buk += .06 * K.klaar; lacht(t, m, K.klaar * .8);
  } else if (m.soort === 'poseert') { // kinderen bij de sneeuwman
    const P = m.mama ||= mensen.find(p => p.tel === 'kinderen'), K = kiek(P, t), h = Math.max(K.hoog, demp(K.c, 1.4, 2.3, K.b, K.b + .6)), q = (t + m.f) % 5, hop = demp(q, 0, .15, 1.75, 1.95) * (1 - h) * (1 - K.klaar), s = Math.abs(Math.sin(q * Math.PI / .65)) ** 1.6, pose = (K.n + m.nr) % 3, kant = m.nr ? 1 : -1;
    H.y += s * .15 * hop; for (const k of [0, 1]) { for (let j = 0; j < 3; j++) H.b[k][j] = meng(H.b[k][j], [-.3 * (1 - s), .56 * (1 - s), .05][j], hop); grijp(k, (k ? 1 : -1) * .24, 1.2 + s * .45, .2, hop); }
    blik(m, 6.2, 1.9, 17.6, hop, .2); blik(m, P.x, 1.5, P.z, h, .3); const bij = m.nr ? 0 : 1; /* hand aan de kant van de sneeuwman */
    if (pose === 0) { for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .36, 1.74, .08, h); } else if (pose === 1) { grijp(bij, (bij ? 1 : -1) * .5, 1.36, -.08, h); grijp(1 - bij, (bij ? -1 : 1) * .2, .99, .06, h); H.hz = (bij ? -1 : 1) * .14 * h; H.lz -= (bij ? 1 : -1) * .05 * h; } else { wuif(m, t, 1 - bij, h, 1); grijp(bij, (bij ? 1 : -1) * .5, 1.36, -.08, h); }
    lacht(t, m, h * .6);
  }
}
function wachtend(m, i, t) { // te klein voor de molen: springt, wijst en vraagt aan papa of mama wanneer
  const O = m.ouder, r = mensen.filter(p => p.soort === 'rijdt').reduce((a, p) => (p.px - m.x) ** 2 + (p.pz - m.z) ** 2 < (a.px - m.x) ** 2 + (a.pz - m.z) ** 2 ? p : a), dt = klem(t - (m.tv ?? t), 0, .1), v = 1 - Math.exp(-dt * 5); m.tv = t; m.kx = (m.kx ?? r.px) + (r.px - (m.kx ?? r.px)) * v; m.kz = (m.kz ?? r.pz) + (r.pz - (m.kz ?? r.pz)) * v;
  const vr = vraagt(t), q = (t + m.f) % 6, hop = demp(q, 0, .15, 1.75, 1.95) * (1 - vr), s = Math.abs(Math.sin(q * Math.PI / .65)) ** 1.6, w = demp(q, 2.4, 2.9, 4.6, 5.2) * (1 - vr); rustArmen(m, t); H.y += s * .15 * hop; for (const k of [0, 1]) for (let j = 0; j < 3; j++) H.b[k][j] = meng(H.b[k][j], [-.3 * (1 - s), .56 * (1 - s), .05][j], hop);
  blik(m, m.kx, 2.6, m.kz, 1 - vr, .35); blik(m, O.x, 1.55, O.z, vr, .5); grijp(0, -.24, 1.2 + s * .45, .2, hop); wijst(m, 0, m.kx, 2.4, m.kz, w);
}
const vraagt = t => demp((t + 4) % 14, 1, 1.8, 4.2, 5);

const perronLeeg = () => kman.soort === 'verhaal' && !!film.F.leegPerron; // aan het einde van het verhaal van Tuut staan er spelers op het perron
function gezinHouding(m, t) { // F = { x, z, ry, y, weg, loopt, blik, wijs, wuif, klap, hand, juich }
  const F = m.F; if (!F) { m.schuil = 1; H.y = -40; m.px = m.pz = 1e6; return; } m.schuil = 0; H.x = F.x; H.z = F.z; H.ry = F.ry; H.y = F.y || 0; m.vloer = F.y || 0; const L = F.loopt || 0, vrij = [1, 1].map((v, k) => F.hand?.k === k || F.wijs?.k === k || F.wuif === k ? 0 : 1);
  staat(m, t, F.blik ? .2 : .6); if (L > 0) { H.lz *= 1 - L; H.romp *= 1 - L; stapt(m, (F.weg || 0) / m.s, m.kind ? 1.0 : 1.12, L, .9); } if (L < 1 && !F.klap && !F.juich) rustArmen(m, t, vrij.map(v => v * (1 - L)));
  if (F.glijdt) { const g = F.glijdt, f = F.been || 0; H.b = [[-.12 + (f ? .42 : 0), .3 + (f ? .35 : 0), .05], [-.12 + (f ? 0 : .42), .3 + (f ? 0 : .35), .05]]; H.buk = .16 * g; H.hx = -.1; for (const k of [0, 1]) if (vrij[k]) H.a[k] = [-.15, .75 * g, -.35]; }
  if (F.blik) blik(m, F.blik[0], F.blik[1], F.blik[2], 1, .15); if (F.wijs) wijst(m, F.wijs.k, ...F.wijs.p, 1); if (F.wuif !== undefined) wuif(m, t, F.wuif, 1); if (F.klap) klapt(m, t, F.klap); if (F.juich) for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .3, 1.86 + .05 * Math.sin(t * 6 + k * 2 + m.f), .12, F.juich);
  if (F.hand) { const q = F.hand; reik(q.k, q.x, q.y, q.z, 1, false); }
}
function leefHouding(m, i, t) {
  if (m.menigte) { if (!m.op) rust(); else { H.lx = H.lz = H.romp = H.hz = H.zij = 0; H.a = [[0, .16, -.25], [0, .16, -.25]]; } HAND[0].w = HAND[1].w = 0; m.los = 0; m.spin = 0; menigteHouding(m, i, t); return; }
  rust(); HAND[0].w = HAND[1].w = 0; m.los = 0; m.spin = 0; H.x = m.x; H.z = m.z; H.ry = m.ry; const f = m.f, w = Math.max(uDans.value, paar.publiek ? .5 * paar.publiek * (1 - glad(6.5, 11, Math.hypot(m.x - PODIUM.x, m.z - PODIUM.z))) : 0); let bezig = false; // wie bij het podium staat, wiegt mee als het kerstpaar danst
  const tassen = [m.ding[0] === 'tas', m.ding[1] === 'tas'], hangt = (k, zw = 0) => { H.a[k] = [-.02 + zw, m.romp === 'mantel' ? .3 : .22, -.1]; }; // een tas hangt recht omlaag, vrij van jas en been
  if (m.soort === 'gezin') { gezinHouding(m, t); return; }
  if (m.soort === 'loopt') {
    const dtl = klem(t - (m.lt ?? t), 0, .1), halt = kshow.aan || kshow.kijk > .02 || w > .02; m.lt = t; m.vaart = klem((m.vaart ?? 1) + (halt ? -1.4 : 1) * dtl, 0, 1); m.kl = (m.kl ?? t) + dtl * m.vaart; const tw = m.L / m.v, c = 2 * (tw + m.pauze), u = (m.kl + f * 3) % c, terug = u >= c / 2, v = terug ? u - c / 2 : u, x = klem(v / tw, 0, 1), rem = .09, vol = u => u < rem ? u * u / (2 * rem) : u > 1 - rem ? 1 - rem - (1 - u) ** 2 / (2 * rem) : u - rem / 2, e = vol(x) / (1 - rem), weg = e * m.L;
    const d = terug ? 1 - e : e; H.x = meng(m.x1, m.x2, d); H.z = meng(m.z1, m.z2, d); H.ry = m.kop0 + (terug ? Math.PI : 0); const loopt = Math.min(glad(0, .05, x), 1 - glad(.95, 1, x)) * glad(0, .9, m.vaart); m.lopend = v <= tw;
    if (v > tw) { // stilstaan, rondkijken en rustig omdraaien met kleine pasjes
      const p = v - tw, P = m.pauze, dr = demp(p, P - 1.35, P - 1.15, P - .15, P) * m.vaart; staat(m, t); if (dr > 0) stapt(m, p * .55, .42, dr * .55, .4); H.ry += Math.PI * glad(P - 1.3, P - .05, p); { const z0 = glad(0, 1.1, p) * (1 - glad(P - 2, P - 1.1, p)); rustArmen(m, t, tassen.map(z => z ? 0 : z0)); } if (m.tel && terug) { const op = demp(p, .1, .9, P - 2.4, P - 1.4), vrij = 1 - glad(0, .4, kshow.kijk), d = koersNaar(0, 0, H.ry); toestel(m, op * vrij, demp(p, .9, 1.8, P - 3.6, P - 2.9) * vrij, klem(d, -.5, .5), .34, 0, flitst(p, 3)); } else if (i % 2 && !m.ding[0]) wuif(m, t, 0, demp(p, .3, .9, P - 1.9, P - 1.4));
    } else { staat(m, t); const st = 1 - loopt; H.lz *= st; H.romp *= st; H.buk *= st; H.hx *= st; H.hy *= st; H.hz *= st; stapt(m, weg / m.s, 1.12 * m.gang.pas, loopt, tassen[0] || tassen[1] ? .5 : 1); H.hy += klem(ruis1(t * .35 + f, i) * 1.6, -1, 1) * .4; H.hx += .04 * ruis1(t * .5, i + 7); }
    for (const k of [0, 1]) if (tassen[k]) hangt(k, H.a[k][0] * .35);
  } else if (m.soort === 'kuiert') {
    const K = zetKuier(t), r = KRING - m.e; let a = K.weg / KRING + m.eenheid * TAU / 5; // buitenste rechts
    { const c = camera.position, d = Math.hypot(c.x, c.z), e = camera.matrixWorld.elements; if (d > 3 && d < 5.8 && c.y < 3.4 && -(e[8] * c.x + e[10] * c.z) / d > .5 && Math.cos(a - Math.atan2(c.x, c.z)) > .82) a += Math.PI; } // kijkt de camera vanaf hun ringpad naar een kraam, dan wandelen ze aan de andere kant van de boom: nooit een half hoofd vlak voor de lens
    staat(m, t, .4); H.x = Math.sin(a) * r; H.z = Math.cos(a) * r; H.ry = a + Math.PI / 2 - K.kijk * .5; const c = Math.cos(a + Math.PI / 2), n = Math.sin(a + Math.PI / 2);
    if (K.loopt > 0) { const bz = H.buk; stapt(m, K.weg * r / KRING / m.s, m.kind ? 1.0 : 1.1 * m.gang.pas, K.loopt, .9); H.lz *= 1 - K.loopt * .5; H.buk = Math.max(bz, H.buk); } if (K.loopt < 1) rustArmen(m, t, [0, 1].map(k => tassen[k] || k === m.hand ? 0 : (1 - K.loopt)));
    H.hy += -K.kijk * .7 + ruis1(t * .4 + f, i) * .25; for (const k of [0, 1]) if (tassen[k]) hangt(k, H.a[k][0] * .35);
    if (m.hand >= 0) { // gearmd: hij houdt zijn arm gebogen, zij legt haar hand op zijn onderarm. Een kind loopt aan de hand
      const k = m.hand, q = k ? 1 : -1; if (!m.arm) reik(k, Math.sin(a) * KRING + n * .02, .735, Math.cos(a) * KRING + c * .02, 1, false); else if (!m.vrouw) { HAND[k].w = 0; reik(k, q * .09, 1.05, .235); } else { const S = KRING + .1 * Math.sign(m.e); reik(k, Math.sin(a) * S + n * .13, 1.11, Math.cos(a) * S + c * .13, 1, false); }
    }
    if (m.ding.includes('cadeau')) { reik(0, -.13, 1.08, .27); reik(1, .13, 1.06, .27); }
  } else if (m.soort === 'schaats') { schaatsHouding(m, t); bezig = true; }
  else if (m.soort === 'rijdt') { // schrijlings op het paard: volgt de draaiing en het op en neer gaan precies
    const p = draaimolen.paarden[m.paard], a = draaimolen.rotation.y + p.rotation.y, c = Math.cos(a), n = Math.sin(a), y = draaimolen.position.y + p.position.y, ouder = m.ouder ||= mensen.find(o => o.volgt === m), bob = Math.cos(extra.paardFase + m.paard * 1.6);
    H.x = CAROUSEL.x + n * 2.9 - c * .17; H.z = CAROUSEL.z + c * 2.9 + n * .17; H.ry = a + Math.PI / 2; H.y = y + .395 - HEUP * m.s - .04; m.py = y + .8; m.los = 1; bezig = true;
    if (m.actie && t - m.actie.t < 3) m.tik = m.actie.t; m.actie = null; const lens = kshow.aan && zicht === 'show' ? demp(kshow.t, 23.4, 23.8, 26, 26.4) * (1 - glad(1.5, 2.1, Math.abs(koersNaar(camera.position.x, camera.position.z, H.ry)))) : 0, tik = Math.max(demp(t - (m.tik ?? -9), 0, .3, 2.4, 3), lens);
    const v = Math.atan2(Math.sin(ouder.hoek - a), Math.cos(ouder.hoek - a)), ronde = Math.floor((a - ouder.hoek) / TAU + .5), doet = ((m.paard * 3 + ronde) % 4 + 4) % 4; // v = 0: recht voor mama of papa. Elke ronde iets anders
    const ziet = Math.max(demp(-v, -1.8, -1.35, .5, .98), tik), dicht = Math.max(demp(-v, -1.4, -1, .35, .8), tik), buur = m.buur ||= mensen.find(p => p.soort === 'rijdt' && p.paard === [1, 0, 0, 4, 3, 4, 0, 0][m.paard]), pret = demp((t + ([0, 1, 7].includes(m.paard) ? 0 : 6.5)) % 13, 2, 2.8, 5, 5.8) * (1 - ziet);
    if (dicht > .02 && !m.bezigMet) { m.bezigMet = true; m.tz = t; } else if (dicht <= .02) m.bezigMet = false; const q = t - (m.tz ?? t);
    H.buk = .06 + bob * .05; H.lz = ruis1(t * .6 + f, i) * .035; H.hy = klem(ruis1(t * .5 + f, i) * 1.7, -1, 1) * .6; H.hx = -.06 + ruis1(t * .7, i + 3) * .08; H.y += Math.abs(Math.sin(t * 8)) * .02 * dicht * (doet === 2 ? 1 : 0);
    if (buur.px) blik(m, buur.px, H.y + 1.62 * m.s, buur.pz, pret, 0); lacht(t, m, Math.max(pret, dicht * .7)); if (lens > .1) blik(m, camera.position.x, camera.position.y, camera.position.z, lens, 0); else blik(m, ouder.px ?? ouder.x, 1.55 * ouder.s, ouder.pz ?? ouder.z, ziet, 0); // lachen met wie ernaast rijdt, uitkijken naar de eigen ouder
    const paal = (k, h, z) => reik(k, CAROUSEL.x + n * (2.9 + z) - c * .055, y + h, CAROUSEL.z + c * (2.9 + z) + n * .055, 1, false); paal(1, .56, -.025);
    lokReik(m, 0, CAROUSEL.x + n * 2.925 - c * .055, y + .645, CAROUSEL.z + c * 2.925 + n * .055); if (dicht > 0) { if (doet === 1 && !tik) kushand(m, 0, q, dicht); else if (doet === 3 && !tik) duim(m, t, 0, dicht); else wuif(m, t, 0, dicht, 1); }
  } else if (m.soort === 'ouder') { // volgt het eigen kind met de blik en doet elke ronde iets anders als het langskomt
    const k = m.volgt, p = draaimolen.paarden[k.paard], a = draaimolen.rotation.y + p.rotation.y, v = Math.atan2(Math.sin(m.hoek - a), Math.cos(m.hoek - a)), ronde = Math.floor((a - m.hoek) / TAU + .5), dicht = demp(-v, -1.2, -.8, .65, 1.05), na = demp(-v, .95, 1.35, 2.2, 2.7), ver = glad(2.1, 2.6, Math.abs(v)), een = tassen[0] || m.buggy;
    if (dicht > .02 && !m.bezigMet) { m.bezigMet = true; m.tz = t; } else if (dicht <= .02) m.bezigMet = false; const q = t - (m.tz ?? -99), arm = m.ding[0] ? 1 : m.vrouw ? 0 : 1, KX = k.px ?? CAROUSEL.x, KZ = k.pz ?? CAROUSEL.z, KY = oog(k);
    let doet = een ? [0, 1, 5][((ronde + m.stijl) % 3 + 3) % 3] : ((ronde + m.stijl * 2) % 6 + 6) % 6; const mee = m.stijl === 62 && doet % 2 === 0 && m.tel !== 'kind'; if (mee) doet = 6;
    staat(m, t, .4 + ver * .6);
    if (m.buggy) { blik(m, KX, KY, KZ, 1 - ver * .7, 0); const c = Math.cos(m.ry), n = Math.sin(m.ry), duw = (j, w) => reik(j, m.x + (j ? 1 : -1) * .13 * c + .375 * n, 1.035, m.z - (j ? 1 : -1) * .13 * n + .375 * c, w, false); duw(0, 1); lokReik(m, 1, m.x + .13 * c + .375 * n, 1.035, m.z - .13 * n + .375 * c); if (dicht > 0) { if (doet === 1) kushand(m, 1, q, dicht); else if (doet === 5) duim(m, t, 1, dicht); else wuif(m, t, 1, dicht, .5); } }
    else if (m.tel === 'kind') { // filmt elke doortocht, bekijkt het filmpje en steekt een duim op
      const vrij = 1 - glad(0, .4, kshow.kijk), hoog = demp(-v, -1.9, -1.4, .9, 1.35) * vrij, d = koersNaar(KX, KZ, H.ry); H.ry += d * .45; toestel(m, Math.max(vrij, glad(0, .5, kshow.kijk)), hoog, klem(d * .55, -.9, .9), klem(Math.atan2(KY - 1.55 * m.s, Math.hypot(KX - m.x, KZ - m.z)), -.2, .5), ronde % 3 ? 1 : 0, ronde % 3 ? 0 : demp(-v, -.12, -.06, .0, .14) * (rustig ? 0 : 1)); lacht(t, m, na * .7);
    } else {
      rustArmen(m, t, [0, 1].map(j => tassen[j] ? 0 : 1)); if (tassen[0]) hangt(0);
      if (mee && q >= 0 && q < 6.6) { // twee stappen meelopen, vooroverbuigen, en daarna terug naar de plek
        const heen = glad(.1, 1.5, q), weer = glad(4.2, 6.1, q), wh = demp(q, -.1, .35, 1.3, 2), wr = demp(q, 3.7, 4.4, 5.8, 6.5), s = .85 * (heen - weer); H.x += Math.cos(m.hoek) * s; H.z -= Math.sin(m.hoek) * s; H.ry += (wr - wh) * 1.35; stapt(m, .85 * (heen + weer) / m.s, .82, Math.max(demp(q, .05, .3, 1.25, 1.55), demp(q, 4.1, 4.4, 5.8, 6.15)), 1); H.buk += .24 * demp(q, 1, 1.7, 2.5, 3.2);
        blik(m, KX, KY, KZ, (1 - ver * .8) * (1 - glad(3.4, 4.2, q) * (1 - glad(5.8, 6.5, q))), .35 * (1 - demp(q, 0, .5, 5.8, 6.5))); wuif(m, t, 1, demp(q, 1.1, 1.6, 2.7, 3.3), .4);
      } else {
        blik(m, KX, KY, KZ, 1 - ver * .8, .35);
        if (doet === 1) kushand(m, arm, q, dicht); else if (doet === 2) { if (dicht > 0) klapt(m, t, dicht); } else if (doet === 3) wijst(m, arm, KX, KY, KZ, dicht); else if (doet === 5) duim(m, t, arm, dicht);
        else if (doet === 4) { const s = Math.abs(Math.sin(q * Math.PI / .6)) ** 1.6 * dicht, n = dicht - s; H.y += s * .1; for (const j of [0, 1]) { H.b[j][0] = meng(H.b[j][0], -.2 * n, dicht); H.b[j][1] = meng(H.b[j][1], .4 * n, dicht); grijp(j, (j ? 1 : -1) * .37, 1.62 + s * .16, .14, dicht); m.palm[j] = (j ? 1 : -1) * 1.2 * dicht; } }
        else wuif(m, t, arm, dicht, .5);
      }
      lacht(t, m, dicht * .5);
      if (m.koppel) { // samen lachen en een por met de elleboog zodra het kind voorbij is
        const B = m.koppel, zij = Math.sign(Math.cos(m.ry) * (B.x - m.x) - Math.sin(m.ry) * (B.z - m.z)), j = zij > 0 ? 1 : 0, eerst = m.stijl < B.stijl, por = eerst ? demp(q % 99, 3.1, 3.35, 3.4, 3.8) + demp(q, 3.9, 4.1, 4.15, 4.5) : 0; blik(m, B.x, 1.6 * B.s, B.z, na, .3); lacht(t, m, na);
        if (por > 0) { grijp(j, zij * .13, 1.1, .16, por); H.a[j][1] += .25 * por; H.lz -= zij * .05 * por; } else if (!eerst) H.lz += zij * .0 - zij * .03 * na;
      }
      if (m.klein) { const vr = vraagt(t) * (1 - dicht); blik(m, m.klein.x, 1.0, m.klein.z, vr, .3); H.buk += .12 * vr; H.hx += .05 * Math.sin(t * 5) * vr; }
    }
  }
  else if (m.soort === 'perron') { if (perronLeeg()) { m.schuil = 1; H.y = -40; } else { m.schuil = 0; station.houding(m, i, t); } bezig = true; }
  else if (m.groep) { luisterHouding(m, i, t); bezig = true; }
  else if (m.soort === 'rij') { rijHouding(m, i, t); bezig = true; }
  else if (m.soort === 'kermis') { kermis.houding(m, t); bezig = true; }
  else if (m.soort === 'koor') { koor.houding(m, t); bezig = true; }
  else if (m.soort === 'post') { postHouding(m, i, t); bezig = true; }
  else {
    staat(m, t);
    if (m.soort === 'foto' || m.soort === 'selfie' || m.soort === 'poseert') fotoHouding(m, i, t);
    else if (m.wacht) wachtend(m, i, t);
    else if (m.soort === 'koopt') { // aan de toog: wijzen, iets aannemen of rustig kijken
      const T = 9 + i % 4, c = (t * .8 + f * 2) % T, p = demp(c, .6, 1.8, 6, 7.4); rustArmen(m, t, tassen.map(z => z ? 0 : 1 - p)); for (const k of [0, 1]) if (tassen[k]) hangt(k); H.buk += .06 + .24 * p; H.hx += .26 * p; const mij = (k, ...o) => { if (!tassen[k]) grijp(k, ...o); };
      if (m.doet === 0) { const wijs = glad(-.2, .2, ruis1(t * .5 + f, i)); mij(m.ding[0] ? 1 : 0, (m.ding[0] ? .1 : -.1) + ruis1(t * .6, i + 2) * .16, 1.2 + .06 * wijs, .4 + .1 * wijs, p); H.hy = H.hy * (1 - p) + ruis1(t * .6, i + 2) * .25 * p; }
      else if (m.doet === 1) { const q = demp(c, 1.6, 2.6, 4, 5); mij(1, .1, 1.15 + q * .04, .3 + q * .23, p); mij(0, -.1, 1.1, .27, p * .8); H.hx -= q * .16; }
      else { for (const k of [0, 1]) mij(k, (k ? 1 : -1) * .19, 1.135, .46, p); H.hy = klem(ruis1(t * .6 + f, i) * 1.5, -1, 1) * .45; }
      H.hx += .05 * Math.max(0, ruis1(t * 2.2, i + 4)) * p;
    } else if (m.soort === 'verkoop') { // iets nemen, inpakken en overhandigen, daarna even rusten met de handen op de toog
      const T = 11 + i % 3, c = (t * .85 + f * 2) % T, pak = demp(c, .4, 1.1, 3.4, 4), geef = demp(c, 3.9, 4.8, 6.2, 7), af = demp(c, 7.2, 8, T - .6, T), z = i % 2 ? 1 : -1, werk = Math.sin(t * 5.2) * .5 + .5 * ruis1(t * 3, i); H.buk += .08 + .16 * geef + .09 * pak + .05 * af; H.hx += .26 * pak - .06 * geef; H.hy = H.hy * (1 - pak) + z * .3 * geef;
      reik(1, .13, 1.12, .33); reik(0, -.13, 1.12, .33); grijp(1, .075 + werk * .035, 1.15, .32, pak); grijp(0, -.075 - werk * .03, 1.145 + werk * .02, .33, pak); grijp(1, z * .1 + .05, 1.2, .54, geef); grijp(0, z * .1 - .06, 1.17, .5, geef * .9); grijp(0, -.21, 1.125, .4, af); grijp(1, .21, 1.125, .4, af);
    } else if (m.soort === 'praat') { // om beurten vertellen en luisteren
      const eerste = m.maat && m.maat.stijl > m.stijl, wie = klem(ruis1(t * .24 + 5, Math.min(m.stijl, m.maat ? m.maat.stijl : 99)) * 3.2, -1, 1), zegt = eerste ? (1 + wie) / 2 : (1 - wie) / 2; if (m.maat) { const d = Math.atan2(m.maat.x - m.x, m.maat.z - m.z) - m.ry; H.hy = H.hy * .35 + klem(Math.atan2(Math.sin(d), Math.cos(d)), -.9, .9) * .8; }
      const vrij = [m.ding[0] ? 0 : 1, m.ding[1] ? 0 : 1]; rustArmen(m, t, vrij.map(z => z * (1 - zegt * .85))); if (m.ding[0] === 'mok') { const slok = demp((t + f * 3) % 13, 1, 1.8, 2.6, 3.4) * (1 - zegt); reik(0, meng(-.14, -.045, slok), meng(1.12, 1.455, slok), meng(.255, .19, slok)); m.kantel = slok; H.hx -= .14 * slok; }
      if (m.toon > 0) { blik(m, m.partner.x, 1.3, m.partner.z, m.toon, .1); H.buk += .1 * m.toon; lacht(t, m, m.toon); }
      for (const k of [0, 1]) if (vrij[k]) gebaar(m, t, k, zegt * (k === m.stijl % 2 ? 1 : .7)); H.hx += zegt * .06 * ruis1(t * 2.6, i) + (1 - zegt) * .13 * Math.max(0, Math.sin(t * 6.5)) * glad(.35, .6, ruis1(t * .45, i + 6)); H.buk += .03 * zegt * ruis1(t * .8, i + 8);
    }
    else if (m.soort === 'drink') { const T = 8.5, p = demp((t + f * 2) % T, 1, 1.9, 3.1, 3.9); reik(0, meng(-.09, -.045, p), meng(1.12, 1.455, p), meng(.245, .19, p)); reik(1, meng(.03, .02, p), meng(1.1, 1.42, p), meng(.25, .2, p), 1); H.hx -= p * .16; H.hy *= 1 - p; m.kantel = p; }
    else if (m.soort === 'koud') { const p = demp((t + f) % 9, .5, 1.2, 5.4, 6.2), q = Math.sin(t * 9.5) * .035 * p; rustArmen(m, t); grijp(0, -.032, 1.2 + q, .235, p); grijp(1, .032, 1.2 - q, .235, p); H.buk += .05 * p; H.hx += .1 * p; for (const k of [0, 1]) { const s = Math.max(0, (k ? -1 : 1) * Math.sin(t * 5.2)) * p; H.b[k][0] -= s * .28; H.b[k][1] += s * .5; } }
    else if (m.soort === 'kijk') { const T = 11, p = demp((t + f) % T, .5, 1.7, 7, 8.4); rustArmen(m, t); if (p > 0 && p < 1) { const bz = H.lz; stapt(m, p * 1.1, .4, Math.sin(p * Math.PI) * .5, 0); H.lz = bz; } H.ry = m.ry + Math.PI * p; H.hx -= .4 * p; grijp(1, .13 + .05 * ruis1(t * .7, i), 1.6, .41, p * glad(-.3, .1, ruis1(t * .4 + f, i + 2))); }
    else if (m.soort === 'kind') { // springen van plezier, met rust ertussen
      const q = (t + f) % 6.5, p = demp(q, 0, .15, 1.75, 1.95), s = Math.abs(Math.sin(q * Math.PI / .65)) ** 1.6, n = 1 - s; H.y += s * .16 * p; for (const k of [0, 1]) for (let j = 0; j < 3; j++) H.b[k][j] = meng(H.b[k][j], [-.3 * n, .56 * n, .05][j], p); H.buk = meng(H.buk, .1 * n, p); rustArmen(m, t, [1 - p, 1 - p]); for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * (.22 + .03 * s), 1.18 + s * .5, .2, p);
    }
  }
  const wandelt = m.soort === 'loopt' && m.vaart > .04, film = m.tel && !bezig && m.soort !== 'loopt' ? telefoon(m, i, t) : 0;
  if ((kshow.kijk > .01 || m.jarm > .01) && !bezig && !m.buggy && !wandelt && m.soort !== 'kuiert') { // tijdens de show: naar de boom kijken, meetellen en juichen
    const k = kshow.kijk, naarBoom = Math.atan2(-H.x, -H.z); H.ry += Math.atan2(Math.sin(naarBoom - H.ry), Math.cos(naarBoom - H.ry)) * k; H.buk *= 1 - k; H.hy *= 1 - k * .7; H.hx = meng(H.hx, -.32 + ruis1(t * .5, i) * .06, k * (1 - film)); for (const d of HAND) d.w *= 1 - k * (1 - film) * (m.ding.some(Boolean) ? .4 : 1);
    const dtj = klem(t - (m.jt ?? t), 0, .1), vj = 1 - Math.exp(-dtj * (4.5 + 5 * (f * .37 % 1))), oj = 8 + 5 * (f * .37 % 1); m.jt = t; m.jv = (m.jv || 0) + ((kshow.arm - (m.jarm || 0)) * oj * oj - 1.8 * oj * (m.jv || 0)) * dtj; m.jarm = klem((m.jarm || 0) + m.jv * dtj, 0, 1.1); const p = glad(0, 1, m.jarm) * (.7 + .3 * Math.sin(f * 5)) * (1 - film), beide = i % 3 === 0; for (const q of [0, 1]) if ((beide || q === i % 2) && !m.ding[q]) { const z = q ? 1 : -1, zw = Math.sin(t * (6.6 + i % 5 * .5) + f * 3); grijp(q, z * (.33 + .03 * (i % 4)) + zw * .06, 1.78 + .035 * (i % 5), .08 + .03 * (i % 3), p); m.palm[q] = z * 1.2 * p; } H.y += springt(f) * (m.soort === 'kind' ? .3 : i % 4 ? .15 : .02) * k * (1 - film);
  }
  const hou = m.ding[1]; if (hou && hou !== 'tas' && m.soort !== 'schaats' && m.soort !== 'perron') { // snoep of lampion rechtop, en af en toe een hapje
    const hop = m.soort === 'kind' ? H.y : 0, lamp = hou === 'lampion', hap = lamp ? 0 : demp((t + f * 2) % (9 + i % 4), 2, 2.7, 4.2, 4.9), dy = hou === 'lolly' ? .14 : .11; reik(1, meng(lamp ? .27 : .15, .045, hap), meng(lamp ? 1.18 : 1.13, 1.52 - dy * 1.0, hap) + hop * .4 + ruis1(t * .9, i) * .012, meng(.25, .2, hap)); H.hx += .08 * hap;
  }
  if (w > .01 && !m.los && !m.buggy && !bezig) { if (wandelt || m.soort === 'kuiert') { const p = uSlag.value / 2 + f; H.zij += kant(p) * .035 * w; H.hz -= kant(p - .2) * .05 * w; H.romp += kant(p - .1) * .05 * w; } else feestdans(m, t, w, film); }
  if (m.actie) { // reactie op een tik
    if (m.soort === 'perron') m.actie.soort = 'groet'; // op het perron valt niemand om
    const q = t - m.actie.t; if (q > 3 || m.los > .05) m.actie = null;
    else {
      const p = m.actie.soort === 'groet' ? demp(q, 0, .3, 2.4, 3) : demp(q, 0, .28, 1.7, 2.6); H.buk *= 1 - p; if (m.actie.soort !== 'groet') m.gsm.s *= 1 - glad(0, .4, p); for (const d of HAND) d.w *= m.actie.soort === 'groet' ? 1 : 1 - p;
      if (m.actie.soort === 'groet') { const k = m.ding[1] && !m.ding[0] || m.hand === 1 || m.ag?.hw > .1 && m.ag.handK === 1 ? 0 : 1; if (m.gsm.s > .02) { HAND[1].w *= 1 - p; } H.ry = meng(H.ry, H.ry + Math.atan2(Math.sin(m.actie.ry - H.ry), Math.cos(m.actie.ry - H.ry)), p); H.hy *= 1 - p; HAND[k].lok = true; if (!m.ding[k] && m.ding[0] !== 'cadeau') wuif(m, t, k, p); }
      else { VOET[0] = VOET[1] = null; H.lx = meng(H.lx, -1.45, p); H.y += .13 * p; m.los = Math.max(m.los, p); H.b[0] = [meng(H.b[0][0], -.7 + Math.sin(q * 16) * .3, p), .5 * p, .2]; H.b[1] = [meng(H.b[1][0], -.7 - Math.sin(q * 16) * .3, p), .5 * p, .2]; for (const k of [0, 1]) H.a[k] = [-.4 * p, .3 + 1.5 * p, -.2]; }
    }
  }
}
const mT = new THREE.Matrix4(), mP = new THREE.Matrix4(), aS = new V3(), aE = new V3(), aT = new V3(), aD = new V3(), aP = new V3(), aX = new V3(), aZ = new V3();
const zetIn = (lijst, n, m) => { if (lijst) for (const [mesh, i] of lijst) mesh.setMatrixAt(i + n, m); };
function bot(uit, van, naar, dik, s) { // been of arm tussen twee punten, y wijst van knie naar heup
  aD.subVectors(van, naar).normalize(); aX.crossVectors(aD, aZ); if (aX.lengthSq() < 1e-4) aX.set(1, 0, 0); aX.normalize(); aP.crossVectors(aX, aD); return uit.makeBasis(aX, aD, aP).scale(sH.set(s * dik, s, s * dik)).setPosition(van);
}
const kMen = new THREE.Color(); let mensTijd = 0; const mX = new V3(), mY = new V3(), aQ = new V3();
/* ---------- Menigte: ruim 130 bezoekers die voor de kerstshow naar het voorplein stromen ---------- */
// Lichte figuren in één tekenopdracht: twaalf botten per persoon staan in een textuur, de shader zet de punten op hun plaats
const menigte = [], drukte = { aan: false, weg: 9, teller: 0, krans: { value: new THREE.Color(0, 0, 0) }, tijd: { value: 0 }, pix: { value: .001 } };
{
  const PLAATSEN = [[283,613,18,105,46,127,-169,[[0,2,1]]],[-227,668,9,105,46,154,168,[[59,21,0],[1,-5,2],[-64,4,1]]],[-207,813,54,105,54,126,167,[[88,31,1],[30,5,2],[-29,-6,2],[-94,-5,0]]],[223,908,45,105,46,134,-153,[[29,-11,1],[-29,11,0]]],[-52,948,0,105,54,131,-163,[[99,5,1],[29,-7,2],[-28,12,2],[-84,44,0]]],[198,1013,351,105,46,127,170,[[59,24,0],[0,0,2],[-63,2,1]]],[453,1013,0,105,46,136,175,[[0,-1,0]]],[163,1132,0,105,46,142,-179,[[31,10,1],[-31,5,0]]],[-2,1172,0,105,46,141,168,[[30,10,1],[-30,-10,0]]],[-427,1138,306,66,46,141,-179,[[0,3,0]]],[-127,1418,0,105,46,133,174,[[31,4,1],[-31,-3,0]]],[-37,1502,0,105,46,139,-161,[[33,-1,1],[-26,18,2]]],[-367,1493,36,105,62,152,169,[[0,1,3]]],[242,1532,81,105,46,152,-170,[[32,2,3],[-30,6,1]]],[813,1368,9,105,46,142,-146,[[-1,-2,0]]],[33,1632,45,105,46,128,174,[[30,9,0],[-31,1,0]]],[513,1608,333,105,54,151,-152,[[31,-9,3],[-25,19,1]]],[-132,1682,0,105,54,133,162,[[27,18,3],[-29,-12,1]]],[848,1493,297,105,54,141,-143,[[55,-29,0],[1,2,2],[-46,42,1]]],[127,1777,342,105,46,127,-178,[[31,12,0],[-31,6,0]]],[-172,1838,0,105,46,159,157,[[52,36,1],[2,-4,1],[-61,-14,1]]],[333,1823,27,105,46,129,-178,[[31,0,0],[-31,11,0]]],[68,1877,0,105,46,148,163,[[0,1,0]]],[198,1918,0,105,46,154,-173,[[0,2,0]]],[-117,1998,0,105,46,146,-165,[[32,1,3],[-29,12,1]]],[-282,2058,18,105,54,138,163,[[27,19,1],[-32,-1,0]]],[252,2088,54,105,46,155,-162,[[-2,-5,3]]],[633,2027,0,105,46,139,-157,[[1,3,3]]],[113,2152,0,105,46,153,-172,[[32,5,1],[-31,5,0]]],[478,2112,342,105,46,145,-157,[[28,-14,3],[-28,13,1]]],[-217,2172,9,105,54,143,-170,[[31,-1,1],[-29,11,0]]],[198,2268,0,105,46,134,-170,[[1,3,0]]],[-152,2278,18,105,54,159,-165,[[30,-9,3],[-29,12,1]]],[-12,2328,36,105,54,148,-169,[[63,0,0],[0,2,2],[-58,25,1]]],[-548,2298,351,105,46,144,171,[[61,11,0],[0,1,2],[-62,-4,1]]],[608,2332,9,105,46,153,-155,[[30,-9,0],[-25,19,0]]],[8,2432,342,105,54,153,-168,[[30,-6,1],[-30,10,0]]],[-167,2512,45,105,62,128,169,[[27,21,1],[-31,-1,0]]],[658,2462,351,98,46,154,173,[[-1,7,3]]],[288,2552,333,102,62,160,-170,[[1,5,0]]],[-457,2538,315,102,46,127,170,[[0,1,1]]],[78,2622,54,105,70,147,-171,[[96,11,1],[32,5,0],[-30,9,1],[-91,21,0]]],[-507,2708,315,80,46,143,-168,[[31,-5,1],[-28,13,2]]],[-167,2767,45,92,46,150,-178,[[63,13,0],[0,-2,2],[-62,9,1]]],[173,2812,72,105,78,150,166,[[85,45,1],[29,7,2],[-31,0,2],[-96,1,0]]],[752,2808,270,105,62,134,-163,[[-1,-3,1]]],[-107,2952,63,92,54,142,175,[[61,17,0],[0,-5,2],[-62,-3,1]]],[233,2967,288,105,70,138,-177,[[0,-3,3]]],[538,2942,72,84,62,154,169,[[-1,5,1]]],[-127,3058,72,100,62,150,-174,[[31,0,1],[-29,14,2]]],[-422,3042,279,76,46,157,-172,[[31,-3,1],[-30,6,0]]],[228,3067,288,105,78,136,168,[[0,0,3]]],[78,3083,297,72,78,156,162,[[55,32,0],[2,-6,2],[-64,-5,1]]],[-227,3172,270,96,78,144,158,[[27,15,1],[-32,-2,0]]],[133,3198,279,100,54,150,169,[[30,10,1],[-33,7,0]]],[-357,3208,270,94,78,159,167,[[27,20,0],[-31,-5,0]]],[-32,3233,270,105,86,148,-172,[[1,6,1]]],[283,3298,270,105,46,154,178,[[0,-2,0]]],[463,3288,99,104,86,136,-163,[[61,-13,1],[1,4,1],[-55,32,1]]],[-502,3428,90,105,62,128,172,[[30,6,1],[-30,-6,0]]],[423,4768,0,105,46,147,179,[[31,12,1],[-31,11,0]]],[-222,4808,0,105,46,138,172,[[29,17,0],[-33,10,0]]],[198,4828,0,105,46,141,176,[[30,8,1],[-31,0,0]]],[-372,4922,0,105,46,147,170,[[0,-1,1]]],[-187,4978,0,105,46,125,-172,[[1,5,0]]],[378,5028,0,105,46,130,171,[[29,17,1],[-30,1,2]]],[-427,5048,0,105,46,151,-170,[[32,2,1],[-30,8,0]]]], h = n => hash(n * 1.37 + 5.1), kies = (l, n) => l[Math.floor(h(n) * l.length)];
  const JAS = ['#d4283a', '#e8a531', '#2f8f63', '#3f7fc4', '#f0e6d6', '#b8478f', '#e0662f', '#5b56b8', '#d9d2c2', '#2fa3a0', '#c23a52', '#8fb84a', '#f2c84b', '#7a4fa8'], BROEK = ['#3a4468', '#4c4a55', '#6a5642', '#39507a', '#7a6f66'], HUID = ['#f5cfb2', '#eebd9c', '#f7d8be', '#d99f78', '#b87a52', '#8f5c3c'], HAAR = ['#3a261b', '#6b452a', '#a8713a', '#d9b36c', '#9a4a26', '#c9c7c2', '#231c1a'], WOLK = ['#f4efe6', '#d8293c', '#f0b03a', '#3fa58f', '#e88fa6', '#5a8fd0', '#2f7d55'];
  let nr = 0; const maakPersoon = (g, dx, dz, soort) => {
    const n = 300 + nr * 3, kind = soort >= 2, vrouw = kind ? h(n) < .5 : soort === 1, m = { menigte: true, soort: 'menigte', nr: nr++, g, dx: dx / 100, dz: dz / 100, x: g.x + dx / 100, z: g.z + dz / 100, ry: g.kijk + (h(n + .3) - .5) * .5, s: kind ? meng(.6, .72, h(n + .1)) : vrouw ? meng(.9, .97, h(n + .1)) : meng(.96, 1.04, h(n + .1)), f: h(n + .2) * 20, stijl: n, actie: null, vrouw, kind, kop: kind ? 1.26 : 1, dik: 1, zool: .08, haar: '#000', romp: 'jas', ding: [null, null], elleboog: [new V3(), new V3()], armr: [new V3(), new V3()], palm: [0, 0], gsm: { s: 0, flits: 0 }, zicht: 0, d: 0, weg: 0, kr: 0, dta: 0 };
    m.gang = { pas: meng(.93, 1.05, h(n + .4)), arm: meng(.7, 1.2, h(n + .5)), fase: h(n + .6), veer: 1, wijd: meng(.015, .05, h(n + .7)), buk: meng(0, .05, h(n + .8)) }; m.hoogte0 = hoogte(m.x, m.z); const r = h(n + .9); m.licht = r < .36 ? 0 : r < .6 ? 1 : r < .86 ? 2 : -1; m.lichtHand = h(n + 1.1) < .75 ? 0 : 1; menigte.push(m); return m;
  };
  PLAATSEN.forEach(([x, z, hoek, L, arr, v, kijk, leden], i) => { const a = hoek * Math.PI / 180, g = { i, x: x / 100, z: z / 100, hx: Math.sin(a), hz: Math.cos(a), L: L / 10, arr: arr / 10, v: v / 100, kijk: kijk * Math.PI / 180, over: false, leden: [] }; for (const [dx, dz, s] of leden) { const m = maakPersoon(g, dx, dz, s === 3 ? 0 : s); g.leden.push(m); if (s === 3) { const k = maakPersoon(g, dx, dz, 2); k.op = m; m.draagt = k; k.s = .58; m.licht = -1; if (k.licht < 0) k.licht = 2; } } });
  // ---- één figuur van ongeveer 500 driehoeken; elk punt weet bij welk bot, welke kleur en welke variant het hoort
  const delen = [], voeg = (geo, bot, kleur, { x = 0, y = 0, z = 0, rx = 0, rz = 0, s = [1, 1, 1], tint = 1, soort = 0 } = {}) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new V3(...s))); const n = geo.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([bot, kleur, tint, soort], i * 4); geo.setAttribute('aD', new THREE.BufferAttribute(a, 4)); geo.deleteAttribute('uv'); delen.push(geo); };
  const draai = (p, n, van = 0, tot = TAU) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n, van, tot), J = 0, B = 1, M = 2, HU = 3, HA = 4, SJ = 5, WI = 6, DO = 7;
  voeg(draai([[.205, .8], [.2, 1.0], [.207, 1.2], [.203, 1.29], [.178, 1.36], [.125, 1.41], [.06, 1.44]], 10), 0, J, { s: [1, 1, .72] }); voeg(draai([[.207, .8], [.221, .8], [.221, .85], [.205, .862]], 8), 0, J, { s: [1, 1, .73], tint: .72 }); voeg(draai([[.268, .56], [.222, .82]], 8), 0, J, { s: [1, 1, .84], soort: 3, tint: .95 }); voeg(new THREE.BoxGeometry(.02, .5, .02), 0, J, { y: 1.08, z: .143, tint: .55 }); // jas met boord, sluiting en lange pandvariant
  voeg(draai([[.06, 1.4], [.118, 1.43], [.108, 1.49], [.055, 1.5]], 7), 0, SJ, { s: [1, 1, .98], soort: 4 }); voeg(new THREE.BoxGeometry(.07, .26, .03), 0, SJ, { x: .05, y: 1.27, z: .15, rz: -.08, soort: 4, tint: .9 });
  // hoofd: rond gezicht met heldere ogen, blosjes en een open lach. Alles ligt precies op de ronding van het gezicht
  const LACH = 8, BLOS = 9, vlak_ = (x, y) => .1157 * Math.sqrt(Math.max(.05, 1 - (x / .107) ** 2 - ((y - .162) / .126) ** 2)), opGezicht = (geo, x, y, los) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y; p.setXYZ(i, X, Y, vlak_(X, Y) + los); } geo.computeVertexNormals(); return geo; };
  voeg(new THREE.SphereGeometry(.118, 12, 8), 1, HU, { y: .162, s: [.907, 1.068, .98] }); voeg(new THREE.CylinderGeometry(.045, .055, .1, 6, 1, true), 1, HU, { y: -.02, tint: .85 }); voeg(new THREE.SphereGeometry(.0165, 8, 5), 1, HU, { y: .144, z: .1145, s: [1, .85, .8] });
  for (const q of [-1, 1]) {
    voeg(opGezicht(new THREE.CircleGeometry(1, 8).scale(.0155, .0205, 1), q * .041, .171, .003), 1, DO); voeg(opGezicht(new THREE.CircleGeometry(.0062, 5), q * .041 + .005, .179, .0055), 1, WI, { tint: 1.3 });
    voeg(opGezicht(new THREE.RingGeometry(.021, .0265, 5, 1, .6, 1.95), q * .041, .178, .003), 1, HA, { tint: .8 }); { const g = blosVlak([[.162, 0, .107, .126, .1157]], q * .06, .131, .031, .0022); voeg(g, 1, BLOS); const D4 = g.index ? delen.at(-1) : g, P = D4.attributes.position, A = D4.attributes.aD; for (let i = 0; i < P.count; i++) A.setZ(i, 1 - blosRand(.06, .131, .031)(P.getX(i), P.getY(i))); }
  }
  voeg(opGezicht(new THREE.CircleGeometry(1, 9, Math.PI, Math.PI).scale(.0385, .038, 1), 0, .12, .0025), 1, LACH); voeg(opGezicht(new THREE.CircleGeometry(1, 7).scale(.02, .0095, 1), 0, .0935, .004), 1, LACH, { tint: 9 }); voeg(opGezicht(new THREE.PlaneGeometry(.062, .0095, 4, 1), 0, .1155, .0045), 1, WI, { tint: 1.15 });
  voeg(new THREE.SphereGeometry(.127, 12, 5, 0, TAU, 0, 1.6), 1, HA, { y: .174, z: -.012, rx: -.5, s: [.94, 1.06, 1.06] }); voeg(new THREE.CylinderGeometry(.1, .085, .2, 7, 1, true, Math.PI * .5, Math.PI), 1, HA, { y: .08, z: -.03, s: [1.08, 1, .8], soort: 5 });
  voeg(new THREE.SphereGeometry(.14, 10, 4, 0, TAU, 0, Math.PI / 2), 1, M, { y: .222, z: -.03, rx: -.16, s: [.95, 1.06, 1.02], soort: 1 }); voeg(draai([[.13, .17], [.147, .185], [.147, .23], [.128, .245]], 10), 1, M, { y: .028, z: .012, rx: -.16, tint: .75, soort: 1 }); voeg(new THREE.SphereGeometry(.04, 7, 5), 1, WI, { y: .39, z: -.056, soort: 1 });
  { const g = draai([[.133, 0], [.119, .1], [.07, .19], [.0, .27]], 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.max(0, p.getY(i) - .09) / .18; p.setX(i, p.getX(i) + u ** 1.5 * .13); p.setY(i, p.getY(i) - u ** 2.2 * .08); } g.computeVertexNormals(); voeg(g, 1, M, { y: .226, z: -.022, rx: -.16, soort: 2 }); voeg(draai([[.13, .175], [.153, .19], [.153, .235], [.128, .25]], 10), 1, WI, { y: .028, z: .012, rx: -.16, soort: 2 }); voeg(new THREE.SphereGeometry(.036, 7, 5), 1, WI, { x: .15, y: .409, z: -.052, soort: 2 }); }
  for (const k of [0, 1]) {
    voeg(new THREE.CylinderGeometry(.066, .055, ARM1, 7, 1, true), 2 + k, J, { y: -ARM1 / 2 }); voeg(new THREE.SphereGeometry(.07, 8, 3, 0, TAU, 0, 1.6), 2 + k, J); voeg(new THREE.CylinderGeometry(.056, .05, ARM2 - .02, 7, 1, true), 4 + k, J, { y: -ARM2 / 2 + .01 }); voeg(new THREE.SphereGeometry(.055, 5, 3), 4 + k, SJ, { y: -ARM2 - .045, s: [.8, 1.25, 1] });
    voeg(new THREE.CylinderGeometry(.082, .066, DIJ, 5, 1, true), 6 + k, B, { y: -DIJ / 2 }); voeg(new THREE.CylinderGeometry(.066, .056, SCHEEN, 5, 1, true), 8 + k, B, { y: -SCHEEN / 2 }); voeg(new THREE.CylinderGeometry(.068, .07, .15, 5, 1, true), 8 + k, DO, { y: -SCHEEN + .06, tint: 1.6 }); voeg(new THREE.BoxGeometry(.105, .085, .27), 10 + k, DO, { y: -.037, z: .04, tint: 1.4 });
  }
  const basis = mergeGeometries(delen), N = menigte.length, BR = 38, D = drukte; D.bot = new Float32Array(BR * N * 4); D.tex = new THREE.DataTexture(D.bot, BR, N, THREE.RGBAFormat, THREE.FloatType); D.tex.needsUpdate = true; D.N = N; D.driehoeken = basis.attributes.position.count / 3;
  const geo = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'aD']) geo.setAttribute(n, basis.attributes[n]); geo.instanceCount = N; const getal = k => new THREE.Color(k).getHex(THREE.SRGBColorSpace), K1 = [], K2 = [], MA = [];
  for (const m of menigte) { const n = m.stijl, muts = h(n + 2.1), soort = muts < .5 ? 2 : muts < .9 ? 1 : 0; K1.push(getal(kies(JAS, n + 2.2)), getal(kies(BROEK, n + 2.3)), getal(soort === 2 ? (h(n + 2.4) < .78 ? '#d5202f' : '#1f8a55') : kies(WOLK, n + 2.5))); K2.push(getal(kies(HUID, n + 2.6)), getal(kies(HAAR, n + 2.7)), getal(kies(WOLK, n + 2.8))); MA.push((soort === 1 ? 1 : 0) + (soort === 2 ? 2 : 0) + (!m.kind && h(n + 2.9) < .38 ? 4 : 0) + (h(n + 3) < .7 ? 8 : 0) + (m.vrouw && h(n + 3.1) < .75 ? 16 : 0)); }
  geo.setAttribute('aK1', new THREE.InstancedBufferAttribute(new Float32Array(K1), 3)); geo.setAttribute('aK2', new THREE.InstancedBufferAttribute(new Float32Array(K2), 3)); geo.setAttribute('aM', new THREE.InstancedBufferAttribute(new Float32Array(MA), 1));
  const BOT = `uniform highp sampler2D uBot;\nmat4 bot(int b){ vec4 r0=texelFetch(uBot,ivec2(b*3,gl_InstanceID),0),r1=texelFetch(uBot,ivec2(b*3+1,gl_InstanceID),0),r2=texelFetch(uBot,ivec2(b*3+2,gl_InstanceID),0); return mat4(r0.x,r1.x,r2.x,0.,r0.y,r1.y,r2.y,0.,r0.z,r1.z,r2.z,0.,r0.w,r1.w,r2.w,1.); }\n`;
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.customProgramCacheKey = () => 'menigte'; mat.onBeforeCompile = q => {
    q.uniforms.uBot = { value: D.tex }; q.uniforms.uKrans = D.krans;
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\n${BOT}attribute vec4 aD; attribute vec3 aK1,aK2; attribute float aM; varying vec3 vKl; varying float vZ; vec3 kl(float c){ return pow(vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.,vec3(2.2)); }`)
      .replace('#include <beginnormal_vertex>', `mat4 bM=bot(int(aD.x+.5)); vec3 objectNormal=mat3(bM)*normal; int sl=int(aD.y+.5); vKl=(sl==0?kl(aK1.x):sl==1?kl(aK1.y):sl==2?kl(aK1.z):sl==3?kl(aK2.x):sl==4?kl(aK2.y):sl==5?kl(aK2.z):sl==6?vec3(.92,.9,.86):sl==8?vec3(.09,.009,.012):sl==9?kl(aK2.x)*mix(vec3(1.),vec3(1.06,.66,.6),aD.z):vec3(.035,.03,.032))*(sl==9?1.:aD.z); vZ=texelFetch(uBot,ivec2(36,gl_InstanceID),0).x; float zie=aD.w<.5?1.:mod(floor(aM/exp2(aD.w-1.)+.01),2.); if(vZ<.01) zie=0.;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=(bM*vec4(position*zie,1.)).xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKl; varying float vZ; uniform vec3 uKrans;').replace('#include <color_fragment>', 'if(vZ<.99&&fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>vZ) discard; diffuseColor.rgb*=vKl;')
      .replace('#include <opaque_fragment>', 'float ra=1.-abs(dot(normalize(normal),normalize(vViewPosition))); outgoingLight+=uKrans*(vKl*.62+(vKl+.12)*ra*ra*.75);\n#include <opaque_fragment>');
  };
  D.lijf = new THREE.Mesh(geo, mat); D.lijf.frustumCulled = false; D.lijf.visible = false; scene.add(D.lijf);
  // ---- lichtjes in de hand: kaars, scherm of sterretje. Altijd naar de camera gericht en ook van ver nog zichtbaar
  const lg = new THREE.InstancedBufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); lg.instanceCount = N;
  D.lampen = new THREE.Mesh(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uBot: { value: D.tex }, uT: D.tijd, uPix: D.pix, uKl: STOKKL }, vertexShader: BOT + `uniform float uT,uPix; uniform vec3 uKl[6]; varying vec2 vP; varying vec3 vL; varying float vS;
void main(){ vec4 e=texelFetch(uBot,ivec2(36,gl_InstanceID),0), g=texelFetch(uBot,ivec2(37,gl_InstanceID),0); vec4 p=viewMatrix*bot(int(e.y+.5))*vec4(0.,-.37,.02,1.); float s=e.w*e.x; vS=e.z; vP=position.xy;
  float fl=e.z<.5?.88+.12*sin(uT*9.+g.x*7.)*sin(uT*5.3+g.x*3.):e.z<1.5?1.:.72+.28*sin(uT*31.+g.x*9.)*sin(uT*23.+g.x*5.); vL=(e.z<.5?vec3(1.,.62,.24):e.z<1.5?vec3(.72,.86,1.):vec3(1.,.86,.5))*s*fl;
  float maat=max(e.z<.5?.24:e.z<1.5?.2:.3,-p.z*uPix*(e.z<1.5?8.5:10.)); if(e.z>2.5){ vL=uKl[gl_InstanceID%6]*.8*s; maat=max(.2,-p.z*uPix*3.2); } maat*=mix(.5,1.,smoothstep(2.5,10.,-p.z)); p.xy+=position.xy*maat*(s>.01?1.:0.); p.z+=.04; gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec2 vP; varying vec3 vL; varying float vS; uniform float uT; void main(){ float r=length(vP); if(r>1.) discard; float k=exp(-r*r*34.)*1.5+exp(-r*r*5.)*.34*(1.-r); if(vS>1.5&&vS<2.5){ float a=atan(vP.y,vP.x); k+=pow(abs(sin(a*3.5+floor(uT*17.)*1.7)),18.)*(1.-r)*(1.-r)*.7; } gl_FragColor=vec4(vL*k+vec3(exp(-r*r*70.))*length(vL)*.6,1.);\n#include <colorspace_fragment>\n}` })); D.lampen.frustumCulled = false; D.lampen.visible = false; D.lampen.renderOrder = 3; scene.add(D.lampen);
  { const c = new THREE.CapsuleGeometry(.017, .27, 2, 6), g = new THREE.InstancedBufferGeometry(); g.index = c.index; g.setAttribute('position', c.attributes.position); g.instanceCount = N; // in het kerstverhaal houdt iedereen een lichtstaafje vast, elk in zijn eigen kleur
    D.stokken = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uBot: { value: D.tex }, uKl: STOKKL }, vertexShader: BOT + `uniform vec3 uKl[6]; varying vec3 vK; void main(){ vec4 e=texelFetch(uBot,ivec2(36,gl_InstanceID),0); float s=e.w*e.x>.01?1.:0.; vec4 p=viewMatrix*bot(int(e.y+.5))*vec4(position.x*s,-.325-position.z*s,.03+position.y*s,1.); vK=mix(uKl[gl_InstanceID%6],vec3(1.),.45); gl_Position=projectionMatrix*p; }`, fragmentShader: 'varying vec3 vK; void main(){ gl_FragColor=vec4(vK,1.);\n#include <colorspace_fragment>\n}' })); D.stokken.frustumCulled = false; D.stokken.visible = false; scene.add(D.stokken); }
  D.vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 9).rotateX(-Math.PI / 2), figuur.vlek.material, N); D.vlek.frustumCulled = false; D.vlek.visible = false; scene.add(D.vlek);
  // botten schrijven: dezelfde tekenroutine als het gewone publiek, maar dan naar de textuur
  const pen = { setMatrixAt(j, M4) { const o = j * 12 + Math.floor(j / 12) * 8, e = M4.elements, d = D.bot; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d[o + r * 4 + c] = e[c * 4 + r]; } }; // 38 blokjes van vier getallen per persoon
  for (const m of menigte) { const b = m.nr * 12; m.opRomp = [[pen, b]]; m.opKop = [[pen, b + 1]]; m.opArm = [[pen, b + 2]]; m.opPols = [[pen, b + 4]]; m.opDij = [[pen, b + 6]]; m.opScheen = [[pen, b + 8]]; m.opVoet = [[pen, b + 10]]; m.vlekken = D.vlek; }
}
const olas = [[11.5, (m) => Math.hypot(m.x, m.z) / 13], [43.4, m => (9 - m.x) / 9], [48.9, m => (m.x + 9) / 10], [51.9, m => (9 - m.x) / 10], [55.9, m => (m.x + 9) / 10], [31.9, m => (9 - m.x) / 11], [27.4, m => (m.x + 9) / 11], [59.4, m => (m.x + 9) / 10], [61.2, m => (9 - m.x) / 10]]; // golven door de menigte
function stapMenigte(t, dt) { // wie komt eraan, wie staat er, wie gaat weg
  const D = drukte; if (kshow.aan && !D.aan) { // vaste wandelaars staan stil tijdens de show: groepjes maken plaats waar zij uitkomen
    if (D.weg > 6) { D.aan = true; for (const m of menigte) { m.modus = 'heen'; m.zicht = 0; } const L = mensen.filter(m => m.soort === 'loopt').map(m => [m.px + Math.sin(m.pr) * (m.lopend ? .55 : 0), m.pz + Math.cos(m.pr) * (m.lopend ? .55 : 0)]).concat(DRAAGPLEK) /* ook niemand door de stapeltjes pakjes */; for (const m of menigte) m.g.over = false; for (const m of menigte) { const g = m.g; if (m === g.leden[0]) g.vrij = 99; if (L.some(([x, z]) => Math.hypot(x - m.x, z - m.z) < .6)) g.over = true; for (const [x, z] of L) { const dx = x - m.x, dz = z - m.z, lang = dx * g.hx + dz * g.hz; if (lang > 0 && Math.abs(dx * g.hz - dz * g.hx) < .72) g.vrij = Math.min(g.vrij, lang - .6); } } } // wie langs een stilstaande wandelaar zou lopen, duikt pas voorbij hem op uit het donker
  } else if (!kshow.aan && D.aan) { D.aan = false; D.weg = 0; for (const m of menigte) { m.modus = 'weg'; m.z0 = m.zicht; } D.sim0 = Math.min(10.3, kshow.t); }
  if (!D.aan) { D.weg += dt; if (D.weg > 6) return false; }
  D.sim = (D.sim0 || 0) - 1.3 * (D.weg - .5 * (1 - Math.exp(-D.weg / .5))); const kt = Math.max(kshow.t, Math.min(12, kshow.T - (kshow.S?.volk ?? 0))); // op oudejaarsavond komen ze al voor middernacht aan
  for (const m of menigte) {
    const g = m.g, vorig = m.d, t0 = g.arr - g.L / g.v - .35, heen = m.modus === 'heen', q = Math.max(0, (heen ? kt : D.sim) - t0) * g.v, s = q < g.L - .5 ? q : g.L - .5 * Math.exp(-(q - g.L + .5) / .5); m.d = Math.max(0, g.L - s); // teruggaan is dezelfde weg achterstevoren, dus ook dan kruist niemand
    if (heen) { const start = Math.max(.25, t0) + (m.nr % 7) * .16; m.zicht = g.over ? 0 : glad(start, start + 1, kt + 1.9); } else { const h = m.nr * .37 % 1; m.zicht = m.z0 * (1 - glad(2.3 + h, 3.5 + h, D.weg)); }
    if (g.vrij < 12) m.zicht *= 1 - glad(Math.max(.05, g.vrij - 1.3), Math.max(.4, g.vrij), m.d);
    if (m.op) m.zicht = m.op.zicht;
    m.vaart = dt > 0 ? Math.abs(vorig - m.d) / dt : 0; if (m.vaart > 4) m.vaart = 0; m.weg += Math.abs(vorig - m.d) < .3 ? Math.abs(vorig - m.d) : 0; m.dta += dt;
  }
  return true;
}
// Sprongen: een op elke tel van het aftellen, een reeks als de ster aangaat en bij de grote knallen. Ieder springt net iets anders
const SPRONG = [[4.5, 1, .8], [5.75, 1, .9], [7, 1, 1], [11.5, 5, 1.25], [30.45, 2, .8], [46.45, 2, .8], [62.45, 2, .8], [69.95, 4, 1], [78.45, 3, 1], [94.4, 5, 1.25], [96.9, 3, 1.1]]; // op de klok van het geluid: telkens waar een nieuw deel van het lied begint
function springt(f) { if (!kshow.aan) return 0; const k = kshow.A - .02 - (f * .73 % 1) * .13; for (const [q, n, h] of kshow.S.sprong) { const u = (k - q + .1) / .43; if (u > 0 && u < n) return Math.sin((u % 1) * Math.PI) * h * (1 - .1 * Math.floor(u)) * (.75 + .25 * Math.sin(f * 7)); } return 0; }
function menigteHouding(m, i, t) {
  const g = m.g, kt = kshow.t, b = (kshow.s - SHOW.muziek) * 2, w = uDans.value, op = m.op, lh = m.lichtHand, zl = lh ? 1 : -1, aan = kshow.aan ? 1 : 1 - glad(0, 1.2, drukte.weg), fin = glad(43.5, 46, kt - m.f % 1.6) * (1 - glad(61.5, 63, kt)) * aan; let ola = 0; for (const [T, na] of olas) { const q = kt - T - na(m); if (q > 0 && q < 1.5) ola = Math.max(ola, demp(q, 0, .34, .6, 1.4)); } ola *= aan;
  const deint = kant(b / 4 + m.x * .035 + (m.f % 1 - .5) * .12); // de zee van lichtjes wiegt samen, met een kleine golf erin
  let kracht = m.licht === 0 ? meng(.95, .5, glad(11, 13, kt)) : m.licht === 1 ? glad(27, 29, kt - m.f % 2) * .85 : 0; kracht = Math.max(kracht, m.licht < 0 ? 0 : fin) * aan; if (VS.staafjes) kracht = 1; // het donkere begin van de kerstshow: iedereen heeft een lichtje vast
  if (op) { // op de schouders van papa of mama
    vH.set(0, 1.4, -.135).applyMatrix4(mT); H.x = vH.x; H.z = vH.z; H.ry = op.pr; H.y = vH.y - HEUP * m.s + .035; m.los = 1; H.b = [[-1.3, 1.12, .34], [-1.3, 1.12, .34]]; H.buk = -.02 + .03 * Math.sin(b * Math.PI * .5 + m.f); H.lz = -.05 * deint * (w + fin); H.hx = -.2 + .06 * ruis1(t * .6, m.nr); H.hy = ruis1(t * .4 + m.f, m.nr) * .4; zetOpkijk(t); blik(m, opkijk.x, opkijk.y, opkijk.z, opkijk.w * .8 * (1 - glad(1.4, 2.1, Math.abs(koersNaar(opkijk.x, opkijk.z, H.ry)))), 0);
    const hoog = Math.max(glad(-.2, .3, ruis1(t * .3 + m.f, m.nr + 7)) * glad(8, 12, kt), fin, ola, demp(kt, 11.8, 12.3, 14, 14.8), demp(kt, 34.4, 34.9, 36.6, 37.2)) * aan; for (const k of [0, 1]) { const q = k ? 1 : -1; reik(k, q * .1, 1.05, .16, 1); grijp(k, q * (.3 - .04 * ola) + .11 * (fin > .1 ? kant(b / 4 - .12 + m.x * .035) : Math.sin(b * Math.PI / 2 + m.f)), 1.72 + .1 * ola + .04 * Math.sin(b * Math.PI + k * 2), .08, k === lh ? hoog : hoog * Math.max(glad(-.2, .2, ruis1(t * .25 + m.f, m.nr + 3) + ola * 2), demp(kt, 11.8, 12.3, 14, 14.8), demp(kt, 34.4, 34.9, 36.6, 37.2))); m.palm[k] = q * hoog; }
  } else {
    const loopt = glad(.08, .6, m.vaart), uit = m.modus === 'weg', koers = Math.atan2(uit ? g.hx : -g.hx, uit ? g.hz : -g.hz), doel = uit ? koers : meng(koers, koers + Math.atan2(Math.sin(m.ry - koers), Math.cos(m.ry - koers)), glad(1.3, .15, m.d)), dr = Math.atan2(Math.sin(doel - m.kr), Math.cos(doel - m.kr)); m.kr += m.zicht < .03 ? dr : dr * (1 - Math.exp(-m.dt1 * 5));
    H.x = m.x + g.hx * m.d; H.z = m.z + g.hz * m.d; H.ry = m.kr; const st = 1 - loopt; staat(m, t); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= st; if (loopt > 0) stapt(m, m.weg / m.s, 1.12 * m.gang.pas, loopt, 1); rustArmen(m, t, [st, st]);
    if (st > 0 && kt < 5 && !uit && g.leden.length > 1) { const B = g.leden[(g.leden.indexOf(m) + 1) % g.leden.length]; blik(m, B.x, 1.55 * B.s, B.z, st * glad(-.2, .2, ruis1(t * .4 + m.f, m.nr)) * (1 - glad(3.6, 4.6, kt)), .2); }
    const op1 = st * glad(3.4, 5, kt) * aan; H.hx = meng(H.hx, -.3 + .05 * ruis1(t * .5, m.nr), op1); H.hy *= 1 - .6 * op1;
    // aftellen en juichen met een eigen vertraging
    const oj = 8 + m.f % 5; m.jv = (m.jv || 0) + ((kshow.arm - (m.jarm || 0)) * oj * oj - 1.8 * oj * (m.jv || 0)) * m.dt1; m.jarm = klem((m.jarm || 0) + m.jv * m.dt1, 0, 1.1); const ja = glad(0, 1, m.jarm) * st * aan; for (const k of [0, 1]) if (k === m.nr % 2 || m.nr % 3) grijp(k, (k ? 1 : -1) * (.3 + .02 * (m.nr % 4)) + Math.sin(t * 7 + m.f * 3) * .05, 1.8 + .03 * (m.nr % 3), .08, ja); H.y += springt(m.f) * (m.kind ? .3 : m.nr % 5 ? .17 : .03) * st * (1 - glad(.2, 1, m.vaart));
    if (w > .01) feestdans(m, t, w * st, m.draagt ? 1 : 0);
    if (kshow.S?.van && kshow.T > 0 && kshow.T < (kshow.S.feestTot ?? 22.5) && ja > .01) { const b2 = kshow.A * 2 - m.f * .1, op = Math.abs(Math.sin(b2 * Math.PI / 2)); for (const k of [0, 1]) if (k === m.nr % 2 || m.nr % 4) grijp(k, (k ? 1 : -1) * (.3 + .03 * (m.nr % 4)) + Math.sin(b2 * Math.PI / 2 + m.f) * .05, 1.74 + .1 * op + .03 * (m.nr % 3), .07, ja); H.y += op * (m.kind ? .13 : .04 + .02 * (m.nr % 3)) * ja * (1 - glad(.2, 1, m.vaart)); H.hx = meng(H.hx, -.22, ja * .6); } // na nul feest het hele plein: armen in de lucht en springen op de maat
    if (kracht > .02 && (m.licht >= 0 || VS.lichtjes)) { // kaars voor zich uit in het donker, filmen bij het vuurwerk, en in de finale alles de lucht in
      const vast = VS.lichtjes ? 1 : (m.licht === 0 ? 1 - glad(10.6, 12, kt) : 0) * aan, filmt = !VS.staafjes && m.licht === 1 ? glad(27, 28.6, kt - m.f % 2) * (1 - glad(43, 44.5, kt)) * (.25 + .75 * glad(-.35, .05, ruis1(t * .13 + m.f, m.nr + 50))) * aan : 0; if (VS.zwaai) { const z = Math.sin(VS.t * Math.PI + m.x * .12 + (m.f % 1 - .5) * .5); grijp(lh, zl * .27 + .16 * z, 1.8 - .04 * Math.abs(z), .1, 1); H.zij += .05 * z; H.lz -= .03 * z; } else grijp(lh, zl * .13, 1.2 + .01 * Math.sin(t * 1.7 + m.f), .3, vast); if (filmt > 0) { for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .2, 1.87, .14, filmt); m.palm[0] = m.palm[1] = 0; }
      grijp(lh, zl * .27 + .13 * kant(b / 4 - .1 + m.x * .035 + (m.f % 1 - .5) * .12), 1.83 - .03 * Math.abs(deint), .08, fin * st);
    }
    if (ola > 0) { for (const k of [0, 1]) if (!m.draagt) grijp(k, (k ? 1 : -1) * .22, 1.86, .06, ola); H.y += ola * ola * (m.kind ? .16 : .07); H.hx -= .1 * ola; }
    if (m.draagt) for (const k of [0, 1]) if (!VS.lichtjes || k !== lh) reik(k, (k ? 1 : -1) * .13, 1.2, .2, 1);
    H.y += m.hoogte0;
  }
  for (const k of [0, 1]) { const d = HAND[k], q = k ? 1 : -1, op_ = d.w > 0 && d.lok ? glad(1.3, 1.42, d.p.y) : 0; if (op_) { const x = .19 * m.kop + .07; if (d.p.x * q < x) d.p.x = q * meng(d.p.x * q, x, op_); } } // een hand komt nooit voor of in het eigen gezicht
  const o = (m.nr * 38 + 36) * 4, d = drukte.bot; d[o] = m.zicht; d[o + 1] = 4 + lh; d[o + 2] = VS.staafjes ? 3 : Math.max(0, m.licht); d[o + 3] = kracht; d[o + 4] = m.f;
}

// Enkel wie in beeld is, wordt elk beeldje berekend. Wie erbuiten staat komt af en toe aan de beurt, zodat hij klaarstaat als de camera draait
const zichtF = [new THREE.Frustum(), new THREE.Frustum()], zichtM = new THREE.Matrix4(), zichtB = new THREE.Sphere(), zichtC = new THREE.PerspectiveCamera(); let beeldNr = 0; const zichtbaar = { dorp: true, publiek: true };
function zetZicht() { // het beeld van daarnet, en bij een verhaal meteen ook het beeld dat nu komt
  beeldNr++; camera.updateMatrixWorld(); zichtF[0].setFromProjectionMatrix(zichtM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const C = kman.soort === 'verhaal' && zicht === 'kman' && film.F.shot ? film.beeld(kc.vak?.[0] || [0, 0, scherm.w, scherm.h], scherm.w, scherm.h) : null;
  if (C) { zichtC.fov = C.fov * 1.1; zichtC.aspect = camera.aspect; zichtC.near = .1; zichtC.far = 900; zichtC.position.copy(C.p); zichtC.lookAt(C.d); zichtC.updateProjectionMatrix(); zichtC.updateMatrixWorld(); zichtF[1].setFromProjectionMatrix(zichtM.multiplyMatrices(zichtC.projectionMatrix, zichtC.matrixWorldInverse)); if (film.F.nieuw) zichtF[0].copy(zichtF[1]); } else zichtF[1].copy(zichtF[0]);
}
const inZicht = (x, y, z, r) => { zichtB.center.set(x, y, z); zichtB.radius = r; return zichtF[0].intersectsSphere(zichtB) || zichtF[1].intersectsSphere(zichtB); };
// Armen in de verhalen (wie op het podium luistert en wie meespeelt): nooit kaarsrecht, elleboog op zijn plaats, geen sprongen, en meeleunen naar wat te ver ligt
const ARM_L = ARM1 + ARM2 + .04, faR = [0, 1].map(() => new Array(9)), faS = new V3(), faI = new THREE.Matrix4(), faP = new V3(), faE = new V3(), faQ = new V3(), faU = new V3(), faV = new V3(), faW = new V3(), faN = new V3();
const armBreed = m => m.vrouw || m.kind ? .168 : .178;
function rompStand(m, buk, romp) { maakM(mT, 0, HEUP, 0, buk, 0, H.zij).premultiply(mB).multiply(mD.makeTranslation(0, -HEUP, 0)); return romp; }
function filmLeun(m, s, dt, weer) { // ligt een doel verder dan 90 procent van de arm, dan draait de schouder mee en buigt de romp
  const twee = HAND.every(d => d.w > .3 && !d.lok), sx = armBreed(m); let bij = 0, draai = 0;
  for (const k of [0, 1]) { const d = HAND[k], q = k ? 1 : -1, R = faR[k]; if (d.w < .01 || d.lok) continue; let b = 0;
    for (let j = 0; j <= 8; j++) { const r = H.romp - (twee ? 0 : q * j * .045), x = q * sx; rompStand(m, H.buk + j * .055); R[j] = faS.set(x * Math.cos(r), SCHOUDER, -x * Math.sin(r)).applyMatrix4(mT).distanceTo(d.p) / s / ARM_L; if (R[j] <= .9) { b = j ? j - 1 + (R[j - 1] - .9) / (R[j - 1] - R[j]) : 0; break; } if (j && R[j] > R[j - 1] - .001) { b = j - 1; break; } b = j; }
    if (b * d.w > bij) { bij = b * d.w; draai = twee ? 0 : -q * bij * .045; } }
  const v = weer ? 1 : 1 - Math.exp(-dt * 10), L = m.leun_ ||= [0, 0]; L[0] += (bij * .055 - L[0]) * v; L[1] += (draai - L[1]) * v; H.buk += L[0]; H.hx -= L[0] * .6; H.romp += L[1];
}
const buitenRomp = p => { const u = klem((p.y - .8) / .5, 0, 1), rx = .245 - .02 * u, rz = .19; if (p.y > 1.38 || p.y < .78) return 1; return (p.x / rx) ** 2 + (p.z / rz) ** 2; };
function filmArm(m, k, s, dt, weer) { // aS = schouder en aE, aT = de losse arm, in de wereld. Geeft aE en aT terug; false = de losse arm is goed
  const d = HAND[k], q = k ? 1 : -1, A = (m.arm_ ||= [0, 1].map(() => ({ o: new V3(), v: new V3(), r: new V3(), rv: new V3(), e: new V3(), n: 0 })))[k];
  if (!k) faI.copy(mT).invert(); faS.copy(aS).applyMatrix4(faI); faP.copy(aT).applyMatrix4(faI); faE.copy(aE).applyMatrix4(faI); faQ.copy(faE).sub(faS); faU.copy(faP).sub(faS).normalize(); faQ.addScaledVector(faU, -faQ.dot(faU)); if (faQ.lengthSq() < 1e-5) faQ.set(q * .3, -.2, -1); faQ.normalize(); // faQ: waar de losse elleboog heen wijst
  const w = Math.min(1, d.w); if (w > 0) { vH.copy(d.p); if (!d.lok) vH.applyMatrix4(faI); if (w >= .999) faP.copy(vH); else { faV.copy(faP).sub(faS); vH.sub(faS); const la = faV.length() || .01, lb = vH.length() || .01, uit = Math.sin(w * Math.PI) * klem((1 - faV.dot(vH) / la / lb) * .6, 0, .8); faV.multiplyScalar((1 - w) / la).addScaledVector(vH, w / lb); faV.z += uit; faV.x += q * uit * .5; faP.copy(faS).addScaledVector(faV.normalize(), meng(la, lb, w)); } } // tussen los en vast draait de hand in een boog om de schouder, niet dwars door het lijf
  { const g = glad(.05, .5, w) * glad(-.04, .08, faP.z); if (g > 0) { let mis = 0; for (const f of [1, .78]) { const x = meng(faS.x, faP.x, f), y = meng(faS.y, faP.y, f) - .1 * (1 - f), z = meng(faS.z, faP.z, f), X = x / .235; if (y > .8) mis = Math.max(mis, (.18 * Math.max(0, 1 - X * X) - z) * glad(.8, .9, y) * glad(1.4, 1.3, y)); } faP.z += mis * g; } } // hand en onderarm gaan voor de borst langs, niet erdoor
  // een doel dat verspringt wordt een vloeiende beweging: het verschil wordt opgevangen en loopt weg
  if (weer) { A.o.set(0, 0, 0); A.v.set(0, 0, 0); A.rv.set(0, 0, 0); A.n = 0; } else if (dt > 1e-4) {
    if (A.n > 0) { faV.copy(faP).sub(A.r).divideScalar(dt); faW.copy(faV).sub(A.rv); const h = faW.length() * dt; if (h > Math.max(.03, dt * 1.1)) { A.o.add(A.r).addScaledVector(A.rv, dt).sub(faP); A.v.add(A.rv); if (A.v.length() > 2) A.v.setLength(2); A.rv.set(0, 0, 0); } else A.rv.copy(faV); }
    const W_ = 15, n = Math.max(1, Math.round(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { A.v.addScaledVector(A.o, -W_ * W_ * h).addScaledVector(A.v, -Math.min(.9, 2 * W_ * h)); A.o.addScaledVector(A.v, h); } if (A.o.lengthSq() < 1e-7) { A.o.set(0, 0, 0); if (A.v.lengthSq() < 1e-4) A.v.set(0, 0, 0); } A.n++;
  } else if (!A.n) A.n = 1; A.r.copy(faP); faP.add(A.o);
  if (w <= .001 && A.o.lengthSq() < 1e-6) { A.e.set(0, 0, 0); return false; }
  faU.copy(faP).sub(faS); const l0 = faU.length(), l = klem(l0, .1, ARM_L * (d.lok ? .93 : .965)); faU.divideScalar(l0 || 1); const u = (ARM1 * ARM1 - (ARM2 + .04) ** 2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, ARM1 * ARM1 - u * u));
  const hoog = glad(-.05, .28, faP.y - SCHOUDER); faV.set(q * meng(.42, 1, hoog), meng(-1, -.5, hoog), meng(-.38, -.05, hoog)); faV.addScaledVector(faU, -faV.dot(faU)).normalize(); faV.multiplyScalar(glad(0, .5, w)).addScaledVector(faQ, 1 - glad(0, .5, w)); // elleboog omlaag, of opzij als de hand omhoog is
  if (A.e.lengthSq() > .1 && !weer) faV.normalize().lerp(A.e, Math.exp(-dt * 18)); faV.addScaledVector(faU, -faV.dot(faU)); if (faV.lengthSq() < 1e-5) faV.copy(faQ); faV.normalize(); A.e.copy(faV);
  faW.crossVectors(faU, faV); const kant = Math.sign(faW.x * q) || 1; for (let j = 0; j <= 18; j++) { const a = j * .09 * kant; faN.copy(faV).multiplyScalar(Math.cos(a)).addScaledVector(faW, Math.sin(a)); faE.copy(faS).addScaledVector(faU, u).addScaledVector(faN, h); if (buitenRomp(faE) >= 1) break; } // nooit een elleboog in het lijf
  faP.copy(faS).addScaledVector(faU, l); if (window.__armMeet) (m.meet ||= [])[k] = { P: faP.clone(), E: faE.clone(), S: faS.clone(), l0: l0 / ARM_L, w, lok: d.lok }; aE.copy(faE).applyMatrix4(mT); aT.copy(faP).applyMatrix4(mT); return true;
}
// In de show staat er aan de zijkant van het beeld niemand half in beeld: wie een groot deel van de opname door de rand gesneden wordt en groot genoeg is om op te vallen, staat er voor die opname niet
const STILSTAAND = new Set(['kijk', 'kind', 'groet', 'praat', 'luistert', 'koopt', 'ouder', 'show', 'drink', 'koud', 'kerst', 'kuiert', 'kijker', 'prater', 'supporter', 'edkijk', 'edsup', 'edwuift', 'zweefouder']), RAND = { o: null, C: [], wissel: false }, RANDM = new THREE.Matrix4(), RANDP = new V3();
function zetRand() { const o = kshow.aan && zicht === 'show' ? opnameStraks() : null, sleutel = o ? o.naam + o.t + camera.aspect.toFixed(2) : null; RAND.wissel = sleutel !== RAND.o; if (!RAND.wissel) return; RAND.o = sleutel; RAND.C = []; RAND.n = (RAND.n || 0) + 1; if (!o) return;
  const L = script().opnames, tot = L[L.indexOf(o) + 1]?.t ?? SHOW.eind; for (let i = 0; i < 9; i++) { const c = showCam(meng(o.t, tot, i / 8 * .98) + 1e-3); RAND.C.push([new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.projectionMatrix.elements[0], c.projectionMatrix.elements[5]]); } }
function doorDeRand(x, y, z, s) { let n = 0; for (let i = 0; i < 9; i++) { const [M, a, b] = RAND.C[i]; const e = M.elements, w = e[3] * x + e[7] * (y + .9 * s) + e[11] * z + e[15]; if (w < .5 || 1.8 * s * b / w < .13) continue; RANDP.set(x, y + .9 * s, z).applyMatrix4(M); const h = .9 * s * b / w, q = Math.abs(RANDP.x), d = .36 * s * a / w; if (RANDP.y - h < 1 && RANDP.y + h > -1 && (q - d < 1 && q + d > 1 || q - d < 1 && RANDP.y + h + 1 < .8 * h)) n += i === 0 || i === 8 ? 3 : 1; } return n > 2; } // ook wie onderaan enkel met zijn hoofd in beeld komt
// Lichtstaafjes voor het kerstverhaal: iedereen heeft er een vast, in zes kleuren zoals bij de schaatsers in het donker
const stokHand = m => m.ding?.[1] && m.ding[1] !== 'lampion' && !m.ding[0] ? 0 : 1;
const STOK = (() => { const N = 420, s = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.017, .27, 2, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), N), g = new THREE.BufferGeometry(), c = document.createElement('canvas'); c.width = c.height = 64; { const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.2, '#8a8a8a'); q.addColorStop(.5, '#262626'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: .4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.setColorAt(0, new THREE.Color()); for (const o of [s, p]) { o.frustumCulled = false; o.visible = false; scene.add(o); } p.renderOrder = 6; return { N, s, p }; })();
function zetStokken() {
  const aan = !!VS.staafjes; if (!aan && !STOK.s.visible) return; STOK.s.visible = STOK.p.visible = aan; if (figuur.lampion) figuur.lampion.visible = figuur.lampion.visible && !aan; if (!aan) return; const P = STOK.p.geometry.attributes.position, C = STOK.p.geometry.attributes.color; let n = 0;
  const bij = (M, nr) => { if (n >= STOK.N) return; const kl = STOKKL.value[nr % 6], e = M.elements; STOK.s.setMatrixAt(n, M); STOK.s.setColorAt(n, kK.copy(kl).lerp(kWit_, .5).multiplyScalar(1.15)); P.setXYZ(n, e[12], e[13], e[14]); C.setXYZ(n, kl.r * .8, kl.g * .8, kl.b * .8); n++; };
  for (const A of [mensen, kermis.inZicht]) A.forEach((m, i) => { if (m.stok && m.soort !== 'schaats' && !m.menigte && !m.randWeg && !m.inWeg && !(m.schuil >= 1) && Math.abs(m.px) < 1e5) bij(m.stok, i + (m.stijl || 0)); });
  for (const e of elfen) if (e.stok && beeldNr - e.stokN < 14 && e.p.y > -5) bij(e.stok, e.i + 2); koor.stokken?.forEach((M, i) => bij(M, i + 1));
  STOK.s.count = n; STOK.p.geometry.setDrawRange(0, n); STOK.s.instanceMatrix.needsUpdate = STOK.s.instanceColor.needsUpdate = P.needsUpdate = C.needsUpdate = true;
}
const kK = new THREE.Color(), kWit_ = new THREE.Color('#ffffff');
function zetMensen(t) {
  zetShow(t); zetRand(); const dtn = klem(t - mensTijd, 0, .1); let dtm = dtn, volg = 1 - Math.exp(-dtm * 11); mensTijd = t;
  const teken = (m, i) => {
    if (m.schuil >= 1 && !m.groep && m.isWeg && m.soort !== 'loopt' && m.soort !== 'post' && m.soort !== 'gezin' && m.soort !== 'perron') { if (m.soort === 'rij') zetRijStap(m, t); return; } // verborgen en al weggetekend
    m.kantel = 0; m.palm[0] = m.palm[1] = 0; VOET[0] = VOET[1] = null; VDRAAI[0] = VDRAAI[1] = 0; H.grond = H.hoog = 0; m.gsm.s = m.gsm.flits = 0; leefHouding(m, i, t); if (VS.lichtjes && !m.menigte && !m.zit && !m.groep && m.soort !== 'schaats' && m.soort !== 'gezin') { const k = stokHand(m); if (VS.zwaai) { const z = Math.sin(VS.t * Math.PI + i * .13); grijp(k, (k ? 1 : -1) * .27 + .16 * z, 1.8 - .04 * Math.abs(z), .1, 1); H.zij += .05 * z; H.lz -= .03 * z; } else grijp(k, (k ? 1 : -1) * .14, 1.2 + .012 * Math.sin(t * 1.6 + i), .3, 1); m.palm[k] = 0; } m.px = H.x; m.pz = H.z; m.pr = H.ry; m.isWeg = m.schuil >= 1; if (m.randN !== RAND.n) { m.randN = RAND.n; m.randWeg = m.op ? !!m.op.randWeg : kshow.film && m.soort !== 'gezin' && ((VS.wegSoort || []).includes(m.soort) || VS.weg.some(q => Math.hypot(H.x - q[0], H.z - q[1]) < q[2])) || RAND.C.length > 0 && (m.menigte || STILSTAAND.has(m.taak || m.soort)) && doorDeRand(H.x, H.y, H.z, m.s); } if (m.randWeg && m.menigte) drukte.bot[(m.nr * 38 + 36) * 4] = 0; m.inWeg = kshow.film && !m.randWeg && !m.menigte && m.soort !== 'gezin' && VS.weg.some(q => Math.hypot(H.x - q[0], H.z - q[1]) < q[2]); const s = m.randWeg || m.inWeg ? .001 : VS.ijs && m.soort === 'schaats' ? Math.max(.001, m.s * (VS.ijs[dansers().indexOf(m)] ?? 0)) : m.schuil ? Math.max(.001, m.s * (1 - m.schuil)) : m.s, top = DIJ + SCHEEN + m.zool, schaats = m.soort === 'schaats';
    // het laagste been raakt altijd de grond
    const reikt = k => { const b = H.b[k]; return (DIJ * Math.cos(b[0]) + SCHEEN * Math.cos(b[0] + b[1])) * Math.cos(b[2]) + m.zool; }, r0 = reikt(0), r1 = reikt(1), rm = Math.max(r0, r1), zak = (meng(rm, H.hoog + m.zool, H.grond) - HEUP) * (1 - m.los);
    if (m.irisPlek || m.dame) { let oog = 0; if (m.groep && kman.soort === 'verhaal') { const top = m.dame ? -.2 : -.4, te = top - H.hx; if (te > 0) { H.hx = top - .1 * (1 - Math.exp(-te / .1)); H.buk -= .13 * (1 - Math.exp(-te / .35)); oog = glad(.05, .5, te); } } const o = m.irisPlek?.[0].geometry.attributes.oogKijk, y = .0052 * oog; if (o && Math.abs(o.getY(m.irisPlek[1]) - y) > 1e-5) { o.setXY(m.irisPlek[1], 0, y); o.needsUpdate = true; } } // in een verhaal kijkt niemand met zijn hoofd in de nek: de nek doet hoogstens 29 graden, de rug leunt wat achterover en de ogen doen de rest
    maakM(mB, H.x, H.y + (schaats ? .055 : .04), H.z, H.lx, H.ry, H.lz, s); mB.multiply(mD.makeTranslation(0, zak, 0));
    const speelt = !!m.groep && kman.soort === 'verhaal', weer = speelt && (film.F.nieuw || m.uit_ || dtm > .25); if (speelt) { m.uit_ = false; filmLeun(m, s, dtm, weer); }
    maakM(mT, 0, HEUP, 0, H.buk, 0, H.zij).premultiply(mB).multiply(mD.makeTranslation(0, -HEUP, 0));
    maakM(mD, 0, 0, 0, 0, H.romp, 0).premultiply(mT); zetIn(m.opRomp, 0, mD);
    if (m.opRok) { const rok = m.spin * (1 - .6 * klem(H.buk, 0, 1)); maakM(mD, 0, .965, 0, H.buk * .55, H.romp * .5, 0).premultiply(mB); mD.scale(sH.set(1 + rok * .42, 1 - rok * .62, 1 + rok * .42)); zetIn(m.opRok, 0, mD); }
    maakM(mD, 0, NEK - .035, .006, H.hx - H.lx * .4 * (1 - m.los), H.hy, H.hz, m.kop).premultiply(mT); zetIn(m.opKop, 0, mD);
    aZ.set(0, 0, 1).transformDirection(mT); mX.set(1, 0, 0).transformDirection(mT); mY.set(0, 1, 0).transformDirection(mT); const rc = Math.cos(H.romp), rs = Math.sin(H.romp);
    for (const k of [0, 1]) {
      const q = k ? 1 : -1, b = H.b[k], a = H.a[k], d = HAND[k], dik = m.dik;
      if (m.zit) { // ruiter: dij over het zadel, scheen langs de flank
        aS.set(q * .15, HEUP, 0).applyMatrix4(mB); aE.set(q * .487, HEUP - .085, .19).applyMatrix4(mB); aT.set(q * .515, HEUP - .45, .09).applyMatrix4(mB);
        zetIn(m.opDij, k, bot(mP, aS, aE, 1, s)); zetIn(m.opScheen, k, bot(mP, aE, aT, 1, s)); zetIn(m.opVoet, k, maakM(mO, q * .515, HEUP - .45, .09, -.12, q * .22, 0).premultiply(mB));
      } else {
      // been, met een enkel die vlak staat of de tenen strekt
      maakM(mO, q * .088 * (schaats ? .8 : 1), HEUP, 0, b[0], 0, q * b[2]).premultiply(mB); zetIn(m.opDij, k, mP.copy(mO).scale(sH.set(dik, 1, dik)));
      maakM(mD, 0, -DIJ, 0, b[1], 0, 0); mO.multiply(mD); zetIn(m.opScheen, k, mP.copy(mO).scale(sH.set(dik, 1, dik)));
      const vlak = (1 - glad(.05, .3, rm - (k ? r1 : r0))) * (1 - m.los) * (H.y > .05 && schaats ? 0 : 1); maakM(mD, 0, -SCHEEN, 0, VOET[k] !== null ? VOET[k] - b[0] - b[1] : meng(schaats ? .62 : .12, -(b[0] + b[1]), vlak), (m.uit || 0) * q + VDRAAI[k] + (m.vry ? m.vry[k] : 0), -q * b[2] * vlak * .8); mO.multiply(mD); zetIn(m.opVoet, k, mO);
      }
      // arm: vrije houding of naar een doelpunt
      const sx = q * (schaats ? (m.vrouw ? .142 : .168) : m.vrouw || m.kind ? .168 : .178), op = d.w > .001 ? 0 : glad(1.2, 2.4, a[1]); maakM(mO, sx * rc, SCHOUDER + .025 * op, -sx * rs, a[0], H.romp, q * a[1]).premultiply(mT); aS.setFromMatrixPosition(mO); mP.copy(mO); maakM(mD, 0, -ARM1, 0, a[2], 0, schaats ? 0 : -q * .13 * (1 - glad(.3, .8, a[1]))); mD.premultiply(mO);
      if (speelt) { aT.set(0, -ARM2 - .04, 0).applyMatrix4(mD); aE.setFromMatrixPosition(mD); if (filmArm(m, k, s, dtm, weer)) { bot(mP, aS, aE, 1, s); bot(mD, aE, aT, 1, s); } }
      else if (d.w > .001) {
        aT.set(0, -ARM2 - .04, 0).applyMatrix4(mD); vH.copy(d.p); if (d.lok) vH.applyMatrix4(mT); aT.lerp(vH, Math.min(1, d.w)); aE.setFromMatrixPosition(mD).sub(aS);
        const L1 = ARM1 * s, L2 = (ARM2 + .04) * s; aD.subVectors(aT, aS); const l = klem(aD.length(), .06, L1 + L2 - .004); aD.normalize(); const u = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - u * u));
        // elleboog omlaag en naar achter, of naar buiten als de arm omhoog gaat. Hij volgt vloeiend en klapt nooit om
        const op = glad(.15, .95, aD.dot(mY)), e = m.elleboog[k]; aQ.set(q * (.42 + .95 * op), -1 + .8 * op, -.5 + .28 * op).transformDirection(mT); aQ.addScaledVector(aD, -aQ.dot(aD));
        if (e.lengthSq() < .1) { aP.copy(aE).addScaledVector(aD, -aE.dot(aD)); if (aP.lengthSq() > 1e-4) { aP.normalize(); e.set(aP.dot(mX), aP.dot(mY), aP.dot(aZ)); } } /* begin vanuit de losse arm */ else if (dtm > 0) { const o = m.armr[k], n1 = aD.dot(mX), n2 = aD.dot(mY), n3 = aD.dot(aZ), f = (e.x * n1 + e.y * n2 + e.z * n3) / Math.max(.05, 1 + o.x * n1 + o.y * n2 + o.z * n3); e.set(e.x - f * (o.x + n1), e.y - f * (o.y + n2), e.z - f * (o.z + n3)); /* de vorige elleboog draait mee met de arm */ aP.set(0, 0, 0).addScaledVector(mX, e.x).addScaledVector(mY, e.y).addScaledVector(aZ, e.z); aQ.multiplyScalar(volg).addScaledVector(aP, 1 - volg); } m.armr[k].set(aD.dot(mX), aD.dot(mY), aD.dot(aZ));
        aP.copy(aQ).addScaledVector(aD, -aQ.dot(aD)).normalize(); e.set(aP.dot(mX), aP.dot(mY), aP.dot(aZ)); aE.copy(aS).addScaledVector(aD, u).addScaledVector(aP, h); aT.copy(aS).addScaledVector(aD, l);
        bot(mP, aS, aE, 1, s); bot(mD, aE, aT, 1, s);
      } else m.elleboog[k].set(0, 0, 0);
      zetIn(m.opArm, k, mP.scale(sH.set(dik, 1, dik))); mO.copy(mD); zetIn(m.opPols, k, mD.scale(sH.set(dik, 1, dik))); maakM(mD, 0, -ARM2, 0, 0, m.palm[k], 0).premultiply(mO); zetIn(m.opHand, k, mD); if (VS.staafjes && !schaats && !m.menigte && k === stokHand(m)) (m.stok ||= new THREE.Matrix4()).copy(mD).multiply(mO.makeTranslation(0, -.075, .03)).multiply(mO.makeRotationX(Math.PI / 2)); if (schaats && (IJSDANS.aan || sfeer.ster > .5)) { ((m.staaf ||= [new THREE.Matrix4(), new THREE.Matrix4()])[k]).copy(mD).multiply(mO.makeTranslation(0, -.075, .03)).multiply(mO.makeRotationX(Math.PI / 2)); (m.staafW ||= [1, 1])[k] = 1 - klem(d.w * 1.4, 0, 1); }
      if (m.ding[k]) { aT.set(0, -.05, 0).applyMatrix4(mD); if (m.ding[k] === 'mok') maakM(mP, aT.x, aT.y, aT.z, -m.kantel * .7, H.ry, 0, s).multiply(mD.makeTranslation(0, .01, .045)); else if (m.ding[k] === 'cadeau') maakM(mP, 0, 1.14, .3, 0, 0, 0).premultiply(mT); else if (m.ding[k] === 'envelop') maakM(mP, aT.x, aT.y, aT.z, m.briefKip || 0, H.ry, 0, m.dingWeg ? 0 : s); else maakM(mP, aT.x, aT.y, aT.z, 0, H.ry + (m.ding[k] === 'tas' || m.ding[k] === 'koffer' ? Math.PI / 2 : 0), 0, s); if (m.dingWeg?.[k]) mP.makeScale(0, 0, 0); zetIn(m.opDing, m.ding[1] && m.ding[0] ? k : 0, mP); }
    }
    if (m.opGsm) { const G = m.gsm, S = G.s > .02 ? G.s : 0; maakM(mP, G.x, G.y, G.z, G.rx, G.ry, 0).multiply(mD.makeRotationZ(G.rol)).multiply(mO.makeScale(S, S, S)).premultiply(mT); zetIn(m.opGsm, 0, mP); const F = G.flits * S; mP.multiply(mO.makeTranslation(.02, .053, .02)).multiply(mD.makeScale(F, F, F)); zetIn(m.opFlits, 0, mP); }
    if (m.ding[0] === null && m.ding[1] === 'tas' || m.ding[0] === 'tas' && !m.ding[1]) zetIn(m.opDing, 1, mD.makeScale(0, 0, 0)); // één tas
    maakM(mD, H.x, schaats ? .075 : .1 + (m.vloer || 0), H.z, 0, 0, 0, m.zit || m.op ? .001 : s * (m.menigte ? m.zicht : 1) * (1 - klem(H.y - (m.vloer || 0), 0, .6) * (m.los && schaats ? .2 : .6))); (m.vlekken || figuur.vlek).setMatrixAt(i, mD);
  };
  { const film_ = kman.soort === 'verhaal'; let dorp = false, pub = false, gedaanD = false, gedaanP = false; // iedereen om de acht beelden, en meteen wie in beeld is
    mensen.forEach((m, i) => { if (m.groep > publiek.niv) return; if (m.soort === 'perron') { const leeg = perronLeeg(); if (leeg ? !m.isLeeg : station.tekent(m)) { teken(m, i); dorp = gedaanD = true; } m.isLeeg = leeg; return; } if (m.groep === 2) { const P = m.rol?.G ? plekOp(m.rol.G, film.F.t) : m.rol ? [m.rol.x, m.rol.z] : null, ja = !!P && inZicht(P[0], 1 + (m.rol.y || 0) + (m.rol.vloer || 0), P[1], 1.7); if (!ja) { if (!m.uitBeeld) { const r = m.rol; m.rol = null; teken(m, i); m.rol = r; m.uitBeeld = m.uit_ = true; gedaanP = true; } return; } m.uitBeeld = false; pub = gedaanP = true; teken(m, i); return; }
      const zi = inZicht(m.px < 1e5 ? m.px : m.x, 1, m.pz < 1e5 ? m.pz : m.z, 2.2) || m.soort === 'rij' || m.soort === 'schaats' && !film_; if (zi) m.groep ? pub = true : dorp = true; if (zi || RAND.wissel || !film_ && (beeldNr + i) % 4 === 0 || (beeldNr + i) % 16 === 0) { teken(m, i); m.groep ? gedaanP = true : gedaanD = true; } });
    zichtbaar.dorp = dorp; zichtbaar.publiek = pub; for (const m of alleMensen) if (m !== figuur.vlek) { m.visible = m.publiek ? pub && m.count > 0 : dorp; if (m.publiek ? gedaanP : gedaanD) m.instanceMatrix.needsUpdate = true; } figuur.vlek.instanceMatrix.needsUpdate = true; }
  { const d = kermis.beurt(dtn); if (d) { const v0 = volg; dtm = d; volg = 1 - Math.exp(-dtm * 11); for (const m of kermis.inZicht) { teken(m, m.stijl); kermis.na(m); } kermis.klaar(); dtm = dtn; volg = v0; } } // enkel als de kermis in beeld is
  { const d = koor.beurt(); if (d) { const v0 = volg; dtm = Math.min(d, .1); volg = 1 - Math.exp(-dtm * 11); for (const m of koor.volk) { teken(m, m.nr); koor.na(m); } koor.klaar(); dtm = dtn; volg = v0; } } // idem voor het koor
  const D = drukte; if (stapMenigte(t, dtn)) { // op 60 beelden per seconde komt elke groep om de andere beurt aan bod
    D.teller++; const half = dtn < .024 && D.aan && kshow.t > .5; for (const m of menigte) { if (half && !RAND.wissel && (m.g.i + D.teller) % 2) continue; m.dt1 = dtm = Math.min(.1, m.dta); m.dta = 0; volg = 1 - Math.exp(-dtm * 11); if (m.zicht > .003) teken(m, m.nr); else { D.bot[(m.nr * 38 + 36) * 4] = 0; D.vlek.setMatrixAt(m.nr, mD.makeScale(0, 0, 0)); } }
    D.tex.needsUpdate = true; D.vlek.instanceMatrix.needsUpdate = true; D.tijd.value = t % 600; D.pix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, scherm.h); D.lijf.visible = D.lampen.visible = D.vlek.visible = true; D.stokken.visible = !!VS.staafjes; const nacht = sfeer.ster; D.krans.value.set('#ffc48a').lerp(kMen.copy(uTA.value).lerp(uTB.value, .5 + .5 * Math.cos(kshow.t * Math.PI)), .55 * uT2.value.x * kshow.m).multiplyScalar(nacht * (.16 + .2 * glad(8.5, 12, kshow.t)) * (kshow.aan ? 1 : .8));
  } else if (D.lijf.visible) { D.lijf.visible = D.lampen.visible = D.vlek.visible = D.stokken.visible = false; D.krans.value.set(0, 0, 0); }
  zetIjslicht(dtn);
}

await adem(15);
/* ---------- Kerstman en kerstvrouw op hun podium ---------- */
const PODIUM = { x: -6.3, z: 17.1, y: .32 }, PAARMAAT = 1.22;
const paar = {};
// De twee zetels: plek op het podium, richting, schaal en breedte. sta = waar de voeten staan, zy en zz = hoeveel de heup zakt en naar achter gaat
const STOEL = [{ x: -1.99, z: -.64, ry: .75, s: 1.02, b: 1.27, sta: .57, zy: -.262, zz: -.4 }, { x: 2.05, z: -.7, ry: -.75, s: .88, b: 1.1, sta: .5, zy: -.33, zz: -.39 }];
const bijStoel = (i, x, z) => { const S = STOEL[i], c = Math.cos(S.ry), n = Math.sin(S.ry); return [S.x + x * c + z * n, S.z - x * n + z * c]; };
{
  let busVan; const b = new Bouw(), g = new THREE.Group(), l = [], gloed = [], V = .32, GD = '#d9a63c', GH = '#f0c764', HD = '#6b4128', HM = '#8a5636', NOTEN = '#4e2e1d', RD = '#a3111f';
  const bollen = bouwer => (r, x, y, z, k, o = {}, laag) => { const n = r < .02 ? 4 : r < .045 ? 6 : r < .09 ? 8 : 12; bouwer.geo(new THREE.SphereGeometry(r, n, Math.max(3, Math.round(n * .7))), k, x, y, z, o, laag); }; b.bol = bollen(b); // kleine bolletjes met weinig driehoeken. Elke bouwer zet ze op zijn eigen plek
  const boogje = (w, h, kop) => { const v = new THREE.Shape(); v.moveTo(-w / 2, 0); v.lineTo(w / 2, 0); v.lineTo(w / 2, h - kop); v.quadraticCurveTo(w / 2, h - kop * .15, w * .2, h - kop * .1); v.quadraticCurveTo(w * .08, h - kop * .08, 0, h); v.quadraticCurveTo(-w * .08, h - kop * .08, -w * .2, h - kop * .1); v.quadraticCurveTo(-w / 2, h - kop * .15, -w / 2, h - kop); return v; };
  const buisje = (p, r, k, n = 10, m = 6) => b.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new V3(...q))), n, r, m), k);
  const licht = (x, y, z, k = '#ffcf7a', soort = l) => soort.push({ p: b.punt(x, y, z), k });
  // ---- verhoog: plankenrand met gouden lijsten, tapijt met gouden boord, treden aan de voorkant
  b.cil(2.62, 2.66, .27, 0, 0, 0, HD, 44); for (let i = 0; i < 44; i++) { const a = (i + .5) / 44 * TAU; if (Math.cos(a) > .9) continue; b.doos(.35, .2, .03, Math.sin(a) * 2.63, .035, Math.cos(a) * 2.63, ['#7d4c2e', '#8f5a38', '#70432a'][i * 7 % 3], { ry: a }); }
  for (const [y, r] of [[.255, .03], [.03, .035]]) b.geo(new THREE.TorusGeometry(2.655, r, 5, 44), y > .1 ? GD : HM, 0, y, 0, { rx: Math.PI / 2 });
  b.cil(2.6, 2.6, .03, 0, .265, 0, '#a06a44', 44); b.cil(2.4, 2.4, .02, 0, .3, 0, RD, 48); b.geo(new THREE.RingGeometry(2.26, 2.34, 56), GH, 0, V + .003, 0, { rx: -Math.PI / 2 }); b.geo(new THREE.RingGeometry(2.17, 2.2, 56), GD, 0, V + .003, 0, { rx: -Math.PI / 2 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1; b.geo(new THREE.ShapeGeometry(sterVorm(.07, .03, 4)), GD, Math.sin(a) * 2.03, V + .003, Math.cos(a) * 2.03, { rx: -Math.PI / 2 }); }
  for (let i = 0; i < 26; i++) { const a = (i + .5) / 26 * (TAU - .9) + .45; b.geo(new THREE.SphereGeometry(1, 6, 3, 0, TAU, 0, Math.PI / 2), WIT, Math.sin(a) * 2.68, -.02, Math.cos(a) * 2.68, { ry: a, schaal: [.4, .1 + (i * 7 % 5) * .016, .11] }); }
  for (const [d, h] of [[3.32, .1], [2.98, .19]]) { b.geo(new RoundedBoxGeometry(2.05, h, .9, 1, .02), HM, 0, h / 2, d - .45); b.doos(2.07, .02, .03, 0, h - .012, d, GD); b.doos(1.42, .012, .38, 0, h, d - .19, RD); b.doos(1.42, h * .5, .012, 0, h * .5, d + .006, RD); for (const s of [-1, 1]) b.doos(.05, .014, .38, s * .65, h + .001, d - .19, GH); }
  b.doos(1.42, .1, .012, 0, .215, 2.63, RD); b.doos(1.42, .012, .5, 0, .309, 2.4, RD); for (const s of [-1, 1]) b.doos(.05, .014, .46, s * .65, .31, 2.42, GH);
  for (const s of [-1, 1]) { // leuning: zuurstok boven, paaltje onder, dennengroen ertussen
    const x = s * 1.13; for (let i = 0; i < 8; i++) b.cil(.05, .05, .07, x, V + i * .07, 2.36, i % 2 ? '#fbf6ee' : '#c51d30', 10);
    for (let i = 0; i < 7; i++) { const st = Math.PI / 6; b.geo(new THREE.TorusGeometry(.13, .05, 8, 4, st), i % 2 ? '#c51d30' : '#fbf6ee', x + s * .13, V + .56, 2.36, { rz: s > 0 ? Math.PI - (i + 1) * st : i * st }); } b.bol(.05, x + s * .243, V + .495, 2.36, '#fbf6ee');
    b.cil(.05, .065, .62, x, 0, 3.22, HD, 8); b.bol(.085, x, .68, 3.22, GD); b.cil(.085, .085, .03, x, .58, 3.22, GD, 10); groen(b, [x, .8, 2.42], [x, .6, 3.18], 9, .05, .75); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6; licht(x + s * .05, .84 - t * .2 - .2 * t * (1 - t), 2.42 + t * .76, i % 2 ? '#ffdf9e' : '#ffc873'); } strik(b, x, .78, 2.45, .7);
  }
  // ---- open pergola: lage lambrisering, twee slanke stijlen en een lichtboog, zodat je het dorp erachter blijft zien
  const Z = -2.42; for (let i = 0; i < 9; i++) b.doos(.37, .62, .04, -1.5 + i * .375, V + .06, Z + .045, i % 2 ? '#6f4029' : '#774630'); b.doos(3.4, .07, .12, 0, V + .7, Z + .05, HM); b.doos(3.4, .1, .07, 0, V, Z + .06, NOTEN);
  for (const s of [-1, 1]) { b.doos(.13, .84, .13, s * 1.68, V, Z + .06, NOTEN); b.bol(.075, s * 1.68, V + .89, Z + .06, GD); b.doos(.12, 2.12, .12, s * 1.68, V, -1.9, NOTEN); b.doos(.18, .13, .18, s * 1.68, V, -1.9, HD); b.doos(.05, .05, .5, s * 1.68, V + .7, -2.15, HM); buisje([[s * 1.68, 2.02, -1.9], [s * 1.56, 2.24, -1.9], [s * 1.3, 2.4, -1.9]], .035, HD);
    for (const [x, h] of [[1.36, .2], [1.18, .13]]) { b.cil(.04, .05, .025, s * x, V + .77, Z + .05, GD, 10); b.cil(.026, .028, h, s * x, V + .795, Z + .05, '#fbf3df', 8); b.geo(new THREE.ConeGeometry(.016, .06, 6), '#ffd98a', s * x, V + .825 + h, Z + .05, {}, 'licht'); licht(s * x, V + .82 + h, Z + .07); }
    groen(b, [s * 1.6, V + .8, Z + .1], [s * .86, V + .8, Z + .1], 8, .04, .6); }
  // boog
  const hk = Math.atan2(.8, 2.02), LD = 2.12, op = (u, d = 0) => [Math.cos(hk) * u * LD + Math.sin(hk) * d, 3.24 - Math.sin(hk) * u * LD + Math.cos(hk) * d];
  for (const s of [-1, 1]) {
    { const [x, y] = op(.5, -.02); b.geo(new THREE.BoxGeometry(LD + .02, .1, .16), HD, s * x, y, -1.8, { rz: -s * hk }); }
    for (let i = 0; i < 6; i++) { const [x, y] = op(.1 + i * .165, .05), q = 1 + Math.sin(i * 2.3 + s) * .14; b.geo(new THREE.SphereGeometry(1, 8, 5), WIT, s * x, y, -1.83, { rz: -s * hk, schaal: [.22, .055 * q, .11] }); }
    const [x0, y0] = op(.03, 0), [x1, y1] = op(.98, 0); groen(b, [s * x0, y0, -1.7], [s * x1, y1, -1.7], 15, 0, .72); for (let i = 0; i < 11; i++) { const [x, y] = op(.06 + i * .092, .02); licht(s * x, y, -1.62, BONT[i % 5]); }
  }
  b.doos(3.36, .08, .08, 0, 2.4, -1.9, NOTEN); strik(b, 0, 3.25, -1.6, 1.1); plat(b, sterVorm(.15, .066), .05, GH, 0, 3.42, -1.76, {}, 'licht'); licht(0, 3.42, -1.68, '#ffd98a', gloed);
  // schouw in baksteen, met schouwbalk, kousen en vuur
  const ST = ['#9a4a38', '#a85642', '#8c4232', '#b0614b']; b.doos(1.5, 1.06, .02, 0, V, -2.3, '#7f6a60'); b.doos(.86, .8, .03, 0, V, -2.285, '#1c1210');
  for (let r = 0; r < 9; r++) for (let i = -4; i < 5; i++) { const x = i * .19 + (r % 2 ? .095 : 0), y = V + .02 + r * .115; if (Math.abs(x) > .7 || Math.abs(x) < .38 && r < 7 && Math.hypot(x, Math.max(0, y - V - .42)) < .42) continue; b.doos(.18, .105, .42, x, y, -2.1, ST[(i * 3 + r * 5 + 20) % 4]); }
  for (const s of [-1, 1]) b.doos(.06, .86, .4, s * .42, V, -2.09, '#6e3428'); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * Math.PI * .92; b.geo(new THREE.BoxGeometry(.13, .15, .05), i === 4 ? '#d8c9b4' : '#b9604a', Math.sin(a) * .44, V + .46 + Math.cos(a) * .42, -1.875, { rz: -a }); }
  b.doos(1.7, .09, .52, 0, V + 1.05, -2.08, HD); b.doos(1.62, .06, .46, 0, V + 1.0, -2.09, NOTEN); b.doos(1.12, .05, .34, 0, V, -1.83, '#8f8580');
  for (const x of [-.24, 0, .24]) b.doos(.022, .13, .24, x, V + .04, -2.02, '#232026'); for (const [x, y, r] of [[-.02, .12, .1], [.03, .2, -.35], [0, .15, .5]]) b.geo(new THREE.CylinderGeometry(.045, .05, .5, 8), '#5a3823', x, V + y, -2.06, { rz: Math.PI / 2 + r * .5, ry: r }); b.doos(.5, .03, .22, 0, V + .06, -2.05, '#ff5a1e', {}, 'licht');
  [-.5, -.18, .18, .5].forEach((x, i) => { const k = ['#c21f33', '#f3ece0', '#2f7d57', '#c21f33'][i], z = -1.79; b.geo(new THREE.CapsuleGeometry(.056, .17, 2, 7), k, x, V + .83, z, { schaal: [1, 1, .6] }); b.geo(new THREE.CapsuleGeometry(.05, .09, 2, 7), k, x + .045, V + .725, z, { rz: 1.15, schaal: [1, 1, .62] }); b.geo(new RoundedBoxGeometry(.15, .075, .085, 1, .03), i === 1 ? '#c21f33' : '#fbf7f0', x, V + .975, z); b.bol(.05, x + .085, V + .705, z, i === 1 ? '#c21f33' : '#fbf7f0', { schaal: [.8, .8, .62] }); if (i % 2) { b.cil(.012, .012, .14, x + .03, V + .99, z, '#fff', 6); b.geo(new THREE.TorusGeometry(.024, .012, 5, 8, Math.PI), '#d8263a', x + .006, V + 1.13, z); } });
  groen(b, [-.86, V + 1.13, -1.86], [0, V + 1.13, -1.86], 9, .05, .8); groen(b, [0, V + 1.13, -1.86], [.86, V + 1.13, -1.86], 9, .05, .8); for (let i = 0; i < 9; i++) licht(-.8 + i * .2, V + 1.12 - Math.abs(Math.sin(i / 8 * TAU)) * .04, -1.76, '#ffdf9e');
  for (const [x, h] of [[-.72, .24], [-.58, .17], [.58, .17], [.72, .24]]) { b.cil(.045, .055, .03, x, V + 1.14, -2.1, GD, 10); b.cil(.03, .032, h, x, V + 1.17, -2.1, '#fbf3df', 9); b.geo(new THREE.ConeGeometry(.018, .065, 7), '#ffe09a', x, V + 1.2 + h, -2.1, {}, 'licht'); licht(x, V + 1.2 + h, -2.08, '#ffcf7a', gloed); }
  pop3(b, -.36, V + 1.14, -2.1, .55); pop3(b, .36, V + 1.14, -2.1, .55);
  // ---- troon en zetel
  const troon = ({ x, z, ry, s, b: breed }, stof, kroon) => b.met(x, V, z, ry, () => { b.m.multiply(new THREE.Matrix4().makeScale(breed, 1, 1));
    for (const q of [-1, 1]) for (const [w, h] of [[.24, .42], [-.27, .42]]) { b.cil(.038 * s, .026 * s, h * s, q * .3 * s, 0, w * s, GD, 9); b.bol(.05 * s, q * .3 * s, .05 * s, w * s, GD); b.bol(.043 * s, q * .3 * s, .3 * s, w * s, GH); }
    b.geo(new RoundedBoxGeometry(.72 * s, .1 * s, .66 * s, 1, .03 * s), GD, 0, .45 * s, 0); b.geo(new RoundedBoxGeometry(.64 * s, .14 * s, .58 * s, 2, .06 * s), stof, 0, .54 * s, .015 * s); for (let i = -3; i < 4; i++) b.bol(.013 * s, i * .1 * s, .45 * s, .338 * s, GH);
    b.met(0, .5 * s, -.29 * s, 0, () => { plat(b, boogje(.76 * s, 1.24 * s, .4 * s), .07 * s, GD, 0, 0, -.05 * s); plat(b, boogje(.6 * s, 1.02 * s, .3 * s), .035 * s, stof, 0, .06 * s, .012 * s); for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 2 : 3); i++) b.bol(.017 * s, (i - (r % 2 ? .5 : 1)) * .18 * s, (.28 + r * .17) * s, .052 * s, GH); for (const q of [-1, 1]) { b.cil(.034 * s, .04 * s, .95 * s, q * .38 * s, -.02 * s, -.01 * s, GH, 9); b.bol(.062 * s, q * .38 * s, .97 * s, -.01 * s, GD); b.geo(new THREE.ConeGeometry(.025 * s, .09 * s, 8), GH, q * .38 * s, 1.06 * s, -.01 * s); buisje([[q * .05 * s, 1.2 * s, .03 * s], [q * .16 * s, 1.24 * s, .03 * s], [q * .24 * s, 1.17 * s, .03 * s], [q * .19 * s, 1.1 * s, .03 * s], [q * .14 * s, 1.14 * s, .03 * s]], .018 * s, GH, 9, 5); }
      if (kroon) { plat(b, sterVorm(.085, .038), .03, '#fff0b8', 0, 1.33 * s, 0); b.bol(.05, 0, 1.18 * s, .03, '#c21f33'); } else plat(b, HART(.05), .025, '#c21f33', 0, 1.2 * s, .02); }, -.1);
    for (const q of [-1, 1]) { b.cil(.028 * s, .034 * s, .26 * s, q * .34 * s, .5 * s, .22 * s, GD, 8); buisje([[q * .35 * s, .8 * s, -.3 * s], [q * .35 * s, .79 * s, 0], [q * .35 * s, .78 * s, .26 * s], [q * .35 * s, .72 * s, .33 * s], [q * .35 * s, .67 * s, .28 * s]], .036 * s, GH, 9, 6); b.geo(new RoundedBoxGeometry(.075 * s, .045 * s, .4 * s, 1, .02 * s), stof, q * .35 * s, .82 * s, -.05 * s); }
  }, 0);
  troon(STOEL[0], '#a8162a', true); troon(STOEL[1], '#2a6a4c', false);
  // ---- twee kerstbomen in een pot
  for (const s of [-1, 1]) b.met(s * 2.2, V - .05, -1.62, s, () => {
    b.cil(.21, .16, .3, 0, 0, 0, '#a83a2c', 12); b.geo(new THREE.TorusGeometry(.21, .022, 6, 14), GD, 0, .28, 0, { rx: Math.PI / 2 }); b.cil(.04, .05, .3, 0, .25, 0, NOTEN, 7);
    for (let i = 0; i < 5; i++) { const r = .36 - i * .063, y = .36 + i * .2, n = 18, c = new THREE.ConeGeometry(r, .36, n, 1, true), q = c.attributes.position; for (let j = 0; j < q.count; j++) if (q.getY(j) < 0) { const f = j % (n + 1) % n % 2 ? 1 : .78; q.setX(j, q.getX(j) * f); q.setZ(j, q.getZ(j) * f); q.setY(j, q.getY(j) - (f === 1 ? .06 : 0)); } c.computeVertexNormals(); b.geo(c, ['#1c5a3a', '#236845', '#1a5236'][i % 3], 0, y + .16, 0, { ry: i * .7 }); }
    for (let i = 0; i < 24; i++) { const t = i / 24, h = i * 2.4, y = .35 + t * 1.05 + (i % 2 ? .04 : 0), r = opTak(y, 5, .36, .063, .36, .34, .2) * .86 + .012; if (i % 2) licht(Math.sin(h) * r, y, Math.cos(h) * r, '#ffdf9e'); else b.geo(new THREE.SphereGeometry(.04, 6, 5), BALLEN[i % 5], Math.sin(h) * r, y, Math.cos(h) * r); }
    plat(b, sterVorm(.1, .044), .035, GH, 0, 1.54, -.017, {}, 'licht'); licht(0, 1.54, .05, '#ffd98a', gloed);
  });
  // ---- cadeaus, zak met speelgoed, teddybeer
  const pak_ = (x, y, z, w, h, d, k, li, ry, strikje = true) => b.met(x, y, z, ry, () => { b.geo(new RoundedBoxGeometry(w, h, d, 1, .012), k, 0, h / 2, 0); b.doos(w * .16, h + .012, d + .012, 0, -.004, 0, li); b.doos(w + .012, h + .012, d * .16, 0, -.004, 0, li); if (strikje) { for (const s of [-1, 1]) b.geo(new THREE.TorusGeometry(.055, .018, 4, 7), li, s * .055, h + .045, 0, { ry: s * .5, rz: s * .5 }); b.bol(.026, 0, h + .025, 0, li); } });
  pak_(1.98, V, .42, .5, .4, .46, '#2a6f4e', '#f0cf7a', -.3); pak_(1.72, V, 1.62, .32, .26, .32, '#2a5f8f', '#fbf3df', .3); pak_(2.01, V + .4, .36, .3, .2, .3, '#e9dfcb', '#c21f33', .4);
  b.cil(.19, .19, .24, 2.28, V, .12, '#2f5f9a', 18); b.cil(.2, .2, .05, 2.28, V + .22, .12, '#3a6fae', 18); b.cil(.194, .194, .05, 2.28, V + .1, .12, '#f0cf7a', 18); for (const s of [-1, 1]) b.geo(new THREE.TorusGeometry(.055, .018, 4, 7), '#f0cf7a', 2.28 + s * .055, V + .315, .12, { rz: s * .5 }); // hoedendoos
  b.met(1.46, V, 1.86, -.3, () => { const T = '#a8713f', T2 = '#c99a66'; b.geo(new THREE.SphereGeometry(.13, 10, 7), T, 0, .14, 0, { schaal: [1, 1.12, .92] }); b.geo(new THREE.SphereGeometry(.085, 10, 8), T2, 0, .14, .055, { schaal: [1, 1.1, .8] }); b.geo(new THREE.SphereGeometry(.1, 9, 7), T, 0, .335, .01); b.geo(new THREE.SphereGeometry(.045, 8, 6), T2, 0, .315, .09, { schaal: [1.1, .8, .8] }); b.bol(.015, 0, .33, .127, '#2a1a14'); for (const s of [-1, 1]) { b.bol(.036, s * .075, .42, 0, T); b.bol(.021, s * .075, .42, .023, T2); b.bol(.011, s * .036, .36, .1, '#1a1210'); b.geo(new THREE.CapsuleGeometry(.042, .1, 2, 6), T, s * .1, .05, .11, { rx: 1.4, ry: s * .4 }); b.bol(.04, s * .125, .055, .19, T2, { schaal: [1, 1, .4] }); b.geo(new THREE.CapsuleGeometry(.036, .1, 2, 6), T, s * .135, .19, .035, { rz: s * .7, rx: -.5 }); b.bol(.036, s * .04, .235, .1, '#c21f33', { schaal: [1.2, .8, .5] }); } });
  b.met(-1.98, V, .62, .4, () => { // jutezak
    const p = [[.02, 0], [.34, .02], [.42, .16], [.43, .34], [.37, .52], [.28, .62], [.27, .68], [.33, .76], [.31, .78], [.24, .7]].map(q => new THREE.Vector2(...q)), z = new THREE.LatheGeometry(p, 26), q = z.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), f = 1 + Math.sin(a * 8) * .035 * klem((q.getY(i) - .25) * 2.4, 0, 1) + Math.sin(a * 3 + 1) * .03; q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); } z.computeVertexNormals(); b.geo(z, '#9a6a42'); b.cil(.25, .25, .02, 0, .62, 0, '#3a2417', 16); b.geo(new THREE.TorusGeometry(.285, .022, 6, 22), GD, 0, .645, 0, { rx: Math.PI / 2 }); for (const s of [-1, 1]) b.geo(new THREE.TorusGeometry(.055, .017, 5, 9), GD, s * .06, .64, .3, { rz: s * .6 });
    pak_(-.08, .62, -.06, .24, .24, .22, '#2f5f9a', '#fbf3df', .5, false); pak_(.13, .66, .02, .17, .2, .17, '#c21f33', '#f0cf7a', -.3, false); pop3(b, -.02, .66, .14, .5); b.met(.1, .64, -.13, .2, () => { for (let i = 0; i < 7; i++) b.cil(.022, .022, .055, 0, i * .055, 0, i % 2 ? '#fff' : '#d8263a', 7); b.geo(new THREE.TorusGeometry(.045, .022, 6, 9, Math.PI), '#d8263a', -.045, .385, 0); }, 0, -.15); b.geo(new THREE.SphereGeometry(.075, 12, 9), '#f0b73c', -.15, .79, .11); b.geo(new THREE.TorusGeometry(.0755, .009, 4, 14), '#c21f33', -.15, .79, .11, { rx: 1.2 }); });
  pak_(-2.2, V, 1.18, .32, .3, .3, '#c21f33', '#f0cf7a', -.4); pak_(-1.62, V, 1.24, .34, .1, .26, '#355f8f', '#fbf3df', .3); pak_(-2.33, V, .1, .3, .36, .28, '#e0a63c', '#a3111f', .2);
  // ---- lantaarns, kerststerren in pot, brievenbus
  const lantaarntje = (x, z, h) => b.met(x, V, z, x, () => { const Y = '#3b2a22'; b.doos(.2, .03, .2, 0, 0, 0, Y); b.doos(.2, .025, .2, 0, h, 0, Y); for (const m of [-1, 1]) for (const n of [-1, 1]) b.doos(.02, h, .02, m * .085, .02, n * .085, Y); b.cil(.045, .045, h * .45, 0, .03, 0, '#fbf3df', 10); b.geo(new THREE.ConeGeometry(.02, .07, 7), '#ffd98a', 0, h * .45 + .07, 0, {}, 'licht'); b.cil(.02, .14, .1, 0, h + .025, 0, Y, 4, { ry: Math.PI / 4 }); b.geo(new THREE.TorusGeometry(.04, .008, 5, 10), GD, 0, h + .15, 0); licht(0, h * .45 + .08, 0, '#ffcf7a', gloed); });
  lantaarntje(-1.5, 1.98, .34); lantaarntje(-1.72, 1.72, .22); lantaarntje(2.42, .62, .26);
  const kerstster = (x, y, z, s) => b.met(x, y, z, x * 5, () => { b.cil(.1 * s, .075 * s, .14 * s, 0, 0, 0, GD, 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .055 + (i % 3) * .035; for (let j = 0; j < 5; j++) { const h = a + j / 5 * TAU; b.geo(new THREE.OctahedronGeometry(.055 * s), i < 7 ? (j % 2 ? '#d01f33' : '#b8172a') : '#2a6d49', (Math.sin(a) * r + Math.sin(h) * .035) * s, (.2 + (i % 3 ? 0 : .045) - (i > 6 ? .03 : 0)) * s, (Math.cos(a) * r + Math.cos(h) * .035) * s, { ry: h, schaal: [.45, .16, 1.15] }); } if (i < 7) b.bol(.011 * s, Math.sin(a) * r * s, (.215 + (i % 3 ? 0 : .045)) * s, Math.cos(a) * r * s, GH); } });
  kerstster(-1.42, .19, 2.84, 1.1); kerstster(1.42, .19, 2.84, 1.1); for (const s of [-1, 1]) { b.cil(.17, .17, .19, s * 1.42, 0, 2.84, HM, 12); b.geo(new THREE.TorusGeometry(.17, .014, 5, 14), GD, s * 1.42, .18, 2.84, { rx: Math.PI / 2 }); }
  // ---- kerstpost: een eigen hoekje aan de overkant van de laan. Een rood huisje met een sneeuwdak, een gouden sleuf en een poortje erboven, met een schrijftafeltje en een zak vol brieven
  // Eén mesh: spil = [glans, deel (1 klep, 2 vlag), eigen licht], de klep en de vlag draaien in de shader
  const BUS = { x: 9.15, z: 6.42, ry: -.72, s: 1.04 }, bb = new Bouw(), lak = (glans, deel, licht_, fn) => { bb.spil = [glans, deel, licht_ || .001]; fn(); }, naarBus = (x, y, z) => new V3(x, y, z).multiplyScalar(BUS.s).applyAxisAngle(new V3(0, 1, 0), BUS.ry).add(new V3(BUS.x, 0, BUS.z)), LKR = '#c4162c', LDK = '#8f0f20', ROOMK = '#fff1d8';
  bb.bol = bollen(bb); const buisB = (p, r, k, n = 12, dicht = false, m = 6) => bb.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new V3(...q)), dicht, 'centripetal'), n, r, m, dicht), k);
  { const W = .4, Y0 = .56, Y1 = 1.4, D = .3, SL = 1.2, NK = Y1 + .5, TAF = [2.12, .3, -.34], PL = [2.42, 1.5, .43], PX = .86, rb = (w, h, d, k, x, y, z, r = {}, rond = .02) => bb.geo(new RoundedBoxGeometry(w, h, d, 2, Math.min(rond, Math.min(w, h, d) * .48)), k, x, y, z, r); // sleuf, nok; midden, breedte en hoogte van het bord; paaltjes
    const env = (x, y, z, rz, k, z2 = 0, s = 1, rx = 0) => bb.met(x, y, z, z2, () => { bb.doos(.17 * s, .115 * s, .008, 0, 0, 0, k); const v = new THREE.Shape(); v.moveTo(-.083 * s, .112 * s); v.lineTo(.083 * s, .112 * s); v.lineTo(0, .045 * s); bb.geo(new THREE.ShapeGeometry(v), '#e6d3c0', 0, 0, .0052); bb.bol(.013 * s, 0, .052 * s, .006, '#c21f33', { schaal: [1, 1, .4] }); }, rx, rz);
    const zuurstokPaal = (x, z, h, R) => { const c = new THREE.CylinderGeometry(R, R, h, 24, 22, true).toNonIndexed(), q = c.attributes.position, sp = 5.2; for (const wit of [true, false]) { const u = []; for (let i = 0; i < q.count; i += 3) if (Math.floor(((Math.atan2(q.getX(i) + q.getX(i + 1) + q.getX(i + 2), q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / TAU + 1) % 1) * 6) % 2 === (wit ? 0 : 1)) for (let v = 0; v < 3; v++) { const X = q.getX(i + v), y = q.getY(i + v), Z = q.getZ(i + v), a = y * sp; u.push(X * Math.cos(a) - Z * Math.sin(a), y, X * Math.sin(a) + Z * Math.cos(a)); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(u, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(u.map((w, i) => i % 3 === 1 ? 0 : w / R), 3)); bb.geo(e, wit ? '#fffaf2' : LKR, x, h / 2, z); } };
    lak(1, 0, 0, () => {
      rb(W * 2, Y1 - Y0, D * 2, LKR, 0, (Y0 + Y1) / 2, 0); { const v = new THREE.Shape(); v.moveTo(-W, 0); v.lineTo(W, 0); v.lineTo(0, NK - Y1); bb.geo(new THREE.ExtrudeGeometry(v, { depth: D * 2 - .03, bevelEnabled: false }), LKR, 0, Y1 - .01, -D + .015); } // het huisje
      for (const x of [-1, 1]) for (const z of [-1, 1]) rb(.075, Y1 - Y0 + .02, .075, ROOMK, x * (W - .012), (Y0 + Y1) / 2, z * (D - .012), {}, .018); // witte hoekstijlen
      rb(W * 2 + .1, .06, D * 2 + .1, ROOMK, 0, Y0 + .02, 0); rb(W * 2 + .05, .045, .04, ROOMK, 0, Y1 + .005, D + .004); // plint en kroonlijst
      rb(.62, .125, .03, GD, 0, SL, D + .008, {}, .012); for (const q of [-1, 1]) for (const y of [-.045, .045]) bb.bol(.0095, q * .295, SL + y, D + .025, GH); // gouden sleuf met schroefjes
      rb(.66, .44, .03, GD, 0, .86, D + .004, {}, .014); // lijst rond de grote envelop
      zuurstokPaal(-PX, .02, 2.68, .062); zuurstokPaal(PX, .02, 2.68, .062);
      for (const q of [-1, 1]) { bb.bol(.09, q * PX, 2.74, .02, GH); bb.cil(.1, .1, .04, q * PX, 2.64, .02, GD, 16); bb.cil(.13, .16, .1, q * PX, 0, .02, LDK, 16); bb.geo(new THREE.TorusGeometry(.115, .02, 6, 20), GH, q * PX, .11, .02, { rx: Math.PI / 2 }); }
      rb(PL[1] + .14, PL[2] + .13, .075, LDK, 0, PL[0], .08, {}, .03); rb(PL[1] + .07, PL[2] + .07, .03, GH, 0, PL[0], .118, {}, .012); // het bord tussen de paaltjes
      { const s_ = sterVorm(.13, .055); plat(bb, s_, .04, GH, 0, PL[0] + PL[2] / 2 + .2, .06); }
      bb.cil(.02, .02, .09, 0, NK + .06, 0, GH, 8); bb.bol(.035, 0, NK + .17, 0, GH);
    });
    lak(0, 0, 0, () => {
      rb(.62, .4, .02, '#fffaf0', 0, .86, D + .016, {}, .01); { const v = new THREE.Shape(); v.moveTo(-.3, .19); v.lineTo(.3, .19); v.lineTo(0, -.03); plat(bb, v, .012, '#f3dfc6', 0, .86, D + .024); for (const q of [-1, 1]) buisB([[q * .3, .67, D + .027], [q * .06, .86, D + .027]], .0045, '#d9bfa0', 4, false, 4); for (const q of [-1, 1]) buisB([[q * .3, 1.05, D + .037], [0, .832, D + .037]], .005, '#d9bfa0', 4, false, 4); } // envelop
      bb.geo(new THREE.CylinderGeometry(.078, .084, .03, 20), '#c21f33', 0, .845, D + .046, { rx: Math.PI / 2 }); plat(bb, HART(.036), .008, '#ffe3b0', 0, .842, D + .062); // lakzegel met een hartje
      rb(.52, .046, .012, '#1a0a0c', 0, SL - .012, D + .02, {}, .004);
      { const v = [[0, 0], [.3, 0], [.31, .05], [.21, .09], [.17, .17], [.155, .34], [.2, .43], [.31, .48], [.33, .56]].map(q => new THREE.Vector2(...q)); bb.geo(toCreasedNormals(new THREE.LatheGeometry(v, 8).toNonIndexed(), .5), '#7a4c30', 0, .02, 0, { ry: Math.PI / 8 }); bb.geo(new THREE.TorusGeometry(.19, .02, 6, 20), '#a86a42', 0, .2, 0, { rx: Math.PI / 2 }); } // gedraaide houten voet
      const hoek = Math.atan2(NK - Y1, W), L = (W + .17) / Math.cos(hoek); for (const q of [-1, 1]) bb.met(q * (W + .17) / 2, NK + .035 - (NK - Y1) / W * (W + .17) / 2, 0, 0, () => { rb(L, .045, D * 2 + .26, '#8a5636', 0, 0, 0, {}, .012); bb.geo(new RoundedBoxGeometry(L + .05, .11, D * 2 + .31, 3, .052), WIT, q * -.015, .066, 0); }, 0, -q * hoek); bb.geo(new RoundedBoxGeometry(.2, .1, D * 2 + .31, 3, .048), WIT, 0, NK + .115, 0); // dak met een dikke laag sneeuw
      for (let i = 0; i < 11; i++) { const u = (i + .5) / 11 * 2 - 1, x = u * (W + .16), y = NK + .0 - (NK - Y1) / W * Math.abs(x) + .005, h = .05 + ((i * 7) % 5) * .013; bb.geo(new THREE.ConeGeometry(.012, h, 5), '#dcecf8', x, y - h / 2, D + .125, { rx: Math.PI }); } // ijspegels
      { const om = (q, u) => { const x = q * (W + .13) * u; return [x, NK + .03 - (NK - Y1) / W * Math.abs(x) + .03, D + .15]; }; for (const q of [-1, 1]) for (let i = 0; i < 3; i++) groen(bb, om(q, i / 3), om(q, (i + 1) / 3), 6, .02, .5); } strik(bb, 0, NK + .02, D + .17, .5, '#c21f33'); // slinger langs het dak
      rb(PL[1] + .2, .075, .15, WIT, 0, PL[0] + PL[2] / 2 + .09, .085, {}, .036); for (let i = 0; i < 4; i++) { const a = i / 4 - .5, z = .25; groen(bb, [a * 1.6, PL[0] - PL[2] / 2 - .05, .13], [(a + z) * 1.6, PL[0] - PL[2] / 2 - .05, .13], 6, .085, .62); } for (const q of [-1, 1]) strik(bb, q * .8, PL[0] - PL[2] / 2 - .04, .2, .55, '#c21f33');
      for (const [x, z, r] of [[-.86, .02, .24], [.86, .02, .23], [-.24, .16, .2], [.25, .1, .22], [0, -.24, .26]]) bb.geo(new THREE.SphereGeometry(1, 10, 4, 0, TAU, 0, Math.PI / 2), WIT, x, 0, z, { schaal: [r, .09, r * .85] });
      // schrijfhoekje onder een gestreepte luifel: een tafel met kleed, papier, potloden in een beker, een ganzenveer, grote enveloppen en een krukje
      bb.met(TAF[0], 0, TAF[1], TAF[2], () => {
        for (const x of [-1, 1]) { bb.cil(.032, .038, 1.98, x * .74, 0, -.36, '#8a5636', 9); bb.cil(.028, .034, 1.72, x * .74, 0, .34, '#8a5636', 9); for (const z of [-.36, .34]) bb.geo(new THREE.SphereGeometry(1, 8, 4, 0, TAU, 0, Math.PI / 2), WIT, x * .74, 0, z, { schaal: [.13, .06, .12] }); bb.bol(.045, x * .74, 2.0, -.36, GH); }
        for (let i = 0; i < 9; i++) bb.geo(new THREE.BoxGeometry(.18, .02, .98), i % 2 ? '#fff6ea' : LKR, (i - 4) * .18, 1.88, .08, { rx: .3 }); for (let i = 0; i < 9; i++) bb.geo(new THREE.CylinderGeometry(.091, .091, .018, 12, 1, false, -Math.PI / 2, Math.PI), i % 2 ? '#fff6ea' : LKR, (i - 4) * .18, 1.735, .548, { rx: Math.PI / 2, rz: 0 }); // luifel met een golfrandje
        bb.geo(new RoundedBoxGeometry(1.66, .07, .4, 2, .034), WIT, 0, 2.0, -.24, { rx: .3 }); for (let i = 0; i < 3; i++) groen(bb, [(i / 3 - .5) * 1.5, 1.99, -.02], [((i + 1) / 3 - .5) * 1.5, 1.99, -.02], 5, .03, .42);
        for (const x of [-1, 1]) for (const z of [-1, 1]) bb.cil(.026, .032, .6, x * .5, 0, z * .2, '#7a4c30', 8); rb(1.24, .045, .62, '#a86a42', 0, .625, 0, {}, .014); rb(1.3, .02, .68, LKR, 0, .655, 0, {}, .009);
        { const n = 26; for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = (u - .5) * 1.3; bb.doos(1.3 / n + .002, .2 + .025 * Math.cos(u * TAU * 6.5), .012, x, .455 - .025 * Math.cos(u * TAU * 6.5), .338, i % 4 < 2 ? LKR : '#d63a4c'); } for (const x of [-1, 1]) bb.doos(.012, .2, .66, x * .65, .455, 0, LKR); bb.doos(1.31, .022, .016, 0, .52, .342, '#fff6ea'); } // rood kleed met een witte bies
        const B = .666; bb.met(-.16, B, .1, .1, () => { bb.doos(.27, .006, .36, .012, 0, -.01, '#e9dfcb', { ry: .12 }); bb.doos(.27, .006, .36, 0, .006, 0, '#fffaf0'); for (let i = 0; i < 6; i++) bb.doos(.19 - (i % 3) * .035, .002, .009, -.012 + (i % 3) * -.015, .0125, -.1 + i * .04, i ? '#5b6a9a' : '#c21f33'); plat(bb, HART(.02), .002, '#c21f33', .07, .0125, .14, { rx: -Math.PI / 2 }); }); // haar brief
        bb.met(.3, B, .16, -.25, () => { bb.doos(.34, .012, .23, 0, 0, 0, '#fff3dc'); const v = new THREE.Shape(); v.moveTo(-.168, .113); v.lineTo(.168, .113); v.lineTo(0, -.02); bb.geo(new THREE.ShapeGeometry(v), '#ecd7bd', 0, .0135, 0, { rx: -Math.PI / 2 }); bb.cil(.026, .028, .01, 0, .012, 0, '#c21f33', 14); }); // grote envelop met een lakzegel
        for (let i = 0; i < 5; i++) bb.met(.34 + (i % 2) * .02, B + i * .013, -.16, .1 * i, () => { bb.doos(.27, .011, .18, 0, 0, 0, ['#cfe2f3', '#fffaf0', '#f6c9cf', '#d6ecd2', '#fff3c8'][i]); }); // stapeltje gekleurde enveloppen
        bb.cil(.05, .045, .11, -.44, B, -.12, '#2f6fb0', 14); bb.geo(new THREE.TorusGeometry(.032, .009, 5, 12), '#2f6fb0', -.493, B + .055, -.12); for (let i = 0; i < 7; i++) { const a = i * .9, x = -.44 + Math.sin(a) * .024, z = -.12 + Math.cos(a) * .024, k = ['#d8263a', '#f0b73c', '#2f8f63', '#8a4b9a', '#e0662f', '#3f7fc4', '#fffaf0'][i]; bb.geo(new THREE.CylinderGeometry(.0085, .0085, .2, 6), k, x + Math.sin(a) * .014, B + .14, z + Math.cos(a) * .014, { rx: Math.cos(a) * .16, rz: -Math.sin(a) * .16 }); bb.geo(new THREE.ConeGeometry(.0085, .024, 6), '#f3dcb8', x + Math.sin(a) * .032, B + .25, z + Math.cos(a) * .032); } // beker met kleurpotloden
        bb.cil(.04, .046, .065, -.42, B, .17, '#26304f', 14); buisB([[-.42, B + .05, .17], [-.39, B + .17, .15], [-.33, B + .29, .11]], .005, '#f7f4f0', 6, false, 4); bb.geo(new THREE.SphereGeometry(1, 8, 6), '#ffffff', -.352, B + .235, .125, { rz: -.42, schaal: [.028, .115, .01] }); // inkt en ganzenveer
        bb.cil(.05, .055, .02, .04, B, -.2, GH, 14); bb.cil(.03, .03, .11, .04, B + .02, -.2, '#fbf3df', 12); // kandelaar
        bb.geo(new THREE.CylinderGeometry(.17, .17, .05, 18), '#a86a42', .0, .36, .74); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; bb.geo(new THREE.CylinderGeometry(.018, .022, .36, 7), '#7a4c30', Math.sin(a) * .11, .17, .74 + Math.cos(a) * .11, { rx: -Math.cos(a) * .15, rz: Math.sin(a) * .15 }); } bb.geo(new THREE.CylinderGeometry(.165, .165, .03, 18), LKR, 0, .395, .74); // krukje
        rb(1.3, .28, .05, LDK, 0, 1.52, .5, {}, .02); rb(1.25, .235, .03, GH, 0, 1.52, .515, {}, .01); for (const x of [-1, 1]) bb.cil(.006, .006, .12, x * .5, 1.64, .5, GD, 5); // hangbord
      });
      // jutezak vol brieven
      bb.met(-1.32, 0, .42, .3, () => { const p = [[.02, 0], [.27, .02], [.33, .14], [.33, .3], [.28, .44], [.24, .5], [.29, .58], [.27, .6], [.21, .53]].map(q => new THREE.Vector2(...q)), z = new THREE.LatheGeometry(p, 22), q = z.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), f = 1 + Math.sin(a * 7) * .035 * klem((q.getY(i) - .2) * 2.6, 0, 1) + Math.sin(a * 3 + 1) * .03; q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); } z.computeVertexNormals(); bb.geo(z, '#a87848'); bb.geo(new THREE.TorusGeometry(.245, .018, 6, 20), '#c21f33', 0, .5, 0, { rx: Math.PI / 2 });
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + (i % 3) * .06; env(Math.sin(a) * r, .53 + (i % 2) * .03, Math.cos(a) * r, Math.sin(i * 5) * .4, ['#fffaf0', '#cfe2f3', '#f6c9cf', '#fff3c8', '#d6ecd2'][i % 5], a * .5, 1.15, -.25 + (i % 4) * .12); } env(.3, .012, .26, 0, '#fffaf0', .5, 1.2, -Math.PI / 2); env(-.32, .012, .28, 0, '#cfe2f3', -.4, 1.15, -Math.PI / 2); });
      // twee boompjes in een pot
      for (const q of [-1, 1]) bb.met(q * 1.34, 0, -.42, q, () => { bb.cil(.17, .13, .22, 0, 0, 0, LKR, 14); bb.geo(new THREE.TorusGeometry(.17, .018, 5, 16), GH, 0, .21, 0, { rx: Math.PI / 2 }); bb.cil(.03, .035, .14, 0, .2, 0, '#6b4128', 7); for (let i = 0; i < 4; i++) { const r = .36 - i * .075, y = .3 + i * .22, h = .36 - i * .03, c = new THREE.ConeGeometry(r, h, 11, 2), z = c.attributes.position; for (let j = 0; j < z.count; j++) if (z.getY(j) < -h * .49) { const a = Math.atan2(z.getX(j), z.getZ(j)), f = 1 + .11 * Math.cos(a * 5.5); z.setX(j, z.getX(j) * f); z.setZ(j, z.getZ(j) * f); } c.computeVertexNormals(); bb.geo(c, ['#1f5a3a', '#236542', '#28704a', '#2d7a51'][i], 0, y + h / 2, 0, { ry: i * .7 }); bb.geo(new THREE.ConeGeometry(r * .5, h * .42, 11), WIT, 0, y + h * .8, 0, { ry: i * .7 }); for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + i * .8; bb.bol(.03, Math.sin(a) * r * .8, y + h * .16, Math.cos(a) * r * .8, ['#d8263a', '#f0c764', '#f7f4f0', '#3f7fc4'][(i + j) % 4]); } } plat(bb, sterVorm(.085, .037), .025, GH, 0, 1.36, -.0125); });
    });
    lak(1, 0, 0, () => { for (const q of [-1, 1]) { const x = q * .58; buisB([[q * PX, 1.78, .02], [q * .74, 1.86, .14], [x, 1.86, .24], [x, 1.78, .27]], .012, GH, 12); bb.cil(.014, .085, .06, x, 1.69, .27, LDK, 10); bb.cil(.08, .08, .014, x, 1.68, .27, GH, 10); bb.cil(.068, .082, .022, x, 1.49, .27, GH, 10); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; bb.cil(.006, .006, .18, x + Math.sin(a) * .066, 1.505, .27 + Math.cos(a) * .066, GH, 5); } } }); // twee lantaarntjes
    lak(0, 0, 1, () => { for (const q of [-1, 1]) bb.cil(.046, .052, .145, q * .58, 1.512, .27, '#ffb84a', 12); bb.geo(new THREE.CircleGeometry(.085, 20), '#ffcf74', 0, Y1 + .17, D - .006 + .02); bb.met(TAF[0], 0, TAF[1], TAF[2], () => bb.geo(new THREE.ConeGeometry(.012, .045, 7), '#ffd98a', .04, .82, -.2)); });
    lak(1, 0, 0, () => { bb.geo(new THREE.TorusGeometry(.088, .014, 6, 22), GH, 0, Y1 + .17, D + .016); bb.doos(.012, .17, .012, 0, Y1 + .085, D + .012, GH); bb.doos(.17, .012, .012, 0, Y1 + .164, D + .012, GH); }); // verlicht zolderraampje
    lak(1, 1, 0, () => { rb(.55, .1, .014, GH, 0, SL - .006, D + .036, {}, .006); bb.geo(new THREE.CylinderGeometry(.012, .012, .57, 8), GD, 0, SL + .047, D + .032, { rz: Math.PI / 2 }); for (const q of [-1, 1]) bb.bol(.017, q * .285, SL + .047, D + .032, GH); bb.geo(new THREE.TorusGeometry(.03, .007, 5, 14, Math.PI), GD, 0, SL - .02, D + .044, { rx: Math.PI }); });
    lak(1, 2, 0, () => { bb.geo(new THREE.CylinderGeometry(.036, .036, .034, 14), GD, W + .03, .98, .06, { rz: Math.PI / 2 }); bb.cil(.013, .013, .52, W + .055, .98, .06, GH, 8); bb.bol(.025, W + .055, 1.51, .06, GH); }); // vlaggetje, getekend zoals het omhoog staat
    lak(0, 2, .12, () => { const v = new THREE.Shape(); v.moveTo(0, 0); v.quadraticCurveTo(.11, .03, .25, 0); v.lineTo(.195, .078); v.lineTo(.25, .156); v.quadraticCurveTo(.11, .186, 0, .156); plat(bb, v, .012, '#f3c45a', W + .068, 1.32, .054); for (const z of [.0675, .0525]) plat(bb, HART(.045), .0015, '#c21f33', W + .165, 1.402, z); });
    paar.bus = { deel: bb, TAF, BUS, PL, D: .112, sleuf: [0, SL, D], klep: new V3(0, SL + .047, D + .032), vlag: new V3(W + .055, .98, .06), u: { value: new THREE.Vector2(0, -2.95) }, leeg: { value: 0 } };
    busVan = [l.length, gloed.length]; // vanaf hier horen de lampjes bij de brievenbus: ze verdwijnen samen
    for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const x = q * (W + .12) * (i + .5) / 6; l.push({ p: naarBus(x, NK + .055 - (NK - Y1) / W * Math.abs(x), D + .19), k: i % 2 ? '#ffdf9e' : '#ffc873' }); }
    for (let i = 0; i < 13; i++) l.push({ p: naarBus((i / 12 - .5) * 1.62, PL[0] + PL[2] / 2 + .085, .185), k: ['#ff6a5a', '#ffd25a', '#6fe08f', '#7fb8ff'][i % 4] });
    for (const q of [-1, 1]) { gloed.push({ p: naarBus(q * .58, 1.58, .36), k: '#ffb95e' }); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = .34 + i * .083, r = .33 * (1 - i / 14); l.push({ p: naarBus(q * 1.34 + Math.sin(a) * r, y, -.42 + Math.cos(a) * r), k: i % 2 ? '#ffdf9e' : '#ffc873' }); } } gloed.push({ p: naarBus(0, Y1 + .17, D + .06), k: '#ffc873' }); { const T = (x, y, z) => { const c = Math.cos(TAF[2]), n = Math.sin(TAF[2]); return naarBus(TAF[0] + x * c + z * n, y, TAF[1] - x * n + z * c); }; for (let i = 0; i < 10; i++) l.push({ p: T((i / 9 - .5) * 1.56, 1.79 - .035 * Math.abs(Math.sin(i / 9 * Math.PI * 3)), .58), k: ['#ff6a5a', '#ffd25a', '#6fe08f', '#7fb8ff'][i % 4] }); gloed.push({ p: T(.04, .86, -.16), k: '#ffc873' }); }
  }
  b.klaar(g, true, popMat); paar.bus.licht = [lampjes(l.splice(busVan[0]), g, .1), lampjes(gloed.splice(busVan[1]), g, .42, .35, .08)]; lampjes(l, g, .1); lampjes(gloed, g, .42, .35, .08); g.position.set(PODIUM.x, 0, PODIUM.z); g.rotation.y = .32; scene.add(g); paar.podium = g;
  // ---- vuur in de schouw, flakkert mee
  paar.vuur = [[0, .3, 0, '#ff8a2a'], [-.11, .22, .03, '#ff6a1e'], [.12, .24, .02, '#ffa638'], [.02, .17, .07, '#ffe08a']].map(([x, h, z, k]) => { const v = new Bouw(), o = new THREE.Group(); v.geo(new THREE.LatheGeometry([[.01, 0], [.07, .03], [.085, .1], [.055, .2], [.022, .3], [0, .36]].map(([r, y]) => new THREE.Vector2(r, y)), 8), k, 0, 0, 0, { schaal: [1, h / .3, .6] }, 'licht'); v.klaar(o, false); o.position.set(x, V + .1, -2.0 + z); g.add(o); return o; });
  paar.vuurgloed = lampjes([{ p: new V3(0, V + .3, -1.86), k: '#ff9a3c' }], g, 1.5, 0, .2);
  { // naambord en opschrift van de brievenbus
    const c = document.createElement('canvas'), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 1024; c.height = 1090; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const teken = () => { x.fillStyle = '#5a1420'; x.fillRect(0, 0, 1024, 220); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#ffffff0a' : '#0000001c'; x.fillRect(0, i * 44, 1024, 44); } x.strokeStyle = '#e8b54a'; x.lineWidth = 9; x.strokeRect(13, 13, 998, 194); x.lineWidth = 3; x.strokeRect(27, 27, 970, 166); x.fillStyle = '#ffedc4'; x.textAlign = 'center'; x.textBaseline = 'middle'; let m = 118; do { x.font = `600 ${m}px "Grenze Gotisch", "Alegreya Sans", serif`; m -= 3; } while (x.measureText('Kerstman & Kerstvrouw').width > 880); x.fillText('Kerstman & Kerstvrouw', 512, 117); x.fillStyle = '#ffffff'; x.fillRect(0, 226, 1024, 860); // bord van de brievenbus, crème email
      x.fillStyle = '#fff4dc'; x.fillRect(0, 226, 1024, 864); x.strokeStyle = '#b3152a'; x.lineWidth = 7; x.beginPath(); x.roundRect(16, 242, 992, 262, 24); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.roundRect(27, 253, 970, 240, 18); x.stroke();
      const past = (tekst, y, max, br, k) => { let m = max; do { x.font = `700 ${m}px "Grenze Gotisch", "Alegreya Sans", serif`; m -= 3; } while (x.measureText(tekst).width > br); x.fillStyle = k; x.fillText(tekst, 512, y); }; past('Kerstpost', 338, 176, 620, '#a01226'); past('brieven voor de kerstman', 446, 92, 880, '#7a1222');
      for (const q of [-1, 1]) { x.save(); x.translate(512 + q * 392, 336); x.fillStyle = '#d9a63c'; x.beginPath(); for (let i = 0; i < 10; i++) { const h = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 19 : 44; x.lineTo(Math.cos(h) * r, Math.sin(h) * r); } x.fill(); x.restore(); }
      x.fillStyle = '#7a1222'; x.fillRect(0, 540, 1024, 192); x.strokeStyle = '#e8b54a'; x.lineWidth = 6; x.strokeRect(12, 552, 1000, 168); past('Schrijf hier je brief', 636, 128, 900, '#ffedc4'); t.needsUpdate = true; };
    teken(); document.fonts?.load('600 90px "Grenze Gotisch"').then(teken).catch(() => {});
    const q = new THREE.PlaneGeometry(1.58, .34).translate(0, 2.77, -1.6), uv = (o, a, e) => { const u = o.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, meng(a, e, u.getY(i))); }; uv(q, 1 - 220 / 1090, 1);
    g.add(paar.naambord = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .28, roughness: .6 })));
    // de brievenbus met haar bord op dezelfde tekening: de rest van de mesh wijst naar het witte strookje onderaan
    const B = paar.bus, r = new THREE.PlaneGeometry(B.PL[1], B.PL[2]).toNonIndexed().translate(0, B.PL[0], B.D + .0262), n = r.attributes.position.count, rest = mergeGeometries(B.deel.vast); uv(r, 1 - 520 / 1090, 1 - 226 / 1090); r.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); r.setAttribute('spil', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 3 === 2 ? .1 : i % 3 ? 0 : .35), 3));
    { const w = new Float32Array(rest.attributes.position.count * 2); for (let i = 0; i < w.length; i += 2) { w[i] = .5; w[i + 1] = 1 - 1078 / 1090; } rest.setAttribute('uv', new THREE.BufferAttribute(w, 2)); }
    const mat = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .85 }), pt3 = v => `vec3(${v.toArray().map(q => q.toFixed(4)).join()})`; mat.onBeforeCompile = s => { s.uniforms.uBus = B.u; s.uniforms.uLeeg = B.leeg;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 spil; uniform vec2 uBus; varying vec2 vBus;
vec3 busD(vec3 p,float w){ if(spil.y>1.5){ float c=cos(uBus.y),s=sin(uBus.y); vec3 o=${pt3(B.vlag)}*w; p-=o; p.xy=mat2(c,s,-s,c)*p.xy; p+=o; } else if(spil.y>.5){ float c=cos(uBus.x),s=sin(uBus.x); vec3 o=${pt3(B.klep)}*w; p-=o; p.yz=mat2(c,s,-s,c)*p.yz; p+=o; } return p; }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=busD(objectNormal,0.); vBus=spil.xz;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=busD(transformed,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBus; uniform float uLeeg;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.84,.68),uLeeg*step(abs(vBus.y-.1),.01));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,vBus.x);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vBus.y;')
        .replace('#include <opaque_fragment>', `{ vec3 kV=normalize(vViewPosition), rV=reflect(-kV,normal); float gl=smoothstep(.3,.62,rV.y)*(1.-smoothstep(.72,.95,rV.y))*.5+pow(max(dot(rV,normalize(vec3(-.45,.5,.74))),0.),26.)*.9+pow(1.-max(dot(kV,normal),0.),3.)*.35; outgoingLight+=vBus.x*gl*(diffuseColor.rgb*.75+vec3(.1,.075,.055)); }
#include <opaque_fragment>`); }; // zachte spiegeling, zodat het lak en het goud blinken
    const r2 = new THREE.PlaneGeometry(1.2, .2).toNonIndexed().translate(0, 1.52, .532).rotateY(B.TAF[2]).translate(B.TAF[0], 0, B.TAF[1]); uv(r2, 1 - 732 / 1090, 1 - 540 / 1090); r2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); r2.setAttribute('spil', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 3 === 2 ? .25 : i % 3 ? 0 : .2), 3));
    B.g = new THREE.Mesh(mergeGeometries([rest, r, r2]), mat); B.g.castShadow = B.g.receiveShadow = true; B.g.position.set(B.BUS.x, 0, B.BUS.z); B.g.rotation.y = B.BUS.ry; B.g.scale.setScalar(B.BUS.s); g.add(B.g); delete B.deel; g.updateMatrixWorld(true); { const p = B.g.getWorldPosition(new V3()); raakvlak('bus', 2.1, 2.6, .9, p.x, p.y - .05, p.z, .32 + B.BUS.ry); const q = B.g.localToWorld(new V3(B.TAF[0], 0, B.TAF[1])); raakvlak('bus', 1.6, 2, .9, q.x, 0, q.z, .32 + B.BUS.ry + B.TAF[2]); }
    const h = new Bouw(); h.doos(1.65, .41, .05, 0, 2.565, -1.64, '#3d2417'); for (const s of [-1, 1]) h.geo(new THREE.CylinderGeometry(.01, .01, .14, 5), GD, s * .6, 2.98, -1.63); h.klaar(g, false, popMat);
  }

  // ---- bouwstenen voor het kerstpaar: gebogen vlakken, vacht, haarlokken en een gevormd gezicht
  const fluweel = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .78, sheen: .8, sheenRoughness: .45, sheenColor: new THREE.Color('#ff9a90') }), hoofdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), handMat = hoofdMat.clone(); for (const m of [fluweel, hoofdMat, handMat]) { m.onBeforeCompile = haard; m.customProgramCacheKey = () => 'haard'; }
  const BONT_ = '#f8f4ee', ROOD_ = '#a3111f', DIEP_ = '#7c0b17', HUID_ = '#f0bd9c', WITHAAR = '#f4f2ee', ZWART_ = '#1b181d';
  const kA = new THREE.Color(), kB = new THREE.Color(), g1 = (v, s) => Math.exp(-(v * v) / (s * s));
  const ruis3 = (x, y, z) => Math.sin(x * 91 + y * 47) * .5 + Math.sin(y * 113 - z * 67) * .5 + Math.sin(z * 131 + x * 59) * .5;
  // Vlak uit f(u, v) -> [x, y, z]; kleur(u, v, p) mag per punt verschillen. sluit = eerste en laatste kolom delen hun normaal
  function vlak(b, f, nu, nv, kleur, sluit = false, om = false) {
    const pos = [], kl = [], ix = [], p = new V3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; p.set(...f(u, v)); pos.push(p.x, p.y, p.z); const c = typeof kleur === 'function' ? kleur(u, v, p) : kA.set(kleur); kl.push(c.r, c.g, c.b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; om ? ix.push(a, c, a + 1, a + 1, c, c + 1) : ix.push(a, a + 1, c, a + 1, c + 1, c); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3)); g.setIndex(ix); g.computeVertexNormals();
    if (sluit) { const n = g.attributes.normal, q = new V3(), r = new V3(); for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), c = a + nu; q.fromBufferAttribute(n, a).add(r.fromBufferAttribute(n, c)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(c, q.x, q.y, q.z); } }
    g = g.toNonIndexed(); g.setAttribute('spil', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); g.applyMatrix4(b.m); g.userData.id = -1; b.vast.push(g);
  }
  // Buis langs punten met wisselende dikte. groef = haarstrengen, wol = pluizige vacht, plat = afplatting
  function slang(b, punten, dik, kleur, { n = 14, m = 8, groef = 0, wol = 0, dicht = false, donker = .8, plat = 1, draai = 2 } = {}) {
    const c = new THREE.CatmullRomCurve3(punten.map(q => new V3(...q)), dicht), fr = c.computeFrenetFrames(n, dicht), q = new V3();
    vlak(b, (v, u) => {
      const i = Math.round(u * n), h = v * TAU, o = c.getPointAt(dicht && u === 1 ? 0 : u); let r = typeof dik === 'function' ? dik(u) : dik; r *= 1 + groef * Math.cos(h * 4 + u * draai);
      q.copy(fr.normals[i]).multiplyScalar(Math.cos(h) * r).addScaledVector(fr.binormals[i], Math.sin(h) * r * plat).add(o); if (wol) { const w = 1 + wol * ruis3(q.x, q.y, q.z); q.sub(o).multiplyScalar(w).add(o); } return [q.x, q.y, q.z];
    }, m, n, (v, u) => kA.set(kleur).multiplyScalar(groef ? meng(donker, 1, .5 + .5 * Math.cos(v * TAU * 4 + u * draai)) : 1), true);
  }
  const spits = (r0, piek = .25, eind = .06) => u => r0 * (u < piek ? .45 + .55 * Math.sin(u / piek * Math.PI / 2) : 1 - (1 - eind) * ((u - piek) / (1 - piek)) ** 1.5);
  // Lijf als doorlopend oppervlak: straal per hoogte, diepte, buik naar voren en plooien
  const lijf = (prof, diep, buik = () => 0, plooi = () => 0) => {
    const straal = y => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][1]) i++; const [r1, y1] = prof[i], [r2, y2] = prof[i + 1], p0 = prof[Math.max(0, i - 1)], p3 = prof[Math.min(prof.length - 1, i + 2)], t = klem((y - y1) / (y2 - y1), 0, 1); return .5 * (2 * r1 + (r2 - p0[0]) * t + (2 * p0[0] - 5 * r1 + 4 * r2 - p3[0]) * t * t + (3 * r1 - p0[0] - 3 * r2 + p3[0]) * t ** 3); };
    return (a, y, op = 0) => { const r = straal(y) * (1 + plooi(a, y)) + op, c = Math.cos(a); return [Math.sin(a) * r, y, c * r * diep + buik(y) * Math.max(0, c) ** 1.4]; };
  };
  const band = (b, L, y0, y1, op, kleur, n = 36) => { vlak(b, (u, v) => { const w = v < .25 ? 0 : v > .75 ? 1 : (v - .25) * 2; return L((u - .5) * TAU, meng(y0, y1, w), v === 0 || v === 1 ? op - .02 : op); }, n, 4, kleur, true); };
  const bontRand = (b, L, y, r, op = 0, n = 60) => slang(b, Array.from({ length: 22 }, (_, i) => L(i / 22 * TAU, y, op)), r, BONT_, { n, m: 8, wol: .13, dicht: true });
  // Gezicht: één gevormd oppervlak met neus, oogkassen, wangen, lippen en kin, met blos in de kleur
  function gezicht(b, man) {
    const my = .175, neus = man ? 1.42 : .9, wang = man ? 1.4 : 1.25, bl = kB;
    vlak(b, (u, v) => {
      const s = u * 2 - 1, a = Math.PI * (.35 * s + .65 * s ** 3), q = v * 2 - 1, e = q * Math.PI / 2 * (.5 + .5 * q * q), ce = Math.cos(e), voor_ = glad(-.1, .5, Math.cos(a));
      let x = (man ? .104 : .097) * ce * Math.sin(a), y = .135 * Math.sin(e), z = (Math.cos(a) > 0 ? .113 : .118) * ce * Math.cos(a);
      if (y < -.02) { const k = (-.02 - y) / .115; x *= 1 - (man ? .16 : .19) * k; if (Math.cos(a) < 0) z *= 1 - .3 * k; }
      const X = Math.abs(x); let d = 0;
      d += g1(x, .0135 * neus) * (.007 * g1(y + .005, .045) + .012 * g1(y - .002, .026) + .024 * neus * g1(y + .027, .0165)); d += .009 * neus * g1(X - .0145 * neus, .0085) * g1(y + .033, .0095);
      d -= .0125 * g1(X - .04, .019) * g1(y - .011, .0135); d += .006 * g1(y - .037, .012) * g1(x, .07); d += .0135 * wang * g1(X - .053, .024) * g1(y + .03, .023); d += .006 * g1(x, .03) * g1(y + .068, .017); d += .012 * g1(x, .026) * g1(y + .112, .02); d -= .004 * g1(y + .09, .009) * g1(x, .03);
      if (!man) { d += .0045 * g1(x, .021) * g1(y + .061, .0045); }
      return [x + Math.sign(x) * .006 * wang * g1(X - .07, .03) * g1(y + .035, .03) * voor_, my + y, z + d * voor_];
    }, 40, 34, (u, v, p) => { const X = Math.abs(p.x), y = p.y - my, vz = p.z > .03 ? 1 : 0; kA.set(HUID_); kA.lerp(bl.set('#dc5f50'), klem(vz * (.62 * g1(X - .056, .026) * g1(y + .03, .024) + (man ? .85 : .25) * g1(p.x, .02) * g1(y + .03, .017)), 0, 1)); kA.lerp(bl.set('#c98d70'), vz * .4 * g1(X - .04, .02) * g1(y - .02, .008)); if (!man) kA.lerp(bl.set('#e6e2da'), glad(.066, .074, y + X * .34)); return kA; }, false);
    b.cil(.05, .062, .14, 0, -.055, -.006, '#e6b08f', 14);
    for (const q of [-1, 1]) {
      const ex = q * .0405, ey = my + .0095, ez = .0815;
      b.geo(new THREE.SphereGeometry(.0185, 12, 8), '#f7f4ef', ex, ey, ez);
      b.geo(new THREE.SphereGeometry(.0202, 12, 5, 0, TAU, 0, 1.02), '#e3a98a', ex, ey + .0006, ez, { rx: .2 }); b.geo(new THREE.SphereGeometry(.0199, 12, 4, 0, TAU, 0, .9), '#eab596', ex, ey - .0008, ez, { rx: Math.PI - .34 });
      if (!man) slang(b, [[ex - q * .015, ey + .006, ez + .0125], [ex, ey + .0105, ez + .0185], [ex + q * .0175, ey + .0055, ez + .0115]], .0013, '#4b3830', { n: 6, m: 5 });
      // wenkbrauw en ronde bril
      slang(b, man ? [[q * .016, my + .036, .117], [q * .044, my + .047, .111], [q * .076, my + .032, .088]] : [[q * .02, my + .039, .114], [q * .044, my + .046, .107], [q * .068, my + .038, .09]], spits(man ? .0115 : .0045, .3, .25), man ? WITHAAR : '#dcd6cd', { n: 12, m: 7, wol: man ? .16 : 0, groef: .1 });
      b.geo(new THREE.TorusGeometry(man ? .0315 : .029, .0024, 6, 26), '#d9a63c', q * .042, my + .004, .1235, { ry: q * .16 }); slang(b, [[q * .073, my + .008, .117], [q * .1, my + .008, .06], [q * .108, my + .006, -.01]], .002, '#d9a63c', { n: 6, m: 5 });
      if (!man) { b.geo(new THREE.SphereGeometry(.026, 9, 8), '#eab596', q * .098, my - .012, -.004, { schaal: [.42, 1, .72] }); b.geo(new THREE.SphereGeometry(.0065, 8, 6), '#f6f1e8', q * .102, my - .042, .002); }
    }
    slang(b, [[-.0125, my + .008, .1255], [0, my + .013, .129], [.0125, my + .008, .1255]], .0022, '#d9a63c', { n: 6, m: 5 });
  }
  // De jonge dame uit het verhaal van de sneeuwman: een glad, jong gezicht uit een stuk, en golvend haar dat van een scheiding opzij naar de schouders valt
  function dameHoofd(D_, oma) {
    const my = .175, HD = oma ? '#f7d0b8' : '#fbdac5', c1 = kB, H0 = oma ? '#eceae6' : '#b98a52', H9 = oma ? '#a9a6a4' : '#7d5530', HL = oma ? '#ffffff' : '#d8b27c', huid = new Bouw(), haar = new Bouw();
    vlak(huid, (u, v) => {
      const s = u * 2 - 1, a = Math.PI * (.35 * s + .65 * s ** 3), q = v * 2 - 1, e = q * Math.PI / 2 * (.5 + .5 * q * q), ce = Math.cos(e), voor_ = glad(-.1, .5, Math.cos(a)); let x = .094 * ce * Math.sin(a), y = .131 * Math.sin(e), z = (Math.cos(a) > 0 ? .111 : .116) * ce * Math.cos(a);
      if (y < -.02) { const k_ = (-.02 - y) / .115; x *= 1 - .27 * k_ ** 1.15; if (Math.cos(a) < 0) z *= 1 - .3 * k_; }
      const X = Math.abs(x); let d = 0; d += g1(x, .0105) * (.004 * g1(y + .002, .04) + .0075 * g1(y + .012, .02) + .0155 * g1(y + .029, .0125)); d += .0045 * g1(X - .0095, .006) * g1(y + .0335, .007); // smalle, kleine neus
      d -= .0105 * g1(X - .04, .019) * g1(y - .009, .0145); d += .0075 * g1(X - .052, .023) * g1(y + .03, .022); d += .0058 * g1(x, .024) * g1(y + .064, .0052) + .0068 * g1(x, .02) * g1(y + .0745, .0062) - .0028 * g1(x, .026) * g1(y + .0688, .0022); d += .0095 * g1(x, .02) * g1(y + .108, .017); d -= .0035 * g1(y + .088, .008) * g1(x, .024);
      return [x, my + y, z + d * voor_]; }, 56, 60, (u, v, p) => { const X = Math.abs(p.x), y = p.y - my, vz = p.z > .03 ? 1 : 0; kA.set(HD); kA.lerp(c1.set('#ee8f86'), vz * .5 * g1(X - .054, .021) * g1(y + .031, .018)); kA.lerp(c1.set('#ee9d90'), vz * .28 * g1(p.x, .012) * g1(y + .03, .011));
      kA.lerp(c1.set(H9), glad(.082, .09, y + X * .3)); return kA; });
    huid.cil(.041, .052, .15, 0, -.06, -.006, '#f3c9b0', 18);
    for (const q of [-1, 1]) {
      const ex = q * .0395, ey = my + .0075, ez = .0815, R = .0196; huid.geo(new THREE.SphereGeometry(R, 18, 12), '#fdfbf8', ex, ey, ez); huid.geo(new THREE.SphereGeometry(.0122, 16, 10), oma ? '#5f86a0' : '#4a86ad', ex - q * .0008, ey, ez + .0126, { schaal: [1, 1, .66] }); huid.geo(new THREE.SphereGeometry(.0068, 12, 8), '#10151c', ex - q * .0008, ey, ez + .0174, { schaal: [1, 1, .62] }); huid.geo(new THREE.SphereGeometry(.0026, 8, 6), '#ffffff', ex + .0038, ey + .0048, ez + .0203);
      huid.geo(new THREE.SphereGeometry(R + .0014, 18, 6, 0, TAU, 0, .98), '#efb99e', ex, ey + .0004, ez, { rx: .3 }); huid.geo(new THREE.SphereGeometry(R + .001, 18, 5, 0, TAU, 0, .72), '#f6cdb6', ex, ey, ez, { rx: Math.PI - .32 }); // oogleden
      const W = [[ex - q * .0165, ey + .0035, ez + .0098], [ex - q * .009, ey + .0112, ez + .0174], [ex + q * .001, ey + .0133, ez + .018], [ex + q * .012, ey + .0105, ez + .0145], [ex + q * .0195, ey + .0078, ez + .0062]]; slang(huid, W, u => .0016 * Math.sin(Math.PI * klem(u * .85 + .14, 0, 1)) + .0003, '#2f1d15', { n: 14, m: 5 });
      for (const [i, l] of [[2, .0055], [3, .0075], [3.5, .008]]) { const A = W[Math.floor(i)], B = W[Math.min(4, Math.ceil(i))], P0 = A.map((v, n) => (v + B[n]) / 2); slang(huid, [P0, [P0[0] + q * l * .45, P0[1] + l * .7, P0[2] + l * .35]], u => .0011 * (1 - u) + .0002, '#2f1d15', { n: 3, m: 4 }); }
      slang(huid, [[q * .0195, my + .0375, .1115], [q * .038, my + .0455, .1055], [q * .061, my + .0385, .0895]], spits(.0031, .35, .15), oma ? '#b9b2aa' : '#86592f', { n: 14, m: 6, plat: .6 });
      huid.geo(new THREE.SphereGeometry(.021, 12, 9), '#f3c4aa', q * .0935, my - .012, -.004, { schaal: [.4, 1.05, .7] }); huid.geo(new THREE.SphereGeometry(.0052, 10, 7), '#f4dca0', q * .0985, my - .037, .002);
    }
    if (oma) for (const q of [-1, 1]) { huid.geo(new THREE.TorusGeometry(.0265, .0021, 7, 28), '#c99a3c', q * .0405, my + .0055, .1155, { ry: q * .16 }); slang(huid, [[q * .0665, my + .009, .1105], [q * .092, my + .008, .06], [q * .099, my + .004, 0]], .0017, '#c99a3c', { n: 6, m: 5 }); for (const [x0, y0, x1, y1] of [[.062, .012, .073, .017], [.063, .004, .074, .003]]) slang(huid, [[q * x0, my + y0, .0975], [q * x1, my + y1, .083]], .0009, '#d99f86', { n: 4, m: 4 }); slang(huid, [[q * .024, my - .037, .1115], [q * .034, my - .052, .1035], [q * .036, my - .068, .0935]], u => .0013 * Math.sin(u * Math.PI) + .0002, '#dd9c84', { n: 8, m: 5 }); } // bril en lachrimpels
    if (oma) slang(huid, [[-.0145, my + .008, .1185], [0, my + .0125, .1215], [.0145, my + .008, .1185]], .0018, '#c99a3c', { n: 6, m: 5 });
    // haar: elke streng vertrekt aan de scheiding, volgt de schedel en valt dan in golven
    const top = new V3(), zij = new V3(), dr = new V3(), lijnen = (u, v, q) => klem(.5 + .3 * Math.cos(u * TAU * 23 + 2.2 * Math.sin(u * 31) + v * 4 * q) + .24 * Math.cos(u * TAU * 41 + 1.6 * Math.sin(u * 57 + 1) + v * 2.2 * q), 0, 1), streng = (u, v, op = 0) => { const q = u < .5 ? -1 : 1, s = Math.abs(u - .5) * 2, el = meng(1.95, .93, s ** 1.2), A = q * meng(Math.PI, .93, s ** .9), vs = .42, over = klem(v / vs, 0, 1);
      top.set(.17 * glad(0, .4, s) + .02, Math.sin(el), Math.cos(el)).normalize(); zij.set(Math.sin(A), -.1, Math.cos(A)).normalize(); dr.copy(top).lerp(zij, over ** 1.12).normalize();
      const groef = lijnen(u, v, q), dik = 1.075 + .075 * Math.sin(over * Math.PI * .5) + .014 * groef + op; let x = dr.x * .097 * dik, y = my + dr.y * .131 * dik, z = dr.z * .116 * dik - .004;
      if (v > vs) { const w = (v - vs) / (1 - vs), lang = oma ? .062 + .01 * Math.sin(u * 29) : .225 + .012 * Math.sin(u * 41), g_ = Math.sin(w * 8.2 + u * 5 + (q > 0 ? .8 : 0)) * (oma ? .004 : .0125) * glad(.03, .3, w) * (1 - .25 * w), uit = oma ? 1 + .07 * Math.sin(w * Math.PI) - .16 * w * w : 1 + .3 * glad(.02, .55, w) * (1 - .4 * glad(.75, 1, w)); y -= w * lang; x = x * uit + g_ * Math.sin(A) + q * .004 * w; z = z * uit + g_ * Math.cos(A) + .012 * w * glad(.55, 1, s); } return [x, y, z, groef]; };
    vlak(haar, (u, v) => streng(u, v).slice(0, 3), 240, 40, (u, v) => { const g_ = lijnen(u, v, u < .5 ? -1 : 1), g2 = .5 + .5 * Math.sin(u * TAU * 11 + v * 2); return kA.set(H9).lerp(c1.set(H0), .35 + .65 * g_).lerp(c1.set(HL), .32 * g2 * g_ + .16 * Math.sin(v * 9) ** 2 * g_); });
    for (const u0 of [.004, .03, .97, .996]) slang(haar, Array.from({ length: 12 }, (_, i) => streng(u0, i / 11 * .985, .015).slice(0, 3)), u => .0105 * (.55 + .45 * Math.sin(Math.min(1, u * 1.6) * Math.PI * .5)) * (u > .8 ? Math.sqrt(1 - ((u - .8) / .205) ** 2) : 1), H0, { n: 34, m: 8, groef: .14, plat: .8, donker: .7 }); // een dikkere lok langs het gezicht
    if (oma) { // een opgestoken knot en zachte krulletjes langs het gezicht
      vlak(haar, (u, v) => { const a = u * TAU, e = (v - .5) * Math.PI, g_ = 1 + .05 * Math.cos(a * 9 + v * 9); return [Math.cos(e) * Math.cos(a) * .05 * g_, my + .128 + Math.sin(e) * .042 * g_, -.062 + Math.cos(e) * Math.sin(a) * .05 * g_]; }, 54, 18, (u, v) => kA.set(H9).lerp(c1.set(H0), .35 + .65 * (.5 + .5 * Math.cos(u * TAU * 9 + v * 9))), true, true);
      for (let i = 0; i < 13; i++) { const u = i / 12, A = meng(-1.12, 1.12, u), el = .82 + .12 * Math.sin(i * 2.1), x = Math.sin(A) * Math.cos(el - .55 * Math.abs(A)) * .108, y = my + Math.sin(el - .62 * Math.abs(A)) * .142, z = Math.cos(A) * Math.cos(el - .55 * Math.abs(A)) * .126; slang(haar, Array.from({ length: 9 }, (_, k_) => { const h = k_ / 8 * 7.2 + i, r_ = .0115 * (1 - .25 * k_ / 8); return [x + Math.cos(h) * r_, y + Math.sin(h) * r_, z + .004 + k_ * .0008]; }), .0068, i % 2 ? H0 : HL, { n: 22, m: 7, groef: .12, donker: .8 }); }
    }
    const zet = (b, mat, plek) => { const m = new THREE.InstancedMesh(mergeGeometries(b.vast), mat, 1); m.frustumCulled = false; m.receiveShadow = true; m.publiek = true; scene.add(m); alleMensen.push(m); return m; }, hm = hoofdMat.clone(), til = D_.haarTil = { value: 0 }; hm.side = THREE.DoubleSide; hm.roughness = .5; hm.customProgramCacheKey = () => 'haard-dame';
    hm.onBeforeCompile = (sh, r_) => { haard(sh, r_); sh.uniforms.uTil = til; sh.vertexShader = 'uniform float uTil;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float d_ = clamp((.16 - position.y) / .26, 0., 1.) * uTil; transformed.y += d_ * .15; float b_ = 4. * d_ * (1.15 - d_); transformed.x *= 1. + .16 * b_; transformed.z *= 1. + .1 * b_; }'); }; // uTil: de sjaal duwt haar haar even omhoog
    (D_.opKop ||= []).unshift([zet(huid, hoofdMat), 0], [zet(haar, hm), 0]);
  }
  for (const m of mensen) if (m.dame) dameHoofd(m, !!m.oma);
  // Open mond: donker, met tanden boven en tong onder. Hoogte schaalt met de stem, de lach blijft
  const mondVorm = (b, w, h, diep) => vlak(b, (u, v) => { const x = (u * 2 - 1), rand = Math.sqrt(Math.max(0, 1 - x * x)); return [x * w, -v * h * rand, -diep * x * x]; }, 14, 6, (u, v) => kA.set(v < .3 ? '#f4ece2' : v > .72 ? '#c4515a' : '#4a0f17'), false, true);
  // Hand met drie kootjes per vinger. c = hoe ver de vingers gebogen zijn: 0 gestrekt, 1 vuist
  function hand(b, kleur, q, s, c, duim) {
    const top = u => u > .8 ? Math.sqrt(Math.max(.02, 1 - ((u - .8) / .2) ** 2)) : 1, D = [[[0, -.02, .028], [q * .004, -.042, .058], [q * .004, -.066, .083]], [[0, -.022, .03], [-q * .008, -.045, .053], [-q * .014, -.078, .06]], [[0, -.026, .03], [-q * .03, -.05, .043], [-q * .05, -.072, .012]]], d = duim ? [[0, -.022, .03], [q * .003, -.024, .068], [q * .002, -.02, .106]] : c < .3 ? D[0].map((p, i) => p.map((v, j) => meng(v, D[1][i][j], c / .3))) : D[1].map((p, i) => p.map((v, j) => meng(v, D[2][i][j], (c - .3) / .7)));
    b.geo(new THREE.SphereGeometry(.042 * s, 12, 9), kleur, 0, -.036 * s, 0, { schaal: [.62, 1.1, 1.02] });
    for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .0192 * s, l = [.052, .062, .064, .054][i] * s, w = meng(1.1, 1, c); let a = 0, x = 0, y = -.054 * s; const P = [[0, y, z]]; [[1.45, .46], [1.7, .32], [1.05, .26]].forEach(([k, d], j) => { a += k * c * (j ? 1 : .95) + .02; x -= q * Math.sin(a) * l * d * 1.25; y -= Math.cos(a) * l * d * 1.25; P.push([x, y, z * w]); }); slang(b, P, u => .0106 * s * top(u), kleur, { n: 9, m: 6 }); }
    slang(b, d.map(p => p.map(v => v * s)), u => .0126 * s * top(u), kleur, { n: 6, m: 6 });
  }
  const handen = (ouder, plek, mat, maak) => { const [g, o, v, u] = [.3, .02, 1, 1].map((c, i) => { const w = new Bouw(); maak(w, c, i > 2); return mergeGeometries(w.vast); }), m = new THREE.Mesh(g, mat), h = new THREE.Group(); g.morphAttributes.position = [o.attributes.position, v.attributes.position, u.attributes.position]; g.morphAttributes.normal = [o.attributes.normal, v.attributes.normal, u.attributes.normal]; m.updateMorphTargets(); m.frustumCulled = false; h.add(m); h.userData.mesh = m; h.position.set(...plek); ouder.add(h); return h; };
  // ---- skelet: heupen dragen het gewicht, de romp buigt en draait in de shader, armen en benen zoeken zelf hun steunpunt
  const veer = (p, naam, doel, dt, hz = 1.4, rem = 1) => { // gedempte veer: volgt met traagheid, nooit een sprong
    const s = p.s[naam] ||= { x: doel, v: 0 }, w = hz * TAU, n = Math.max(1, Math.ceil(dt * hz * 14)), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((doel - s.x) * w * w - 2 * rem * w * s.v) * h; s.x += s.v * h; } return s.x;
  };
  const vloei = u => { u = klem(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }, KNIK = .9;
  const buigCode = `uniform vec4 uBuig,uLijf,uHeup; vec3 plooi(vec3 p,float n){ float z=uHeup.w; if(z<.001) return p; vec3 q=p; if(uBuig.w<.5){ float t=.86-p.y; if(t<0.) return n>.5?vec3(0.):p; float f=smoothstep(.02,.16,p.z); q.x*=1.-.17*smoothstep(0.,.16,t); if(n>.5) return vec3(z*f*smoothstep(0.,.06,t),0.,0.); float e=smoothstep(.06,.26,t), a=abs(abs(q.x)-.17), m=smoothstep(.0,.13,abs(q.x)); q.y=.86-t*.28+(.03+.075*m)*f*smoothstep(.02,.12,t)*(1.-.35*e)-.05*f*e*smoothstep(.02,.19,a); q.z+=.42*t*f; }
        else { float t=.9-p.y; if(t<0.) return n>.5?vec3(0.):p; float r=length(vec2(p.x,p.z/.8)), f=smoothstep(-.05,.5,p.z/max(r*.8,.001)), m=min(t,.42), d=max(t-.42,0.), k=smoothstep(.06,.5,t); if(n>.5) return vec3(z*f*smoothstep(0.,.08,t)*(1.-smoothstep(.36,.5,t)),0.,0.); float g=max(f,smoothstep(.4,.56,t)); q.x*=1.-.36*k; q.z=p.z*(1.-(p.z<0.?.72:.42)*k)+m*.93*g; q.y=.9-mix(min(t,.13),m*.16+d*1.1-.05*smoothstep(0.,.08,t),g)+(n<-.5?.02*f*smoothstep(0.,.08,t):0.); }
        return mix(p,q,z); }
      vec3 buigR(vec3 v,float w){ vec3 a=uBuig.xyz*w; float c=cos(a.y),s=sin(a.y); v=vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x); c=cos(a.x); s=sin(a.x); v=vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z); c=cos(a.z); s=sin(a.z); return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z); }\n`;
  const buigbaar = (mat, u) => { const m = mat.clone(); m.onBeforeCompile = s => { haard(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + buigCode).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { float a=plooi(position,1.).x*1.4, c=cos(a), n=sin(a); objectNormal=vec3(objectNormal.x,c*objectNormal.y+n*objectNormal.z,c*objectNormal.z-n*objectNormal.y); }\n objectNormal=buigR(objectNormal,smoothstep(.84,1.26,position.y));')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float y=position.y, bo=exp(-pow((y-1.2)/.2,2.)), bu=exp(-pow((y-.97)/.19,2.))*smoothstep(-.05,.3,position.z), zo=1.-smoothstep(.08,.92,y); transformed.xz*=1.+uLijf.x*bo; transformed.y+=uLijf.y*bu; transformed.z+=uLijf.z*bu;
        float d=uLijf.w*zo, c=cos(d), s=sin(d); transformed.xz=vec2(c*transformed.x+s*transformed.z,c*transformed.z-s*transformed.x);
        if(y<.9){ 
#ifdef USE_COLOR
 transformed=plooi(transformed,uBuig.w>.5&&color.g>.5?-1.:0.);
#else
 transformed=plooi(transformed,0.);
#endif
 if(uBuig.w>.5){ float h=(1.-uBuig.w)*smoothstep(.1,.5,.9-y), c=cos(h), n=sin(h); vec3 q=transformed-vec3(0.,.86,0.); transformed=vec3(q.x,c*q.y-n*q.z+.86,n*q.y+c*q.z); } } transformed=buigR(transformed-vec3(0.,.9,0.),smoothstep(.84,1.26,y))+vec3(0.,.9,0.); transformed-=uHeup.xyz*zo*(1.-uHeup.w); }`); }; m.customProgramCacheKey = () => 'buigbaar'; return m; };
  const eA = new V3(), eB = new V3(), eC = new V3(), eD_ = new V3(), eE = new V3(), eF = new V3(), eG = new V3(), eH = new V3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), mA = new THREE.Matrix4(), eul = new THREE.Euler();
  const basisQ = (uit, x, y, z) => uit.setFromRotationMatrix(mA.makeBasis(x, y, z));
  // Hand: handpalm kijkt naar n, vingers wijzen naar f; de duim volgt daar vanzelf uit
  const handQ = (uit, q, n, f) => { eA.copy(f).normalize(); eB.copy(n).addScaledVector(eA, -n.dot(eA)).normalize(); eC.crossVectors(eB, eA).multiplyScalar(q); return basisQ(uit, eB.multiplyScalar(-q), eA.negate(), eC); };
  const houding = () => ({ p: new V3(), n: new V3(0, 0, 1), f: new V3(0, -1, 0), pool: new V3(), greep: 0, q: new THREE.Quaternion() });

  function skelet(p, L, M) {
    p.s = {}; p.L = L; p.M = M; p.Rb = new THREE.Quaternion(); p.inv = new THREE.Matrix4(); p.mat = new THREE.Matrix4(); p.draaiW = new THREE.Quaternion(); // mat en draaiW: van het lijf naar de wereld
    p.rokX = p.rokZ = 0; p.arm = [0, 1].map(() => ({ naam: '', t: 9, duur: .5, van: houding(), nu: houding(), vaart: new V3(), snel: null, th: 0, op: 0 })); p.voet = [0, 1].map(() => ({ p: new V3(), van: new V3(), naar: new V3(), ry: 0, van_: 0, naar_: 0, u: 1, duur: .3, op: 0 })); p.knip = 0; p.knipT = 2 + M.sx * 5; p.buigA = new V3(); p.nr = 0;
    const B = p.u.uBuig.value, F = p.u.uLijf.value, G = p.u.uHeup.value; B.w = M.rok ? 1 : 0;
    p.leun = [new V3(), new V3()]; p.leunF = new V3(0, 0, 1); p.draai = (v, w = 1) => v.applyQuaternion(w === 1 ? p.Rb : qC.setFromEuler(eul.set(B.x * w, B.y * w, B.z * w, 'ZXY')));
    p.star = v => { v.y -= KNIK; p.draai(v); v.y += KNIK; return v; }; // punt dat met de borst meebeweegt
    p.buig = v => { const y = v.y, z0 = v.z, bo = g1(y - 1.2, .2), bu = g1(y - .97, .19) * glad(-.05, .3, z0), zo = 1 - glad(.08, .92, y); v.x *= 1 + F.x * bo; v.z *= 1 + F.x * bo; v.y += F.y * bu; v.z += F.z * bu; v.y -= KNIK; p.draai(v, glad(.84, 1.26, y)); v.y += KNIK; v.x -= G.x * zo; v.y -= G.y * zo; v.z -= G.z * zo; return v; };
    // punt op het lijf met de normaal, zoals het lijf op dit moment staat
    p.raak = (a, y, op, uit, n) => { uit.set(...L(a, y, op)); eE.set(...L(a + .06, y, op)).sub(eF.set(...L(a - .06, y, op))); eF.set(...L(a, y + .03, op)).sub(eG.set(...L(a, y - .03, op))); n.crossVectors(eF, eE).normalize(); if (n.x * uit.x + n.z * uit.z < 0) n.negate(); p.draai(n, glad(.84, 1.26, y)); return p.buig(uit); };
    p.vrij = v => { eE.copy(v); eE.y -= KNIK; eE.applyQuaternion(qC.setFromEuler(eul.set(B.x, B.y, B.z, 'ZXY').clone()).slerp(qB.identity(), 1 - glad(.84, 1.26, v.y)).invert()); eE.y += KNIK; const y = klem(eE.y, M.laag, 1.4); const [x, , z] = L(Math.atan2(eE.x, eE.z / .84), y); return Math.hypot(eE.x, eE.z) - Math.hypot(x, z); };
  }
  // Arm: schouder, elleboog en pols uit het doel van de hand. De elleboog zoekt ruimte naast het lijf
  function zetArm(p, k, naam, duur, t, dt) {
    const A = p.arm[k], q = k ? 1 : -1, M = p.M, o = eersteArm[k]; if (A.naam !== naam) { const eerst = !A.naam; A.van.p.copy(A.nu.p); A.van.q.copy(A.nu.q); A.van.pool.copy(A.nu.pool); A.van.greep = A.nu.greep; A.naam = naam; A.t = eerst ? 9 : 0; A.duur = duur; if (A.snel) A.vaart.copy(A.snel); } A.t += dt; const vorig = eH.copy(A.nu.p);
    o.pool.set(q * .55, -.8, -.45); o.greep = 0; o.vast = false; HOUDING[naam](p, k, q, o, A.t, t); if (o.vast) o.q.copy(o.eigen); else handQ(o.q, q, o.n, o.f);
    const w = vloei(A.t / A.duur), wq = vloei((A.t - .05) / A.duur), N = A.nu, boog = Math.sin(w * Math.PI) * A.van.p.distanceTo(o.p); N.p.lerpVectors(A.van.p, o.p, w); eD_.set(N.p.x, 0, N.p.z + .05).normalize(); N.p.addScaledVector(eD_, boog * .16).addScaledVector(A.vaart, A.t * Math.exp(-A.t / .11)); if (dt > .001) (A.snel ||= new V3()).subVectors(N.p, vorig).divideScalar(dt).clampLength(0, 2.5); N.q.slerpQuaternions(A.van.q, o.q, wq); N.pool.lerpVectors(A.van.pool, o.pool, w); N.greep = meng(A.van.greep, o.greep, wq);
    // schouder komt mee omhoog en naar voren als de arm heft of reikt
    const S = eF, doel = N.p; p.star(S.set(q * M.sx, M.sy, 0)); A.op = veer(p, 'sch' + k, klem((doel.y - M.sy + .12) * .16, 0, .05), dt, 3); S.y += A.op + (p.schok || 0); S.x -= q * A.op * .4; const reik = klem(doel.z - .3, 0, .3) * .14; S.z += reik;
    const a1 = M.a1, a2 = M.a2, d = eA.subVectors(doel, S), l0 = d.length(), l = klem(l0, .17, (a1 + a2) * .997); d.divideScalar(l0 || 1); const c = (a1 * a1 + l * l - a2 * a2) / (2 * a1 * l), h = a1 * Math.sqrt(Math.max(0, 1 - c * c)); doel.copy(S).addScaledVector(d, l);
    const u = eB.copy(N.pool).addScaledVector(d, -N.pool.dot(d)).normalize(), v = eC.crossVectors(d, u), plek = (th, uit) => uit.copy(S).addScaledVector(d, a1 * c).addScaledVector(u, h * Math.cos(th)).addScaledVector(v, h * Math.sin(th)); let best = 0, ruim = -9;
    for (let i = 0; i < 9; i++) { const th = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .26, e = plek(th, eG), r = Math.min(p.vrij(e) - M.ra[1] * .9, p.vrij(eD_.lerpVectors(e, doel, .5)) - M.ra[2] * .8); if (r > -.004) { best = th; break; } if (r > ruim + .003) { ruim = r; best = th; } }
    A.th = veer(p, 'elb' + k, best, dt, 2.3); const e = plek(A.th, eG), op = eD_.subVectors(S, e).normalize(), on = eE.subVectors(doel, e).normalize(), z = eB.copy(on).addScaledVector(op, -on.dot(op)); if (z.lengthSq() < 1e-5) z.copy(N.pool).negate().addScaledVector(op, N.pool.dot(op)); z.normalize();
    const [boven, onder] = p.a[k]; boven.position.copy(S); basisQ(boven.quaternion, eC.crossVectors(op, z), op, z); onder.rotation.x = -Math.acos(klem(-on.dot(op), -1, 1));
    // pols: vingers buigen hooguit zover als een echte pols dat kan
    qA.multiplyQuaternions(boven.quaternion, onder.quaternion).invert().multiply(N.q); const f = eA.set(0, -1, 0).applyQuaternion(qA), max = 1.0, hoek = Math.acos(klem(-f.y, -1, 1)); if (hoek > max) { eC.crossVectors(f, eB.set(0, -1, 0)).normalize(); qA.premultiply(qB.setFromAxisAngle(eC, hoek - max)); } p.h[k].quaternion.copy(qA);
    const m = p.h[k].userData.mesh.morphTargetInfluences; m[0] = klem(-N.greep, 0, 1); m[2] = klem(N.greep - 1, 0, 1); m[1] = klem(N.greep, 0, 1) - m[2];
  }
  const eersteArm = [houding(), houding()].map(o => (o.eigen = new THREE.Quaternion(), o));
  // Been: heup, knie en enkel uit de plek van de voet, zodat de zool plat op de grond blijft staan
  function zetBeen(p, k, enkel, voetQ, breed = 0) {
    const q = k ? 1 : -1, M = p.M, l1 = .4, l2 = .38, S = eF.set(q * M.hx, .86, 0), d = eA.subVectors(enkel, S), l0 = d.length(), l = klem(l0, .2, .7795); d.divideScalar(l0); const c = (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), h = l1 * Math.sqrt(Math.max(0, 1 - c * c));
    const pool = eD_.set(q * (.16 + breed), 0, 1), u = eB.copy(pool).addScaledVector(d, -pool.dot(d)).normalize(), e = eG.copy(S).addScaledVector(d, l1 * c).addScaledVector(u, h), op = eD_.subVectors(S, e).normalize(), on = eE.copy(S).addScaledVector(d, l).sub(e).normalize(), z = eB.copy(on).addScaledVector(op, -on.dot(op)).negate(); if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(op, -op.z); z.normalize();
    const [boven, onder] = p.b[k]; basisQ(boven.quaternion, eC.crossVectors(op, z), op, z); onder.rotation.x = Math.acos(klem(-on.dot(op), -1, 1)); p.v[k].quaternion.multiplyQuaternions(boven.quaternion, onder.quaternion).invert().multiply(voetQ);
  }
  // Voeten staan stil tot ze echt moeten verzetten: dan één stap, om de beurt
  function zetVoeten(p, dt, { hoog = .055, duur = .34, land = null, dans = null } = {}) { // dans: die zet de voeten zelf, op de tel
    const a = p.anker, s = a.scale.x, ry = a.rotation.y, thuis = (k, uit) => { const q = k ? 1 : -1, x = q * p.M.stand * s, z = .015 * s; return uit.set(a.position.x + x * Math.cos(ry) + z * Math.sin(ry), a.position.y, a.position.z - x * Math.sin(ry) + z * Math.cos(ry)); };
    const vx = p.vx || 0, vz = p.vz || 0; let start = -1;
    if (dans) dans(); else if (p.voet[0].u >= 1 && p.voet[1].u >= 1) {
      let ver = 0, verst = 0; for (const k of [0, 1]) { const v = p.voet[k], d = thuis(k, eA).distanceTo(eB.set(v.p.x, a.position.y, v.p.z)) / s + Math.abs(Math.sin((ry - v.ry) / 2)) * .3; if (d > 2.5) { v.p.copy(eA); v.ry = ry; } else if (d > ver) { ver = d; verst = k; } }
      if (ver > .075) { start = verst; if (ver < .3 && Math.hypot(vx, vz) > .3) start = 1 - (p.laatst ?? 0); }
    }
    if (start >= 0) { const v = p.voet[start]; p.laatst = start; v.van.copy(v.p); thuis(start, v.naar); v.duur = duur; v.naar.x += vx * duur * .9; v.naar.z += vz * duur * .9; v.van_ = v.ry; v.naar_ = v.ry + Math.atan2(Math.sin(ry - v.ry), Math.cos(ry - v.ry)); v.u = 0; v.hoog = hoog * klem(v.van.distanceTo(v.naar) / s / .22, .45, 1); }
    let til = dans ? p.til : 0; for (const k of [0, 1]) {
      const v = p.voet[k], q = k ? 1 : -1; if (v.u < 1) { v.u = Math.min(1, v.u + dt / v.duur); const e = vloei(v.u); v.p.lerpVectors(v.van, v.naar, e); v.ry = meng(v.van_, v.naar_, e); v.op = Math.sin(v.u * Math.PI) ** .8 * v.hoog * (p.M.rok ? .4 : 1); v.kip = Math.sin(v.u * TAU) * .32 * v.hoog / .06 * (p.M.rok ? .3 : 1); if (v.u >= 1) { v.op = v.kip = 0; land?.(k); } else til += (k ? -1 : 1) * Math.sin(v.u * Math.PI); }
      v.p.y = a.position.y; eA.copy(v.p); eA.y += (.08 + v.op + Math.max(0, Math.sin(v.kip || 0)) * (dans ? .1 : 0)) * s; eA.applyMatrix4(p.inv); if (dans) { const S = eF.set(q * p.M.hx, .86, 0), l = S.distanceTo(eA), r = Math.min(.09, l - .776); if (r > 0) { eA.addScaledVector(S.sub(eA).normalize(), r); v.kip = Math.max(v.kip, Math.asin(Math.min(.8, r / .11))); } } /* te ver weg: de hiel komt los, de tenen blijven staan */ if (p.M.rok) { const zz = p.zetel ? p.zetel.z : 0, dz = eA.z + zz, r = Math.hypot(eA.x, dz / .84), m = dans && dz < 0 ? .27 : dans ? .2 + .05 * Math.abs(eA.x) / Math.max(r, .001) : .2; if (r > m) { eA.x *= m / r; eA.z = dz * m / r - zz; } } qC.setFromEuler(eul.set(klem(v.kip || 0, -.4, .5), v.ry + q * .2 - ry, 0, 'YXZ')); qA.copy(p.bekken.quaternion).invert().multiply(qC); zetBeen(p, k, eA.clone(), qA.clone(), p.spreid || 0);
    }
    p.til = til; // +1: rechtervoet los, gewicht op links
  }
  // Romp, hoofd en ogen: ogen eerst, dan het hoofd, daarna de schouders
  const qM = new THREE.Matrix4();
  function zetLijf(p, dt, w) { // w: { x, y, z, rz, ry, bx, bz, tw, hx, hz, blik, adem, buik, snel }
    const M = p.M, B = p.u.uBuig.value, F = p.u.uLijf.value, G = p.u.uHeup.value, b = p.bekken, vl = w.vlug || 1; // vlug: in de dans volgt het lijf strakker, het naijlen zit dan in de choreografie
    b.position.set(veer(p, 'x', w.x || 0, dt, (w.xh || 1) * vl), veer(p, 'y', w.y || 0, dt, w.yh || 3.2), veer(p, 'z', w.z || 0, dt, vl)); const zt = w.zit, hel = zt ? zt.rx : 0; b.rotation.set(hel, veer(p, 'ry', w.ry || 0, dt, 1.6 * vl), veer(p, 'rz', w.rz || 0, dt, (w.xh || 1.1) * vl), 'YXZ'); if (zt) { b.position.y += zt.y + .86 * (1 - Math.cos(hel)); b.position.z += zt.z - .86 * Math.sin(hel); } b.updateMatrix(); p.anker.updateWorldMatrix(true, false); p.wortel.updateMatrix(); mA.multiplyMatrices(p.anker.matrixWorld, p.wortel.matrix).multiply(b.matrix); p.inv.copy(mA).invert(); p.mat.copy(mA); p.draaiW.setFromRotationMatrix(qM.extractRotation(mA));
    B.w = M.rok ? 1 + hel : 0; G.set(M.rok ? b.position.x + p.rokX : 0, M.rok ? b.position.y : 0, M.rok ? b.position.z + p.rokZ : 0, zt ? zt.w : 0);
    let gier = 0, knik_ = 0; if (w.blik) { eA.copy(w.blik).applyMatrix4(p.inv); eA.y -= M.nek + .15; { const g = Math.atan2(eA.x, eA.z); gier = klem(g, -1.35, 1.35) * (1 - glad(1.7, 2.6, Math.abs(g))); } knik_ = klem(-Math.atan2(eA.y, Math.hypot(eA.x, eA.z)), -.8, .5); }
    B.y = veer(p, 'tw', (w.tw || 0) + gier * (w.volg ?? .3), dt, .95 * vl); B.x = veer(p, 'bx', w.bx || 0, dt, (w.bh || 1.5) * (1 + (vl - 1) * .5)); B.z = veer(p, 'bz', w.bz || 0, dt, 1.2 * vl); F.x = w.adem || 0; F.y = veer(p, 'buik', w.buik || 0, dt, 5.5, .35); F.z = F.y * .35; F.w = M.rok ? klem(-(p.s.zwier?.x || 0), -.5, .5) : 0;
    p.Rb.setFromEuler(eul.set(B.x, B.y, B.z, 'ZXY')); p.schok = veer(p, 'schok', w.schouder || 0, dt, 5, .5) + (w.adem || 0) * .35;
    const hy = veer(p, 'hy', klem(gier - B.y, -1.05, 1.05), dt, w.kh || 1.25), hx = veer(p, 'hx', klem(knik_ - B.x * .7, -.62, .5) + (w.hx || 0), dt, 2.1), hz = veer(p, 'hz', (w.hz || 0) - B.z * .6 - b.rotation.z * .6, dt, 1.3);
    p.star(p.kop.position.set(0, M.nek, M.nz)); p.kop.position.y += (p.schok || 0) * .3; p.kop.quaternion.copy(p.Rb).multiply(qA.setFromEuler(eul.set(hx, hy, hz, 'YXZ')));
    p.iris.position.x = klem(gier - B.y - hy, -.5, .5) * .0105; p.iris.position.y = klem(-(knik_ - B.x * .7 - hx), -.4, .4) * .007;
    if ((p.knipT -= dt) < 0) { p.nr++; p.knipT = 2.1 + ((p.nr * 7919) % 97) / 97 * 3.2; p.knip = 1; } p.knip = Math.max(0, p.knip - dt / .17); p.lid.rotation.x = Math.max(p.knip > 0 ? Math.sin(p.knip * Math.PI) ** .7 : 0, w.toe || 0) * .74;
  }
  // ---- armhoudingen: elke houding geeft plek van de pols, richting van handpalm (n) en vingers (f), kant van de elleboog en greep (-1 open, 1 vuist)
  const nN = new V3(), nP = new V3(), nQ = new V3();
  const ligt = (p, k, o, a, y, f, op = 0) => { const q = k ? 1 : -1, s = p.M.hand; p.raak(q * a, y, .004, o.p, nN); o.n.copy(nN).negate(); o.f.set(q * f[0], f[1], f[2]); p.draai(o.f); o.f.addScaledVector(nN, -o.f.dot(nN)).normalize(); o.p.addScaledVector(nN, .03 * s + op).addScaledVector(o.f, -.062 * s); }; // hand rust echt op het lijf
  const vrijheid = (p, k, o, x, y, z, n, f) => { const q = k ? 1 : -1, M = p.M; p.star(o.p.set(q * (M.sx + x), M.sy + y, z)); p.draai(o.n.set(q * n[0], n[1], n[2])); p.draai(o.f.set(q * f[0], f[1], f[2])); };
  const HOUDING = {
    hang(p, k, q, o, u, t) { const r = p.M.rok; vrijheid(p, k, o, r ? .1 : .135, r ? -.5 : -.535, r ? .05 : .075, [-1, 0, -.3], [r ? -.08 : -.1, -1, .16]); const s = veerSlinger(p, k); o.p.x += s; o.p.z += (p.praatNu || 0) * .02; o.f.x += s * 2; o.pool.set(q * .5, -.1, -1); },
    buik(p, k, q, o) { ligt(p, k, o, .5, k ? .995 : 1.05, [-1, -.28, 0]); o.pool.set(q * .9, -.75, -.3); },
    klop(p, k, q, o, u) { const w = u - .55, s = w > 0 && w < 1.5 ? Math.max(0, Math.sin(w / .5 * TAU - 1.2)) * .055 : 0; ligt(p, k, o, .5, 1.06, [-1, -.3, 0], s); o.pool.set(q * .9, -.75, -.3); },
    riem(p, k, q, o) { ligt(p, k, o, .8, 1.0, [-.55, -.85, .1], .012); o.greep = .22; o.pool.set(q, -.3, -.55); },
    heup(p, k, q, o) { ligt(p, k, o, 1.35, p.M.rok ? 1.02 : 1.03, [0, -.55, .85], .01); o.pool.set(q, .1, -.55); },
    zwaai(p, k, q, o, u, t) { // bovenarm opzij omhoog, onderarm recht, zwaaien vanuit elleboog en pols
      const m = p.M, w = u * TAU * 1.42 + (p.M.rok ? .8 : 0), sterk = glad(.25, .7, u) * (.72 + .28 * Math.sin(u * 1.15 + .6)) * (1 - .9 * demp(u % 4.6, 3.3, 3.55, 3.95, 4.3)), h = .2 + Math.sin(w) * .34 * sterk, l = m.a2;
      vrijheid(p, k, o, m.a1 * .86 + Math.sin(h) * l, -.05 + Math.sin(w * .5) * .008 + Math.cos(h) * l, .13 + .04, [0, .06, 1], [Math.sin(h + Math.sin(w - .75) * .3 * sterk), Math.cos(h), .08]); o.greep = -.8; o.pool.set(q * .7, -1, -.15); },
    welkom(p, k, q, o, u, t) { const s = (p.praatNu || 0) * .035, d = Math.sin(t * 1.9 + k * .7) * .014; vrijheid(p, k, o, .2 + d, -.31 + s + d, .37 + s * .5, [-.12, .86, .42], [.42, .16, .88]); o.greep = -.45; o.pool.set(q * .5, -1, -.35); },
    breed(p, k, q, o, u, t) { const s = (p.praatNu || 0) * .04, d = Math.sin(t * 1.7 + k) * .016; vrijheid(p, k, o, .36 + d, -.06 + s + d, .3, [-.35, .62, .7], [.62, .5, .55]); o.greep = -.7; o.pool.set(q * .5, -1, -.2); },
    lens(p, k, q, o, u, t) { const l = p.M.a2, h = .34 + Math.sin(kman.wuif) * .2; vrijheid(p, k, o, p.M.a1 * .9 + Math.sin(h) * l, .02 + Math.cos(h) * l, .2, [0, .02, 1], [Math.sin(h * .8), Math.cos(h * .8), .04]); o.greep = -1; o.pool.set(q * .8, -1, -.1); }, // wuiven naar de lens, arm opzij en de hand open
    duim(p, k, q, o, u, t) { const s = Math.sin(t * 2.1) * .008; vrijheid(p, k, o, .1, -.13 + s, .4, [-1, .04, .1], [-.12, .16, 1]); o.greep = 2; o.pool.set(q * .7, -1, -.2); }, // greep 2 = vuist met de duim omhoog
    hart(p, k, q, o) { ligt(p, k, o, .42, 1.17, [-1, .22, 0]); o.pool.set(q, -.7, -.2); },
    kraag(p, k, q, o, u) { const s = demp(u, .5, .8, 1.1, 1.5) * .025; ligt(p, k, o, .42, 1.26, [-.6, .8, 0], .035 + s); o.greep = .5; o.pool.set(q, -.8, -.2); },
    omhoog(p, k, q, o, u, t) { const d = Math.sin(t * 1.6) * .012; vrijheid(p, k, o, .17 + d, .3, .36, [-.55, .35, .5], [.2, .86, .48]); o.greep = -.5; o.pool.set(q * .8, -.8, -.1); },
    slee(p, k, q, o, u, t) { const s = (p.praatNu || 0) * .025; nP.copy(p.wijs).applyMatrix4(p.inv); nP.y = 1.2; nP.normalize(); nP.set(nP.x, .06, nP.z).normalize(); p.star(o.p.set(q * p.M.sx, p.M.sy - .06 + s, 0)); o.p.addScaledVector(nP, .5); o.f.copy(nP); o.n.set(-q * .5, .8, .2); o.greep = -.55; o.pool.set(q * .5, -1, 0); },
    wenk(p, k, q, o, u) { const s = Math.sin(Math.min(u, 2.2) * TAU * .95) * glad(.3, .6, u); vrijheid(p, k, o, .1 - .02 * s, -.18 + s * .035, .34 - s * .045, [-.2, .55, -.8], [-.1 - .08 * s, .9 + s * .1, .35 - s * .5]); o.greep = -.1 + s * .3; o.pool.set(q * .6, -1, -.3); },
    samen(p, k, q, o, u, t) { if (k) ligt(p, k, o, .1, .985, [-1, -.16, 0], .006); else ligt(p, k, o, .02, 1.0, [-1, -.3, 0], .038); o.greep = .16; o.pool.set(q, -.75, -.5); }, // rechterhand over de linker
    // kushandje: vingertoppen naar de lippen, dan handpalm open naar voren
    kus(p, k, q, o, u) { const w = glad(.95, 1.45, u), M = p.M; nP.set(q * .004, .1, .131).applyQuaternion(p.kop.quaternion).add(p.kop.position); nN.set(0, 0, 1).applyQuaternion(p.kop.quaternion); o.f.set(-q * .42, .9, -.02); o.n.set(-q * .15, 0, -1); o.p.copy(nP).addScaledVector(o.f.normalize(), -.118 * M.hand).addScaledVector(nN, .022);
      if (w > 0) { vrijheid(p, k, nK, .02 + w * .06, meng(.1, -.04, w), meng(.2, .4, w), [-.1, .92, .2], [.12, .3, .95]); o.p.lerp(nK.p, w); handQ(o.eigen, q, o.n, o.f); handQ(nK.q, q, nK.n, nK.f); o.eigen.slerp(nK.q, w); o.vast = true; } o.greep = -.5; o.pool.set(q * .8, -1, -.1); },
    sst(p, k, q, o) { nP.set(q * .012, .088, .142).applyQuaternion(p.kop.quaternion).add(p.kop.position); o.f.set(-q * .25, .97, .05).applyQuaternion(p.kop.quaternion).normalize(); o.n.set(-q * .7, 0, -.7).applyQuaternion(p.kop.quaternion); o.p.copy(nP).addScaledVector(o.f, -.115 * p.M.hand); o.greep = .1; o.pool.set(q * .8, -1, -.1); }, // vinger op de lippen
    mond(p, k, q, o) { const s = p.M.hand; nP.set(q * .082, .085, .13).applyQuaternion(p.kop.quaternion).add(p.kop.position); o.n.set(-q, 0, -.35).applyQuaternion(p.kop.quaternion).normalize(); o.f.set(q * .02, 1, .12).applyQuaternion(p.kop.quaternion).normalize(); o.p.copy(nP).addScaledVector(o.f, -.075 * s).addScaledVector(o.n, -.02 * s); o.greep = -.2; o.pool.set(q, -.8, -.2); }, // handen als een toeter
    wang(p, k, q, o) { const s = p.M.hand; nP.set(q * .104, .128, .055).applyQuaternion(p.kop.quaternion).add(p.kop.position); o.n.set(-q, 0, -.25).applyQuaternion(p.kop.quaternion); o.f.set(q * .04, 1, -.25).applyQuaternion(p.kop.quaternion).normalize(); o.p.copy(nP).addScaledVector(o.f, -.062 * s).addScaledVector(o.n, -.03 * s); o.greep = -.3; o.pool.set(q * .5, -1, .2); }, // verbaasd, beide handen op de wangen
    schouw(p, k, q, o) { const s = p.M.hand; nP.set(q * .03, .232, .172).applyQuaternion(p.kop.quaternion).add(p.kop.position); o.f.set(-q * .93, .3, .16).applyQuaternion(p.kop.quaternion).normalize(); o.n.set(0, -.85, -.35).applyQuaternion(p.kop.quaternion); o.p.copy(nP).addScaledVector(o.f, -.085 * s); o.greep = -.6; o.pool.set(q, -.6, .25); }, // hand boven de ogen
    hand(p, k, q, o) { const h = p.houvast[k], s = p.M.hand; o.p.copy(h.p).applyMatrix4(p.inv); mB.copy(p.inv); o.f.copy(h.f).transformDirection(mB); o.n.copy(h.n).transformDirection(mB); o.p.addScaledVector(o.f, -.052 * s).addScaledVector(o.n, -.021 * s); if (p.danst) o.p.addScaledVector(eA.set(0, -1, 0).applyQuaternion(qA.multiplyQuaternions(p.a[k][0].quaternion, p.a[k][1].quaternion)), .012); o.greep = .22; o.pool.set(q * .75, -1, -.35); }, // hand in hand met de ander
    rug(p, k, q, o, u, t) { HOUDING.hand(p, k, q, o, u, t); o.p.addScaledVector(o.n, -.012); o.greep = .12; o.pool.set(q, -.55, -.25); }, // op haar rug
    arm(p, k, q, o, u, t) { HOUDING.hand(p, k, q, o, u, t); o.greep = .3; o.pool.set(q * .8, -.9, -.2); }, // op zijn bovenarm
    klap(p, k, q, o) { const c = 1 - (p.klap || 0); vrijheid(p, k, o, -p.M.sx + .028 * p.M.hand + .15 * c, -.16 + .03 * c, .4 - .04 * c, [-1, 0, .12 * c], [-.05, .72, .66]); o.greep = -.7; o.pool.set(q * .9, -.8, -.25); },
    zwier(p, k, q, o, u, t) { const n = p.s.armz?.x || 0; vrijheid(p, k, o, .27 + n * .3, -.36 + Math.abs(n) * .2, .12, [-.45, -.7, -.3], [.7, -.45, .4]); o.greep = -.25; o.pool.set(q * .5, -.4, -1); }, // losse arm, zweeft na
    // zittend: hand op de armleuning, in de schoot, langs de baard, over de schort, en breien
    leun(p, k, q, o) { o.f.copy(p.leunF).setY(-.12).transformDirection(p.inv); o.n.set(0, -1, 0).transformDirection(p.inv); o.p.copy(p.leun[k]).applyMatrix4(p.inv).addScaledVector(o.f, -.066 * p.M.hand).addScaledVector(o.n, -.03 * p.M.hand); o.greep = .3; o.pool.set(q * .75, -.35, -.8); },
    schoot(p, k, q, o) { o.f.set(-q * .85, -.05, .4); o.n.set(0, -1, -.1); o.p.set(q * .075, k ? .975 : 1.012, k ? .17 : .175); o.greep = .15; o.pool.set(q, -.5, -.55); },
    schort(p, k, q, o, u) { const s = (.5 - .5 * Math.cos(Math.min(u, 3.6) / 1.2 * TAU)) * .13; o.f.set(-q * .12, -.12, 1); o.n.set(0, -1, -.1); o.p.set(q * .085, .978 - s * .16, .1 + s); o.greep = -.3; o.pool.set(q, -.45, -.5); },
    baard(p, k, q, o, u, t) { const c = (u * .42) % 1, s = c < .68 ? glad(0, .68, c) : 1 - glad(.7, 1, c), los = c < .68 ? 0 : Math.sin((c - .68) / .32 * Math.PI) * .025; nP.set(q * .012, meng(-.02, -.14, s), meng(.2, .185, s) + los).applyQuaternion(p.kop.quaternion).add(p.kop.position); o.n.set(0, .12, -1).applyQuaternion(p.kop.quaternion); o.f.set(-q * .72, .7, -.05).applyQuaternion(p.kop.quaternion).normalize(); o.p.copy(nP).addScaledVector(o.f, -.066 * p.M.hand).addScaledVector(o.n, -.026 * p.M.hand); o.greep = .25; o.pool.set(q * .8, -1, -.1); },
    brei(p, k, q, o, u, t) { const a = t * TAU * 1.25 + k * 2.2, s = glad(.5, .9, u) * (.6 + .4 * Math.sin(t * .7)); vrijheid(p, k, o, -.085 + Math.sin(a) * .008 * s, -.262 + Math.cos(a) * .011 * s, .268 + Math.sin(a * .5) * .006 * s, [-.75, -.55, .1], [-.45, .15, .88]); o.greep = .85; o.pool.set(q * .8, -.9, -.35); },
    teugel(p, k, q, o, u, t) { const T = p.teugel; vrijheid(p, k, o, -.035, -.15 + T.y[k], .45 + T.z[k], [-.86, -.46, 0], [-.3, -.06, .95]); o.greep = 1; o.pool.set(q * .55, -1, -.35); }
  };
  const nK = houding(), mB = new THREE.Matrix4();
  const veerSlinger = (p, k) => { const s = p.s.slinger; return s ? klem((s.x - p.bekken.position.x) * .7, -.05, .05) : 0; };
  const pop = vrouw => {
    const M = vrouw ? { nek: 1.405, nz: .004, sx: .165, sy: 1.312, a1: .285, a2: .255, hx: .075, stand: .085, ra: [.075, .053, .047], top: 1.82, hand: .92, laag: .1, rok: true } : { nek: 1.475, nz: .012, sx: .285, sy: 1.335, a1: .3, a2: .274, hx: .125, stand: .145, ra: [.094, .078, .066], top: 2.02, hand: 1.24, laag: .56, rok: false };
    const p = { a: [], b: [], h: [], v: [], lip: null, top: M.top, anker: new THREE.Group(), wortel: new THREE.Group(), bekken: new THREE.Group(), u: { uBuig: { value: new THREE.Vector4() }, uLijf: { value: new THREE.Vector4() }, uHeup: { value: new THREE.Vector4() } } }, stof = buigbaar(fluweel, p.u), leer = buigbaar(hoofdMat, p.u), deel = (ouder, x, y, z, fn, mat = fluweel) => { const o = new THREE.Group(), w = new Bouw(); fn(w); w.klaar(o, true, mat); o.traverse(m => { m.castShadow = false; }); o.position.set(x, y, z); ouder.add(o); return o; };
    p.anker.add(p.wortel); p.wortel.add(p.bekken);
    const L = vrouw
      ? lijf([[.4, .07], [.372, .2], [.318, .42], [.255, .64], [.196, .84], [.146, 1.0], [.153, 1.08], [.18, 1.19], [.182, 1.28], [.158, 1.35], [.062, 1.42]], .8, y => .028 * g1(y - 1.2, .07), (a, y) => Math.sin(a * 9 + 1) * .055 * klem((.95 - y) / .9, 0, 1) ** 1.2)
      : lijf([[.318, .55], [.312, .66], [.318, .8], [.33, .93], [.324, 1.04], [.306, 1.16], [.298, 1.26], [.286, 1.34], [.215, 1.415], [.085, 1.49]], .84, y => .135 * g1(y - .96, .23), (a, y) => Math.sin(a * 8 + .6) * .035 * klem((.86 - y) / .3, 0, 1));
    p.romp = deel(p.bekken, 0, 0, 0, w => {
      const y0 = vrouw ? .07 : .55, y1 = vrouw ? 1.42 : 1.49;
      vlak(w, (u, v) => L((u - .5) * TAU, meng(y0, y1, v)), vrouw ? 46 : 38, 18, (u, v) => kA.set(ROOD_).multiplyScalar(.9 + .1 * Math.sin(u * TAU * 8)), true); vlak(w, (u, v) => { const q = L((u - .5) * TAU, y0 + .01, -.01); return [q[0] * v, y0 + .03 * (1 - v), q[2] * v]; }, 24, 1, DIEP_);
      if (vrouw) {
        bontRand(w, L, .105, .042, .012, 68); band(w, L, .985, 1.055, .008, '#f7f3ec');
        // schort met kanten rand
        const S = (u, v) => { const a = (u - .5) * 1.28 * (1 - .12 * (1 - v)), y = meng(.26 + .05 * Math.abs(u - .5) ** 2 * 4, 1.0, v); return L(a, y, .012 + .008 * Math.sin(u * 22) * (1 - v)); }; vlak(w, S, 26, 16, (u, v) => kA.set('#fbf8f2').multiplyScalar(.95 + .05 * Math.cos(u * 22)));
        const rand = [...Array.from({ length: 13 }, (_, i) => S(0, 1 - i / 13)), ...Array.from({ length: 19 }, (_, i) => S(i / 18, 0)), ...Array.from({ length: 13 }, (_, i) => S(1, (i + 1) / 13))]; rand.forEach((q, i) => { w.geo(new THREE.SphereGeometry(.0165, 5, 4), '#ffffff', q[0], q[1] - .003, q[2] + .004, { schaal: [1, 1, .5] }); });
        vlak(w, (u, v) => L((u - .5) * (1.0 - v * .18), meng(1.05, 1.27, v), .011), 14, 8, '#fbf8f2'); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const q = L(s * .5 * (1 - i / 9 * .18), 1.055 + i / 8 * .215, .013); w.geo(new THREE.SphereGeometry(.013, 5, 4), '#ffffff', ...q, { schaal: [1, 1, .6] }); }
        for (const s of [-1, 1]) { slang(w, [[0, 1.02, -.125], [s * .07, 1.06, -.15], [s * .11, 1.02, -.145], [s * .05, .99, -.14], [0, 1.02, -.13]], .016, '#f7f3ec', { n: 14, m: 6, plat: 1.6 }); slang(w, [[s * .01, 1.01, -.135], [s * .045, .86, -.185], [s * .06, .7, -.225]], .017, '#f7f3ec', { n: 10, m: 6, plat: 1.8 }); }
        // bontkraag met hulstbroche
        slang(w, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * .118, 1.352 - .028 * Math.cos(a), Math.cos(a) * .098 + .006]; }), .043, BONT_, { n: 56, m: 9, wol: .13, dicht: true }); slang(w, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [Math.sin(a) * .08, 1.402 - .015 * Math.cos(a), Math.cos(a) * .074]; }), .032, BONT_, { n: 44, m: 8, wol: .13, dicht: true });
        for (const s of [-1, 1]) w.geo(new THREE.OctahedronGeometry(.027), '#1f6b3f', s * .026, 1.317, .149, { rz: s * .5, schaal: [1.35, .6, .35] }); for (const [x, y] of [[-.007, 1.313], [.008, 1.316], [0, 1.326]]) w.geo(new THREE.SphereGeometry(.0085, 8, 6), '#e02338', x, y, .158);
      } else {
        bontRand(w, L, .575, .05, .008, 62);
        for (const [a, c] of [[1.4, 1.04], [.885, .6]]) slang(w, Array.from({ length: 9 }, (_, i) => L(.0, meng(a, c, i / 8), .012)), .043, BONT_, { n: 26, m: 8, wol: .14 });
        slang(w, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * .135, 1.44 - .035 * Math.cos(a), Math.cos(a) * .112 + .012]; }), .056, BONT_, { n: 58, m: 9, wol: .13, dicht: true });
      }
    }, stof);
    if (!vrouw) p.riem = deel(p.romp, 0, 0, 0, w => {
        band(w, L, .905, 1.0, .013, ZWART_, 44); const [, , z] = L(0, .952, .016); // riem met gesp
        for (const s of [-1, 1]) { w.geo(new RoundedBoxGeometry(.026, .135, .024, 1, .009), '#dca83c', s * .068, .952, z - .006, { rx: -.02, ry: s * .16 }); w.geo(new RoundedBoxGeometry(.15, .025, .024, 1, .009), '#dca83c', 0, .952 + s * .056, z + .002); } w.geo(new THREE.CapsuleGeometry(.0085, .062, 3, 7), '#f0c65c', .034, .952, z + .006, { rz: Math.PI / 2 });
        for (const s of [-1, 1]) { const [x1, y1, z1] = L(s * .75, .925, .02); w.geo(new RoundedBoxGeometry(.03, .12, .022, 1, .007), ZWART_, x1, .952, z1, { ry: s * .75 }); }
    }, leer);
    p.kop = deel(p.bekken, 0, M.nek, M.nz, w => {
      gezicht(w, !vrouw);
      if (vrouw) {
        // opgestoken wit haar: scheiding, golven naar achter, knot en losse lokjes
        w.geo(new THREE.SphereGeometry(.119, 22, 14, 0, TAU, 0, 1.75), '#dedad2', 0, .186, -.018, { rx: -.42, schaal: [.95, 1.03, 1.03] });
        for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const t = i / 7, h = .12 + t * 1.5; slang(w, [[s * (.003 + Math.sin(h) * .092), .186 + Math.cos(h) * .088, .109 * (1 - t * .45)], [s * (.012 + Math.sin(h) * .104), .19 + Math.cos(h) * .128, .058 * (1 - t * .3)], [s * (.02 + Math.sin(h) * .107), .19 + Math.cos(h) * .13, .015], [s * (.012 + Math.sin(h) * .088), .2 + Math.cos(h) * .108, -.07], [s * .018 * (1 + t), .235 - t * .03, -.125]], spits(.0215, .35, .5), i % 2 ? '#f3f0ea' : '#e8e4dc', { n: 9, m: 8, groef: .14, donker: .84 }); }
        for (let i = 0; i < 3; i++) slang(w, Array.from({ length: 14 }, (_, j) => { const a = j / 14 * TAU + i, r = .045 - i * .012; return [Math.cos(a) * r, .262 + Math.sin(a) * r, -.128 - i * .014 - Math.sin(a) * .012]; }), .024 - i * .002, i % 2 ? '#e8e4dc' : '#f5f2ec', { n: 20, m: 8, groef: .16, dicht: true, draai: TAU * 2 }); w.geo(new THREE.SphereGeometry(.03, 10, 8), '#ece8e0', 0, .262, -.155);
        for (const s of [-1, 1]) { slang(w, [[s * .088, .232, .058], [s * .104, .195, .056], [s * .1, .155, .05], [s * .106, .128, .046], [s * .098, .11, .05]], spits(.0068, .2, .2), '#f3f0ea', { n: 12, m: 6, groef: .12 }); slang(w, [[s * .03, .2, -.12], [s * .04, .15, -.1], [s * .032, .1, -.085]], spits(.005, .2, .2), '#e8e4dc', { n: 8, m: 5 }); }
        for (const [x, r] of [[.0, .4], [.03, -.5]]) w.geo(new THREE.OctahedronGeometry(.024), '#1f6b3f', .062 + x, .292 - Math.abs(x) * .5, -.052, { rz: r - .5, schaal: [1.4, .6, .4] }); for (const [x, y] of [[.07, .3], [.082, .29], [.075, .286]]) w.geo(new THREE.SphereGeometry(.0088, 8, 6), '#e02338', x, y, -.04);
        slang(w, [[-.0285, .1145, .1035], [-.014, .1115, .1165], [-.004, .1135, .121], [0, .1125, .1212], [.004, .1135, .121], [.014, .1115, .1165], [.0285, .1145, .1035]], u => .0034 * Math.sin(meng(.25, Math.PI - .25, u)) + .0006, '#b8434a', { n: 16, m: 6 });
      } else {
        // haar opzij, snor, bontrand en slappe muts met pompon
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const h = 1.25 + i * .33; slang(w, [[s * Math.sin(h) * .102, .255, Math.cos(h) * .108 - .008], [s * Math.sin(h) * .124, .16, Math.cos(h) * .122 - .004], [s * Math.sin(h + .1) * .122, .09, Math.cos(h) * .122 - .008], [s * Math.sin(h) * .132, .045, Math.cos(h) * .132 - .014]], spits(.0275, .3, .15), i % 2 ? WITHAAR : '#e6e3dd', { n: 8, m: 8, groef: .15 }); }
        for (const s of [-1, 1]) { slang(w, [[s * .001, .1245, .1295], [s * .027, .1215, .141], [s * .06, .104, .129], [s * .092, .097, .101], [s * .113, .112, .083]], spits(.0215, .35, .12), '#ffffff', { n: 18, m: 9, groef: .13, donker: .86, plat: .8 }); slang(w, [[s * .008, .1215, .1295], [s * .034, .11, .1355], [s * .06, .091, .1235], [s * .08, .08, .11]], spits(.0155, .3, .12), '#efece6', { n: 14, m: 8, groef: .14, plat: .8 }); }
        slang(w, [[0, .25, -.022], [0, .295, -.028], [.006, .342, -.036], [.045, .4, -.045], [.112, .412, -.044], [.168, .358, -.03], [.19, .288, -.01]], u => meng(.127, .021, glad(0, 1, u ** .82)) * (1 + .045 * Math.sin(u * 26)) + .008 * g1(u - .52, .1), ROOD_, { n: 22, m: 14, groef: .012, donker: .94 });
        slang(w, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * .115, 0.266 + Math.cos(a) * .008, Math.cos(a) * .12 - .016]; }), .03, BONT_, { n: 60, m: 9, wol: .13, dicht: true });
        vlak(w, (u, v) => { const a = u * TAU, e = (v - .5) * Math.PI, r = .046 * (1 + .1 * ruis3(Math.sin(a) * .3, v, Math.cos(a) * .3)); return [.196 + Math.cos(e) * Math.sin(a) * r, .256 + Math.sin(e) * r, 0 + Math.cos(e) * Math.cos(a) * r]; }, 18, 12, BONT_, true);
      }
    }, hoofdMat);
    { const my = .175, man = !vrouw, ey = my + .0095, ez = .0815; // iris en oogleden los, om te kijken en te knipperen
      p.iris = deel(p.kop, 0, 0, 0, b => { for (const q of [-1, 1]) { const ex = q * .0405; b.geo(new THREE.SphereGeometry(.0108, 10, 8), man ? '#4f7fae' : '#5a7f63', ex, ey, ez + .0132, { schaal: [1, 1, .62] }); b.geo(new THREE.SphereGeometry(.0056, 8, 6), '#15110f', ex, ey, ez + .0172, { schaal: [1, 1, .5] }); b.geo(new THREE.SphereGeometry(.0021, 5, 4), '#ffffff', ex + .0032, ey + .0036, ez + .0192); } }, hoofdMat);
      p.lid = deel(p.kop, 0, ey, ez, b => { for (const q of [-1, 1]) b.geo(new THREE.SphereGeometry(.0206, 12, 6, 0, TAU, 0, 1.0), '#e3a98a', q * .0405, .0004, 0, { rx: .16 }); }, hoofdMat); }
    p.mond = deel(p.kop, 0, vrouw ? .1105 : .1035, vrouw ? .1185 : .1275, w => mondVorm(w, vrouw ? .0235 : .026, vrouw ? .027 : .034, vrouw ? .0125 : .008), hoofdMat);
    if (vrouw) p.lip = deel(p.kop, 0, 0, 0, w => slang(w, [[-.0275, .1135, .104], [-.014, .1065, .1165], [0, .1045, .1205], [.014, .1065, .1165], [.0275, .1135, .104]], u => .0042 * Math.sin(meng(.25, Math.PI - .25, u)) + .0006, '#c4535a', { n: 14, m: 6 }), hoofdMat);
    else p.baard = deel(p.kop, 0, 0, 0, w => { // volle golvende baard in lagen, sluit aan op de bakkebaarden
      vlak(w, (u, v) => { const a = (u - .5) * 3.3, e = (v - .5) * Math.PI, c = Math.cos(e), pad = .072 * g1(a, .42) * g1(e - .95, .5); return [Math.sin(a) * .112 * (1 - .12 * v) * (.55 + .45 * c) , -.005 + Math.sin(e) * .118 + (v > .5 ? .055 * (1 - Math.cos(a)) * (v - .5) * 2 : 0) - pad * .55, .012 + Math.cos(a) * (.098 + .03 * c) * (.45 + .55 * c)]; }, 26, 14, '#dcd8d1');
      slang(w, [[-.022, .08, .124], [0, .0755, .1305], [.022, .08, .124]], u => .0062 * Math.sin(meng(.3, Math.PI - .3, u)), '#c9685f', { n: 8, m: 6 });
      const lok = (a, y0, y1, r, s, k, ver) => { const R = (y, q) => { const d = .122 + ver + q * .02; return [Math.sin(a) * d * .98, y, Math.cos(a) * d * 1.02 + .006]; }, g = Math.sin(a * 5 + s) * .012, P = [[...R(y0, -.6)], [...R(meng(y0, y1, .35), .55)], [...R(meng(y0, y1, .7), .5)], [...R(y1, -.1)]]; P[1][0] += g; P[2][0] = P[2][0] * .82 - g * 1.3; P[3][0] = P[3][0] * .6 + g * 1.4; P[3][2] += .008; slang(w, P, u => u < .5 ? r * meng(.72, 1, Math.sin(u * Math.PI)) : r * (1 - .93 * ((u - .5) * 2) ** 1.7), k, { n: 9, m: 8, groef: .12, donker: .87, draai: 3 + s }); };
      for (let i = 0; i < 9; i++) { const a = (i - 4) * .2, k = 1 - Math.abs(i - 4) / 5; lok(a, .035, -.115 - k * .14, .034, i, i % 2 ? '#e9e6e0' : '#f3f1ec', .012); }
      for (let i = 0; i < 10; i++) { const a = (i - 4.5) * .245, k = 1 - Math.abs(i - 4.5) / 5.5; lok(a, .078 + (1 - k) * .055, -.05 - k * .105, .031, i * 1.7, i % 2 ? '#fbfaf7' : '#eeebe5', .018); }
      for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .34, k = 1 - Math.abs(i - 3.5) / 4.5; lok(a, .082 + (1 - k) * .09, -.012 - k * .035, .0245, i * 2.3, '#ffffff', .018); }
    }, hoofdMat);
    const taps = (w, r1, r2, l, k) => { vlak(w, (u, v) => { const a = u * TAU, y = -l * v, r = meng(r1, r2, v) * (1 + .035 * Math.sin(v * 17 + Math.sin(a) * 2) * Math.sin(v * Math.PI)); return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 13, 5, k, true, true); w.geo(new THREE.SphereGeometry(r1, 13, 6), k); w.geo(new THREE.SphereGeometry(r2 * 1.01, 11, 5), k, 0, -l, 0); };
    for (const k of [0, 1]) {
      const q = k ? 1 : -1, [r1, r2, r3] = M.ra, s = vrouw ? .8 : 1.12;
      p.a.push([deel(p.bekken, q * M.sx, M.sy, 0, w => { taps(w, r1, r2, M.a1, ROOD_); })]);
      p.a[k].push(deel(p.a[k][0], 0, -M.a1, 0, w => { taps(w, r2, r3, M.a2 - .045, ROOD_); slang(w, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [Math.sin(a) * r3 * .86, -M.a2 + .045, Math.cos(a) * r3 * .86]; }), vrouw ? .025 : .034, BONT_, { n: 28, m: 7, wol: .13, dicht: true }); }));
      p.h.push(handen(p.a[k][1], [0, -M.a2 + .012, 0], handMat, (w, c, d) => hand(w, vrouw ? HUID_ : '#f3f0ea', q, M.hand, c, d)));
      p.b.push([deel(p.bekken, q * M.hx, .86, 0, w => { taps(w, vrouw ? .006 : .108, vrouw ? .006 : .082, .4, ROOD_); /* haar bovenbenen blijven altijd onder de rok: dun, zodat ze er bij het zitten niet doorheen steken */ })]);
      p.b[k].push(deel(p.b[k][0], 0, -.4, 0, w => { taps(w, vrouw ? .006 : .082, .06 * s, .2, vrouw ? '#efe9e1' : ROOD_); if (!vrouw) slang(w, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [Math.sin(a) * .08, -.13, Math.cos(a) * .08 - .004]; }), .032, BONT_, { n: 28, m: 7, wol: .13, dicht: true }); w.cil(.074 * s, .064 * s, .25, 0, -.38, -.004, ZWART_, 16); w.geo(new THREE.SphereGeometry(.064 * s, 14, 8), ZWART_, 0, -.38, -.004); }));
      p.v.push(deel(p.b[k][1], 0, -.38, 0, w => { // voet scharniert aan de enkel
        w.geo(new THREE.SphereGeometry(.07 * s, 14, 8), ZWART_, 0, -.02, .075 * s, { schaal: [.84, .62, 1.62] }); w.geo(new THREE.SphereGeometry(.062 * s, 14, 8), ZWART_, 0, -.022, -.012, { schaal: [.88, .78, 1] }); w.geo(new RoundedBoxGeometry(.112 * s, .024, .27 * s, 1, .011), '#0f0d11', 0, -.068, .052 * s); }, hoofdMat));
    }
    skelet(p, L, M); p.houvast = [0, 1].map(() => ({ p: new V3(), n: new V3(), f: new V3() })); p.wijs = new V3(); p.teugel = { y: [0, 0], z: [0, 0] };
    scene.add(p.anker); return p;
  };
  Object.assign(paar, { zetArm, zetVoeten, zetLijf, zetBeen, veer });
  paar.man = pop(false); paar.vrouw = pop(true); paar.rijder = pop(false); paar.rijder.riem.visible = false; // de rijder zit in de slee, met een deken over zijn schoot
  { // breiwerk van de kerstvrouw: twee naalden met een gestreepte sjaal en een bolletje wol
    const B = maakBreiwerk({ THREE, breisel: maakBreisel(THREE) }); paar.brei = B.groep; paar.zetLap = B.zet; paar.brei.visible = false; paar.vrouw.bekken.add(paar.brei);
  }
}
Object.assign(paar, { actie: 'rust', t0: 0, reus: PAARMAAT, zit: null, dansT: 0, praat: 0, spreekt: 0, praatV: 0, spreektV: 0 });
// Er is maar een kerstman: in zijn slee of op het podium. Hij staat er al voor de plek in beeld komt: hij wisselt enkel als geen van beide te zien is.
// Kan dat niet omdat ze samen in beeld zijn en je naar hem toe gaat, dan gebeurt het tijdens een korte beeldwissel. Hij verschijnt dus nooit zomaar uit het niets
const opScherm = (x, y, z) => { kW.set(x, y, z).project(camera); return kW.z < 1 && Math.abs(kW.x) < 1.12 && Math.abs(kW.y) < 1.12; }, kW = new V3(); paar.waar = 'slee';
const pxA = new V3(), pxR = new V3(), pxCam = new THREE.PerspectiveCamera(), PLEKKEN = ['podium', 'slee'];
function pxVan(plek, cam) { // hoe groot hij daar op het scherm zou staan, in punten; 0 = buiten beeld
  if (plek === 'slee') { if (slee.wasUit) return 0; pxA.copy(slee.position).setY(slee.position.y + .5); } else pxA.set(PODIUM.x, PODIUM.y, PODIUM.z); // het hele podium: hij kan ook in zijn zetel zitten
  pxR.setFromMatrixColumn(cam.matrixWorld, 0); let l = 9, r = -9, o = 9, b = -9; const B = plek === 'slee' ? 1 : 2.9; for (const x of [-B, B]) for (const y of [0, 2.6]) { kW.copy(pxA).addScaledVector(pxR, x); kW.y += y; kW.project(cam); if (kW.z > 1) return 0; l = Math.min(l, kW.x); r = Math.max(r, kW.x); o = Math.min(o, kW.y); b = Math.max(b, kW.y); }
  const px = (b - o) / 2 * scherm.h; return r < -1 || l > 1 || b < -1 || o > 1 || px < 10 ? 0 : px;
}
function pxBij(d, p) { pxCam.fov = camera.fov; pxCam.aspect = camera.aspect; pxCam.near = .3; pxCam.far = 400; pxCam.position.copy(p); pxCam.lookAt(d); pxCam.updateProjectionMatrix(); pxCam.updateMatrixWorld(); return { podium: pxVan('podium', pxCam), slee: pxVan('slee', pxCam) }; }
function vluchtBlind(w, wil) { // is er op weg naar het nieuwe uitzicht een moment waarop hij ongezien kan wisselen
  const V = vlucht, [d, p] = standpunt(zicht); V.sleutel = w + wil; V.blind = false; let vrij = 0;
  for (let i = Math.ceil(V.t * 40); i <= 40; i++) { const u = glad(0, 1, i / 40), q = pxBij(kD_.lerpVectors(V.d0, d, u), kP_.lerpVectors(V.p0, p, u).setY(kP_.y + Math.sin(u * Math.PI) * V.p0.distanceTo(p) * .12)); vrij = q[w] || q[wil] ? 0 : vrij + 1; if (vrij > 1) return V.blind = true; } return false; // lang genoeg vrij, zodat het moment zeker valt
}
const kD_ = new V3(), kP_ = new V3();
function waarHeen(nu) { // [plek, dringend]: waar moet hij zijn, en mag het niet meer wachten tot niemand kijkt
  const w = paar.waar, ander = w === 'podium' ? 'slee' : 'podium', onderweg = vlucht && !loop.aan && !kaart.aan, haast = wil => [wil, wil !== w && (!onderweg || nu[wil] > 0 && (!nu[w] || !(vlucht.sleutel === w + wil ? vlucht.blind : vluchtBlind(w, wil))))]; // onderweg pas als de nieuwe plek echt in beeld is, en liefst ongezien
  if (kshow.aan) return haast(kshow.t < PASSAGE.stap ? 'podium' : 'slee'); if (slee.t >= 0) return haast('slee'); // na zijn passage is hij weg, tot hij na de show komt landen
  if (zicht === 'kman' || zicht === 'kerstman' || paar.actie !== 'rust' || /^(samen|dans|cadeau|verhaal|foto|brief)/.test(voor.naam || '')) return haast('podium'); if (zicht === 'slee') return haast('slee');
  if (onderweg) { if (vlucht.eind === undefined) { const e = pxBij(...standpunt(zicht)); vlucht.eind = e.podium && !e.slee ? 'podium' : e.slee && !e.podium ? 'slee' : w; } return haast(vlucht.eind); }
  if (loop.aan) { // rondgang: de volgende halte in de richting waarin je veegt
    const d = loop.doel - loop.u; if (Math.abs(d) > .002) loop.richt = Math.sign(d); const u = ((loop.u % RONDE) + RONDE) % RONDE, [hS, hP, om] = ROUTE.haltes, terug = loop.richt < 0, wil = terug ? u > hS && u < hP || u < hS || u > RONDE - 2.6 && nu.slee > 0 ? 'slee' : u >= hP ? 'podium' : w : u < hS || u > om ? 'slee' : 'podium', doel = wil === 'slee' ? hS : hP;
    let weg = Math.abs(doel - u); weg = Math.min(weg, RONDE - weg); return [wil, nu[wil] > 0 && weg < 1.6, Math.max(nu.podium, nu.slee) < scherm.h * (u < 1.2 ? .115 : .05)]; // heel ver weg, amper een stipje: dan merkt niemand de wissel
  }
  if (kaart.aan) { // vrij: de plek waar je naartoe zoomt of schuift
    const a = Math.hypot(kaart.d.x - PODIUM.x, kaart.d.z - PODIUM.z), b = Math.hypot(kaart.d.x - slee.position.x, kaart.d.z - slee.position.z), wil = a < b ? 'podium' : 'slee'; return kaart.ver < 62 ? [wil, Math.min(a, b) < 24 && nu[wil] > 0, Math.max(nu.podium, nu.slee) < scherm.h * .09] : [w, false];
  }
  if (zicht === 'dorp' && !paar.naFeest) return ['slee', false, Math.max(nu.podium, nu.slee) < scherm.h * .12]; // in het overzicht staat de slee het dichtst bij: wie ernaartoe gaat, vindt hem daar al
  return [nu[ander] && !nu[w] ? ander : w, false];
}
// Beeldwissel zoals in een film: het beeld dooft even uit, intussen staat iedereen al op zijn plaats, en het beeld komt weer op
const overgang = { t: -1, doe: null, el: Object.assign(document.createElement('i'), { id: 'overgang' }) }; overgang.el.hidden = true; document.body.append(overgang.el);
function startOvergang(doe, zwart) { const O = overgang; if (O.t >= 0 && O.doe) return; O.doe = doe; O.t = zwart ? .24 : 0; O.el.hidden = false; O.el.style.opacity = zwart ? 1 : 0; if (zwart) { O.doe = null; doe(); } }
function zetOvergang(dt) {
  const O = overgang; if (O.t < 0) return; O.t += Math.min(dt, .05); if (O.doe && O.t >= .24) { const f = O.doe; O.doe = null; f(); O.t = .24; }
  O.el.style.opacity = O.t < .24 ? glad(0, .24, O.t) : 1 - glad(.3, .85, O.t); if (O.t > .85) { O.t = -1; O.el.hidden = true; }
}
const toonHem = () => { const s = paar.waar === 'slee'; paar.man.anker.visible = !s; paar.rijder.anker.visible = slee.deken.visible = s || !!slee.film; };
function plaats(waar) { // zet hem meteen in de juiste houding, nog voor dit beeld getekend wordt
  paar.waar = waar; toonHem(); if (!gestart) return;
  if (waar === 'slee') zetRijder(1 / 120); else { paar.ongezien = true; zetPaar(uTijd.value, 1 / 120); } zetTeugels();
}
function sleeThuis() { // hij moet op het podium zijn terwijl de slee nog vliegt: ze staat meteen weer op haar plek
  slee.schuil = false; slee.wacht = 0; slee.t = -1; slee.l = 0; slee.tijd = 0; baan = VLUCHT; zetSlee(1 / 120);
}
function zetWaar(dt) { // na de camera, vlak voor het tekenen
  zetOvergang(dt); const thuis = !kshow.aan && (zicht === 'kerstman' || zicht === 'kman'), daar = wil => () => { if (thuis && (slee.t >= 0 || slee.schuil)) sleeThuis(); if (paar.waar !== wil) plaats(wil); if (vlucht) { if (zicht === 'kman') zetKcam(0, true); gaNaar(zicht, true); } };
  if (thuis && (slee.t >= 0 || slee.schuil) && overgang.t < 0) startOvergang(daar('podium'));
  toonHem(); camera.updateMatrixWorld(); const nu = { podium: pxVan('podium', camera), slee: pxVan('slee', camera) }, oud = paar.px || nu, sprong = (paar.cam ||= camera.position.clone()).distanceTo(camera.position) > 5; paar.cam.copy(camera.position); paar.px = nu;
  const [wil, nood, klein] = waarHeen(nu), w = paar.waar; if (wil === w || overgang.doe) return;
  if (kshow.aan || sprong && !loop.aan && !kaart.aan && !nu[w] || !nu[w] && !oud[wil] || !nu[w] && !nu[wil] || klein) plaats(wil); else if (nood) startOvergang(daar(wil));
}
// Gebaren bij de ingesproken zinnen: [vanaf seconde, rechterarm, linkerarm]. Bij haar tellen de seconden vanaf haar eigen zin
const GEBAAR = {
  man: { samen1: [[0, 'buik', 'buik'], [2.01, 'welkom', 'welkom']], samen2: [[0, 'buik', 'buik'], [1.21, 'hart', 'welkom']], samen3: [[0, 'buik', 'buik'], [1.27, 'slee', 'riem'], [2.77, 'welkom', 'welkom']], samen4: [[0, 'buik', 'buik'], [1.3, 'hart', 'buik'], [2.16, 'welkom', 'welkom']],
    cadeau: [[0, 'buik', 'buik'], [1.51, 'breed', 'welkom']], lucht: [[0, 'omhoog', 'riem'], [2.2, 'omhoog', 'welkom']], dans: [[0, 'welkom', 'welkom']] },
  vrouw: { samen1: [[0, 'welkom', 'samen']], samen2: [[0, 'hart', 'samen']], samen3: [[0, 'kraag', 'kraag']], samen4: [[0, 'wenk', 'samen']], vrouw1: [[0, 'kus', 'samen']], vrouw2: [[0, 'welkom', 'welkom']], vrouw3: [[0, 'kraag', 'kraag']] },
  // rustige bezigheden als niemand spreekt: [duur, rechterarm, linkerarm, kijkt naar]
  rustM: [[6.4, 'buik', 'buik', 0], [5.2, 'hang', 'riem', 1], [4.4, 'zwaai', 'riem', 0], [5.6, 'riem', 'hang', 2], [4.6, 'klop', 'buik', 1], [5.8, 'hang', 'hang', 0], [5, 'heup', 'buik', 2]],
  rustV: [[7.2, 'samen', 'samen', 2], [4.2, 'samen', 'zwaai', 0], [6.2, 'hang', 'hang', 1], [5.6, 'samen', 'samen', 0], [3.4, 'kus', 'hang', 0], [5.4, 'samen', 'heup', 1]],
  // zittend: 3 = kijkt in het vuur, 4 = kijkt op haar breiwerk
  zitM: [[7, 'leun', 'leun', 0], [6, 'buik', 'leun', 1], [6.2, 'leun', 'baard', 2], [5.4, 'buik', 'buik', 1], [4.4, 'zwaai', 'leun', 0], [6, 'leun', 'leun', 3], [4.6, 'klop', 'leun', 1]],
  zitV: [[17, 'brei', 'brei', 4], [5.4, 'schoot', 'schoot', 1], [4.4, 'schort', 'schort', 2], [4.2, 'leun', 'zwaai', 0], [6, 'leun', 'leun', 1], [3.4, 'kus', 'leun', 0]],
  stoel: { hang: 'leun', riem: 'leun', heup: 'leun', samen: 'schoot' },
  // wanneer in de zin hij lacht
  lach: { samen1: [0.64, 2.03], samen2: [0.19, 1.33], samen3: [0.06, 1.34], samen4: [0.19, 1.38], cadeau: [0.17, 1.44], vlucht: [0.4, 1.38] }
};
const pP = new V3(), pQ = new V3(), pB_ = new V3(), pB = [new V3(), new V3()], vloei_ = u => glad(0, 1, u);
const gebaarNu = (l, u) => { let r = l[0]; for (const g of l) if (u >= g[0]) r = g; return r; }, bezigheid = (l, t) => { let u = t % l.reduce((a, g) => a + g[0], 0), i = 0; while (u >= l[i][0]) u -= l[i++][0]; return l[i]; };
const toeval = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const ademhaling = (t, f = .24) => { const u = (t * f) % 1; return u < .4 ? glad(0, .4, u) : 1 - glad(.46, .98, u); }; // sneller in dan uit
const podiumPunt = (x, y, z, uit) => uit.set(PODIUM.x + x * Math.cos(.32) + z * Math.sin(.32), y, PODIUM.z - x * Math.sin(.32) + z * Math.cos(.32));
const draaiNaar = (a, b, w) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * w;
// Gaan zitten: naar de zetel stappen, omdraaien, een pas achteruit, zakken met steun op de leuningen, en weer opstaan.
// paar.zit: null = vanzelf af en toe, 'beide' | 'man' | 'vrouw' = nu zitten tot het weer null wordt, 'geen' = blijven staan
const plekBij = (i, x, y, z) => { const [a, b] = bijStoel(i, x, z); return [a, PODIUM.y + y, b]; };
const midden = (p, v, h) => { const s = p.anker.scale.y, Z = p.zetel, a = p.anker.rotation.y, z = (Z?.zz_ || 0) * s; return v.copy(p.anker.position).add(new V3(Math.sin(a) * z, (h + (Z?.y || 0) * Math.min(1, h)) * s, Math.cos(a) * z)); };
/* ---- De dans: een echte partnerdans in figuren van acht tellen. Alles volgt uit de tel van de muziek, dus elke stap valt op de slag ---- */
const PAARDANS = (() => {
  const DC = .73, SC = .17, Q = Math.PI / 2; // afstand tussen beiden in gesloten houding, en hoeveel zij naar rechts van hem staat, zodat ze naast zijn buik past
  // Kanalen: x en z = midden van het paar, h = richting van hem naar haar, d = afstand, s = opzij, m en v = eigen draai van hem en haar, o = open naar het publiek, b = handen boven haar hoofd, l = breedte van de armen, bm en bv = buiging
  const RUST = { x: 0, z: .35, h: 0, d: DC, s: SC, m: 0, v: 0, o: 0, b: 0, l: .47, bm: 0, bv: 0 }, OPTEL = ['h', 'm', 'v'];
  // Passen per twee tellen: p = polkapas (een, en, twee, hup), s = twee gewone passen, t = stap en hiel tikken, . = blijven staan
  const FIG = {
    uitnodiging: { k: { z: [[0, .1], [4, .14], [8, .35]], d: [[0, 1.28], [3.4, 1.26], [5.2, 1.08], [7.5, DC], [8, DC]], s: [[0, 0], [5, 0], [7.6, SC], [8, SC]], m: [[0, -1.47], [1.6, -1.42], [3.4, -.8], [5.2, -.3], [7.2, 0], [8, 0]], v: [[0, 1.47], [2.2, 1.35], [3.8, .75], [5.6, .25], [7.4, 0], [8, 0]], o: [[0, 1], [4.6, 1], [7.4, 0], [8, 0]], bv: [[0, 0], [1, 0], [2, .55], [2.6, .5], [3.6, 0]], bm: [[0, 0], [2.4, 0], [3.2, .22], [4.2, 0]] },
      pas: ['.sss', '.sss'], m0: [[0, 'welkom'], [2.5, 'riem'], [6, 'rug']], m1: [[0, 'welkom'], [2.7, 'hand']], v0: [[0, 'samen'], [3.2, 'hand']], v1: [[0, 'samen'], [2.9, 'zwier'], [6.4, 'arm']] },
    basis: { k: { h: [[0, 0], [1.4, -.35], [3.6, -2.75], [5.2, -3.4], [6, -3.3], [8, -TAU]], x: [[0, 0], [1.4, .14], [3.6, -.12], [5.2, .16], [8, 0]], z: [[0, .35], [2.4, .27], [4.6, .43], [8, .35]] }, pas: ['pppp', 'pppp'] },
    draai: { k: { h: [[0, 0], [1.2, .22], [4.2, -3.1], [6.9, -TAU + .1], [8, -TAU]], x: [[0, 0], [2, .13], [4, .02], [6, -.14], [8, 0]], z: [[0, .35], [2, .28], [4, .46], [6, .3], [8, .35]], d: [[0, DC], [3, DC - .02], [8, DC]] }, pas: ['pppp', 'pppp'] },
    terug: { k: { h: [[0, 0], [1.2, -.12], [4.3, 3.2], [7.1, TAU - .1], [8, TAU]], x: [[0, 0], [2, -.14], [4.2, .04], [6, .13], [8, 0]], z: [[0, .35], [2, .44], [4, .28], [6, .42], [8, .35]] }, pas: ['pppp', 'pppp'] },
    onderarm: { k: { h: [[0, 0], [2, .22], [4, -.12], [6, -.2], [8, 0]], x: [[0, 0], [1, .15], [2, .2], [3.2, .04], [4.6, -.05], [8, 0]], d: [[0, DC], [2, .8], [3.3, 1], [6.8, .98], [8, DC]], s: [[0, SC], [3, .06], [6.8, .06], [8, SC]], v: [[0, 0], [3.3, .12], [5.2, -Math.PI], [7, -TAU], [8, -TAU]], m: [[0, 0], [2.6, -.25], [4.6, -.6], [6.2, -.35], [8, 0]], b: [[0, 0], [2.5, 0], [3.8, 1], [6.5, 1], [7.5, 0], [8, 0]] },
      pas: ['ssss', 'ssss'], m0: [[0, 'rug'], [2.5, 'riem'], [6.7, 'rug']], v1: [[0, 'arm'], [2.7, 'zwier'], [6.9, 'arm']] },
    uiteen: { k: { h: [[0, 0], [2, .2], [4, -.15], [8, 0]], d: [[0, DC], [.8, .8], [2, 1.2], [3.3, .92], [4.6, 1.22], [6.3, 1.2], [7.6, DC], [8, DC]], s: [[0, SC], [1, 0], [6.6, 0], [7.7, SC], [8, SC]], x: [[0, 0], [4, .08], [8, 0]], l: [[0, .47], [1, .42], [6.5, .42], [8, .47]] },
      pas: ['ssss', 'ssss'], klap: [5, 5.5, 6], m0: [[0, 'rug'], [.7, 'hand'], [4.1, 'klap'], [6.5, 'rug']], m1: [[0, 'hand'], [4.1, 'klap'], [6.3, 'hand']], v0: [[0, 'hand'], [4.1, 'klap'], [6.3, 'hand']], v1: [[0, 'arm'], [.7, 'hand'], [4.1, 'klap'], [6.7, 'arm']] },
    promenade: { k: { m: [[0, 0], [1.7, -1.2], [6, -1.2], [7.8, 0], [8, 0]], v: [[0, 0], [1.8, 1.2], [6.1, 1.2], [7.9, 0], [8, 0]], d: [[0, DC], [1.7, 1.2], [6, 1.2], [7.8, DC], [8, DC]], s: [[0, SC], [1.6, 0], [6.2, 0], [8, SC]], o: [[0, 0], [1.5, 1], [6, 1], [7.6, 0], [8, 0]], x: [[0, 0], [2, .02], [3.2, .17], [4.3, .1], [5.4, -.15], [6.4, -.1], [8, 0]], z: [[0, .35], [2, .46], [6, .46], [8, .35]] },
      pas: ['stts', 'stts'], m0: [[0, 'rug'], [.5, 'breed'], [6.6, 'rug']], v1: [[0, 'arm'], [.5, 'zwier'], [6.7, 'arm']] },
    slot: { k: { h: [[0, 0], [1, .1], [3.2, -3.5], [4.8, -TAU + .1], [5.6, -TAU], [8, -TAU]], d: [[0, DC], [4.4, DC], [6.3, 1.1], [7.6, 1.28], [8, 1.28]], s: [[0, SC], [4.4, SC], [6.4, 0], [8, 0]], z: [[0, .35], [6, .3], [8, .12]], v: [[0, 0], [4.7, .1], [6.3, -3.9], [7.6, -TAU + 1.35], [8, -TAU + 1.4]], m: [[0, 0], [4.8, 0], [7.5, -1.3], [8, -1.4]], b: [[0, 0], [4, 0], [5.1, 1], [6.8, 1], [7.7, 0], [8, 0]], o: [[0, 0], [5, 0], [6.6, 1], [8, 1]] },
      pas: ['ppss', 'ppss'], m0: [[0, 'rug'], [4.6, 'riem'], [7, 'breed']], v1: [[0, 'arm'], [4.7, 'zwier'], [7, 'breed']] },
    groet: { k: { z: [[0, .12], [8, .1]], d: [[0, 1.28], [8, 1.28]], s: [[0, 0], [8, 0]], m: [[0, -1.4], [8, -1.47]], v: [[0, 1.4], [8, 1.47]], o: [[0, 1], [8, 1]], bm: [[0, 0], [.7, 0], [1.9, 1], [2.7, 1], [3.9, 0]], bv: [[0, 0], [.8, 0], [2, 1], [2.8, 1], [4, 0]] }, pas: ['....', '....'], m0: [[0, 'breed'], [.8, 'buik'], [3.7, 'hang']], m1: [[0, 'hand'], [4, 'hang']], v0: [[0, 'hand'], [4, 'hang']], v1: [[0, 'breed'], [.8, 'zwier'], [3.8, 'hang']] }
  };
  const VAST = { m0: [[0, 'rug']], m1: [[0, 'hand']], v0: [[0, 'hand']], v1: [[0, 'arm']] };
  const maak = (rij, t0 = 0) => { // zet de figuren achter elkaar: doorlopende kanalen, en voor elke voet een lijst met landingen
    const S = { van: t0, tot: t0 + rij.length * 8, k: {}, arm: { m0: [], m1: [], v0: [], v1: [] }, klap: [], pas: [[], []], hup: [] }, som = { h: 0, m: 0, v: 0 }, steun = [0, 1];
    for (const n in RUST) S.k[n] = [];
    rij.forEach((naam, f) => { const F = FIG[naam], T = t0 + f * 8;
      for (const n in RUST) { const L = F.k[n] || [[0, RUST[n]], [8, RUST[n]]], o = som[n] || 0; for (const [b, w] of L) { const r = S.k[n], t = T + b, laatste = r.at(-1); if (laatste && t - laatste[0] < .01) laatste[1] = w + o; else r.push([t, w + o]); } if (OPTEL.includes(n)) som[n] = o + Math.round((L.at(-1)[1]) / TAU) * TAU; }
      for (const a in VAST) S.arm[a].push(...(F[a] || VAST[a]).map(([b, w]) => [T + b, w])); S.klap.push(...(F.klap || []).map(b => T + b));
      for (const i of [0, 1]) [...F.pas[i]].forEach((p, j) => { const t = T + j * 2, zet = (b, g, duur, hiel) => { const k = 1 - steun[i]; S.pas[i].push({ t: t + b, k, g, duur, hiel }); if (g) steun[i] = k; };
        if (p === 'p') { zet(0, 1, .46); zet(.5, .55, .34); zet(1, 1, .36); if (!i) S.hup.push(t + 1.55); } else if (p === 's') { zet(0, 1, .6); zet(1, 1, .6); } else if (p === 't') { zet(0, 1, .56); zet(1, 0, .5, true); } }); });
    for (const L of S.pas) L.forEach((p, j) => { const weg = L.slice(j + 1).find(q => q.k === p.k); p.tot = weg ? weg.t - weg.duur : p.t + 2; }); return S;
  };
  // Vloeiende lijn door de punten, zonder doorschieten, en daarna nog zacht afgerond
  const recht = (L, t) => { const n = L.length; if (t <= L[0][0]) return L[0][1]; if (t >= L[n - 1][0]) return L[n - 1][1]; let i = 0; while (L[i + 1][0] <= t) i++; const hel = j => j < 0 || j >= n - 1 ? 0 : (L[j + 1][1] - L[j][1]) / (L[j + 1][0] - L[j][0]), r = j => { const a = hel(j - 1), b = hel(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, d = L[i + 1][0] - L[i][0], u = (t - L[i][0]) / d, u2 = u * u, u3 = u2 * u; return L[i][1] * (2 * u3 - 3 * u2 + 1) + d * r(i) * (u3 - 2 * u2 + u) + L[i + 1][1] * (3 * u2 - 2 * u3) + d * r(i + 1) * (u3 - u2); };
  const W5 = [[-.36, .1], [-.18, .24], [0, .32], [.18, .24], [.36, .1]], lijn = (S, n, t) => { let a = 0; const L = S.k[n], z = n === 'h' ? -.035 * Math.sin(t * TAU) * klem(Math.abs(recht(L, t + .5) - recht(L, t - .5)), 0, 1) * Math.sign(recht(L, t + .5) - recht(L, t - .5)) : 0; for (const [q, w] of W5) a += w * recht(L, t + q); return a + z; }; // de draai gaat vlugger op de stap dan in de hup
  const plek = (S, i, t, uit = {}) => { // waar staat hij (0) of zij (1), en waarheen kijkt het lijf
    const h = lijn(S, 'h', t), d = lijn(S, 'd', t) / 2, s = lijn(S, 's', t) / 2, z = i ? 1 : -1, ux = Math.cos(h), uz = -Math.sin(h); uit.x = lijn(S, 'x', t) + z * (ux * d - uz * s); uit.z = lijn(S, 'z', t) + z * (uz * d + ux * s); uit.ry = h + Q + (i ? Math.PI + lijn(S, 'v', t) : lijn(S, 'm', t)); uit.ux = ux; uit.uz = uz; return uit; };
  const voetDoel = (S, i, p, stand, uit) => { // landt waar het lijf halverwege de steun zal zijn: zo loopt het lijf over de voet heen
    const o = plek(S, i, p.t + Math.min(.42, (p.tot - p.t) * .45)), q = p.k ? 1 : -1, x = q * stand * (p.hiel ? 1.15 : .84), z = p.hiel ? i ? .1 : .24 : .015; uit.x = o.x + x * Math.cos(o.ry) + z * Math.sin(o.ry); uit.z = o.z - x * Math.sin(o.ry) + z * Math.cos(o.ry); uit.ry = o.ry; return uit; };
  // Gewicht (-1 rechts, 1 links), inzakken en optillen op tijd t
  const gewicht = (S, i, t) => { let w = 0; for (const p of S.pas[i]) { if (p.t - .3 > t) break; if (p.g) w = meng(w, (p.k ? 1 : -1) * (p.g < 1 ? .5 : 1), glad(p.t - .24, p.t + .16, t)); } return w; };
  const veert = (S, i, t) => { let y = 0; for (const p of S.pas[i]) { if (p.t - .5 > t) break; const u = t - p.t; if (u < .7 && p.g) y += (p.g < 1 ? .4 : 1) * demp(u, -.1, .13, .16, .56) - (p.duur > .5 ? .22 * demp(u, -.46, -.22, -.2, -.02) : 0); } for (const q of S.hup) if (Math.abs(t - q) < .6) y -= .5 * demp(t - q, -.3, -.02, .03, .34); return y; };
  const naam = (S, a, t) => { let r = S.arm[a][0]; for (const g of S.arm[a]) { if (g[0] > t) break; r = g; } return r[1]; };
  const klapt = (S, t) => { let c = 0; for (const q of S.klap) c = Math.max(c, demp(t - q, -.3, 0, .04, .3)); return c; }; // handen raken elkaar precies op de tel
  return { maak, lijn, plek, voetDoel, gewicht, veert, naam, klapt, DC };
})();
const DANSPLAN = { polka: PAARDANS.maak(['uitnodiging', 'basis', 'draai', 'onderarm', 'uiteen', 'terug', 'promenade', 'slot', 'groet']), show: PAARDANS.maak(['uitnodiging', 'onderarm', 'draai', 'uiteen', 'terug', 'promenade']), nacht: PAARDANS.maak(['uitnodiging', 'draai', 'basis', 'terug', 'onderarm', 'draai', 'uiteen', 'terug', 'promenade'], -24) };
// Elke voet weet zelf waar hij staat: hij komt pas los als zijn volgende pas begint, en landt precies op de tel
function dansVoeten(p, i, S, T) {
  const s = PAARMAAT, st = p.M.stand * s; let til = 0;
  for (const k of [0, 1]) { const v = p.voet[k]; let los = null; for (const q of S.pas[i]) { if (q.t - q.duur > T) break; if (q.k === k) los = q; } v.op = v.kip = 0; v.u = 1; v.los = false; if (!los) continue; const u = klem((T - los.t + los.duur) / los.duur, 0, 1), doel = v.doel ||= {};
    if (v.pas !== los) { v.pas = los; v.van.copy(v.p); v.van_ = v.ry; PAARDANS.voetDoel(S, i, los, st, doel); podiumPunt(doel.x, PODIUM.y, doel.z, v.naar); v.naar_ = v.ry + Math.atan2(Math.sin(.32 + doel.ry - v.ry), Math.cos(.32 + doel.ry - v.ry)); }
    if (u < 1) { v.los = true; const e = vloei_(u) * .35 + vloei_(vloei_(u)) * .65, hoog = (los.g < 1 ? .032 : .05) * (i ? .55 : 1) + Math.min(.02, v.van.distanceTo(v.naar) * .05); v.p.lerpVectors(v.van, v.naar, e); v.ry = meng(v.van_, v.naar_, e); v.op = Math.sin(Math.PI * u ** .85) * hoog; v.kip = (.4 * demp(u, 0, .16, .3, .62) - (los.hiel && !i ? .5 * glad(.55, 1, u) : .22 * demp(u, .55, .82, .9, 1))) * (i ? .5 : 1); til += (k ? -1 : 1) * Math.sin(u * Math.PI); }
    else { v.p.copy(v.naar); v.ry = v.naar_; if (los.hiel && !i) { v.kip = -.5; v.op = .012; } }
  } p.til = til;
}
const hW = new V3(), hX = new V3(), hN = new V3(), hF = new V3(), hS = [new V3(), new V3()], hO = [new V3(), new V3()];
function dansHanden(S, T, man, vrouw) { // de handen horen bij elkaar: een punt voor allebei, altijd binnen het bereik van beide armen
  const s = PAARMAAT, A = man.anker.position, B = vrouw.anker.position, o = PAARDANS.plek(S, 0, T - .06), h = Math.atan2(o.ux, o.uz) + .32, ux = Math.sin(h), uz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h), O = klem(PAARDANS.lijn(S, 'o', T - .05), 0, 1), H = klem(PAARDANS.lijn(S, 'b', T - .05), 0, 1), breed = PAARDANS.lijn(S, 'l', T) * s, buig = PAARDANS.lijn(S, 'bm', T - .15), zak = PAARDANS.veert(S, 0, T - .14), pomp = Math.sin((T - .12) * Math.PI) * .022;
  const werk = (P, km, kv) => { // zoek het punt dat beiden halen, met de pols waar de hand hem nodig heeft
    for (const [j, p, k] of [[0, man, km], [1, vrouw, kv]]) { const q = k ? 1 : -1, hv = p.houvast[k]; p.star(hS[j].set(q * p.M.sx * .98, p.M.sy + .015, 0)).applyMatrix4(p.mat); hO[j].copy(hv.f).multiplyScalar(-.052 * p.M.hand).addScaledVector(hv.n, -.021 * p.M.hand).multiplyScalar(s); }
    for (let n = 0; n < 5; n++) for (const [j, p] of [[0, man], [1, vrouw]]) { const R = (p.M.a1 + p.M.a2) * .965 * s; hW.copy(P).add(hO[j]).sub(hS[j]); const l = hW.length(); if (l > R) P.addScaledVector(hW, R / l - 1); }
    man.houvast[km].p.copy(P); vrouw.houvast[kv].p.copy(P); };
  const richt = (hv, e, t) => { // e = 1 voor hem (handpalm omhoog), -1 voor haar
    hv.f.set(ux * e, 0, uz * e).lerp(hF.copy(hv.p).sub(hW.setFromMatrixPosition((e > 0 ? man : vrouw).a[e > 0 ? 1 : 0][1].matrixWorld)).normalize(), O).lerp(hF.set(ux * e * .45, .9, uz * e * .45), t).normalize(); hv.n.set(0, e, 0).lerp(hN.set(-Math.sin(.32) * e, .15 * e, -Math.cos(.32) * e), O).lerp(hN.set(lx * e, .1 * e, lz * e), t); hv.n.addScaledVector(hv.f, -hv.n.dot(hv.f)).normalize(); }; // handpalm haaks op de vingers
  // zijn linkerhand met haar rechterhand: opzij, laag tussen hen in, of boven haar hoofd
  richt(man.houvast[1], 1, H); richt(vrouw.houvast[0], -1, H); const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, P = hX.set(mx + lx * breed, PODIUM.y + s * (1.13 - zak * .012 + pomp), mz + lz * breed);
  P.lerp(hW.set(mx + Math.sin(.32) * .15, PODIUM.y + s * (.97 - zak * .015 - buig * .1), mz + Math.cos(.32) * .15), O).lerp(hW.set(B.x - ux * .2 * s + lx * .05, PODIUM.y + s * 1.71, B.z - uz * .2 * s + lz * .05), H); werk(P, 1, 0);
  // de andere twee handen: samen, of zijn hand op haar rug en haar hand op zijn bovenarm
  const m0 = PAARDANS.naam(S, 'm0', T), v1 = PAARDANS.naam(S, 'v1', T);
  if (m0 === 'hand' && v1 === 'hand') { richt(man.houvast[0], 1, 0); richt(vrouw.houvast[1], -1, 0); werk(P.set(mx - lx * breed, PODIUM.y + s * (1.1 - zak * .012 - pomp), mz - lz * breed), 0, 1); return; }
  { const hv = man.houvast[0]; vrouw.raak(1.62, 1.115, .012, hv.p, hv.n); vrouw.raak(1.8, 1.14, .012, hF, hN); hv.f.subVectors(hF, hv.p).applyQuaternion(vrouw.draaiW).normalize(); hv.n.applyQuaternion(vrouw.draaiW).negate(); hv.p.applyMatrix4(vrouw.mat); }
  { const hv = vrouw.houvast[1]; hN.set(-.5, .34, .8).normalize(); man.star(hv.p.set(-man.M.sx - .012, man.M.sy - .075, .012).addScaledVector(hN, man.M.ra[0] + .012)).applyMatrix4(man.mat); hv.n.copy(hN).negate(); man.draai(hv.n).applyQuaternion(man.draaiW); hv.f.set(-.05, .62, -.75); man.draai(hv.f).applyQuaternion(man.draaiW).normalize(); }
}
function zetZetels(t, dt, staan, groet) {
  const P = paar.plan ||= { zit: false, tot: t + 14 + toeval(3) * 8, n: 0, wie: [true, true] };
  if (paar.ongezien) { paar.ongezien = false; if (paar.actie === 'rust' && !staan && (P.zit || toeval(++P.n * 7) < .55)) { if (!P.zit) { P.zit = true; P.wie = [true, true]; P.tot = t + 25 + toeval(P.n) * 15; } for (const p of [paar.man, paar.vrouw]) Object.assign(p.zetel ||= {}, { fase: 'zit', t: toeval(P.n) * 6, spring: true }); } }
  if (t > P.tot && !groet) { P.zit = !P.zit; P.n++; const r = toeval(P.n * 13); P.wie = [r > .12, r < .88]; P.tot = t + 25 + toeval(P.n * 5) * (P.zit ? 15 : 20); }
  for (const [i, p] of [paar.man, paar.vrouw].entries()) {
    const thuis = [(i ? 1 : -1) * .64, .1, (i ? 1 : -1) * -.1], S = STOEL[i], Z = p.zetel ||= {}; if (!Z.fase) { Z.fase = 'staat'; Z.t = 0; } Z.t += dt;
    const h = paar.zit, vraag = h === 'geen' ? false : h ? h === 'beide' || h === (i ? 'vrouw' : 'man') : P.zit && P.wie[i], wil = vraag && !staan && !(groet && (Z.fase === 'staat' || Z.fase === 'gaat')), voor = bijStoel(i, 0, .98), sta = bijStoel(i, 0, S.sta), naar = f => { Z.fase = f; Z.t = 0; Z.van = [Z.x, Z.zz]; Z.vanRy = Z.ry; };
    if (Z.x === undefined) [Z.x, Z.zz, Z.ry] = thuis;
    if (Z.fase === 'staat') { [Z.x, Z.zz, Z.ry] = thuis; if (wil && Z.t > (i && !h ? .8 + toeval(P.n) * .9 : 0)) naar('gaat'); }
    if (Z.fase === 'gaat') { // eerst ernaartoe, dan omdraaien en achteruit tot tegen de zitting
      const l = Math.hypot(voor[0] - Z.van[0], voor[1] - Z.van[1]), T1 = Math.max(.9, l / .78), u = glad(0, T1, Z.t), b = glad(T1 + .75, T1 + 1.65, Z.t), kop = Math.atan2(voor[0] - Z.van[0], voor[1] - Z.van[1]);
      Z.x = meng(meng(Z.van[0], voor[0], u), sta[0], b); Z.zz = meng(meng(Z.van[1], voor[1], u), sta[1], b); const om = glad(T1 - .25, T1 + 1.15, Z.t), rond = Math.atan2(Math.sin(S.ry - kop), Math.cos(S.ry - kop)), kant = i ? -1 : 1, d = Math.abs(rond) > 1.6 && Math.sign(rond) !== kant ? rond + kant * TAU : rond; Z.ry = l > .3 ? draaiNaar(Z.vanRy, kop, glad(0, .7, Z.t)) + d * om : draaiNaar(Z.vanRy, S.ry, om); Z.kijk = Z.t < T1 - .2 ? plekBij(i, 0, 1, 0) : null;
      if (!wil && Z.t < T1 + .9) naar('terug'); else if (Z.t > T1 + 1.75) naar('zakt');
    }
    if (Z.fase === 'zakt' && Z.t > 2.05) naar('zit'); if (Z.fase === 'zit' && !wil) naar('op'); if (Z.fase === 'op' && Z.t > 1.3) naar('terug');
    if (Z.fase === 'terug') { const l = Math.hypot(thuis[0] - Z.van[0], thuis[1] - Z.van[1]), T1 = Math.max(.7, l / .85), u = glad(0, T1, Z.t), kop = Math.atan2(thuis[0] - Z.van[0], thuis[1] - Z.van[1]); Z.x = meng(Z.van[0], thuis[0], u); Z.zz = meng(Z.van[1], thuis[1], u); Z.ry = draaiNaar(l > .3 ? draaiNaar(Z.vanRy, kop, glad(0, .6, Z.t)) : Z.vanRy, thuis[2], glad(T1 - .7, T1 + .3, Z.t)); Z.kijk = null; if (Z.t > T1 + .4) naar('staat'); else if (wil && Z.t < .2) naar('gaat'); }
    // heup: hoogte (y), naar achter (z), voorover (rx) en hoever jas of rok over de schoot valt (w)
    const q = Z.t; let v = 0, a = 0; Z.rx = 0; Z.w = 0;
    if (Z.fase === 'zakt') { v = vloei_((q - .32) / 1.02) ** .92; a = glad(.18, 1.15, q); Z.rx = .52 * demp(q, 0, .6, 1.08, 1.95) - .07 * glad(1.3, 2.05, q); Z.w = glad(.5, 1.22, q); v += .055 * Math.sin(Math.max(0, q - 1.28) * 9) * Math.exp(-Math.max(0, q - 1.28) * 5); }
    else if (Z.fase === 'zit') { v = a = Z.w = 1; Z.rx = -.07; [Z.x, Z.zz] = sta; Z.ry = S.ry; }
    else if (Z.fase === 'op') { v = 1 - glad(.36, 1.12, q); a = 1 - glad(.2, .98, q); Z.rx = -.07 * (1 - glad(0, .3, q)) + .6 * demp(q, 0, .42, .66, 1.25); Z.w = 1 - glad(.42, 1.02, q); }
    Z.y = v * S.zy; Z.z = a * S.zz; Z.zz_ = Z.z;
    if (Z.spring) { Z.spring = false; p.ry = S.ry; const [x, z] = sta; podiumPunt(x, PODIUM.y, z, p.anker.position); for (const o of p.voet) o.p.set(1e3, 0, 0); } // buiten beeld verschenen: hij zit al
  }
}
function zetBrei(p, dt) { // het breiwerk hangt tussen haar handen, en ligt op haar schoot als ze iets anders doet
  const g = paar.brei, st = kman.soort === 'verhaal' && p.zetel?.fase === 'zit', aan = p.arm[0].naam === 'brei' && p.arm[1].naam === 'brei' ? glad(.45, .8, p.arm[0].t) : 0, naar = (a, b, d) => klem(a + (b > a ? dt : -dt) / d, Math.min(a, b), Math.max(a, b));
  g.w = aan > (g.w || 0) ? naar(g.w || 0, aan, .4) : naar(g.w || 0, aan, .35); g.er = st ? 1 : naar(g.er || 0, aan > 0 ? 1 : 0, .35); g.visible = g.er > .01; if (!g.visible) return;
  mB.copy(p.bekken.matrixWorld); p.h[0].updateWorldMatrix(true, false); p.h[1].updateWorldMatrix(true, false); mB.copy(p.bekken.matrixWorld).invert(); pP.set(.02, -.06, 0).applyMatrix4(p.h[0].matrixWorld).applyMatrix4(mB); pQ.set(-.02, -.06, 0).applyMatrix4(p.h[1].matrixWorld).applyMatrix4(mB); paar.zetLap(pP, pQ, glad(0, 1, g.w), uTijd.value); g.scale.setScalar(g.er);
}
// Na de drie ho's roept hij vanuit de slee 'Ik heb cadeautjes voor iedereen!', met nieuwjaar 'Ik heb goede wensen voor iedereen!'. Daarna barst het publiek los. mond: 15 standen per seconde, net als in STEM
const ROEP = { van: 41.1, tot: 43.05, cadeau: '7481572884796593008776966420000', wens: '6461349965767684760048677652100' }, roept = t => { if (t < ROEP.van || t > ROEP.tot) return -1; const m = /nieuwjaar|middernacht/.test(kshow.P.geluid) ? ROEP.wens : ROEP.cadeau, u = (t - ROEP.van) * 15, i = Math.floor(u); return meng(+(m[i] ?? 0), +(m[i + 1] ?? 0), u - i) / 10; };
const hoRoep = () => { const t = kshow.t; if (!kshow.aan) return -1; const [duur_, n_] = kshow.P.slot; if (t > 60.23 && t < 60.38 + duur_) return demp(t, 60.29, 60.38, 60.14 + duur_, 60.3 + duur_) * (.22 + .62 * Math.abs(Math.sin((t - 60.29) * Math.PI * n_ / duur_))); if (roept(t) >= 0) return roept(t); if (t < 39.8 || t > 41) return -1; return Math.min(1, +('7019403987742110'[Math.floor((t - 39.9) * 15)] ?? 0) / 9); }; // zijn lach in de show volgt het geluid, en in het slot zijn wens, een mondbeweging per lettergreep
function zetPaar(t, dt) {
  const { zetArm, zetVoeten, zetLijf, veer } = paar, q = t - paar.t0, danst = paar.actie === 'dansen' && voor.naam === 'dans' ? voor.el.currentTime : -1, feest = Math.max(uDans.value, danst >= 0 && danst < POLKA.uit ? 1 : 0); paar.publiek = feest;
  if (paar.actie === 'dansen' && danst < 0) paar.actie = 'rust';
  if (paar.actie !== 'rust' && q > ({ groet: 8.6 }[paar.actie] ?? 1e9)) paar.actie = 'rust';
  // mondopening volgt het volume van de ingesproken zin
  const zin = voor.naam && voor.naam !== 'show' && !(voor.el.currentTime > STEM[voor.naam]?.zin) && STEM[voor.naam], nu = zin && !voor.el.paused ? voor.el.currentTime : -1, mond = m => nu >= 0 && m ? +(m[Math.floor(nu * 15)] ?? 0) / 9 : 0, zij = zin && zin.vrouw !== undefined && nu >= zin.vrouw - .1;
  paar.praat += (mond(zin?.mond) - paar.praat) * Math.min(1, dt * 22); paar.spreekt += ((zin && !zij ? 1 : 0) - paar.spreekt) * Math.min(1, dt * 4);
  paar.praatV += (mond(zin?.mondV) - paar.praatV) * Math.min(1, dt * 22); paar.spreektV += ((zij ? 1 : 0) - paar.spreektV) * Math.min(1, dt * 4);
  const ho = hoRoep(); if (ho >= 0) paar.praat = ho; const inSlee = voor.naam === 'vlucht' || ho >= 0; for (const m of [paar.man, paar.rijder]) { const o = (m === paar.rijder) === inSlee || ho >= 0 && kshow.t > 60 ? paar.praat : 0; m.mond.scale.set(1 + o * .06, .1 + o, 1); m.baard.position.y = -o * .021; } // enkel wie spreekt, beweegt zijn mond
  paar.vuur.forEach((o, i) => { o.scale.set(1 + Math.sin(t * 7.3 + i * 2) * .12, 1 + Math.sin(t * 11 + i * 1.7) * .18 + Math.sin(t * 6.1 + i) * .12, 1); o.rotation.z = Math.sin(t * 5 + i * 2.2) * .09; }); paar.vuurgloed.material.uniforms.uMaat.value = 1.5 + Math.sin(t * 9) * .1 + Math.sin(t * 14.3) * .07; // het haardvuur flakkert
  paar.vrouw.mond.scale.set(1, .06 + paar.praatV * .95, 1); paar.vrouw.lip.position.y = -paar.praatV * .0195;
  const lt = GEBAAR.lach[voor.naam], lach = ho >= 0 || lt && nu >= lt[0] && nu < lt[1] ? 1 : 0; paar.lach = lach;
  if (paar.actie === 'groet' && q < .3) paar.haar = /^vrouw/.test(voor.naam || ''); // zij werd aangetikt
  const groet = paar.actie === 'groet', stemM = nu >= 0 && !zij && !inSlee ? nu : -1, stemV = zij ? nu - zin.vrouw : -1, samen = paar.waar === 'podium', vliegt = slee.t >= 0 && !samen;

  // Dansen: de tel komt rechtstreeks van de muziek, zie PAARDANS. w = hoe ver ze in de dans zitten
  const D = paar.dans ||= { w: 0, tel: 0, S: DANSPLAN.polka }, inShow = kshow.aan && feest > .12 && kshow.t < 34, wil = (inShow || danst >= 0) && samen && !vliegt && paar.man.zetel?.fase === 'staat' && paar.vrouw.zetel?.fase === 'staat';
  if (inShow || danst >= 0) { const doel = inShow ? (kshow.s - SHOW.muziek) * 2 : danst / POLKA.tel, S = inShow ? kshow.S.start < 6 ? DANSPLAN.nacht : DANSPLAN.show : DANSPLAN.polka; if (D.S !== S || Math.abs(doel - D.tel) > .6) D.tel = doel; else { D.tel += dt / (inShow ? .5 : POLKA.tel); D.tel += (doel - D.tel) * Math.min(1, dt * 8); } D.S = S; } // iPhone geeft de tijd van de muziek in schokjes
  D.w = klem(D.w + (wil ? dt / .7 : -dt / 1.2), 0, 1); const S_ = D.S, T = D.tel, dw = vloei_(D.w), inDans = D.w > 0; paar.dansT = T; for (const p of [paar.man, paar.vrouw]) if (p.danst !== inDans) { p.danst = inDans; for (const v of p.voet) { v.pas = null; if (!inDans && v.op > .004) { v.van.copy(v.p); v.naar.copy(v.p); v.van_ = v.naar_ = v.ry; v.u = .5; v.duur = .3; v.hoog = v.op; } } }
  zetZetels(t, dt, wil || danst >= 0 || vliegt || kshow.aan, kman.soort !== 'verhaal' && (groet || stemM >= 0 || stemV >= 0)); // voor een verhaal gaan ze al pratend zitten

  const figuren = [paar.man, paar.vrouw];
  for (const [i, p] of figuren.entries()) {
    const z = i ? 1 : -1, a = p.anker; const Z = p.zetel; let x = Z.x, zz = Z.zz, ry = Z.ry, y = PODIUM.y; const s = PAARMAAT;
    if (inDans) { const o = PAARDANS.plek(S_, i, T); x = meng(x, o.x, dw); zz = meng(zz, o.z, dw); ry = draaiNaar(ry, o.ry, dw); }
    podiumPunt(x, y, zz, pP); const eerst = !p.s.loop; p.s.loop ||= { x: 0, v: 0 }; const ex = eerst ? 0 : (pP.x - a.position.x) / Math.max(dt, .001), ez = eerst ? 0 : (pP.z - a.position.z) / Math.max(dt, .001), kl = Math.min(1, dt * 9); p.vwx = meng(p.vwx || 0, ex, kl); p.vwz = meng(p.vwz || 0, ez, kl); p.vx = p.vwx * Math.cos(.32) - p.vwz * Math.sin(.32); p.vz = p.vwx * Math.sin(.32) + p.vwz * Math.cos(.32);
    a.position.copy(pP); a.scale.setScalar(s); const oud = a.rotation.y; p.ry = eerst ? ry : draaiNaar(p.ry, ry, inDans ? 1 : Math.min(1, dt * (Z.fase === 'gaat' || Z.fase === 'terug' ? 7 : 4.5))); a.rotation.y = .32 + p.ry;
    const draai = Math.atan2(Math.sin(a.rotation.y - oud), Math.cos(a.rotation.y - oud)) / Math.max(dt, .001), n = Math.sin(a.rotation.y), co = Math.cos(a.rotation.y), lx = p.vwx * co - p.vwz * n, lz = p.vwx * n + p.vwz * co; veer(p, 'zwier', klem(draai * (inDans ? .085 : .16), -.5, .5), dt, inDans ? 1.15 : .9, .45); veer(p, 'armz', klem(Math.abs(draai) * .05, 0, .5), dt, 1.2, .5);
    p.rokX = veer(p, 'rokx', klem(lx * .09, -.07, .07) * dw, dt, 1.5, .4); p.rokZ = veer(p, 'rokz', klem(lz * .09, -.07, .07) * dw, dt, 1.5, .4); // de zoom van de rok komt achteraan
  }
  const cam = camera.position, bij = cam.distanceTo(pP.set(PODIUM.x, 1.5, PODIUM.z)) < 17;
  const kiest = (i, keus, n) => { if (rij.podium && samen && paar.actie === 'rust') { const G = rij.podium, L = G.leden; if (G.fase === 'pose' && rij.T > .8 && rij.T < 4.4) return pB[i].copy(rij.foto.lens); if (G.fase !== 'terug' || L[0].d < 3) { const m = L[Math.floor((t + i * 1.3) / 1.9) % L.length]; if (m.px !== undefined) return pB[i].set(m.px, 1.5 * m.s + .3, m.pz); } } const p = figuren[i], ander = figuren[1 - i], blok = Math.floor((t + i * 1.3) / 2.7), r = toeval(blok * 3 + i * 17 + n); if (keus === 1 && samen && r < .72) return ander.kop.getWorldPosition(pB[i]); if (bij && (keus === 0 ? r < .8 : r < .45)) return pB[i].copy(cam); return podiumPunt((toeval(blok + i * 31) - .5) * 9, 1.1 + toeval(blok * 7 + i) * .9, 6.5, pB[i]); }; // publiek, elkaar, of wie op bezoek is
  for (const [i, p] of figuren.entries()) {
    const man = i === 0, ander = figuren[1 - i], praat = man ? (inSlee ? 0 : paar.praat) : paar.praatV, spreekt = man ? stemM >= 0 : stemV >= 0, luistert = man ? stemV >= 0 : stemM >= 0; let R, L, keus = 0, blik, duur = man ? .72 : .62; p.praatNu = veer(p, 'praat', praat, dt, 3.2, .6);
    const w = { y: -.012, volg: .3 }, adem = ademhaling(t + i * 1.7, spreekt ? .34 : .235);
    // gewicht op het ene been, na een tijdje op het andere
    const beurt = Math.floor((t + i * 2.4) / 5.7), kant = (beurt % 2 ? 1 : -1) * (.55 + toeval(beurt + i * 9) * .45), Z = p.zetel, rustig_ = (1 - dw) * (1 - Z.w); w.zit = Z; w.x = kant * .042 * rustig_; w.rz = kant * .03 * rustig_; w.bz = kant * .022 * rustig_; w.xh = .42; w.ry = -kant * .05 * rustig_;
    if (man && spreekt && GEBAAR.man[voor.naam]) { [, R, L] = gebaarNu(GEBAAR.man[voor.naam], stemM); blik = voor.naam === 'lucht' ? podiumPunt(-3, 14, 9, pB[i]) : bij ? pB[i].copy(cam) : kiest(i, 0, 1); if (/samen/.test(voor.naam) && stemM > zin.vrouw - .55) blik = ander.kop.getWorldPosition(pB[i]); if (R === 'slee') blik = pB[i].copy(slee.position).setY(1.6); }
    else if (!man && spreekt && GEBAAR.vrouw[voor.naam]) { [, R, L] = gebaarNu(GEBAAR.vrouw[voor.naam], stemV); blik = bij ? pB[i].copy(cam) : kiest(i, 0, 1); }
    else if (luistert) { [R, L] = man ? ['buik', 'riem'] : ['samen', 'samen']; blik = ander.kop.getWorldPosition(pB[i]); w.hx = demp(t % 2.9, .4, .6, .7, 1) * .11; w.volg = .42; if (voor.naam === 'lucht') blik = podiumPunt(-3, 14, 9, pB[i]); }
    else if (groet) { // na de zinnen zwaaien ze samen; wie wordt aangetikt, begint
      if (!man && paar.haar && q > .9 && q < 4.3) { R = 'kus'; L = 'samen'; } else if (man && paar.haar && q < 4.4) { R = 'buik'; L = 'riem'; keus = 1; } else if (man && !paar.haar && nu < 0 && q < 2.6) [, R, L] = gebaarNu(GEBAAR.man.samen1, q); else [R, L] = man ? ['zwaai', 'riem'] : ['samen', 'zwaai'];
      if (q > 7.7) [R, L] = man ? ['buik', 'buik'] : ['samen', 'samen']; blik = keus ? ander.kop.getWorldPosition(pB[i]) : bij ? pB[i].copy(cam) : kiest(i, 0, 2);
    } else if (!man && vliegt) { blik = pB[i].copy(slee.position); [R, L] = t % 10 < 5.5 ? ['zwaai', 'schouw'] : ['samen', 'samen']; w.volg = .5; w.bx = -.04; }
    else { [, R, L, keus] = bezigheid(Z.fase === 'zit' ? man ? GEBAAR.zitM : GEBAAR.zitV : man ? GEBAAR.rustM : GEBAAR.rustV, Z.fase === 'zit' ? Z.t : t + (man ? 0 : 3)); blik = kshow.kijk > .3 ? pB[i].set(0, 9, 0) : keus === 3 ? podiumPunt(0, 1, -2, pB[i]) : keus === 4 && toeval(Math.floor(t / 2.3)) < .7 ? pB[i].set(0, .62, .5).applyMatrix4(p.bekken.matrixWorld) : kiest(i, keus === 4 ? 1 : keus, 0); }
    // zitten en opstaan: handen zoeken de armleuningen, hij kijkt even om waar de stoel staat
    if (Z.w > .5 || Z.fase === 'zakt' || Z.fase === 'op') { R = GEBAAR.stoel[R] || R; L = GEBAAR.stoel[L] || L; w.volg = .34; } if (Z.fase === 'gaat' || Z.fase === 'terug') { if (!groet) [R, L] = ['hang', 'hang']; if (Z.kijk && !groet) blik = podiumPunt(...Z.kijk, pB[i]); }
    if (Z.fase === 'zakt') { R = L = 'leun'; duur = .8; if (Z.t < .6) blik = podiumPunt(...plekBij(i, man ? .5 : -.5, .1, .6), pB[i]); w.bx = .1 * demp(Z.t, .1, .6, 1.2, 1.9); } if (Z.fase === 'op') { R = L = Z.t < .85 ? 'leun' : 'hang'; duur = Z.t < .85 ? .4 : .6; w.bx = .12 * demp(Z.t, 0, .4, .7, 1.2); }
    p.spreid = Z.w * (man ? .3 : .02); for (const k of [0, 1]) { const S = STOEL[i], [ax, az] = bijStoel(i, (k ? 1 : -1) * .352 * S.s * S.b, (man ? .2 : .17) * S.s); podiumPunt(ax, PODIUM.y + .846 * S.s, az, p.leun[k]); } p.leunF.set(Math.sin(.32 + STOEL[i].ry), 0, Math.cos(.32 + STOEL[i].ry));
    if (inDans) { // gewicht van voet naar voet, veren door de knieen, heupen en schouders tegen elkaar in; de borst, het hoofd en de armen komen telkens iets later
      const tl = T - (man ? .05 : 0), wt = PAARDANS.gewicht(S_, i, tl), wl = PAARDANS.gewicht(S_, i, tl - .16), wh = PAARDANS.gewicht(S_, i, tl - .32), vk = PAARDANS.veert(S_, i, tl), vl_ = PAARDANS.veert(S_, i, tl - .13), uit = 1 + .13 * Math.sin(T * .37 + i) + .09 * Math.sin(T * .83 + i * 2), o1 = PAARDANS.plek(S_, i, T + .2).ry, o0 = PAARDANS.plek(S_, i, T - .2).ry, gier = klem((o1 - o0) / .4, -2.5, 2.5), bg = PAARDANS.lijn(S_, man ? 'bm' : 'bv', T), open = PAARDANS.lijn(S_, 'o', T), M_ = (a, b) => meng(a || 0, b, dw);
      w.vlug = 1 + 2.4 * dw; w.yh = 3.2 + 6 * dw; w.xh = meng(w.xh, 1.1, dw); w.volg = .16; w.kh = 1.5;
      w.y = M_(w.y, (man ? -.036 - vk * .04 : -.024 - vk * .026) * uit - .02 * bg); w.x = M_(w.x, wt * (man ? .062 : .04) * uit); w.rz = M_(w.rz, wt * (man ? .055 : .05) * uit); w.ry = M_(w.ry, -wt * (man ? .1 : .13) * uit); w.tw = M_(0, wl * (man ? .17 : .2) * uit + gier * .05); w.bz = M_(w.bz, (-wl * (man ? .085 : .07) + klem(gier, -1.6, 1.6) * .022) * uit);
      w.bx = M_(0, (man ? .035 : -.015) + vl_ * .035 - Math.abs(gier) * .02 + bg * (man ? .6 : .34)); w.hx = M_(0, PAARDANS.veert(S_, i, tl - .26) * .05 + bg * .14); w.hz = M_(0, wh * .055 + (man ? -.02 : .05)); w.schouder = vl_ * -.008; w.buik = (vk - vl_) * .05 * dw;
      for (const [k, f] of p.voet.entries()) if (!f.los) { const e = pP.copy(f.p).sub(p.anker.position), n = p.anker.rotation.y, r = Math.hypot((e.x * Math.cos(n) - e.z * Math.sin(n)) / PAARMAAT - (k ? 1 : -1) * p.M.hx - w.x, (e.x * Math.sin(n) + e.z * Math.cos(n)) / PAARMAAT); w.y = Math.min(w.y, Math.sqrt(Math.max(.4, .64 - r * r)) - .78); } // een grote pas: het lijf zakt mee in de knieen
      const a = man ? 'm' : 'v'; R = wil ? PAARDANS.naam(S_, a + 0, T) : 'hang'; L = wil ? PAARDANS.naam(S_, a + 1, T) : 'hang'; duur = .44; p.klap = PAARDANS.klapt(S_, T); if (man && spreekt && T < 2.5) { R = 'welkom'; L = 'welkom'; }
      blik = open > .55 && (T % 4 < 2.7 || S_.tot - T < 9) || bg > .2 ? kiest(i, 0, 3) : ander.kop.getWorldPosition(pB[i]);
      if (man) { p.baard.rotation.z = veer(p, 'baardz', -(p.s.hz?.v || 0) * .05 - gier * .02, dt, 2, .4); p.baard.rotation.x = veer(p, 'baardx', (vl_ - vk) * .05, dt, 2.6, .4); }
    } else if (man && p.s.baardz) { p.baard.rotation.z = veer(p, 'baardz', 0, dt, 2, .6); p.baard.rotation.x = veer(p, 'baardx', 0, dt, 2.6, .6); }
    if (kman.soort && !inDans) { const h = kmanHouding(man, p, ander, w, t); if (h.R) { R = h.R; L = h.L; duur = h.duur || .8; } if (h.blik) blik = pB[i].copy(h.blik); } // verhaal, foto of brief
    // lachen vanuit de buik: elke 'ho' stoot de buik omhoog, de schouders schokken mee en hij leunt wat achterover
    const la = man && !inSlee ? lach : 0, l = veer(p, 'lach', la, dt, 2.2); w.adem = adem * .016 + p.praatNu * .006; w.bx = (w.bx || 0) - l * .11 + (spreekt ? p.praatNu * .03 : 0) + (man ? .012 : .02); w.buik = la * paar.praat * .045; w.schouder = la * paar.praat * .03 + adem * .002; w.hx = (w.hx || 0) - l * .12 + p.praatNu * (la ? -.05 : .07); w.hz = (w.hz || 0) + (spreekt ? Math.sin(t * 1.9) * .05 : kant * -.02) + (luistert ? .05 : 0); w.toe = l * .55;
    if (!inDans) w.x -= (p.til || 0) * .03;
    zetLijf(p, dt, w); veer(p, 'slinger', p.bekken.position.x, dt, .8, .35);
    zetVoeten(p, dt, inDans && wil ? { dans: () => dansVoeten(p, i, S_, T) } : { duur: Math.abs(p.vx) + Math.abs(p.vz) > .9 ? .22 : Z.fase === 'gaat' || Z.fase === 'terug' ? .27 : .36 });
    p.wijs.copy(slee.position); p.wilArm = [R, L, duur];
  }
  if (inDans) dansHanden(S_, T, paar.man, paar.vrouw); // eerst staan ze allebei, daarna pas zoeken de handen elkaar
  for (const p of figuren) { const [R, L, duur] = p.wilArm; zetArm(p, 0, R, duur, t, dt); zetArm(p, 1, L, inDans ? duur : duur * 1.08, t, dt); } zetBrei(paar.vrouw, dt);
}

/* ---------- Vonken: vuurwerk, sterretjes en opspattende sneeuw ---------- */
const vonk = { n: mobiel ? 9000 : 14000, i: 0, van: -1, aantal: 0 };
{
  const n = vonk.n, g = vonk.g = new THREE.BufferGeometry(); vonk.a = {};
  for (const [k, m] of [['position', 3], ['snel', 3], ['kleur', 3], ['info', 4]]) { vonk.a[k] = new THREE.BufferAttribute(new Float32Array(n * m), m).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, vonk.a[k]); }
  vonk.a.info.array.fill(-99);
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { uTijd, uSchaal },
    // info: starttijd, levensduur, grootte, soort (0 = vuur, 1 = papier of sneeuw, 2 = gouden sliert)
    vertexShader: `attribute vec3 snel,kleur; attribute vec4 info; uniform float uTijd,uSchaal; varying vec4 vK; varying float vS;
      void main(){ float a=uTijd-info.x, u=a/max(info.y,.01); if(a<0.||u>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
      float pap=info.w>.5&&info.w<1.5?1.:0., wil=step(1.5,info.w); float rem=mix(mix(1.5,1.1,pap),1.75,wil), zw=mix(mix(2.6,5.,pap),2.1,wil); vec3 p=position+snel*(1.-exp(-rem*a))/rem; p.y-=zw*(a-(1.-exp(-rem*a))/rem)/rem; if(pap>.5){ p.y=max(p.y,.12); p.x+=sin(a*5.+position.x*9.)*.12; }
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(info.z*uSchaal/-mv.z*mix(1.-u*.5,abs(cos(a*6.+snel.x*3.))*.6+.4,pap),1.5,uSchaal*.05);
      vS=pap; vK=vec4(kleur,mix(mix(pow(1.-u,1.3),1.-smoothstep(.75,1.,u),pap),pow(1.-u,.9)*(.75+.25*sin(a*17.+snel.x*31.+snel.z*17.)),wil)); }`,
    fragmentShader: `varying vec4 vK; varying float vS; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      gl_FragColor=vec4(mix(vK.rgb*(smoothstep(.45,.15,d)*1.35+pow(1.-d,2.)*.6),vK.rgb,vS),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float s=vK.a*mix(1.,smoothstep(1.,.75,d),vS); gl_FragColor=vec4(gl_FragColor.rgb*s,s*vS); }` }));
  p.frustumCulled = false; p.renderOrder = 6; scene.add(p);
}
const kV = new THREE.Color();
function schiet(p, vx, vy, vz, kleur, leven, maat, soort, wacht = 0) {
  const i = vonk.i = (vonk.i + 1) % vonk.n; if (vonk.van < 0) vonk.van = i; vonk.aantal++; kV.set(kleur);
  vonk.a.position.setXYZ(i, p.x, p.y, p.z); vonk.a.snel.setXYZ(i, vx, vy, vz); vonk.a.kleur.setXYZ(i, kV.r, kV.g, kV.b); vonk.a.info.setXYZW(i, uTijd.value + wacht, leven, maat, soort); vonk.vers = true;
}
const willekeur = (a, b) => a + Math.random() * (b - a), pak = l => l[Math.floor(Math.random() * l.length)];
const SPRANKEL = ['#ffe9a8', '#fff6dc', '#ffd46a', '#ffffff']; // altijd goud en wit, nooit bonte snippers
function regenVonken(p, n, kleuren, kracht = 7) { kleuren = SPRANKEL; for (let i = 0; i < n; i++) { const a = willekeur(0, TAU), k = willekeur(.2, 1) * kracht; schiet(p, Math.sin(a) * k, willekeur(.1, 1) * kracht, Math.cos(a) * k, pak(kleuren), willekeur(1.6, 3.2), willekeur(.12, .26), 1); } }

/* ---------- Vuurwerk ---------- */
const pijlen = []; const flits = new THREE.PointLight('#fff', 0, 130, 1.4); flits.position.set(0, 24, 0); const fz = flits.clone(); scene.add(fz); /* flits is wat het vuurwerk vraagt, fz is het licht zelf: dat loopt er vloeiend naartoe, zodat het landschap nooit in een beeld verspringt */ let flitsTijd = -9;
const VUURKLEUR = [['#ff2a22', '#ffc46a'], ['#26f06a', '#eaffb0'], ['#2f86ff', '#cfe8ff'], ['#ff3fb4', '#ffc4ea'], ['#ffae1f', '#ffe39a'], ['#8a4dff', '#5fe6ff'], ['#cfdcff', '#ffffff'], ['#ffd98c', '#fff8e6']]; // de laatste twee, zilver en champagne, zijn voor nieuwjaar
const vP = new V3(), vV = new V3(), vR = new V3(), vO = new V3(), DICHT = mobiel ? .62 : 1;
function lanceer(vorm, p, kleur, s = 1, na = 1) { // vuurpijl: een vonkenspoor omhoog, de knal volgt na `na` seconden
  if (vorm === 'komeet') { for (let q = -2; q <= 2; q++) { const n = Math.round(30 * DICHT), x0 = p.x + q * 2.2, x1 = p.x + q * 7.5 * s, top = p.y - Math.abs(q) * 3; for (let i = 0; i < n; i++) { const u = i / n, b = 1 - (1 - u) ** 2; vP.set(meng(x0, x1, u), meng(5, top, b), p.z); for (let j = 0; j < 2; j++) schiet(vP, willekeur(-.5, .5), willekeur(-1.6, .2), willekeur(-.5, .5), j ? '#fff2cc' : kleur[0], willekeur(.7, 1.3), .55 - j * .15, 2, na - .9 + u * 1.5); } } pijlen.push({ t: uTijd.value + na + .6, p: p.clone(), vorm: 'spat', kleur, s }); return; }
  const n = Math.round(24 * DICHT); for (let i = 0; i < n; i++) { const u = i / n, b = 1 - (1 - u) ** 1.8; vP.set(p.x + Math.sin(u * 9 + p.x) * .25 * (1 - u), meng(5, p.y, b), p.z); schiet(vP, willekeur(-.4, .4), willekeur(-1.4, 0), willekeur(-.4, .4), i % 3 ? '#ffd08a' : '#fff4d8', .55 + u * .3, .34, 2, na * (.05 + .93 * u)); }
  pijlen.push({ t: uTijd.value + na, p: p.clone(), vorm, kleur, s });
}
function knal({ p, vorm, kleur: [k1, k2], s }) {
  if (vorm !== 'spat' && vorm !== 'klein') { schiet(p, 0, 0, 0, k1, .5, 4.5 * s, 0); schiet(p, 0, 0, 0, k2, .3, 2.6 * s, 0); } // zachte gloed in het hart van de knal
  vR.setFromMatrixColumn(camera.matrixWorld, 0); vO.setFromMatrixColumn(camera.matrixWorld, 1); const t = uTijd.value;
  if (t - flitsTijd > .45 && vorm !== 'spat' && vorm !== 'klein') { flitsTijd = t; flits.color.set(k1); flits.position.copy(p); flits.intensity = 820 * s * (sfeerNaam === 'dag' ? .3 : 1); } // hooguit twee zachte lichtgolven per seconde
  const N = n => Math.max(4, Math.round(n * DICHT)), staart = (v, kl, leven, maat, soort, n, stap) => { for (let j = 0; j < n; j++) schiet(p, v.x, v.y, v.z, kl, leven * (1 - j * .03), maat * 1.7 * (1 - j / n * .7), soort, j * stap); };
  const knetter = (r, n, w0, w1) => { for (let i = 0; i < N(n); i++) { vV.randomDirection().multiplyScalar(willekeur(.35, 1) * r).add(p); vV.y -= 1.5; schiet(vV, 0, -1, 0, '#fff6dc', willekeur(.14, .34), willekeur(.6, 1), 0, willekeur(w0, w1)); } };
  if (vorm === 'hart' || vorm === 'ster') {
    const n = N(130); for (let q = 0; q < n; q++) { const a = q / n * TAU;
      if (vorm === 'hart') vV.copy(vR).multiplyScalar(16 * Math.sin(a) ** 3).addScaledVector(vO, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)).multiplyScalar(.75 * s);
      else { const h = Math.floor(q / n * 10), f = q / n * 10 - h, r = k => k % 2 ? 5 : 12.5, A = k => k / 10 * TAU; vV.copy(vR).multiplyScalar(meng(Math.sin(A(h)) * r(h), Math.sin(A(h + 1)) * r(h + 1), f)).addScaledVector(vO, meng(Math.cos(A(h)) * r(h), Math.cos(A(h + 1)) * r(h + 1), f)).multiplyScalar(s); }
      staart(vV, k1, willekeur(2.2, 2.7), .85, 0, 3, .055); }
    knetter(5 * s, 26, .2, .9);
  } else if (vorm === 'ring') {
    const n = N(64); for (let q = 0; q < n; q++) { const a = q / n * TAU; vV.copy(vR).multiplyScalar(Math.sin(a) * 13 * s).addScaledVector(vO, Math.cos(a) * 5.5 * s); vV.z += Math.cos(a) * 9 * s; staart(vV, k1, willekeur(2, 2.5), .85, 0, 4, .05); }
    for (let q = 0; q < N(60); q++) { vV.randomDirection().multiplyScalar(willekeur(4, 6) * s); schiet(p, vV.x, vV.y, vV.z, k2, willekeur(1.5, 2.1), .7, 0); }
  } else if (vorm === 'goud') { // treurwilg: lange gouden slierten die traag uitzakken
    for (let q = 0; q < N(52); q++) { vV.randomDirection().multiplyScalar(willekeur(8.5, 12.5) * s); vV.y = vV.y * .8 + 3 * s; staart(vV, q % 5 ? '#ffc65a' : '#ffe6a6', willekeur(3, 4), .78, 2, 9, .085); } knetter(9 * s, 60, 1.6, 3);
  } else if (vorm === 'chrysant') { // fijne stralen tot aan de rand, met een lichte punt
    for (let q = 0; q < N(74); q++) { vV.randomDirection().multiplyScalar(willekeur(12, 13.5) * s); staart(vV, q % 3 ? k1 : k2, willekeur(2.4, 3), .8, 2, 7, .06); schiet(p, vV.x * 1.04, vV.y * 1.04, vV.z * 1.04, k2, willekeur(2, 2.6), 1.1, 2); } knetter(9 * s, 40, 1.3, 2.4);
  } else if (vorm === 'palm') {
    for (let q = 0; q < N(15); q++) { const a = q / N(15) * TAU + .2, o = willekeur(.45, 1.15); vV.set(Math.sin(a) * Math.cos(o), Math.sin(o) * 1.05, Math.cos(a) * Math.cos(o)).multiplyScalar(15 * s); staart(vV, q % 2 ? k1 : '#ffcf73', willekeur(2.8, 3.3), 1.15, 2, 15, .055); } knetter(7 * s, 24, 1.2, 2);
  } else if (vorm === 'klein') { // ver weg, boven de heuvels
    for (let q = 0; q < N(46); q++) { vV.randomDirection().multiplyScalar(willekeur(6.5, 8) * s); schiet(p, vV.x, vV.y, vV.z, q % 3 ? k1 : k2, willekeur(1.5, 2.1), 1.5 * s, 0); } knetter(5 * s, 10, .7, 1.4);
  } else if (vorm === 'spat') { for (let q = -2; q <= 2; q++) { vP.set(p.x + q * 7.5 * s, p.y - Math.abs(q) * 3, p.z); for (let j = 0; j < N(26); j++) { vV.randomDirection().multiplyScalar(willekeur(2.5, 5)); schiet(vP, vV.x, vV.y, vV.z, j % 2 ? k1 : k2, willekeur(.9, 1.5), .55, 0); } }
  } else { // pioen: dubbele bol met kern en geknetter
    for (let q = 0; q < N(120); q++) { vV.randomDirection().multiplyScalar(willekeur(10.5, 12.5) * s); staart(vV, q % 4 ? k1 : k2, willekeur(2, 2.7), .9, 0, q % 3 ? 1 : 4, .05); }
    for (let q = 0; q < N(44); q++) { vV.randomDirection().multiplyScalar(willekeur(4, 5.5) * s); schiet(p, vV.x, vV.y, vV.z, k2, willekeur(1.4, 2), .8, 0); } knetter(8 * s, 44, 1.1, 2);
  }
}
function zetVuurwerk(dt) {
  { const doel = Math.min(flits.intensity, VS.flMax), v = n => 1 - Math.exp(-dt * n); if (fz.intensity < 4) { fz.color.copy(flits.color); fz.position.copy(flits.position); } else { fz.color.lerp(flits.color, v(5)); fz.position.lerp(flits.position, v(5)); } fz.intensity += (doel - fz.intensity) * (doel > fz.intensity ? v(9) : v(12)); }
  flits.intensity *= Math.exp(-dt * 3.2); // zacht uitdoven, geen stroboscoop
  for (let j = pijlen.length - 1; j >= 0; j--) if (uTijd.value >= pijlen[j].t) knal(pijlen.splice(j, 1)[0]);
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
    { const dx = c.p.x - VIJVER.x, dz = c.p.z - VIJVER.z, l = Math.hypot(dx, dz) || 1; if (l < 8.3) { c.v.x += (dx / l * 6 - c.v.x) * Math.min(1, dt * 7); c.v.z += (dz / l * 6 - c.v.z) * Math.min(1, dt * 7); } } /* geen pakjes op het ijs, daar wordt geschaatst */ c.v.y -= 13 * dt; c.p.addScaledVector(c.v, dt); const g = bodem(c.p.x, c.p.z), y = g.y + c.s * .5;
    if (c.p.y < y) { c.p.y = y; if (c.v.y < -1.6) { c.v.y *= -.48; c.v.x = c.v.x * .7 + g.nx * 3; c.v.z = c.v.z * .7 + g.nz * 3; c.d.multiplyScalar(.6); if (-c.v.y < 9 && c.t < 6) regenVonken(new V3(c.p.x, g.y + .1, c.p.z), 4, ['#ffffff'], 2.4); } else { c.v.y = 0; const w = Math.exp(-dt * 5); c.v.x = g.nx ? g.nx * 3 : c.v.x * w; c.v.z = g.nz ? g.nz * 3 : c.v.z * w; c.d.multiplyScalar(w); c.r.x += (Math.round(c.r.x / (Math.PI / 2)) * Math.PI / 2 - c.r.x) * Math.min(1, dt * 9); c.r.z += (Math.round(c.r.z / (Math.PI / 2)) * Math.PI / 2 - c.r.z) * Math.min(1, dt * 9); } }
    c.r.x += c.d.x * dt; c.r.y += c.d.y * dt; c.r.z += c.d.z * dt;
  }
  cadeauMesh.count = cadeaus.length;
  cadeaus.forEach((c, i) => { const s = c.s * (c.t > 24 ? klem((26 - c.t) / 2, .001, 1) : 1) * (1 + Math.sin(c.t * 5) * .04); cadeauMesh.setMatrixAt(i, maakM(mD, c.p.x, c.p.y, c.p.z, c.r.x, c.r.y, c.r.z, s)); cadeauMesh.setColorAt(i, kV.set(c.k)); });
  cadeauMesh.instanceMatrix.needsUpdate = true; cadeauMesh.instanceColor.needsUpdate = true;
}

/* ---------- Stuiterende gebouwen na een tik ---------- */
const veren = new Map();
function stuiter(n, kracht = .3) { veren.set(n, { t: 0, k: kracht }); }
function zetVeren(dt) { for (const [n, v] of veren) { v.t += dt; uStuiter.value[n] = v.t > 1.8 ? 0 : v.k * Math.exp(-3.2 * v.t) * Math.sin(v.t * 15); if (v.t > 1.8) veren.delete(n); } }

/* ---------- Vlucht van de slee: aanloop, opstijgen, twee ronden, landen en uitrijden ---------- */
const sleeRichting = new V3(1, 0, 0), sA = new V3(), sB = new V3(), sR = new V3(), sU = new V3(), TOP = 17.4;
// Stand op de route: neus volgt de baan, in de lucht leunt alles naar binnen, met een schroef in de tweede ronde
function frame(l, uit, plek = sA) {
  const op = opRoute(l, plek); opRoute(l + .35, sR); opRoute(l - .35, sB); sR.sub(sB).normalize();
  const lucht = glad(.03, .3, op), rol = (baan.show ? 0 : glad(.55, .61, l / baan.L) * TAU) + (Math.sin(uTijd.value * 1.3 - l * .02) * .07 - (baan.show ? .3 * glad(.5, 1, slee.tempo) : .2)) * lucht;
  sU.set(0, 1, 0).addScaledVector(sR, -sR.y).normalize(); const zij = sB.crossVectors(sR, sU); uit.makeBasis(sR, sU, zij); uit.multiply(rZm.makeRotationX(rol)).setPosition(plek); return op;
}
/* Tijdens de show staat de slee niet in het dorp. Hij verdwijnt zodra de regie begint, en buiten beeld. Enkel tijdens zijn passage is hij te zien, en na de show komt hij landen */
function sleeInShow() {
  const t = kshow.t; if (!kshow.aan) { if (!slee.schuil) return; const B = SHOWVLUCHT; if (slee.t < 0) { let l = B.L - 80; for (; l > B.L - 260; l -= 6) { if (![-6, 0, 6, 14].some(q => { opRoute(l + q, sA, B); return opScherm(sA.x, sA.y, sA.z); })) break; } slee.wacht = (slee.wacht || 0) + 1 / 60; if (l <= B.L - 260 && slee.wacht < 2) return; slee.l = l; slee.tijd = 0; } slee.wacht = 0; slee.schuil = false; baan = B; slee.t = slee.l / B.L; return; }
  if (!slee.schuil) { const P = slee.position; if (t < PASSAGE.weg || t < PASSAGE.op && (zicht !== 'show' || [slee.position, ...rijP.map(q => q.p)].some(q => opScherm(q.x, q.y + 1, q.z)))) return; slee.schuil = true; slee.t = -1; slee.l = 0; baan = VLUCHT; }
  const bezig = t >= PASSAGE.op - 1 && t < PASSAGE.af; if (bezig && slee.t < 0) { baan = SHOWVLUCHT; slee.t = .5; slee.vaart = 1; } else if (!bezig && slee.t >= 0) { baan = VLUCHT; slee.t = -1; slee.l = 0; }
}
function roepKerstman() { if (slee.t >= 0 || slee.schuil) return false; baan = VLUCHT; slee.t = 0; slee.l = 0; slee.tijd = 0; slee.klok = 1.5; return true; }
function zetSlee(dt) {
  const FS = VS.slee; if (!FS) sleeInShow(); else { slee.schuil = false; slee.t = -1; } const vliegt = slee.t >= 0; let v = 0; { const w = kshow.t - PASSAGE.stap - .5, l = kshow.aan ? w > 0 && kshow.t < PASSAGE.weg ? 2.4 * w * w : null : kman.soort === 'verhaal' ? film.F.slee : null; if (l !== null && !vliegt) { baan = VLUCHT; slee.l = l; v = kshow.aan ? 4.8 * w : 15; slee.film = true; paar.rijder.anker.visible = slee.deken.visible = true; } else if (slee.film) { slee.film = false; if (!vliegt) slee.l = 0; toonHem(); } }
  if (FS) { baan = FS.B; slee.l = FS.l; v = FS.v; slee.film = true; paar.rijder.anker.visible = slee.deken.visible = true; }
  if (vliegt && slee.schuil) { slee.l = PASSAGE.l(kshow.t); v = (PASSAGE.l(kshow.t + .02) - PASSAGE.l(kshow.t - .02)) / .04; slee.tijd += dt; slee.t = slee.l / baan.L; }
  else if (vliegt) {
    v = vaartOp(baan, slee.l, slee.tempo); slee.l += v * dt; slee.tijd += dt; slee.t = slee.l / baan.L;
    if (slee.t >= 1) { slee.t = -1; slee.l = 0; v = 0; baan = VLUCHT; if (zicht === 'slee') blijfBijSlee(); }
  }
  slee.op = frame(slee.l, sleeM); slee.dicht = slee.schuil && vliegt ? demp(kshow.t, 38.7, 39.4, 43.6, 44) : 0; { const nacht = glad(.05, 1, sfeer.ster); uWarm.value = nacht * (slee.t < 0 ? .62 : meng(.62, .95, slee.op)) * (.94 + .06 * Math.sin(uTijd.value * 2.3)); for (const q of slee.lampen) q.material.uniforms.uMaat.value = (q.maat ??= q.material.uniforms.uMaat.value) * (1 + nacht * (.3 + .35 * slee.op)); } slee.position.copy(sA); sleeRichting.copy(sR); slee.quaternion.setFromRotationMatrix(sleeM); slee.scale.setScalar(VLUCHT.S);
  slee.staart.visible = slee.op > .5; zetRijder(dt); zetRendieren(dt, slee.dicht ? Math.max(v, 3.4) : v); zetTeugels(); zetSleeSchaduw();
  { const uit = slee.schuil && (slee.t < 0 || kshow.t < PASSAGE.op); const D = slee.delen ||= [slee, riem, ...Object.values(kudde)]; if (uit !== !!slee.wasUit) for (const m of D) m.visible = !uit; if (uit) sleeSchaduw.visible = false; slee.wasUit = uit; if (uit) return; }
  if (slee.t < 0 && !FS) return;
  if (slee.op > .25 && Math.random() < dt * 40) schiet(slee.position.clone().addScaledVector(sleeRichting, -2.5), willekeur(-1, 1), willekeur(-1, .5), willekeur(-1, 1), pak(['#ffd58a', '#fff2cf', '#ff9ad0', '#9ad8ff']), 1.6, .5, 0);
  { const spoor = kshow.aan ? 34 : 16 * glad(.05, 1, sfeer.ster); if (slee.op > .5 && spoor > .5) for (let i = 0; i < 4; i++) if (Math.random() < dt * spoor * (1 - .4 * slee.dicht)) schiet(slee.position.clone().addScaledVector(sleeRichting, willekeur(-3.4, -2.4)).add(new V3(willekeur(-.5, .5), willekeur(-.3, .6), willekeur(-.5, .5))), willekeur(-.7, .7), willekeur(-.3, .9), willekeur(-.7, .7), pak(['#ffc65a', '#ffe6a6', '#fff4d8']), willekeur(2, 3.6), willekeur(.35, .8) * (1 - .55 * slee.dicht), 2); } // sterrenspoor
  if (slee.op < .3 && Math.random() < v * dt * 3) schiet(slee.position.clone().add(new V3(willekeur(-.8, .8), .15, willekeur(-.8, .8))), willekeur(-1.5, 1.5), willekeur(.8, 2.4), willekeur(-1.5, 1.5), '#ffffff', 1.1, .22, 1); // opstuivende sneeuw
  if (!baan.show && (slee.klok -= dt) < 0 && slee.op > .97) { slee.klok = .45; gooiCadeau(slee.position.clone().add(new V3(0, -1, 0)), sleeRichting.clone().multiplyScalar(5).add(new V3(willekeur(-3, 3), 1, willekeur(-3, 3)))); }
}

/* ---------- Aftelbord aan de poort ---------- */
const bord = { c: document.createElement('canvas'), oud: '' };
{
  bord.c.width = 1024; bord.c.height = 288; bord.g = bord.c.getContext('2d'); bord.t = new THREE.CanvasTexture(bord.c); bord.t.colorSpace = THREE.SRGBColorSpace; bord.t.anisotropy = 4;
  const b = new Bouw(), g = new THREE.Group(); b.geo(new RoundedBoxGeometry(5, 1.55, .3, 2, .12), '#6b4630', 0, 0, 0); b.sneeuw(4.9, .3, .5, 0, .72, 0); for (const s of [-1, 1]) b.cil(.03, .03, 1, s * 1.7, .7, 0, '#2c3a3a', 6); b.klaar(g, false, popMat);
  for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 1.32), new THREE.MeshBasicMaterial({ map: bord.t })); m.rotation.y = s; m.position.set(0, 0, s ? -.17 : .17); g.add(m); }
  g.position.set(0, 5, 14.2); scene.add(g); bord.groep = g;
}
// Oudejaarsavond: op het bord staat eerst de vraag, en dan telt het mee met de cijfers in de lucht, met vuurwerk op de achtergrond. Zonder show telt het gewoon verder op de klok
const BORDVAN = -16.6, bordStand = () => kshow.aan && kshow.S?.van && kshow.T > BORDVAN && kshow.T < .8 ? kshow.T < -10.1 ? 'Tellen jullie mee?' : Math.max(0, Math.ceil(-kshow.T - .1)) : null;
function bordTelt() {
  const n = bordStand(), V = bord.vuur; if (n === null) { if (V?.aan) { V.aan = false; for (const m of V.m) m.visible = false; bord.groep.scale.setScalar(1); bord.oud = ''; } return false; }
  if (!V) { const c = document.createElement('canvas'); c.width = 1024; c.height = 288; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; const F = maakBordvuur({ THREE, breed: 4.7, hoog: 1.32, tekst: t }); bord.vuur = { ...F, g: c.getContext('2d'), t, oud: null, m: [0, Math.PI].map(s => { const m = F.maak(); m.rotation.y = s; m.position.set(0, 0, s ? -.18 : .18); bord.groep.add(m); return m; }) }; return bordTelt(); }
  if (!V.aan) { V.aan = true; for (const m of V.m) m.visible = true; } const T = kshow.T;
  if (V.oud !== n) { V.oud = n; const g = V.g; g.clearRect(0, 0, 1024, 288); g.textAlign = 'center'; g.lineJoin = 'round'; const zet = (w, y, lijn) => { g.strokeStyle = 'rgba(8,8,34,.9)'; g.lineWidth = lijn; g.strokeText(w, 512, y); g.fillText(w, 512, y); };
    if (typeof n === 'string') { g.fillStyle = '#ffe7a6'; pasTekst(g, n, 150, m => `600 ${m}px "Grenze Gotisch",Georgia,serif`, 940); zet(n, 190, 22); } else { g.fillStyle = n > 3 || !n ? '#ffdc84' : ['', '#ff6a52', '#ff9048', '#ffb44a'][n]; const w = String(n), F = m => `700 ${m}px "Alegreya Sans",Arial,sans-serif`; g.font = F(300); const q = g.measureText(w), m = 300 * 214 / (q.actualBoundingBoxAscent + q.actualBoundingBoxDescent); g.font = F(m); const k = g.measureText(w); zet(w, 144 + (k.actualBoundingBoxAscent - k.actualBoundingBoxDescent) / 2, 28); } V.t.needsUpdate = true; }
  const u = typeof n === 'number' ? T + 10.1 - Math.floor(T + 10.1) : 9, p = rustig ? 0 : glad(0, .1, u) * Math.exp(-u * 3.6); V.uT.value = rustig ? T * .4 : T; V.uN.value = meng(3, 7, glad(BORDVAN, -5, T)); V.uP.value = p; V.uA.value = glad(BORDVAN, BORDVAN + .7, T); bord.groep.scale.setScalar(1 + .07 * p); return true;
}
function zetBord() {
  if (bordTelt()) return;
  if (kshow.tel) { const g = bord.g; if (bord.oud === 'tel' + kshow.tel) return; bord.oud = 'tel' + kshow.tel; g.fillStyle = periode().soort === 'nieuwjaar' || kshow.S?.van ? '#14204f' : '#7d1022'; g.fillRect(0, 0, 1024, 288); g.strokeStyle = '#e8b54a'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 264); g.textAlign = 'center'; g.fillStyle = '#ffe08a'; g.font = '700 290px "Alegreya Sans",Arial,sans-serif'; g.fillText(kshow.tel, 512, 238); bord.t.needsUpdate = true; return; }
  if (bord.verhaal) { if (bord.oud === 'verhaal') return; bord.oud = 'verhaal'; const g = bord.g; g.fillStyle = '#7d1022'; g.fillRect(0, 0, 1024, 288); g.strokeStyle = '#e8b54a'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 264); for (let j = 0; j < 5; j++) { const R = j % 2 ? 42 : 66; g.fillStyle = j % 2 ? '#fff3dc' : '#f0c36a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? R * .45 : R; g[i ? 'lineTo' : 'moveTo'](152 + j * 180 + Math.sin(a) * r, 148 - Math.cos(a) * r); } g.fill(); } bord.t.needsUpdate = true; return; } // tijdens een verhaal sterren in plaats van de klok
  const k = window.aftellen(), sleutel = JSON.stringify(k); if (sleutel === bord.oud) return; bord.oud = sleutel; const g = bord.g;
  g.fillStyle = periode().soort === 'nieuwjaar' || kshow.S?.van ? '#14204f' : '#7d1022'; g.fillRect(0, 0, 1024, 288); g.strokeStyle = '#e8b54a'; g.lineWidth = 8; g.strokeRect(12, 12, 1000, 264); g.textAlign = 'center'; g.fillStyle = '#fff3dc';
  if (k.feest) { const P_ = periode(), wens = P_.groet.replace('!', '') + (P_.soort === 'nieuwjaar' ? ' ' + P_.jaar : ''); pasTekst(g, wens, 130, m => `600 ${m}px "Grenze Gotisch",Georgia,serif`, 930); g.fillText(wens, 512, 186); }
  else [[k.d, 'dagen'], [k.u, 'uur'], [k.m, 'min'], [k.s, 'sec']].forEach(([w, n], i) => { const x = 140 + i * 248; g.fillStyle = '#fff3dc'; g.font = '700 158px "Alegreya Sans",Arial,sans-serif'; g.fillText(w, x, 168); g.fillStyle = '#f0c36a'; g.font = '700 58px "Alegreya Sans",Arial,sans-serif'; g.fillText(n, x, 240); });
  bord.t.needsUpdate = true;
}

await adem(17);
/* ---------- Warme gloed op de sneeuw ---------- */
const wegwijzers = maakWegwijzers({ THREE, Bouw, scene, hoogte, vastMat, raakvlak, lampjes, gloedPlekken, mergeGeometries, volg: () => wegwijzers.kermis }); // zie wegwijzer.js
const gloedMat = regie(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 }), 'gloed', 'floor(wT.xz*.12)', '.0');
let gloedMesh;
{
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  v.addColorStop(0, '#ffffff'); v.addColorStop(.35, '#8a8a8a'); v.addColorStop(.7, '#2a2a2a'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); gloedMat.map = new THREE.CanvasTexture(c);
  gloedMesh = new THREE.Mesh(mergeGeometries(gloedPlekken.map(([p, r, , y = 0, f = 1]) => { const q = new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2).translate(p.x, .09 + y, p.z); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(f), 3)); return q; })), gloedMat); scene.add(gloedMesh);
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
    transparent: true, depthWrite: false, uniforms: { uTijd, uSchaal, uTrein, uRook, uT1 },
    vertexShader: `attribute vec2 d; uniform float uTijd,uSchaal; uniform vec3 uTrein; uniform vec4 uT1; varying float vA;
      void main(){ float trein=d.y, duur=mix(7.,3.4,trein), u=fract(uTijd/duur+d.x), s=u*duur; vec3 p=position;
      if(trein>.5){ float a=uTrein.x+1.65/uTrein.z-uTrein.y*s; p=vec3(sin(a)*uTrein.z,3.3,cos(a)*uTrein.z); }
      p.y+=s*mix(.62,.8,trein); p.x+=u*u*2.6+sin(s*1.3+d.x*40.)*.14*s*.5; p.z+=sin(s+d.x*70.)*.12*s*.4;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min((.45+u*1.9)*uSchaal/-mv.z,260.);
      vA=smoothstep(0.,.1,u)*pow(1.-u,1.5)*.42*(1.-.72*trein*clamp(uT1.x,0.,1.)); /* in de show een dunne pluim, zodat het publiek erachter zichtbaar blijft */ }`,
    fragmentShader: `varying float vA; uniform vec3 uRook; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d)*vA; if(a<.004) discard; gl_FragColor=vec4(uRook,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  })); p.frustumCulled = false; scene.add(p);
}

/* ---------- Vallende sneeuw ---------- */
let vlokken; const uDrift = { value: new V3() }, uSneeuw = { value: 1 }, uDoel = { value: new V3() }, uVlok = { value: new THREE.Color('#fff') }, uVrij = { value: 4 }; // uVrij: tussen de camera en waar ze naar kijkt hangt van dichtbij geen vlok, dus nooit een bolletje voor een gezicht
{
  const n = mobiel ? 2400 : 3600, pos = new Float32Array(n * 3), w = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.set([Math.random() * 90, Math.random() * 46, Math.random() * 90], i * 3); w[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('w', new THREE.BufferAttribute(w, 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTijd, uSchaal, uDrift, uSneeuw, uDoel, uVlok, uVrij },
    vertexShader: `attribute float w; uniform float uTijd,uSchaal,uSneeuw,uVrij; uniform vec3 uDoel,uDrift; varying float vA;
      void main(){ vec3 p=position; p.y-=uDrift.y*(1.5+w*1.6); p.x+=uDrift.x*(.6+w*.8)+sin(uTijd*.8+w*50.)*.7; p.z+=cos(uTijd*.6+w*90.)*.6;
      vec3 b=vec3(90.,46.,90.), o=uDoel-vec3(45.,0.,45.); o.y=-1.; p=o+mod(p-o,b);
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp((.11+w*.11)*uSchaal/-mv.z,1.4,22.);
      vA=step(fract(w*7.31),uSneeuw)*smoothstep(uVrij*.8,uVrij*1.5,-mv.z)*.85*(1.-step(abs(p.x),4.1)*step(abs(p.z+24.4),9.4)*step(p.y,10.)); /* niet in de kerk */ }`,
    fragmentShader: `varying float vA; uniform vec3 uVlok; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.35,d)*vA; if(a<.01) discard; gl_FragColor=vec4(uVlok,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  })); p.frustumCulled = false; p.renderOrder = 5; scene.add(p); vlokken = p;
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
const slee = new THREE.Group(); slee.t = -1; slee.l = 0; slee.op = 0; slee.tempo = 1; slee.dicht = 0;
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
  slee.lampen = [lampjes(licht, slee, .5, .4, .09)]; const kl = []; for (const q of [-1, 1]) for (let i = 0; i <= 14; i++) { const x = meng(1.14, -1.1, i / 14), y = rand.reduce((m, p) => Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)[1] - .06 - Math.abs(Math.sin(i / 14 * Math.PI * 3)) * .13; kl.push({ p: new V3(x, y, q * (W + .14)), k: BONT[i % 5] }); } slee.lampen.push(lampjes(kl, slee, .07));
  const st = []; for (let i = 0; i < 60; i++) st.push({ p: new V3(-1.9 - rnd(1) ** 1.4 * 11, .7 + rnd(-1, 1) * .4, rnd(-1, 1)), k: kies(['#ffd58a', '#fff2cf', '#ffb84a']) }); slee.staart = lampjes(st, slee, .16); slee.lampen.push(slee.staart);
  slee.add(paar.rijder.anker); paar.rijder.anker.position.set(-.06, .06, 0); paar.rijder.anker.rotation.set(0, Math.PI / 2, 0); paar.rijder.anker.scale.setScalar(.98);
}
const rV = new V3(), rL = new V3(), voetR = new THREE.Quaternion();
function zetRijder(dt) { // zit op de bank met in elke hand een teugel; zwaait hij, dan neemt de linkerhand ze allebei
  const p = paar.rijder, { zetArm, zetLijf, zetBeen, veer } = paar, t = uTijd.value, vliegt = slee.t >= 0 || slee.film; slee.vaart = klem((slee.vaart || 0) + (vliegt ? dt : -dt) / 1.4, 0, 1); if (!p.anker.visible) return;
  const g = glad(0, 1, slee.vaart), l = slee.l / baan.L, spreekt = voor.naam === 'vlucht' || hoRoep() >= 0, praat = spreekt ? paar.praat : 0, la = spreekt ? paar.lach : 0, lw = veer(p, 'lach', la, dt, 2.2); p.praatNu = veer(p, 'praat', praat, dt, 3.2, .6);
  // stand van de slee: neigt hij omhoog of opzij, dan houdt het lijf wat tegen, met vertraging
  const e = sleeM.elements, hel = Math.asin(klem(sleeRichting.y, -1, 1)), rol = Math.atan2(e[9], e[5]), wend = Math.atan2(sleeRichting.x, sleeRichting.z), dw = Math.atan2(Math.sin(wend - (p.wend ?? wend)), Math.cos(wend - (p.wend ?? wend))) / Math.max(dt, .001); p.wend = wend; const bocht = veer(p, 'bocht', klem(dw, -1.4, 1.4) * g, dt, .9), schroef = !baan.show && l > .52 && l < .64;
  const pas = galop * TAU, hop = g * (Math.sin(pas * 1 - .6) * .5 + Math.sin(pas * 2.0 + .4) * .16), adem = ademhaling(t, .22 + g * .06), w = { volg: .34, y: hop * .012 - .004, yh: 5, x: -bocht * .012, xh: 1.4 };
  // vooruit kijken, naar het dorp onder hem en af en toe naar wie meekijkt; wachtend naar voorbijgangers
  const blok = Math.floor(t / 3.1), r = toeval(blok * 5 + 2); if (vliegt) { if (r < .42) rL.copy(slee.position).addScaledVector(sleeRichting, 16).setY(slee.position.y + sleeRichting.y * 12 + 1); else if (r < .72) rL.set(0, 2, 0); else rL.copy(camera.position); } else if (r < .45 && camera.position.distanceTo(slee.position) < 26) rL.copy(camera.position); else { rL.copy(slee.position).addScaledVector(sleeRichting, 8); rL.x += (toeval(blok) - .5) * 14; rL.z += (toeval(blok + 40) - .5) * 14; rL.y = 1.4; }
  const zw = vliegt ? slee.dicht > .35 || slee.t > .22 && slee.t < .86 && !schroef && slee.t * 29 % 11 < 2.4 : t % 13 > 3 && t % 13 < 7; if (zw && (slee.dicht > .35 || camera.position.distanceTo(slee.position) < 40)) rL.copy(camera.position); w.blik = rL;
  w.bx = .02 + hel * .42 - lw * .1 + hop * .018 + p.praatNu * .02; w.bz = -bocht * .07 + klem(rol, -.4, .4) * .12; w.tw = 0; w.adem = adem * .016; w.buik = la * praat * .045 + hop * .006; w.schouder = la * praat * .03 + Math.max(0, hop) * .006; w.hx = -lw * .1 + p.praatNu * (la ? -.05 : .06); w.toe = lw * .55; w.bh = 1.1; w.kh = .85; zetLijf(p, dt, w); veer(p, 'slinger', 0, dt);
  for (const k of [0, 1]) { const q = k ? 1 : -1; rV.set(q * .165, .435, .5).sub(p.bekken.position); rV.applyQuaternion(voetR.copy(p.bekken.quaternion).invert()); zetBeen(p, k, rV.clone(), voetR.clone(), .12); }
  // teugels: handen geven mee met de galop, trekken in de bocht aan één kant en gaan omhoog bij het opstijgen
  const ruk = g * Math.max(0, Math.sin(t * 1.7 + Math.sin(t * .6))) ** 8 * .05; for (const k of [0, 1]) { const q = k ? 1 : -1; p.teugel.y[k] = veer(p, 'ty' + k, klem(hel, -.3, .6) * .09 + ruk + Math.sin(pas - .9 - k * .35) * .014 * g + Math.sin(t * .9 + k) * .004, dt, 3); p.teugel.z[k] = veer(p, 'tz' + k, Math.sin(pas - .3 - k * .35) * .022 * g - klem(bocht * -q, 0, 1) * .05 - ruk * .6, dt, 3); }
  p.los = zw; zetArm(p, 0, zw ? 'zwaai' : 'teugel', zw ? .75 : .85, t, dt); zetArm(p, 1, 'teugel', .6, t, dt);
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
let galop = 0; const voerDier = 5; // dit dier eet uit de hand van een elf
 const tuig = RENDIER.map(() => new THREE.Matrix4());
// Teugels en trekriemen: stukjes riem van de slee naar elk paar, elke beeldje opnieuw gespannen
const riem = new THREE.InstancedMesh(new THREE.CylinderGeometry(.02, .02, 1, 5), new THREE.MeshStandardMaterial({ color: '#3b1618', roughness: .7 }), 24); riem.frustumCulled = false; scene.add(riem);
const tA = new V3(), tB = new V3(), tQ = new THREE.Quaternion(), OP = new V3(0, 1, 0);
function zetTeugels() {
  let n = 0; const span = (a, b) => { const l = a.distanceTo(b); tB.subVectors(b, a).divideScalar(l || 1); riem.setMatrixAt(n++, rEm.compose(vH.addVectors(a, b).multiplyScalar(.5), tQ.setFromUnitVectors(OP, tB), sH.set(1, l, 1))); };
  slee.updateMatrixWorld(true); const rij = paar.waar === 'slee', palm = k => paar.rijder.h[k].localToWorld(new V3((k ? -1 : 1) * .03, -.075, 0)); // midden van de vuist
  const vuist = rij ? [palm(0), palm(1)] : [new V3(1.3, 1.15, -.12), new V3(1.3, 1.15, .12)].map(v => slee.localToWorld(v)); slee.greep = klem((slee.greep || 0) + (rij && paar.rijder.los ? 1 : -1) * .06, 0, 1); if (rij) vuist[0].lerp(vuist[1], glad(0, .5, slee.greep)); // zwaait de rechterhand, dan houdt de linker beide teugels
  for (const q of [0, 1]) {
    let vorig = slee.localToWorld(new V3(1.72, .86, q ? .5 : -.5)), teugel = vuist[q ? 0 : 1];
    if (rij) { const los = slee.worldToLocal(teugel.clone()), a = slee.localToWorld(new V3(los.x - .05, los.y - .13, los.z * .8)), b = slee.localToWorld(new V3(.3, 1.1, los.z * .5)); span(teugel, a); span(a, b); } // het losse eind valt op de deken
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
  const leg = (i, x, z, y, h, l, b) => { const g = hoogte(x, z), k = y < g - 3 ? .001 : klem(1 - (y - g) / 5, .001, 1); sleeSchaduw.setMatrixAt(i, rEm.compose(vH.set(x, g + .07, z), tQ.setFromAxisAngle(OP, h), sH.set(l * k, 1, b * k))); };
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
    const snuffel = (n === voerDier ? (.57 + .025 * Math.sin(t * 7) * demp(uTijd.value % 9.5, 1.6, 2.2, 5.8, 6.4)) * demp(uTijd.value % 9.5, .4, 1.8, 6.2, 7.8) : demp((t * .8 + n * 3.7) % 17, 2, 4, 8, 10)) * (1 - g);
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
  for (let l = -14; l <= 34; l += 2) for (const q of [-2.3, 2.3]) {
    if (l > 12 && l < 20 || l > -5 && l < 13 && (q < 0 || ![-4, 4, 10].includes(l))) continue; // de weg, het hek en de elfen
    const s = bij(l, q, () => { b.geo(new THREE.SphereGeometry(.2, 8, 5, 0, TAU, 0, Math.PI / 2), WIT, 0, -.03, 0); b.cil(.05, .07, .13, 0, .12, 0, GOUD, 8); b.bol(.065, 0, .29, 0, '#ffdf9a', {}, 'licht'); });
    licht.push({ p: new V3(s.x, s.y + .3, s.z), k: '#ffcf7a', f: l * .35 });
  }
  // zuurstokken met een dennenkoord, met openingen voor de elfen
  const stok = () => { for (let i = 0; i < 9; i++) { const u = i / 8, k = i % 2 ? '#f6ece0' : KERSTROOD, h = klem((u - .62) / .38, 0, 1) * Math.PI; b.cil(.055, .055, .15, (1 - Math.cos(h)) * .13, u < .62 ? u * 1.28 : .79 + Math.sin(h) * .14, 0, k, 8, { rz: -h }); } b.geo(new THREE.SphereGeometry(.17, 8, 5, 0, TAU, 0, Math.PI / 2), WIT, 0, -.02, 0); };
  const koord = (l1, l2, q) => { const n = 11; for (let i = 0; i <= n; i++) { const u = i / n, l = meng(l1, l2, u), s = strook(l, q), y = .56 - Math.sin(u * Math.PI) * .2; bij(l, q, () => { b.geo(new THREE.ConeGeometry(.075, .19, 6), i % 2 ? DENGROEN : '#2c7a50', 0, y, 0, { rz: 1.4 + i * .5, rx: i }); if (i % 4 === 2) b.bol(.055, 0, y - .07, .04, i % 8 === 2 ? '#e03048' : GOUD); }); if (i % 2) licht.push({ p: new V3(s.x, s.y + y + .02, s.z), k: BONT[i % 5], f: i }); } };
  for (const rij of [[-3.6, -1.6, .4, 2.4, 4.4, 6.4, 8.4, 10.4, 12]]) { for (const l of rij) bij(l, -2.35, stok); for (let i = 0; i < rij.length - 1; i++) koord(rij[i] + .1, rij[i + 1], -2.35); }
  for (const [l, q] of [[-5, -2.65], [9.4, -2.65]]) { // lantaarns aan beide uiteinden
    const s = bij(l, q, () => { b.cil(.15, .22, .3, 0, 0, 0, '#2c3a3a', 8); b.cil(.05, .07, 2, 0, .25, 0, '#2c3a3a', 6); b.cil(.24, .12, .1, 0, 2.2, 0, '#2c3a3a', 6); b.cil(.19, .12, .4, 0, 2.3, 0, '#ffd48c', 6, {}, 'licht'); b.cil(.03, .28, .2, 0, 2.7, 0, '#2c3a3a', 6); b.sneeuw(.4, .15, .4, 0, 2.8, 0); b.geo(new THREE.TorusGeometry(.16, .055, 6, 12), DENGROEN, 0, 1.75, .09); b.bol(.05, 0, 1.6, .15, '#e03040'); }); licht.push({ p: new V3(s.x, s.y + 2.5, s.z), k: '#ffc061', m: 1 });
  }
  // wegwijzer, van de weg en van boven goed leesbaar
  const bord = strook(3.45, -2.5);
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
  bij(6, 3.75, () => {
    b.geo(new RoundedBoxGeometry(1.25, .6, .7, 2, .09), '#d8b052', 0, .3, 0, { ry: .15 }); for (const x of [-.32, .32]) b.geo(new RoundedBoxGeometry(.05, .62, .72, 1, .02), '#8a5a38', x, .3, -x * .15, { ry: .15 });
    for (let i = 0; i < 26; i++) b.doos(.02, .02, .3 + toeval(i) * .3, (toeval(i + 40) - .5) * 1.7, i < 10 ? .59 : .03 + toeval(i + 9) * .04, (toeval(i + 80) - .5) * (i < 10 ? .6 : 1.7), i % 2 ? '#e3c063' : '#c99f43', { ry: toeval(i + 20) * 6, rx: (toeval(i + 60) - .5) * .5 });
  });
  bij(10.3, 3.35, () => { b.doos(1.5, .1, .6, 0, .2, 0, '#7a4e32'); for (const z of [-.3, .3]) b.doos(1.6, .36, .08, 0, .2, z, '#8a5a38', { rx: z * .5 }); for (const x of [-.78, .78]) { b.doos(.08, .4, .62, x, .18, 0, '#7a4e32'); b.doos(.1, .22, .5, x * .8, 0, 0, HOUT); } b.doos(1.44, .02, .54, 0, .46, 0, '#7fb2d6'); });
  // stapel cadeaus en een zak brieven, klaar om in te laden
  const pak1 = (l, q, y, m, h, k, s, dr) => bij(l, q, () => { b.doos(m, h, m, 0, y, 0, k); b.doos(m + .02, h + .02, m * .16, 0, y, 0, s); b.doos(m * .16, h + .02, m + .02, 0, y, 0, s); for (const w of [-1, 1]) b.bol(m * .13, w * m * .13, y + h + .03, 0, s, { schaal: [1.25, .7, .6] }); }, dr);
  [[2.2, 4.1, 0, .6, .48, '#3f77ad', '#ffffff', .1], [2.95, 4.3, 0, .62, .5, '#2f9d8a', '#ffe9a8', .9], [3.7, 4.05, 0, .66, .54, '#e0a63c', '#c22b3c', .4], [2.6, 4.2, .5, .46, .38, '#d8263a', '#ffe9a8', .3], [3.35, 4.2, .52, .44, .38, '#8f3f7a', '#ffd0dc', .7]].forEach(a => pak1(...a));
  bij(.95, 4.6, () => { // de postzak: een brede, ingezakte bodem in de sneeuw, plooien naar de dichtgeknoopte hals en brieven die eruit steken
    const vorm = [[.02, 0], [.4, 0], [.5, .05], [.545, .16], [.53, .32], [.46, .48], [.35, .61], [.255, .69], [.235, .735], [.29, .8], [.345, .88], [.325, .9], [.25, .8], [.2, .74]].map(q => new THREE.Vector2(...q)), z = new THREE.LatheGeometry(vorm, 32).rotateY(Math.PI), q = z.attributes.position;
    for (let i = 0; i < q.count; i++) { const h = q.getY(i), a = Math.atan2(q.getX(i), q.getZ(i)), f = 1 + Math.sin(a * 8) * .06 * klem((h - .22) * 2.6, 0, 1) + Math.sin(a * 2 + .7) * .045 * (1 - klem(h * 1.2, 0, 1)) + Math.sin(a * 5) * .02; q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f * .94); if (h > .5) q.setX(i, q.getX(i) + (h - .5) * .12); }
    z.computeVertexNormals(); { const N = z.attributes.normal, n = vorm.length, e = 32 * n; for (let i = 0; i < n; i++) { const w = [0, 1, 2].map(k => N.getComponent(i, k) + N.getComponent(e + i, k)), l = Math.hypot(...w) || 1; for (const j of [i, e + i]) N.setXYZ(j, w[0] / l, w[1] / l, w[2] / l); } } b.geo(z, '#b07c50', 0, -.02, 0); b.cil(.24, .24, .02, .035, .77, 0, '#4a2d1b', 16);
    b.geo(new THREE.TorusGeometry(.252, .024, 6, 22), KERSTROOD, .027, .715, 0, { rx: Math.PI / 2 }); for (const s of [-1, 1]) { b.geo(new THREE.TorusGeometry(.06, .02, 5, 10), KERSTROOD, .027 + s * .06, .715, .27, { rz: s * .6, schaal: [1.15, .8, 1] }); b.doos(.035, .17, .012, .027 + s * .05, .55, .285, KERSTROOD, { rz: s * .22 }); } b.bol(.028, .027, .715, .28, GOUD);
    b.met(.02, .24, .545, 0, () => { b.doos(.25, .18, .012, 0, 0, 0, '#fbf3df'); b.doos(.05, .055, .006, .08, .105, .008, KERSTROOD); for (const y of [.05, .085]) b.doos(.1, .012, .006, -.045, y, .008, '#8a7a68'); }, -.2); // het adreskaartje
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .05 + (i % 3) * .06, k = ['#fffaf0', '#cfe2f3', '#f6c9cf', '#fff3c8', '#d6ecd2'][i % 5]; b.met(.035 + Math.sin(a) * r, .76 + (i % 2) * .03, Math.cos(a) * r, a, () => { b.doos(.2, .14, .012, 0, 0, 0, k); b.doos(.03, .03, .004, .07, .1, .008, '#c21f33'); }, Math.sin(i * 5) * .28, .1 + (i % 4) * .08); }
    for (const [x, z, r, k] of [[.6, .42, .5, '#fffaf0'], [-.52, .5, -.7, '#cfe2f3']]) { b.doos(.2, .014, .14, x, .004, z, k, { ry: r }); b.doos(.03, .016, .03, x + .06, .004, z - .03, '#c21f33', { ry: r }); } // twee brieven die ernaast gevallen zijn
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; b.geo(new THREE.SphereGeometry(1, 7, 5), WIT, Math.sin(a) * .5, -.01, Math.cos(a) * .47, { ry: a, schaal: [.25, .075 + (i % 3) * .018, .13] }); } // de sneeuw is er wat tegenaan gedrukt
  });
  { // zachte schaduw onder de postzak en de stapel cadeaus: zo staan ze zichtbaar op de sneeuw
    const plek = [[.95, 4.6, .8, .74], [2.3, 4.12, .5, .46], [2.95, 4.28, .52, .5], [3.62, 4.08, .52, .5]], m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), figuur.vlek.material, plek.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    plek.forEach(([l, q, w, d], i) => { const s = strook(l, q); m.setMatrixAt(i, M.compose(new THREE.Vector3(s.x, s.y + .045, s.z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.a), new THREE.Vector3(w, 1, d))); }); m.computeBoundingSphere(); scene.add(m);
  }
  // begin- en eindpunt van de drager. De sneeuwman die de elfen versieren, staat in het elfendorp
  for (const [x, z, h] of DRAAGPLEK) { // de twee stapeltjes: vrij in de sneeuw, naast de sneeuwrand van de vijver. Het blauwe pakje rust op de twee andere. Op .1, zoals de figuren: de warme gloed op de sneeuw ligt op .09 en zou anders over de onderkant schijnen
    b.met(x, .1, z, h, () => { for (const [px, py, pz, m, hh, k, l, dr] of [[-.29, 0, -.02, .5, .42, '#c22b3c', '#fff3dc', .08], [.29, 0, .05, .47, .42, '#2f7d57', '#ffe9a8', -.16], [.02, .42, .02, .37, .31, '#3f77ad', '#ffffff', .32]]) b.met(px, py, pz, dr, () => {
      b.doos(m, hh, m, 0, 0, 0, k); b.doos(m + .02, hh + .015, m * .17, 0, 0, 0, l); b.doos(m * .17, hh + .015, m + .02, 0, 0, 0, l); for (const w of [-1, 1]) b.bol(m * .14, w * m * .14, hh + .035, 0, l, { schaal: [1.25, .7, .6] }); }); });
  }
  { const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), figuur.vlek.material, DRAAGPLEK.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); DRAAGPLEK.forEach(([x, z, h], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(x, hoogte(x, z) + .1, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), h), new THREE.Vector3(.72, 1, .46)))); m.computeBoundingSphere(); scene.add(m); } // zachte schaduw: zo staan ze zichtbaar op de sneeuw
  { const s = strook(4, 2), l = new THREE.PointLight('#ffc07a', 48, 20, 1.9); l.position.set(s.x, s.y + 4.6, s.z); l.userData.i = 48; scene.add(l); puntLichten.push(l); }
  b.klaar(scene);
  lampjes(licht.filter(q => !q.m), scene, .15, .8, .03); lampjes(licht.filter(q => q.m), scene, .8, .15, .12);
  const gloed = mergeGeometries([[-4.8, -1.6, 2.4], [.6, .8, 3.2], [5.6, .4, 3], [10.8, .2, 3], [13, -1.8, 2.2]].map(([l, q, r]) => { const s = strook(l, q), v = new THREE.PlaneGeometry(r * 2, r * 2, 6, 6).rotateX(-Math.PI / 2).translate(s.x, 0, s.z), p = v.attributes.position, sterk = .4; for (let i = 0; i < p.count; i++) p.setY(i, hoogte(p.getX(i), p.getZ(i)) + .1); v.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(sterk), 3)); return v; }));
  scene.add(new THREE.Mesh(gloed, gloedMat));
}

/* ---------- Kerstelfen ---------- */
// Slanke elfen van ongeveer 1,2 m, met gewone lichaamsverhoudingen. Handen zoeken zelf hun plek (twee botjes per arm)
const elfen = [], elfDeel = {}, E = { heup: .615, dij: .285, scheen: .27, voet: .06, schouder: .945, breed: .1, arm: .2, pols: .175, palm: .045, nek: .985, kop: .87, pas: 1.12 };
{
  // Buis met wisselende dikte langs een vloeiende lijn: P = [x, y, z, straal], plat = verhouding diepte / breedte
  const slang = (b, P, seg, k, { ring = 10, plat = 1, rimpel = 0, dicht = true } = {}) => {
    ring = Math.max(4, Math.round(ring * .62)); if (seg > 1) seg = Math.max(2, Math.ceil(seg * .42)); // zuinig met driehoeken
    const lijn = new THREE.CatmullRomCurve3(P.map(p => new V3(p[0], p[1], p[2])), false, 'centripetal'), pos = [], idx = [], X = new V3(1, 0, 0), n = new V3(), m = new V3();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, c = lijn.getPoint(u), t = lijn.getTangent(u), f = u * (P.length - 1), j = Math.min(P.length - 2, Math.floor(f)), r = meng(P[j][3], P[j + 1][3], glad(0, 1, f - j) * .5 + (f - j) * .5); n.crossVectors(t, X); if (n.lengthSq() < 1e-4) n.set(0, 0, 1); n.normalize(); m.crossVectors(n, t).normalize();
      for (let q = 0; q < ring; q++) { const a = q / ring * TAU, w = r * (1 + rimpel * Math.sin(a * 3 + u * 19) * Math.sin(u * 23 + 1)); pos.push(c.x + (m.x * Math.cos(a) + n.x * Math.sin(a) * plat) * w, c.y + (m.y * Math.cos(a) + n.y * Math.sin(a) * plat) * w, c.z + (m.z * Math.cos(a) + n.z * Math.sin(a) * plat) * w); }
      if (i) for (let q = 0; q < ring; q++) { const a = (i - 1) * ring + q, d = (i - 1) * ring + (q + 1) % ring; idx.push(a, d, a + ring, d, d + ring, a + ring); }
    }
    if (dicht) { const e = pos.length / 3, a = lijn.getPoint(0), z = lijn.getPoint(1); pos.push(a.x, a.y, a.z, z.x, z.y, z.z); for (let q = 0; q < ring; q++) { idx.push(e, (q + 1) % ring, q, e + 1, seg * ring + q, seg * ring + (q + 1) % ring); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; // naar buiten laten wijzen
    const c0 = lijn.getPoint(.5 / seg), test = new V3().fromBufferAttribute(g.attributes.position, 0).sub(c0); if (test.x * N.getX(0) + test.y * N.getY(0) + test.z * N.getZ(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    b.geo(g, k);
  };
  // Omwentelingsvorm met een plooirand: golf(a) verschuift de onderste ringen
  const mantel = (b, p, k, diep, golf, dubbel, n = 14) => { if (dubbel) mantel(b, p.slice(0, 4), dubbel, diep * .985, golf, null, -n); const om = n < 0; n = Math.abs(n); const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n), P = g.attributes.position; if (golf) for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), [f, dy] = golf(a, P.getY(i)); P.setXYZ(i, P.getX(i) * f, P.getY(i) + dy, P.getZ(i) * f); } if (om) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const x = I[i]; I[i] = I[i + 1]; I[i + 1] = x; } } g.computeVertexNormals(); b.geo(g, k, 0, 0, 0, { schaal: [1, 1, diep] }); };
  const bol = (b, r, x, y, z, k, o = {}) => { const n = r < .01 ? 4 : r < .03 ? 5 : r < .1 ? 8 : 13; b.geo(new THREE.SphereGeometry(r, n, Math.max(3, Math.round(n * .7))), k, x, y, z, o); };
  const maak = (naam, leden, n, fn, kleur, plek) => { if (!leden.length) return; const b = new Bouw(); fn(b); const m = elfDeel[naam] = new THREE.InstancedMesh(mergeGeometries(b.vast), elfStof, leden.length * n), c = new THREE.Color(); m.deel = naam; m.frustumCulled = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); leden.forEach((e, i) => { (e[plek] ||= []).push([m, i * n, n]); if (kleur) for (let k = 0; k < n; k++) m.setColorAt(i * n + k, c.set(kleur(e))); }); };
  const GROEN = '#2f5a3e', DIEP = '#254a3c', MOS = '#66703a', WIJN = '#7a2532', ROOD = '#97303a', ROEST = '#91502c', BRUIN = '#5b4131', OKER = '#b58b3f', ROOM = '#ddd0b6', PETROL = '#2f5a5e', ANTRACIET = '#3c3d42';
  // rol, tuniek, kraag, muts, beenkleding, laarzen, kapsel, haar, huid, ogen, extra
  [['dorp', GROEN, WIJN, GROEN, BRUIN, '#5a3a26', 'kort', '#6b3a1f', '#eebf9e', '#4c7a56', { taak: 'bandlijst', /* deze en de volgende werken nu aan de rolband, zie rolband.js */ over: 'vest', vestKleur: '#6a4a33' }],
    ['dorp', ROOD, ROOM, WIJN, MOS, '#4a2f22', 'vlecht', '#c08a45', '#f3cdb0', '#4a6f93', { taak: 'bandlijm', vrouw: true, sjaal: OKER }],
    ['borstelt', DIEP, OKER, DIEP, ANTRACIET, '#6b4a30', 'kort', '#211713', '#9a6242', '#4a3020', { l: 8.05, q: 1.57, veilig: 2.7, over: 'schort' }],
    ['voert', WIJN, MOS, MOS, GROEN, '#5a3a26', 'los', '#9a4a26', '#f3d0b6', '#5c8a5a', { l: 12.6, q: 1.27, veilig: 2.6, vrouw: true }],
    ['ladder', ROEST, ROOM, WIJN, GROEN, '#4a2f22', 'kort', '#a9743a', '#efc3a3', '#4a6f93', { g: 330, over: 'vest', vestKleur: '#3f4a35' }],
    ['hangt', PETROL, ROOM, PETROL, WIJN, '#6b4a30', 'vlecht', '#3a2418', '#c58c66', '#4a3020', { g: 17, vrouw: true }],
    ['draagt', MOS, WIJN, WIJN, BRUIN, '#4a2f22', 'kort', '#8a4a28', '#eebf9e', '#5c8a5a', { sjaal: ROOD }],
    ['trein', ROOD, DIEP, DIEP, ANTRACIET, '#5a3a26', 'kort', '#3a2418', '#e6b28f', '#6a4a2c', { sjaal: ROOM }],
    ['veegt', GROEN, OKER, ROEST, WIJN, '#6b4a30', 'los', '#6b3a1f', '#f0c5a6', '#4c7a56', { vrouw: true, over: 'schort' }],
    ['dorp', WIJN, ROOM, GROEN, MOS, '#5a3a26', 'kort', '#b98546', '#f3cdb0', '#4a6f93', { taak: 'fort', nr: 0, sjaal: GROEN }],
    ['dorp', PETROL, OKER, ROOD, BRUIN, '#4a2f22', 'vlecht', '#1f1614', '#7e4f33', '#3a2418', { taak: 'fort', nr: 1, vrouw: true, sjaal: OKER }],
    ['dorp', MOS, ROOM, ROEST, GROEN, '#6b4a30', 'los', '#a8542b', '#f3d0b6', '#5c8a5a', { taak: 'smbal', vrouw: true, sjaal: ROEST }],
    ['dorp', ROEST, DIEP, DIEP, ANTRACIET, '#4a2f22', 'kort', '#5a3620', '#dba27c', '#6a4a2c', { taak: 'smhoed', over: 'vest', vestKleur: '#2f4438' }],
    ['klapt', DIEP, WIJN, WIJN, BRUIN, '#5a3a26', 'kort', '#a9a6a1', '#ecbd9d', '#5a7f95', { x: -3.35, z: 18.9, baard: true, over: 'vest', vestKleur: '#6d2a30' }],
    ['kiekt', ROOD, OKER, GROEN, ANTRACIET, '#5a3a26', 'los', '#c08a45', '#f3cdb0', '#4a6f93', { vrouw: true, over: 'vest', vestKleur: '#2f4438' }],
    ...PERRONELFEN,
    ...DORPELFEN,
    ['film', '#3d9a55', '#f0c24a', '#cf2f3d', '#a8323c', '#6b3f24', 'kort', '#d97a2e', '#f6cfb2', '#4c8a56', { s: .78, kopM: new THREE.Matrix4(), handM: [new THREE.Matrix4(), new THREE.Matrix4()] }] // Pim, uit het vierde verhaal: enkel te zien in de film, altijd als laatste
  ].forEach(([rol, tuniek, kraag, muts, broek, laars, kapsel, haar, huid, oog, extra], i) => elfen.push({ rol, i, f: i * 1.73, s: (extra.vrouw ? .97 : 1.01) + ((i * 7) % 5 - 2) * .012, tuniek, kraag, muts, broek, laars, kapsel, haar, huid, oog, k: 0, p: new V3(), hand: [0, 0], actie: -9, ...extra }));
  const wie = f => elfen.filter(f), pas = kleur => e => e[kleur];

  // ---- romp: getailleerde vilten tuniek met naden, gepunte zoom, riem en laagjes
  const zoom = n => (a, y) => { const u = glad(.66, .5, y); return [1 + Math.sin(a * n) * .035 * u, -(.5 + .5 * Math.cos(a * n)) * .05 * u]; };
  maak('tuniek', elfen, 1, b => {
    mantel(b, [[.176, .5], [.163, .545], [.14, .6], [.112, .665], [.101, .705], [.105, .76], [.118, .83], [.121, .885], [.11, .932], [.075, .965], [.043, .985]], '#fff', .74, zoom(8), '#8a8a8a', 16);
    for (const q of [-1, 1]) { bol(b, .052, q * .098, .925, 0, '#fff', { schaal: [1, .88, .95] }); slang(b, [[q * .062, .93, .068, .0032], [q * .066, .83, .083, .0032], [q * .055, .71, .071, .0032], [q * .07, .6, .098, .0032]], 10, '#b9b9b9', { ring: 4 }); }
    slang(b, [[.012, .955, .058, .0035], [.012, .86, .088, .0035], [.012, .72, .0765, .0035], [.012, .6, .105, .0035], [.012, .515, .127, .0035]], 12, '#a9a9a9', { ring: 4 });
    for (let i = 0; i < 5; i++) { const y = .925 - i * .047; b.doos(.024, .0045, .0045, 0, y, .0735 + Math.sin(i * .75) * .013, '#c9c9c9'); }
  }, pas('tuniek'), 'opRomp');
  maak('kraag', elfen, 1, b => { // schouderkraag met zachte punten, en een bies boven de zoom
    mantel(b, [[.138, .902], [.12, .932], [.085, .962], [.052, .985], [.05, 1.0]], '#fff', .8, (a, y) => [1 + (.5 + .5 * Math.cos(a * 9)) * .1 * glad(.96, .9, y), -(.5 + .5 * Math.cos(a * 9)) * .038 * glad(.955, .9, y)], '#999', 18);
    mantel(b, [[.1675, .54], [.1635, .553]], '#e6e6e6', .75, zoom(8), null, 16);
  }, pas('kraag'), 'opRomp');
  maak('riem', elfen, 1, b => {
    mantel(b, [[.1015, .69], [.1075, .692], [.1075, .722], [.1015, .724]], '#4a2d1c', .755); mantel(b, [[.108, .6945], [.1085, .696], [.108, .6975]], '#7a5236', .755);
    for (const [w, h, x, y] of [[.034, .006, 0, .7225], [.034, .006, 0, .6855], [.006, .043, -.016, .686], [.006, .043, .016, .686]]) b.doos(w, h, .007, x, y, .0815, '#c9a04a'); b.doos(.003, .02, .006, .004, .697, .084, '#e0bd6a', { rz: .1 });
    b.doos(.019, .075, .005, .034, .64, .083, '#4a2d1c', { rz: .28, rx: -.2 }); b.geo(new THREE.BoxGeometry(.048, .053, .027), '#5b3a25', -.098, .668, .035, { ry: -1.0 }); b.geo(new THREE.BoxGeometry(.051, .024, .031), '#704a30', -.099, .686, .036, { ry: -1.0 }); bol(b, .0045, -.113, .672, .046, '#c9a04a');
    for (let i = 0; i < 5; i++) bol(b, .0062, 0, .925 - i * .047, .0775 + Math.sin(i * .75) * .013, '#c2a05a', { schaal: [1, 1, .6] });
  }, null, 'opRomp');
  maak('vest', wie(e => e.over === 'vest'), 1, b => { // korte gilet, open aan de voorkant
    const g = new THREE.LatheGeometry([[.114, .655], [.109, .7], [.114, .77], [.127, .84], [.13, .89], [.117, .938], [.078, .962]].map(([r, y]) => new THREE.Vector2(r, y)), 14, .42, TAU - .84); g.computeVertexNormals(); const h = g.clone(); h.scale(-.99, 1, .99); h.computeVertexNormals(); b.geo(g, '#fff', 0, 0, 0, { schaal: [1, 1, .76] }); b.geo(h, '#777', 0, 0, 0, { schaal: [1, 1, .76] });
    for (const q of [-1, 1]) { slang(b, [[q * .034, .955, .063, .006], [q * .051, .87, .092, .006], [q * .046, .76, .082, .006], [q * .047, .655, .079, .006]], 9, '#cfc3ad', { ring: 5 }); b.doos(.03, .005, .004, q * .073, .755, .073, '#b5b5b5', { ry: q * .8 }); }
  }, pas('vestKleur'), 'opRomp');
  maak('schort', wie(e => e.over === 'schort'), 1, b => { const k = '#7a5a3c'; for (const [r1, r2, h, y, a] of [[.112, .172, .2, .6, 1.05], [.122, .11, .16, .8, .62]]) b.geo(new THREE.CylinderGeometry(r1, r2, h, 14, 2, true, -a, a * 2), k, 0, y, .004, { schaal: [1, 1, .78] }); b.geo(new THREE.BoxGeometry(.075, .055, .01), '#8a6846', .045, .61, .122, { ry: .3, rx: -.25 }); for (const q of [-1, 1]) slang(b, [[q * .06, .875, .082, .006], [q * .066, .935, .055, .006], [q * .05, .965, 0, .006]], 6, '#5b4029', { ring: 5 }); }, null, 'opRomp');
  maak('sjaal', wie(e => e.sjaal), 1, b => {
    b.geo(new THREE.TorusGeometry(.056, .027, 6, 14), '#fff', 0, .995, .003, { rx: Math.PI / 2 - .14, schaal: [1.08, 1, 1.1] }); b.geo(new THREE.TorusGeometry(.053, .02, 5, 12), '#dcdcdc', 0, 1.018, .003, { rx: Math.PI / 2 + .12, schaal: [1.05, 1, 1] }); bol(b, .027, .034, .972, .068, '#ececec');
    for (const [x, l, z, d] of [[.043, .2, .1, .03], [.02, .15, .104, -.02]]) { slang(b, [[x, .965, z - .012, .019], [x + d * .5, .9, z + .004, .021], [x + d, .965 - l, z - .004, .022]], 7, '#f4f4f4', { ring: 8, plat: .38 }); for (let i = -2; i < 3; i++) b.doos(.0045, .024, .0045, x + d + i * .0075, .945 - l, z - .004, '#d0d0d0'); }
  }, pas('sjaal'), 'opRomp');

  // ---- hoofd, gebouwd op mensenmaat (straal 0,118) en verkleind met E.kop
  maak('hoofd', elfen, 1, b => {
    slang(b, [[0, -.075, -.012, .05], [0, .0, -.008, .043], [0, .06, .0, .044]], 2, '#f3e4dc', { ring: 12 });
    b.geo(gelaatVorm(THREE, 48, 34, true), '#f0a796', 0, 0, 0, { verloop: gelaatBlos }); // schedel, kaak, kin, wangen en neus uit een stuk
    for (const q of [-1, 1]) {
      bol(b, .0225, q * .043, .174, .0935, '#f3ddd2', { schaal: [1.12, .62, .62], rx: -.1 }); b.geo(new THREE.SphereGeometry(.0222, 7, 2, 0, TAU, 0, 1.12), '#e9cdbf', q * .043, .1735, .0948, { rx: .42, schaal: [1.1, .82, .74] }); // oogkas en ooglid
      // lang, spits oor met een schelp
      const oor = new THREE.Shape(); oor.moveTo(0, -.03); oor.bezierCurveTo(.022, -.036, .034, -.012, .042, .012); oor.bezierCurveTo(.052, .034, .075, .056, .1, .072); oor.bezierCurveTo(.066, .072, .03, .056, .012, .036); oor.bezierCurveTo(.002, .024, -.002, 0, 0, -.03);
      const g = new THREE.ExtrudeGeometry(oor, { depth: .006, bevelEnabled: true, bevelSize: .0035, bevelThickness: .004, bevelSegments: 1, curveSegments: 2 }); if (q < 0) { g.scale(-1, 1, 1); const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i += 3) for (const A of [P, N]) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i); A.setXYZ(i, A.getX(i + 1), A.getY(i + 1), A.getZ(i + 1)); A.setXYZ(i + 1, x, y, z); } }
      b.geo(g, '#f9e3da', q * .094, .146, -.006, { ry: q * .62, rz: q * .06 }); slang(b, [[q * .105, .134, .009, .009], [q * .121, .157, .002, .0075], [q * .146, .186, -.015, .003]], 6, '#d9998a', { ring: 5, plat: .5 });
    }
    for (const q of [-1, 1]) bol(b, .0055, q * .034, .1055, .087, '#eab9a9', { schaal: [.8, 1.2, .5] });
  }, pas('huid'), 'opKop');
  maak('lippen', wie(e => e.rol !== 'film'), 1, b => {
    slang(b, [[-.032, .1045, .0935, .0018], [-.011, .0985, .1045, .0046], [0, .097, .1055, .0038], [.011, .0985, .1045, .0046], [.032, .1045, .0935, .0018]], 12, '#d58a7e', { ring: 6 }); slang(b, [[-.022, .0965, .0985, .002], [0, .0885, .1045, .0062], [.022, .0965, .0985, .002]], 10, '#dc978a', { ring: 6 }); // lippen
  }, pas('huid'), 'opKop');
  maak('oogwit', elfen, 1, b => { for (const q of [-1, 1]) { bol(b, .0186, q * .043, .1735, .0968, '#f4f0ea', { schaal: [1.1, .82, .62] }); bol(b, .0034, q * .043 + .0035, .1775, .1105, '#ffffff'); bol(b, .0052, q * .0425, .1735, .1078, '#141013', { schaal: [1, 1, .6] }); slang(b, [[q * .026, .1735, .1035, .0012], [q * .043, .1855, .1085, .0024], [q * .0615, .1755, .0975, .0014]], 7, '#2a1c18', { ring: 4 }); } }, null, 'opKop');
  maak('iris', elfen, 1, b => { for (const q of [-1, 1]) bol(b, .0108, q * .0425, .1735, .1035, '#fff', { schaal: [1, 1, .6] }); }, pas('oog'), 'opKop');
  maak('brauw', wie(e => e.rol !== 'film'), 1, b => { for (const q of [-1, 1]) slang(b, [[q * .02, .2, .1055, .0032], [q * .04, .2085, .1045, .0043], [q * .065, .2, .09, .002]], 7, '#d8d8d8', { ring: 5 }); }, pas('haar'), 'opKop');
  // haar in lokken
  const kap = (b, laag) => b.geo(new THREE.SphereGeometry(.125, 12, 5, 0, TAU, 0, laag), '#f0f0f0', 0, .176, -.013, { rx: -.42, schaal: [.93, 1.04, 1.02] });
  const lok = (b, p, d, k) => slang(b, p, 6, k, { ring: 6, plat: d });
  maak('kort', wie(e => e.kapsel === 'kort'), 1, b => { kap(b, 1.6); for (let i = 0; i < 9; i++) { const a = (i - 4) * .3, z = Math.cos(a), x = Math.sin(a), w = (i % 3 - 1) * .008; lok(b, [[x * .09, .25, z * .09 - .012, .014], [x * .105, .228 + w * .5, z * .11 - .01, .0145], [x * .108 + .012 * (i % 2 ? 1 : -1), .202 + w, z * .113 - .006, .004]], .55, i % 2 ? '#fff' : '#dadada'); } for (const q of [-1, 1]) lok(b, [[q * .1, .22, .035, .015], [q * .106, .17, .036, .013], [q * .1, .125, .04, .003]], .5, '#e4e4e4'); for (let i = 0; i < 8; i++) { const a = Math.PI + (i - 3.5) * .36; lok(b, [[Math.sin(a) * .1, .2, Math.cos(a) * .108 - .01, .028], [Math.sin(a) * .1, .13, Math.cos(a) * .112 - .008, .024], [Math.sin(a) * .088, .068 + (i % 2) * .012, Math.cos(a) * .098, .004]], .6, i % 2 ? '#e8e8e8' : '#cfcfcf'); } }, pas('haar'), 'opKop');
  const lang = (b, onder) => { kap(b, 1.68); for (const q of [-1, 1]) { lok(b, [[q * .012, .248, .098, .013], [q * .055, .236, .1, .016], [q * .094, .215, .066, .017], [q * .101, .15, .05, .009]], .55, '#fff'); lok(b, [[q * .05, .245, .09, .014], [q * .088, .232, .066, .016], [q * .108, .19, .03, .016]], .55, '#dcdcdc'); } for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .33; lok(b, [[Math.sin(a) * .1, .22, Math.cos(a) * .11 - .01, .03], [Math.sin(a) * .11, .1, Math.cos(a) * .12 - .008, .028], [Math.sin(a) * .1, onder + .06 + (i % 3) * .012, Math.cos(a) * .115 - .012, .022], [Math.sin(a) * .085, onder + (i % 3) * .015, Math.cos(a) * .1 - .012, .003]], .55, i % 2 ? '#f4f4f4' : '#cfcfcf'); } };
  maak('los', wie(e => e.kapsel === 'los'), 1, b => { lang(b, -.09); for (const q of [-1, 1]) lok(b, [[q * .104, .19, .03, .02], [q * .112, .08, .035, .023], [q * .105, -.03, .055, .02], [q * .098, -.11, .06, .003]], .7, '#e6e6e6'); }, pas('haar'), 'opKop');
  maak('vlecht', wie(e => e.kapsel === 'vlecht'), 1, b => { lang(b, .06); for (const q of [-1, 1]) { for (let i = 0; i < 7; i++) { const y = .085 - i * .031, r = .021 - i * .0012; bol(b, r, q * (.108 + (i % 2 ? .006 : -.006)), y, .03 + i * .0065, i % 2 ? '#fff' : '#d6d6d6', { schaal: [1.05, .95, .9], rz: q * (i % 2 ? .6 : -.6) }); } slang(b, [[q * .108, -.13, .073, .012], [q * .107, -.16, .076, .015], [q * .106, -.195, .078, .003]], 5, '#ececec', { ring: 7 }); } }, pas('haar'), 'opKop');
  maak('strik', wie(e => e.kapsel === 'vlecht'), 1, b => { for (const q of [-1, 1]) b.geo(new THREE.TorusGeometry(.011, .005, 4, 8), '#fff', q * .108, -.128, .073, { rx: Math.PI / 2 }); }, pas('muts'), 'opKop');
  maak('baard', wie(e => e.baard), 1, b => { for (let i = 0; i < 11; i++) { const a = (i - 5) * .27, x = Math.sin(a), z = Math.cos(a), l = .055 - Math.abs(i - 5) * .005; lok(b, [[x * .087, .108 + Math.abs(a) * .03, z * .088 + .008, .017], [x * .083, .062 + Math.abs(a) * .02, z * .092 + .014, .021], [x * .058, .035 - l + Math.abs(a) * .02, z * .078 + .024, .004]], .6, i % 2 ? '#fff' : '#dcdcdc'); } for (const q of [-1, 1]) lok(b, [[q * .003, .114, .114, .007], [q * .022, .109, .107, .0085], [q * .047, .094, .09, .002]], .7, '#f4f4f4'); }, pas('haar'), 'opKop');
  // slappe vilten muts met omslag en klein belletje
  maak('muts', elfen, 1, b => { slang(b, [[0, .205, -.012, .128], [0, .262, -.018, .124], [.003, .325, -.034, .1], [.012, .378, -.068, .073], [.026, .4, -.118, .05], [.04, .375, -.163, .033], [.047, .325, -.186, .019], [.048, .29, -.19, .009]], 20, '#fff', { ring: 18, rimpel: .055 }); }, pas('muts'), 'opKop');
  maak('omslag', elfen, 1, b => { mantel(b, [[.118, .202], [.133, .204], [.138, .222], [.135, .245], [.126, .252]], '#fff', 1.0, a => [1 + Math.sin(a * 5) * .012, Math.sin(a * 2 + .6) * .006 - Math.cos(a) * .012], null, 18); }, pas('kraag'), 'opKop');
  maak('bel', elfen, 1, b => { bol(b, .0135, .048, .272, -.191, '#d2a94f'); b.geo(new THREE.TorusGeometry(.0136, .0016, 3, 9), '#a97f2e', .048, .272, -.191, { rx: Math.PI / 2 }); b.doos(.0025, .012, .02, .048, .2585, -.191, '#4a3412'); }, null, 'opKop');

  // ---- armen, handen, benen en laarzen
  maak('arm', elfen, 2, b => { slang(b, [[0, .02, 0, .036], [0, -.02, 0, .045], [0, -.09, 0, .041], [0, -.15, 0, .035], [0, -E.arm - .012, 0, .033]], 9, '#fff', { ring: 12, rimpel: .03 }); }, pas('tuniek'), 'opArm');
  maak('pols', elfen, 2, b => { slang(b, [[0, .012, 0, .03], [0, -.03, 0, .036], [0, -.09, 0, .031], [0, -E.pols + .012, 0, .029]], 8, '#fff', { ring: 12, rimpel: .035 }); }, pas('tuniek'), 'opPols');
  maak('manchet', elfen, 2, b => { mantel(b, [[.027, -.176], [.036, -.174], [.0385, -.15], [.035, -.134], [.029, -.13]], '#fff', 1, null, null, 9); }, pas('kraag'), 'opPols');
  for (const [k, z] of [['R', -1], ['L', 1]]) for (const dicht of [0, 1]) maak((dicht ? 'vuist' : 'hand') + k, elfen, 1, b => { // rechts en links, open of met de vingers rond een steel; de duim wijst naar voren, de handpalm naar binnen
    slang(b, [[0, .012, 0, .016], [0, -.012, .001, .0195], [0, -.038, .003, .0225], [0, -.055, .004, .019]], 6, '#fff', { ring: 9, plat: 1.25 });
    for (let i = 0; i < 4; i++) { const y = .0195 - i * .0112, l = [.036, .041, .038, .03][i] / .041; slang(b, dicht ? [[0, -.05, y, .0063], [-z * .006, -.05 - .02 * l, y, .0063], [-z * .024, -.05 - .025 * l, y, .006], [-z * .036, -.05 - .008, y, .0052], [-z * .032, -.044, y, .004]] : [[0, -.05, y, .0063], [-z * .002, -.05 - .022 * l, y * 1.05, .006], [-z * .009, -.05 - .04 * l, y * 1.08, .0042]], dicht ? 9 : 5, i % 2 ? '#fff' : '#f3e6df', { ring: 6 }); }
    slang(b, dicht ? [[0, -.014, .018, .0085], [-z * .012, -.032, .029, .0073], [-z * .031, -.05, .022, .0048]] : [[0, -.014, .018, .0085], [-z * .002, -.032, .0315, .0073], [-z * .006, -.05, .035, .0048]], 5, '#fbeee8', { ring: 6 });
  }, e => e.i % 4 === 1 ? '#6b4a30' : e.huid, 'op' + (dicht ? 'Vuist' : 'Hand') + k);
  const brei = i => i % 2 ? '#fff' : '#b4b4b4';
  maak('dij', elfen, 2, b => { const l = E.dij, n = 8, r = u => meng(.062, .043, u) + Math.sin(u * Math.PI) * .005; for (let i = 0; i < n; i++) slang(b, [[0, -i / n * l + (i ? 0 : .02), 0, r(i / n)], [0, -(i + 1) / n * l - .001, 0, r((i + 1) / n)]], 1, brei(i), { ring: 11, dicht: false }); b.geo(new THREE.SphereGeometry(.043, 7, 4), brei(n + 1), 0, -l, .002); }, pas('broek'), 'opDij');
  maak('scheen', elfen, 2, b => { const l = E.scheen - .02, n = 7, r = u => meng(.0415, .027, u) + Math.max(0, Math.sin((u + .08) * 3.3)) * .009; for (let i = 0; i < n; i++) slang(b, [[0, -i / n * l, -Math.sin(i / n * Math.PI) * .008, r(i / n)], [0, -(i + 1) / n * l - .001, -Math.sin((i + 1) / n * Math.PI) * .008, r((i + 1) / n)]], 1, brei(i + 1), { ring: 11, dicht: false }); }, pas('broek'), 'opScheen');
  maak('laars', elfen, 2, b => { // zachte leren laars, licht opgekrulde neus
    slang(b, [[0, .1, -.008, .042], [0, .05, -.009, .037], [0, .005, -.008, .035], [0, -.03, -.004, .036]], 8, '#fff', { ring: 13, rimpel: .03 });
    slang(b, [[0, -.024, -.036, .018], [0, -.027, -.015, .034], [0, -.03, .03, .034], [0, -.034, .072, .0285], [0, -.034, .104, .02], [0, -.022, .128, .0125], [0, -.003, .136, .0075], [0, .009, .129, .004]], 18, '#fff', { ring: 12, plat: .86 });
    slang(b, [[0, -.054, -.045, .012], [0, -.0545, -.015, .032], [0, -.0545, .03, .033], [0, -.0545, .075, .027], [0, -.05, .108, .014]], 9, '#6a5a4c', { ring: 10, plat: .2 });
    b.geo(new THREE.TorusGeometry(.0375, .005, 4, 9), '#8a7a6a', 0, .012, -.007, { rx: Math.PI / 2 - .1 }); b.doos(.013, .015, .005, .036, .005, .004, '#cba353', { ry: Math.PI / 2 });
  }, pas('laars'), 'opVoet');
  maak('omslagLaars', elfen, 2, b => { mantel(b, [[.045, .062], [.0525, .066], [.05, .085], [.048, .112], [.041, .118]], '#fff', 1, (a, y) => [1, y < .08 ? -(.5 + .5 * Math.cos(a * 5)) * .02 : 0], null, 10); }, e => e.i % 3 ? e.kraag : '#e6dcc8', 'opVoet');
  const vlek = elfDeel.vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.25, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2b2b55', transparent: true, opacity: .28, depthWrite: false }), elfen.length); vlek.frustumCulled = false; scene.add(vlek);
}
// Losse spullen in elfenhanden
const elfSpul = {};
{
  const los = (naam, fn) => { const b = new Bouw(), m = new THREE.Group(); fn(b); b.klaar(m, false, elfStof); m.matrixAutoUpdate = false; m.traverse(o => { o.frustumCulled = false; }); scene.add(m); elfSpul[naam] = m; };
  const cadeau = (b, m, h, k, l, y = 0, dr = 0) => b.met(0, y, 0, dr, () => { b.doos(m, h, m, 0, 0, 0, k); b.doos(m + .012, h + .012, m * .17, 0, -.003, 0, l); b.doos(m * .17, h + .012, m + .012, 0, -.003, 0, l); for (const w of [-1, 1]) b.bol(m * .14, w * m * .14, h + .02, 0, l, { schaal: [1.2, .7, .6] }); });
  los('pakje0', b => cadeau(b, .3, .26, '#d8263a', '#ffe9a8')); los('pakje1', b => cadeau(b, .28, .28, '#3f8fdc', '#ffffff'));
  los('stapel', b => { cadeau(b, .36, .22, '#2f7d57', '#ffe9a8'); cadeau(b, .3, .2, '#d8263a', '#fff3dc', .225, .25); cadeau(b, .24, .18, '#e0a63c', '#8f3f7a', .43, -.2); });
  los('borstel', b => { b.doos(.14, .035, .07, 0, 0, 0, '#8a5a38'); b.doos(.13, .035, .06, 0, -.033, 0, '#e9d9b8'); });
  los('wortel', b => { b.geo(new THREE.ConeGeometry(.024, .2, 8), '#ef7d2a', 0, 0, .1, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) b.geo(new THREE.ConeGeometry(.012, .1, 5), '#3f9a4a', (i - 1.5) * .014, .01, -.05, { rx: -Math.PI / 2 + (i - 1.5) * .15 }); });
  los('bal0', b => { b.bol(.075, 0, 0, 0, GOUD); b.cil(.02, .02, .03, 0, .07, 0, '#f6ece0', 8); }); los('bal1', b => { b.bol(.075, 0, 0, 0, '#e0263c'); b.cil(.02, .02, .03, 0, .07, 0, GOUD, 8); });
  los('bezem', b => { b.cil(.0135, .0145, 1.28, 0, .2, 0, '#a9774a', 8); b.cil(.03, .085, .2, 0, .03, 0, '#d8b052', 10, { schaal: [1.5, 1, .7] }); b.cil(.036, .036, .025, 0, .2, 0, KERSTROOD, 10); });
  // de ladder staat tussen de pakjes en leunt tegen de onderste takken
  const e = elfen.find(q => q.rol === 'ladder'), a = e.g * Math.PI / 180; e.a = a; const b = new Bouw();
  b.met(Math.sin(a) * 4.2, 0, Math.cos(a) * 4.2, a, () => b.met(0, 0, 0, 0, () => { for (const s of [-1, 1]) b.doos(.055, 2.35, .06, s * .2, 0, 0, '#a9774a'); for (let i = 0; i < 8; i++) b.doos(.4, .035, .05, 0, .22 + i * .28, 0, '#8a5a38'); }, -.22));
  b.klaar(scene);
}
const eW = new THREE.Matrix4(), eT = new THREE.Matrix4(), eM = new THREE.Matrix4(), eL = new THREE.Matrix4(), eB = new THREE.Matrix4(), eNul = new THREE.Matrix4().makeScale(0, 0, 0), eS = new V3(), eD = new V3(), eE = new V3(), eQ = new THREE.Quaternion(), eO = new V3(0, -1, 0), eH1 = new V3(1, 1, 1), eV = new V3(), eR = new V3(), eI = new THREE.Matrix4(), eX = new V3(), eY = new V3(), eZ_ = new V3(), eQ2 = new THREE.Quaternion(), eQ3 = new THREE.Quaternion();
let elfWeg = 0;
const elfHandWereld = [new THREE.Matrix4(), new THREE.Matrix4()], EL = E.dij + E.scheen; // hand: vingers langs -y, handpalm naar binnen
// Wensen voor de handen: plek van de handpalm, richting van palm (n) en vingers (f), greep en elleboog. In de ruimte van de romp, of in de wereld
const eWens = Array.from({ length: 24 }, () => ({ k: 0, w: 0, p: new V3(), n: new V3(), f: new V3(), pool: new V3(), g: 0, wereld: false, zelf: false })), eRek = new Float32Array(24 * 9), eArm = new V3(1, 1, 1); let eAantal = 0;
const wil = (k, w, p, n, f, g = 0, pool = null, wereld = false) => { if (w <= 0 || eAantal > 23) return; const d = eWens[eAantal++], q = k ? 1 : -1; d.k = k; d.w = w; d.p.set(...p); d.n.set(...n); d.f.set(...f); d.g = g; d.wereld = wereld; d.zelf = !pool; if (pool) d.pool.set(...pool); else d.pool.set(q * .6, -.8, -.45); };
// Hand rond een steel: P ligt op de as, s is de richting van de as naar de duim toe, n0 wijst van de hand naar de steel
const omvat = (k, w, P, s, n0, pool) => { const q = k ? 1 : -1; eX.copy(n0).addScaledVector(s, -n0.dot(s)).normalize(); eY.crossVectors(s, eX).multiplyScalar(q); wil(k, w, [P.x - eX.x * .012, P.y - eX.y * .012, P.z - eX.z * .012], eX.toArray(), eY.toArray(), 1, pool, true); };
const handStand = (uit, q, n, f) => { eX.copy(f).normalize(); eY.copy(n).addScaledVector(eX, -n.dot(eX)).normalize(); eZ_.crossVectors(eY, eX).multiplyScalar(q); return uit.setFromRotationMatrix(eB.makeBasis(eY.multiplyScalar(-q), eX.negate(), eZ_)); };
const elfZwaai = (e, k, t, w) => { const q = k ? 1 : -1, a = t * TAU * 1.5 + e.f, s = (.55 + .45 * ruis1(t * .5, e.i)) * (1 - .8 * glad(.35, .7, ruis1(t * .37, e.i + 30))), h = .16 + Math.sin(a) * .36 * s; wil(k, w, [q * (.3 + Math.sin(h) * .21), .925 + Math.cos(h) * .21, .11], [0, .05, 1], [q * Math.sin(h + Math.sin(a - .8) * .22 * s), Math.cos(h), .1], 0, [q, -.5, -.15]); }; // elleboog opzij, onderarm wuift
const elfKlap = (t, w, y = .83) => { const s = Math.abs(Math.sin(t * 6.1)) ** .8 * (.7 + .3 * ruis1(t * .8, 3)); for (const k of [0, 1]) { const q = k ? 1 : -1; wil(k, w, [q * (.012 + .085 * s), y - (k ? 0 : .012 + .02 * s), .275], [-q, 0, k ? .1 : -.1], [q * .12 * s, .72, .62]); } };
const zetDelen = (l, m, k = 0) => { if (l) for (const [mesh, i] of l) mesh.setMatrixAt(i + k, m); };
// Voeten: blijven staan waar ze staan en verzetten pas als het lijf verder is, om de beurt
function elfVoeten(e, dt) {
  const v = e.voet ||= [0, 1].map(() => ({ x: 1e3, z: 0, ry: 0, u: 1, op: 0, kip: 0 })), s = e.s, cx = Math.cos(H.ry), sx = Math.sin(H.ry), kl = Math.min(1, dt * 10), nx = dt > .001 ? (H.x - (e.vorX ?? H.x)) / dt : 0, nz = dt > .001 ? (H.z - (e.vorZ ?? H.z)) / dt : 0; if (Math.hypot(H.x - (e.vorX ?? H.x), H.z - (e.vorZ ?? H.z)) > 1.2) for (const o of v) { o.u = 1; o.op = o.kip = 0; o.x = 1e3; } /* ineens ergens anders, bijvoorbeeld bij een nieuw beeld in de show */ e.vorX = H.x; e.vorZ = H.z;
  e.vx = Math.hypot(nx, nz) > 6 ? 0 : meng(e.vx || 0, nx, kl); e.vz = Math.hypot(nx, nz) > 6 ? 0 : meng(e.vz || 0, nz, kl); const gang = Math.hypot(e.vx, e.vz), tel = e.ritme !== null && e.ritme !== undefined && e.ritme !== e.telVoet && gang < .25, duur = gang > .2 ? klem(.37 - gang * .1, .19, .34) : .32, breed = (e.breed_ || .062) * s, th = (k, q = k ? 1 : -1, voor = (e.schrede || 0) * -q) => [H.x + q * breed * cx + voor * sx, H.z - q * breed * sx + voor * cx];
  if (v[0].u >= 1 && v[1].u >= 1) {
    let ver = 0, wie = -1; for (const k of [0, 1]) { const [x, z] = th(k), d = Math.hypot(x - v[k].x, z - v[k].z) / s + Math.abs(Math.sin((H.ry - v[k].ry) / 2)) * .22; if (d > 1.6) { v[k].x = x; v[k].z = z; v[k].ry = H.ry; v[k].y = undefined; } else if (d > ver) { ver = d; wie = k; } }
    if (tel) { e.telVoet = e.ritme; if (ver < .2) wie = (e.ritme % 2 + 2) % 2; }
    if (ver > .055 || tel) { if (gang > .25 && e.laatst !== undefined) { const f = k => (v[k].x - H.x) * e.vx + (v[k].z - H.z) * e.vz; wie = f(0) < f(1) ? 0 : 1; } const o = v[wie], [x, z] = th(wie); e.laatst = wie; o.x0 = o.x; o.z0 = o.z; o.r0 = o.ry; o.x1 = x + e.vx * duur * 1.5; o.z1 = z + e.vz * duur * 1.5; o.r1 = o.ry + Math.atan2(Math.sin(H.ry - o.ry), Math.cos(H.ry - o.ry)); if (e.ag) { [o.x1, o.z1] = station.veilig(o.x1, o.z1); o.y0 = station.grond(o.x0, o.z0); o.y1 = station.grond(o.x1, o.z1); } o.u = 0; o.duur = duur; o.hoog = klem(Math.hypot(o.x1 - o.x0, o.z1 - o.z0) / s * .22, tel ? .05 : .02, .085); }
  }
  for (const o of v) if (o.u < 1) { o.u = Math.min(1, o.u + dt / o.duur); const w = glad(0, 1, o.u); o.x = meng(o.x0, o.x1, w); o.z = meng(o.z0, o.z1, w); o.ry = meng(o.r0, o.r1, w); o.op = Math.sin(o.u * Math.PI) ** .85 * o.hoog; if (e.ag) o.y = meng(o.y0, o.y1, o.y1 > o.y0 ? glad(.02, .55, o.u) : glad(.45, .98, o.u)); /* trede op of af */ o.kip = (Math.sin(o.u * TAU) * .55 - .1 * Math.sin(o.u * Math.PI)) * klem(o.hoog / .06, 0, 1); if (o.u >= 1) o.op = o.kip = 0; }
  // armen zwaaien tegengesteld aan de benen
  const vz = v.map(o => ((o.x - H.x) * sx + (o.z - H.z) * cx) / s), w = glad(.2, .6, gang); if (w > 0) for (const k of [0, 1]) { H.a[k][0] = meng(H.a[k][0], -vz[1 - k] * 1.55 + .06, w); H.a[k][2] = meng(H.a[k][2], -.34 - Math.max(0, vz[1 - k]) * 1.1, w); } H.romp += (vz[1] - vz[0]) * .32 * w * (e.vast ? .3 : 1); H.lx += .05 * w; e.gang = gang; return v;
}
function zetElf(e, buk, op, t, dt, fk = 0) { // houding H toepassen, voeten op de grond, handen naar hun doel
  const uitBeeld = e.filmWeg = !!kshow.film && e.rol !== 'film' && VS.weg.some(q => Math.hypot(H.x - q[0], H.z - q[1]) < q[2]); if (uitBeeld) H.y = -30; // wie de opname in de weg staat, is er even niet
  const reik = k => (E.dij * Math.cos(H.b[k][0]) + E.scheen * Math.cos(H.b[k][0] + H.b[k][1])) * Math.cos(H.b[k][2]) + E.voet, los = e.zit || e.sport ? 0 : 1 - glad(.25, .75, fk), yk = (op === null ? (e.ag ? station.grond(H.x, H.z) : e.vloer ?? hoogte(H.x, H.z)) + .035 : op) + (e.zit ? 0 : Math.max(reik(0), reik(1)) - E.heup) + H.y, stand = [H.b[0], H.b[1]];
  let y = yk, bx = H.x, bz = H.z; const s = e.s, sx = Math.sin(H.ry), cx = Math.cos(H.ry), doel = [null, null];
  if (e.sport) { doel[0] = e.sport[0]; doel[1] = e.sport[1]; }
  else if (los > 0) { const v = elfVoeten(e, dt); for (const k of [0, 1]) doel[k] = eVoet[k].set(v[k].x, (e.ag ? v[k].y ??= station.grond(v[k].x, v[k].z) : e.vloer ?? hoogte(v[k].x, v[k].z)) + .035 + (E.voet + v[k].op) * s, v[k].z); }
  if (doel[0] && !e.zit) { // bekken: boven de voeten, wat naar achter bij het bukken, en laag genoeg voor beide benen
    const zij = (e.zij || 0) * s, ach = -Math.sin(buk) * .13 * s; bx += zij * cx + ach * sx; bz += -zij * sx + ach * cx; let laag = 9; for (const k of [0, 1]) { const q = k ? 1 : -1, hx = bx + q * .052 * s * cx, hz = bz - q * .052 * s * sx, d = Math.min(.42, Math.hypot(doel[k].x - hx, doel[k].z - hz) / s * (e.sport ? 1 : .68)); const v = e.sport ? null : e.voet[k], vrij = v && v.u < 1 ? Math.sin(v.u * Math.PI) * .22 : 0; laag = Math.min(laag, doel[k].y - (v ? v.op * s : 0) + (vrij + Math.sqrt((EL * .997) ** 2 - d * d) - E.heup) * s); }
    const w = (laag - (e.hurk || 0) * s) + H.y * (e.sport ? 0 : 1); e.hy = e.hy === undefined || Math.abs(e.hy - w) > .5 ? w : meng(e.hy, w, Math.min(1, dt * 14)); y = e.sport ? e.heupY !== undefined ? e.heupY - E.heup * s : e.hy : meng(yk, e.hy, los);
  }
  maakM(eW, bx, y, bz, H.lx, H.ry, H.lz, s); if (e.ouder) eW.premultiply(e.ouder); if (uitBeeld) eW.elements[13] = -60;
  const rompStand = b => { maakM(eT, 0, E.heup, 0, b, 0, 0).premultiply(eW); eT.multiply(maakM(eM, 0, -E.heup, 0, 0, H.romp, 0)); }, lang = e.armen || 1; rompStand(buk);
  if (e.leun && eAantal) { // ligt iets te ver, dan leunt hij ernaartoe in plaats van zijn armen kaarsrecht te strekken
    const N = 8, D = .09, rek = eRek; let extra = 0; for (let j = 0; j <= N; j++) { if (j) rompStand(buk + j * D); for (let i = 0; i < eAantal; i++) { const d = eWens[i]; if (d.wereld) rek[i * (N + 1) + j] = eS.set((d.k ? 1 : -1) * E.breed, E.schouder - .012, 0).applyMatrix4(eT).distanceTo(eD.copy(d.f).normalize().multiplyScalar(-E.palm * s).add(d.p)) / s / ((E.arm + E.pols) * lang); } }
    for (let i = 0; i < eAantal; i++) { const d = eWens[i], g = i * (N + 1); if (!d.wereld || rek[g] <= .9) continue; let b = 0; for (let j = 1; j <= N; j++) { if (rek[g + j] <= .9) { b = j - 1 + (rek[g + j - 1] - .9) / (rek[g + j - 1] - rek[g + j]); break; } if (rek[g + j] > rek[g + j - 1]) { b = j - 1; break; } b = j; } let w = d.w; for (let n = i + 1; n < eAantal; n++) if (eWens[n].k === d.k) w *= 1 - eWens[n].w; extra = Math.max(extra, b * D * w); }
    buk += extra * e.leun; rompStand(buk); }
  zetDelen(e.opRomp, eT);
  maakM(eM, 0, E.nek, 0, H.hx - (H.lx + buk) * .55, H.hy - H.romp * .6, H.hz - H.lz * .5, E.kop).premultiply(eT); zetDelen(e.opKop, eM); e.kopM?.copy(eM); eI.copy(eW).invert();
  for (const k of [0, 1]) { // benen: heup, knie en enkel uit de plek van de voet
    const q = k ? 1 : -1, h = stand[k]; let h0 = h[0], h1 = h[1], h2 = h[2], plat = klem(-(h[0] + h[1]) * .8, -.7, .7), yaw = q * .14;
    let hiel = 0; if (doel[k] && !e.sport) { const hx = bx + q * .052 * s * cx, hz = bz - q * .052 * s * sx, d = Math.min(.5, Math.hypot(doel[k].x - hx, doel[k].z - hz) / s), op_ = y + E.heup * s - doel[k].y - Math.sqrt((EL * .997) ** 2 - d * d) * s; if (op_ > 0) { doel[k].y += op_; hiel = Math.min(.8, op_ / s / .13); } } // been te kort: de hiel komt los, zoals bij het afzetten
    if (doel[k]) { const d = eD.copy(doel[k]); if (e.mee) d.applyMatrix4(e.ouder); d.applyMatrix4(eI); d.x -= q * .052; d.y -= E.heup; const l = klem(d.length(), .2, EL * .998), c = klem((l * l - E.dij ** 2 - E.scheen ** 2) / (2 * E.dij * E.scheen), -1, 1), i1 = Math.acos(c), A = E.dij + E.scheen * c, B = E.scheen * Math.sin(i1), be = Math.asin(klem(d.x / A, -.6, .6)), i0 = Math.atan2(d.z, d.y) - Math.atan2(-B, -A * Math.cos(be)), w = e.sport ? 1 : los, o = e.sport ? null : e.voet[k], i00 = Math.atan2(Math.sin(i0), Math.cos(i0));
      h0 = meng(h0, i00, w); h1 = meng(h1, i1, w); h2 = meng(h2, q * be, w); plat = meng(plat, -(i00 + i1) - H.lx + (o ? o.kip + hiel : e.voetKip?.[k] || 0), w); if (!o && e.voetR) yaw += Math.atan2(Math.sin(e.voetR[k] - H.ry), Math.cos(e.voetR[k] - H.ry)); if (o) yaw += Math.atan2(Math.sin(o.ry - H.ry), Math.cos(o.ry - H.ry)) * w; }
    maakM(eL, q * .052, E.heup, 0, h0, 0, q * h2).premultiply(eW); zetDelen(e.opDij, eL, k);
    maakM(eM, 0, -E.dij, 0, h1, 0, 0).premultiply(eL); zetDelen(e.opScheen, eM, k);
    maakM(eL, 0, -E.scheen, 0, klem(plat, -1.1, 1.1), yaw, 0).premultiply(eM); zetDelen(e.opVoet, eL, k);
  }
  eI.copy(eT).invert();
  for (const k of [0, 1]) { // armen
    const q = k ? 1 : -1, L1 = E.arm * lang, L2 = E.pols * lang, a = H.a[k], S = eS.set(q * E.breed, E.schouder - .012, 0); eQ.setFromEuler(eH.set(a[0], 0, q * a[1], 'YXZ')); const el = eE.set(0, -L1, 0).applyQuaternion(eQ).add(S); eQ2.copy(eQ).multiply(eQ3.setFromEuler(eH.set(a[2], 0, 0))); const P = eR.set(0, -L2, 0).applyQuaternion(eQ2).add(el), pool = eV.subVectors(el, S).addScaledVector(eD.subVectors(P, S).normalize(), -eD.dot(el) + eD.dot(S)); if (pool.lengthSq() < 1e-6) pool.set(0, 0, -1); pool.normalize(); eQ2.multiply(eQ3.setFromEuler(eH.set(0, -q * .3, 0))); let g = 0;
    for (let i = 0; i < eAantal; i++) { const d = eWens[i]; if (d.k !== k) continue; if (d.wereld) { d.p.applyMatrix4(eI); d.n.transformDirection(eI); d.f.transformDirection(eI); d.wereld = false; } if (e.armen) { const u = glad(-.04, .24, d.p.y - E.schouder); if (d.zelf) d.pool.set(q * meng(.42, 1, u), meng(-1, -.5, u), meng(-.38, -.05, u)); } handStand(eQ3, q, d.n, d.f); d.p.addScaledVector(d.f.normalize(), -E.palm); P.lerp(d.p, d.w); eQ2.slerp(eQ3, d.w); pool.lerp(d.pool, d.w); g = meng(g, d.g, d.w); }
    const u = eD.subVectors(P, S), l0 = u.length(), l = klem(l0, .1, L1 + L2 - .003); u.divideScalar(l0 || 1); P.copy(S).addScaledVector(u, l); const m = (L1 ** 2 - L2 ** 2 + l * l) / (2 * l), hh = Math.sqrt(Math.max(0, L1 ** 2 - m * m)); pool.addScaledVector(u, -pool.dot(u)).normalize(); el.copy(S).addScaledVector(u, m).addScaledVector(pool, hh);
    eM.compose(S, eQ.setFromUnitVectors(eO, eX.subVectors(el, S).normalize()), eArm.set(1, lang, 1)).premultiply(eT); zetDelen(e.opArm, eM, k); const r = eY.subVectors(P, el).normalize(); eM.compose(el, eQ.setFromUnitVectors(eO, r), eArm).premultiply(eT); zetDelen(e.opPols, eM, k);
    const f = eX.set(0, -1, 0).applyQuaternion(eQ2), hoek = f.angleTo(r), buigt = e.armen ? .85 : 1.05; if (hoek > buigt) { eZ_.crossVectors(f, r).normalize(); eQ2.premultiply(eQ3.setFromAxisAngle(eZ_, hoek - buigt)); } // verder buigt een pols niet
    eM.compose(P, eQ2, eH1).premultiply(eT); const dicht = g > .5; zetDelen(k ? e.opHandL : e.opHandR, dicht ? eNul : eM); zetDelen(k ? e.opVuistL : e.opVuistR, dicht ? eM : eNul); elfHandWereld[k].copy(eM).multiply(eL.makeTranslation(-q * .018, -E.palm, 0)); e.handM?.[k].copy(elfHandWereld[k]); if (VS.staafjes && k) { (e.stok ||= new THREE.Matrix4()).copy(elfHandWereld[k]).multiply(eL.makeRotationX(Math.PI / 2)); e.stokN = beeldNr; } // midden van de handpalm
    if (window.__elfMeet) (e.meet ||= [])[k] = { P: P.clone(), el: el.clone(), l0, max: L1 + L2, hoek };
  }
  eAantal = 0;
  const gr = op === null && !e.ouder ? (e.ag ? station.grond(bx, bz) : e.vloer ?? hoogte(bx, bz)) + .08 + (H.y < -20 ? H.y : 0) : -5; maakM(eM, bx, gr, bz, 0, 0, 0, s * (1 - klem(H.y, 0, .5) * .7)); elfDeel.vlek.setMatrixAt(e.i, eM); e.p.setFromMatrixPosition(eW).add(eV.set(0, .8, 0)); e.ryNu = H.ry;
}
const eVoet = [new V3(), new V3()], eP = new V3(), eP2 = new V3(), eN = new V3();
const aanSpul = (naam, m) => { elfSpul[naam].matrix.copy(m); elfSpul[naam].matrixWorldNeedsUpdate = true; elfSpul[naam].visible = !(kshow.film && VS.weg.some(q => Math.hypot(m.elements[12] - q[0], m.elements[14] - q[1]) < q[2] + .4)); };
const draaiRustig = (e, ry, dt, max = 3.6) => { const d = e.rd === undefined ? 0 : Math.atan2(Math.sin(ry - e.rd), Math.cos(ry - e.rd)); return e.rd = e.rd === undefined || dt > .3 ? ry : e.rd + klem(d * Math.min(1, dt * 9), -max * dt, max * dt); }; // niemand draait in een oogwenk om
const hoekNaar = (a, b, w) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * w;
function elfLoopt(x1, z1, x2, z2, u, achteruit) { const e = glad(0, 1, u); H.x = meng(x1, x2, e); H.z = meng(z1, z2, e); return Math.atan2(x2 - x1, z2 - z1) + (achteruit ? Math.PI : 0); } // wandelt van punt naar punt, de voeten zetten zelf hun stappen
// Dansen: pas op de plaats op de maat, doorveren in de knieën, en om de acht tellen een andere armbeweging
function elfDanst(e, w) {
  const s = uSlag.value + (e.i % 5 - 2) * .025, z = Math.sin(s * Math.PI), op = .5 + .5 * Math.cos(s * TAU), stijl = (e.i + Math.floor(s / 8)) % 4, over = glad(0, .8, s % 8), ga = w * over * (1 - glad(7.5, 8, s % 8) * .999);
  H.y -= op * .03 * w; e.zij = meng(e.zij, z * .05, w); H.romp += z * .2 * w; H.lz += z * .035 * w; H.hz = meng(H.hz, -z * .12, w); H.hx += op * .06 * w; H.hy *= 1 - w * .6; if (w > .3) e.ritme = Math.floor(s + .15);
  for (const k of [0, 1]) { const q = k ? 1 : -1;
    if (stijl === 0) { const d = Math.abs(z); wil(k, ga, [q * (.012 + .1 * d), .9 + .03 * z - (k ? 0 : .012), .27], [-q, 0, k ? .1 : -.1], [q * .14 * d, .75, .6]); }
    else if (stijl === 1) wil(k, ga, [q * .23 + z * .07, 1.25 - q * z * .04 - op * .02, .08], [-q * .2, 0, 1], [q * .12 + z * .3, 1, 0], 0, [q * .9, -.6, .1]);
    else if (stijl === 2) wil(k, ga, [q * .112, .715, .035], [-q, 0, 0], [0, -.55, .85], 0, [q, .1, -.45]);
    else wil(k, ga, [q * .13, .93 + q * z * .1, .28 + q * z * .04], [-q, 0, .1], [-q * .1, .75, .65], 1, [q * .8, -.9, -.3]); }
}
const draagtPak = (w, y, z, half, l = .03) => { for (const k of [0, 1]) { const q = k ? 1 : -1; wil(k, w, [q * (half - .012), y - .012, z - l], [-q * .5, .86, 0], [-q * .12, 0, 1], .2, [q * .9, -.8, -.5]); } }; // handen onder de onderste rand
function zetElfen(t, dt) {
  const vliegt = slee.t >= 0; elfWeg = klem(elfWeg + (vliegt ? dt / 1.55 : -dt / 2.2), 0, 1); const weg = glad(0, 1, elfWeg), w = uDans.value;
  for (const n of ['pakje0', 'pakje1']) elfSpul[n].visible = false;
  const elfStil = kman.soort === 'verhaal' && !film.F.nieuw && beeldNr % 12 && !elfen.some(e => e.rol !== 'film' && inZicht(e.p.x, e.p.y, e.p.z, 1.6)), pimAan = !!film.F.pim; if (pimAan !== elfDeel.pim) { elfDeel.pim = pimAan; const e = elfen.at(-1); for (const k in e) if (/^op[A-Z]/.test(k)) for (const [mesh, i] of e[k]) { mesh.vol ??= mesh.count; mesh.count = pimAan ? mesh.vol : i; } }
  for (const e of elfen) {
    if (e.rol === 'film') { const P = film.F.pim; if (!P) { elfDeel.vlek.setMatrixAt(e.i, eNul); continue; } rust(); eAantal = 0; H.y = 0; Object.assign(H, { x: P.x, z: P.z, ry: P.ry, lx: P.lx || 0, lz: P.lz || 0, hx: P.hx || 0, hy: P.hy || 0, hz: P.hz || 0, romp: P.romp || 0 }); for (const k of [0, 1]) H.a[k] = P.arm ? P.arm[k] : [.04, .16, -.3]; e.zij = P.zij || 0; e.hurk = P.hurk || 0; e.armen = 1.15; e.leun = P.leun ?? 1; e.voetR = P.voetR; e.voetKip = P.kip; e.heupY = P.heupY; if (film.F.nieuw) e.hy = undefined; e.sport = P.voetW || [0, 1].map(k => { const q = k ? 1 : -1, v = P.voet?.[k] || [0, 0], c = Math.cos(P.ry), n = Math.sin(P.ry); return new V3(P.x + q * .06 * e.s * c + v[0] * n, (P.y || 0) + .035 + E.voet * e.s + v[1], P.z - q * .06 * e.s * n + v[0] * c); }); for (const h of P.hand || []) wil(...h); zetElf(e, P.buk || 0, null, t, dt); film.naPim(e); continue; }
    if (elfStil) continue; rust(); eAantal = 0; e.vast = false; e.hurk = 0; e.sport = null; e.schrede = 0; let buk = 0, op = null, feest = w, zwaait = 0, na = null; const f = e.f, i = e.i;
    // rust: ademen, gewicht van het ene been op het andere, rondkijken met pauzes
    const kant = ruis1(t * .16 + f, i), adem = Math.sin(t * 1.55 + f + .4 * Math.sin(t * .31)); e.zij = klem(kant * 1.7, -1, 1) * .032; H.lz = -e.zij * .55; H.hy = klem(ruis1(t * .34 + f, i + 11) * 1.7, -1, 1) * .42; H.hx = ruis1(t * .4, i + 21) * .08; H.hz = ruis1(t * .3, i + 5) * .06 + e.zij * .7; H.romp = H.hy * .22; H.y = adem * .0025; buk = .012 + adem * .006;
    for (const k of [0, 1]) H.a[k] = [.02 + ruis1(t * .3, i + k * 9) * .06 - adem * .008, .15 + adem * .008, -.28 - Math.max(0, ruis1(t * .22, i + k * 13)) * .25];
    if (e.rol === 'dorp') { // het elfendorp en het sneeuwballenplein: zie elfenleven.js. Kijkt er niemand, dan kosten ze niets
      const q = kermis.elfdorp.elf(e, t, dt); if (!q) { if (!e.weg_) { e.weg_ = true; for (const n in e) if (/^op[A-Z]/.test(n)) for (const [mesh, i, m] of e[n]) for (let j = 0; j < m; j++) mesh.setMatrixAt(i + j, eNul); elfDeel.vlek.setMatrixAt(e.i, eNul); e.p.set(0, -99, 0); } continue; } e.weg_ = false; feest = w * q[0]; buk = q[1]; na = q[2]; e.vloer = q[3] || null;
    } else if (e.rol === 'station') { // stationschef, postbode en Spurt: zie station.js
      const leeg = perronLeeg(), q = leeg ? null : station.elf(e, t, dt); if (!q) { if ((leeg || !e.ag.zicht) && !e.weg_) { e.weg_ = true; for (const n in e) if (/^op[A-Z]/.test(n)) for (const [mesh, i] of e[n]) for (const j of [0, 1]) if (i + j < mesh.count && (i / 2 | 0) === (i + j) / 2 >> 0) mesh.setMatrixAt(i + j, eNul); elfDeel.vlek.setMatrixAt(e.i, eNul); e.p.set(0, -99, 0); } continue; } e.weg_ = false; [buk, na, feest] = [q[0], q[1], w * q[2]];
    } else if (e.rol === 'laadt') { // pakje van de stapel, naar de slee, erin leggen en terug
      const A = strook(e.n ? 2.3 : 1.35, 3.25) /* links van hem staat de ketting van de rolband */, B = strook(e.n ? 1.1 : .45, 1.5), T = 11; if (elfWeg > 0 && !e.stil) { e.stil = { x: e.x ?? A.x, z: e.z ?? A.z, ry: e.ry ?? A.a }; } if (elfWeg === 0) { if (e.stil) { e.stil = null; e.k = (e.n ? 8.6 : 10.6) - (e.start || 0) + T; } e.k += dt; }
      const naarSlee = A.a + Math.PI, stapel = A.a;
      if (e.stil) { const u = Math.min(1, elfWeg), d = Math.hypot(A.x - e.stil.x, A.z - e.stil.z); H.x = A.x; H.z = A.z; if (d > .1 && u < 1 && vliegt) elfLoopt(e.stil.x, e.stil.z, A.x, A.z, u, true); H.ry = draaiRustig(e, hoekNaar(e.stil.ry, naarSlee, glad(0, .6, u)), dt); zwaait = weg; }
      else {
        const k = (e.k + (e.start ??= e.n * T / 2)) % T, u1 = klem((k - 1.65) / 2.6, 0, 1), u2 = klem((k - 5.95) / 2.65, 0, 1), heeft = k > .95 && k < 5.12, half = e.n ? .14 : .15; let ry;
        if (k < 1.65) { H.x = A.x; H.z = A.z; buk = demp(k, .1, .85, 1, 1.65) * .72; e.hurk = buk * .13; ry = hoekNaar(stapel, naarSlee, glad(1.1, 1.65, k)); }
        else if (k < 4.25) { elfLoopt(A.x, A.z, B.x, B.z, u1); ry = Math.atan2(B.x - A.x, B.z - A.z); ry = hoekNaar(naarSlee, ry, demp(u1, 0, .2, .75, 1)); }
        else if (k < 5.95) { H.x = B.x; H.z = B.z; ry = hoekNaar(naarSlee, stapel, glad(5.3, 5.95, k)); }
        else { elfLoopt(B.x, B.z, A.x, A.z, u2); ry = Math.atan2(A.x - B.x, A.z - B.z); ry = hoekNaar(stapel, ry, demp(u2, 0, .2, .75, 1)); elfZwaai(e, 1, t, demp(k, 8.6, 9, 10, 10.6)); }
        H.ry = draaiRustig(e, ry, dt); const til = demp(k, 4.15, 4.85, 5.25, 5.9), pak = demp(k, .15, .85, 5.1, 5.7); e.vast = pak > .5; H.hx += buk * .3 - til * .22; H.hy *= 1 - pak * .75; H.y += til * .035; buk += til * .26;
        const y = meng(.72 - buk * .06 * (1 - til), 1.06, til), z = meng(.31, .37, til); if (k > .3) draagtPak(pak, y, z, half);
        if (heeft) na = () => { aanSpul('pakje' + e.n, eM.copy(eT).multiply(maakM(eL, 0, y, z, -buk * .35 * til, 0, 0))); (e.losP ||= new THREE.Matrix4()).copy(eM); }; else if (e.losP && k >= 5.12 && k < 5.6) na = () => { const u = (k - 5.12) / .48; eM.copy(e.losP); eM.elements[12] += Math.sin(naarSlee) * .42 * u; eM.elements[14] += Math.cos(naarSlee) * .42 * u; eM.elements[13] += .1 * Math.sin(u * Math.PI * .5) - .62 * u * u; aanSpul('pakje' + e.n, eM); }; feest *= .35; // het pakje glijdt over de rand de slee in
      }
      e.x = H.x; e.z = H.z; e.ry = H.ry;
    } else if (e.rol === 'borstelt' || e.rol === 'voert') {
      const A = strook(e.l, e.q), B = strook(e.l, e.veilig); if (vliegt || elfWeg < 1) elfLoopt(A.x, A.z, B.x, B.z, elfWeg, vliegt); H.x = meng(A.x, B.x, weg); H.z = meng(A.z, B.z, weg); H.ry = A.a + Math.PI; const bezig = 1 - glad(0, .45, elfWeg); zwaait = glad(.5, 1, elfWeg);
      if (e.rol === 'borstelt') { // lange streken met de vacht mee, dan de borstel even los en terug
        const c = (t * .62 + .12 * Math.sin(t * .4)) % 1, u = c < .62 ? glad(0, .62, c) : 1 - glad(.62, 1, c), vrij = c < .62 ? 0 : Math.sin((c - .62) / .38 * Math.PI), h = ruis1(t * .14, 8), x = meng(-.1, .15, u) + h * .04, y = 1.05 + h * .07 - u * .05 + vrij * .03; buk = .07 * bezig; e.zij += meng(-.02, .03, u) * bezig; H.romp = meng(.1, -.1, u) * bezig; H.hy = meng(H.hy, -x * 1.4, bezig * .8); H.hx = meng(H.hx, -.12, bezig);
        wil(1, bezig, [x + .03, y, .268 - vrij * .035], [0, 0, 1], [-.55, .82, .1], .3, [.8, -.7, -.3]); wil(0, bezig, [-.15, 1.0 + h * .02, .3], [0, 0, 1], [.25, .95, .12], 0, [-.8, -.8, -.3]);
      } else { // wortel op de vlakke hand, tot bij de snuit
        kudde.hoofd.getMatrixAt(voerDier, eB); const best = e.snuit ||= new V3(); if (!vliegt) best.set(.9, .32, 0).applyMatrix4(eB); const bd = Math.hypot(best.x - H.x, best.y - hoogte(H.x, H.z) - .95, best.z - H.z);
        const bij = e.bij = meng(e.bij || 0, vliegt ? 0 : bezig * (1 - glad(.58, .8, bd)), Math.min(1, dt * 5)), naar = Math.atan2(best.x - H.x, best.z - H.z); H.ry = hoekNaar(H.ry, naar, (e.draait = meng(e.draait || 0, vliegt ? 0 : bezig * .8, Math.min(1, dt * 4)))); H.hy = meng(H.hy, 0, bij); H.hx = meng(H.hx, .02, bij); buk = .1 * bij;
        wil(1, bezig, [.07, .86 + ruis1(t * .5, 4) * .015, .3], [0, 1, 0], [-.1, .02, 1], 0, [.6, -1, -.4]); const dx = best.x - H.x, dz = best.z - H.z, dl = Math.hypot(dx, dz) || 1; wil(1, bij, [best.x - dx / dl * .13, best.y - .06, best.z - dz / dl * .13], [0, 1, 0], [dx / dl, .4, dz / dl], 0, [.6, -1, -.3], true); // de andere hand hangt los
      }
      na = e.rol === 'borstelt' ? () => aanSpul('borstel', eM.copy(elfHandWereld[1]).multiply(maakM(eL, -.022, .0, 0, 0, 0, -Math.PI / 2))) : () => aanSpul('wortel', eM.copy(elfHandWereld[1]).multiply(maakM(eL, -.016, .05, 0, Math.PI / 2, 0, 0))); feest *= .4;
    } else if (e.rol === 'ladder') { // staat op de sporten, houdt zich vast aan de stijl en hangt een bal in de boom
      const sa = Math.sin(e.a), ca = Math.cos(e.a), punt = (x, h, z, uit) => { const y = h * Math.cos(.22), r = 4.2 - Math.sin(.22) * h + z; return uit.set(sa * r + ca * x, y, ca * r - sa * x); }, p = demp((t + f) % 9, 1, 2.5, 5.4, 6.9), s = ruis1(t * .8, 2) * .02 * p, r = 4.2 - Math.sin(.22) * 1.06 + .13; H.x = sa * r; H.z = ca * r; H.ry = e.a + Math.PI; op = 1.075;
      e.sport = [punt(.06, 1.06 + .035, .035, eVoet[0]).clone(), punt(-.06, 1.34 + .035, .035, eVoet[1]).clone()]; for (const v of e.sport) v.y += E.voet * e.s; e.zij = -.02 + p * .035; H.lz = 0; H.lx = 0; buk = .1 + p * .06; H.hx = -.1 - .3 * p; H.hy = meng(H.hy, -.45, p); H.romp = -.12 * p;
      const as = eN.set(-sa * Math.sin(.22), Math.cos(.22), -ca * Math.sin(.22)).normalize().clone(); punt(.2, 1.92 + .06 * p, .03, eP); omvat(0, 1, eP, as, eP2.set(-sa * .4, 0, -ca * .4).addScaledVector(eN.set(ca, 0, -sa), -1), [-.9, -.6, -.4]);
      wil(1, 1, [meng(.3, .33, p) + s, meng(.86, 1.15, p), meng(.18, .22, p)], [-.8, -.35, .2], [-.25, meng(-.1, .5, p), .9], 1, [.8, -.8, -.3]); na = () => { eP.setFromMatrixPosition(elfHandWereld[1]); aanSpul('bal0', maakM(eM, eP.x, eP.y - .115, eP.z, 0, 0, Math.sin(t * 2.3) * .06, 1)); }; feest *= .15;
    } else if (e.rol === 'hangt') { // neemt een bal, hangt hem op en kijkt tevreden
      const a = e.g * Math.PI / 180, k = (t + f) % 10, r = 4.14, p = glad(.5, 1.8, k), af = 1 - glad(5.4, 6.2, k), laag = Math.max(1 - glad(9.35, 9.9, k) * 0, 0) * demp(k, 8.6, 9.3, 9.55, 10.2) + (k < .3 ? demp(k + 10, 8.6, 9.3, 9.55, 10.2) : 0), draag = Math.max(af, glad(9.3, 9.5, k)); H.x = Math.sin(a) * r; H.z = Math.cos(a) * r; H.ry = a + Math.PI; buk = .02 + laag * .72 + demp(k, 1, 1.8, 5.2, 6) * .05; e.hurk = laag * .1; const hoogte_ = p * af; H.y += hoogte_ * .03; H.hx = meng(H.hx, -.34, hoogte_) + laag * .25; H.hy *= 1 - Math.max(hoogte_, laag); H.hz += demp(k, 6, 6.4, 7.8, 8.4) * .14;
      const boom = [Math.sin(a) * 3.88, hoogte(Math.sin(a) * 3.88, Math.cos(a) * 3.88) + 1.27, Math.cos(a) * 3.88], prut = ruis1(t * 1.9, 6) * .015 * demp(k, 2, 2.3, 4.6, 5.2); eP2.set(0, meng(.8, .74, laag), meng(.24, .28, laag)); const inHand = k < 5.4 || k > 9.42;
      e.balM ||= new V3(); for (const q of [0, 1]) { const z = q ? 1 : -1; wil(q, draag, [z * .076, eP2.y, eP2.z], [-z, 0, .1], [0, .25, .97], 0, [z * .9, -.8, -.4]); eN.set(Math.cos(a) * -z, 0, Math.sin(a) * z); wil(q, p * af * (k < 9 ? 1 : 0), [boom[0] + eN.x * (.076 + Math.abs(prut)), boom[1] + prut * z, boom[2] + eN.z * (.076 + Math.abs(prut))], [-eN.x, 0, -eN.z], [-Math.sin(a) * .5, .9, -Math.cos(a) * .5], 0, [z * .9, -.7, 0], true); } if (k > 6.3 && k < 8.7) elfKlap(t, demp(k, 6.3, 6.7, 7.8, 8.5), .86);
      na = () => { if (inHand) { eP.setFromMatrixPosition(elfHandWereld[0]).add(eP2.setFromMatrixPosition(elfHandWereld[1])).multiplyScalar(.5); aanSpul('bal1', eM.makeTranslation(eP.x, eP.y, eP.z)); if (k > 3 && k < 5.4) e.balM.copy(eP); } else aanSpul('bal1', eM.makeTranslation(e.balM.x || boom[0], e.balM.y || boom[1], e.balM.z || boom[2])); }; feest *= .6;
    } else if (e.rol === 'draagt') { // brengt pakjes van het podium naar de slee
      const ver = SMAN.wweg > .5 ? 1 : 0 /* tijdens een verhaal loopt hij achter de kerk, uit beeld */, A = ver ? [-9, -44] : [-6.45, 25.4], B = ver ? [-2, -44] : [-3.75, 28.7], T = 25, k = (t + 4) % T, heen = k < T / 2, u = heen ? k : k - T / 2, x = klem((u - 2.2) / 7.4, 0, 1), [P, Q] = heen ? [A, B] : [B, A]; const kop = elfLoopt(P[0], P[1], Q[0], Q[1], x); const pl = DRAAGPLEK[heen ? 0 : 1], kijk = Math.atan2(pl[0] - P[0], pl[1] - P[1]), eind = DRAAGPLEK[heen ? 1 : 0], ek = Math.atan2(eind[0] - Q[0], eind[1] - Q[1]);
      H.ry = draaiRustig(e, u < 2.2 ? hoekNaar(kijk, kop, glad(1.2, 2.2, u)) : hoekNaar(kop, ek, glad(9.4, 10.1, u)), dt); const heeft = heen ? u > .75 && u < 11 : false, b1 = heen ? demp(u, .1, .75, .85, 1.5) + demp(u, 10.2, 10.9, 11.1, 11.9) : 0; buk = .012 + b1 * .66; e.hurk = b1 * .14; const vast = heen ? demp(u, .1, .7, 11, 11.6) : 0; e.vast = vast > .5; H.lx -= vast * .06 * (1 - b1); H.hy = meng(H.hy, ruis1(t * .5, 7) * .5, vast); H.hz += vast * .1; H.hx += b1 * .2;
      draagtPak(vast, .69, .285, .175, .02); const wieg = ((e.voet?.[0].op || 0) - (e.voet?.[1].op || 0)) * .35; if (heeft) na = () => aanSpul('stapel', eM.copy(eT).multiply(maakM(eL, 0, .69, .285, 0, 0, wieg))); else elfSpul.stapel.visible = false; if (!heen) elfZwaai(e, 1, t, demp(x, .3, .36, .55, .62)); feest *= .3;
    } else if (e.rol === 'trein') { // staat op het achterbalkon van de laatste wagon: rechterhand op de leuning, de linker wuift
      trein.delen.at(-1).g.updateMatrixWorld(); e.ouder = trein.delen.at(-1).g.matrixWorld; e.mee = e.vast = true; op = BALKON.y; H.x = BALKON.x + .37; H.z = .02; H.ry = -Math.PI / 2 - .4; const c = Math.cos(H.ry), n = Math.sin(H.ry), rijdt = klem(extra.trein, 0, 1); e.sport = [-1, 1].map((q, k) => (e.balk ||= [new V3(), new V3()])[k].set(H.x + q * .085 * e.s * c, BALKON.y + E.voet * e.s, H.z - q * .085 * e.s * n));
      e.zij += Math.sin(t * 3.1) * .012 * rijdt; H.lz += Math.sin(t * 3.1 + .5) * .02 * rijdt; H.y += (Math.abs(Math.sin(t * 6.4)) - 1) * .006 * rijdt - .012; e.hurk = Math.abs(Math.sin(uSlag.value * Math.PI)) * .05 * w; buk = .05 + ruis1(t * .5, 5) * .02; eP.set(BALKON.x, BALKON.leuning, -.2).applyMatrix4(e.ouder); omvat(0, 1, eP, eP2.set(0, 0, 1).transformDirection(e.ouder), eN.set(0, -1, 0), [-.8, -.6, -.5]);
      elfZwaai(e, 1, t, Math.max(demp(t % 9, .3, .9, 7, 7.7), w, demp(t - e.actie, 0, .3, 2, 2.6))); feest = 0;
    } else if (e.rol === 'veegt') {
      const T = 26, k = t % T, heen = k < T / 2, u = klem((heen ? k : k - T / 2) / (T / 2 - 1.4), 0, 1), z1 = heen ? 23.8 : 27.4, z2 = heen ? 27.4 : 23.8, l = 3.6 * (u - Math.sin(u * TAU * 5) / (TAU * 5)); H.x = 5 + Math.sin(u * Math.PI) * .25 - 3 * SMAN.weg /* tijdens een verhaal veegt ze een eind verder */; H.z = meng(z1, z2, l / 3.6) + 8 * SMAN.weg; H.ry = draaiRustig(e, (heen ? 0 : Math.PI) + (u >= 1 ? glad(T / 2 - 1.3, T / 2, heen ? k : k - T / 2) * Math.PI : 0), dt, 2.6);
      const c = (t * .385) % 1, s = c < .42 ? meng(-1, 1, glad(0, .42, c)) : meng(1, -1, glad(.46, 1, c)), til = c > .46 ? Math.sin((c - .46) / .54 * Math.PI) * .05 : 0; buk = .17; H.romp = s * .24; H.hx = .1; H.hy = -s * .22; e.zij = s * .03; const sx = Math.sin(H.ry), sz = Math.cos(H.ry), bij = (voor, opzij, y) => new V3(H.x + sx * voor + sz * opzij, hoogte(H.x, H.z) + y, H.z + sz * voor - sx * opzij), voet = bij(.5, -.1 - s * .24, .05 + til), top = bij(.25, .13 - s * .03, .95), steel = top.clone().sub(voet).normalize(); // vegen in één haal, bezem licht optillen en terug
      e.vast = true; for (const [k, a] of [[1, .97], [0, .7]]) { eP.copy(voet).lerp(top, a); omvat(k, 1, eP, steel, eN.set(sx * .4, 0, sz * .4).addScaledVector(eP2.set(sz, 0, -sx), k ? -1 : 1), [k ? .8 : -.8, -.75, -.35]); }
      na = () => { aanSpul('bezem', eM.compose(voet, eQ.setFromUnitVectors(eV.set(0, 1, 0), steel), eH1)); if (c < .42 && Math.random() < dt * 12) e.filmWeg || schiet(voet, willekeur(-.5, .5) - sz * .9, willekeur(.4, 1), willekeur(-.4, .4) + sx * .9, '#ffffff', .7, .1, 1); }; feest *= .3;
    } else if (e.rol === 'kiekt') { // fotografe bij het podium: wijst, telt af, kijkt door de zoeker en steekt haar duimen op
      const F = rij.foto, T = rij.podium?.fase === 'pose' ? rij.T : -1, kijkt = T < 0 ? 0 : demp(T, 1.7, 2.3, 3.9, 4.4), roept = T < 0 ? 0 : demp(T, .3, .6, 1.4, 1.8), blij = T < 0 ? 0 : demp(T, 4.3, 4.7, 6.2, 6.8), rusten = 1 - Math.max(kijkt, roept, blij);
      H.x = F.ex; H.z = F.ez; const naarRij = T < 0 && !rij.podium ? demp((t + 3) % 11, 1, 2, 7, 8.4) : 0; H.ry = draaiRustig(e, hoekNaar(F.kop, F.kop + 1.75, naarRij), dt); e.vast = kijkt > .5; buk = .02 + .2 * kijkt; H.hx += .12 * kijkt - .08 * roept; H.hy *= 1 - kijkt;
      for (const q of [0, 1]) { const z = q ? 1 : -1; wil(q, kijkt, [z * .1, .86, .3], [-z * .8, .3, .4], [0, .5, .85], .25, [z * .9, -.7, -.3]); wil(q, blij, [z * .2, .9 + .02 * Math.sin(t * 7), .24], [-z, 0, .2], [0, .4, .9], 1, [z * .9, -.8, -.4]); }
      elfZwaai(e, 1, t, Math.max(roept, naarRij * demp((t + 3) % 11, 3, 3.5, 6, 6.8))); wil(0, rusten * (1 - naarRij * .5) * demp(t % 14, 2, 3, 9, 10), [-.05, .93, .3], [.6, .2, .5], [.2, .5, .85], .3, [-.9, -.7, -.3]); H.y += Math.abs(Math.sin(t * 7)) * .02 * blij; feest *= .8; if (rij.k < .5) H.y -= 60;
    } else { // bij het podium: klapt mee en zwaait naar de bezoekers
      const k = (t + f) % 12; H.x = e.x; H.z = e.z; H.ry = .1 + ruis1(t * .12, 2) * .3; const c = demp(k, .5, .9, 5, 5.6); elfKlap(t, c); H.y += Math.abs(Math.sin(t * 6.1)) * .006 * c; elfZwaai(e, 1, t, demp(k, 6.5, 7, 10.5, 11.2));
    }
    if (zwaait > 0) { // nakijken en uitwuiven, het hoofd volgt de slee
      const d = eV.copy(slee.position).sub(e.p), h = Math.atan2(d.x, d.z), v = Math.atan2(Math.sin(h - H.ry), Math.cos(h - H.ry)); e.draai = hoekNaar(e.draai ?? H.ry, H.ry + klem(v, -2.4, 2.4) * .75, Math.min(1, dt * 2.6)); H.ry = hoekNaar(H.ry, e.draai, zwaait); const rest = klem(Math.atan2(Math.sin(h - H.ry), Math.cos(h - H.ry)), -1, 1); H.hy = meng(H.hy, rest * .8, zwaait); H.hx = meng(H.hx, -klem(Math.atan2(d.y, Math.hypot(d.x, d.z)), 0, .7), zwaait); elfZwaai(e, 1, t, zwaait * demp((t + f) % 9, 0, .5, 6.8, 7.6));
    } else e.draai = undefined;
    const q = t - e.actie; if (q < 2.6 && !e.zit && e.rol !== 'trein') { const p = demp(q, 0, .3, 2, 2.6), h = Math.atan2(camera.position.x - H.x, camera.position.z - H.z); if (e.rol !== 'ladder') H.ry = hoekNaar(H.ry, h, p); H.hy *= 1 - p; elfZwaai(e, e.rol === 'ladder' ? 1 : 0, t, p); }
    e.ritme = null; if (feest > .01) elfDanst(e, feest); if (e.rol === 'dorp') kermis.elfdorp.feestje.naDans(e);
    if (SMAN.elf?.(e)) H.y -= 60; // staat hij in de weg van de film, dan is hij er even niet
    zetElf(e, buk, op, t, dt); na?.();
  }
  for (const k in elfDeel) if (elfDeel[k].instanceMatrix) elfDeel[k].instanceMatrix.needsUpdate = true;
}

const lees = { V: null, nr: 0, zin: -1, s: 0, klaar: -99 }; // welk verhaaltje opa elf nu voorleest, en waar hij zit
await adem(18);
/* ---------- Winterkermis met sleeheuvel: zie src/kermis.js ---------- */
const kermis = await maakKermis({ adem, THREE, V3, Bouw, scene, camera, hoogte, hoogte0, grondVlak, vastMat, lichtMat, popMat, figMat: figuur.stof, woudMat, gloedMat, boomVorm, SIERKLEUR, BONT, PLANK, BALLEN, WIT, HOUT, GOUD, DENGROEN, KERSTROOD, lampjes, raakvlak, raakvlakken, stok, kogel, rol, ring, groen, strik, sneeuwdek, plat, sterVorm, HART, pop3, lantaarn, ton, kist, lamp, uTijd, uSchaal, uRook, rustig,
  renderer, volk: kermisVolk, volkMeshes: kermisMeshes, vlekMat: figuur.vlek.material, H, HAND, VOET, STAP, staat, stapt, zetBeen, reik, grijp, rustArmen, wuif, gebaar, blik, lacht, wijst, klapt, ruis1, demp, maakM, schiet, willekeur, uKlaar, uAvond, nacht: () => sfeer.maan, figuren: () => figuren(), zonderVolk: (...a) => zonderVolk(...a), kshow, slee, toestel, springt, uSlag, uDans, kudde, elf: { wil, omvat, elfZwaai, elfKlap, elfHandWereld }, zeg: () => false /* een ballon zonder stem bestaat niet: gebruik spreekt of laatSpreken */, laatSpreken: (f, ids, vanzelf) => !!f && (!vanzelf || voor.vrij && !voor.naam && !document.hidden && $('cadeau').hidden && !document.querySelector('dialog[open]')) && !!spreekt(ids, null, null, f), hangBallen, boomTik: (...a) => boomTik(...a), spreekt, laatZeggen: (id, P) => laatZeggen(id, P), vertel: V => vertel(V), lees, magSpreken: () => magSpreken(), muziekVrij: () => !kshow.aan && !kshow.straks && !voor.naam && !(stil.muziek && !stil.muziek.paused), bovenElf: e => bovenElf(e), geluid, meld, regenVonken, tint: () => [uTA.value, uTB.value], naarKermis: () => gaNaar('kermis') });
await adem(25);
/* ---------- Kerstkoor met muzikanten: zie src/koor.js ---------- */
const koor = maakKoor({ THREE, V3, Bouw, scene, camera, volk: koorVolk, delen: koorDelen, popMat, woudMat, gloedMat, boomVorm, PLANK, lampjes, raakvlak, groen, strik, vlekMat: figuur.vlek.material, krans: drukte.krans, rustig, H, staat, blik, ruis1, demp, kshow, uDans, springt,
  inZicht: (...a) => inZicht(...a), nacht: () => sfeer, verborgen: () => kman.soort === 'verhaal', voor: () => voor.naam, speel: (id = 'koor', url) => speelVoor(id.startsWith('koor') ? id : `koor-${id}`, url || koorUrl(id)), stop: () => { stopVoor(); hervat(); }, bron: () => muziekNu() });
// Het koor kent verschillende liedjes. Elke tik is het volgende. Dat lied staat al klaar, dan begint het meteen
const KOORLIED = [...LIEDEREN, { id: 'stille', bestand: 'kerknacht', naam: 'Silent Night' }], koorGeluid = { nr: 0, blob: {} };
const koorBestand = id => `muziek/${(KOORLIED.find(l => `koor-${l.id}` === id) || KOORLIED[0]).bestand}.mp3`, koorUrl = id => koorGeluid.blob[koorBestand(id)] || koorBestand(id);
function haalKoor() { const u = koorBestand(`koor-${KOORLIED[koorGeluid.nr].id}`); if (u in koorGeluid.blob) return; koorGeluid.blob[u] = ''; fetch(u).then(a => a.ok ? a.blob() : Promise.reject()).then(b => { koorGeluid.blob[u] = URL.createObjectURL(b); }).catch(() => { delete koorGeluid.blob[u]; }); }
const koorHoort = () => !kshow.aan && !kman.soort && !document.hidden && Math.hypot(camera.position.x - koor.camera.breed.d[0], camera.position.z - koor.camera.breed.d[2]) < 18; // sta je er nog bij, dan volgt vanzelf het volgende lied
function zingKoor() { const L = KOORLIED[koorGeluid.nr]; koor.zing(true, { lied: `koor-${L.id}` }); koorGeluid.nr = (koorGeluid.nr + 1) % KOORLIED.length; setTimeout(haalKoor, 1500); return L; }
// Welke muziek klinkt er op dit moment, en hoever staat ze? Altijd de tijd van het geluid zelf
function muziekNu() {
  if (kshow.aan) return { id: kshow.film ? { kerst: 'show', eindejaar: 'show-eindejaar', winter: 'show-winter', nieuwjaar: 'show-middernacht' }[kshow.verhaal] : kshow.P.geluid || 'show', t: kshow.verhaal === 'nieuwjaar' ? kshow.A + 30 : kshow.A - (kshow.S?.van || 0), loopt: true, vast: true }; const e = voor.el, m = stil.muziek;
  if (voor.naam && /^(koor.*|draai|dans)$/.test(voor.naam)) return { id: voor.naam, t: e.currentTime, loopt: !e.paused && e.currentTime > 0 };
  if (m && !m.paused && !m.muted && m.currentTime > 0 && stil.lied >= 0) return { id: LIEDJES[stil.lied].id, t: m.currentTime, loopt: true }; return null;
}

await adem(27);
/* ---------- Sferen ---------- */
const SFEREN = {
  dag: { naam: 'Dag', boven: '#3f86c6', midden: '#9cc8e6', horizon: '#f3e4d8', hs: '#c3dcff', hg: '#a9a2b0', hi: .82, zon: '#ffe6c2', zi: 1.75, zp: [-48, 58, 40], licht: .75, lamp: .4, gloed: 0, punt: 0, ster: 0, maan: 0, vlok: '#ffffff', rook: '#f2f4fa', belicht: 1.3 },
  schemer: { naam: 'Schemer', boven: '#223c78', midden: '#8b6cab', horizon: '#f2a58e', hs: '#8fa0ea', hg: '#6a5680', hi: .92, zon: '#ffa283', zi: 1.4, zp: [-68, 32, 36], licht: 1.45, lamp: 1, gloed: .42, punt: .8, ster: .35, maan: .55, vlok: '#f4ecff', rook: '#c9b6d6', belicht: 1 },
  nacht: { naam: 'Nacht', boven: '#040919', midden: '#10244c', horizon: '#33517f', hs: '#5674c8', hg: '#232f52', hi: .8, zon: '#a8c0ff', zi: 1, zp: [-55, 50, -28], licht: 1.55, lamp: 1.05, gloed: .5, punt: 1, ster: 1, maan: 1, vlok: '#cfdcff', rook: '#7f8fb8', belicht: 1.05 }
};
const kleurSleutels = ['boven', 'midden', 'horizon', 'hs', 'hg', 'zon', 'vlok', 'rook'], getalSleutels = ['hi', 'zi', 'licht', 'lamp', 'gloed', 'punt', 'ster', 'maan', 'belicht'];
const alsSfeer = s => { const u = { zp: new V3(...s.zp) }; kleurSleutels.forEach(k => u[k] = new THREE.Color(s[k])); getalSleutels.forEach(k => u[k] = s[k]); return u; };
const laadbeeldOpen = () => !!$('laden') && !$('laden').classList.contains('weg'); // zolang de laadpagina er staat, houdt de pagina de kleur van haar lucht
const SNEEUWKLEUR = { dag: '#dfdfe0', schemer: '#a893bb', nacht: '#6f83bd' };
let sfeerNaam = 'nacht', sfeer = alsSfeer(SFEREN.nacht), van = null, naar = null, sfeerT = 1;
const film_lampen = { aan: false }; // het aantal lampen zit in elke shader: tijdens een verhaal blijven ze allemaal aan, desnoods op nul
function pasSfeerToe(schaduw = true) {
  hemel.boven.value.copy(sfeer.boven); hemel.midden.value.copy(sfeer.midden); hemel.horizon.value.copy(sfeer.horizon);
  scene.fog.color.copy(sfeer.horizon).lerp(sfeer.midden, .35);
  hemi.color.copy(sfeer.hs); hemi.groundColor.copy(sfeer.hg); hemi.intensity = sfeer.hi * 1.6;
  zon.color.copy(sfeer.zon); zon.intensity = sfeer.zi * 1.5; zon.position.copy(sfeer.zp).multiplyScalar(1.3);
  lichtMat.color.setScalar(sfeer.licht); uLamp.value = sfeer.lamp; gloedMat.color.set('#ff9a45').multiplyScalar(sfeer.gloed); randGloed.mesh?.material.color.setScalar(sfeer.gloed * 1.6);
  puntLichten.forEach(l => { if (l.userData.k) l.color.copy(l.userData.k); l.intensity = l.userData.i * sfeer.punt; l.visible = sfeer.punt > .01 || film_lampen.aan; });
  sterMat.opacity = sfeer.ster; maanMat.opacity = sfeer.maan; uVlok.value.copy(sfeer.vlok); uRook.value.copy(sfeer.rook); renderer.toneMappingExposure = sfeer.belicht;
  bergen[0].color.copy(sfeer.horizon).lerp(sfeer.midden, .62); bergen[1].color.copy(sfeer.horizon).lerp(sfeer.midden, .45).lerp(sfeer.boven, .22);
  hemel.uPool.value = sfeer.ster > .5 ? (sfeer.ster - .5) * 2 : 0;
  if (schaduw) renderer.shadowMap.needsUpdate = true;
  document.documentElement.style.setProperty('--sneeuw', SNEEUWKLEUR[sfeerNaam]); if (!bovenlucht && !laadbeeldOpen()) document.documentElement.style.setProperty('--hemel', SNEEUWKLEUR[sfeerNaam]);
}
function kiesSfeer(naam, direct) {
  sfeerNaam = naam; van = alsSfeer(SFEREN[naam]); kleurSleutels.forEach(k => van[k].copy(sfeer[k])); getalSleutels.forEach(k => van[k] = sfeer[k]); van.zp.copy(sfeer.zp);
  naar = alsSfeer(SFEREN[naam]); sfeerT = direct ? .9999 : 0; $('t-sfeer').textContent = SFEREN[naam].naam; $('k-sfeer').setAttribute('aria-label', `Tijdstip: ${SFEREN[naam].naam}. Tik om te wisselen`);
}
// De echte tijd: het licht schuift mee met de zon. Wie zelf een ander tijdstip kiest, houdt dat tot het volgende deel van de dag, of tot hij het dorp opnieuw opent
const dagdeel = self.dagdeel, dagritme = { zelf: null, uit: !!window.__stil };
function volgTijd(direct, nu = new Date()) {
  if (dagritme.uit) return; const D = dagdeel(nu); if (dagritme.zelf) { if (dagritme.zelf === D.naam) return; dagritme.zelf = null; }
  if (kshow.aan || kshow.straks || kman.soort === 'verhaal' || !direct && sfeerT < 1) return; // een show of verhaaltje heeft zijn eigen licht
  const a = alsSfeer(SFEREN[D.van]), b = SFEREN[D.naar], doel = alsSfeer(b); kleurSleutels.forEach(k => doel[k].lerpColors(a[k], doel[k], D.u)); getalSleutels.forEach(k => doel[k] = a[k] + (doel[k] - a[k]) * D.u); doel.zp.lerpVectors(a.zp, doel.zp, D.u);
  if (dagritme.loopt && sfeerNaam === D.naam && getalSleutels.every(k => Math.abs(doel[k] - sfeer[k]) < .004)) return; kiesSfeer(D.naam, direct); naar = doel; dagritme.loopt = true;
}
function zetSfeer(dt) {
  if (sfeerT >= 1) return;
  sfeerT = Math.min(1, sfeerT + dt / 1.8); const u = glad(0, 1, sfeerT);
  kleurSleutels.forEach(k => sfeer[k].copy(van[k]).lerp(naar[k], u)); getalSleutels.forEach(k => sfeer[k] = van[k] + (naar[k] - van[k]) * u); sfeer.zp.copy(van.zp).lerp(naar.zp, u); pasSfeerToe(!kshow.aan || sfeerT >= 1 || (schaduwBeurt = !schaduwBeurt)); // bij de start van de show schuift de schaduw om het andere beeld op, dat scheelt een kwart van het tekenwerk
}
let schaduwBeurt = false;

/* ---------- De kerk: deuren, interieur met kerststal, torenklok en duiven, zie src/kerk.js ---------- */
const kerk = maakKerk({ THREE, scene, camera, uTijd, stuiter: uStuiter, sfeer: () => sfeer, scherm, show: () => kshow.aan && kshow.t < 49.5, gaNaar: (n, direct) => gaNaar(n, direct), naam: n => { $('t-plek').textContent = ''; $('t-kraam').textContent = n; } }); // de muziek die speelt, loopt binnen gewoon door
kerk.klaar = L => { if (opwarm.af) warmOpnieuw(false); else if (opwarm.rij) { opwarm.rij.push(...L); opwarm.taal.push(...L); } }; // mee opwarmen
const klokUrl = {}; function klokGeluid(n) { if (!klokUrl[n]) { const [b, piek] = EFFECT.klok(n); klokUrl[n] = URL.createObjectURL(alsWav(b, piek)); for (const k in klokUrl) if (+k !== n && (k % 12) + 1 !== n && (n % 12) + 1 !== +k) { URL.revokeObjectURL(klokUrl[k]); delete klokUrl[k]; } } return klokUrl[n]; }
const uurSlagen = (d = new Date()) => d.getHours() % 12 || 12;
function luid() { const n = uurSlagen(); kerk.slaan(n, true); speelVoor('klok', klokGeluid(n)); } // een tik op de toren: het echte uur, 13 uur is een slag
let uurWas = new Date().getHours(), uurKlaar = 0;
function zetUurwerk() { // op het hele uur slaat ze vanzelf. Is er een stem, een verhaal of de show, dan zwijgt ze
  const d = new Date(), u = d.getHours(); if (u !== uurWas) { uurWas = u; if (d.getMinutes() === 0 && !document.hidden && !kshow.aan && !kshow.straks && !kman.soort) { const n = uurSlagen(d), mag = voor.vrij && !voor.naam && !treinStil() && cadeau.hidden; if (mag) luid(); else kerk.slaan(n); } }
  if (d.getMinutes() > 54 && uurKlaar !== u && !kshow.aan && opwarm.af) { uurKlaar = u; setTimeout(() => klokGeluid(u % 12 + 1), 0); } // de slagen van het volgende uur liggen vooraf klaar
}
const kerkLoop = { s: 0 };
function zetKerkLoop() { // tijdens de rondgang gaan de deuren open als je eraan komt en achter je weer dicht
  const w = ((loop.u % RONDE) + RONDE) % RONDE, a = ROUTE.kerkIn.u, b = ROUTE.kerkUit.u, s = loop.aan ? glad(a - 1, a + .15, w) * (1 - glad(b - .1, b + .75, w)) : 0;
  if (s > 0 || kerkLoop.s > 0) kerk.zet(s > 0 ? s : null); kerkLoop.s = s;
}
function zetKerkFeest() { // de finale van de show: de klok luidt, de deuren zwaaien open, de duiven vliegen op en binnen viert het licht mee
  const t = kshow.t, s = kshow.aan && t >= 49 ? glad(49.2, 50.5, t) * (kshow.S?.nieuw ? 1 - glad(52.7, 53.7, t) : 1) : 0; feest.uDeur && (feest.uDeur.value = glad(0, .35, s)); if (s > 0) kerk.zet(Math.max(.001, s)); else if (kerkLoop.feest) kerk.zet(null); // de projectie laat de deur vrij; met nieuwjaar gaat ze daarna weer dicht, zodat het jaartal volledig op de toren past
  if (s > 0 && !kerkLoop.feest) { kerk.slaan(5); kerkLoop.tel = 0; } kerkLoop.feest = s > 0;
  const m = kshow.aan ? demp(t, 49.6, 50.6, 60.5, 62.5) * kshow.m : 0, tel = (kshow.s - 12) / .5; kerk.feest = m > .01 ? { m, puls: .5 + .5 * Math.cos(tel * Math.PI * 2), tel } : null;
  if (m > .3 && t < 53 && !rustig) for (let T = 50.5; T < 52.45; T += .18) if (t >= T && kerkLoop.tel < T) { kerkLoop.tel = T; const z = T < 51.3 ? -23.5 : -28.4; for (let i = 0; i < 26; i++) { vP.set(willekeur(-1.7, 1.7), willekeur(3.6, 5), z + willekeur(-2, 2)); schiet(vP, willekeur(-.5, .5), willekeur(-.4, .5), willekeur(-.5, .5), pak(['#ffd98a', '#fff3cf', '#ffb84a']), willekeur(.9, 1.7), willekeur(.05, .11), 1); } } // gouden sterrenregen in het schip, op de maat
}
function zetKerk(dt) { if (kshow.aan || kerkLoop.feest) zetKerkFeest(); zetKerkLoop(); if (kerk.slag.klank && voor.naam !== 'klok') kerk.stopSlag(); kerk.werk(dt); }

/* ---------- Beeld en formaat ---------- */
// Figuren staan met velen in een mesh. Vlak voor het tekenen gaan enkel de delen die in beeld zijn, in dezelfde volgorde, naar een tekenmesh: de rest kost dan niets, en er moet per beeld minder naar de grafische kaart
const pakF = new THREE.Frustum(), pakM = new THREE.Matrix4(), pakP = new Float64Array(24), pakken = [...alleMensen.filter(m => m !== figuur.vlek), /* de kermis pakt haar volk zelf al in */ ...Object.values(elfDeel).filter(m => m?.isInstancedMesh && m !== elfDeel.vlek), ...Object.values(kudde).filter(m => m.isInstancedMesh)].map(m => {
  const maak = () => { const t = new THREE.InstancedMesh(m.geometry, m.material, m.instanceMatrix.count); t.instanceMatrix.setUsage(THREE.DynamicDrawUsage); t.count = 0; t.frustumCulled = false; t.receiveShadow = m.receiveShadow; t.renderOrder = m.renderOrder; t.publiek = m.publiek; if (m.instanceColor) t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceColor.array.length), 3); return t; }, t = maak();
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const klein = m.geometry.boundingSphere.radius < .11, N = m.instanceMatrix.count, veel = !klein && N >= 24 && (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) > 900;
  const v = veel ? maak() : null; m.parent.add(t); if (v) { v.visible = false; m.parent.add(v); } m.parent.remove(m); return { m, t, wie: new Int32Array(N).fill(-1), v: -1, klein, ruw: null, ver: v, verG: null, verWie: v && new Int32Array(N).fill(-1), verV: -1, was: v && new Uint8Array(N), lijst: v && new Int32Array(N) };
});
let hoogZicht = false; // kijk je van hoog boven op heel het dorp, dan is een mens maar enkele beeldpunten groot: grovere vormen volstaan, en knopen en vingers tekenen we niet
function pakIn(cam) {
  cam.updateMatrixWorld(); pakF.setFromProjectionMatrix(pakM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); pakF.planes.forEach((p, i) => { pakP[i * 4] = p.normal.x; pakP[i * 4 + 1] = p.normal.y; pakP[i * 4 + 2] = p.normal.z; pakP[i * 4 + 3] = p.constant; });
  { const px = cam.position.y < 45 ? 1e3 : renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360) * (cam.position.y - 14)); hoogZicht = px < (hoogZicht ? 17 : 15); }
  const K = (renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360))) ** 2, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; // K / afstand² = (beeldpunten per meter)²
  for (const q of pakken) { const { m, t, wie } = q; t.visible = m.visible && !(hoogZicht && q.klein); if (q.ver) q.ver.visible = false; if (!t.visible) continue; if (hoogZicht) q.ruw ??= kermis.grof(m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, .075); const vorm = hoogZicht ? q.ruw : m.geometry; if (t.geometry !== vorm) t.geometry = vorm; if (t.material !== m.material) t.material = m.material;
    const A = m.instanceMatrix.array, B = t.instanceMatrix.array, { center: c, radius: R } = m.geometry.boundingSphere, N = m.count, splits = !hoogZicht && q.verG; let n = 0, f = 0, anders = false;
    for (let i = 0; i < N; i++) { const j = i * 16, s = Math.max(A[j] * A[j] + A[j + 1] * A[j + 1] + A[j + 2] * A[j + 2], A[j + 4] * A[j + 4] + A[j + 5] * A[j + 5] + A[j + 6] * A[j + 6], A[j + 8] * A[j + 8] + A[j + 9] * A[j + 9] + A[j + 10] * A[j + 10]); if (s < 1e-9) continue;
      const x = A[j] * c.x + A[j + 4] * c.y + A[j + 8] * c.z + A[j + 12], y = A[j + 1] * c.x + A[j + 5] * c.y + A[j + 9] * c.z + A[j + 13], z = A[j + 2] * c.x + A[j + 6] * c.y + A[j + 10] * c.z + A[j + 14], r = -(R * Math.sqrt(s) + .25); let in_ = true;
      for (let p = 0; p < 24; p += 4) if (pakP[p] * x + pakP[p + 1] * y + pakP[p + 2] * z + pakP[p + 3] < r) { in_ = false; break; } if (!in_) continue;
      if (splits) { const px2 = K / ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2), w = px2 < (q.was[i] ? 3800 : 3000) ? 1 : 0; q.was[i] = w; if (w) { q.lijst[f++] = i; continue; } } // verder dan zo'n dertig meter: de grovere vorm, op minder dan een beeldpunt na dezelfde
      const o = n * 16; for (let k = 0; k < 16; k++) B[o + k] = A[j + k]; if (wie[n] !== i) { wie[n] = i; anders = true; } n++; }
    if (f && f < 6 && n) { for (let g = 0; g < f; g++) { const i = q.lijst[g], j = i * 16, o = n * 16; for (let k = 0; k < 16; k++) B[o + k] = A[j + k]; if (wie[n] !== i) { wie[n] = i; anders = true; } n++; } f = 0; } // een handvol: dan is een extra tekenopdracht duurder dan de winst
    if (f) { const u = q.ver, D = u.instanceMatrix.array; let nieuw = false; u.visible = true; if (u.geometry !== q.verG) u.geometry = q.verG; if (u.material !== m.material) u.material = m.material; for (let g = 0; g < f; g++) { const i = q.lijst[g], j = i * 16, o = g * 16; for (let k = 0; k < 16; k++) D[o + k] = A[j + k]; if (q.verWie[g] !== i) { q.verWie[g] = i; nieuw = true; } } u.count = f; q.verV = pakKlaar(m, u, q.verWie, f, nieuw, q.verV); }
    t.count = n; if (!n) { t.visible = false; continue; } q.v = pakKlaar(m, t, wie, n, anders, q.v); }
}
function pakKlaar(m, t, wie, n, anders, v) { // de matrices en, als er iemand wisselde, ook de kleuren naar de grafische kaart
  t.instanceMatrix.clearUpdateRanges(); t.instanceMatrix.addUpdateRange(0, n * 16); t.instanceMatrix.needsUpdate = true;
  if (m.instanceColor && (anders || v !== m.instanceColor.version)) { v = m.instanceColor.version; const C = m.instanceColor.array, D = t.instanceColor.array; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) D[i * 3 + k] = C[wie[i] * 3 + k]; t.instanceColor.clearUpdateRanges(); t.instanceColor.addUpdateRange(0, n * 3); t.instanceColor.needsUpdate = true; }
  return v;
}
const verRij = pakken.filter(q => q.ver); // de grovere vormen komen er een voor een bij als het dorp al draait, zodat het openen er niets van merkt
function maakVer() { const q = verRij.pop(); if (q) q.verG = kermis.grof(q.m.geometry.index ? q.m.geometry.toNonIndexed() : q.m.geometry, .03); }
const bovenlucht = document.documentElement.classList.contains('waas') && maakBovenlucht(renderer), teken = () => { pakIn(camera); renderer.render(scene, camera); if (bovenlucht) bovenlucht(pr); };
const KEREN = (() => { try { const nu = Date.now(), k = JSON.parse(sessionStorage.getItem('kerstdorp-keren') || '[]').filter(t => nu - t < 18e4); k.push(nu); sessionStorage.setItem('kerstdorp-keren', JSON.stringify(k)); return k.length; } catch { return 1; } })(); // ging het dorp net al een paar keer opnieuw open, dan tekenen we wat lichter
let pr = Math.min(devicePixelRatio || 1, KEREN > 3 ? 1.25 : KEREN > 2 ? 1.6 : 2), moetMeten = true, vorigFormaat = '';
// Alleen aanroepen vlak voor het tekenen: een formaatwissel maakt het canvas leeg
function meet() {
  moetMeten = false;
  const w = scherm.w = doek.clientWidth, h = scherm.h = doek.clientHeight; scherm.kop = $('paneel').getBoundingClientRect().bottom + 8; scherm.kopB = document.querySelector('header').getBoundingClientRect().right + 8; scherm.knop = $('knoppen').getBoundingClientRect().bottom + 12;
  const f = [w, h, pr].join(); if (!w || !h || f === vorigFormaat) return; vorigFormaat = f;
  const oud = camera.aspect, a = w / h;
  camera.aspect = a; basisHoek = a < .8 ? 50 : 38; if (!gestart) camera.fov = basisHoek; /* daarna glijdt zetHoek er rustig naartoe, zonder sprong als de adresbalk verschijnt */ camera.updateProjectionMatrix(); if (loop.aan) zetOverzicht();
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  uSchaal.value = h * pr / (2 * Math.tan(camera.fov * Math.PI / 360));
  if (gestart && (zicht === 'dorp' || RONDES[zicht]) && Math.abs(oud - a) > .2) gaNaar(zicht, true);
  if (gestart && kshow.aan) dronen.vast?.weer(); // gedraaid scherm: de tekst zoekt een nieuwe vrije plek
}
let gestart = false;
new ResizeObserver(() => { moetMeten = true; }).observe(doek);
doek.addEventListener('webglcontextlost', e => { e.preventDefault(); meld('Even geduld, het dorp wordt hersteld', 9e4); });
doek.addEventListener('webglcontextrestored', () => { bewaarPlek(); if (KEREN < 5) location.reload(); else meld('Sluit even andere apps en open het dorp dan opnieuw', 9e5); }); // de vormen staan enkel nog op de grafische kaart: opnieuw laden, en meteen terug naar waar je was

/* ---------- Uitzichten ---------- */
const ZICHT = {
  dorp: null, markt: null, kerk: [[0, 9.5, -17.5], [10.5, 5.5, 6.5]],
  vijver: [[-15, 1.2, 22.8], [-3.2, 6.2, 33.5]], trein: null, station: null, halte: null, slee: null
};
let zicht = 'dorp', vlucht = null, treinVorig = null, treinPerron = false; // treinPerron: vanaf het perron kijken in plaats van meerijden
const treinPunt = () => { const a = trein.hoek - .08; return new V3(Math.sin(a) * SPOOR, 2.2, Math.cos(a) * SPOOR); };
let zitM = 0; const paarBreed = () => .42 * (1 - glad(.7, 1.1, camera.aspect));
let paarVakT = -1, paarVakM = null; // het vrije stuk van het scherm: links van de knoppen, onder de klok en boven het menu
function paarVak() {
  if (paarVakM && Math.abs(performance.now() - paarVakT) < 250) return paarVakM; paarVakT = performance.now();
  const W = scherm.w || 1, H = scherm.h || 1, menu = $('keuze').hidden ? null : $('keuze').getBoundingClientRect(), nav = document.querySelector('nav').getBoundingClientRect(), kn = $('knoppen').getBoundingClientRect(), onder = nav.height ? nav.top : H - 60;
  const x1 = kn.width ? kn.left - 6 : W - 8; return paarVakM = W < H ? { x0: 6, x1, y0: scherm.kop + 44, y1: (menu ? menu.top : onder) - 8 } : { x0: Math.max(scherm.kopB, menu && menu.left < 60 ? menu.right + 8 : 0), x1, y0: 52, y1: (menu && menu.left >= 60 ? menu.top : onder) - 6 };
}
function paarBeeld(h) { // zo dicht mogelijk, met allebei volledig in het vrije stuk van het beeld. Zitten ze, dan gaat de camera achteruit
  const V = paarVak(), f = Math.tan(meng(basisHoek, wijdeHoek(), paarBreed()) * Math.PI / 360), W = scherm.w || 1, H = scherm.h || 1, a = camera.aspect, half = meng(1.7, 2.7, zitM), top = PODIUM.y + meng(2.8, 2.6, zitM), voet = PODIUM.y - .12;
  const bw = (V.x1 - V.x0) / W, bh = Math.max(.2, (V.y1 - V.y0) / H), cx = (V.x0 + V.x1) / W - 1, cy = 1 - (V.y0 + V.y1) / H, ver = Math.max((top - voet) / (2 * f * bh), half / (f * a * bw), 6.4) + .9, y = 2.35 + ver * .085;
  const mid = (top + voet) / 2, op = Math.atan((mid - y) / ver) - Math.atan(cy * f), opzij = -cx * f * a * ver, d = new V3(PODIUM.x + .05, 0, PODIUM.z), p = new V3(d.x + Math.sin(h) * ver, y, d.z + Math.cos(h) * ver);
  d.x += Math.cos(h) * opzij; d.z -= Math.sin(h) * opzij; d.y = y + Math.tan(op) * ver; return [d, p];
}
// Heel het dorp in beeld, van de molen tot de rendierwei en van de halte tot het station: de camera zoekt zelf de kortste afstand waarop alles past
const UITERSTEN = [[-40, 20, -42], [-26, 20, -42], [0, 26, -17.5], [-10, 8, -30], [12, 8, -30], [48, 8, -6], [48, 8, 14], [40, 9, 42], [41, 8, 56], [33.6, 14, 48], [17, 14, 48], [36, 1, 68], [27, 4, 73], [5, 3, 70], [-19, 3, 70], [-31, 2, 70], [-37, 4, 56], [-36, 4, 22]].map(q => new V3(...q)), ovzCam = new THREE.PerspectiveCamera(), ovzV = new V3(), ovzR = new V3(), ovzU = new V3(); let hdSleutel = '', hdUit = null;
const dorpBreed = () => .42 * (1 - glad(.7, 1.1, camera.aspect)), dorpHoek = () => meng(basisHoek, wijdeHoek(), dorpBreed());
function dorpszicht() {
  const nav = document.querySelector('nav').getBoundingClientRect(), H = scherm.h || 1, fov = dorpHoek(), a = camera.aspect, sleutel = [a.toFixed(3), H, Math.round(nav.top), scherm.kop, fov.toFixed(1)].join(); if (sleutel === hdSleutel) return [hdUit[0].clone(), hdUit[1].clone()]; hdSleutel = sleutel;
  const y1 = 1 - 2 * Math.min(.2, (scherm.kop || 60) / H), y0 = nav.height ? 1 - 2 * (nav.top - 6) / H : -.8, el = meng(.62, .98, 1 - glad(.6, 1.3, a)), d = new V3(3, 3, 20), t = Math.tan(fov * Math.PI / 360), c = ovzCam; let r = 160; c.fov = fov; c.aspect = a; c.updateProjectionMatrix();
  for (let i = 0; i < 40; i++) {
    c.position.set(d.x, d.y + Math.sin(el) * r, d.z + Math.cos(el) * r); c.lookAt(d); c.updateMatrixWorld(); let x0 = 9, x1 = -9, l = 9, h = -9; for (const q of UITERSTEN) { ovzV.copy(q).project(c); x0 = Math.min(x0, ovzV.x); x1 = Math.max(x1, ovzV.x); l = Math.min(l, ovzV.y); h = Math.max(h, ovzV.y); }
    d.addScaledVector(ovzR.set(1, 0, 0).applyQuaternion(c.quaternion), (x0 + x1) / 2 * t * a * r).addScaledVector(ovzU.set(0, 1, 0).applyQuaternion(c.quaternion), ((l + h) / 2 - (y0 + y1) / 2) * t * r); r *= 1 + (Math.max((x1 - x0) / 1.92, (h - l) / (y1 - y0)) - 1) * .8;
  }
  hdUit = [d.clone(), c.position.clone()]; return [d, c.position.clone()];
}
const HALTEBEELD = a => { const h = kermis.elfHaltes.find(q => q.naam === 'Treinhalte'); return [new V3(...h.d), new V3(...h.p)]; };
function standpunt(naam) {
  if (naam === 'dorp') return dorpszicht(); if (naam === 'station') return station.standpunt(camera.aspect); if (naam === 'halte') return HALTEBEELD(camera.aspect);
  if (naam === 'kerstman') return paarBeeld(camera.aspect < 1 ? .1 : .3); if (naam === 'binnen') return kerk.plek();
  const smal = klem(1.15 / camera.aspect, 1, 2.1);
  if (naam === 'show') return showBeeld(); if (naam === 'kman') return kmanBeeld();
  if (naam === 'vijver') return heleVijver(.62, 0); if (RONDES[naam]) return kermisPlek(RONDES[naam].u, RONDES[naam]);
  if (naam === 'markt') { const s = Math.sin(wandel.h), c = Math.cos(wandel.h); const k = Math.max(0, 1 - Math.acos(klem(Math.cos(wandel.h - KOORPLEK.h), -1, 1)) / .4); return [new V3(s * 9.3, camera.aspect > 1 ? 1.8 : 1.32, c * 9.3), new V3(s * (WANDEL_R - .4 * k), 2.25 + 1.3 * k, c * (WANDEL_R - .4 * k))]; } // op ooghoogte, zodat je onder het dak in het kraam kijkt
  if (naam === 'trein' && treinPerron) return station.standpunt(camera.aspect);
  if (naam === 'trein') { const a = trein.hoek - .08, doel = treinPunt(), k = Math.min(smal, 1.45); return [doel, doel.clone().add(new V3(Math.sin(a) * 9 - Math.cos(a) * 9, 6, Math.cos(a) * 9 + Math.sin(a) * 9).multiplyScalar(k))]; }
  if (naam === 'slee') { // schuin achter de slee, en met je vinger draai je er helemaal rond
    const k = Math.min(smal, 1.5) * rondSlee.ver, h = Math.atan2(sleeRichting.x, sleeRichting.z) + rondSlee.a, voor = glad(.1, .8, Math.cos(rondSlee.a)) * (1 - glad(.55, .95, rondSlee.ver)), op = Math.max(klem(rondSlee.h, -.35, 1.35), voor * .62), R = 18 * k, d = slee.position.clone().addScaledVector(sleeRichting, meng(1.5, 5.4, glad(.45, 1, rondSlee.ver))).add(new V3(0, .9, 0));
    const p = d.clone().add(new V3(Math.sin(h) * Math.cos(op) * R, Math.sin(op) * R, Math.cos(h) * Math.cos(op) * R)), bij = 1 - glad(4.5, 9, Math.hypot(p.x, p.z + 17.5)); p.y = Math.max(p.y, 27 * bij, hoogte(p.x, p.z) + 1.4); return [d, p]; // boven de kerktoren blijven
  }
  const [d, p] = ZICHT[naam].map(v => new V3(...v)), f = naam === 'markt' ? 1 : 1 + (smal - 1) * .22;
  if (naam === 'kerk') { const l = glad(.75, 1.3, camera.aspect); return [new V3(meng(-2.3, -.4, l), meng(8.2, 9, l), -17.5), new V3(meng(8.4, 9.4, l), meng(9.4, 8.6, l), meng(2.6, 5.2, l))]; } // heel de kerk, van het kruis tot de trap: naast de klok, links van de knoppen en boven de twee balken. Geen dak of schouw ervoor
  return [d, d.clone().add(p.sub(d).multiplyScalar(f))];
}
/* ---------- Wandelen over de kerstmarkt: vegen of de pijltjes brengen je van kraam naar kraam ---------- */
const WANDEL_R = 5, KRAMEN = [[88, 'beker'], [52, 'bal'], [-52, 'worst'], [-88, 'snoep'], [-124, 'hout'], [KOORPLEK.h * 180 / Math.PI, 'koor'], [-236, 'brood']].map(([g, w]) => ({ h: g * Math.PI / 180, naam: BORD[w] || 'Kerstkoor' })), NK = KRAMEN.length; // in de volgorde waarin je naar rechts wandelt
const wandel = { h: KRAMEN[0].h, doel: KRAMEN[0].h, v: 0, nr: 0, sleep: null, zoom: 1, knijp: 0 };
const kraamHoek = nr => KRAMEN[(nr % NK + NK) % NK].h - Math.floor(nr / NK) * TAU;
function naarKraam(nr) { wandel.nr = nr; wandel.doel = kraamHoek(nr); }
// De naam op de balk hoort altijd bij het kraam dat je ziet, ook als je nog onderweg bent naar het volgende
function toonPlek() { const m = zicht === 'markt', L = m ? KRAMEN : kw.haltes, N = L.length, i = ((m ? dichtsteKraam(wandel.h) : Math.round(kw.u)) % N + N) % N, s = `${i + 1} van ${N}`; if (toonPlek.s !== L[i].naam + s) { toonPlek.s = L[i].naam + s; $('t-kraam').textContent = L[i].naam; $('t-plek').textContent = s; } }
function dichtsteKraam(h) { let b = wandel.nr; for (let n = wandel.nr - NK; n <= wandel.nr + NK; n++) if (Math.abs(kraamHoek(n) - h) < Math.abs(kraamHoek(b) - h)) b = n; return b; }
function zetWandel(dt) {
  if (!wandel.sleep) { // zachte veer naar de gekozen kraam
    const k = 14, d = 2 * Math.sqrt(k); for (let i = 0; i < 2; i++) { const e = dt / 2; wandel.v += ((wandel.doel - wandel.h) * k - wandel.v * d) * e; wandel.v = klem(wandel.v, -1.5, 1.5); wandel.h += wandel.v * e; }
  }
  const [d, p] = standpunt('markt'); controls.target.copy(d); camera.position.copy(p); toonPlek();
}
/* Wandelen over de winterkermis en de heuvel: net als op de markt, van halte naar halte langs een vloeiende lijn */
const maakRonde = haltes => { // de curve loopt door alle haltes en tussenpunten; stap: hoeveel punten vóór elke halte
  const P = [], D = [], n = []; for (const h of haltes) { n.push(P.length); for (const q of [h, ...(h.via || [])]) { P.push(new V3(...q.p)); D.push(new V3(...q.d)); } } n.push(P.length);
  return { haltes, plek: new THREE.CatmullRomCurve3(P, true, 'centripetal'), kijk: new THREE.CatmullRomCurve3(D, true, 'centripetal'), stap: n, u: 0, doel: 0, v: 0, nr: 0, sleep: null, zoom: 1, knijp: 0 };
};
const RONDES = { kermis: maakRonde(kermis.haltes), elfen: maakRonde(kermis.elfHaltes) }; let kw = RONDES.kermis; // de winterkermis en het elfendorp hebben elk hun eigen ronde
function kermisPlek(u, W = kw) { const N = W.haltes.length, S = W.stap, w = ((u % N) + N) % N, i = Math.min(N - 1, Math.floor(w)), a = (S[i] + (w - i) * (S[i + 1] - S[i])) / S[N]; const d = W.kijk.getPoint(a % 1), p = W.plek.getPoint(a % 1), bij = camera.aspect > 1 ? meng(W.haltes[i].dicht || 0, W.haltes[(i + 1) % N].dicht || 0, w - i) : 0; return [d, bij ? p.lerp(d, bij) : p]; } // dicht: liggend mag de camera bij die halte dichterbij, want het beeld is al breder
function naarHalte(nr) { kw.nr = nr; kw.doel = nr; }
function zetKermisWandel(dt) {
  if (!kw.sleep) { const k = 10, d = 2 * Math.sqrt(k); for (let i = 0; i < 2; i++) { const e = dt / 2; kw.v += ((kw.doel - kw.u) * k - kw.v * d) * e; kw.v = klem(kw.v, -1.6, 1.6); kw.u += kw.v * e; } }
  const [d, p] = kermisPlek(kw.u); controls.target.copy(d); camera.position.copy(p); toonPlek();
}
const stapVerder = n => zicht === 'binnen' ? kerk.stap(n) : RONDES[zicht] ? naarHalte(kw.nr + n) : naarKraam(wandel.nr + n), wandelt = () => zicht === 'markt' || !!RONDES[zicht];
// Op een smal scherm kijken we breder, zodat een hele kraam in beeld past
let basisHoek = 40; const wijdeHoek = () => klem(2 * Math.atan(2 / 4.1 / camera.aspect) * 180 / Math.PI, 50, 80);
function zetHoek(dt) {
  if (zicht === 'show' && !vlucht) { uSchaal.value = scherm.h * pr / (2 * Math.tan(camera.fov * Math.PI / 360)); return; } // elke opname heeft haar eigen beeldhoek
  const wijd = wijdeHoek(), wil = zicht === 'kman' && kman.fov ? kman.fov : zicht === 'markt' ? wijd * wandel.zoom : zicht === 'binnen' ? wijd * kerk.loop.zoom : loop.aan ? meng(basisHoek, wijd, loop.breed) * loop.zoom : zicht === 'kerstman' && !kaart.aan ? meng(basisHoek, wijd, paarBreed()) : RONDES[zicht] && !kaart.aan ? wijd * kw.zoom : zicht === 'kerk' && !kaart.aan ? Math.max(wijd, 64) : zicht === 'halte' && !kaart.aan ? meng(basisHoek, wijd, .8) : zicht === 'dorp' && !kaart.aan ? dorpHoek() : basisHoek;
  if (Math.abs(camera.fov - wil) < .02) return; camera.fov += (wil - camera.fov) * (dt > 0 ? 1 - Math.exp(-dt * 4) : 1); if (Math.abs(camera.fov - wil) < .05) camera.fov = wil;
  uSchaal.value = scherm.h * pr / (2 * Math.tan(camera.fov * Math.PI / 360));
}
const toonKerkbalk = aan => { $('kerkbalk').hidden = !aan; document.body.classList.toggle('kerk', aan); }; // bij de kerk: twee knoppen, naar binnen en de klok luiden
const opSpoor = (n = zicht) => n === 'trein' || n === 'station' || n === 'halte'; // meerijden, of op het perron: slepen draait rond
function gaNaar(naam, direct) {
  toonKerkbalk(naam === 'kerk');
  if (naam !== 'dorp') paar.naFeest = false;
  controls.enabled = opSpoor(naam); controls.minDistance = naam === 'markt' || RONDES[naam] ? 2 : 7; controls.maxPolarAngle = naam === 'markt' || RONDES[naam] ? 1.68 : 1.52; /* bij een halte mag je ook iets naar boven kijken */ loop.aan = kaart.aan = false; if (naam === 'slee') Object.assign(rondSlee, SLEEBEELD, { ver: 1, va: 0, vh: 0, sleep: false });
  { const loopt = naam === 'markt' || !!RONDES[naam] || naam === 'binnen'; $('kraambalk').hidden = !loopt; document.body.classList.toggle('markt', loopt); $('kraambalk').setAttribute('aria-label', naam === 'binnen' ? 'Wandelen in de kerk' : naam === 'elfen' ? 'Wandelen door het elfendorp' : naam === 'kermis' ? 'Wandelen over de winterkermis' : 'Wandelen langs de kramen'); $('k-vorige').setAttribute('aria-label', naam === 'binnen' ? 'Achteruit, en naar buiten' : RONDES[naam] ? 'Vorige halte' : 'Vorige kraam'); $('k-volgende').setAttribute('aria-label', naam === 'binnen' ? 'Verder naar de stal' : RONDES[naam] ? 'Volgende halte' : 'Volgende kraam'); }
  if (RONDES[naam]) { kw = RONDES[naam]; kw.sleep = null; kw.v = 0; kw.zoom = 1; naarHalte(zicht === naam && !vlucht ? kw.nr : 0); kw.u = kw.doel; }
  if (naam === 'markt') { wandel.sleep = null; wandel.v = 0; wandel.zoom = 1; naarKraam(dichtsteKraam(wandel.h)); wandel.h = wandel.doel; }
  if (naam === 'station') { controls.autoRotate = false; if (station.eta() > 26) station.roep(); } if (naam === 'halte') controls.autoRotate = false; // de trein komt eraan, zodat je hem ziet binnenrijden
  if (naam === 'trein') { controls.autoRotate = false; treinPerron = station.wilBeeld(); if (!treinPerron && station.eta() > 26) station.roep(); }
  zicht = naam; if (naam === 'markt' || RONDES[naam]) toonPlek(); else toonPlek.s = ''; kerk.betreed(naam, direct || rustig); document.querySelectorAll('[data-zicht]').forEach(b => b.setAttribute('aria-pressed', b.dataset.zicht === (naam === 'binnen' ? 'kerk' : naam)));
  const [doel, plek] = standpunt(naam); treinVorig = null;
  if (direct || rustig) { controls.target.copy(doel); camera.position.copy(plek); vlucht = null; }
  else { vlucht = { t: 0, d0: controls.target.clone(), p0: camera.position.clone() }; vlucht.kerk = kerk.vertrek(naam, vlucht.p0); }
}
const rondSlee = { a: 0, h: 0, ver: 1, va: 0, vh: 0, sleep: false }, SLEEBEELD = { a: Math.PI + .62, h: .4 };
/* ---------- Rondgang: een vloeiende route door het hele dorp. Omhoog vegen of scrollen = verder, opzij vegen = rondkijken ---------- */
const loop = { aan: false, u: 0, doel: 0, v: 0, kijk: 0, kijkV: 0, zoom: 1, breed: 0, til: 0, sleep: false, mengP: new V3(), mengD: new V3(), m: 0 };
const ROUTE = []; { // stap = hoeveel je veegt tot hier (1 is een veeg), plaats van de camera, waar ze naar kijkt, breed = wijd beeld voor de kramen
  const zet = (stap, p, d, breed = 0, naam) => { const k = { stap, p, d, breed }; if (naam) ROUTE[naam] = k; ROUTE.push(k); }, kring = (stap, g, d, breed = 1, R = 5, y = 2.25) => { const h = g * Math.PI / 180; zet(stap, [Math.sin(h) * R, y, Math.cos(h) * R], d || [Math.sin(h) * 9.3, 1.5, Math.cos(h) * 9.3], breed); };
  zet(0, null, null); // overzicht: heel het dorp, hangt af van het scherm
  zet(1.5, [1.4, 14, 63], [-6, 2, 41]); zet(.7, [0, 7.2, 52.4], [-7, 1.6, 41.8]); zet(.6, [-3.4, 5.5, 49.8], [-7.6, 1.2, 41.6]); zet(.7, [-8.8, 5, 49.8], [-10.4, 1, 41.4]); zet(.7, [-14.4, 3.8, 49.5], [-15, 1.35, 40.8], 0, 'slee'); zet(.7, [-13.4, 6.4, 49.6], [-14.6, 1.3, 34]); // over de weg naar beneden, langs de rendieren tot bij de slee, en erover naar de vijver
  zet(1.1, null, null, .6); ROUTE.vijver = [ROUTE.length - 1, ROUTE.length]; zet(1, null, null, .6); zet(1.1, [-4.4, 4.2, 30.4], [-12.6, 1.3, 23.6], .2, 'wegVijver'); // over het spoor, met de hele vijver in beeld, en dan dichterbij
  zet(.8, [-5, 2.55, 23.9], [-6.4, 1.85, 17.1], 0, 'podium1'); zet(.7, [-4.2, 2.7, 23.6], [-5.4, 2, 17], 0, 'podium2'); // kerstman en kerstvrouw
  zet(.8, [-5.4, 3.9, 27.2], [-2.2, 1.2, 22], .3); zet(.9, [-1.5, 4.7, 30.1], [-1.9, 2, 21.4], .4); // de wachtrij voor de foto: van opzij, en dan recht op het poortje
  zet(1, [1, 4.9, 30], [4.4, 1, 21.4], .2); zet(.8, [.6, 4.1, 27.4], [5.1, 1, 21]); // de kerstpost, met het schrijfhoekje
  zet(1, [.3, 3.1, 19.6], [0, 1.9, 5]); zet(.8, [-.2, 2.8, 11], [-4.6, 1.6, 1.5], .3); // door de poort
  const halte = (stap, g) => { kring(stap, g + 1.2); kring(.55, g - 1.2); }; // recht voor een kraam blijf je even hangen, zo veeg je er nooit ongemerkt voorbij
  kring(1, -26, [-9.6, 1.3, 3.4], .8); halte(.8, -52); halte(.9, -88); halte(.9, -124); // braadworst, snoep, speelgoed
  { const K = koor.camera, P = kerk.plekken; zet(.9, K.breed.p.map((q, i) => meng(q, K.dicht.p[i], .56) + (i === 1 ? .8 : 0)), K.breed.d, 1, 'koor'); /* buiten de takken van de kerstboom */ zet(.8, K.dicht.p, K.dicht.d, .6); // het kerstkoor en de muzikanten
    zet(1, [-.4, 2.7, -5.9], [-.1, 4.6, -17.5], .9); zet(.9, P.buiten.p, P.buiten.d, 1, 'kerkIn'); zet(.9, P.portaal.p, P.portaal.d, 1); zet(.9, P.gang.p, P.gang.d, 1, 'gang'); zet(.8, P.stal.p, P.stal.d, 1, 'stal'); // de deuren gaan open: binnen naar de kerststal
    zet(.9, [0, 2.25, -23], [0, 1.9, -30.5], 1); zet(.9, [0, 2.1, -15.4], [0, 2.2, -26], 1); zet(.9, [0, 2.4, -8.6], [0, 3.6, -17.5], 1, 'kerkUit'); } // rustig achteruit weer naar buiten, met de blik op de stal
  zet(.55, [-1.2, 2.6, -9.6], [6.4, 2.9, -10.1], .8); /* tussen twee palen van de lichtslingers door */ zet(.9, [-.9, 2.75, -10.4], [5, 2.7, -1.6], .4, 'markt2'); // buiten draai je je om: de andere helft van de markt, met de boom ernaast
  halte(1.1, -236); halte(.9, -272); halte(.9, -308); // wafels, glühwein, kerstballen
  kring(.8, -350, [0, 1.6, 13]); zet(.8, [.6, 3.3, 12], [1.2, 1.6, 24], .3, 'terug'); // terug naar de poort
  zet(.9, [.2, 4.6, 22.2], [7, 1.4, 27], .3); zet(1, [4.2, 4.4, 27.6], [13, 1.9, 24], .2); zet(1, [8.2, 3.6, 26.2], [6.4, 1.4, 18], .5); zet(1.1, [8.4, 5.2, 34], [14.5, 1.6, 23.5], .3); zet(1, [15.6, 5.4, 34.4], [14.5, 1.6, 23.4], .4); // sneeuwman en draaimolen
  zet(.8, [14.6, 6.4, 37.4], [26, 3.2, 46], .3); zet(.8, [10.5, 8.4, 43.5], [22, 3.4, 53], .4); zet(1, [1.6, 8, 54], [13, 3, 56.5], .4); zet(.9, [-2.6, 5, 63], [8, 2.8, 57.5], .7); // over het spoor naar de winterkermis
  for (const h of [...kermis.haltes, ...kermis.elfHaltes]) for (const [i, q] of [h, ...(h.via || [])].entries()) zet(i ? .7 : .85, q.p, q.d, 1); // langs elke halte: wat er op de kermis bijkomt, zit vanzelf in de rondgang
  zet(1, [5, 9.6, 73.5], [18, 2, 58], .5); zet(1.1, [23, 14, 69], [35, 2, 34], .3); // en van boven nog eens over de hele kermis, naar het station
  zet(1.2, [29, 10, 42], [39, 2, 9], .2); zet(1, [35.8, 5.2, 19.6], [39.2, 1.1, 6.5], .3); zet(.9, [34, 5.4, 15.6], [40.4, 1.2, 4.4], .4); zet(.9, [30.4, 6, 11.4], [43, 1.6, 4.6], .5); // het station: van boven, op het perron en recht op de gevel
  zet(.7, [36, 10.5, 11.6], [40, 2.4, -6], .4); zet(.7, [39.5, 14, 5], [30, 3, -14], .2); zet(.8, [40.5, 17, -5], [8, 3, -3]); /* over het spoor omhoog, niet vlak over de daken */ zet(1.1, [41, 19, -20], [0, 5, -6]); zet(1.2, [10, 28, -50], [0, 6, -8], 0, 'lucht'); // opstijgen en rond het dorp
  zet(1.2, [-13, 17, -52], [-33, 9, -41], .3); zet(1.1, [-23.6, 7, -25.4], [-33.2, 10.6, -39.6], .6, 'molen'); zet(1.2, [-46, 21, -20], [-8, 4, -6]); zet(1.2, [-45, 19, 30], [-4, 3, 14]);
}
let som = 0; for (const k of ROUTE) k.u = som += k.stap; const RONDE = som + 1.8; // en terug naar het overzicht
ROUTE.haltes = [ROUTE.slee.u + .3, ROUTE.podium2.u, ROUTE.lucht.u]; // slee, podium, en vanaf waar de slee weer de volgende is
const kV2 = new V3(), rP = new V3(), rD = new V3(), rT = new V3(), rE = new V3();
function heleVijver(h, breed) { // zo ver weg dat de vijver in de breedte op elk scherm past
  const f = meng(basisHoek, wijdeHoek(), breed) * Math.PI / 360, ver = klem(8.1 / (Math.tan(f) * Math.min(camera.aspect, 1.15)), 15, 40), op = .6;
  return [new V3(VIJVER.x, .4, VIJVER.z), new V3(VIJVER.x + Math.sin(h) * Math.cos(op) * ver, .4 + Math.sin(op) * ver, VIJVER.z + Math.cos(h) * Math.cos(op) * ver)];
}
function routePunt(u, uitP, uitD) { // vloeiende kromme door alle punten, geeft de beeldbreedte terug
  const n = ROUTE.length; u = ((u % RONDE) + RONDE) % RONDE; let i = n - 1; while (ROUTE[i].u > u) i--;
  const K = j => ROUTE[(j + n) % n], U = j => ROUTE[(j + n) % n].u + Math.floor(j / n) * RONDE, u0 = U(i), u1 = U(i + 1), h = u1 - u0, t = (u - u0) / h, t2 = t * t, t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c = -2 * t3 + 3 * t2, d = (t3 - t2) * h, helling = (j, f) => { const l = (f(K(j)) - f(K(j - 1))) / (U(j) - U(j - 1)), r = (f(K(j + 1)) - f(K(j))) / (U(j + 1) - U(j)), w1 = U(j) - U(j - 1), w2 = U(j + 1) - U(j); return (l * w2 + r * w1) / (w1 + w2); };
  const reken = f => a * f(K(i)) + b * helling(i, f) + c * f(K(i + 1)) + d * helling(i + 1, f);
  uitP.set(reken(k => k.p[0]), reken(k => k.p[1]), reken(k => k.p[2])); uitD.set(reken(k => k.d[0]), reken(k => k.d[1]), reken(k => k.d[2])); return klem(reken(k => k.breed), 0, 1);
}
function zetPodiumHalte() { for (const [k, h] of [[ROUTE.podium1, .06], [ROUTE.podium2, .24]]) { const [d, p] = paarBeeld(h); k.p = p.toArray(); k.d = d.toArray(); k.breed = paarBreed(); } } // de halte bij het podium schuift mee als ze gaan zitten of opstaan
function zetOverzicht() {
  const [d, p] = standpunt('dorp'); ROUTE[0].p = p.toArray(); ROUTE[0].d = d.toArray(); ROUTE[0].breed = dorpBreed();
  zetPodiumHalte(); { const w = glad(1.1, 1.7, camera.aspect); ROUTE.wegVijver.d[2] = meng(23.6, 27.6, w); } // op een breed scherm kijk je even van het podium weg
  ROUTE.vijver.forEach((i, q) => { const [d, p] = heleVijver(q ? .95 : .3, .6); ROUTE[i].p = p.toArray(); ROUTE[i].d = d.toArray(); });
}
/* ---------- Vrij bewegen, zoals op een kaart: het dorp plakt aan je vinger, twee vingers zoomen, draaien en kantelen ---------- */
// d = punt op de grond waar je naar kijkt, a = richting, k = eigen kanteling, ver = afstand, til = extra hoogte als een gebouw in de weg staat
const kaart = { modus: false, aan: false, d: new V3(), a: 0, h: .7, k: 0, ver: 40, verWil: 40, aWil: 0, kWil: 0, til: 0, vx: 0, vz: 0, va: 0, sleep: false, anker: null, over: 0, dak: 0, m: 0, mengP: new V3(), mengD: new V3() };
const KAART = { min: 9, max: 150, rand: 56 }, kaartHoek = ver => meng(.42, .74, glad(Math.log(9), Math.log(95), Math.log(Math.max(9, ver)))); // hoe dichter, hoe vlakker je kijkt
let hinder = null; const kS = new V3(), kR = new V3(), kO = new V3();
function kaartHinder() { // gebouwen, bomen en kramen als ronde blokken met een hoogte
  hinder = raakvlakken.filter(m => !m.userData.laag).map(m => { const g = m.geometry.parameters; return { kermis: m.userData.kermis, x: m.position.x, z: m.position.z, r: m.userData.r || Math.hypot(g.width, g.depth) * .43, top: m.position.y + g.height / 2 }; }).filter(o => o.r > .8 && o.r < 12 && o.top > 2.2);
  for (const q of SIER) hinder.push({ x: q[0], z: q[1], r: 1.7 * q[2], top: 6 * q[2] });
  hinder.push({ x: CAROUSEL.x, z: CAROUSEL.z, r: 5.2, top: 6.2 });
}
function startKaart() { // begin precies bij je huidige beeld
  if (kaart.aan) return; if (!hinder) kaartHinder(); vlucht = null; loop.aan = false; controls.enabled = false; toetsen.clear();
  toonKerkbalk(false); if (zicht !== 'dorp') { $('kraambalk').hidden = true; document.body.classList.remove('markt'); } zicht = 'dorp'; document.querySelectorAll('[data-zicht]').forEach(b => b.setAttribute('aria-pressed', false)); $('hint').hidden = true;
  camera.getWorldDirection(kR); const v = Math.atan2(kR.x, kR.z), daal = Math.max(.16, -kR.y), ver = klem((camera.position.y - .8) / daal, 9, KAART.max), vlak = Math.max(.05, Math.hypot(kR.x, kR.z));
  kaart.a = kaart.aWil = v + Math.PI; kaart.ver = kaart.verWil = ver; kaart.k = kaart.kWil = klem(Math.asin(klem(-kR.y, -1, 1)) - kaartHoek(ver), -.3, .55); kaart.til = kaart.over = kaart.dak = 0; kaart.vx = kaart.vz = kaart.va = 0;
  kaart.d.set(camera.position.x + kR.x / vlak * ver * Math.sqrt(1 - Math.min(.98, daal * daal)), 0, camera.position.z + kR.z / vlak * ver * Math.sqrt(1 - Math.min(.98, daal * daal))); kaartRand();
  kaart.aan = true; kaart.m = 0; const [d, p] = kaartBeeld(); kaart.mengP.copy(camera.position).sub(p); kaart.mengD.copy(camera.position).addScaledVector(kR, p.distanceTo(d)).sub(d); kaart.m = 1;
}
function kaartRand() { const l = Math.hypot(kaart.d.x, kaart.d.z), rand = KAART.rand + 15 * glad(.6, .8, kaart.d.z / (l || 1)); /* aan de kant van de kermis en het elfendorp mag je verder */ if (l > rand) { kaart.d.x *= rand / l; kaart.d.z *= rand / l; } kaart.d.y = .8 + Math.max(0, hoogte(kaart.d.x, kaart.d.z)); }
const kP = new V3(), kT2 = new V3();
function kaartBeeld() { const h = klem(kaartHoek(kaart.ver) + kaart.k + kaart.til, .24, 1.42), v = kaart.ver + kaart.over, c = Math.cos(h) * v, y = kaart.d.y + kaart.dak; return [kT2.set(kaart.d.x, y, kaart.d.z), kP.set(kaart.d.x + Math.sin(kaart.a) * c, y + Math.sin(h) * v, kaart.d.z + Math.cos(kaart.a) * c)]; }
function kaartPunt(x, y, uit) { // punt op de grond onder een plek op het scherm. Richting horizon loopt het zacht vast, zodat het beeld nooit wegschiet
  const [d, p] = kaartBeeld(); camera.position.copy(p); camera.lookAt(d); camera.updateMatrixWorld();
  kR.set(x / scherm.w * 2 - 1, 1 - y / scherm.h * 2, .5).unproject(camera).sub(camera.position).normalize(); if (kR.y > -.17) kR.y = -.17; const l = Math.min((camera.position.y - .8) / -kR.y, (kaart.ver + kaart.over) * 2.6); return uit.copy(camera.position).addScaledVector(kR, l);
}
function kaartNaar(x, y, anker) { const q = kaartPunt(x, y, kS), dx = anker.x - q.x, dz = anker.z - q.z; kaart.d.x += dx; kaart.d.z += dz; kaartRand(); return [dx, dz]; } // schuif tot het vastgepakte punt weer onder de vinger ligt
function zetKaart(dt) {
  const t = toetsen, om = t.has('Shift'), as = (a, b) => (a.some(k => t.has(k)) ? 1 : 0) - (b.some(k => t.has(k)) ? 1 : 0), op = as(['ArrowUp', 'w', 'z'], ['ArrowDown', 's']), zij = as(['ArrowRight', 'd'], ['ArrowLeft', 'a', 'q']), zoom = as(['+', '='], ['-', '_']);
  if (zoom) kaart.verWil = klem(kaart.verWil * Math.exp(-zoom * dt * 1.5), KAART.min, KAART.max);
  if (om) { kaart.aWil += zij * dt * 1.5; kaart.kWil = klem(kaart.kWil + op * dt * .8, -.3, .55); }
  else if (op || zij) { const v = kaart.ver * .75, sa = Math.sin(kaart.a), ca = Math.cos(kaart.a), k = Math.min(1, dt * 6); kaart.vx += ((zij * ca - op * sa) * v - kaart.vx) * k; kaart.vz += ((-zij * sa - op * ca) * v - kaart.vz) * k; }
  if (!kaart.sleep) { kaart.d.x += kaart.vx * dt; kaart.d.z += kaart.vz * dt; const w = Math.exp(-dt * 3.4); kaart.vx *= w; kaart.vz *= w; kaart.aWil += kaart.va * dt; kaart.va *= Math.exp(-dt * 3.4); }
  const k = 1 - Math.exp(-dt * 16), z = kaart.anker; kaart.ver *= Math.pow(kaart.verWil / kaart.ver, k); kaart.a += (kaart.aWil - kaart.a) * k; kaart.k += (kaart.kWil - kaart.k) * k;
  if (z && !kaart.sleep) { kaartNaar(z.x, z.y, z.vast); if ((z.rust = Math.abs(kaart.verWil / kaart.ver - 1) < .002 ? z.rust + dt : 0) > .5) kaart.anker = null; } kaartRand(); // de plek onder de muis blijft onder de muis
  // staat er een gebouw tussen jou en het punt waar je naar kijkt, dan kijk je er vanzelf overheen
  const sa = Math.sin(kaart.a), ca = Math.cos(kaart.a), h0 = kaartHoek(kaart.ver) + kaart.k, plat = Math.cos(h0) * kaart.ver; let nodig = h0, over = 0, dak = 0;
  for (const o of hinder) { const w = glad(o.r + 2.2, o.r * .5, Math.hypot(o.x - kaart.d.x, o.z - kaart.d.z)); if (w) { over = Math.max(over, w * (o.top * 1.7 + 7 - kaart.ver)); dak = Math.max(dak, w * o.top * .45); } } // boven een gebouw glijdt het beeld over het dak
  for (const o of hinder) { const x = o.x - kaart.d.x, y = o.z - kaart.d.z, langs = x * sa + y * ca, naast = Math.abs(x * ca - y * sa); if (langs < o.r * .5 || langs - o.r > plat || naast > o.r + 1.2) continue; const voor = Math.max(1.2, langs - o.r * .8), eis = Math.min(1.12, Math.atan2(o.top + .4 - kaart.d.y, voor)); nodig = Math.max(nodig, h0 + (eis - h0) * glad(o.r + 1.2, o.r * .55, naast)); }
  kaart.til += (nodig - h0 - kaart.til) * (1 - Math.exp(-dt * 3.2)); kaart.over += (over - kaart.over) * (1 - Math.exp(-dt * 3.2)); kaart.dak += (dak - kaart.dak) * (1 - Math.exp(-dt * 3.2)); kaart.m = Math.max(0, kaart.m - dt / .9); const m = glad(0, 1, kaart.m), [d, p] = kaartBeeld();
  camera.position.copy(p).addScaledVector(kaart.mengP, m); controls.target.copy(d).addScaledVector(kaart.mengD, m);
  for (const o of hinder) { const l = Math.hypot(camera.position.x - o.x, camera.position.z - o.z), R = o.r * 1.2; if (l < R + 1.6) camera.position.y = Math.max(camera.position.y, meng(o.top + .9, camera.position.y, glad(R, R + 1.6, l))); }
  for (const q of trein.delen) { const l = Math.hypot(q.g.position.x - camera.position.x, q.g.position.z - camera.position.z); if (l < 6) camera.position.y = Math.max(camera.position.y, meng(5.4, 1, glad(2.6, 6, l))); }
  camera.lookAt(controls.target);
}
function kiesWijze(modus, stil) { // rondgang of vrij
  kaart.modus = modus === 'vrij'; $('k-wijze').classList.toggle('vrij', kaart.modus); $('t-wijze').textContent = kaart.modus ? 'Vrij' : 'Rondgang'; $('k-wijze').setAttribute('aria-label', kaart.modus ? 'Bewegen: vrij. Tik voor de rondgang' : 'Bewegen: rondgang. Tik voor vrij bewegen'); try { localStorage.setItem('kerstdorp-wijze', modus); } catch { /* opslag niet beschikbaar */ }
  if (kaart.modus) { if (loop.aan) startKaart(); } else if (kaart.aan) { kaart.aan = false; startLoop(0); }
  $('hint').hidden = kaart.modus || loop.aan || kaart.aan || kshow.aan; if (stil) return; const vinger = matchMedia('(pointer: coarse)').matches;
  meld(kaart.modus ? vinger ? 'Sleep het dorp met je vinger. Zoom en draai met twee vingers' : 'Sleep het dorp met de muis, scroll om te zoomen, draai met de rechterknop' : vinger ? 'Veeg omhoog en volg de route door het dorp' : 'Scroll en volg de route door het dorp', 4500);
}
function startLoop(plek) { // begin op het punt van de route dat het dichtst bij je huidige beeld ligt en glijd er zacht naartoe
  if (kaart.modus) return startKaart(); if (loop.aan) return; zetOverzicht(); let best = 0, score = 1e9; if (kshow.aan && zicht === 'show') plek = 0; // tijdens de show blijf je eerst waar je bent
  const kijk = rT.copy(controls.target).sub(camera.position).normalize().clone();
  if (typeof plek !== 'number' && zicht === 'dorp' && camera.position.distanceTo(standpunt('dorp')[1]) < 40) plek = 0;
  if (typeof plek === 'number') best = plek; else for (let u = 0; u < RONDE; u += .1) { routePunt(u, rP, rD); const s = rP.distanceTo(camera.position) + (1 - rD.sub(rP).normalize().dot(kijk)) * 7; if (s < score) { score = s; best = u; } }
  loop.u = loop.doel = best; loop.v = loop.kijk = loop.kijkV = 0; loop.zoom = 1; loop.til = 0; loop.breed = routePunt(best, rP, rD); loop.mengP.copy(camera.position).sub(rP); const ver = rD.distanceTo(rP); loop.mengD.copy(camera.position).addScaledVector(kijk, ver).sub(rD); loop.m = 1;
  toonKerkbalk(false); loop.aan = true; vlucht = null; controls.enabled = false; if (zicht !== 'dorp') { zicht = 'dorp'; $('kraambalk').hidden = true; document.body.classList.remove('markt'); } document.querySelectorAll('[data-zicht]').forEach(b => b.setAttribute('aria-pressed', false)); $('hint').hidden = true;
}
function zetLoop(dt) {
  const t = toetsen, s = (t.has('ArrowUp') || t.has('w') || t.has('z') ? 1 : 0) - (t.has('ArrowDown') || t.has('s') ? 1 : 0), w = (t.has('ArrowLeft') || t.has('a') || t.has('q') ? 1 : 0) - (t.has('ArrowRight') || t.has('d') ? 1 : 0);
  if (s) loop.v += (s * 1.15 - loop.v) * Math.min(1, dt * 5); if (w) loop.kijkV += (w * 1.3 - loop.kijkV) * Math.min(1, dt * 6);
  if (!loop.sleep) { loop.doel += loop.v * dt; loop.v *= Math.exp(-dt * 2.4); loop.kijk += loop.kijkV * dt; loop.kijkV *= Math.exp(-dt * 3.5); }
  if (Math.abs(((loop.u % RONDE) + RONDE) % RONDE - ROUTE.podium2.u) < 4) zetPodiumHalte();
  const vorig = loop.u; loop.u += (loop.doel - loop.u) * (1 - Math.exp(-dt * 10)); const weg = Math.abs(loop.u - vorig);
  if (!w) loop.kijk *= Math.exp(-weg * 3.2); loop.zoom += (1 - loop.zoom) * (1 - Math.exp(-weg * 3)); // wie verder gaat, kijkt vanzelf weer vooruit
  loop.breed = routePunt(loop.u, rP, rD); loop.m = Math.max(0, loop.m - dt / (loop.traag ? 3.2 : 1.1) - weg * .4); if (!loop.m) loop.traag = 0; const m = glad(0, 1, loop.m); rP.addScaledVector(loop.mengP, m); rD.addScaledVector(loop.mengD, m);
  let til = 0; for (const d of trein.delen) til = Math.max(til, 6.3 * (1 - glad(3.4, 8, Math.hypot(d.g.position.x - rP.x, d.g.position.z - rP.z))) - rP.y); loop.til += (Math.max(0, til) - loop.til) * (1 - Math.exp(-dt * 3.5)); rP.y += loop.til; // over de trein heen
  camera.position.copy(rP); rE.copy(rD).sub(rP); if (Math.abs(loop.kijk) > 1e-4) rE.applyAxisAngle(OP, loop.kijk); controls.target.copy(rP).add(rE); camera.lookAt(controls.target);
}
function gaVerder() { if (!keuze.hidden) sluitKeuze(); keer.uit = null; } // wie verder trekt door het dorp, laat het keuzemenu achter zich en krijgt het niet vanzelf terug
function blijfBijSlee() { if (keer.uit === 'vliegen') return toonMenu(false, 'vliegen'); startLoop(ROUTE.slee.u); loop.traag = 1; } // na de landing blijf je bij de slee, je kunt meteen verder
function zetCamera(dt) {
  zitM = naarDoel(zitM, [paar.man, paar.vrouw].some(p => p.zetel && p.zetel.fase !== 'staat') ? 1 : 0, dt * 1.6);
  if (zicht === 'trein' && !loop.aan && !kaart.aan && station.wilBeeld() !== treinPerron) gaNaar('trein'); // de trein rijdt het station binnen of is vertrokken
  if (vlucht?.kerk) { const [d, p] = standpunt(zicht); if (kerk.vlieg(vlucht, dt, d, p, controls.target)) vlucht = null; }
  else if (vlucht) {
    vlucht.t = Math.min(1, vlucht.t + dt / 1.9); const u = glad(0, 1, vlucht.t), [d, p] = standpunt(zicht);
    controls.target.lerpVectors(vlucht.d0, d, u); camera.position.lerpVectors(vlucht.p0, p, u); camera.position.y += Math.sin(u * Math.PI) * vlucht.p0.distanceTo(p) * .12;
    if (vlucht.t >= 1) vlucht = null;
  } else if (zicht === 'binnen') { const [d, p] = standpunt(zicht); controls.target.copy(d); camera.position.copy(p);
  } else if (zicht === 'show') { const [d, p, f] = showBeeld(kshow.T, true); controls.target.copy(d); camera.position.copy(p); camera.fov = f; camera.lookAt(d);
  } else if (zicht === 'kerstman' && !loop.aan && !kaart.aan) { const [d, p] = standpunt(zicht), k = 1 - Math.exp(-dt * 3); controls.target.lerp(d, k); camera.position.lerp(p, k); }
  else if (zicht === 'kman') { const [d, p] = standpunt(zicht); controls.target.copy(d); camera.position.copy(p); camera.lookAt(d); }
  else if (zicht === 'markt') zetWandel(dt); else if (RONDES[zicht]) zetKermisWandel(dt);
  else if (zicht === 'slee') { if (!rondSlee.sleep) { rondSlee.a += rondSlee.va * dt; rondSlee.h = klem(rondSlee.h + rondSlee.vh * dt, -.35, 1.35); const w = Math.exp(-dt * 2.8); rondSlee.va *= w; rondSlee.vh *= w; } const [d, p] = standpunt('slee'), k = 1 - Math.exp(-dt * 12); controls.target.lerp(d, k); camera.position.lerp(p, k);
  } else if (zicht === 'trein' && treinPerron) { treinVorig = null; // op het perron: rustig kijken, slepen draait rond
  } else if (zicht === 'trein') { // meerijden: standpunt draait mee, slepen blijft werken
    const nu = treinPunt(), a = trein.hoek;
    if (treinVorig !== null) camera.position.sub(controls.target).applyAxisAngle(new V3(0, 1, 0), a - treinVorig).add(nu);
    controls.target.copy(nu); treinVorig = a;
  }
  zetHoek(dt); if (kaart.aan && !vlucht) zetKaart(dt); else if (loop.aan && !vlucht) zetLoop(dt); else if (zicht === 'kman' || zicht === 'binnen' || vlucht?.kerk) camera.lookAt(controls.target); else if (zicht !== 'show') controls.update(dt); // de show heeft zijn eigen camera
  const bodem = hoogte(camera.position.x, camera.position.z) + 1.4; if (camera.position.y < bodem && !(zicht === 'kman' && kman.fov)) { camera.position.y = bodem; camera.lookAt(controls.target); }
  const afst = camera.position.distanceTo(controls.target); scene.fog.near = afst + 22; scene.fog.far = afst + 190;
  camera.near = klem(afst * .035, .25, 2.2); camera.updateProjectionMatrix();
  if (schok > .001 && !rustig) { camera.position.x += Math.sin(uTijd.value * 61) * schok * .35; camera.position.y += Math.sin(uTijd.value * 53) * schok * .35; schok *= Math.exp(-dt * 5); }
  lucht.position.copy(camera.position); uDoel.value.copy(controls.target).lerp(camera.position, .45); uVrij.value = klem(camera.position.distanceTo(controls.target) * 1.1, 4, 13);
}

/* ---------- Geluid ---------- */
// De geluidseffecten berekenen we zelf. Alles speelt af via gewone audio-elementen.
// Die blijven op een iPhone hoorbaar, ook als de stilstand-schakelaar aan staat.
const SR = 22050;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* niet ondersteund */ }
function toon(b, f, t, duur, vol) { // sinus die uitsterft
  const n = Math.floor(duur * SR), s = Math.floor(t * SR), w = TAU * f / SR, c = 2 * Math.cos(w), d = Math.exp(-5.5 / n), op = SR * .004; let y1 = 0, y2 = -Math.sin(w), e = vol;
  for (let i = 0; i < n && s + i < b.length; i++) { b[s + i] += y1 * e * (i < op ? i / op : 1); const y = c * y1 - y2; y2 = y1; y1 = y; e *= d; }
}
function ruis(b, t, duur, vol, laag = 0) { let v = 0; const n = Math.floor(duur * SR), s = Math.floor(t * SR); for (let i = 0; i < n && s + i < b.length; i++) { v += ((Math.random() * 2 - 1) - v) * (1 - laag); b[s + i] += v * vol * Math.exp(-5 * i / n) * Math.min(1, i / 60); } }
function glij(b, t, duur, f1, f2, vol, vorm = x => Math.sin(x)) { const n = Math.floor(duur * SR), s = Math.floor(t * SR); let h = 0; for (let i = 0; i < n && s + i < b.length; i++) { const u = i / n; h += TAU * f1 * (f2 / f1) ** u / SR; b[s + i] += vorm(h) * vol * Math.min(1, i / 90) * Math.min(1, (n - i) / 300); } }
const bel = (b, t, v) => { for (const f of [3120, 4180, 5260, 6750]) toon(b, f * (1 + Math.random() * .01), t, .13, v); };
function galm(b, m = .16) { const uit = b.slice(); for (const s of [.0297, .0371, .0411, .0437]) { const d = Math.floor(s * SR), l = new Float32Array(d); let j = 0; for (let i = 0; i < b.length; i++) { const y = l[j]; l[j] = b[i] + y * .74; if (++j === d) j = 0; uit[i] += y * m; } } return uit; }
function alsWav(b, piek) {
  let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); const k = piek / (m || 1) * 32767, d = new DataView(new ArrayBuffer(44 + b.length * 2)), t = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); d.setUint32(4, 36 + b.length * 2, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, 'data'); d.setUint32(40, b.length * 2, true);
  for (let i = 0; i < b.length; i++) d.setInt16(44 + i * 2, b[i] * k, true); return new Blob([d], { type: 'audio/wav' });
}
const hz = n => 261.63 * 2 ** (n / 12);
// Noten voor het draaiorgel, in halve tonen vanaf do, lengte in tellen
const leesNoten = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return [n === '-' ? null : { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n[0]] + (n.includes("'") ? 12 : 0) - (n.includes(',') ? 12 : 0), +(d || 1)]; });
const DRIE = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14], D: [2, 6, 9] };
// De liedjes achter de knop Muziek: vier traditionele kerstliedjes, vooraf ingespeeld in dezelfde stijl. tel = lengte van een danstel in seconden
const LIEDJES = [
  { naam: 'Jingle Bells', id: 'jingle', tel: .5 },
  { naam: 'We Wish You a Merry Christmas', id: 'wish', tel: .46 },
  { naam: 'O dennenboom', id: 'dennenboom', tel: .5 },
  { naam: 'Stille nacht', id: 'stille', tel: .52 }
], INZET = .06; // de eerste tel valt in elk bestand op .06 s
const leeg = s => new Float32Array(Math.floor(s * SR));
const EFFECT = {
  plop: () => { const b = leeg(.35); glij(b, 0, .12, 300, 900, .8); toon(b, 1320, .06, .25, .3); return [b, .5]; },
  boing: () => { const b = leeg(.8); glij(b, 0, .7, 130, 420, .6, x => Math.sin(x + 2.5 * Math.sin(x * .13))); return [b, .55]; },
  tover: () => { const b = leeg(1.3); for (let i = 0; i < 26; i++) bel(b, Math.random() ** 1.6, .05 * (1 - i / 40)); return [galm(b, .1), .4]; }, // glinstering zonder melodie, zodat ze niet botst met een liedje
  klok: (n = 3) => klokSlagen(n, { leeg, toon, SR }), // n slagen, zie kerk.js
  klep: () => { const b = leeg(.5); ruis(b, 0, .035, .7, .2); for (const [f, v] of [[410, .5], [1130, .3], [2270, .16]]) { toon(b, f, 0, .16, v); toon(b, f * 1.02, .11, .09, v * .3); } return [b, .5]; }, // de klep van de brievenbus
  roets: () => { // de glijbaan: een zachte schuiver over het ijs die versnelt, en onderaan de plof in de sneeuw
    const b = leeg(1.75), n = Math.floor(1.25 * SR); let v = 0, w = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .05 + .3 * u * u; v += ((Math.random() * 2 - 1) - v) * k; w += (v - w) * .02; b[i] += (v - w) * 1.5 * Math.sin(Math.PI * Math.min(1, u * 1.04)) ** .7 * (.35 + .65 * u) * (1 + .16 * Math.sin(TAU * 9 * u)); }
    ruis(b, 1.2, .42, 1.3, .93); toon(b, 82, 1.2, .16, .5); return [b, .5]; },
  pling: () => { const b = leeg(.7); bel(b, 0, .3); bel(b, .07, .2); ruis(b, 0, .12, .25); return [b, .6]; },
  fluit: () => { const b = leeg(1.7); for (const [t, d] of [[0, .35], [.5, 1.05]]) for (const f of [466, 587, 698]) glij(b, t, d, f, f * .985, .25, x => Math.sin(x) + .3 * Math.sin(2 * x)); ruis(b, 0, .4, .3, .3); ruis(b, .5, 1, .3, .3); return [galm(b), .6]; },
  // Station: de trein komt aan (gelijk met het remmen: 9 s), deuren, fluitje van de stationschef en vertrek
  aankomst: () => { const b = leeg(10.4), W = 14.5; for (const [t, d] of [[0, .3], [.42, .8]]) for (const f of [440, 554, 659]) glij(b, t, d, f, f * .985, .16, x => Math.sin(x) + .3 * Math.sin(2 * x)); for (let n = 1; n < W / .785; n++) { const u = 1 - (1 - n * .785 / W) ** (1 / 2.4), t = u * 9; if (t < 8.6) ruis(b, t, .16 + .1 * u, .75 * (1 - .55 * u), .55 + .2 * (n % 4 ? 0 : 1) * .5); } { const s = Math.floor(5.2 * SR), n = Math.floor(3.7 * SR); let h = 0; for (let i = 0; i < n; i++) { const u = i / n; h += TAU * (1750 - 420 * u + 24 * Math.sin(i / SR * 37)) / SR; b[s + i] += Math.sin(h) * .055 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.4; } } ruis(b, 9, 1.35, .8, .12); return [galm(b, .08), .5]; },
  deuren: () => { const b = leeg(1.5); ruis(b, 0, .3, .5, .2); for (const t of [.1, 1.12]) { ruis(b, t, .07, .9, .7); toon(b, 150, t, .12, .5); } for (let i = 0; i < 5; i++) ruis(b, .25 + i * .17, .12, .16, .75); return [b, .34]; },
  fluitje: () => { const b = leeg(1.5); for (const [t, d] of [[0, .22], [.32, .75]]) { const s = Math.floor(t * SR), n = Math.floor(d * SR); let h = 0; for (let i = 0; i < n; i++) { const u = i / SR; h += TAU * (2350 + 110 * Math.sin(TAU * 31 * u)) / SR; b[s + i] += (Math.sin(h) * .5 + (Math.random() - .5) * .1) * Math.min(1, i / 160) * Math.min(1, (n - i) / 500) * (.72 + .28 * Math.sin(TAU * 31 * u)); } } return [galm(b, .1), .34]; },
  vertrek: () => { const b = leeg(11); for (const [t, f] of [[0, 880], [.55, 880]]) for (const [m, v] of [[1, .5], [2.76, .22], [5.4, .1]]) toon(b, f * m, t, 1.1, v * .6); for (const f of [440, 554, 659]) glij(b, 1.15, .7, f, f * .985, .16, x => Math.sin(x) + .3 * Math.sin(2 * x)); let w = 0, p = 0; for (let t = 0; t < 10.6; t += .004) { const u = Math.min(1, t / 9); w += .004 * 3.23 * u * u * (3 - 2 * u); if (Math.floor(w / .785) !== p) { p = Math.floor(w / .785); ruis(b, t, .34 - .16 * u, 1 - .35 * u, .72 - .15 * u); ruis(b, t, .09, .3, .2); } } for (let i = Math.floor(8.6 * SR); i < b.length; i++) b[i] *= 1 - (i / SR - 8.6) / 2.4; return [galm(b, .08), .6]; },
  hoi: () => { const b = leeg(.6); const v = 1 + Math.random() * .4; glij(b, 0, .13, 420 * v, 620 * v, .5, x => Math.sin(x) + .4 * Math.sin(2 * x)); glij(b, .17, .22, 640 * v, 470 * v, .5, x => Math.sin(x) + .4 * Math.sin(2 * x)); return [b, .45]; },
  wind: () => { const b = leeg(3); let l = 0; for (let i = 0; i < b.length; i++) { const u = i / b.length; l += ((Math.random() * 2 - 1) - l) * (.02 + .06 * Math.sin(u * Math.PI)); b[i] = l * Math.sin(u * Math.PI); } return [b, .7]; },
  draai: () => { // draaiorgel: We wish you a merry Christmas, als wals
    const t = .28, a = "C' C':.5 D':.5 C':.5 B:.5 A A A D' D':.5 E':.5 D':.5 C':.5 B G G E' E':.5 F':.5 E':.5 D':.5 C' A G:.5 G:.5 A D' B C':2 ", r = "C' C' C' B:2 B C' B A G:2 D' E' D' C' G' G G:.5 G:.5 A D' B C':2 ";
    const noten = leesNoten(`-:2 G ${a} G ${r} G ${a}`), ak = 'CCFDGCFGCCGDGCGGCCFDGCFGC', b = leeg(75 * t + .6); let p = 0;
    const pijp = (n, T, d, v) => { for (const [f, k] of [[1, .5], [2, .3], [3, .14], [4, .08]]) glij(b, T, d, hz(n) * f, hz(n) * f, v * k); };
    for (const [n, d] of noten) { if (n !== null) pijp(n, p * t, d * t * .92, .36); p += d; }
    [...ak].forEach((k, m) => { const c = DRIE[k]; pijp(c[0] - 12, m * 3 * t, t * .8, .3); for (const q of [1, 2]) for (const n of c) pijp(n - 12, (m * 3 + q) * t, t * .45, .11); });
    return [galm(b, .06), .6];
  }
};
Object.assign(EFFECT, kermisGeluid({ leeg, toon, ruis, glij, bel, galm, SR }));
// De stem van de kerstman: ingesproken zinnen in stem/*.mp3. mond = hoe ver de mond openstaat, 15 keer per seconde
const POLKA = { tel: 60 / 132, uit: 27.9, buig: [28.9, 29.7, 30.5, 31.1] }; // de kerstpolka in stem/dans.mp3: lengte van een tel, einde van de dans en de buiging, in seconden
const STEM = { show: { duur: 64 }, dans: {duur: 31.2, zin: 2.11, mond: '004997932000007897067797998593000'}, cadeau: {duur: 3.43, mond: '0069400891019554443000002432245563255100595742100000'}, samen1: {duur: 7.03, vrouw: 3.99, mond: '0008109103966570093004333200100236360562489521323031000000000000000000000000000000000000000000000000000000', mondV: '0000000000000000000000000000000000000000000000000000000000000038897426431532110000008988506843156421100000'}, samen2: {duur: 4.65, vrouw: 2.84, mond: '0039600890049555541123333602323141021000000000000000000000000000000000', mondV: '0000000000000000000000000000000000000000000644417559928349865532110000'}, samen3: {duur: 5.33, vrouw: 3.72, mond: '00671077009766773010155656967973341522100002883994300000000000000000000000000000', mondV: '00000000000000000000000000000000000000000000000000000000361488999993299998950000'}, samen4: {duur: 4.89, vrouw: 3.17, mond: '00094029400533344011121244435163423352532110000000000000000000000000000000', mondV: '00000000000000000000000000000000000000000000000079977161605989588841330000'}, vrouw1: {duur: 1.39, vrouw: 0, mond: '', mondV: '351018459937575422000'}, vrouw2: {duur: 1.25, vrouw: 0, mond: '', mondV: '0905768995134810000'}, vrouw3: {duur: 1.3, vrouw: 0, mond: '', mondV: '07468178863399601000'}, vlucht: {duur: 30, mond: '000009801940297553111166596864431355694646410000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000119900980099665000135784601854248542557855500000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'}};
for (const n in STEM) if (n !== 'show') fetch(`stem/${n}.mp3`).then(a => a.ok ? a.blob() : Promise.reject()).then(b => { STEM[n].url = URL.createObjectURL(b); }).catch(() => { /* dan speelt het bestand rechtstreeks */ }).then(() => { STEM[n].klaar = true; });
// De muziek van de show verschilt per periode. Enkel die van nu wordt opgehaald; lukt dat niet, dan speelt show.mp3
const showGeluid = {}, haalShow = naam => showGeluid[naam] ||= (() => {
  const G = { duur: 64, url: `stem/${naam}.mp3`, klaar: false }, blob = n => fetch(`stem/${n}.mp3`).then(a => a.ok ? a.blob() : Promise.reject());
  // op oudejaarsavond roept het plein het jaartal dat begint: het geluid bestaat uit drie stukken die naadloos aansluiten, en het middelste verschilt per jaar
  const nacht = async () => { const d = new Date(), jaar = d.getFullYear() + (d.getMonth() > 5 ? 1 : 0); const [d1, r] = naam === 'film-nieuwjaar' ? [naam, 'film-roep'] : ['show-middernacht', 'roep']; return new Blob(await Promise.all([blob(`${d1}-a`), blob(`${r}-${jaar}`).catch(() => blob(r)), blob(`${d1}-b`)]), { type: 'audio/mpeg' }); };
  (naam === 'show-middernacht' || naam === 'film-nieuwjaar' ? nacht().catch(() => blob(naam)) : blob(naam)).catch(() => { G.nood = true; return blob('show'); }).then(b => { G.url = URL.createObjectURL(b); }).catch(() => { /* dan speelt het bestand rechtstreeks */ }).then(() => { G.klaar = true; }); return G;
})(); STEM.show = haalShow(periode().geluid);
addEventListener('online', () => { for (const n in showGeluid) if (showGeluid[n].nood) delete showGeluid[n]; });
const klanken = {}, stil = { muziek: null, lied: -1 };
function klank(naam) { if (!klanken[naam]) { const [b, piek] = EFFECT[naam](); const url = URL.createObjectURL(alsWav(b, piek)); klanken[naam] = { rij: [new Audio(url)], url }; } return klanken[naam]; }
let gemeld = false;
const mislukt = e => { if (e?.name === 'AbortError' || gemeld) return; gemeld = true; meld('Geluid is geblokkeerd. Tik nog eens of open de pagina in Safari', 5000); };
// Er zijn precies twee sporen: het liedje op de achtergrond en een voorgrond (draaimolen, kerkklok, slee, stem).
// Zodra de voorgrond speelt, pauzeert het liedje. Nadien gaat het verder waar het gebleven was.
const voor = { el: new Audio(), naam: null, nr: 0 }, VOORGROND = ['draai', 'klok'];
// Wie iets zegt, praat gewoon over het liedje heen: dat loopt door. De kerkklok luidt er ook gewoon doorheen. Enkel wat zelf muziek heeft (show, dans, draaimolen) en de verhalen zetten het liedje stil
const loopt = naam => /^(volk|rij|vrouw|samen|cadeau|foto|brief|vlucht|klok)/.test(naam || '');
function hervat() { const m = stil.muziek; if (m && stil.lied >= 0 && (!voor.naam || loopt(voor.naam)) && !document.hidden) { m.muted = false; if (m.paused) m.play().catch(mislukt); } }
function stopVoor() { if ((kshow.aan || kshow.straks) && voor.naam === 'show') { voor.nr++; voor.naam = null; voor.el.pause(); stopShow(); return; } voor.nr++; voor.naam = null; voor.el.pause(); }
function speelVoor(naam, url) {
  if (kshow.aan || kshow.straks) stopShow(); // een andere stem of klank onderbreekt de show, muziek speelt nooit door elkaar
  const nr = ++voor.nr, klaar = e => { if (nr === voor.nr && voor.naam) { voor.naam = null; if (e?.type === 'ended' && naam.startsWith('koor-') && koorHoort()) { const L = zingKoor(); meld(`Het koor zingt ${L.naam}`); } else hervat(); } };
  dempTrein(true); voor.el.pause(); voor.naam = naam; if (loopt(naam)) hervat(); else stil.muziek?.pause(); voor.el.onended = voor.el.onerror = klaar; voor.el.src = url;
  voor.el.play().then(() => { gemeld = false; voor.vrij = true; }).catch(e => { if (nr === voor.nr) { mislukt(e); klaar(); } });
}
const spreek = naam => speelVoor(naam, STEM[naam].url || `stem/${naam}.mp3`);
// De trein en het station zwijgen zodra er een stem, een klank op de voorgrond of de show is, of iets dat het scherm vult. Begint er een stem, dan stopt de trein op dat ogenblik (speelVoor).
// Ook de omroep is een stem: zolang die spreekt of klaarstaat, zwijgt de trein. Vult enkel iets het scherm, dan dooft het geluid uit in een kwart seconde. Op iOS ligt het volume vast, daar stopt het meteen
const TREINKLANK = ['aankomst', 'deuren', 'fluitje', 'vertrek', 'fluit'], kanZacht = (() => { const a = new Audio(); a.volume = .5; return a.volume === .5; })(), stemNu = () => !!voor.naam || !voor.el.paused && !voor.el.ended, treinKlinkt = () => TREINKLANK.some(n => klanken[n]?.rij.some(a => !a.paused && !a.ended && !a.muted)), treinStil = omroep => stemNu() || !omroep && (station.omroept?.() || rijSpreekt()) || kshow.aan || !!kshow.straks || !!kman.soort || !$('cadeau').hidden || !!document.querySelector('dialog[open]') || document.hidden;
function dempTrein(meteen) { if (!meteen && !treinStil(true)) return; meteen ||= !kanZacht || stemNu(); const nu = performance.now(); for (const a of [station.stem, ...TREINKLANK.flatMap(n => klanken[n]?.rij || [])]) if (a && !a.paused && !a.muted) { a.doof ??= nu; const u = (nu - a.doof) / 250; if (meteen || u >= 1) { a.pause(); a.volume = 1; a.doof = undefined; } else a.volume = 1 - u; } }
function geluid(naam) { // altijd vanuit een tik aangeroepen: dan laat iOS het afspelen toe
  if (TREINKLANK.includes(naam) && treinStil()) return;
  if (VOORGROND.includes(naam)) { try { speelVoor(naam, klank(naam).url); } catch (e) { mislukt(e); } return; }
  try { const k = klank(naam); let a = k.rij.find(x => x.paused || x.ended); if (!a) { if (k.rij.length < 3) k.rij.push(a = new Audio(k.url)); else a = k.rij[0]; } a.currentTime = 0; a.volume = 1; a.doof = undefined; a.muted = false; a.play().catch(mislukt); return a; } catch (e) { mislukt(e); }
}
const liedPad = L => `muziek/${L.id}.mp3`;
// Een liedje op voorhand ophalen, zodat het bij de tik meteen begint
function haalLied(i) { const L = LIEDJES[i]; if (!L || L.haalt) return; L.haalt = true; fetch(liedPad(L)).then(a => a.ok ? a.blob() : Promise.reject()).then(b => { L.url = URL.createObjectURL(b); }).catch(() => { L.haalt = false; }); }
function maakSpeler() { // de speler van het startscherm loopt hier gewoon door
  if (stil.muziek) return; stil.muziek = window.startMuziek?.el || new Audio(); stil.muziek.preload = 'auto'; stil.muziek.loop = false; stil.muziek.onended = () => { if (stil.lied < 0) return; speelLied((stil.lied + 1) % LIEDJES.length); if (!kshow.aan && !kman.soort) meld(`Je hoort: ${LIEDJES[stil.lied].naam}`); }; // na elk liedje komt vanzelf het volgende, en na het laatste weer het eerste
}
function speelLied(i) {
  maakSpeler();
  const m = stil.muziek; stil.lied = i; $('k-muziek').setAttribute('aria-pressed', i >= 0);
  if (i < 0) { m.pause(); return; }
  m.src = LIEDJES[i].url || liedPad(LIEDJES[i]); // nog niet opgehaald? Dan speelt het bestand terwijl het binnenkomt
  setTimeout(() => { if (stil.lied === i) haalLied((i + 1) % LIEDJES.length); }, 2500);
  // Speelt de voorgrond nog? Dan zetten we het liedje gedempt klaar en start het pas als de voorgrond klaar is
  const wacht = () => !!voor.naam && !loopt(voor.naam); m.muted = wacht();
  m.play().then(() => { gemeld = false; if (wacht()) { m.pause(); m.currentTime = 0; } m.muted = false; }).catch(e => { if (e?.name === 'AbortError') return; mislukt(e); stil.lied = -1; $('k-muziek').setAttribute('aria-pressed', false); });
}
// Elke tik op Muziek kiest het volgende liedje, daarna weer stil
$('k-muziek').onclick = () => { const i = stil.lied + 1 >= LIEDJES.length ? -1 : stil.lied + 1; if (!loopt(voor.naam)) stopVoor(); speelLied(i); try { localStorage.setItem('kerstdorp-muziek', i < 0 ? 'uit' : 'aan'); } catch { /* dan onthoudt enkel dit bezoek het */ } meld(i < 0 ? 'Muziek uit' : `Je hoort: ${LIEDJES[i].naam}`); };
{ // de muziek van het startscherm: speelt ze al, dan loopt ze door. Hield de browser haar tegen, dan begint ze bij de eerste aanraking in het dorp
  const S = window.startMuziek; if (S) { if (S.zicht) document.removeEventListener('visibilitychange', S.zicht); const neem = () => { maakSpeler(); stil.lied = 0; $('k-muziek').setAttribute('aria-pressed', true); setTimeout(() => haalLied(1), 2500); };
    if (S.wil && !S.el.paused) neem(); else if (S.wil) { const SOORT = ['touchend', 'click', 'keydown'], weg = () => { for (const s of SOORT) removeEventListener(s, eerst); }, eerst = e => {
      const knop = e.target?.closest?.('button,dialog,a,input,textarea'); if (stil.lied >= 0 || knop?.id === 'k-muziek') { weg(); return; } if (e.type === 'touchend' && knop) return; /* de knop doet eerst haar werk, de klik komt zo */
      if (!voor.naam && !stil.muziek && !S.el.paused) { neem(); weg(); return; } maakSpeler(); const m = stil.muziek, wacht = () => !!voor.naam && !loopt(voor.naam); stil.lied = 0; m.muted = wacht(); if (!m.src) m.src = LIEDJES[0].url || liedPad(LIEDJES[0]);
      m.play().then(() => { weg(); $('k-muziek').setAttribute('aria-pressed', true); if (wacht()) { m.pause(); m.currentTime = 0; } m.muted = false; setTimeout(() => haalLied(1), 2500); }).catch(() => { if (stil.lied === 0) stil.lied = -1; /* nog altijd niet toegelaten: de volgende aanraking probeert het opnieuw */ }); }; for (const s of SOORT) addEventListener(s, eerst); } } }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stil.muziek?.pause(); voor.el.pause(); dempTrein(true); }
  else if (voor.naam === 'show') voor.el.play().catch(f => { if (f?.name === 'NotAllowedError') { stopShow(); toonCadeau(); } });
  else if (voor.naam) { voor.el.play().catch(() => { voor.naam = null; hervat(); }); hervat(); }
  else hervat();
});
// Klanken op voorhand klaarzetten, telkens in een rustig moment
const klaarzetten = [...['plop', 'hoi', 'pling', 'boing', 'tover', 'draai', 'fluit', 'wind', 'aankomst', 'deuren', 'fluitje', 'vertrek', 'blikken'].map(n => () => klank(n)), () => klokGeluid(uurSlagen()), () => { if (!window.startMuziek?.wil) haalLied(0); }, () => haalKoor()], kerkTaken = Array.from({ length: kerk.bouw.taken.length + 1 }, () => () => kerk.bouwStap()); // de kerk wordt ook in stukjes gebouwd
function zetKlaar() {
  const show = kshow.aan || kshow.straks; if (show || !cadeau.hidden) { // tikt iemand meteen op Feest, dan gaat de kerk voor: ze moet klaar zijn als de show er naar binnen gaat
    const f = !show || kshow.t < 48 ? kerkTaken.shift() : null; if (f) try { f(); } catch { /* de deur bouwt de rest */ } setTimeout(zetKlaar, f ? show ? 220 : 60 : 1000); return; }
  if (!klaarzetten.length && kerkTaken.length && (kman.soort || slee.t >= 0 || vingers.size && uitgesteld++ < 60)) { setTimeout(zetKlaar, 300); return; } // de kerk bouwen vraagt telkens een stukje rekenwerk: nooit tijdens een verhaal, een foto of een vlucht, en liever niet onder je vinger
  const f = klaarzetten.shift() || kerkTaken.shift(); if (!f) return; try { f(); } catch { /* wordt bij de tik opnieuw geprobeerd */ } setTimeout(zetKlaar, 160); }
let uitgesteld = 0;

/* ---------- Tikken op het dorp ---------- */
const uitHuizen = new Set(), origineel = dorpDelen.licht.geometry.attributes.color.array.slice();
function schakelHuis(id) {
  const uit = !uitHuizen.has(id); uitHuizen[uit ? 'add' : 'delete'](id);
  const k = dorpDelen.licht.geometry.attributes.color, donker = new THREE.Color('#39415f');
  for (const [s, n] of dorpDelen.bereik[id]) for (let i = s; i < s + n; i++) uit ? k.setXYZ(i, donker.r * .5, donker.g * .5, donker.b * .5) : k.setXYZ(i, origineel[i * 3], origineel[i * 3 + 1], origineel[i * 3 + 2]);
  k.needsUpdate = true;
  const g = gloedMesh.geometry.attributes.color; gloedPlekken.forEach((p, i) => { if (p[2] === id) for (let j = 0; j < 4; j++) g.setXYZ(i * 4 + j, +!uit, +!uit, +!uit); }); g.needsUpdate = true;
  meld(`Huis nummer ${id + 1}: licht ${uit ? 'uit' : 'aan'}`, 1600);
}
const BOOMKLEUREN = [['#ffd58a'], BONT, ['#ff4a4a', '#fff1dc'], ['#7fc4ff', '#f0f8ff']], BOOMNAMEN = ['warm wit', 'bont', 'rood en wit', 'ijsblauw']; let boomStand = 0;
function kleurBoom() { boomStand = (boomStand + 1) % 4; const a = boomLicht.geometry.attributes.kleur, c = new THREE.Color(), l = BOOMKLEUREN[boomStand]; for (let i = 0; i < a.count; i++) { c.set(l[i % l.length]); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; geluid('tover'); regenVonken(ster.position, 90, BOOMKLEUREN[boomStand]); meld(`Kerstboom: ${BOOMNAMEN[boomStand]}`, 1600); }
const extra = { molen: 1, carrousel: 1, paardFase: 0, molenTot: 0, treinTot: 0, sprong: -1, trein: 1, storm: 0, feest: 0, sneeuwman: 1 };
/* ---------- Tekstwolkje boven een figuur ---------- */
const wolk = { el: $('wolk'), tot: 0, plek: null };
// Een ballon bestaat enkel samen met een stem: geen opname, dan ook geen ballon. Is de zin gedaan, dan gaat de ballon weg
function zeg(tekst, plek, duur = 3) { wolk.straks = null; wolk.kant = ''; if (!voor.naam && !kman.soort) { wolk.tot = 0; return false; } wolk.nr = kman.soort ? 0 : voor.nr; wolk.zin = /^(volk|rij|vrouw)/.test(voor.naam || ''); wolk.el.textContent = tekst; wolk.plek = plek; wolk.tot = performance.now() + duur * 1000; return true; }
const balken = { t: -1e9, L: [] }, koppen = { t: -1e9, L: [] };
function zetBalken(nu) { // titel, klok, knoppen en balken: daar komt nooit een ballon over
  const mw = melding.classList.contains('weg') + melding.textContent; if (nu - balken.t < 220 && mw === balken.mw) return balken.L; balken.t = nu; balken.mw = mw; balken.L = []; for (const e of [$('naam'), $('paneel'), $('knoppen'), document.querySelector('nav'), $('kraambalk'), $('kerkbalk'), $('keuze'), melding]) { if (!e || e === melding && e.classList.contains('weg') || !e.getClientRects().length) continue; const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4) balken.L.push([r.left - 5, r.top - 5, r.right + 5, r.bottom + 5]); } return balken.L;
}
function zetKoppen(nu, eigen) { // de gezichten in de buurt: de ballon schuift liever een stukje op dan dat hij er een bedekt
  if (nu - koppen.t < 300) return koppen.L; koppen.t = nu; koppen.L = []; const q = new V3(), f = scherm.h / 2 / Math.tan(camera.fov * Math.PI / 360);
  for (const m of [...mensen, ...(kermis.zichtbaar ? kermis.inZicht : []), ...elfen]) { if (m === eigen || m.groep || !m.opKop) continue; const x = m.p ? m.p.x : m.px, z = m.p ? m.p.z : m.pz; if (x === undefined || Math.hypot(x - camera.position.x, z - camera.position.z) > 15) continue; q.copy((m.p ? bovenElf(m) : bovenKop(m))()); const d = q.distanceTo(camera.position); q.y -= .4; q.project(camera); if (q.z > 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue; const r = .15 * f / d; koppen.L.push([(q.x + 1) / 2 * scherm.w - r, (1 - q.y) / 2 * scherm.h - r, (q.x + 1) / 2 * scherm.w + r, (1 - q.y) / 2 * scherm.h + r]); }
  for (const o of BORDVLAK) { if (o.p.distanceTo(camera.position) > 22) continue; const d = q.copy(o.p).distanceTo(camera.position); q.project(camera); if (q.z > 1 || Math.abs(q.x) > 1.2 || Math.abs(q.y) > 1.2) continue; const x = (q.x + 1) / 2 * scherm.w, y = (1 - q.y) / 2 * scherm.h, a = o.w / 2 * f / d, h = o.h / 2 * f / d; koppen.L.push([x - a, y - h, x + a, y + h, 92]); } // en liever niet over een naambord
  return koppen.L;
}
const BORDVLAK = [...kermis.borden.map(o => ({ p: new V3().setFromMatrixPosition(o.m), w: o.w, h: o.h })), ...borden.map(o => ({ p: new V3(0, o.y ?? 2.74, o.z ?? 1.2).applyMatrix4(o.m), w: 2.02, h: .5 }))];
const raakt = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
function zetWolk() {
  const nu = performance.now(), s = wolk.straks; if (s && nu >= s.tot) { wolk.straks = null; if (voor.naam === s.stem) zeg(s.tekst, s.plek, s.duur); }
  if (wolk.nr && wolk.tot > nu) { if (voor.nr !== wolk.nr || !voor.naam) wolk.tot = Math.min(wolk.tot, nu + 260); else if (wolk.zin) wolk.tot = nu + 400; } // zolang de stem klinkt, en niet langer
  const E = wolk.el, aan = wolk.plek && nu < wolk.tot; if (!aan) { E.hidden = true; return; }
  const P = wolk.plek(), ver = P.distanceTo(camera.position), f = scherm.h / 2 / Math.tan(camera.fov * Math.PI / 360) / Math.max(.3, ver), p = P.project(camera), brief_ = kman.soort === 'brief', W = scherm.w, H_ = scherm.h; let kopX = (p.x + 1) / 2 * W, kopY = (1 - p.y) / 2 * H_;
  if (p.z > 1 || !brief_ && (kopX < 0 || kopX > W || kopY > H_ - 20 || kopY + .4 * f < 0)) { E.hidden = true; return; } // wie uit beeld is, heeft geen ballon
  E.hidden = false; const w = E.offsetWidth, h = E.offsetHeight, B = zetBalken(nu), K = zetKoppen(nu, wolk.nr ? zegger.fig : null); if (brief_) { kopX = klem(kopX, 20, W - 20); kopY = klem(kopY, 20, H_ - 30); }
  const br = klem(.17 * f, 10, 150), hg = klem(.52 * f, 22, 420), hoofd = [kopX - br, kopY + 3, kopX + br, kopY + hg], L = [], bij = (kant, x, y, k) => { x = klem(x, 8, W - w - 8); y = klem(y, 8, H_ - h - 8); L.push([kant, x, y, k]); };
  // boven het hoofd, en als daar geen plaats is ernaast of eronder. Rond elke balk proberen we ook de plaats er net naast en er net onder
  for (const g of [10, 24]) { const y = kopY - h - g; for (const u of [.5, .3, .7, .1, .9]) bij('boven', klem(kopX - w * u, kopX - w + 20, kopX - 20), y, g - 10 + Math.abs(u - .5) * 40); for (const b of B) for (const x of [b[2] + 2, b[0] - w - 2]) if (kopX > x + 18 && kopX < x + w - 18) bij('boven', x, y, g + 14); }
  for (const [kant, x] of [['rechts', kopX + br + 13], ['links', kopX - br - 13 - w]]) { const m = kopY + hg * .5 - h / 2; for (const y of [m, m + h * .4, m - h * .4, ...B.map(b => b[3] + 2), ...B.map(b => b[1] - h - 2)]) if (y + h > hoofd[1] + 6 && y < hoofd[3] - 6) bij(kant, x, y, 70 + Math.abs(y - m) * .3); }
  for (const u of [.5, .2, .8]) bij('onder', kopX - w * u, kopY + hg + 12, 120 + Math.abs(u - .5) * 30);
  let best = null, a = 1e9; for (const q of L) { const r = [q[1], q[2], q[1] + w, q[2] + h]; if (B.some(b => raakt(r, b)) || raakt(r, hoofd)) continue; if (q[0] === 'boven' && (kopY - r[3] > 40 || kopY < r[3] || kopX < r[0] + 14 || kopX > r[2] - 14)) continue; if (q[0] !== 'boven' && Math.max(r[0] - hoofd[2], hoofd[0] - r[2], r[1] - hoofd[3], hoofd[1] - r[3]) > 40) continue; let c = q[3] - (q[0] === wolk.kant ? 26 : 0); for (const k of K) if (raakt(r, k)) c += k[4] || 36; if (c < a) { a = c; best = q; } }
  if (!best) { if (!brief_) { E.style.transform = 'translate(-999px,0)'; wolk.kant = ''; return; } best = ['los', klem(kopX - w / 2, 8, W - w - 8), klem(kopY - h - 10, scherm.kop, H_ - 200)]; }
  const [kant, x, y] = best; wolk.kant = kant; E.style.transform = `translate(${x}px,${y}px)`; E.style.setProperty('--punt', `${klem(kopX - x, 18, w - 18)}px`); E.style.setProperty('--puntY', `${klem(kopY + hg * .5 - y, 14, h - 14)}px`); if (E.dataset.kant !== kant) E.dataset.kant = kant; // het puntje wijst altijd naar wie spreekt
}
const bovenElf = e => () => { const v = new V3(); if (e.kopM) v.setFromMatrixPosition(e.kopM); else { e.opKop[0][0].getMatrixAt(e.opKop[0][1], ELFKOP); v.setFromMatrixPosition(ELFKOP); } v.y += .52 * (e.s || 1); return v; }, ELFKOP = new THREE.Matrix4(); // vlak boven de muts, ook als de elf van zijn plek loopt
const boven = p => () => midden(p, new V3(), p.top + .06); // volgt ook als ze zitten
/* ---------- Wie je aantikt, zegt zijn zin ook echt: elke zin is ingesproken (volk.js) en past bij wat hij doet en waar hij staat (zinnen.js) ---------- */
const STEMSOORT = { m: ['choco', 'brr', 'vasthouden', 'ballen', 'instappen', 'gluhwein', 'braadworst', 'wafelsM', 'handgemaakt', 'kerstM', 'nieuwM', 'vakwerkM', 'hardM'], v: ['boom', 'wafels', 'schaatsen', 'oma', 'eend', 'kerstbal', 'zuurstok', 'kerstV', 'nieuwV', 'mooiV', 'huisjeV'], k: ['gezien', 'sneeuwbal', 'rondje', 'joehoe', 'zie', 'straks', 'bijna', 'joepie', 'handK', 'elfenK', 'marshK', 'konijnK', 'verhaalK'] };
for (const w of 'mvk') STEMSOORT[w].push(...WIE[w]);
const gezegd = {}; let aangetikt = null, vorigeZin = '', zinNr = 0, volkGehaald = false; const volkUrl = {};
function haalVolk() { if (volkGehaald) return; volkGehaald = true; (async () => { const later = new Set(Object.values(WIE).flat()); for (const n in VOLK) if (!later.has(n)) /* de zinnen per plek komen pas als iemand ze zegt: dat spaart geheugen en data */ await fetch(`stem/volk/${n}.mp3`).then(a => a.ok ? a.blob() : Promise.reject()).then(b => { volkUrl[n] = URL.createObjectURL(b); }).catch(() => { /* dan speelt het bestand rechtstreeks */ }); })(); }
const magSpreken = () => !kshow.aan && !kshow.straks && !kman.soort && !(voor.naam && !/^(volk|rij|klok|lees|vrouw)/.test(voor.naam)); // wie al iets belangrijks vertelt, wordt niet onderbroken
function spreekt(ids, plek, naam, fig) { // iemand zegt een ingesproken zin: ids = zinnen die passen, fig = wie het zegt, of anders wie het dichtst bij plek staat. naam = een zin uit STEM, zoals die van de fotografe
  if (!magSpreken()) return false; let id = ids, z, tekst; if (aangetikt && !naam) fig = aangetikt;
  if (naam) { z = STEM[naam]; tekst = RIJTEKST[naam][0]; } else { ids = [].concat(ids || []); fig ||= bijPlek(ids, plek()); if (!fig?.opKop) return false; id = kiesZin(fig, ids); if (!id) return false; z = VOLK[id]; tekst = z.tekst; }
  vorigeZin = id; gezegd[id] = ++zinNr; if (naam) spreek(naam); else speelVoor(`volk-${id}`, volkUrl[id] || `stem/volk/${id}.mp3`);
  zeg(tekst, fig ? stemVan(fig) === 'e' ? bovenElf(fig) : bovenKop(fig) : plek, Math.max(2.2, z.duur + .8)); /* de ballon hoort bij wie het zegt, niet bij het dak */ wieZegt(fig || null); zegger.id = naam || `volk-${id}`; zegger.z = z; zegger.K = maakKlanken([{ delen: [[0, z.duur]] }], [['', tekst]], z.mond)[0]; return id;
}
const stemVan = m => m.rol ? 'e' : m.kind || m.soort === 'kind' ? 'k' : m.vrouw ? 'v' : 'm', past_ = (id, m) => stemVan(m) === 'e' ? isElfZin(id) : STEMSOORT[stemVan(m)].includes(id);
const KRAAMHOEK = [[88, 'beker'], [52, 'bal'], [-52, 'worst'], [-88, 'snoep'], [-124, 'hout'], [124, 'brood']]; // waar elk kraam rond de boom staat
function plaatsVan(m) { // waar iemand staat en wat hij nu net doet, zodat zijn zin klopt
  const o = { stem: stemVan(m) }, x = m.p ? m.p.x : m.px, z = m.p ? m.p.z : m.pz; o.vijver = Math.hypot(x + 15, z - 23.5) < 12; if (m.soort === 'koopt') { const g = Math.atan2(x, z) * 180 / Math.PI; o.kraam = KRAAMHOEK.reduce((a, b) => Math.abs(b[0] - g) < Math.abs(a[0] - g) ? b : a)[1]; }
  if (m.taak === 'rad') o.hoog = bovenKop(m)().y > 4.2; if (m.taak === 'slee') o.snel = kermis.zegt(m).includes('joehoe'); if (m.taak === 'edslier') o.snel = !!kermis.elfdorp.buurt?.glijdt?.(m.nr); return sleutel(m, o);
}
const mag = (m, ids = []) => { const s = plaatsVan(m), P = L => (L || []).filter(n => VOLK[n] && past_(n, m) && zinNu(n)), alles = P(PAST[s]), extra_ = P(SOMS[s]).filter(n => ids.includes(n)), eigen = ids.length ? [...extra_, ...alles.filter(n => ids.includes(n))] : []; return [eigen, alles]; }; // eerst wat bij deze tik past, dan al wat bij hem past
const zinNu = id => /^kerst[MVE]$/.test(id) ? periode().soort === 'kerst' : /^nieuw[MV]$/.test(id) ? periode().soort === 'nieuwjaar' : true; // een wens enkel in zijn eigen tijd
const bovenKop = m => () => { const q = m.opKop?.[0]; if (!q) return new V3(m.px, m.py ? m.py + 1.1 : (m.vloer || 0) + 2.3 * m.s, m.pz); q[0].getMatrixAt(q[1], ELFKOP); return new V3(0, .4, 0).applyMatrix4(ELFKOP); }; // vlak boven muts of haar, ook bij wie zit, bukt of klein is
const ELFZINNEN = new Set(['pakjes', 'rendieren', ...WIE.e]), isElfZin = id => ELFZINNEN.has(id) || /E$/.test(id);
function laatZeggen(ids, P) { // tik je op een huis of een werkbank, dan spreekt wie daar staat: de ballon komt boven zijn eigen hoofd, nooit boven het dak
  ids = [].concat(ids); let b = null, a = 14; const beeld = q => { kD_.copy(q).project(camera); return kD_.z < 1 && Math.abs(kD_.x) < .92 && Math.abs(kD_.y) < .85; }, kijk = (o, x, y, z, extra) => { const d = Math.hypot(x - P.x, z - P.z) + extra; if (d < 14) { const e = d + (beeld(kP_.set(x, y + 1, z)) ? 0 : 6); if (e < a) { a = e; b = o; } } };
  if (ids.some(isElfZin)) for (const e of elfen) if (e.rol === 'dorp' && e.taak !== 'opa' && e.p.y > -9 && e.opKop && mag(e, ids)[0].length) kijk(e, e.p.x, e.p.y, e.p.z, 0);
  for (const m of kermis.inZicht) if (m.taak?.startsWith('ed') && mag(m, ids)[0].length) kijk(m, m.px, 0, m.pz, 0);
  if (!b || !spreekt(ids, null, null, b)) return false; if (!b.rol) b.actie = { soort: 'groet', t: uTijd.value, ry: Math.atan2(camera.position.x - b.px, camera.position.z - b.pz) }; else b.actie = uTijd.value; return true;
}
// Opa elf leest een heel verhaaltje voor, zie src/leesboek.js: de zinnen komen een voor een in zijn ballon, precies gelijk met zijn stem. Loop je weg of begint er iets anders, dan klapt hij zijn boek dicht
function vertel(V) {
  const e = elfen.find(o => o.taak === 'opa'); if (!e || !magSpreken()) return false; speelVoor(`lees-${V.id}`, `stem/lees/${V.id}.mp3`);
  Object.assign(lees, { V, nr: voor.nr, zin: -1, s: 0, weg: 0, gezien: false, wacht: 0, dmin: 1e9, plek: () => { const v = bovenElf(e)(); v.y -= .05; return v; }, /* voor het naambord, zodat het verhalenvenster erboven vrij blijft */ K: maakKlanken(V.zinnen.map(z => ({ delen: [[z[0], z[1]]] })), V.zinnen.map(z => ['', z[2]]), V.mond) }); wieZegt(e); zegger.id = `lees-${V.id}`; zegger.z = V; zegger.K = lees.K[0]; return true;
}
function zetLees(dt) {
  const L = lees, V = L.V; if (!V) return; const loopt_ = voor.nr === L.nr && voor.naam === `lees-${V.id}`;
  if (loopt_) {
    const p = L.plek(), d = camera.position.distanceTo(p); L.dmin = Math.min(L.dmin, d); p.project(camera); if (p.z < 1 && Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.15) { L.gezien = true; L.weg = 0; } else if (L.gezien) L.weg += dt; else L.wacht += dt;
    if (L.weg > 1.2 || L.wacht > 8 || L.gezien && d > Math.max(14, L.dmin + 7)) { stopVoor(); hervat(); }
    else { L.s = voor.el.currentTime; let i = 0; while (i < V.zinnen.length - 1 && L.s >= V.zinnen[i + 1][0] - .04) i++; if (i !== L.zin) { L.zin = i; zeg(V.zinnen[i][2], L.plek, 60); wolk.el.classList.add('lees'); zegger.K = L.K[i]; } return; }
  }
  const uit = voor.nr === L.nr && L.s > V.duur - 1.5; L.klaar = uit ? uTijd.value : -99; L.V = null; wolk.el.classList.remove('lees'); if (wolk.plek === L.plek) wolk.tot = performance.now() + (uit ? 900 : 0); // helemaal uitgelezen: dan klapt iedereen
}
function bijPlek(ids, p) { // tik je op een kraam in plaats van op iemand, dan spreekt wie ernaast staat en bij de stem past
  let b = null, a = 9; const kijk = (m, x, z, extra) => { const d = Math.hypot(x - p.x, z - p.z); if (d > 9) return; kD_.set(x, 1.2, z).project(camera); const e = d + extra + (kD_.z < 1 && Math.abs(kD_.x) < .9 && Math.abs(kD_.y) < .85 ? 0 : 4); if (e < a) { a = e; b = m; } };
  for (const m of [...mensen, ...(kermis.zichtbaar ? kermis.inZicht : [])]) if (!m.groep && m.px !== undefined && m.opKop && mag(m, ids)[0].length) kijk(m, m.px, m.pz, ids.includes(m.kraam) ? -2 : 0);
  if (ids.some(isElfZin)) for (const e of elfen) if (e.taak !== 'opa' && e.p.y > -9 && e.opKop && mag(e, ids)[0].length) kijk(e, e.p.x, e.p.z, 0); return b;
}
// Wie je aantikt, praat met een echte mond: lippen, tanden en tong volgen de klanken van zijn eigen zin, precies gelijk met het geluid. De getekende glimlach verdwijnt zolang
const zegger = { fig: null, st: [0, 1, .6, 0], D: [0, 0, 0, 0], k: [0, 0, 0], M: new THREE.Matrix4(), nul: new THREE.Matrix4().makeScale(0, 0, 0), tot: 0, t0: 0 }, ZM = maakMonden(THREE, [{ x: 0, y: .098, z: .1072, W: .0265, H: .04, bocht: 7.5, dik: .0042, lip: '#c8605c', onder: '#d0716c' }, { x: 0, y: .098, z: .1072, W: .0265, H: .04, bocht: 7.5, dik: .0042, lip: '#8e3f3a', onder: '#a04c46' }, { x: 0, y: .0975, z: .1062, W: .0275, H: .042, bocht: 8, dik: .0044, lip: '#c4575a', onder: '#d0686a' }], popMat); scene.add(ZM.mesh);
function wieZegt(f) { // begint er iemand anders, dan krijgt de vorige meteen zijn eigen glimlach terug
  const v = zegger.fig; if (v && v !== f) { const elf = !!v.kopM || !v.soort, L = v.opKop.find(q => q[0].deel === (elf ? 'lippen' : 'glimlach')); if (L) { if (v.kopM) zegger.M.copy(v.kopM); else v.opKop[0][0].getMatrixAt(v.opKop[0][1], zegger.M); L[0].setMatrixAt(L[1], zegger.M); L[0].instanceMatrix.needsUpdate = true; } } if (v !== f) { zegger.st[0] = 0; zegger.tot = uTijd.value + .45; } zegger.fig = f; if (!f) for (let i = 0; i < 3; i++) ZM.zet(i, zegger.nul, 0, 1, .6, 0);
}
function zetZegger(t) {
  const Z = zegger, f = Z.fig; if (!f) return; const dt = klem(t - Z.t0, 0, .1); Z.t0 = t; const praat = voor.naam === Z.id, s = voor.el.currentTime; if (praat) Z.tot = t + .45;
  if (praat && s > 0) { const u = klem(s * 15, 0, Z.z.mond.length - 1.001), i = Math.floor(u), o = meng(+Z.z.mond[i], +(Z.z.mond[i + 1] ?? 0), u - i) / 9; PRAAT(o, klankOp(Z.K, s, Z.k), .6, Z.D); } else MONDDICHT(.7, Z.D);
  volgMond(Z.st, Z.D, dt, praat); const elf = !!f.kopM || !f.soort, L = f.opKop.find(q => q[0].deel === (elf ? 'lippen' : 'glimlach')), klaar = t > Z.tot;
  if (f.kopM) Z.M.copy(f.kopM); else f.opKop[0][0].getMatrixAt(f.opKop[0][1], Z.M); if (L) { if (klaar) L[0].setMatrixAt(L[1], Z.M); else L[0].setMatrixAt(L[1], Z.nul); L[0].instanceMatrix.needsUpdate = true; }
  const nr = elf ? 2 : /^#[0-9a]/.test(f.huid || '#f') ? 1 : 0; for (let i = 0; i < 3; i++) ZM.zet(i, i === nr && !klaar ? Z.M : Z.nul, Z.st[0], Z.st[1], Z.st[2], Z.st[3]); if (klaar) Z.fig = null;
}
function kiesZin(m, ids = []) { // enkel zinnen die passen bij wie hij is, waar hij staat en wat hij doet. Nooit twee keer dezelfde na elkaar, en altijd eerst wat het langst geleden gezegd is. Past er niets, dan zwijgt hij
  const [eigen, alles] = mag(m, ids), L = eigen.filter(n => n !== vorigeZin), M = L.length ? L : alles.filter(n => n !== vorigeZin); return M.map(n => [n, (gezegd[n] || 0) + Math.random() * .9]).sort((a, b) => a[1] - b[1])[0]?.[0];
}

/* ---------- Wat er gebeurt bij een tik ---------- */
function reageert(p, ids, R = 9) { // wie in de buurt staat, kijkt en wuift, en een van hen zegt er iets van
  const L = [...mensen, ...(kermis.zichtbaar ? kermis.inZicht : [])].filter(m => !m.groep && m.px !== undefined && m.opKop && Math.hypot(m.px - p.x, m.pz - p.z) < R).sort((a, b) => Math.hypot(a.px - p.x, a.pz - p.z) - Math.hypot(b.px - p.x, b.pz - p.z)); if (!L.length) return false;
  L.slice(0, 3).forEach(m => { m.actie = { soort: 'groet', t: uTijd.value + willekeur(0, .4), ry: Math.atan2(camera.position.x - m.px, camera.position.z - m.pz) }; });
  const w = L.find(m => mag(m, ids)[0].length) || L.find(m => mag(m)[1].length); return !!w && !!spreekt(ids, null, null, w); // liefst iemand met een zin over wat er net gebeurt
}
function boomTik(x, z, sch, soort) { // de lichtjes springen eraf als vonkjes, van onder naar boven, en er valt wat sneeuw van de takken
  const y0 = hoogte(x, z), K = [...(SIERKLEUR[soort] || SIERKLEUR.bont), '#ffe9a8']; geluid('tover'); for (let i = 0; i < (rustig ? 14 : 54); i++) { const u = i / 54, a = i * 2.4, r = 1.5 * (1 - u) * sch + .1; schiet(new V3(x + Math.sin(a) * r, y0 + (.7 + u * 4.5) * sch, z + Math.cos(a) * r), Math.sin(a) * 1.3, willekeur(.6, 2.6), Math.cos(a) * 1.3, i % 4 ? pak(K) : '#ffffff', willekeur(1, 2.1), willekeur(.1, .2), 1); }
  regenVonken(new V3(x, y0 + 5.4 * sch, z), rustig ? 6 : 18, ['#ffd27a', '#ffffff'], 4); reageert({ x, z }, ['boom', 'boomK', 'fboomM']);
}
function tik(o, punt) {
  if (o.userData.naam === 'sierboom') { boomTik(o.position.x, o.position.z, o.userData.sch, o.userData.soort); return; }
  if (o.userData.naam === 'lantaarn') { const { x, z } = o.position; geluid('plop'); for (let i = 0; i < (rustig ? 8 : 26); i++) schiet(new V3(x + willekeur(-.3, .3), 3.95, z + willekeur(-.3, .3)), willekeur(-.7, .7), willekeur(0, 1.2), willekeur(-.7, .7), i % 3 ? '#ffffff' : '#ffd58a', willekeur(.8, 1.5), willekeur(.08, .17), 1); return; }
  if (o.userData.naam === 'dorpspoort') { geluid('tover'); regenVonken(new V3(0, 6.4, 14.4), rustig ? 14 : 52, [...BONT, '#ffe9a8'], 6); const k = window.aftellen(), p = periode(), u = +k.u, m = +k.m; if (k.feest) meld(p.groet, 2600); else meld(`Nog ${k.d > 1 ? `${k.d} dagen` : k.d ? '1 dag' : u ? `${u} uur en ${m} ${m === 1 ? 'minuut' : 'minuten'}` : `${Math.max(1, m)} ${m > 1 ? 'minuten' : 'minuut'}`} tot ${p.naar}`, 2800); reageert({ x: 0, z: 14 }, ['fpoortV', 'zienV', 'gezien']); return; }
  if (o.userData.naam === 'wegwijzer') { const d = wegwijzers.bij(o.userData.nr, punt ? punt.y : 9); geluid('pling'); regenVonken(new V3(d.x, d.y, d.z), rustig ? 6 : 20, null, 3); meld(`Op weg naar ${{ elfen: 'het elfendorp', station: 'het station' }[d.knop] || `de ${d.naam.toLowerCase()}`}`, 2000); setTimeout(() => gaNaar(d.knop), rustig ? 0 : 320); return; }
  if (o.userData.naam === 'slagboom') { if (slagbomen.tik(o.userData.nr)) meld('De slagbomen gaan even dicht', 1800); reageert(o.position, ['tsjoeK', 'treinV', 'treinV2', 'gezien'], 11); return; }
  const n = o.userData.naam; if (n === 'kermis') { if (o.userData.boom) boomTik(...o.userData.boom); else kermis.tik(o.userData.deel); return; }
  if (n === 'huis') schakelHuis(o.userData.id);
  else if (n === 'boom') kleurBoom();
  else if (n === 'kerk' && punt && punt.y < 5) { kerk.ga(); meld('De deuren gaan open. Kom binnen', 2600); } // de deuren gaan open en je wandelt naar binnen
  else if (n === 'kerk') { const t = new Date(); meld(`De klok slaat. Het is ${t.getHours()}.${String(t.getMinutes()).padStart(2, '0')} uur`); luid(); }
  else if (n === 'koor') { meld(`Het koor zingt ${zingKoor().naam}`, 2600); } // elke tik is meteen het volgende lied. Stoppen doe je met de knop Muziek of door verder te gaan
  else if (n === 'station') roepTrein();
  else if (n === 'molen') { extra.molenTot = uTijd.value + 5; geluid('wind'); meld('De wind steekt op', 1600); }
  else if (n === 'draaimolen') { if (voor.naam === 'draai') { meld('De draaimolen draait al', 1600); return; } geluid('draai'); meld('Alles instappen voor een ritje!', 2000); }
  else if (n === 'sneeuwman') { extra.sprong = 0; geluid('boing'); reageert(sneeuwman.position, ['joepie', 'sneeuwbal', 'gezien']); /* de sneeuwman springt, de kinderen roepen */ }
  else if (n === 'kraam') { const p = o.position.clone().setY(3.3); /* het kraam blijft staan: wie er staat, spreekt */ spreekt({ bal: ['kerstbal', 'balV2'], beker: ['gluhwein', 'gluhM2'], brood: ['wafelsM', 'wafelM2'], worst: ['braadworst', 'worstM2'], snoep: ['zuurstok', 'snoepV2'], hout: ['handgemaakt', 'houtM2'] }[o.userData.waar], () => p.clone()); }
  else if (n === 'vijver') { if (uTijd.value - IJS.pir > 5) IJS.pir = uTijd.value; geluid('tover'); meld('Pirouette!', 1600); }
}
// iPhone: een klank mag pas vanzelf spelen als hij een keer tijdens een tik gestart is
// De eerste tik ontgrendelt op iOS elk geluidsspoor. Dat gebeurt met een stil bestandje, zodat je er nooit een trein of een fluitje bij hoort
const STILTE = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA', stationKlank = new Set(['aankomst', 'deuren', 'fluitje', 'vertrek', 'omroep']); function ontgrendel() { for (const n of stationKlank) { const a = n === 'omroep' ? station.stem : klanken[n]?.rij[0], echt = klanken[n]?.url; if (!a || !a.paused) continue; stationKlank.delete(n); a.src = STILTE; a.play().catch(() => { stationKlank.add(n); }).then(() => { if (echt && a.src === STILTE) a.src = echt; }); }
  if (!voor.vrij && !voor.naam) { voor.el.src = STILTE; voor.el.play().then(() => { voor.vrij = true; }).catch(() => { /* bij de volgende tik opnieuw */ }); } } // ook het spoor van de stemmen, zodat de fotografe vanzelf kan spreken
addEventListener('click', ontgrendel);
let treinGeroepen = -99;
function roepTrein() { const f = station.roep(); treinGeroepen = uTijd.value; geluid('fluit'); meld(f === 'staat' ? 'Instappen maar! De trein vertrekt zo' : f === 'vertrekt' ? 'Tuut tuut! Tot straks' : 'De trein komt eraan', 2200); }
const straal = new THREE.Raycaster(), muis = new THREE.Vector2(), grond = new THREE.Plane(new V3(0, 1, 0), 0), kT = new V3(); let neer = null;
// Kleine en bewegende dingen: we zoeken wat het dichtst bij de tik ligt
function dichtbij(lijst, plek, marge, grens) { let beste = null, d0 = 1e9; for (const o of lijst) { plek(o, kT); const d = straal.ray.distanceToPoint(kT), l = kT.distanceTo(straal.ray.origin), extraMarge = l * (mobiel ? .014 : .006); if (l < grens && d < marge + extraMarge && d < d0) { d0 = d; beste = o; } } return beste; }
function richt(e) { muis.set(e.clientX / scherm.w * 2 - 1, 1 - e.clientY / scherm.h * 2); straal.setFromCamera(muis, camera); const r = straal.intersectObjects(raakvlakken, false)[0]; return { vlak: r?.object, punt: r?.point, ver: r ? r.distance + .8 : 200 }; }
function tikOp(e) {
  if (kshow.aan) { const r = richt(e), p = r.punt || straal.ray.at(26, new V3()); regenVonken(p.clone().add(new V3(0, .4, 0)), 34, ['#ffe9a8', '#ffffff', '#ff9ab0', '#9fd8ff'], 6); return; } // tijdens de show geeft een tik vonkjes, de show loopt gewoon door
  const { vlak, punt, ver } = richt(e), t = uTijd.value; if (zicht === 'binnen') { kerk.tik(straal); return; }
  const c = dichtbij(cadeaus, (o, v) => v.copy(o.p), .75, ver + 3);
  if (c) { cadeaus.splice(cadeaus.indexOf(c), 1); gevangen++; geluid('pling'); regenVonken(c.p, 60, [...CADEAUKLEUR, '#ffe9a8'], 8); meld(gevangen === 1 ? 'Je eerste cadeau!' : `${gevangen} cadeaus gevangen`, 1500); return; }
  if (vlak?.userData.naam === 'fotobord' && rij.k > .5) { ACTIES.foto(); return; } // een tik op het bord: jij bent aan de beurt
  if (vlak?.userData.naam === 'bus') { paar.bus.open = 1; geluid('klep'); ACTIES.brief(); return; } // een tik op de brievenbus: brief schrijven
  if (slee.t < 0 || paar.vrouw) { const p = dichtbij([paar.man, paar.vrouw].filter(q => q.anker.visible), (o, v) => midden(o, v, 1), 1.02, ver); if (p === paar.man) { openKerstman(); return; } if (p) { paar.actie = 'groet'; paar.t0 = t; for (let i = 0; i < 26; i++) schiet(p.anker.position.clone().add(new V3(willekeur(-.4, .4), 1.95, .4)), willekeur(-1.6, 1.6), willekeur(2, 5), willekeur(-1, 1.6), pak(['#ff5a7a', '#ff9ab0', '#ffd0dc']), 2.2, .3, 1); const nr = Math.floor(Math.random() * 3); spreek(`vrouw${nr + 1}`); zeg(['Een kushandje van mij!', 'Koekje erbij, schat?', 'Vergeet je muts niet!'][nr], boven(p), 3); return; } }
  if (slee.t < 0 && dichtbij([slee, ...rijP], (o, v) => v.copy(o.p || o.position).add(new V3(0, 1.4, 0)), 1.8, ver + 2)) { ACTIES.vliegen(); return; }
  const via = (wie, deel, x) => { aangetikt = wie; try { kermis.tik(deel, x); } finally { aangetikt = null; } }; // het ding doet zijn eigen ding, en wie je aantikt spreekt
  const ruim = vlak?.userData.naam === 'kermis' && /^(wei|werk|heuvel|zweef|rad|vuur|fort|dier|glij|lees|eboom|spop|suiker|eend|blik|halte|kv\w+|haard\w*|muts\w*|koek\w*|band\w*)$/.test(vlak.userData.deel) ? 6 : 0; // wie in zo'n open plek staat, gaat voor op de plek zelf: je tikt op iemand, dus die spreekt
  const elf = dichtbij(elfen, (o, v) => v.copy(o.p).setY(o.p.y + .15 * (o.s || 1)) /* o.p ligt al halverwege het lijf: zo tellen zowel het hoofd als de buik */, .5, ver + 1 + ruim);
  if (elf) { // de fotografe heeft haar eigen zinnen
    elf.actie = t; const p = bovenElf(elf); if (elf.rol === 'kiekt') { const n = vorigeZin === 'rij1' ? 'rij2' : 'rij1'; spreekt(n, p, n, elf); return; }
    if (/^(meet|naai|kiek)$/.test(elf.taak) && elf.rol === 'dorp') { via(elf, { meet: 'mutslat', naai: 'mutstafel', kiek: 'mutsspiegel' }[elf.taak]); return; } if (elf.rol === 'dorp' && /^koek\w+$/.test(elf.taak) && !kermis.elfdorp.regie) { via(elf, elf.taak); return; } if (elf.rol === 'dorp' && /^(haard\w+|was)$/.test(elf.taak) && !kermis.elfdorp.regie) { via(elf, elf.taak === 'was' ? 'haardsok' : elf.taak); return; } if (/^(opa|luister)$/.test(elf.taak)) { kermis.tik('lees'); return; } spreekt([], null, null, elf); return;
  }
  const m = dichtbij(kermis.zichtbaar ? [...mensen, ...kermis.inZicht] : mensen, (o, v) => v.set(o.px, o.py || (o.vloer || 0) + .95 * o.s, o.pz), .55, ver + ruim);
  if (m?.taak?.startsWith('kv')) { via(m, m.taak, m); return; } // rond het kampvuur heeft iedereen een eigen antwoord
  if (m?.taak === 'edkoek') { kermis.tik(`koekvolk${m.nr}`); return; } if (m?.taak === 'edvuur') { via(m, `haardvolk${m.nr}`); return; } // op de bank bij de haard
  if (m?.taak === 'edmuts' && m.kind) { via(m, `mutskind${m.nr}`); return; } // wie in het atelier een elfje wordt
  if (m && /^ed(lees|konijn)$/.test(m.taak)) { via(m, m.taak === 'edlees' ? 'lees' : 'dier'); return; } // wie bij de voorleesbank of de konijnen zit
  if (m) {
    m.actie = { soort: 'groet', t, ry: Math.atan2(camera.position.x - m.px, camera.position.z - m.pz) };
    spreekt([], null, null, m); return;
  }
  const w = dichtbij(trein.delen, (o, v) => v.copy(o.g.position).add(new V3(0, 1.4, 0)), 1.7, ver + 2);
  if (w) { roepTrein(); return; }
  if (vlak) { tik(vlak, punt); return; }
}
const vingers = new Set(), plekken = new Map();
function pakMarkt(e) { // vegen = wandelen, knijpen = dichterbij kijken
  plekken.set(e.pointerId, [e.clientX, e.clientY]); wandel.knijp = 0;
  if (RONDES[zicht]) { kw.knijp = 0; kw.sleep = plekken.size === 1 ? { x: e.clientX, x0: e.clientX, y0: e.clientY, as: '', t: performance.now(), v: 0, nr: Math.round(kw.u) } : null; if (plekken.size === 1) kw.v = 0; return; }
  wandel.sleep = plekken.size === 1 ? { x: e.clientX, x0: e.clientX, y0: e.clientY, as: '', t: performance.now(), v: 0, nr: dichtsteKraam(wandel.h) } : null; if (plekken.size === 1) wandel.v = 0;
}
addEventListener('pointermove', e => {
  if (!wandelt() || !plekken.has(e.pointerId)) return; plekken.set(e.pointerId, [e.clientX, e.clientY]); const W = RONDES[zicht] ? kw : wandel;
  if (plekken.size === 2) { const [a, b] = [...plekken.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (W.knijp) W.zoom = klem(W.zoom * W.knijp / l, .5, 1.1); W.knijp = l; return; }
  const s = W.sleep; if (!s || vlucht) return; if (!s.as) { const a = Math.abs(e.clientX - s.x0), b = Math.abs(e.clientY - s.y0); if (Math.hypot(a, b) < 9) return; s.as = b > a * 1.4 ? 'op' : 'opzij'; if (s.as === 'op') { plekken.clear(); W.sleep = null; startLoop(); pakLoop(e); return; } }
  const nu = performance.now(), dh = (e.clientX - s.x) / Math.min(scherm.w, 700) * (W === kw ? -1.5 : .95); // op beide plekken: ruim een halve schermbreedte per halte
  s.v = meng(s.v, dh / Math.max(.008, (nu - s.t) / 1000), .35); s.x = e.clientX; s.t = nu; if (W === kw) kw.u += dh; else wandel.h += dh;
});
/* Tijdens de vlucht: vegen draait rond de slee, knijpen of scrollen gaat dichterbij */
const bijSlee = new Map(); let knijpSlee = 0;
function pakSlee(e) { bijSlee.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }); knijpSlee = 0; rondSlee.sleep = true; rondSlee.va = rondSlee.vh = 0; }
addEventListener('pointermove', e => {
  const p = bijSlee.get(e.pointerId); if (!p) return; const nu = performance.now(), dt = Math.max(.008, (nu - p.t) / 1000), dx = e.clientX - p.x, dy = e.clientY - p.y, m = Math.min(scherm.w, scherm.h, 700); p.x = e.clientX; p.y = e.clientY; p.t = nu;
  if (bijSlee.size === 2) { const [a, b] = [...bijSlee.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (knijpSlee) rondSlee.ver = klem(rondSlee.ver * knijpSlee / l, .45, 1.9); knijpSlee = l; rondSlee.va = rondSlee.vh = 0; return; }
  const a = -dx / m * 3.4, h = dy / m * 2.4; rondSlee.a += a; rondSlee.h = klem(rondSlee.h + h, -.35, 1.35); rondSlee.va = meng(rondSlee.va, a / dt, .4); rondSlee.vh = meng(rondSlee.vh, h / dt, .4);
});
for (const soort of ['pointerup', 'pointercancel']) addEventListener(soort, e => { const p = bijSlee.get(e.pointerId); if (!p) return; bijSlee.delete(e.pointerId); knijpSlee = 0; if (bijSlee.size) return; rondSlee.sleep = false; if (performance.now() - p.t > 90) rondSlee.va = rondSlee.vh = 0; rondSlee.va = klem(rondSlee.va, -5, 5); rondSlee.vh = klem(rondSlee.vh, -3, 3); });
/* Vrij bewegen bedienen: een vinger schuift, twee vingers zoomen, draaien of kantelen */
const opKaart = new Map(); let paarK = null;
function pakKaart(e) {
  opKaart.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), los: true, draai: e.pointerType === 'mouse' && (e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey) }); paarK = null;
  kaart.vx = kaart.vz = kaart.va = 0; kaart.anker = null; if (kaart.aan) { kaart.verWil = kaart.ver; kaart.aWil = kaart.a; kaart.sleep = true; for (const p of opKaart.values()) p.anker = null; }
}
addEventListener('pointermove', e => {
  const p = opKaart.get(e.pointerId); if (!p) return; const nu = performance.now(), dt = Math.max(.008, (nu - p.t) / 1000), dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (p.los && opKaart.size === 1) { if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8) return; p.los = false; gaVerder(); startKaart(); kaart.sleep = true; }
  p.x = e.clientX; p.y = e.clientY; p.t = nu; if (!kaart.aan) startKaart(); kaart.sleep = true;
  if (opKaart.size >= 2) {
    const [a, b] = [...opKaart.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)), r = Math.atan2(b.y - a.y, b.x - a.x); a.los = b.los = false;
    if (!paarK) { paarK = { mx, my, my0: my, mx0: mx, l, l0: l, r, r0: r, soort: '', draai: false, ay: a.y, by: b.y }; return; }
    const q = paarK; let dr = r - q.r; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    if (!q.soort) { const va = a.y - q.ay, vb = b.y - q.by, uit = Math.abs(l - q.l0), tw = Math.abs(Math.atan2(Math.sin(r - q.r0), Math.cos(r - q.r0))) * l; if (Math.max(Math.abs(va), Math.abs(vb), uit, tw) < 12) return; q.soort = va * vb > 0 && Math.min(Math.abs(va), Math.abs(vb)) > 6 && uit < Math.abs(my - q.my0) * .7 && tw < Math.abs(my - q.my0) && Math.abs(mx - q.mx0) < Math.abs(my - q.my0) ? 'kantel' : 'zoom'; q.l = l; q.r = r; q.mx = mx; q.my = my; return; }
    if (q.soort === 'kantel') { kaart.kWil = klem(kaart.kWil + (my - q.my) / scherm.h * 2.2, -.3, .55); kaart.k = kaart.kWil; }
    else { // zoomen en draaien rond het midden van je vingers, en meteen ook mee schuiven
      const vast = kaartPunt(q.mx, q.my, kO); kaart.k = kaart.kWil *= Math.pow(Math.min(l / q.l, q.l / l), .7); // wie zoomt, krijgt vanzelf weer een mooie kijkhoek
      if (!q.draai && Math.abs(Math.atan2(Math.sin(r - q.r0), Math.cos(r - q.r0))) > .14) q.draai = true;
      kaart.ver = kaart.verWil = klem(kaart.ver * q.l / l, KAART.min, KAART.max); if (q.draai) kaart.a = kaart.aWil = kaart.a + dr; kaartNaar(mx, my, vast);
    }
    q.l = l; q.r = r; q.mx = mx; q.my = my; return;
  }
  if (p.draai) { kaart.aWil -= dx / Math.min(scherm.w, 1100) * 4; kaart.a = kaart.aWil; kaart.k = kaart.kWil = klem(kaart.kWil + dy / scherm.h * 2, -.3, .55); return; }
  if (!p.anker) { p.anker = kaartPunt(p.x, p.y, new V3()).clone(); return; }
  const [x, z] = kaartNaar(p.x, p.y, p.anker), top = kaart.ver * 2.2; kaart.vx = klem(meng(kaart.vx, x / dt, .35), -top, top); kaart.vz = klem(meng(kaart.vz, z / dt, .35), -top, top);
});
for (const soort of ['pointerup', 'pointercancel']) addEventListener(soort, e => {
  const p = opKaart.get(e.pointerId); if (!p) return; opKaart.delete(e.pointerId); const twee = !!paarK; paarK = null; for (const q of opKaart.values()) { q.anker = null; q.los = false; } if (opKaart.size) return;
  kaart.sleep = false; if (performance.now() - p.t > 90 || twee || p.draai) kaart.vx = kaart.vz = 0;
});
function wielKaart(e) { // zoomen naar de muis
  e.preventDefault(); gaVerder(); startKaart(); const k = e.deltaMode === 1 ? 18 : 1, z = kaart.anker; if (!z || Math.hypot(z.x - e.clientX, z.y - e.clientY) > 4) kaart.anker = { x: e.clientX, y: e.clientY, vast: kaartPunt(e.clientX, e.clientY, new V3()), rust: 0 }; kaart.kWil *= .95; kaart.verWil = klem(kaart.verWil * Math.exp(klem(e.deltaY * k, -120, 120) * (e.ctrlKey ? .009 : .0019)), KAART.min, KAART.max);
}
/* Rondgang bedienen met vinger, muis, wiel en toetsen */
const toetsen = new Set(), vrij = new Map(); let knijp = 0;
function pakLoop(e) { vrij.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), as: '' }); knijp = 0; if (loop.aan) { loop.v = loop.kijkV = 0; loop.doel = loop.u; } }
addEventListener('pointermove', e => {
  const p = vrij.get(e.pointerId); if (!p) return; const nu = performance.now(), maat = Math.min(scherm.h, 900);
  if (vrij.size === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...vrij.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (!knijp) startLoop(); else loop.zoom = klem(loop.zoom * knijp / l, .4, 1.25); knijp = l; loop.sleep = true; a.as = b.as = 'twee'; return; }
  if (!p.as) { const dx = Math.abs(e.clientX - p.x0), dy = Math.abs(e.clientY - p.y0); if (Math.hypot(dx, dy) < 9) return; p.as = dy > dx * .8 ? 'verder' : 'kijk'; if (p.as === 'verder') gaVerder(); startLoop(); loop.sleep = true; p.x = e.clientX; p.y = e.clientY; p.t = nu; return; }
  if (p.as === 'twee') return; const dt = Math.max(.008, (nu - p.t) / 1000), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.t = nu;
  if (p.as === 'verder') { const d = -dy / maat * 3; loop.doel += d; loop.v = meng(loop.v, d / dt, .4); } else { const d = dx / Math.min(scherm.w, 900) * 1.9; loop.kijk += d; loop.kijkV = meng(loop.kijkV, d / dt, .4); }
});
for (const soort of ['pointerup', 'pointercancel']) addEventListener(soort, e => { const p = vrij.get(e.pointerId); if (!p) return; vrij.delete(e.pointerId); knijp = 0; if (vrij.size) return; loop.sleep = false; if (performance.now() - p.t > 90 || p.as === 'twee') loop.v = loop.kijkV = 0; loop.v = klem(loop.v, -3.4, 3.4); loop.kijkV = klem(loop.kijkV, -4, 4); });
doek.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (zicht === 'binnen') { if (!e.metaKey && !e.ctrlKey && !e.altKey) kerk.toets(e); return; } if (wandelt() || zicht === 'slee' || opSpoor() || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (t === 'Shift') { toetsen.add(t); return; } if (!(kaart.modus ? /^(Arrow(Up|Down|Left|Right)|[wasdzq+=_-])$/ : /^(Arrow(Up|Down|Left|Right)|[wasdzq])$/).test(t)) return; controls.autoRotate = false; if (!/^(ArrowLeft|ArrowRight|[adq])$/.test(t) || kaart.modus) gaVerder(); startLoop(); toetsen.add(t); e.preventDefault(); });
addEventListener('keyup', e => toetsen.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => toetsen.clear());
function wielLoop(e) { // scrollen zoals op een webpagina: naar beneden = verder
  if (kaart.modus) return wielKaart(e);
  startLoop(); const k = e.deltaMode === 1 ? 18 : 1; if (e.ctrlKey) { e.preventDefault(); loop.zoom = klem(loop.zoom * Math.exp(e.deltaY * .006), .4, 1.25); return; }
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) gaVerder(); loop.v = 0; loop.doel += klem(e.deltaY * k, -160, 160) * .0024; if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) loop.kijk -= e.deltaX * k * .0022;
}
function losMarkt(e) {
  if (!plekken.delete(e.pointerId)) return;
  if (RONDES[zicht]) { const s = kw.sleep; kw.sleep = null; if (!s) return; const weg = s.x - s.x0; if (performance.now() - s.t > 90) s.v = 0; if (Math.abs(weg) < 10) { naarHalte(kw.nr); return; } let nr = Math.round(kw.u + klem(s.v, -3.8, 3.8) * .22); if (nr === s.nr && Math.abs(weg) > 36) nr += weg < 0 ? 1 : -1; kw.v = klem(s.v, -1.6, 1.6); naarHalte(nr); return; }
  const s = wandel.sleep; wandel.sleep = null; if (!s || zicht !== 'markt') return;
  const weg = s.x - s.x0; if (performance.now() - s.t > 90) s.v = 0; if (Math.abs(weg) < 10) { naarKraam(wandel.nr); return; }
  let nr = dichtsteKraam(wandel.h + klem(s.v, -2.4, 2.4) * .22); if (nr === s.nr && Math.abs(weg) > 36) nr += weg < 0 ? 1 : -1; { const hier = dichtsteKraam(wandel.h); nr = klem(nr, Math.min(s.nr - 1, hier), Math.max(s.nr + 1, hier)); } /* de haltes liggen ongelijk verdeeld: een korte veeg slaat er nooit een over */ wandel.v = klem(s.v, -1.5, 1.5); naarKraam(nr);
}
for (const soort of ['pointerup', 'pointercancel']) addEventListener(soort, losMarkt);
$('k-vorige').onclick = () => stapVerder(-1); $('k-volgende').onclick = () => stapVerder(1);
addEventListener('keydown', e => { if (!wandelt()) return; if (e.key === 'ArrowRight') stapVerder(1); else if (e.key === 'ArrowLeft') stapVerder(-1); });
let wielTijd = 0;
doek.addEventListener('pointerdown', e => { vingers.add(e.pointerId); neer = vingers.size > 1 ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; controls.autoRotate = false; if (opSpoor()) vlucht = null; if (wandelt()) pakMarkt(e); else if (zicht === 'slee') pakSlee(e); else if (zicht === 'binnen') kerk.pak(e); else if (!opSpoor()) { if (kaart.modus) pakKaart(e); else pakLoop(e); } });
for (const soort of ['pointerup', 'pointercancel']) addEventListener(soort, e => vingers.delete(e.pointerId));
doek.addEventListener('click', e => { if (neer && Math.hypot(e.clientX - neer.x, e.clientY - neer.y) < 10 && performance.now() - neer.t < 500) tikOp(e); neer = null; });
doek.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) doek.style.cursor = richt(e).vlak ? 'pointer' : 'grab'; });
doek.addEventListener('wheel', e => { controls.autoRotate = false; if (wandelt()) { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) > 8 && performance.now() - wielTijd > 450) { wielTijd = performance.now(); stapVerder(Math.sign(d)); } return; } if (opSpoor()) { vlucht = null; return; } if (zicht === 'binnen') { kerk.wiel(e); return; } if (zicht === 'slee') { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) rondSlee.a += e.deltaX * .003; else rondSlee.ver = klem(rondSlee.ver * Math.exp(e.deltaY * .0014), .45, 1.9); return; } wielLoop(e); }, { passive: false });

/* ---------- Kerstman roepen: eerst een groet, dan kiezen ---------- */
const keuze = $('keuze');
const GROET = [['samen1', 'Ho ho ho! Welkom in ons kerstdorp!', 'Fijn dat je er bent. En een vrolijk kerstfeest!'], ['samen2', 'Ho ho ho! Vrolijk kerstfeest!', 'En een gelukkig nieuwjaar!'], ['samen3', 'Ho ho ho! Mijn rendieren staan klaar. Vlieg je mee?', 'Trek je warme jas maar aan!'], ['samen4', 'Ho ho ho! Wat gezellig dat je er bent!', 'Kom je lekker opwarmen bij ons?']]; let groetNr = 0; // de eerste twee zijn kerstwensen: enkel van 1 tot 26 december
function openKerstman() {
  keuze.hidden = false; $('k-kerstman').setAttribute('aria-expanded', 'true'); melding.classList.add('weg');
  const G = periode().soort === 'kerst' ? GROET : GROET.slice(2), [stem, tekst, antwoord] = G[groetNr++ % G.length]; spreek(stem); paar.actie = 'groet'; paar.t0 = uTijd.value; controls.autoRotate = false; gaNaar('kerstman');
  zeg(tekst, boven(paar.man), STEM[stem].vrouw);
  wolk.straks = { tekst: antwoord, plek: boven(paar.vrouw), duur: STEM[stem].duur - STEM[stem].vrouw + 1.3, tot: performance.now() + STEM[stem].vrouw * 1000, stem }; // eerst hij, dan zij
}
function sluitKeuze() { keuze.hidden = true; keuze.classList.remove('verhalen'); keuze.setAttribute('aria-label', 'Wat doet de kerstman?'); $('k-kerstman').setAttribute('aria-expanded', 'false'); }
const ACTIES = {
  dansen() { // de muziek bepaalt alles: maat, duur en buiging, zie POLKA
    paar.actie = 'dansen'; paar.t0 = uTijd.value; spreek('dans'); gaNaar('kerstman'); zeg('Muziek! Kom, we gaan dansen!', boven(paar.man), 2.8);
  },
  vliegen() { if (roepKerstman()) spreek('vlucht'); gaNaar('slee'); zeg('Ho ho ho! Hou je vast, daar gaan we!', () => slee.position.clone().add(new V3(0, 5, 0)), 3.6); }, // opstijgen en meteen meevliegen
  cadeaus() { regenTot = uTijd.value + 9; spreek('cadeau'); gaNaar('dorp'); zeg('Ho ho ho! Kerstcadeaus voor iedereen!', boven(paar.man), 3.4); meld('Tik de vallende cadeaus open', 3500); }
};
keuze.querySelectorAll('button').forEach(b => b.onclick = () => { const a = b.dataset.actie; sluitKeuze(); keer.uit = null; ACTIES[a](); keer.na(a); });

/* ---------- Kerstverhaal, op de foto en brief schrijven (menu achter de knop Kerstman) ---------- */
// kman houdt bij wat er bezig is: soort = verhaal, foto of brief, t = seconden sinds het begin (loopt gelijk met de stem), m = hoe sterk de sfeer van het verhaal meespeelt
const kman = { soort: null, t: 0, nr: 0, stem: '', klok: null, film: false, m: 0, vuil: false, verhaal: 0, vorig: -1, zin: -1, merk: [], duur: 0, wacht: 0, sfeer: null, foto: -1, wuif: 0, naam: '', brief: null, fov: 0, keus: {}, tik: {}, fotoNr: -1, briefNr: -1 };
/* Stemmen: ze worden pas opgehaald als het dorp er staat. VERTEL = per verhaal wie wat zegt, en van wanneer tot wanneer */
Object.assign(STEM, {
  rij1: {duur: 1.66, mond: '2345741026525973940321000'},
  rij2: {duur: 2.4, mond: '0233541103410000000379544284162310000'},
  rij3: {duur: 1.09, mond: '57972869864410000'},
  rij4: {duur: 1.81, vrouw: 0, mond: '', mondV: '3521007869815788645766731000'},
  station1: {duur: 2.42, mond: '1643275400000054565356226719640000000'},
  station2: {duur: 3.59, mond: '477378599531100000279667858419520028577662097421000000'},
  foto: {duur: 6.82, vrouw: 4.97, merk: [0.04, 1.17, 1.92, 2.72, 3.49, 5.03], mond: '3544689965643100014995100000157542000000176692000000374376652100000000000000000000000000000000000000000', mondV: '0000000000000000000000000000000000000000000000000000000000000000000000000002551999988991005751576530000'},
  brief1: {duur: 10.82, vrouw: 8.83, merk: [0, 2.71, 5.43, 8.87], mond: '0008600990097449601128579537563452000000033443121000000000000000000000000000000001433665543552333231000002539962005526453423220000000000000000000000000000000000000', mondV: '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000529829967537579976151521110000'},
  brief2: {duur: 10.95, vrouw: 8.95, merk: [0, 2.71, 5.49, 9.0], mond: '001870099009844970112867964857446200000003344422100000000000000000000000000000000032310000224615135454322000000036478764435234310000000000000000000000000000000000000', mondV: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000549739966527579865053321110000'},
  brief3: {duur: 9.54, vrouw: 7.55, merk: [0, 2.71, 5.45, 7.59], mond: '001870099009844970112867954756446200000003344412100000000000000000000000000000000018956653152289833656445100000000000000000000000000000000000000', mondV: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000548649966527579865053321110000'},
  verhaal1: { duur: 78.03 },
  verhaal2: { duur: 73.93 },
  verhaal3: { duur: 76.08 },
  verhaal4: { duur: 72.1 },
  verhaal5: { duur: 75.05 }
});
// De klok van een verhaal of de show volgt het geluid, maar loopt nooit terug: op een telefoon hapert de geluidsklok soms, en dan zou een beeldwissel heen en weer springen
const klokNa = (t, dt, geluid) => { const mis = geluid - t - dt; return Math.abs(mis) > .6 || mis > .12 ? geluid : t + dt + Math.max(-.7 * dt, mis * .2); };
const VERTEL = [
  { duur: 78.03, mond: '0000000000000000000000456556385942233210000000015647492611000015787653210410033200578701000163730445757300000000000000000001200234100421100011100012111002210100010000000173371224323011000000000000000003244132574612533659643741100000126899976651000395100000375100000285100000000000000002530168991000004365835545344572000002655473000056565647300189567748421000000000000000100479977532000000010268998973596711100000000039999899999999195000000002774210000000446534442541310000310002232321222110000000000000000000045412789449469954951499867488655734321132000000007623896239541100000000000017691516951184185464155442432000000000000000004827999562537302000002556754845144344100037877332100000013887632100000003599763000000014696652000000014567753100000014488533210000000000000000000000046039855573229646526413436344522623100000000000000000039898347440908723720410003799999942110001899999930000005899999945400000000000045955798101186769999499960000000000035441615566988000385547855647605735525758656653354689732000013689875421100000000000004599899959868501984176624699265431022122000000370447581799995542461263085253330011000079300660034222100000000000000000000000000000000000000', zinnen: [{ wie: 'M', delen: [[1.5, 2.68], [3.17, 3.87]] }, { wie: 'KINDEREN', delen: [[4.12, 4.63]] }, { wie: 'V', delen: [[5.45, 6.97]] }, { wie: 'M', delen: [[8.22, 10.83], [11.31, 12.24]] }, { wie: 'M', delen: [[13.4, 15.13], [15.52, 16.22]] }, { wie: 'KINDEREN', delen: [[16.47, 16.72], [17.07, 17.73], [17.67, 17.89]] }, { wie: 'M', delen: [[19.04, 19.63], [20.01, 21.05], [21.43, 23.66]] }, { wie: 'STIP', delen: [[24.91, 25.51], [25.98, 27.13]] }, { wie: 'KIND', delen: [[27.79, 28.87]] }, { wie: 'M', delen: [[29.44, 29.85], [30.25, 32.7]] }, { wie: 'V', delen: [[33.95, 36.66], [37.21, 38.13]] }, { wie: 'V', delen: [[38.95, 40.89]] }, { wie: 'M', delen: [[42.04, 43.06], [43.45, 44.51]] }, { wie: 'KINDEREN', delen: [[44.76, 45.36], [45.76, 46.41], [46.76, 47.33], [47.76, 48.31], [48.76, 49.35], [49.76, 50.43]] }, { wie: 'M', delen: [[51.93, 54.33]] }, { wie: 'V', delen: [[55.58, 56.97], [57.22, 58.0]] }, { wie: 'KINDEREN', delen: [[58.25, 58.73], [59.2, 59.77]] }, { wie: 'STIP', delen: [[60.77, 61.49], [61.57, 62.5]] }, { wie: 'M', delen: [[63.16, 66.89]] }, { wie: 'KINDEREN', delen: [[67.14, 68.02]] }, { wie: 'V', delen: [[68.85, 71.45]] }, { wie: 'M', delen: [[72.11, 74.23], [74.59, 75.53]] }] },
  { duur: 73.93, mond: '00000000000000000000003443569869688420000003697646454255460000279999753100000000000012333454423000311124434132221000000003948143332232000000000000000000567864064755176444210000000013254432463354132379735311000000000000000141039743247214000000000307532896294597546710000999100000000099999199928999982000000087941001103644964275213896836212100000000000000000025201999499937983607531898009496130000000558999931843766330770121000199876999996310000000000000057698376300029999637474061000000000000009993630000000009969999921000000000000000354330952734710110110000005658999973000013667767866776654221100000000000000000000000221314403342420521342312310000004789889620001999522000000399873000000279985200036666675559843210123836657782541000089675999977610056784805331108321164768838495210000000000000000000220005896242327778821110000004655989832398887777322010000000000000000000000000000013399989996121000001874293298910953556400000000000000116566754455253006745236623975265425110000000000000530686385000003453324559836862632100000000000014200791692675984310232123995555254843200000000000000000000000000000000000000000', zinnen: [{ wie: 'M', delen: [[1.5, 2.49], [2.89, 3.87]] }, { wie: 'KINDEREN', delen: [[4.12, 4.63]] }, { wie: 'M', delen: [[5.65, 7.62], [8.08, 8.95]] }, { wie: 'M', delen: [[10.14, 11.45], [12.04, 13.77]] }, { wie: 'FONKEL', delen: [[14.79, 15.8], [16.36, 18.16]] }, { wie: 'KIND', delen: [[18.84, 19.9]] }, { wie: 'M', delen: [[20.49, 22.63]] }, { wie: 'V', delen: [[23.82, 26.09], [26.58, 28.13]] }, { wie: 'KINDEREN', delen: [[28.38, 29.21]] }, { wie: 'MEISJE', delen: [[30.23, 31.89]] }, { wie: 'FONKEL', delen: [[32.91, 33.25], [33.88, 34.53]] }, { wie: 'V', delen: [[35.55, 36.9], [37.28, 37.93]] }, { wie: 'KINDEREN', delen: [[38.18, 39.68]] }, { wie: 'M', delen: [[41.18, 42.89], [43.31, 43.87]] }, { wie: 'KINDEREN', delen: [[44.12, 44.58], [44.92, 45.37], [45.72, 46.16]] }, { wie: 'M', delen: [[46.41, 47.69], [47.71, 48.53], [48.81, 51.86]] }, { wie: 'V', delen: [[53.11, 54.7], [55.2, 56.7]] }, { wie: 'MEISJE', delen: [[58.7, 59.5], [59.92, 61.19]] }, { wie: 'M', delen: [[62.21, 64.7]] }, { wie: 'V', delen: [[65.55, 66.14], [66.51, 67.8]] }, { wie: 'M', delen: [[68.65, 71.23]] }] },
  { duur: 76.08, mond: '00000000000000000000003734733542100013500141233232111100000059342000026567264410100000000160449798943188665796952100000132134293735110005856996698442100640236500641728623643200000000000000299999996999994000000034808889446901396828743000099994218999997410000069472763110155533242241200000000013464342433200450456554521522000000004633652314422210000000165433323221100000000000389753221100000001135514456512544200000003565653318899992999997200000000029619988851388715344320000000275072153400275470220000000144871553796654578446100000240179605565255662331122100000000295621000039293778468646966597596540000000001414416535422954952200000037496852542794850731000265003970200009989954464390000695137865473179494400088129102700999268841000000000000000000000009623210011939765766349410016987535854319623210000000016610394423355941656233997985510100000066582544668766632000000052129893278997288754011323259968897999542200000000000000000000000000000042542976676552517526324444434221110000000000367686465541455453211100000000023335515454235432322210000002892991963521670111129679956339754000047763412297416657420000000000000000000000000000000000000000000', zinnen: [{ wie: 'M', delen: [[1.5, 3.65], [3.99, 5.39]] }, { wie: 'M', delen: [[5.99, 7.63], [7.98, 11.59]] }, { wie: 'JONGEN', delen: [[12.59, 13.52]] }, { wie: 'V', delen: [[14.02, 15.55]] }, { wie: 'KINDEREN', delen: [[15.8, 16.52]] }, { wie: 'M', delen: [[17.22, 18.83], [19.43, 21.34], [21.89, 24.2]] }, { wie: 'BOL', delen: [[25.0, 25.66], [26.1, 27.29]] }, { wie: 'KIND', delen: [[27.69, 29.22]] }, { wie: 'V', delen: [[29.82, 31.29], [31.78, 33.08]] }, { wie: 'V', delen: [[33.58, 36.99]] }, { wie: 'BOL', delen: [[37.59, 38.24], [38.28, 39.88]] }, { wie: 'M', delen: [[40.48, 41.82], [42.24, 43.51], [43.78, 45.23]] }, { wie: 'BOL', delen: [[45.73, 47.21], [47.24, 47.79]] }, { wie: 'KINDEREN', delen: [[47.94, 48.57]] }, { wie: 'BOL', delen: [[50.07, 50.71], [50.73, 51.88], [51.91, 53.05]] }, { wie: 'M', delen: [[53.65, 55.82], [56.19, 57.34]] }, { wie: 'V', delen: [[57.84, 60.6]] }, { wie: 'BOL', delen: [[62.6, 64.85]] }, { wie: 'M', delen: [[65.55, 67.06], [67.6, 69.17]] }, { wie: 'KIND', delen: [[69.52, 70.24]] }, { wie: 'V', delen: [[70.84, 71.73], [72.05, 73.38]] }] },
  { duur: 72.1, mond: '00000000000000000000003698986048650000000579506542024245451353345222091400211100796079579920785297849737843522142000000000000000828246698529234342374285953201000004032359964202532331735200068305973691639998752321000000000099145310001616912993412100000000005744555664783320003599911100036993000001589960120000000000000000793210000006976897752000000000000000147605139543355333322000005544117755000000743888788466530375515433000000000000000246787676641000069977729859655303412221000999999999995000000000000004133216259479220223321113422341210134420011125213242101000000000000000000003687412433548244325443421321431000001674471002443032132232241010000000342223144222120100009974998999975744210000000000000000001003325511312113011011000003660004330368678873210000000000000007521997518983002200000669709329921999139993784400000000082759856984000000000000074459652100049997192263000000000000000486599636694970036702572163073195634721000000000006972282588178991999771010000042100994153126442940550070015366786375685246549157897562000990019600465332100000000000000000000000000000000000000000', zinnen: [{ wie: 'M', delen: [[1.5, 2.26], [2.77, 4.77]] }, { wie: 'V', delen: [[5.36, 7.53]] }, { wie: 'M', delen: [[8.55, 10.52], [10.86, 14.21]] }, { wie: 'PIM', delen: [[14.8, 15.37], [15.52, 16.39]] }, { wie: 'M', delen: [[17.07, 18.05]] }, { wie: 'KINDEREN', delen: [[18.3, 18.86], [19.0, 19.53], [19.7, 20.38]] }, { wie: 'PIM', delen: [[21.38, 21.91], [22.1, 22.77]] }, { wie: 'M', delen: [[23.79, 25.15], [25.47, 26.15], [26.52, 28.16]] }, { wie: 'PIM', delen: [[29.18, 30.01], [30.23, 31.72]] }, { wie: 'KIND', delen: [[31.97, 32.63]] }, { wie: 'V', delen: [[33.65, 37.39]] }, { wie: 'M', delen: [[38.64, 40.71], [41.12, 42.88], [43.35, 44.42]] }, { wie: 'KINDEREN', delen: [[44.67, 46.03]] }, { wie: 'M', delen: [[47.05, 48.56], [48.91, 50.26]] }, { wie: 'MEISJE', delen: [[51.26, 52.35], [52.77, 54.58], [54.99, 55.75]] }, { wie: 'PIM', delen: [[56.6, 57.18], [57.44, 58.13]] }, { wie: 'M', delen: [[59.15, 61.72]] }, { wie: 'V', delen: [[62.57, 65.55]] }, { wie: 'M', delen: [[66.4, 68.12], [68.35, 69.4]] }] },
  { duur: 75.05, mond: '0000000000000000000000024365631331000001622100340210480210000025345454324650000671269996310000000000339784103838210199411000962048769508866216310000000015204644234589349256100446728375154142100000056665396544258421758857420000000599830199999610000000000000000005332334594231197510000000000002200456535664445654423530321100000087235544446334998499822659986648453000000000015996310000000000010457221443261100000000001033363620564454100000260547747338656530000002224444434133121002011000000004999999999992992100003234216658975551166300564010000002887970004899999974846603532000000995899999899961995100000000002473165251578444984583831100000315526808741451128475864001797835318787906864312000000000177887848836987200000495757998520000059963110000003997620000013799641000027999864410000000000000000000000000000513899101000000035146880011000006942736499963100228586954954246664246573720000002993397218844675399844110000000000098811078920576236353432121000009998280074210000000000136544543211000000831982275342342232200005435342131110000000000019876004999961000000000000000285919674753100000000000000000000000000000000000000000000000', zinnen: [{ wie: 'M', delen: [[1.5, 2.26], [2.64, 3.8], [4.18, 5.03]] }, { wie: 'KINDEREN', delen: [[5.28, 6.14]] }, { wie: 'V', delen: [[6.69, 9.58]] }, { wie: 'M', delen: [[10.19, 12.75], [13.13, 14.79]] }, { wie: 'TUUT', delen: [[15.28, 16.39], [17.34, 18.73]] }, { wie: 'M', delen: [[19.39, 21.38], [21.73, 24.09]] }, { wie: 'TUUT', delen: [[24.75, 25.28], [25.86, 26.97]] }, { wie: 'M', delen: [[27.63, 28.77], [29.12, 30.23], [30.6, 32.09]] }, { wie: 'KIND', delen: [[32.64, 33.63]] }, { wie: 'V', delen: [[34.01, 35.85], [36.23, 38.09]] }, { wie: 'JONGEN', delen: [[38.53, 39.68]] }, { wie: 'M', delen: [[40.45, 42.16], [42.47, 45.69]] }, { wie: 'V', delen: [[46.24, 47.33], [47.67, 48.51]] }, { wie: 'KINDEREN', delen: [[48.76, 49.21], [49.56, 50.01], [50.36, 50.82], [51.16, 51.68]] }, { wie: 'TUUT', delen: [[53.68, 54.25], [54.77, 55.47]] }, { wie: 'M', delen: [[55.91, 56.7], [57.05, 58.75]] }, { wie: 'KINDEREN', delen: [[59.0, 60.33]] }, { wie: 'V', delen: [[61.33, 63.06], [63.46, 64.29]] }, { wie: 'M', delen: [[64.9, 65.67], [66.06, 68.52]] }, { wie: 'TUUT', delen: [[69.17, 70.11], [71.06, 71.95]] }] }
];
const LUI = ['foto', 'rij1', 'rij2', 'rij3', 'rij4', 'station1', 'station2', 'brief1', 'brief2', 'brief3', 'verhaal1', 'verhaal2', 'verhaal3', 'verhaal4', 'verhaal5'].filter(n => !STEM[n].stil), haalStem = n => STEM[n].haal ||= fetch(`stem/${n}.mp3`).then(a => a.ok ? a.blob() : Promise.reject()).then(b => { STEM[n].url = URL.createObjectURL(b); }).catch(() => { STEM[n].haal = null; });
const haalAlles = async () => { for (const n of LUI) await haalStem(n); };
setTimeout(() => haalAlles().then(haalVolk), 7000);
GEBAAR.lach.brief1 = GEBAAR.lach.brief2 = GEBAAR.lach.brief3 = [0.15, 1.35]; GEBAAR.lach.briefeigen = GEBAAR.lach.brief1;
// De kerstman leest de wensen voor: de stukken hebben allemaal hetzelfde mp3-formaat en vormen samen één bestand
const briefStuk = {}, haalBrief = () => Promise.all(Object.keys(BRIEF).map(n => briefStuk[n] ||= fetch(`stem/brief/${n}.mp3`).then(a => a.ok ? a.blob() : Promise.reject()).then(b => briefStuk[n] = b).catch(() => { briefStuk[n] = null; })));
function maakBrief(wensen, eigen, nr) { // geeft false terug als een stuk er nog niet is
  const L = ['open', ...(eigen ? ['stil'] : []), 'lieve', ...wensen, `a${nr + 1}`]; if (!L.every(n => briefStuk[n] instanceof Blob)) return false;
  let t = 0; const S = { merk: [0, BRIEF.open.lees], mond: '', mondV: '', zinnen: [] }, plak = (k, v, d) => { S[k] = S[k].padEnd(Math.round(t * 15), '0') + (v || '').slice(0, Math.floor(d * 15)); };
  for (const n of L) { const q = BRIEF[n]; plak('mond', q.mond, q.duur); plak('mondV', q.mondV, q.duur); if (n === 'lieve') S.zinnen.push([t, 'Lieve kerstman,']); else if (q.tekst) S.zinnen.push([t, q.tekst]); else if (n[0] === 'a') { S.merk.push(t, t + q.vrouw); S.vrouw = t + q.vrouw; } t += q.duur; }
  if (STEM.briefeigen) URL.revokeObjectURL(STEM.briefeigen.url); S.duur = t; S.url = URL.createObjectURL(new Blob(L.map(n => briefStuk[n]), { type: 'audio/mpeg' })); STEM.briefeigen = S; return true;
}

const regel = $('regel'), titel = $('titel'), tel = $('tel'), kaartje = $('kaartje'), brief = $('brief');
const na = n => kman.t - (kman.merk[n - 1] ?? 1e9); // seconden sinds het begin van zin n, negatief als die nog moet komen
const L2W = (x, z, y = 0) => podiumPunt(x, y, z, new V3()); // plek voor het podium: x opzij, z naar voren

/* ---- Publiek: kinderen en ouders komen aangewandeld, gaan zitten, luisteren en gaan nadien weer weg ---- */
const publiek = { niv: 0, aan: 0, i0: mensen.findIndex(m => m.groep), lijst: mensen.filter(m => m.groep), grens: new Map() };
{
  const N = mensen.length, n1 = publiek.lijst.filter(m => m.groep === 1).length, n2 = publiek.lijst.length - n1;
  for (const mesh of alleMensen) publiek.grens.set(mesh, [mesh.count, mesh.count, mesh.count]);
  for (const m of publiek.lijst) for (const k in m) if (/^op[A-Z]/.test(k) && Array.isArray(m[k])) for (const [mesh, i] of m[k]) { const g = publiek.grens.get(mesh); if (!g) continue; g[0] = Math.min(g[0], i); if (m.groep === 2) g[1] = Math.min(g[1], i); }
  publiek.grens.set(figuur.vlek, [N - n1 - n2, N - n2, N]);
  const pad = (...p) => { const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 60; c.lang = c.getLength(); return c; };
  // [x, z, zit, op het podium]: kinderen op het podium tussen de twee zetels, kinderen op kussens ervoor, ouders erbij
  const PLEK1 = [[-.82, .5, 1, 1], [-.3, -.22, 1, 1], [.32, -.42, 1, 1], [.98, .08, 1, 1], [.38, .52, 1, 1], [-.28, 1.2, 1, 1], [.92, 1.12, 1, 1], [-1.12, -1.12, 0, 1], [1.28, -1.08, 0, 1],
    [-1.3, 3.84, 1, 0], [-.68, 3.74, 1, 0], [-.06, 3.8, 1, 0], [.72, 3.72, 1, 0], [-1.98, 4.36, 1, 0], [-1.36, 4.6, 1, 0], [1.62, 4.16, 0, 0], [2.14, 3.72, 0, 0], [3.2, .55, 0, 0], [3.12, 1.3, 0, 0]];
  publiek.lijst.slice(0, n1).forEach((m, i) => { // ze zitten klaar voor het eerste woord, en wandelen na het verhaal weer weg
    const [x, z, zit, op] = PLEK1[i], eind = L2W(x, z), uit = x < 0 && !op ? -1 : 1;
    m.pad = op ? pad(L2W(4.5, 9.5), L2W(1.7, 5.4), L2W(1.15, 3.6), L2W(klem(x, -.5, .6), 2.2), eind) : x > 3 ? pad(L2W(7.6, 1.4), eind) : uit < 0 ? pad(L2W(1.5, 10.5), L2W(-.9, 6.4), eind) : pad(L2W(6.2, 7.4), L2W(2.6, 5.4), eind);
    m.op_ = op; m.zitter = zit; m.wacht0 = 0; m.vmax = m.kind ? 1.75 : 1.25; m.naar = x < .5 ? L2W(-1.7, -.4, 1.6) : L2W(-.4, -.6, 1.6); if (!op) m.naar = L2W(0, -.4, 1.6); m.x = eind.x; m.z = eind.z;
  });
  for (const m of publiek.lijst) if (m.groep === 2) { m.pad = pad(new V3(0, 0, 0), new V3(1, 0, 0)); m.naar = new V3(); }
  for (const m of publiek.lijst) Object.assign(m, { d: 0, vd: 0, kt: 0, weg: 0, zt: 0, kr: null, schuil: 1, komt: false, px: 1e6, pz: 1e6, kx: m.naar.x, ky: m.naar.y, kz: m.naar.z });
}
function toonPubliek(niv) { if (publiek.niv === niv) return; publiek.niv = niv; for (const [mesh, g] of publiek.grens) mesh.count = g[niv]; if (niv < 2) for (const m of publiek.lijst) if (m.groep > niv) { m.px = m.pz = 1e6; m.d = 0; } }
{ publiek.niv = -1; toonPubliek(0); }
const ZITTERS = publiek.lijst.filter(m => m.groep === 1 && m.zitter), kussens = new THREE.InstancedMesh(new RoundedBoxGeometry(.46, .1, .42, 2, .045).translate(0, .05, 0), new THREE.MeshStandardMaterial({ roughness: .9 }), ZITTERS.length); kussens.visible = false; kussens.receiveShadow = true; scene.add(kussens);
ZITTERS.forEach((m, i) => kussens.setColorAt(i, new THREE.Color(['#d9a63c', '#2a6a4c', '#355f8f', '#e9dfcb', '#8f3f7a'][i % 5])));
function zetPubliek() { // iedereen zit meteen op zijn plaats: de titel dekt de wissel
  for (const m of publiek.lijst) if (m.groep === 1) Object.assign(m, { komt: true, d: m.pad.lang, vd: 0, kt: 9, zt: m.zitter ? 1 : 0, schuil: 0, kr: Math.atan2(m.naar.x - m.x, m.naar.z - m.z), kx: m.naar.x, ky: m.naar.y, kz: m.naar.z });
}

// Monden voor het publiek en de spelers: echte lippen, tanden en een tong, zie mond.js. Wie praat volgt de klanken van de stem, wie luistert lacht, zwijgt of zegt 'oh'
const MO = (() => { const a = new THREE.Color(), kleur = (huid, naar, w) => '#' + a.set(huid).lerp(new THREE.Color(naar), w).getHexString(); return maakMonden(THREE, publiek.lijst.map(m => m.oma ? { x: 0, y: .1065, z: .1025, W: .0235, H: .034, bocht: 11, dik: .0036, lip: '#e39a8c', onder: '#e8a797' } : m.dame ? { x: 0, y: .1065, z: .1025, W: .0245, H: .036, bocht: 11, dik: .0046, lip: '#ff8582', onder: '#ff9a94' } : { x: 0, y: .098, z: .1072, W: .0265, H: .04, bocht: 7.5, dik: .0042, lip: kleur(m.huid, '#a5303c', .52), onder: kleur(m.huid, '#c0454f', .5) }), popMat); })(), monden = MO.mesh; monden.visible = false; scene.add(monden);
{ const D = [0, 0, 0, 0], pen = { setMatrixAt(j, M) { const m = publiek.lijst[j], t = uTijd.value, dt = klem(t - (m.mondT ?? t - 1), 0, 1), o = m.mondO || 0, S = m.mondS; m.mondT = t; if (S === 'praat') PRAAT(o, film.F.klank, m.rol?.blij || 0, D); else if (o < .05) MONDDICHT(m.sip ? -.5 : .55 + .3 * (m.f % 1), D); else if (S === 'oh') OH(o, D); else if (S === 'blaas') { D[0] = .16; D[1] = .5; D[2] = 0; D[3] = 1; } else LACH(o, D); const q = volgMond(m.mondN ||= [0, 1, .6, 0], D, dt, S === 'praat'); MO.zet(j, M, q[0], q[1], q[2], q[3]); } }; publiek.lijst.forEach((m, j) => m.opKop.push([pen, j])); }
const kD = new V3(), kE = new V3();
function kijkPunt(m, t) { // naar wie spreekt, en af en toe naar een ander
  const S = 3.4 + (m.stijl % 5) * .6, blok = Math.floor(t / S + m.f), r = toeval(blok * 7 + m.stijl), echt = kman.soort === 'verhaal', [soort, w] = echt ? film.reactie(m) : ['', 0];
  if (w > .2 && (soort === 'wijs' || soort === 'tel' || soort === 'juich')) return kD.set(-3 + (m.f % 1) * 5, 15 + (m.f % 3) * 2, -6);
  if (r < .13) { const B = publiek.lijst[(m.stijl + blok) % 19]; if (B !== m && B.d > 1) return kD.set(B.px, (B.zitter ? .75 : 1.5 * B.s) + (B.op_ ? PODIUM.y : 0), B.pz); }
  return (echt && film.spreker() === 'V' || r > .87 ? paar.vrouw : paar.man).kop.getWorldPosition(kD);
}
const lM = new THREE.Matrix4(), lV = [new V3(), new V3()], lQ = [{}, {}];
function gangHouding(m, r, t, T) { // T = tijd in het verhaal. Eerst het lijf en de armen, dan de benen naar de plek waar de voeten echt staan
  const G = r.G, s = m.s, [x, z] = plekOp(G, T), v = r.v ?? vaart(G, T), l = glad(.08, .55, v / Math.sqrt(s)), snel = glad(1.5, 2.6, v / Math.sqrt(s)), st = 1 - l; H.x = x; H.z = z; staat(m, t); H.ry = richting(G, T); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= st; H.y = r.y || 0;
  for (const j of [0, 1]) been(G, j, T, lQ[j]); const g0 = r.grond ? r.grond(lQ[0].x, lQ[0].z) : 0, g1 = r.grond ? r.grond(lQ[1].x, lQ[1].z) : 0, basis = Math.min(g0, g1); H.y += basis; /* oneffen grond: elke voet staat op zijn eigen hoogte */ const c = Math.cos(H.ry), n = Math.sin(H.ry), pas = klem(((lQ[0].x - lQ[1].x) * n + (lQ[0].z - lQ[1].z) * c) / (.5 * s), -1.2, 1.2), dv = r.v !== undefined ? 0 : (vaart(G, T + .12) - vaart(G, T - .12)) / .24;
  for (const j of [0, 1]) { const A = [-.02 - (j ? 1 : -1) * pas * meng(.36, .62, snel), .12 + .06 * snel, -.24 - Math.max(0, (j ? 1 : -1) * pas) * .32 - 1.05 * snel]; for (let q = 0; q < 3; q++) H.a[j][q] = meng(H.a[j][q], A[q], l); } rustArmen(m, t, [st, st]);
  H.romp -= pas * .11 * l; H.buk += (.025 + .1 * snel) * l + klem(dv * .028, -.09, .13); H.hx -= .02 * l + .07 * snel; H.lz += .016 * l * Math.sign(pas) * (1 - Math.abs(klem(pas, -1, 1)));
  if (r.kijk) blik(m, r.kijk.x, r.kijk.y, r.kijk.z, r.kijkW ?? 1, .1 * st * (r.vast ? 0 : 1)); r.doe?.(m, t);
  // benen
  const y0 = r.vloer ?? hoogte(x, z), top = (r.y || 0); lM.copy(maakM(mB, H.x, H.y + .04, H.z, H.lx, H.ry, H.lz, s)).invert(); let D = .772 - (r.zak || 0) - .012 * snel;
  for (const j of [0, 1]) { const Q = lQ[j], w = Q.steun, k = glad(.15, .8, v), af = Q.naar < .5 ? 1 : 0, p = Q.lucht ? meng(.75 * k, -.28 * k, glad(.05, .85, Q.lucht)) : (-.28 * (1 - glad(0, .1, Q.sinds)) + .75 * af * glad(.17, 0, Q.naar)) * k; Q.p = p; const V = lV[j].set(Q.x + Math.sin(Q.r) * kantZ(p) * s, y0 + top + (j ? g1 : g0) + .04 + (m.zool + kantY(p)) * s + Q.y, Q.z + Math.cos(Q.r) * kantZ(p) * s).applyMatrix4(lM); V.y -= m.zool; V.x -= (j ? 1 : -1) * .088;
    const R = Math.sqrt(Math.max(.25, .601 - V.x * V.x - V.z * V.z)) + V.y + (Q.lucht ? .16 * glad(0, .2, Q.lucht) * (1 - glad(.75, 1, Q.lucht)) : 0), zacht = .008; D = -zacht * Math.log(Math.exp(-D / zacht) + Math.exp(-R / zacht)); }
  H.grond = 1; H.hoog = D; for (const j of [0, 1]) { const V = lV[j], h = D - V.y, L = klem(Math.hypot(V.x, V.z, h), .2, DIJ + SCHEEN - .001), b1 = Math.PI - Math.acos(klem((DIJ * DIJ + SCHEEN * SCHEEN - L * L) / (2 * DIJ * SCHEEN), -1, 1)), neer = DIJ + SCHEEN * Math.cos(b1), f = Math.asin(klem(V.x / neer, -.9, .9)); let b0 = Math.atan2(V.z, -h) - Math.atan2(-SCHEEN * Math.sin(b1), -neer * Math.cos(f)); b0 = Math.atan2(Math.sin(b0), Math.cos(b0)); H.b[j][0] = b0; H.b[j][1] = b1; H.b[j][2] = (j ? 1 : -1) * f; VOET[j] = lQ[j].p; VDRAAI[j] = draaiing(H.ry, lQ[j].r); }
}
function zetMond(m, r, t) { // wie aan het woord is, blijft praten tussen twee lettergrepen; de anderen lachen of schrikken met een rustige mond
  if (r.praat > .03) m.praatT = t; const praat = t - (m.praatT ?? -9) < .3 && t >= m.praatT; m.mondS = praat ? 'praat' : r.blij ? 'lach' : 'oh'; m.mondO = klem(praat ? r.praat || 0 : r.open || 0, 0, 1);
}
function rolHouding(m, t) { // de spelers in de verhalen: plaats, pas en gebaar komen uit de regie van de film
  const r = m.rol; m.mondO = 0; if (!r) { m.schuil = 1; H.y = -40; return; } m.schuil = 0; if (r.G) { gangHouding(m, r, t, film.F.t); if (r.praat > .05) { H.hx += .07 * r.praat; H.hz += .05 * Math.sin(t * 2.3); } if (r.blij) H.hz += .05 * Math.sin(t * 2.1); zetMond(m, r, t); return; } H.x = r.x; H.z = r.z; H.ry = r.ry; const l = r.loop || 0, st = 1 - l; staat(m, t); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= st; if (l > 0) stapt(m, r.weg / m.s, (m.kind ? 1.3 : 1.14) * m.gang.pas, l, 1); rustArmen(m, t, [st, st]);
  H.y += r.y || 0; if (r.kijk) blik(m, r.kijk.x, r.kijk.y, r.kijk.z, 1, .12 * st); r.doe?.(m, t); if (r.praat > .05) { H.hx += .07 * r.praat; H.hz += .05 * Math.sin(t * 2.3); } if (r.blij) H.hz += .06 * Math.sin(t * 2.1); zetMond(m, r, t);
}
function luisterHouding(m, i, t) {
  if (m.groep === 2) { rolHouding(m, t); return; }
  const dt = klem(t - (m.lt ?? t), 0, .1), P = m.pad, wil_ = m.komt && (m.kt += dt) > m.wacht0; m.lt = t; if (!m.komt) m.kt = 0;
  const doel = wil_ ? P.lang : 0, rest = doel - m.d, wil = m.zt > .2 ? 0 : Math.sign(rest) * Math.min(m.vmax, Math.sqrt(3.4 * Math.abs(rest)));
  m.vd += (wil - m.vd) * (1 - Math.exp(-dt * 5)); let s = m.vd * dt; if (Math.abs(rest) < .004 || Math.abs(s) > Math.abs(rest) && s * rest > 0) { s = rest; m.vd = 0; } m.d += s; m.weg += Math.abs(s);
  const u = klem(m.d / P.lang, 0, 1), gaat = glad(.06, .45, Math.abs(m.vd)); P.getPointAt(u, kE); H.x = kE.x; H.z = kE.z; m.schuil = 1 - glad(.02, .8, m.d);
  P.getTangentAt(klem(u, .02, .98), kE); const koers = Math.atan2(kE.x, kE.z) + (m.vd < 0 ? Math.PI : 0), kijkt = Math.atan2(m.naar.x - H.x, m.naar.z - H.z), wens = gaat > .35 ? koers : kijkt;
  if (m.kr === null || m.d < .05 && wil_) m.kr = koers; const dr = Math.atan2(Math.sin(wens - m.kr), Math.cos(wens - m.kr)); m.kr += klem(dr * (1 - Math.exp(-dt * 6)), -6 * dt, 6 * dt); H.ry = m.kr;
  m.zt = klem(m.zt + (wil_ && m.zitter && Math.abs(rest) < .03 && Math.abs(dr) < .5 ? dt / .9 : -dt / .7), 0, 1); const PR = kman.soort === 'verhaal' ? film.F.pub[i - publiek.i0] : null, zit = glad(0, 1, m.zt) * (1 - (PR?.sta || 0)), st = 1 - gaat;
  staat(m, t); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= st; if (gaat > 0) stapt(m, m.weg / m.s, (m.kind ? 1.34 : 1.14) * m.gang.pas, gaat, 1);
  const vrij = st * (1 - zit); if (PR?.G) gangHouding(m, { G: PR.G, y: m.op_ ? PODIUM.y : 0 }, t, film.F.t); else rustArmen(m, t, m.ding.map(d => d ? 0 : vrij));
  // hoofd volgt het verhaal, met een eigen vertraging
  const q = kijkPunt(m, t), v = 1 - Math.exp(-dt * (2.6 + m.f % 2)); m.kx += (q.x - m.kx) * v; m.ky += (q.y - m.ky) * v; m.kz += (q.z - m.kz) * v;
  if (zit > 0) { // op een kussen, knieën opgetrokken en de armen eromheen
    const heup = m.kind ? .2 : .23, y0 = H.y, oud = H.b.map(b => [...b]); H.y = meng(y0, heup - .04 - HEUP * m.s, zit); m.los = zit; for (const k of [0, 1]) { zetBeen(k, .4, 0, heup / m.s - .08, .1 + .05 * (m.stijl % 3)); for (let n = 0; n < 3; n++) H.b[k][n] = meng(oud[k][n], H.b[k][n], zit); if (zit > .5) VOET[k] = 0; }
    H.lz *= 1 - zit; H.buk = meng(H.buk, .16 + .03 * Math.sin(t * 1.5 + m.f) + .05 * ruis1(t * .2, m.stijl), zit); H.zij = .05 * ruis1(t * .27 + m.f, m.stijl + 4) * zit; for (const k of [0, 1]) reik(k, (k ? 1 : -1) * .055, .985, .37, zit);
  }
  if (m.op_ && !PR?.G) { const zl = (H.x - PODIUM.x) * Math.sin(.32) + (H.z - PODIUM.z) * Math.cos(.32); H.y += PODIUM.y * (1 - glad(2.45, 3.35, zl)); }
  if (st > .02) { // het kijkpunt schuift van de een naar de ander: het komt nooit vlak voor of boven het eigen hoofd, dan zou dat achterover klappen
    const dx = m.kx - H.x, dz = m.kz - H.z, d = Math.hypot(dx, dz) || .01, f = Math.max(1, 1.3 / d), ho = H.y + 1.62 * m.s, D_ = d * f; blik(m, H.x + dx * f, klem(m.ky, ho - .75 * D_, ho + .55 * D_), H.z + dz * f, st, .25 * (1 - zit)); }
  H.hz += .06 * ruis1(t * .3 + m.f, m.stijl + 12) * st;
  m.mondO = 0; m.mondS = 'lach'; if (kman.soort !== 'verhaal' || st < .6) return; const koor = PR && film.F.kind === i - publiek.i0 ? film.mondVan('KIND') : m.kind ? film.mondVan('KINDEREN') * (.8 + .2 * Math.sin(m.f * 7)) : 0; if (koor > .03) m.praatT = t; if (t - (m.praatT ?? -9) < .3 && t >= m.praatT) m.mondS = 'praat'; if (koor > 0) { m.mondO = koor; H.hx -= .05 * koor; H.buk += .05 * koor; }
  PR?.doe?.(m, t); const [soort, w] = film.reactie(m); if (w <= 0) return; if (m.mondS !== 'praat') m.mondS = soort === 'oh' || soort === 'nies' ? 'oh' : soort === 'blaas' ? 'blaas' : 'lach'; const i2 = m.stijl % 3, mo = m.mondO; // meeleven: schrikken, lachen, wijzen, juichen en klappen
  if (soort === 'oh') { if (i2) for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .085, 1.47, .165, w); H.hx -= .1 * w; H.buk -= .06 * w; m.mondO = .75 * w; }
  else if (soort === 'lach') { lacht(t, m, w); m.mondO = w * (.55 + .25 * Math.abs(Math.sin(t * 10.5 + m.f))); if (!i2) for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .09, 1.05, .22, w); }
  else if (soort === 'wijs' || soort === 'tel') { if (i2 !== 1) wijst(m, m.stijl % 2, m.kx, m.ky, m.kz, w); m.mondO = (soort === 'tel' ? Math.abs(Math.sin(t * 3)) * .6 : .4) * w; }
  else if (soort === 'juich') { for (const k of [0, 1]) if (m.kind || k) grijp(k, (k ? 1 : -1) * (.3 + .03 * Math.sin(t * 8 + m.f)), 1.72 + .05 * Math.sin(t * 9 + m.f), .1, w); m.mondO = .8 * w; if (!zit && !rustig) H.y += w * Math.abs(Math.sin(t * 7 + m.f)) * .08; }
  else if (soort === 'klap') { klapt(m, t, w, 8 + m.stijl % 3); m.mondO = .45 * w; }
  else if (soort === 'sst') { if (i2) grijp(1, .015, 1.485, .19, w); }
  else if (soort === 'hop') { const u = film.F.maat; for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .13, .98 + .3 * Math.sin(u * Math.PI) ** 2, .3 + .1 * Math.sin(u * Math.PI), w); H.y += w * .035 * Math.sin(u * Math.PI) ** 2; } // handen springen mee
  else if (soort === 'vinger') { const n = film.F.maat; for (const k of [0, 1]) if (m.stijl % 2 === k) grijp(k, (k ? 1 : -1) * .2, 1.42 + .16 * (n % 1 > 0 ? Math.exp(-(n % 1) * 5) : 0), .24, w); H.hx -= .04 * w; } // tellen, met de hand omhoog
  else if (soort === 'roep') { for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .1, 1.47, .17, w); H.buk += .06 * w; }
  else if (soort === 'zwaai') wuif(m, t, m.stijl % 2, w);
  else if (soort === 'blaas') { const u = film.F.maat; H.buk += w * (u < 0 ? -.1 : .13); H.hx += w * (u < 0 ? -.12 : .02); m.mondO = u < 0 ? .5 * w : .22 * w; for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .09, 1.4, .2, w * .8); }
  else if (soort === 'nies') { const u = film.F.maat; H.buk += w * (u < 0 ? -.13 * glad(-1.6, 0, u) : .42 * Math.exp(-u * 3.4)); H.hx += w * (u < 0 ? -.24 * glad(-1.6, 0, u) : .3 * Math.exp(-u * 4)); m.mondO = u < 0 ? .5 * w : Math.max(mo, .9 * Math.exp(-u * 4)); if (i2) for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .05, 1.45, .17, w * glad(-.3, .1, u)); }
  else if (soort === 'trek') { const u = film.F.maat; for (const k of [0, 1]) grijp(k, (k ? .045 : -.045), 1.3 - .05 * k + .02 * u, .47 - .27 * u, w); H.buk -= (.2 * u - .06) * w; H.lx -= .06 * u * w; m.mondO = Math.max(mo, .35 * w * u); }
  else if (soort === 'duw') { const u = film.F.maat; for (const k of [0, 1]) { grijp(k, (k ? 1 : -1) * .16, 1.4, .26 + .25 * u, w); m.palm[k] = 0; } H.buk += (.02 + .18 * u) * w; H.hx -= .1 * u * w; m.mondO = Math.max(mo, .3 * w * u); }
  else if (soort === 'wieg') { H.lz += .09 * Math.sin(film.F.maat * Math.PI) * w; H.hz += .06 * Math.sin(film.F.maat * Math.PI) * w; for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .34, .98 + .04 * Math.sin(film.F.maat * Math.PI), .16, w); m.mondO = .25 * w; } // hand in hand wiegen
  else if (soort === 'hart') { for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .035, 1.2, .17, w); H.hz += .16 * w * (m.stijl % 2 ? 1 : -1); H.lz += .03 * w * (m.stijl % 2 ? 1 : -1); m.mondO = Math.max(mo, .35 * w); } // handen op het hart
  else if (soort === 'kijk') { H.hx -= .03 * w; }
  else if (soort === 'blij') { H.lz += .05 * Math.sin(t * 2.2 + m.f * .2) * w; m.mondO = .3 * w; }
}

/* ---- Bezoek de kerstman en de kerstvrouw: families schuiven aan, gaan op het podium op de foto en wandelen weer weg ---- */
const rij = { k: 0, wachtend: [], podium: null, weg: [], T: 0, vrij: 0, tel: 0, foto: {}, groepen: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ n, fase: 'uit', wacht: 0, slot: -1, leden: mensen.filter(m => m.soort === 'rij' && m.familie === n) })) }, RIJX = -1.75, naarPod = (x, z) => { const dx = x - PODIUM.x, dz = z - PODIUM.z, c = Math.cos(.32), n = Math.sin(.32); return [dx * c - dz * n, dx * n + dz * c]; }, RIJPLEK = [[2.15, 4.9], ...[22.45, 24.05, 25.65, 27.25, 28.85].map(z => naarPod(RIJX, z))];
{
  const naarL = naarPod, lijn = p => { const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 160; c.lang = c.getLength(); return c; }, V = ([x, z]) => new V3(x, 0, z);
  const HEEN = lijn([naarL(-1.9, 33.2), naarL(RIJX, 30.6), ...RIJPLEK.slice(1).reverse(), RIJPLEK[0], [1.15, 3.95], [.25, 3.3], [0, 2.3]].map(V)), TERUG = lijn([[0, 2.25], [.05, 3.2], [1.1, 3.8], [2.7, 3.62], [3.95, 3.4], naarL(-1.6, 16.4), naarL(-1.75, 11.6)].map(V));
  const naast = (c, u, zij, uit) => { const p = c.getPointAt(u), r = c.getTangentAt(u); return uit.set(p.x + r.z * zij, 0, p.z - r.x * zij); };
  const POSE = { 1: [[0, 1.25]], 2: [[-1.5, .62], [1.5, .62]], 3: [[-1.5, .62], [0, 1.3], [1.5, .62]] }, KIND2 = [[-.3, 1.28], [.3, 1.34]]; // grote mensen naast het kerstpaar, kinderen ervoor
  for (const G of rij.groepen) {
    const n = G.leden.length, kids = G.leden.filter(m => m.kind).length; let gk = 0;
    G.leden.forEach((m, j) => {
      const zij = n === 2 ? (j ? -.29 : .29) : (1 - j) * .5, plek = kids === 2 ? m.kind ? KIND2[gk++] : [1.5, .62] : n === 2 && kids ? m.kind ? [0, 1.3] : [-1.5, .62] : POSE[n][j], w = p => L2W(p.x, p.z), v = new V3(), smal = u => zij * (1 - .25 * glad(.84, .95, u));
      const P = []; for (let i = 0; i <= 30; i++) { const u = i / 30; P.push(w(naast(HEEN, u, smal(u), v))); } P.push(L2W(...plek)); m.heen = lijn(P); m.plekW = L2W(...plek);
      const Q = [L2W(...plek)]; for (let i = 0; i <= 16; i++) { const u = i / 16; Q.push(w(naast(TERUG, u, -zij * (.95 - .3 * glad(0, .3, u)), v))); } m.terug = lijn(Q);
      m.slots = RIJPLEK.map(([x, z]) => { const d = L2W(x, z); let best = 1e9, u0 = 0; for (let i = 0; i <= 700; i++) { const q = m.heen.getPointAt(i / 700), a = Math.hypot(q.x - d.x, q.z - d.z); if (a < best) { best = a; u0 = i / 700; } } return u0 * m.heen.lang; });
      Object.assign(m, { d: 0, vd: 0, weg: 0, kr: null, pad: m.heen, doel: 0, traag: toeval(m.stijl) * .45, buur: G.leden[j + 1] || null, vmax: 1.12 }); if (n === 2 && j) m.buur = null;
    });
  }
  // decor: bordje, gouden paaltjes met rood koord en het fototoestel op zijn statief
  const g = rij.decor = new THREE.Group(), b = new Bouw(), GD = '#d9a63c', GH = '#f0c764', [fx, fz] = [1.2, 5.0], kop = Math.atan2(-fx * .55, .9 - fz); rij.foto = { kop: kop + .32, lens: L2W(fx, fz, 1.0) }; { const e = L2W(fx - Math.sin(kop) * .52, fz - Math.cos(kop) * .52); rij.foto.ex = e.x; rij.foto.ez = e.z; }
  const paal_ = (x, z) => { b.cil(.14, .16, .04, x, 0, z, GD, 16); b.cil(.024, .024, .84, x, .04, z, GH, 10); b.bol(.05, x, .92, z, GD); b.cil(.043, .043, .05, x, .78, z, GD, 10); };
  for (const q of [-1, 1]) { const P = [23.3, 25.2, 27.1, 29].map(z => naarL(RIJX + q * .95, z)); P.forEach(p => paal_(...p)); for (let i = 0; i < 3; i++) { const [a, c] = [P[i], P[i + 1]], K = new THREE.QuadraticBezierCurve3(new V3(a[0], .8, a[1]), new V3((a[0] + c[0]) / 2, .3, (a[1] + c[1]) / 2), new V3(c[0], .8, c[1])); b.geo(new THREE.TubeGeometry(K, 14, .024, 7), '#a3111f'); } }
  b.met(fx, 0, fz, kop, () => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.geo(new THREE.CylinderGeometry(.013, .016, .9, 7), '#6b4128', Math.sin(a) * .15, .43, Math.cos(a) * .15, { rx: -Math.cos(a) * .32, rz: Math.sin(a) * .32 }); } b.cil(.04, .04, .05, 0, .84, 0, GD, 10); // statief
    b.geo(new RoundedBoxGeometry(.24, .17, .13, 2, .02), '#5a2a1c', 0, .98, 0); b.geo(new RoundedBoxGeometry(.25, .035, .138, 1, .012), GD, 0, 1.06, 0); b.geo(new THREE.CylinderGeometry(.058, .066, .1, 16), '#26262b', 0, .97, .11, { rx: Math.PI / 2 }); b.geo(new THREE.TorusGeometry(.058, .009, 6, 18), GH, 0, .97, .16); b.geo(new THREE.CylinderGeometry(.045, .045, .005, 14), '#7fb2d8', 0, .97, .158, { rx: Math.PI / 2 });
    b.geo(new THREE.CylinderGeometry(.01, .01, .12, 6), GD, .1, 1.12, 0); b.geo(new THREE.SphereGeometry(.075, 14, 6, 0, TAU, 0, 1.15), '#e9e3d6', .1, 1.2, .045, { rx: -Math.PI / 2 }); });
  const [bx, bz] = naarL(RIJX - .12, 21.75), B = { x: bx, z: bz, ry: -.2, y: 2.52, b: 1.72, h: .62 }, LB = []; b.met(B.x, 0, B.z, B.ry, () => { // poortje boven het begin van de rij, het bord hangt hoog genoeg om over iedereen heen te lezen
    for (const q of [-1, 1]) { b.cil(.05, .06, 2.9, q * 1.02, 0, 0, '#8a5636', 10); b.bol(.085, q * 1.02, 2.96, 0, GD); b.geo(new THREE.SphereGeometry(1, 9, 5, 0, TAU, 0, Math.PI / 2), '#f7f4f0', q * 1.02, 0, 0, { schaal: [.22, .12, .2] }); groen(b, [q * 1.02, 2.1, .06], [q * 1.02, .75, .06], 9, 0, .6); strik(b, q * 1.02, 2.16, .12, .62); for (let i = 0; i < 6; i++) LB.push([b.punt(q * 1.02 + Math.sin(i * 2.1) * .07, .85 + i * .24, .13), i]); }
    b.geo(new RoundedBoxGeometry(B.b + .14, B.h + .12, .07, 2, .025), '#6b4128', 0, B.y, 0); b.geo(new RoundedBoxGeometry(2.24, .09, .17, 2, .04), '#f7f4f0', 0, B.y + .37, 0); for (let i = 0; i < 4; i++) groen(b, [(i / 4 - .5) * 1.9, B.y + .33, .07], [((i + 1) / 4 - .5) * 1.9, B.y + .33, .07], 6, .05, .55); for (let i = 0; i < 12; i++) LB.push([b.punt((i / 11 - .5) * 1.9, B.y + .31 - .05 * Math.abs(Math.sin(i / 11 * Math.PI * 4)), .16), i]); });
  b.klaar(g, true, popMat); g.position.set(PODIUM.x, 0, PODIUM.z); g.rotation.y = .32; scene.add(g); lampjes(LB.map(([p, i]) => ({ p, k: i % 2 ? '#ffdf9e' : '#ffc873' })), g, .1);
  const c = document.createElement('canvas'), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 1024; c.height = 370; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const teken = () => { x.fillStyle = '#7a1222'; x.fillRect(0, 0, 1024, 370); x.strokeStyle = '#e8b54a'; x.lineWidth = 9; x.beginPath(); x.roundRect(14, 14, 996, 342, 26); x.stroke(); x.lineWidth = 3; x.beginPath(); x.roundRect(28, 28, 968, 314, 18); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle';
    const past = (tekst, y, max, br, k) => { let m = max; do { x.font = `700 ${m}px "Grenze Gotisch", "Alegreya Sans", serif`; m -= 3; } while (x.measureText(tekst).width > br); x.fillStyle = k; x.fillText(tekst, 512, y); }; past('Op de foto', 128, 168, 760, '#ffedc4'); past('met de kerstman en de kerstvrouw', 268, 96, 900, '#ffffff'); t.needsUpdate = true; };
  teken(); document.fonts?.load('700 90px "Grenze Gotisch"').then(teken).catch(() => {});
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(B.b, B.h), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .32, roughness: .6 })); vlak.position.set(B.x + Math.sin(B.ry) * .038, B.y, B.z + Math.cos(B.ry) * .038); vlak.rotation.y = B.ry; g.add(vlak);
  { const p = L2W(B.x, B.z); raakvlak('fotobord', 2, 1, .5, p.x, 2.1, p.z, .32 + B.ry); }
  const fl = rij.flits = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedMat.map, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, color: '#fff6dc', opacity: 0 })); fl.position.copy(L2W(fx + Math.sin(kop) * .12, fz + Math.cos(kop) * .12, 1.2)); fl.scale.setScalar(.01); scene.add(fl);
}
const RIJTEKST = { rij1: ['En nu allemaal lachen!'], rij2: ['Prachtig! Wie is de volgende?'], rij3: ['Kom maar bij ons staan!', 'man'], rij4: ['Wat fijn dat jullie er zijn!', 'vrouw'] };
const rijSpreekt = () => rij.podium?.fase === 'pose' && rij.T < 5.1 && voor.vrij && camera.position.distanceTo(kD.set(PODIUM.x, 1.5, PODIUM.z)) < 12.5; // de fotografe zegt zo dadelijk iets
function rijRoept(naam) { // als je er dichtbij staat en er niets anders verteld wordt. De eerste twee zinnen zegt de fotografe, ook als er muziek opstaat
  const muziek = stil.muziek && !stil.muziek.paused, [, wie] = RIJTEKST[naam], elf = !wie && elfen.find(e => e.rol === 'kiekt');
  if (!voor.vrij || voor.naam || kshow.aan || kshow.straks || kman.soort || wolk.straks || performance.now() < wolk.tot || wie && muziek || document.hidden || !$('cadeau').hidden || document.querySelector('dialog[open]') || camera.position.distanceTo(kD.set(PODIUM.x, 1.5, PODIUM.z)) > 12.5) return;
  if (muziek) { if (naam === 'rij1') rij.stemBeurt = (rij.stemBeurt || 0) + 1; if (rij.stemBeurt % 2 === 0) return; } // met muziek om de andere familie, zodat je het liedje ook nog hoort
  spreekt(naam, elf ? bovenElf(elf) : boven(paar[wie || 'man']), naam, elf || null);
}
const rijDoel = (G, d) => { for (const m of G.leden) m.doel = typeof d === 'number' ? m.slots[d] : m.pad.lang; }, rijKlaar = (G, r = .06) => G.leden.every(m => Math.abs(m.doel - m.d) < r && Math.abs(m.vd) < .12);
function rijStart(G, slot, meteen) { G.fase = 'rij'; G.slot = slot; for (const m of G.leden) Object.assign(m, { pad: m.heen, d: meteen ? m.slots[slot] : 0, vd: 0, kr: null, vmax: 1.12, sl: 0 }); rijDoel(G, slot); rij.wachtend.push(G); }
function rijLeeg() { rij.wachtend.length = 0; rij.weg.length = 0; rij.podium = null; rij.vrij = 0; rij.groepen.forEach((G, i) => { G.fase = 'uit'; G.wacht = .4 + ((G.n + rij.tel) % 9) * 2.6; for (const m of G.leden) Object.assign(m, { d: 0, vd: 0, doel: 0, schuil: 1, pad: m.heen }); }); }
function zetRij(dt, t) {
  const R = rij, toe = kman.soort === 'verhaal' || verhaalLijst() || publiek.niv > 0 || kshow.aan || kshow.straks || drukte.weg < 4.5; if (!R.begonnen) { R.begonnen = true; if (!toe) { R.k = 1; for (let n = 0; n < 6; n++) rijStart(R.groepen[n], n, true); [4, 15, 28].forEach((w, i) => { R.groepen[6 + i].wacht = w; }); } else rijLeeg(); }
  R.k = klem(R.k + (toe ? kman.soort === 'verhaal' ? -9 : -dt / .7 : dt / .7), 0, 1); R.decor.visible = R.k > .01; R.decor.scale.y = Math.max(.01, glad(0, 1, R.k)); paar.bus.g.visible = !(toe && kman.soort === 'verhaal' || kshow.aan && !VS.bus || !VS.bus && drukte.weg < 4.5); for (const q of paar.bus.licht) q.visible = paar.bus.g.visible; // de show en de verhalen hebben die plek nodig
  if (R.k <= 0) { if (!R.leeg) { R.leeg = true; R.tel++; rijLeeg(); if (R.zette) { R.zette = false; if (paar.zit === 'geen') paar.zit = null; } } R.flits.material.opacity = 0; return; } R.leeg = false;
  const vrij = !toe && !kman.soort && paar.actie !== 'dansen' && paar.waar === 'podium' && slee.t < 0 && uDans.value < .02; R.vrij = vrij ? R.vrij + dt : 0; const P = R.podium;
  const omroep = station.omroept(); /* spreekt de omroep, dan wacht de fotografe even */ if (!P && !omroep && R.vrij > 1.6 && R.wachtend[0]?.slot === 0 && rijKlaar(R.wachtend[0])) { const G = R.podium = R.wachtend.shift(); G.fase = 'klim'; rijDoel(G); rijRoept(R.tel % 2 ? 'rij4' : 'rij3'); }
  else if (P?.fase === 'klim') { if (!vrij) { P.fase = 'rij'; rijDoel(P, 0); R.wachtend.unshift(P); R.podium = null; } else if (rijKlaar(P, .03)) { P.fase = 'pose'; R.T = 0; } } // begint er intussen iets anders, dan keren ze terug naar hun plaats
  else if (P?.fase === 'pose') { const v = R.T; if (!omroep || !vrij) R.T += dt; if (v < 1.3 && R.T >= 1.3) rijRoept('rij1'); if (v < 5 && R.T >= 5) rijRoept('rij2'); if (R.T > 6.9 || !vrij) { P.fase = 'terug'; for (const m of P.leden) Object.assign(m, { pad: m.terug, d: 0, vd: 0, vmax: vrij ? 1.12 : 1.9 }); rijDoel(P); } }
  else if (P?.fase === 'terug' && P.leden.every(m => m.d > 5.2)) { R.weg.push(P); R.podium = null; }
  if (!R.podium) R.wachtend.forEach((G, i) => { if (G.slot !== i) { G.slot = i; rijDoel(G, i); } }); // iedereen schuift een plaats op zodra de vorige familie voorbij is
  R.weg = R.weg.filter(G => { if (!rijKlaar(G)) return true; G.fase = 'uit'; G.wacht = 4 + toeval(R.tel++ * 7) * 6; for (const m of G.leden) m.schuil = 1; return false; });
  for (const G of R.groepen) if (G.fase === 'uit') { G.wacht -= dt; if (G.wacht < 0 && R.wachtend.length < 6 && !toe && R.wachtend.every((q, i) => q.slot === i)) rijStart(G, R.wachtend.length); }
  if (R.podium && R.podium.fase !== 'terug' && !kman.soort) { paar.zit = 'geen'; R.zette = true; } else if (R.zette && !kman.soort) { R.zette = false; if (paar.zit === 'geen') paar.zit = null; }
  const f = R.podium?.fase === 'pose' ? rustig ? .35 * demp(R.T, 3.55, 3.7, 3.9, 4.3) : demp(R.T, 3.6, 3.64, 3.7, 4.05) : 0; R.flits.material.opacity = f * .85; R.flits.scale.setScalar(.2 + 1.15 * f); R.gloed = f;
}
function zetRijStap(m, t) { // de baan loopt door, ook als er niets getekend wordt
  const dt = klem(t - (m.lt ?? t), 0, .1); m.lt = t; const G = rij.groepen[m.familie]; if (G.fase === 'uit' || !rij.k) { m.schuil = 1; return dt; }
  const rest = m.doel - m.d, wacht = G.fase === 'rij' && rest > .2 && Math.abs(m.vd) < .02 && (m.sl = (m.sl || 0) + dt) < m.traag; if (rest < .06) m.sl = 0; const wil = wacht ? 0 : Math.sign(rest) * Math.min(m.vmax, Math.sqrt(2.6 * Math.abs(rest)));
  m.vd += (wil - m.vd) * (1 - Math.exp(-dt * 5)); let s = m.vd * dt; if (Math.abs(rest) < .004 || Math.abs(s) > Math.abs(rest) && s * rest > 0) { s = rest; m.vd = 0; } m.d += s; m.weg += Math.abs(s); m.schuil = Math.max(1 - glad(0, .7, rij.k), m.pad === m.heen ? 1 - glad(.02, .9, m.d) : glad(m.pad.lang - .9, m.pad.lang - .02, m.d)); return dt;
}
function rijHouding(m, i, t) {
  const dt = zetRijStap(m, t), G = rij.groepen[m.familie], P = m.pad, u = klem(m.d / P.lang, 0, 1), gaat = glad(.05, .4, Math.abs(m.vd)), st = 1 - gaat, pose = G.fase === 'pose', T = pose ? rij.T : -1; if (m.schuil >= 1) { H.y = -40; return; }
  P.getPointAt(u, kE); H.x = kE.x; H.z = kE.z; P.getTangentAt(klem(u, .01, .99), kE); const koers = Math.atan2(kE.x, kE.z) + (m.vd < 0 ? Math.PI : 0), L = rij.foto.lens, danst = uDans.value > .02 || paar.actie === 'dansen', omhoog = slee.t >= 0;
  const kijkt = pose || G.fase === 'klim' && m.doel - m.d < .5 ? Math.atan2(L.x - H.x, L.z - H.z) : Math.atan2(PODIUM.x - H.x, PODIUM.z - H.z) + (m.nr - 1) * .12, wens = gaat > .3 ? koers : kijkt; if (m.kr === null) m.kr = koers; const dr = Math.atan2(Math.sin(wens - m.kr), Math.cos(wens - m.kr)); m.kr += klem(dr * (1 - Math.exp(-dt * 6)), -5 * dt, 5 * dt); H.ry = m.kr;
  staat(m, t); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= st; if (gaat > 0) stapt(m, m.weg / m.s, (m.kind ? 1.34 : 1.14) * m.gang.pas, gaat, 1); else if (Math.abs(dr) > .25) stapt(m, t * .5, .4, .5, .4);
  { const zl = (H.x - PODIUM.x) * Math.sin(.32) + (H.z - PODIUM.z) * Math.cos(.32), op = PODIUM.y * (1 - glad(2.45, 3.35, zl)); H.y += op; }
  // hand in hand met het kind naast je
  const naast = [m.buur, G.leden.find(q => q.buur === m)].find(q => q && q.kind !== m.kind), dichtbij_ = naast && naast.px !== undefined ? 1 - glad(.62, .8, Math.hypot(naast.px - H.x, naast.pz - H.z)) : 0; let vast = -1; m.hd = klem((m.hd || 0) + (dichtbij_ > .5 && !danst && !pose && !m.actie ? dt : -dt) * 2.4, 0, 1);
  if (m.hd > 0 && naast) { const rx = (naast.px - H.x) * Math.cos(H.ry) - (naast.pz - H.z) * Math.sin(H.ry), k = rx > 0 ? 1 : 0; vast = k; }
  rustArmen(m, t, [0, 1].map(k => st * (k === vast ? 1 - m.hd : 1) * (pose ? 0 : 1)));
  if (pose) { // lachen, de flits, juichen, en het kerstpaar bedanken
    const net = demp(T, .5, 1.1, 4, 4.4), juich = demp(T, 4.05, 4.3, 5.1, 5.5), dank = demp(T, 5.3, 5.8, 7.3, 7.9); blik(m, L.x, L.y + .1, L.z, 1 - dank, .1); lacht(t, m, Math.max(net * .5, juich)); H.hz += (m.nr - 1) * -.05 * net;
    if (m.kind) { if (m.nr % 2) wuif(m, t, 1, net * demp(T, 1, 1.4, 3.8, 4.2), .4); else for (const k of [0, 1]) duim(m, t, k, net); for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * .3, 1.7 + .05 * Math.sin(t * 9), .1, juich); if (!rustig) H.y += Math.abs(Math.sin(t * 7 + m.f)) * .09 * juich; }
    else { const bin = H.x < PODIUM.x ? 1 : 0; grijp(1 - bin, (bin ? -1 : 1) * .2, .98, .05, net); grijp(bin, (bin ? 1 : -1) * .06, 1.03, .22, net); klapt(m, t, juich, 8.5); }
    if (dank > 0) { const p = m.kind ? paar.man : paar.vrouw; blik(m, ...p.kop.getWorldPosition(kD).toArray(), dank, .55); wuif(m, t, m.kind ? 0 : 1, dank * .9, -.1); }
  } else if (st > .02) {
    if (danst) { klapt(m, t, st, 8 + m.stijl % 3); H.lz += .05 * Math.sin(t * 4.2 + m.f) * st; if (m.kind && !rustig) H.y += Math.abs(Math.sin(t * 6.3 + m.f)) * .05 * st; blik(m, PODIUM.x, 1.9, PODIUM.z, st, .1); }
    else if (omhoog) { blik(m, slee.position.x, slee.position.y + 1, slee.position.z, st, .5); if (m.nr !== 1) wuif(m, t, 1, st * demp((t + m.f) % 8, 1, 1.5, 5, 6)); }
    else { // geduldig wachten: kijken, wijzen, een woordje met elkaar, en kinderen die niet stil kunnen staan
      const S = 5.2 + m.stijl % 3, blok = Math.floor(t / S + m.f), r = toeval(blok * 5 + m.stijl), w = demp((t / S + m.f) % 1, .08, .22, .8, .95) * st, B = G.leden[(m.nr + 1) % G.leden.length], K = (rij.podium && r < .75 || r < .4 ? r < .3 ? paar.vrouw : paar.man : null);
      if (K && (K === paar.vrouw || paar.waar === 'podium')) blik(m, ...K.kop.getWorldPosition(kD).toArray(), w, .15); else if (B.px !== undefined) { blik(m, B.px, 1.55 * B.s, B.pz, w, .15); if (!m.kind && vast !== 1) gebaar(m, t, 1, w); if (m.kind) H.hx -= .08 * w; }
      const vrijK = vast === 1 ? 0 : 1; if (m.kind && r > .5 && r < .7) wijst(m, vrijK, PODIUM.x, 1.8, PODIUM.z, w); if (m.kind && r > .3 && r < .62 && !rustig) H.y += Math.abs(Math.sin(t * 6 + m.f)) * .055 * w;
      if (rij.podium?.fase === 'pose' && rij.T > 4.05 && rij.T < 6) klapt(m, t, demp(rij.T, 4.1, 4.4, 5.5, 5.9) * st * (1 - m.hd));
    }
  }
  if (vast >= 0) { const k = vast; reik(k, (H.x + naast.px) / 2, H.y + (m.kind || naast.kind ? .74 : .9), (H.z + naast.pz) / 2, glad(0, 1, m.hd), false); }
  if (m.actie && t - m.actie.t < 2.6) { const w = demp(t - m.actie.t, 0, .35, 2, 2.6) * st; blik(m, camera.position.x, camera.position.y, camera.position.z, w, .6); wuif(m, t, 1, w); } else m.actie = null;
}

const postW = new V3(), postrij = { wacht: [], klant: null, weg: [], T: 0, groepen: [0, 1, 2, 3, 4].map(n => ({ n, fase: 'uit', rust: n * 4.5, leden: mensen.filter(m => m.soort === 'post' && m.bezoek === n) })) };
{ // elke bezoeker heeft een eigen baan: aanschuiven, posten en langs de sneeuwman weer weg
  const B = paar.bus, W = (x, z) => { const p = B.g.localToWorld(postW.set(x, 0, z)); return [p.x, p.z]; }, lijn = p => { const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal'); c.arcLengthDivisions = 100; c.lang = c.getLength(); return c; }, STAAT = [.79, 2.3, 3.4];
  for (const G of postrij.groepen) G.leden.forEach((m, j) => { // j = 1: de grote mens loopt ernaast
    const o = j ? .5 : 0, z = j ? .28 : 0; m.heen = lijn([[2.3 + o, 32], [2.5 + o, 27.6], W(o, STAAT[2] + z), W(o, STAAT[1] + z), W(j ? .56 : .02, STAAT[0] + (j ? .5 : m.kind ? 0 : .08))]); m.terug = lijn([W(j ? .56 : .02, STAAT[0] + (j ? .5 : m.kind ? 0 : .08)), W(-.95 - o * .3, 1.2 + z * 1.6), [2.6 - o, 20.4], [2.3 - o * 1.1, 17], [2.1 - o, 11.4]]);
    m.slots = STAAT.map((_, k) => { if (!k) return m.heen.lang; const [X, Z] = W(o, STAAT[k] + z); let best = 1e9, u0 = 0; for (let i = 0; i <= 300; i++) { const q = m.heen.getPointAt(i / 300), a = Math.hypot(q.x - X, q.z - Z); if (a < best) { best = a; u0 = i / 300; } } return u0 * m.heen.lang; }); Object.assign(m, { pad: m.heen, d: 0, vd: 0, doel: 0, weg: 0, kr: null, kom: 0 });
  });
}
function zetPosters(dt) { // wie is er aan de beurt
  const R = postrij, open = paar.bus.g.visible, klaar = G => G.leden.every(m => Math.abs(m.doel - m.d) < .04 && Math.abs(m.vd) < .12), start = (G, k, d) => { G.fase = 'wacht'; G.slot = k; R.wacht.push(G); for (const m of G.leden) Object.assign(m, { pad: m.heen, d: d ? m.slots[k] : 0, vd: 0, kr: null, doel: m.slots[k], dingWeg: false }); };
  if (!open) { if (!R.leeg) { R.leeg = true; R.wacht.length = R.weg.length = 0; R.klant = null; R.groepen.forEach((G, i) => { G.fase = 'uit'; G.rust = 1 + i * 4; }); } return; }
  if (R.leeg !== false) { const eerst = R.leeg === undefined; R.leeg = false; if (eerst) { start(R.groepen[0], 1, true); start(R.groepen[1], 2, true); } }
  const K = R.klant; if (!K) { const G = R.wacht[0]; if (G && klaar(G)) { R.wacht.shift(); R.klant = G; G.fase = 'gaat'; for (const m of G.leden) m.doel = m.heen.lang; } }
  else if (K.fase === 'gaat') { if (klaar(K)) { K.fase = 'post'; R.T = 0; } }
  else if (K.fase === 'post') { const v = R.T; R.T += dt; if (v < 1.95 && R.T >= 1.95) { K.leden[0].dingWeg = true; if (kman.soort !== 'brief') paar.bus.open = 1; } if (R.T > 4.6) { K.fase = 'terug'; for (const m of K.leden) Object.assign(m, { pad: m.terug, d: 0, vd: 0, doel: m.terug.lang }); } }
  else if (K.leden.every(m => m.d > 1.5)) { R.weg.push(K); R.klant = null; }
  if (!K || K.fase === 'terug') R.wacht.forEach((G, i) => { const k = i + 1; if (G.slot !== k) { G.slot = k; for (const m of G.leden) m.doel = m.slots[k]; } });
  R.weg = R.weg.filter(G => { if (!klaar(G)) return true; G.fase = 'uit'; G.rust = 2 + toeval(G.n * 7 + Math.floor(uTijd.value)) * 4; return false; });
  for (const G of R.groepen) if (G.fase === 'uit' && (G.rust -= dt) < 0 && R.wacht.length < 2 && R.wacht.every((q, i) => q.slot === i + 1)) start(G, R.wacht.length + 1);
}
function postHouding(m, i, t) {
  const B = paar.bus, G = B.g, dt = klem(t - (m.lt ?? t), 0, .1), plek = (x, y, z) => G.localToWorld(postW.set(x, y, z)), vast = m.bezoek < 0; m.lt = t; m.kom = klem((m.kom || 0) + (G.visible ? dt : -dt) * 1.6, 0, 1); const R = postrij, V = vast ? null : R.groepen[m.bezoek];
  if (!vast && kman.soort === 'brief') { m.schuil = 1; m.kom = 0; H.y = -40; m.px = m.pz = 1e6; return; } // jouw brief gaat voor: niemand staat in beeld aan de bus
  if (!G.visible || V?.fase === 'uit') { m.schuil = 1; H.y = -40; m.px = m.pz = 1e6; return; }
  const slaapt = 1 - m.kom, groet = m.actie && t - m.actie.t < 2.6 ? demp(t - m.actie.t, 0, .35, 2, 2.6) : 0; if (!groet) m.actie = null;
  if (vast) { // het schrijftafeltje: schrijven, even nadenken en verder. Mama kijkt mee
    m.schuil = slaapt; const zus = m.bezoek === -1; const tafel = (x, y, z) => { const [X, Z, r] = B.TAF, c = Math.cos(r), n = Math.sin(r); return plek(X + x * c + z * n, y, Z - x * n + z * c); }; tafel(zus ? -.12 : 1.02, 0, zus ? .56 : .6); H.x = postW.x; H.z = postW.z; H.ry = .32 + B.BUS.ry + B.TAF[2] + Math.PI + (zus ? 0 : .55); staat(m, t, zus ? .5 : 1);
    if (zus) { const denkt = Math.max(demp((t + 1) % 9, 5.6, 6.2, 7.6, 8.2), groet), w = 1 - denkt; H.buk += .2 * w; H.hx += .3 * w; tafel(-.09, .7, .13); lokReik(m, 1, postW.x + Math.sin(t * 5.3) * .022, postW.y, postW.z + Math.sin(t * 2.1) * .03, w); tafel(-.24, .69, .2); lokReik(m, 0, postW.x, postW.y, postW.z, 1); if (!groet) { grijp(1, .05, 1.42, .15, denkt); H.hx -= .3 * denkt; H.hy += .3 * denkt; } }
    else { rustArmen(m, t); const kijkt = demp(t % 11, 1, 1.8, 7.5, 8.4); tafel(-.1, .75, .2); blik(m, postW.x, postW.y, postW.z, kijkt, .2); const q = (R.klant || R.wacht[0])?.leden[0]; if (q?.px !== undefined && q.px < 1e5) blik(m, q.px, 1.1, q.pz, 1 - kijkt, .3); H.buk += .07 * kijkt; }
  } else {
    const P = m.pad, rest = m.doel - m.d, wil = Math.sign(rest) * Math.min(m.kind ? 1.05 : 1.1, Math.sqrt(2.6 * Math.abs(rest))); m.vd += (wil - m.vd) * (1 - Math.exp(-dt * 5)); let s = m.vd * dt; if (Math.abs(rest) < .004 || Math.abs(s) > Math.abs(rest) && s * rest > 0) { s = rest; m.vd = 0; } m.d += s; m.weg += Math.abs(s);
    m.schuil = Math.max(slaapt, P === m.heen ? 1 - glad(.02, .9, m.d) : glad(P.lang - .9, P.lang - .02, m.d)); const u = klem(m.d / P.lang, 0, 1), gaat = glad(.05, .4, Math.abs(m.vd)), st = 1 - gaat; P.getPointAt(u, kE); H.x = kE.x; H.z = kE.z; P.getTangentAt(klem(u, .01, .99), kE);
    const koers = Math.atan2(kE.x, kE.z); plek(m.eerste ? 0 : -.1, 0, .2); const wens = gaat > .3 ? koers : Math.atan2(postW.x - H.x, postW.z - H.z); if (m.kr === null) m.kr = koers; const dr = Math.atan2(Math.sin(wens - m.kr), Math.cos(wens - m.kr)); m.kr += klem(dr * (1 - Math.exp(-dt * 6)), -5 * dt, 5 * dt); H.ry = m.kr;
    staat(m, t); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= st; if (gaat > 0) stapt(m, m.weg / m.s, (m.kind ? 1.34 : 1.14) * m.gang.pas, gaat, 1); else if (Math.abs(dr) > .25) stapt(m, t * .5, .4, .5, .4);
    const T = V.fase === 'post' ? R.T : -1, brief_ = m.eerste && !m.dingWeg, reikt = T < 0 || !m.eerste ? 0 : demp(T, .5, 1.45, 2.2, 2.9), blij = T < 0 ? 0 : demp(T, 2.7, 3.1, 4, 4.5); rustArmen(m, t, [brief_ || reikt ? 0 : st, st]);
    if (brief_) { m.briefKip = -.35 * (1 - reikt); reik(0, -.06, 1.12, .29, 1); grijp(1, .05, 1.09, .27, st * (1 - reikt) * demp(t % 8, 1, 1.6, 5, 5.8)); H.hx += .2 * st * (1 - reikt) * demp(t % 8, 1, 1.6, 5, 5.8); }
    if (reikt) { plek(0, 1.18, .34); lokReik(m, 0, postW.x, postW.y, postW.z, reikt); if (m.kind) { H.hoog = .05 * reikt; H.hx -= .22 * reikt; } else H.hx += .1 * reikt; }
    if (blij) { if (m.kind) { for (const q of [0, 1]) grijp(q, (q ? 1 : -1) * .3, 1.68 + .05 * Math.sin(t * 9), .1, blij); if (!rustig) H.y += Math.abs(Math.sin(t * 7)) * .08 * blij; } else if (m.eerste) wuif(m, t, 1, blij); else klapt(m, t, blij, 8); lacht(t, m, blij); }
    const maat = V.leden.find(q => q !== m); if (maat?.px !== undefined && !m.eerste && T >= 0) blik(m, maat.px, 1.2 * maat.s + .2, maat.pz, st * (1 - blij * .5), .2);
  }
  if (groet) { blik(m, camera.position.x, camera.position.y, camera.position.z, groet, .6); wuif(m, t, 1, groet); }
}

/* ---- Stralen van de ster ---- */
const bord_ = (vert, frag, u, orde) => { const g = new THREE.PlaneGeometry(2, 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTijd, uK: { value: 0 }, uM: { value: 1 }, ...u }, vertexShader: `varying vec2 vP; uniform float uM; void main(){ vP=position.xy; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); ${vert} gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec2 vP; uniform float uTijd,uK; ${frag}` })); m.frustumCulled = false; m.renderOrder = orde; m.visible = false; scene.add(m); return m; };
const sterStraal = bord_('p.xy+=position.xy*uM; p.z+=.6;', `void main(){ float r=length(vP); if(r>1.) discard; float a=atan(vP.y,vP.x), s=.5+.3*sin(a*7.+uTijd*.13)+.2*sin(a*11.-uTijd*.19); float k=(exp(-r*r*26.)*.6+exp(-r*4.2)*(.16+.5*s*s))*smoothstep(1.,.45,r)*uK; gl_FragColor=vec4(vec3(1.,.8,.42)*k,1.);\n#include <colorspace_fragment>\n gl_FragColor.rgb*=smoothstep(0.,.05,k); }`, {}, 5); sterStraal.material.blending = THREE.AdditiveBlending;
const lampA = puntLichten[4], lampB = puntLichten[3]; for (const l of [lampA, lampB]) l.userData.thuis = l.position.clone();
// wie door het beeld zou lopen, is er tijdens een verhaal even niet: wandelaars, de fotograaf en wie bij de sneeuwman staat
const SMAN = { weg: 0, wweg: 0, extra: [], elf: null, basis: mensen.filter(m => m.soort === 'poseert' || m.tel === 'kinderen' || m.tel === 'podium' || m.soort === 'loopt' && Math.max(m.z1, m.z2) > 11) };

function filmPlaats(n) { // rond de boom (verhaal 2) en rond de sneeuwman (verhaal 3) is het plein voor de spelers alleen
  for (const m of SMAN.extra) m.schuil = 0; const [x, z, r] = n === 1 || n === 3 ? [0, 6, 9.5] : n === 4 ? [4, 31, 15] : [6.2, 17.6, 8.5]; SMAN.extra = n ? mensen.filter(m => !m.groep && !SMAN.basis.includes(m) && (Math.hypot(m.px - x, m.pz - z) < r || m.soort === 'kuiert' || n === 2 && (m.soort === 'ouder' || m.soort === 'rijdt'))) : []; SMAN.elf = n ? e => Math.hypot(e.x - x, e.z - z) < r : null;
}

/* ---- Regie: licht, ster, sneeuwman en camera volgen de zinnen ---- */
function zetKlokK(dt) {
  const K = kman; if (K.klok !== null) { K.t = K.klok; return true; }
  if (voor.nr !== K.nr) { stopKman(true); return false; } // een andere stem of klank heeft het overgenomen
  if (!K.film && voor.naam === K.stem) { const e = voor.el; if (!e.paused) { K.wacht = 0; K.t = klokNa(K.t, dt, e.currentTime); } else if (!document.hidden && !e.ended && (K.wacht += dt) > 4) { K.nr = ++voor.nr; voor.naam = null; hervat(); } } // valt het geluid weg, dan gaat het verhaal in stilte verder
  else if (!document.hidden) K.t += dt; return true;
}
function startKman(soort, stem, film) {
  if (kshow.aan || kshow.straks) stopShow(); if (kman.soort) stopKman(true); sluitKeuze(); melding.classList.add('weg'); wolk.tot = 0; wolk.straks = null; controls.autoRotate = false; $('hint').hidden = true;
  if (slee.t >= 0 && soort === 'verhaal') sleeThuis(); // is hij nog onderweg, dan is hij thuis bij de beeldwissel naar het verhaal. Voor een foto of brief regelt zetWaar dat
  keer.uit = null; paar.zit = soort === 'verhaal' ? 'beide' : 'geen'; paar.actie = soort; paar.t0 = uTijd.value; const S = STEM[stem]; Object.assign(kman, { soort, stem, t: 0, pt: 0, zin: -1, merk: S.merk, duur: S.duur, wacht: 0, klok: null, film: !!(film || S.stil), vast: null, keus: {}, tik: {} });
  if (kman.film) stopVoor(); else spreek(stem); kman.nr = voor.nr; document.body.classList.add('kman');
}
const verWeg = () => camera.position.distanceTo(standpunt('kerstman')[1]) > 12; // eindigt een verhaal op een andere plek, dan dooft het beeld even uit: anders vliegt de camera in een flits dwars door de huizen
function stopKman(stil_) { // rustig terug naar het gewone dorp, op elk moment
  const K = kman; if (!K.soort) return; const was = K.soort; K.soort = null; K.klok = null; document.body.classList.remove('kman', 'verhaal'); regel.hidden = true; tel.hidden = true; tel.textContent = ''; wolk.tot = 0;
  if (paar.actie === was) paar.actie = 'rust'; if (voor.naam === K.stem && voor.nr === K.nr) { stopVoor(); if (!stil_) hervat(); }
  for (const m of publiek.lijst) if (stil_ || was !== 'verhaal') m.komt = false; if (was === 'verhaal') { film.stop(); film_lampen.aan = false; vlokken.visible = true; bord.verhaal = false; paar.naambord.visible = true; paar.bus.leeg.value = 0; K.fov = 0; if (K.sfeer && sfeerNaam === K.fs) kiesSfeer(K.sfeer, K.fs === 'dag'); zetFilmUi(); if (K.mistig) { K.mistig = false; pasSfeerToe(); } } K.sfeer = null; if (stil_ || was !== 'verhaal') paar.zit = null;
  titel.hidden = true; if (zicht === 'kman') { const ver = was === 'verhaal' && verWeg(); if (ver) startOvergang(() => {}, true); gaNaar('kerstman', ver); if (!stil_) toonMenu(was === 'verhaal', was); }
}
const eenmaal = (naam, als, fn) => { if (als && !kman.tik[naam]) { kman.tik[naam] = 1; fn(); } };
/* ---- Eerst de regie, dan pas de mensen: zo klopt elk beeld meteen na een montage ---- */
function zetFilmUi() { // tijdens het verhaal is er enkel beeld en tekst; wie het scherm aanraakt, krijgt de knoppen vier seconden terug
  const aan = kman.soort === 'verhaal' && performance.now() - kc.tik > 4000; if (aan !== kc.film) { kc.film = aan; document.body.classList.toggle('film', aan); }
}
function kmanVroeg(dt) {
  const K = kman; if (K.soort && kshow.aan) stopKman(true); if (!K.soort || !zetKlokK(dt)) return; K.pt += dt; if (K.soort !== 'verhaal') return;
  film.zet(K.t, dt); const F = film.F; bord.verhaal = true; vlokken.visible = !F.binnen; { const heel = !!F.shot.cam.totaal; paar.naambord.visible = heel; paar.bus.leeg.value = heel ? 0 : 1; } if (F.sfeer !== K.fs) { K.fs = F.sfeer; kiesSfeer(F.sfeer, true); zetSfeer(.05); } if (F.storm > .02) { extra.storm = Math.max(extra.storm, F.storm * 1.1); uSneeuw.value = Math.max(uSneeuw.value, .55 + .45 * glad(0, .5, F.storm)); } else if (F.nieuw && sneeuwStand < 2) extra.storm = 0;
}
function zetVerhaal(dt, t) {
  const K = kman, V = VERTEL[K.verhaal], T = TEKSTEN[K.verhaal], n = T.length; let z = -1; while (z + 1 < n && V.zinnen[z + 1].delen[0][0] <= K.t + .05) z++;
  const intro = V.zinnen[0].delen[0][0]; regel.hidden = K.t < intro - .25; zetFilmUi();
  if (z !== K.zin && z >= 0) { K.zin = z; const [wie, zin] = T[z]; $('t-regel').setAttribute('aria-live', voor.naam === K.stem ? 'off' : 'polite'); $('t-wie').textContent = NAMEN[wie]; regel.dataset.wie = wie; $('t-tekst').textContent = zin; }
  if (!titel.hidden) { if (K.t > intro - .5) titel.classList.add('uit'); if (K.t > intro + .4) titel.hidden = true; }
  for (const m of publiek.lijst) m.komt = true; if (K.t > K.duur + .8) { if (!verWeg()) stopKman(); else if (overgang.t < 0) { const nr = K.nr; startOvergang(() => { if (kman.soort === 'verhaal' && kman.nr === nr) stopKman(); }); } }
}
function zetKman(dt) {
  const K = kman, t = uTijd.value; if (K.soort) ({ verhaal: zetVerhaal, foto: zetFoto, brief: zetBrief })[K.soort](dt, t); const F = film.F, echt = K.soort === 'verhaal';
  zetKeer(t); if (!K.soort && !verhaalLijst() && publiek.lijst[0].komt) { for (const m of publiek.lijst) m.komt = false; paar.zit = null; } // zolang de lijst met verhalen open staat, blijft iedereen zitten
  const actief = echt ? 2 : publiek.lijst.some(m => m.groep === 1 && (m.komt || m.d > .03)) ? 1 : 0; toonPubliek(actief); monden.visible = actief > 0;
  kussens.visible = actief > 0; if (actief) { ZITTERS.forEach((m, i) => kussens.setMatrixAt(i, rEm.compose(vH.set(m.x, m.op_ ? PODIUM.y : .03, m.z), tQ.setFromAxisAngle(OP, i * .7), sH.setScalar(Math.max(.001, glad(0, .8, m.d)))))); kussens.instanceMatrix.needsUpdate = true; }
  zetPost(dt, t);
  if (K.soort && zicht === 'kman') { if (!kc.sleep && (kc.rust += dt) > 5) { const v = Math.exp(-dt * 1.1); kc.a *= v; kc.h *= v; kc.z = 1 + (kc.z - 1) * v; } zetKcam(dt); }
  // licht en decor
  if (kshow.m > 0 && K.vuil) K.m = 0; else if (kshow.m <= 0) K.m = echt ? 1 : klem(K.m - dt / 1.5, 0, 1);
  { const w = echt ? 1 : 0; if (w || SMAN.wweg) { SMAN.wweg = w || klem(SMAN.wweg - dt / .4, 0, 1); for (const m of SMAN.basis) m.schuil = SMAN.wweg; for (const m of SMAN.extra) m.schuil = SMAN.wweg; if (!w) SMAN.elf = null; } SMAN.weg = SMAN.wweg; }
  if (!K.m) { if (K.vuil) herstelKman(); return; } K.vuil = true; const m = glad(0, 1, K.m), L = F.lamp; if (echt) { K.L = { podium: F.podium, rest: F.rest, R: F.R, rand: F.rand, hart: F.hart, donker: F.donker, belicht: F.belicht, straal: F.straal || 0, I: L.I, k: L.k, p: L.p }; } const Q = K.L; if (!Q) return;
  uT1.value.set(-m, Q.rest, Q.R, Q.podium ? Q.rand : -Q.rand - .001); uT2.value.set(0, Q.hart.x, Q.hart.y, Q.hart.z);
  if (K.mistig && echt && F.mist < .01) { K.mistig = false; pasSfeerToe(); } // de mist is weg: eerst de lucht herstellen, dan pas het licht van het verhaal, anders flitst er een beeld
  const fakkel = 1 + .1 * Math.sin(t * 9.1) + .07 * Math.sin(t * 14.7 + 1) + .05 * Math.sin(t * 5.3), dk = m * Q.donker, dorpL = klem(Math.max(Q.rest, glad(6, 60, Q.R)), 0, 1);
  renderer.toneMappingExposure = sfeer.belicht * meng(1, Q.belicht * (1 - .2 * Q.donker), m); gloedMat.color.set('#ff9a45').multiplyScalar(sfeer.gloed * (1 - .45 * m)); hemi.intensity = sfeer.hi * 1.6 * (1 - .4 * dk); zon.intensity = sfeer.zi * 1.5 * (1 - .5 * dk);
  puntLichten.forEach((l, i) => { const I = l.userData.i * sfeer.punt; if (l === lampA || l === lampB) return; l.intensity = I * meng(1, i === 5 ? .5 + .08 * fakkel : dorpL, m); });
  const lamp_ = (l, p, k, I) => { if (m < .5) { l.position.copy(l.userData.thuis); l.intensity = l.userData.i * sfeer.punt * (1 - 2 * m); l.color.copy(l.userData.k || l.color); } else { l.visible = true; l.userData.k ||= l.color.clone(); l.position.copy(p); l.color.set(k); l.intensity = I * (2 * m - 1); } };
  uHaard.value = m * (.42 + .4 * sfeer.ster) * (.9 + .1 * fakkel); lamp_(lampA, haardP, '#ff8a3c', 13 * fakkel); lamp_(lampB, Q.p, Q.k, Q.I);
  paar.vuurgloed.material.uniforms.uMaat.value *= 1 + .55 * m; for (const o of paar.vuur) o.scale.multiplyScalar(1 + .22 * m);
  sterStraal.visible = Q.straal > .01 && echt; sterStraal.position.copy(film.Fo.p); sterStraal.material.uniforms.uK.value = Q.straal * m * (rustig ? 1 : .94 + .06 * Math.sin(t * 2.3)); sterStraal.material.uniforms.uM.value = 2.4 + 7 * glad(0, 1, Q.straal);
  if (echt) for (const [p, w, h] of [[paar.man, 'M', 1], [paar.vrouw, 'V', .95]]) { const o = film.mondVan(w); p.mond.scale.set(1 + (h === 1 ? .06 * o : 0), (h === 1 ? .1 : .06) + o * h, 1); if (p.baard) p.baard.position.y = -o * .021; else p.lip.position.y = -o * .0195; }
}
const haardP = L2W(0, .35, 1.45);
function filmNa() { // mist en kleur van de lucht, na de camera
  const K = kman, F = film.F, x = K.soort === 'verhaal' ? klem(F.mist, 0, 1) : 0; if (K.mistig) { bergen[0].color.copy(sfeer.horizon).lerp(sfeer.midden, .62); bergen[1].color.copy(sfeer.horizon).lerp(sfeer.midden, .45).lerp(sfeer.boven, .22); } if (x < .01) { if (K.mistig) { K.mistig = false; pasSfeerToe(); } return; } K.mistig = true; const af = camera.position.distanceTo(controls.target), c = F.mistKleur;
  for (const k of ['boven', 'midden', 'horizon']) hemel[k].value.copy(sfeer[k]).lerp(c, glad(0, .8, x)); scene.fog.color.copy(sfeer.horizon).lerp(sfeer.midden, .35).lerp(c, glad(0, .5, x)); scene.fog.near = af * meng(1, .75, x) + meng(22, 0, glad(0, .6, x)); scene.fog.far = af + meng(190, 7, Math.pow(x, .45)); bergen.forEach(b => b.color.lerp(c, glad(0, .3, x))); sterMat.opacity = sfeer.ster * (1 - glad(0, .4, x)); maanMat.opacity = sfeer.maan * (1 - glad(0, .4, x)); hemel.uPool.value *= x > 0 ? 0 : 1;
}
function herstelKman() {
  kman.vuil = false; uHaard.value = 0; uT1.value.set(0, 0, 0, 0); uT2.value.set(0, 0, 0, 0); for (const l of [lampA, lampB]) { l.position.copy(l.userData.thuis); if (l.userData.k) l.color.copy(l.userData.k); } sterStraal.visible = false; pasSfeerToe();
}

/* ---- Camera: past het beeld altijd in het vrije stuk van het scherm, tussen titel, knoppen en tekst ---- */
const kc = { P: new V3(), D: new V3(), vP: new V3(), vD: new V3(), qP: new V3(), qD: new V3(), a: 0, h: 0, z: 1, sleep: false, rust: 9, tik: -1e9, film: false, vak: [], maat: '', onder: 0 }, kpool = Array.from({ length: 24 }, () => new V3()), kF = new V3(), kRe = new V3(), kU = new V3(), kMid = new V3(); let kn = 0;
const pt = (x, y, z) => kpool[kn++ % 24].set(x, y, z), ptP = (x, y, z) => podiumPunt(x, y, z, kpool[kn++ % 24]);
function meetKman() { // vrije vlakken in schermpunten, gemeten met de langste zin
  const w = scherm.w, h = scherm.h, k = $('knoppen').getBoundingClientRect(), kop = document.querySelector('header').getBoundingClientRect(); let onder = document.querySelector('nav').getBoundingClientRect().top - 10;
  if (kman.soort === 'verhaal') { // het hele scherm is beeld, enkel de tekst onderaan blijft vrij
    const e = $('t-tekst'), oud = e.textContent, dicht = regel.hidden; regel.hidden = false; e.textContent = TEKSTEN[kman.verhaal].reduce((a, b) => b[1].length > a.length ? b[1] : a, ''); const nr_ = document.querySelector('nav').getBoundingClientRect(), hoog = regel.offsetHeight; e.textContent = oud; regel.hidden = dicht; kc.vak = [[w * .035, h * .045, w * .965, Math.max(h * .5, h - Math.max(10, h - nr_.bottom) - hoog - 8)]]; kc.maat = [w, h].join(); return;
  }
  const boven_ = kman.soort === 'brief' ? 84 : 0, v = [[8, Math.max(scherm.kop, k.bottom + 8), w - 8, onder], [8, scherm.kop, k.left - 8, onder], [kop.right + 14, 10, k.left - 8, onder]].map(([a, b, c, d]) => [a, b + boven_, c, d]); // onder de knoppen, naast de knoppen, naast de titel
  kc.vak = v.filter(q => q[3] - q[1] > 70 && q[2] - q[0] > 120); if (!kc.vak.length) kc.vak = [[8, 60, k.left - 8, Math.max(140, onder)]]; kc.maat = [w, h].join(); kman.keus = {};
}
function kader(ps, vakken, w, h, fov, aspect, yaw, hoog, ruim, uitP, uitD, keus) { // zo dicht mogelijk bij, met alle punten binnen het vlak
  const cp = Math.cos(hoog), ty = Math.tan(fov * Math.PI / 360), tx = ty * aspect; kF.set(-Math.sin(yaw) * cp, -Math.sin(hoog), -Math.cos(yaw) * cp); kRe.set(Math.cos(yaw), 0, -Math.sin(yaw)); kU.crossVectors(kRe, kF); let best = null, bi = 0;
  vakken.forEach((v, i) => {
    if (keus !== undefined && keus !== i) return; const l = v[0] / w * 2 - 1, r = v[2] / w * 2 - 1, t = 1 - v[1] / h * 2, b = 1 - v[3] / h * 2; let Ar = -1e9, Al = 1e9, At = -1e9, Ab = 1e9;
    for (const p of ps) { const x = p.dot(kRe), y = p.dot(kU), z = p.dot(kF); Ar = Math.max(Ar, x - r * tx * z); Al = Math.min(Al, x - l * tx * z); At = Math.max(At, y - t * ty * z); Ab = Math.min(Ab, y - b * ty * z); }
    const cz = Math.min((Al - Ar) / ((r - l) * tx), (Ab - At) / ((t - b) * ty)); if (!best || cz > best.z) { best = { z: cz, x: (Ar + r * tx * cz + Al + l * tx * cz) / 2, y: (At + t * ty * cz + Ab + b * ty * cz) / 2 }; bi = i; }
  });
  uitP.set(0, 0, 0).addScaledVector(kRe, best.x).addScaledVector(kU, best.y).addScaledVector(kF, best.z); kMid.set(0, 0, 0); for (const p of ps) kMid.addScaledVector(p, 1 / ps.length); uitP.sub(kMid).multiplyScalar(ruim).add(kMid); uitD.copy(uitP).addScaledVector(kF, kMid.sub(uitP).dot(kF)); return bi;
}
/* ---- De film: zie src/verhalen.js ---- */
const film = maakFilm({ THREE, V3, Bouw, mergeGeometries, plat, HART, scene, camera, kudde, vastMat, popMat, schaduwMat: sleeSchaduw.material, meng, glad, klem, demp, TAU, hoogte: hoogte0, PODIUM, L2W, ster, sneeuwman, paar, cast: publiek.lijst.filter(m => m.groep === 2), publiek, schiet, pak, willekeur, toeval, rustig, kader, lampjes, raamLijst, draaimolen, uTijd, ruis1, H, HAND, houding: { grijp, reik, blik, wuif }, smal: () => camera.aspect < 1, maat: () => [scherm.w, scherm.h], hinder: () => { if (!hinder) kaartHinder(); return hinder.filter(o => !o.kermis); }, trein, SPOOR, station, slee, strik, groen, sleeRichting: () => sleeRichting, neusMan: [0, .13, .2] });
function stelPunten(breed = .5) { const l = []; for (const i of [0, 1]) for (const q of [-1, 1]) { const x = (i ? .64 : -.64) + q * breed; l.push(ptP(x, .5, .1), ptP(x, 2.75, .1)); } return l; }
function beeldVan() { // foto en brief: naam, punten, richting, hoogte en ruimte
  kn = 0; const K = kman; if (K.soort === 'foto') return ['foto', stelPunten(.85), [.2, .32, .1][K.foto % 3], .19, 1.08 - .06 * glad(0, 4, K.t)];
  const U = paar.bus.BUS, bus = (x, y, z = 0) => ptP(U.x + x * Math.cos(U.ry) + z * Math.sin(U.ry), y, U.z - x * Math.sin(U.ry) + z * Math.cos(U.ry));
  // zoals in een film: eerst de brievenbus van dichtbij, dan een beeldwissel naar de kerstman die leest, en bij zijn antwoord komt de kerstvrouw mee in beeld
  if (!K.tik.wissel) return ['bus', [bus(-.9, .3, .3), bus(.9, .3, .3), bus(-.95, 2.95, .1), bus(.95, 2.95, .1)].map((p, i) => camera.aspect > 1 ? bus(i % 2 ? .75 : -.75, i > 1 ? 2.2 : .55, .3) : p), U.ry - .22 + .08 * glad(0, 2.6, K.t), .12, 1.04 - .05 * glad(0, 2.6, K.t)];
  if (na(3) < -.25) { const l = []; for (const q of [-.62, .62]) l.push(ptP(-.64 + q, .85, .2), ptP(-.64 + q, 2.62, .2)); return ['lezen', l, .3, .08, 1.08 - .06 * glad(2.5, 9, K.t)]; }
  return ['brief', stelPunten(.55), .2, .14, 1.05];
}
function zetKcam(dt, direct) {
  if (kc.maat !== [scherm.w, scherm.h].join()) meetKman();
  if (kman.soort === 'verhaal') { const C = film.beeld(kc.vak[0], scherm.w, scherm.h); if (film.F.nieuw) kc.a = kc.h = 0; kc.P.copy(C.p); kc.D.copy(C.d); kman.fov = C.fov; kman.beeld = film.F.shot.naam; if (camera.fov !== C.fov) { camera.fov = C.fov; camera.updateProjectionMatrix(); uSchaal.value = scherm.h * pr / (2 * Math.tan(C.fov * Math.PI / 360)); } return; }
  const [naam, l, yaw, hoog, ruim] = beeldVan(), P = kD, D = kE, i = kader(l, kc.vak, scherm.w, scherm.h, basisHoek, camera.aspect, yaw, hoog, ruim, P, D, kman.keus[naam]); kman.keus[naam] = i; kman.beeld = naam;
  if (direct || rustig) { kc.P.copy(P); kc.D.copy(D); kc.qP.copy(P); kc.qD.copy(D); kc.vP.set(0, 0, 0); kc.vD.set(0, 0, 0); return; }
  const w = 2.1, n = Math.max(1, Math.ceil(dt * 30)), h = dt / n; for (let j = 0; j < n; j++) { const f = 1 - Math.exp(-h * 1.7); kc.qP.lerp(P, f); kc.qD.lerp(D, f); for (const [x, v, doel] of [[kc.P, kc.vP, kc.qP], [kc.D, kc.vD, kc.qD]]) { v.x += ((doel.x - x.x) * w * w - 2 * w * v.x) * h; v.y += ((doel.y - x.y) * w * w - 2 * w * v.y) * h; v.z += ((doel.z - x.z) * w * w - 2 * w * v.z) * h; x.addScaledVector(v, h); } } // trage, gedempte beweging
}
const kbP = new V3(), kbD = new V3();
function kmanBeeld() { // met je vinger draai je rond, na enkele seconden glijdt het beeld zacht terug
  kbD.copy(kc.D); kbP.copy(kc.P).sub(kc.D); const r = kbP.length(), h0 = Math.asin(klem(kbP.y / r, -1, 1)), a0 = Math.atan2(kbP.x, kbP.z), a = a0 + kc.a, h = kc.h ? klem(h0 + kc.h, Math.min(h0, .02), 1.1) : h0, R = r * kc.z; kbP.set(Math.sin(a) * Math.cos(h) * R, Math.sin(h) * R, Math.cos(a) * Math.cos(h) * R).add(kbD); return [kbD.clone(), kbP.clone()];
}
{ // vinger, muis, wiel en toetsen tijdens een verhaal
  const op = new Map(); let knijpK = 0; const mee = e => zicht === 'kman' && kman.soort && e.target === doek;
  addEventListener('pointerdown', e => { if (!mee(e)) return; e.stopPropagation(); kc.sleep = true; kc.tik = performance.now(); op.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); knijpK = 0; }, true);
  addEventListener('pointermove', e => { const p = op.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, m = Math.min(scherm.w, scherm.h, 700); p.x = e.clientX; p.y = e.clientY; kc.rust = 0; if (op.size > 1) { const [a, b] = [...op.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (knijpK) kc.z = klem(kc.z * knijpK / l, .5, 1.5); knijpK = l; return; } kc.a = klem(kc.a - dx / m * 1.7, -1.05, .95); kc.h = klem(kc.h + dy / m * 1.1, -.12, .7); });
  for (const s of ['pointerup', 'pointercancel']) addEventListener(s, e => { if (op.delete(e.pointerId)) { knijpK = 0; kc.sleep = op.size > 0; } });
  addEventListener('click', e => { if (!mee(e)) return; e.stopPropagation(); }, true); // tijdens een filmpje of verhaal doet een tik op het beeld niets
  addEventListener('wheel', e => { if (!mee(e)) return; e.preventDefault(); e.stopPropagation(); kc.rust = 0; kc.z = klem(kc.z * Math.exp(klem(e.deltaY, -120, 120) * .0012), .5, 1.5); }, { capture: true, passive: false });
  addEventListener('keydown', e => { if (e.key === 'Tab') kc.tik = performance.now(); if (!kman.soort || zicht !== 'kman' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') { stopKman(); return; } const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); e.stopImmediatePropagation(); kc.rust = 0; kc.a = klem(kc.a + d[0] * .09, -1.05, .95); kc.h = klem(kc.h + d[1] * .06, -.12, .7); }, true);
  // elke andere knop sluit rustig af. Tijdstip, sneeuw en bewegen mogen gerust tijdens het verhaal
  addEventListener('click', e => { const b = e.target.closest?.('#knoppen button,nav button,#keuze button'); if (!b) return; if (b.id === 'k-kerstman') haalAlles(); if (kman.soort && !['k-sfeer', 'k-sneeuw', 'k-wijze'].includes(b.id)) stopKman(true); }, true);
}
$('v-stop').onclick = () => stopKman();

/* ---- Houding van het paar ---- */
const WIJZEN = [['welkom', 'riem'], ['breed', 'welkom'], ['buik', 'welkom'], ['hart', 'riem'], ['welkom', 'breed']], ZITWIJZEN = [['welkom', 'leun'], ['leun', 'welkom'], ['breed', 'leun'], ['leun', 'baard'], ['welkom', 'breed']], FOTOPOSE = [[['lens', 'riem'], ['samen', 'lens']], [['lens', 'duim'], ['heup', 'lens']], [['lens', 'heup'], ['hart', 'lens']]] /* altijd allebei wuivend, de andere hand wisselt */, kHoud = { R: null, L: null, blik: null, duur: .8 }, kKijk = new V3();
function kmanHouding(man, p, ander, w, t) {
  const K = kman, h = kHoud; h.R = h.L = h.blik = null; h.duur = man ? .95 : .8; const fase = p.zetel?.fase || 'staat', zit = fase === 'zit', vrij = zit || fase === 'staat', laatste = K.merk.length;
  if (K.soort === 'verhaal') {
    if (!vrij) return h; const F = film.F, z = film.zinNu(), s = film.spreker(), wie = man ? 'M' : 'V', dichtbij_ = F.podium && F.cam.fov < 45, blok = Math.floor(K.t / 2.1), r = toeval(blok * 5 + (man ? 1 : 8)), g = film.houding(wie), zegt = s === wie; w.volg = .42; h.duur = .62;
    if (g) { [h.R, h.L] = g; if (g[3]) w.bx = g[3]; } else if (man) [h.R, h.L] = zegt ? ZITWIJZEN[(z * 2 + VERTEL[K.verhaal].zinnen[z - 1].delen.filter(q => q[0] <= K.t).length) % 5] : ['buik', 'leun']; else [h.R, h.L] = zegt ? z % 2 ? ['welkom', 'schoot'] : ['hart', 'schoot'] : ['brei', 'brei']; // zij breit verder zolang hij vertelt
    const doel = g?.[2] || (zegt ? r < .3 && dichtbij_ ? 'lens' : 'kids' : s === (man ? 'V' : 'M') ? r < .75 ? 'ander' : 'kids' : s === 'KIND' ? 'kind' : s === 'KINDEREN' ? 'kids' : r > .6 && !man ? 'brei' : 'kids');
    h.blik = doel === 'lens' ? kKijk.copy(camera.position) : doel === 'ander' ? ander.kop.getWorldPosition(kKijk) : doel === 'kind' && F.kind >= 0 ? kKijk.set(publiek.lijst[F.kind].px, publiek.lijst[F.kind].py + 1, publiek.lijst[F.kind].pz) : doel === 'hemel' ? kKijk.set(-6, 22, -8) : doel === 'brei' ? kKijk.set(0, .62, .5).applyMatrix4(p.bekken.matrixWorld) : ptKijk((toeval(blok) - .5) * 2.2, .8, 1.1 + toeval(blok + 3) * 2.4);
  } else if (K.soort === 'foto') {
    if (fase !== 'staat' && (fase !== 'terug' || p.zetel.t < .5)) return h; [h.R, h.L] = FOTOPOSE[K.foto % 3][man ? 0 : 1]; h.blik = kKijk.copy(K.lens || camera.position); w.volg = .62; w.hz = (man ? -1 : 1) * .07; w.bz = (man ? -1 : 1) * .03; w.x = (man ? 1 : -1) * .05; w.rz = 0; if (K.foto % 3 === 2 && man) w.bx = -.05;
  } else if (K.soort === 'brief') {
    if (!vrij && (fase !== 'terug' || p.zetel.t < .5)) return h; const heeft = post.bij === (man ? 1 : 2) && post.s > .3; w.volg = .4;
    if (!K.tik.wissel) { h.blik = post.vliegt ? kKijk.copy(post.env.position) : ptKijk(paar.bus.BUS.x, 1.1, paar.bus.BUS.z); [h.R, h.L] = man ? ['buik', 'buik'] : na(1) > 1.3 ? ['welkom', 'samen'] : ['samen', 'samen']; }
    else if (heeft) { h.R = h.L = 'hand'; h.duur = .5; h.blik = na(3) < 0 || !man && na(4) < .5 ? kKijk.copy(post.brief.position) : man ? kKijk.copy(camera.position) : na(4) > 1.4 ? kKijk.copy(camera.position) : ander.kop.getWorldPosition(kKijk); if (na(3) < 0) w.hx = (w.hx || 0) + .05 * Math.max(0, Math.sin(t * 3.4)) * glad(.6, 1.4, na(2)); }
    else { [h.R, h.L] = man ? ['hart', 'riem'] : ['samen', 'samen']; h.blik = ander.kop.getWorldPosition(kKijk); }
  }
  return h;
}
const ptKijk = (x, y, z) => podiumPunt(x, y, z, kKijk);
/* ---- Op de foto ---- */
const kFoto = document.createElement('canvas'), kFCam = new THREE.PerspectiveCamera(30, 1, .5, 900); let kaartBlob = null; kFoto.width = 1080; kFoto.height = 1120;
function fotoKader() { kn = 0; const l = stelPunten(.84); for (const p of l) p.y = p.y < 1 ? .45 : 2.6; const D = new V3(); kader(l, [[40, 250, 1040, 1090]], 1080, 1120, 30, 1080 / 1120, [.2, .32, .1][kman.foto % 3], .2, 1, kFCam.position, D); kFCam.fov = 30; kFCam.aspect = 1080 / 1120; kFCam.lookAt(D); kFCam.updateProjectionMatrix(); kFCam.updateMatrixWorld(); return kFCam.position.distanceTo(D); }
function zetFoto(dt, t) {
  const K = kman; (K.lens ||= new V3()); fotoKader(); K.wuif = (na(5) - .85) * 6.2; // op het moment van de foto staat de hand mooi open, midden in de zwaai
  K.lens.copy(kFCam.position).lerp(camera.position, .5);
  const c = na(2) < 0 ? '' : na(3) < 0 ? '3' : na(4) < 0 ? '2' : na(5) < 0 ? '1' : ''; if (tel.textContent !== c) { tel.textContent = c; tel.hidden = !c; if (c) { tel.classList.remove('nieuw'); void tel.offsetWidth; tel.classList.add('nieuw'); } }
  if (na(5) > .3) for (const [p, s] of [[paar.man, .5], [paar.vrouw, .42]]) { const o = s * glad(.3, .6, na(5)); p.mond.scale.y = Math.max(p.mond.scale.y, o); if (p.baard) p.baard.position.y = Math.min(p.baard.position.y, -o * .021); else p.lip.position.y = Math.min(p.lip.position.y, -o * .0195); } // een brede lach
  eenmaal('klik', na(5) > .85, () => { maakFoto(); if (!rustig) { const f = $('flits'); f.hidden = false; f.classList.remove('aan'); void f.offsetWidth; f.classList.add('aan'); clearTimeout(f.weg); f.weg = setTimeout(() => { f.hidden = true; }, 900); } });
  eenmaal('kaart', na(6) > .1, () => { if (!$('f-naam').value.trim()) $('f-naam').value = kman.naam; tekenKaart(); vraagBewaar(); $('groot').hidden = true; opent(kaartje); $('t-kaartje').focus({ preventScroll: true }); });
  if (K.t > K.duur + .6) K.t = Math.min(K.t, K.duur + 60); // ze blijven poseren tot de kaart dicht is
}
function maakFoto() { // een helder beeld zonder knoppen, getekend en gelezen in dezelfde taak
  const ver = fotoKader(), nr = scene.fog.near, fr = scene.fog.far, sl = lucht.position.clone(), g = kFoto.getContext('2d'); for (const p of [paar.man, paar.vrouw]) p.lid.rotation.x = 0;
  scene.fog.near = ver + 22; scene.fog.far = ver + 190; lucht.position.copy(kFCam.position); renderer.setPixelRatio(1); renderer.setSize(1080, 1120, false); uSchaal.value = 1120 / (2 * Math.tan(15 * Math.PI / 180));
  pakIn(kFCam); renderer.render(scene, kFCam); g.drawImage(doek, 0, 0, 1080, 1120); scene.fog.near = nr; scene.fog.far = fr; lucht.position.copy(sl); vorigFormaat = ''; meet(); teken();
}
function pasTekst(g, tekst, maat, font, breed) { let m = maat; do { g.font = font(m); if (g.measureText(tekst).width <= breed) break; m -= 2; } while (m > 14); return m; }
function tekenKaart() {
  const g = $('kaartbeeld').getContext('2d'), naam = $('f-naam').value.replace(/\s+/g, ' ').trim(), { jaar, stempel } = periode(), GG = m => `600 ${m}px "Grenze Gotisch", Georgia, serif`, AS = m => `700 ${m}px "Alegreya Sans", system-ui, sans-serif`; kaartBlob = null;
  g.save(); g.fillStyle = '#fffaf5'; g.fillRect(0, 0, 1200, 1500); g.save(); g.beginPath(); g.roundRect(60, 60, 1080, 1120, 30); g.clip(); g.drawImage(kFoto, 60, 60); g.restore(); g.strokeStyle = '#e0b04a'; g.lineWidth = 4; g.beginPath(); g.roundRect(50, 50, 1100, 1140, 38); g.stroke();
  g.save(); g.translate(1030, 172); g.rotate(-.16); g.fillStyle = '#7d1022d9'; g.strokeStyle = '#fff8f2'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 0, 80, 0, TAU); g.stroke(); g.fillStyle = '#fff8f2'; g.textAlign = 'center'; g.font = AS(24); g.fillText(stempel, 0, -26); g.font = AS(58); g.fillText(jaar, 0, 28); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 5 : 12; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, 50 - Math.cos(a) * r); } g.closePath(); g.fill(); g.restore(); // poststempel met het jaar
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#a51c30'; const y = 1304; pasTekst(g, 'Groeten uit Kerstdorp', 122, GG, 1060); g.fillText('Groeten uit Kerstdorp', 600, y);
  g.fillStyle = '#4a1020'; if (naam) { pasTekst(g, `van ${naam}`, 72, AS, 1060); g.fillText(`van ${naam}`, 600, 1390); } else { g.font = AS(60); g.fillText('van', 380, 1386); g.fillRect(440, 1388, 380, 3); } // nog geen naam: een lijntje om in te vullen
  g.fillStyle = '#86505a'; pasTekst(g, 'wesley-dev-tech.github.io/christmas_village', 34, AS, 1040); g.fillText('wesley-dev-tech.github.io/christmas_village', 600, 1450); g.restore();
  $('kaartbeeld').setAttribute('aria-label', `Kerstkaart met een foto van de kerstman en de kerstvrouw. Groeten uit Kerstdorp${naam ? `, van ${naam}` : ''}, ${stempel} ${jaar}`);
}
const kaartBestand = () => kaartBlob ||= new Promise((k, x) => $('kaartbeeld').toBlob(b => b ? k(new File([b], 'kerstkaart-kerstdorp.jpg', { type: 'image/jpeg' })) : x(), 'image/jpeg', .92));
const iOS_ = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, deelbaar = (() => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })(), stand_ = s => { $('f-stand').textContent = s; };
async function deelKaart(bewaar) { try { const f = await kaartBestand(); await navigator.share(bewaar ? { files: [f] } : { files: [f], title: 'Groeten uit Kerstdorp' }); stand_(''); } catch (e) { if (e?.name === 'AbortError') stand_(''); else toonGroot(); } }
// In het voorbeeld op claude.ai mag een pagina zelf niets bewaren: daar vragen we het aan claude. Lukt ook dat niet, dan staat de kaart er als een gewone afbeelding om zelf te bewaren
let kBewaar = null; const vraagBewaar = () => window.claude?.use ? kBewaar ||= Promise.resolve().then(() => window.claude.use('downloads')).catch(() => null) : null, inKader = (() => { try { return window.self !== window.top || window.origin === 'null'; } catch { return true; } })();
async function toonGroot() {
  try { const f = await kaartBestand(), G = $('groot'), I = $('grootbeeld'); I.src = await new Promise((k, x) => { const r = new FileReader(); r.onload = () => k(r.result); r.onerror = x; r.readAsDataURL(f); }); I.alt = $('kaartbeeld').getAttribute('aria-label'); $('t-groot').textContent = matchMedia('(pointer: coarse)').matches ? "Houd je vinger op de kaart en kies 'Zet in Foto's'" : 'Klik met de rechtermuisknop en bewaar de afbeelding'; stand_(''); if (!kaartje.open) return; G.hidden = false; $('f-terug').focus({ preventScroll: true }); } catch { stand_(''); }
}
const sluitGroot = () => { if ($('groot').hidden) return false; $('groot').hidden = true; $('f-bewaar').focus({ preventScroll: true }); return true; }; $('f-terug').onclick = sluitGroot;
const naamKlaar = () => { const N = $('f-naam'); if (N.value.trim()) return true; N.setAttribute('aria-invalid', 'true'); stand_('Vul eerst je naam in'); N.focus(); return false; };
$('f-deel').hidden = !deelbaar; $('f-deel').onclick = () => { if (naamKlaar()) deelKaart(); };
$('f-bewaar').onclick = async () => { if (!naamKlaar()) return; const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (window.claude?.use) { const d = await Promise.race([vraagBewaar(), new Promise(k => setTimeout(k, 1500))]); if (d) try { const f = await kaartBestand(); await d.save({ filename: f.name, data: f }); stand_('Je kaart is bewaard'); return; } catch { /* niet toegestaan: dan als afbeelding */ } return toonGroot(); }
  if (inKader) return toonGroot(); // in een kader doet een download soms gewoon niets
  if (iOS_ && deelbaar && (app || !('download' in HTMLAnchorElement.prototype))) { stand_('Kies "Bewaar afbeelding"'); return deelKaart(true); } // op een iPhone als app gaat bewaren via het deelmenu
  if (!('download' in HTMLAnchorElement.prototype)) return toonGroot();
  try { const f = await kaartBestand(), u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); stand_('Je kaart is bewaard'); } catch { toonGroot(); } };
const onthoudNaam = n => { kman.naam = n.replace(/\s+/g, ' ').trim(); for (const i of ['f-naam', 'b-naam']) if (document.activeElement !== $(i)) $(i).value = kman.naam; }; // enkel zolang het dorp open staat
{ let w = 0; $('f-naam').oninput = e => { onthoudNaam(e.target.value); e.target.removeAttribute('aria-invalid'); tekenKaart(); clearTimeout(w); w = setTimeout(() => { kaartBestand().catch(() => {}); }, 400); stand_(''); }; $('f-naam').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; }
$('f-weer').onclick = () => { sluit(kaartje, true); ACTIES.foto(); };

/* ---- Vensters: bovenop alles, met Escape te sluiten en altijd in het stuk boven het toetsenbord ---- */
const past = () => { const v = window.visualViewport, d = document.documentElement.style; d.setProperty('--vt', `${Math.round(v?.offsetTop || 0)}px`); d.setProperty('--vh', `${Math.round(v?.height || innerHeight)}px`); for (const e of [kaartje, brief]) { e.classList.toggle('krap', (v?.height || innerHeight) < 470); } };
visualViewport?.addEventListener('resize', past); visualViewport?.addEventListener('scroll', past); addEventListener('resize', past);
function opent(d) { past(); if (d.open) return; if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
function sluit(d, weer) { if (!d.open) return; if (d.close) d.close(); else d.removeAttribute('open'); if (weer) return; if (d === kaartje) stopKman(); else toonMenu(false, 'brief'); }
for (const d of [kaartje, brief]) { d.addEventListener('cancel', e => { e.preventDefault(); if (d === kaartje && sluitGroot()) return; sluit(d); }); d.addEventListener('keydown', e => e.stopPropagation()); d.querySelector('[data-dicht]').onclick = () => sluit(d); } // toetsen in een venster sturen de camera niet

/* ---- Brief schrijven ---- */
const post = { env: new THREE.Group(), brief: new THREE.Group(), s: 0, bij: 0, m: 0, vliegt: false, u: 0, baan: null, van: new V3(), qv: new THREE.Quaternion(), qn: new THREE.Quaternion(), klap: 9 };
{
  const e = new Bouw(); e.geo(new RoundedBoxGeometry(.34, .215, .014, 1, .006), '#fffaf3', 0, 0, 0); for (const z of [-1, 1]) { const v = new THREE.Shape(); v.moveTo(-.165, .1); v.lineTo(.165, .1); v.lineTo(0, -.03); e.geo(new THREE.ShapeGeometry(v), '#a51c30', 0, 0, .0085, z < 0 ? { ry: Math.PI, schaal: [1, 1, -1] } : {}); if (z > 0) plat(e, HART(.03), .006, '#f0b73c', 0, -.025, .009); } e.klaar(post.env, false, popMat);
  const b = new Bouw(); b.geo(new RoundedBoxGeometry(.33, .43, .008, 1, .003), '#fffaf3', 0, 0, 0); for (const z of [-1, 1]) for (const [w, h, x, y] of [[.31, .012, 0, .2], [.31, .012, 0, -.2], [.012, .41, -.15, 0], [.012, .41, .15, 0]]) b.geo(new THREE.BoxGeometry(w, h, .002), '#c21f33', x, y, z * .0045); plat(b, HART(.055), .004, '#c21f33', 0, -.005, -.0085, { ry: 0 }); for (let i = 0; i < 6; i++) b.geo(new THREE.BoxGeometry(i === 5 ? .1 : .22 - i % 2 * .03, .008, .002), '#6a7391', i === 5 ? .05 : -(i % 2) * .015, .13 - i * .045, .0055); b.klaar(post.brief, false, popMat); // voorkant naar hem toe, een hart aan de buitenkant
  for (const g of [post.env, post.brief]) { g.visible = false; scene.add(g); }
}
const ANTWOORD = ['Wat een mooie wens. Ik doe mijn uiterste best!', 'O, daar word ik warm van. Dank je wel, lieve vriend!', 'Die wens gaat mee in mijn slee!']; // precies wat hij zegt
const kort = (s, n = 90) => { if (s.length <= n) return s; const k = s.slice(0, n + 1), i = k.lastIndexOf(' '); return (i > n * .5 ? k.slice(0, i) : s.slice(0, n)).replace(/[\s,;:.]+$/, ''); };
function zetBrief(dt, t) {
  const K = kman, B = K.brief, v = rustig ? .2 : .7, u = klem((K.pt - v) / 1.3, 0, 1); post.vliegt = K.pt > v && u < 1;
  if (K.pt > v && !K.tik.los) { K.tik.los = 1; sluit(brief, true); brief.classList.remove('vouw'); camera.getWorldDirection(kF); post.van.copy(camera.position).addScaledVector(kF, 1.7); post.qv.copy(camera.quaternion); post.bij = 0; const B_ = paar.bus, [x, y, z] = B_.sleuf, P_ = (a, b_, c) => B_.g.localToWorld(new V3(a, b_, c)), voor_ = P_(x, y + .16, z + .62); post.baan = new THREE.CatmullRomCurve3([post.van.clone(), post.van.clone().lerp(voor_, .5).add(new V3(0, .22, 0)), voor_, P_(x, y + .01, z + .16), P_(x, y, z - .16)], false, 'centripetal'); }
  if (post.vliegt) { // in een boog naar de brievenbus, en erin
    const e = glad(0, 1.2, u) / glad(0, 1.2, 1), E_ = post.env; E_.visible = true; post.baan.getPointAt(klem(e, 0, 1), E_.position); { const m = 1 - glad(0, .6, u); if (m > 0) { camera.getWorldDirection(kF); kD.copy(camera.position).addScaledVector(kF, meng(1.7, 3.2, u)); kD.y += Math.sin(u * Math.PI) * .12; E_.position.lerp(kD, m); post.qv.copy(camera.quaternion); } } /* het beeld beweegt nog: de brief vertrekt altijd recht voor je neus */ post.qn.setFromEuler(eH.set(-1.5, .32 + paar.bus.BUS.ry, 0, 'YXZ')); E_.quaternion.slerpQuaternions(post.qv, post.qn, glad(.2, .72, u)).multiply(tQ.setFromAxisAngle(kE.set(0, 0, 1), Math.sin(klem(u / .72, 0, 1) * Math.PI * 2) * .16)); E_.scale.setScalar(meng(1, .8, glad(.2, .75, u)));
    if (!rustig && Math.random() < dt * 30) schiet(E_.position.clone(), willekeur(-.3, .3), willekeur(-.2, .3), willekeur(-.3, .3), pak(['#ffe9a8', '#fff4d8']), 1, meng(.035, .08, u), 2);
  } else post.env.visible = false;
  post.u = u; eenmaal('bus', u >= 1, () => { post.klap = 0; const a = klanken.klep?.rij[0]; if (a) { a.currentTime = 0; a.muted = false; a.play().catch(() => {}); } const p = paar.bus.g.localToWorld(new V3(0, .95, .28)); for (let i = 0; i < 12; i++) schiet(p, willekeur(-.7, .7), willekeur(.1, .9), willekeur(-.1, .7), pak(['#ffe9a8', '#fff4d8', '#ffd77a']), willekeur(.5, .9), willekeur(.05, .1), 2); });
  const zegt = (tekst, p) => { if (K.zegt !== tekst) { K.zegt = tekst; zeg(tekst, boven(p), 9); } wolk.tot = performance.now() + 400; };
  if (na(4) > -.05) zegt('Ik leg hem bij de belangrijke brieven.', paar.vrouw); else if (na(3) > -.05) zegt(ANTWOORD[K.briefNr], paar.man); else if (B.gelezen && K.t >= B.zinnen[0][0] - .05) zegt(B.zinnen.findLast(z => K.t >= z[0] - .05)[1], paar.man); else if (na(2) > 1.6) wolk.tot = 0; /* hij leest in stilte: geen ballon zonder stem */ else if (na(2) > -.05) zegt('Even lezen.', paar.man); else if (na(1) > 1.15) zegt('Een brief voor mij!', paar.man);
  eenmaal('snij', K.t > 2.3 && u >= 1, () => startOvergang(wisselBrief)); // pas als de brief in de bus zit
  if (K.tik.wissel) post.bij = na(4) > -.3 ? 2 : 1; if (na(3) > -.3) K.tik.gelezen = 1; // hij heeft hem gelezen: het vlaggetje mag weer omlaag
  if (K.t > K.duur + 1.4) stopKman();
}
function zetPost(dt, t) { // de brief in hun handen en de brievenbus die opveert
  const P = post, B = P.brief, aan = kman.soort === 'brief' && P.bij > 0; if (kman.soort !== 'brief') P.env.visible = false; P.s = klem(P.s + (aan ? dt / .35 : -dt / .3), 0, 1); B.visible = P.s > .01;
  if (B.visible) { const wie_ = P.bij === 2 ? paar.vrouw : paar.man; P.m = klem(P.m + (P.bij === 2 ? dt / .55 : -dt), 0, 1); const e = glad(0, 1, P.m), zet = (p, uit, q) => { const s = p.anker.scale.x, ry = p.anker.rotation.y; p.kop.getWorldPosition(uit); uit.x += Math.sin(ry) * (p.M.rok ? .36 : .5) * s; uit.z += Math.cos(ry) * (p.M.rok ? .36 : .5) * s; uit.y -= (p.M.rok ? .3 : .27) * s - Math.sin(t * 1.4) * .004; q.setFromEuler(eH.set(.62, ry + Math.PI, 0, 'YXZ')); };
    zet(paar.man, B.position, B.quaternion); if (e > 0) { zet(paar.vrouw, kD, post.qn); B.position.lerp(kD, e); B.quaternion.slerp(post.qn, e); B.position.y += Math.sin(e * Math.PI) * .12; } B.scale.setScalar(Math.max(.001, glad(0, 1, P.s)) * 1.15); B.updateMatrixWorld();
    for (const k of [0, 1]) { const h = wie_.houvast[k], q = k ? 1 : -1; /* zijn rechterkant is de linkerkant van het blad */ h.p.set(-q * .172, -.03, .012).applyMatrix4(B.matrixWorld); h.f.set(q * .35, .85, -.25).transformDirection(B.matrixWorld); h.n.set(q * .9, 0, -.35).transformDirection(B.matrixWorld); } }
  const V_ = paar.bus, brief_ = kman.soort === 'brief', q = P.klap = Math.min(99, P.klap + dt), wip = rustig || q > 1.1 ? 0 : Math.exp(-q * 4) * Math.sin(q * 17) * .06; V_.g.scale.set(1 - wip * .7, 1 + wip, 1 - wip * .7).multiplyScalar(V_.BUS.s); // de bus veert even op
  V_.open = Math.max(0, (V_.open || 0) - dt * 2.2); const open = brief_ && P.vliegt ? glad(.6, .82, P.u) : Math.max(Math.sin(V_.open * Math.PI) * .7, q < .08 ? 1 - q / .08 : q < 1 ? .3 * Math.exp(-(q - .08) * 8) * Math.abs(Math.sin((q - .08) * 20)) : 0); V_.u.value.x = -open * 1.45; // in rust helemaal dicht
  const op = brief_ && kman.tik.bus && !kman.tik.gelezen && q > .18 ? 1 : 0; /* omhoog zolang er een ongelezen brief in zit */ P.vlag ??= 0; P.vv ??= 0; if (rustig) P.vlag = op; else for (let i = 0; i < 3; i++) { P.vv += ((op - P.vlag) * 90 - P.vv * 7) * dt / 3; P.vlag = Math.min(1.12, Math.max(0, P.vlag + P.vv * dt / 3)); } V_.u.value.y = -2.95 * (1 - P.vlag); // er is post: het vlaggetje gaat omhoog
}
{
  const T = $('b-tekst'), N = $('b-naam'), hint = $('b-hint'), W = [...brief.querySelectorAll('[data-wens]')], gekozen = () => W.filter(b => b.getAttribute('aria-pressed') === 'true');
  const teller = () => { $('b-tel').textContent = `${T.value.length} van 160`; if (T.value.trim() || gekozen().length) hint.textContent = ''; }; T.oninput = teller;
  for (const b of W) b.onclick = () => { const aan = b.getAttribute('aria-pressed') !== 'true'; if (aan && gekozen().length >= 3) { hint.textContent = 'Kies er hoogstens drie'; return; } b.setAttribute('aria-pressed', aan); teller(); };
  brief.maak = () => { T.value = ''; hint.textContent = ''; for (const b of W) b.setAttribute('aria-pressed', false); teller(); };
  brief.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (brief.classList.contains('vouw')) return; const tekst = T.value.replace(/\s+/g, ' ').trim(), wensen = gekozen().map(b => b.dataset.wens); if (!tekst && !wensen.length) { hint.textContent = 'Kies een wens of schrijf er zelf een'; return; }
    document.activeElement?.blur(); { const a = klank('klep').rij[0]; a.muted = true; a.play().then(() => { if (a.muted) { a.pause(); a.currentTime = 0; } }).catch(() => {}); } /* tijdens de tik alvast klaargezet, voor iOS */ kman.briefNr = (kman.briefNr + 1) % 3; const gelezen = wensen.length > 0 && maakBrief(wensen, !!tekst, kman.briefNr), zinnen = wensen.map(n => BRIEF[n].tekst);
    startKman('brief', gelezen ? 'briefeigen' : `brief${kman.briefNr + 1}`, window.__stil); Object.assign(kman, { brief: { tekst: gelezen ? tekst : [...zinnen, tekst].filter(Boolean).join(' '), naam: N.value.replace(/\s+/g, ' ').trim(), gelezen, zinnen: gelezen ? STEM.briefeigen.zinnen : [] }, zegt: null }); if (N.value.trim()) onthoudNaam(N.value); startOvergang(() => gaKman(true), true); brief.leeg = true; brief.classList.add('vouw'); });
}
const wisselBrief = () => { kman.tik.wissel = 1; post.bij = 1; post.s = 1; kc.a = kc.h = 0; zetKcam(0, true); }; // de brief ligt meteen in zijn handen
function gaKman(direct) { Object.assign(kc, { a: 0, h: 0, z: 1, rust: 9, maat: '' }); zetKcam(0, true); gaNaar('kman', direct); }
/* ---- Terug naar het menu: na elke keuze staan de keuzes opnieuw klaar, na een verhaal de lijst met verhalen ---- */
const keer = { uit: null, na(a) { if (/^(dansen|vliegen|cadeaus)$/.test(a)) this.uit = a; } };
function toonMenu(verhalen, van_) {
  keer.uit = null; if (kshow.aan || kshow.straks || !cadeau.hidden) return; if (zicht !== 'kerstman') gaNaar('kerstman'); melding.classList.add('weg'); $('hint').hidden = true;
  if (verhalen && TITELS.map((_, i) => i + 1).filter(i => !STEM[`verhaal${i}`].stil).length > 1) ACTIES.verhaal(); else { sluitKeuze(); keuze.hidden = false; $('k-kerstman').setAttribute('aria-expanded', 'true'); keuze.querySelector(`[data-actie=${van_ || 'dansen'}]`)?.focus({ preventScroll: true }); }
}
function zetKeer(t) { // wie zelf naar een ander uitzicht gaat, blijft daar. Een beetje rondkijken met je vinger mag gerust
  const a = keer.uit; if (!a) return; const thuis = { dansen: 'kerstman', vliegen: 'slee', cadeaus: 'dorp' }[a], veegt = loop.aan || kaart.aan;
  if (kshow.aan || kman.soort || !keuze.hidden || !veegt && zicht !== thuis) { keer.uit = null; return; }
  if (!(a === 'dansen' ? paar.actie !== 'dansen' : a === 'cadeaus' ? t > regenTot + 3 : slee.t < 0)) return;
  if (vingers.size) return; if (veegt && camera.position.distanceTo(standpunt(thuis)[1]) > 18) { keer.uit = null; return; } toonMenu(false, a);
}
{ // de boekenplank: drie boekjes per blad, Meer schuift naar de rest en weer terug
  const P = keuze.querySelector('.plank'), M = $('v-meer'), einde = () => P.scrollLeft > (P.scrollWidth - P.clientWidth) / 2, zet = () => { M.classList.toggle('om', einde()); M.firstElementChild.textContent = einde() ? 'Vorige' : 'Meer'; };
  P.addEventListener('scroll', zet, { passive: true }); M.onclick = e => { e.stopPropagation(); P.scrollTo({ left: einde() ? 0 : P.scrollWidth, behavior: rustig ? 'auto' : 'smooth' }); };
}
const verhaalLijst = () => !keuze.hidden && keuze.classList.contains('verhalen');
Object.assign(ACTIES, {
  terug() { toonMenu(false, 'verhaal'); },
  verhaal(nr, film_) {
    if (typeof nr !== 'number') { // eerst kiezen: drie titels in hetzelfde menu
      $('v-kop').textContent = kman.vorig < 0 ? 'Welk verhaal?' : 'Nog een verhaal?'; const er = TITELS.map((_, i) => i).filter(i => !STEM[`verhaal${i + 1}`].stil); if (er.length < 2) return ACTIES.verhaal(er[0] ?? 0, film_);
      keuze.querySelectorAll('.v[data-actie]').forEach((b, i) => { b.hidden = !er.includes(i); }); keuze.classList.add('verhalen'); keuze.setAttribute('aria-label', 'Welk verhaal wil je horen?'); keuze.hidden = false; $('k-kerstman').setAttribute('aria-expanded', 'true'); keuze.querySelector('.v[data-actie]:not([hidden])').focus({ preventScroll: true }); return;
    }
    const n = kman.verhaal = nr % TITELS.length, was = kman.soort === 'verhaal' ? kman.sfeer : null; kman.vorig = n; startKman('verhaal', `verhaal${n + 1}`, film_ ?? window.__stil); kman.sfeer = was || sfeerNaam; kman.fs = ''; kman.merk = VERTEL[n].zinnen.map(q => q.delen[0][0]); GEBAAR.lach.verhaal1 = VERTEL[0].zinnen.at(-1).delen.at(-1);
    regel.setAttribute('aria-label', `Kerstverhaal: ${TITELS[n]}`); regel.hidden = true; $('t-tekst').textContent = ''; document.body.classList.add('verhaal'); zetPubliek(); for (const p of [paar.man, paar.vrouw]) Object.assign(p.zetel ||= {}, { fase: 'zit', t: 2, spring: true });
    $('t-titel').textContent = TITELS[n]; titel.hidden = false; titel.classList.remove('aan', 'uit'); void titel.offsetWidth; titel.classList.add('aan'); kc.tik = -1e9; filmPlaats(n); film_lampen.aan = true; pasSfeerToe(false); film.start(n, VERTEL[n]); kman.klok = null; film.zet(0, 0); gaKman(true); zetFilmUi(); $('v-stop').focus({ preventScroll: true });
  },
  verhaal1: () => ACTIES.verhaal(0), verhaal2: () => ACTIES.verhaal(1), verhaal3: () => ACTIES.verhaal(2), verhaal4: () => ACTIES.verhaal(3), verhaal5: () => ACTIES.verhaal(4),
  foto(nr, film) { kman.foto = typeof nr === 'number' ? nr : kman.foto + 1; startKman('foto', 'foto', film ?? window.__stil); stand_(''); gaKman(); document.fonts?.load('600 90px "Grenze Gotisch"'); },
  brief() { sluitKeuze(); gaNaar('kerstman'); brief.classList.remove('vouw'); if (brief.leeg) { brief.leeg = false; brief.maak(); } opent(brief); haalBrief(); }
});

await adem(28);
/* ---------- Knoppen ---------- */
$('k-sfeer').onclick = () => { const r = ['nacht', 'dag', 'schemer']; kiesSfeer(r[(r.indexOf(sfeerNaam) + 1) % 3], rustig); dagritme.zelf = dagdeel().naam; geluid('plop'); };
let sneeuwStand = 1; // 0 = droog, 1 = sneeuw, 2 = storm
$('k-sneeuw').onclick = () => { sneeuwStand = (sneeuwStand + 1) % 3; $('k-sneeuw').setAttribute('aria-pressed', sneeuwStand > 0); if (sneeuwStand === 2) geluid('wind'); else geluid('plop'); meld(['Geen sneeuw', 'Het sneeuwt', 'Sneeuwstorm!'][sneeuwStand], 1500); };
$('k-kerstman').onclick = () => keuze.hidden ? openKerstman() : sluitKeuze();
$('k-feest').onclick = () => { if (kshow.aan) gaNaar('show'); else if (kshow.straks) return; else if (totMiddernacht() < 75 && totMiddernacht() > NACHTVAN) meld('Nog even geduld, zo meteen tellen we af naar middernacht', 5000); else { controls.autoRotate = false; sluitKeuze(); toonCadeau(); } }; // eerst het cadeau, openen start de show
$('k-wijze').onclick = () => { controls.autoRotate = false; geluid('plop'); kiesWijze(kaart.modus ? 'route' : 'vrij'); };
function gaBinnen() { controls.autoRotate = false; sluitKeuze(); kerk.ga(); meld('De deuren gaan open. Kom binnen', 2600); }
$('k-binnen').onclick = gaBinnen; $('k-luid').onclick = () => { const k = raakvlakken.find(q => q.userData.naam === 'kerk'); tik(k, new V3(0, 9, -17.5)); };
// De balken met tegels: vijf tegelijk in beeld, vegen (of slepen, of het muiswiel) brengt de andere tevoorschijn. Een pijltje toont dat er aan die kant nog meer is
for (const bak of document.querySelectorAll('.tegels')) {
  const op = bak.classList.contains('op'), P = op ? 'scrollTop' : 'scrollLeft', maat = op ? 'clientHeight' : 'clientWidth', vol = op ? 'scrollHeight' : 'scrollWidth', [terug, verder] = bak.parentElement.querySelectorAll('.pijl'), glijd = v => bak.scrollTo({ [op ? 'top' : 'left']: v, behavior: rustig ? 'auto' : 'smooth' });
  const kijk = () => { const over = bak[vol] - bak[maat]; terug.hidden = bak[P] < 6; verder.hidden = bak[P] > over - 6; }; bak.addEventListener('scroll', kijk, { passive: true }); new ResizeObserver(kijk).observe(bak); kijk();
  terug.onclick = () => glijd(bak[P] - bak[maat] * .8); verder.onclick = () => glijd(bak[P] + bak[maat] * .8);
  if (!op) { bak.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { bak[P] += e.deltaY; e.preventDefault(); } }, { passive: false });
    new MutationObserver(() => { const b = bak.querySelector('[aria-pressed=true]'); if (b) glijd(b.offsetLeft - bak.offsetLeft - (bak[maat] - b.offsetWidth) / 2); }).observe(bak, { subtree: true, attributeFilter: ['aria-pressed'] }); } // de gekozen tegel schuift naar het midden
  let s = null; bak.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) s = { v: op ? e.clientY : e.clientX, p: bak[P], weg: 0 }; }); // met de muis: slepen
  addEventListener('pointermove', e => { if (!s) return; s.weg = (op ? e.clientY : e.clientX) - s.v; if (Math.abs(s.weg) > 5) { bak.style.scrollSnapType = 'none'; bak[P] = s.p - s.weg; } });
  addEventListener('pointerup', () => { if (!s) return; const w = s.weg; s = null; bak.style.scrollSnapType = ''; if (Math.abs(w) > 5) bak.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); });
}
document.querySelectorAll('[data-zicht]').forEach(b => b.onclick = () => { controls.autoRotate = false; sluitKeuze(); if (b.dataset.zicht === 'kerk' && zicht === 'kerk' && !loop.aan && !kaart.aan && !kshow.aan) { gaBinnen(); return; } /* nog eens op Kerk, ook tijdens de vlucht erheen: naar binnen */ gaNaar(b.dataset.zicht); });

/* ---------- De grote kerstshow (knop Feest) ---------- */
// Tijden in seconden, gelijk met stem/show.mp3: aftellen 4,5 / 5,75 / 7 - boom aan 8,25 - ster 11,45 - lichtgolf - 12 muziek (tel van 0,5) - 28 vuurwerk - 44 finale - 60 slotsalvo - 64 einde
const SHOW = { eind: 64, telT: [4.5, 5.75, 7, 8.25], boom: [8.25, 11.4], golf: [11.5, 16.5], muziek: 12, tekst: 46.8 };
const SHOWVUUR = [ // tijd van de knal, vorm, x (-1 tot 1 van de beeldbreedte), hoogte, kleur, grootte
  [23.6, 'bol', .5, 37, 4, .7], [24.8, 'ring', -.5, 39, 2, .75], [26.4, 'bol', -.6, 38, 2, .7], [27.2, 'ring', .55, 40, 0, .75], [28, 'goud', 0, 42, 4, 1.05], [28.9, 'palm', .6, 39, 4, .8], [29.5, 'bol', -.7, 36, 0, .9], [30, 'bol', .7, 38, 2, .9], [31, 'ring', 0, 41, 5, 1], [32, 'hart', 0, 38, 3, 1.05], [33.5, 'bol', -.75, 35, 1, .9], [34, 'bol', .75, 37, 4, .9], [35, 'palm', -.55, 38, 0, 1], [36, 'palm', .55, 40, 4, 1], [37, 'ster', 0, 41, 4, 1.05],
  [38, 'komeet', 0, 34, 4, 1], [39, 'hart', -.6, 37, 0, .75], [40, 'hart', .6, 39, 3, .75], [41, 'ring', -.2, 42, 2, .9], [41.5, 'bol', .3, 37, 3, .8], [42, 'goud', -.6, 40, 4, .95], [43, 'goud', .6, 42, 4, .95], [44, 'bol', 0, 42, 4, 1.25],
  [48.5, 'bol', -1, 27, 2, .55], [51, 'bol', 1, 27, 0, .55], [55, 'ring', -.95, 28, 1, .7], [55.5, 'bol', .95, 29, 0, .7], [56, 'palm', -.9, 27, 4, .7], [56.5, 'palm', .9, 28, 4, .7], [57, 'bol', -1, 30, 3, .7], [57.5, 'goud', 1, 30, 4, .7], [58, 'goud', -1, 30, 4, .7], [58.5, 'bol', .9, 27, 2, .7], [59, 'ring', 0, 24, 5, .8],
  [60, 'goud', -.75, 41, 4, 1.15], [60, 'goud', .75, 41, 4, 1.15], [60, 'bol', 0, 47, 0, 1.1],
  [59.5, 'bol', -.8, 29, 1, .8], [60.5, 'palm', -.9, 28, 0, .9], [60.5, 'palm', .9, 28, 4, .9], [60.9, 'bol', 0, 26, 3, 1], [61.3, 'ring', .6, 28, 5, 1], [61.3, 'bol', -.6, 28, 2, .9], [61.7, 'goud', -.6, 41, 4, 1.15], [61.7, 'goud', .6, 41, 4, 1.15], [62.1, 'bol', 0, 42, 2, 1.25], [62.5, 'goud', 0, 42, 4, 1.45], [62.5, 'bol', -.85, 38, 0, 1], [62.5, 'bol', .85, 38, 1, 1]
];
// Extra voor de finale van de kerstshow: grote knallen, gespreid links, rechts en in het midden
const FINALEVUUR = [[45.3, 'goud', -.75, 40, 4, 1.1], [45.8, 'bol', .75, 38, 2, 1.05], [46.4, 'palm', -.4, 41, 0, 1.05], [47.8, 'goud', -.95, 30, 4, .9], [48.2, 'goud', .95, 30, 4, .9], [49, 'bol', -.55, 26, 0, 1], [49, 'bol', .55, 26, 1, 1], [49.6, 'palm', 0, 25, 4, 1], [50.3, 'goud', -.8, 29, 4, 1], [50.7, 'bol', .3, 26, 3, .95], [51.3, 'goud', .8, 29, 4, 1], [52.5, 'goud', -.5, 40, 4, 1], [53.1, 'bol', .6, 38, 2, .95], [53.8, 'palm', -.1, 41, 0, 1.05], [54.6, 'goud', .8, 40, 4, 1.1], [55.2, 'bol', -.8, 38, 3, 1.05], [58.3, 'goud', .7, 29, 4, 1], [58.8, 'palm', -.5, 27, 0, 1], [59.3, 'goud', .45, 28, 4, 1], [59.9, 'bol', 0, 26, 2, 1.1], [62.9, 'goud', -.5, 40, 4, 1.35], [62.9, 'goud', .5, 40, 4, 1.35]];
// Klein vuurwerk rondom, ver achter de huizen en de heuvels: [tijd, x op het scherm, hoogte boven de heuvels, kleur], per twee gespiegeld en in een ketting
const VERVUUR = [...[[29, .8, .1, 1], [30.5, .55, .06, 5], [32.5, .85, .08, 4], [34.5, .6, .05, 0], [40.5, .8, .07, 2], [43.5, .7, .1, 3], [45, .85, .05, 4], [47, .6, .04, 5], [50, .85, .06, 1], [52.5, .7, .04, 3], [54, .88, .06, 0], [28.5, .5, .04, 3], [31.5, .7, .12, 2], [33.5, .45, .05, 1], [35.5, .9, .1, 5], [39.5, .5, .04, 4], [42.5, .9, .1, 0], [44, .55, .06, 2], [46, .9, .1, 0]].flatMap(([t, x, h, k]) => [[t, -x, h, k], [t, x, h, k]]), ...Array.from({ length: 6 }, (_, i) => [36.25 + i * .25, -.9 + i * .36, .05 + .03 * Math.sin(i / 5 * Math.PI), i]), ...Array.from({ length: 14 }, (_, i) => [59.6 + i * .22, ((i * .618) % 1) * 1.9 - .95, .03 + ((i * .37) % 1) * .1, i % 6])];
const TINTEN = [['#ffc45a', '#fff3d6'], ['#ff2f2f', '#35d06a'], ['#4fb4ff', '#eef8ff'], ['#ff3a3a', '#ffcf62'], ['#b45cff', '#5fe0ff'], ['#ffb23e', '#fff0c8']].map(p => p.map(k => new THREE.Color(k)));
/* ---------- Televisieregie: de show wordt gefilmd met veel camera's, met beeldwissels op de maat ---------- */
// Elke opname: begin in seconden, naam, beeld liggend en staand als [plaats, kijkpunt, hoek] aan het begin en aan het einde, of een functie die iets volgt
const O = (t, naam, breed, smal, meer = {}) => ({ t, naam, breed, smal: smal || breed, ...meer }), kZ = new V3(), kY = new V3();
const mensPlek = (i, y = 1) => { const m = mensen[i]; return kZ.set(m.px ?? m.x, y, m.pz ?? m.z); };
const podiumOpname = (x, y, z, dx, dy, dz) => [podiumPunt(x, y, z, new V3()).toArray(), podiumPunt(dx, dy, dz, new V3()).toArray()];
const volg = { p: new V3(), d: new V3(), nr: -1 }; // zachte camera die een bewegend iemand volgt
function volgSchaatser(i, hoek, ver, hoog, kijk, fov) { return (u, vers) => {
  const q = mensPlek(i, .055 + kijk), a = hoek + u * .5; kY.set(q.x + Math.sin(a) * ver, .1 + hoog, q.z + Math.cos(a) * ver); const r = Math.hypot(kY.x - VIJVER.x, kY.z - VIJVER.z);
  if (vers) { volg.d.copy(q); volg.p.copy(kY); } else { volg.d.lerp(q, .16); volg.p.lerp(kY, .09); } return [volg.d.toArray(), volg.p.toArray(), fov, r]; }; }
let molenKind = null; const uitMolen = (a, r, y) => [CAROUSEL.x + Math.sin(a) * r, y, CAROUSEL.z + Math.cos(a) * r], naast = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
function volgRuiter(voor_, r, y, fov) { return (u, vers) => { // de camera draait mee op de rand van de molen en kijkt een kind te paard recht in het gezicht
  const stand = m => draaimolen.rotation.y + draaimolen.paarden[m.paard].rotation.y, mis = m => { const d = stand(m) + 1.45; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) + m.paard % 2 * .7; }; if (vers || !molenKind) molenKind = mensen.filter(m => m.soort === 'rijdt').reduce((a, m) => mis(m) < mis(a) ? m : a);
  const a = stand(molenKind), h = draaimolen.paarden[molenKind.paard].position.y + .82; return [uitMolen(a - .17, 2.8, meng(y[1], h, .6)), uitMolen(a + voor_ - u * .06, r, y[0]), fov]; }; }
const molenBeeld = (r, y, fov) => u => { const a = meng(1, .7, u); return [uitMolen(0, 0, y < 5 ? 1.9 : 1.55), uitMolen(a, r - u * .5, y), fov]; }; // de hele draaimolen, met alle kinderen in beeld
const voorTrein = (ver, r, y, kijk, fov) => u => [naast(trein.hoek - kijk[0] / SPOOR, SPOOR, kijk[1]), naast(trein.hoek + (ver + u * 1.2) / SPOOR, r, y + u * .3), fov]; // de camera rijdt vlak voor de locomotief uit
const pasM = new V3(), pasR = new V3(), pasZ = new V3();
function passeert(sleutels) { return u => { // een kraan naast de route: de slee komt aangevlogen, hangt stil voor de lens en vliegt weer weg. sleutels = [tijd, langs, opzij, hoog, fov]
  const t = 38 + u * 5.5, B = SHOWVLUCHT, m = B.midden; opRoute(m, pasM, B); opRoute(m + 1, pasR, B); pasR.sub(pasM).setY(0).normalize(); pasZ.set(-pasR.z, 0, pasR.x); let i = 0; while (i < sleutels.length - 2 && sleutels[i + 1][0] <= t) i++;
  const a = sleutels[i], b = sleutels[i + 1], w = glad(a[0], b[0], t), q = a.map((x, j) => meng(x, b[j], w)), p = pasM.clone().addScaledVector(pasR, q[1]).addScaledVector(pasZ, q[2]); p.y += q[3];
  let l = PASSAGE.l(t) - m; const zacht = l > 3 ? 3 + (l - 3) * .62 : l < -4 ? -4 + (l + 4) * .8 : l; opRoute(m + zacht, pasZ, B); pasZ.addScaledVector(pasR, q[5]); pasZ.y += 1.15; return [pasZ.toArray(), p.toArray(), q[4]]; }; }
// Het koor en de kerk horen bij het spektakel. bijKoor: plaats in de maat van het koor (z = naar het publiek toe)
const bijKoor = (x, y, z) => { const q = koor.plek, c = Math.cos(q.ry), n = Math.sin(q.ry); return [q.x + x * c + z * n, y, q.z - x * n + z * c]; }, meng3 = (a, b, u) => a.map((x, i) => meng(x, b[i], u));
const koorBoog = (fov, ver = 1) => u => { const h = meng(.66, .24, glad(0, 1, u) * .5 + u * .5), r = meng(4.7, 4.2, u) * ver; return [bijKoor(0, 1.95, -.1), bijKoor(Math.sin(h) * r, meng(2.5, 1.95, u), Math.cos(h) * r), fov]; }; // een boog om het koor heen, laag, met de vonken en de sterrenhemel erachter
const vluchtD = new V3(), vluchtP = new V3(), kerkVlucht = fov => u => { const e = u * .55 + glad(0, 1, u) * .45; kerk.pad(-.35 + 3.0 * e, vluchtD, vluchtP); return [vluchtD.toArray(), vluchtP.toArray(), fov]; }; // van het plein door de open deuren, over de loper tot bij de kribbe
// Het hele dorp in beeld, met de winterkermis, het elfendorp, het station, de molen en de kerk, op elk formaat van scherm.
// De hoeken hieronder moeten allemaal in het beeld passen; daaruit volgt hoe ver de camera staat. vol = 1: alles erop, kleiner = dichterbij
const HEELDORP = [[-39, 0, -34], [-34, 17, -39], [0, 26, -18], [0, 12, -40], [47, 7, 4], [44, 0, -14], [50, 9, 42], [49, 8, 62], [40, 3, 73], [8, 0, 76], [-14, 0, 75], [-33, 8, 70], [-35, 7, 54], [-40, 4, 10]], hdV = new V3(), hdQ = new THREE.Quaternion(), hdM = new THREE.Matrix4(), hdP = [];
function heelDorp(vol = 1, draai = 0, lucht = .3, hoog = .42) { // lucht: hoeveel van het beeld bovenaan vrij blijft voor de letters; hoog: hoe steil je neerkijkt
  const smal = klem(.8 / camera.aspect, .4, 1.8), op = hoog + .08 * glad(1, 1.8, smal), fov = smalBeeld() ? 60 : 44, ty = Math.tan(fov * Math.PI / 360), tx = ty * camera.aspect * .95, boven = ty * (1 - lucht * 2), onder = ty * .94;
  hdM.lookAt(hdV.set(Math.sin(draai) * Math.cos(op), Math.sin(op), Math.cos(draai) * Math.cos(op)), kZ.set(0, 0, 0), camera.up); hdQ.setFromRotationMatrix(hdM); const terug = hdQ.clone().invert(); let xa = -1e9, xb = 1e9, ya = -1e9, yb = 1e9;
  HEELDORP.forEach((q, i) => { const p = (hdP[i] ||= new V3()).set(...q).applyQuaternion(terug); xa = Math.max(xa, p.x + tx * p.z); xb = Math.min(xb, p.x - tx * p.z); ya = Math.max(ya, p.y + boven * p.z); yb = Math.min(yb, p.y - onder * p.z); });
  const D = Math.max((xa - xb) / (2 * tx), (ya - yb) / (boven + onder)), x = (xa + xb) / 2, y = meng(ya - boven * D, yb + onder * D, .86);
  const p = new V3(x, y, D).applyQuaternion(hdQ), d = new V3(0, 0, -D).applyQuaternion(hdQ).add(p); if (vol < 1) { const doel = new V3(0, 9, 4); p.lerp(doel, 1 - vol); d.lerp(doel, (1 - vol) * .5); } return [d.toArray(), p.toArray(), fov];
}
const dorpsBegin = (u, tot = .82) => heelDorp(meng(1, tot, glad(.15, 1, u)), meng(.1, .02, u), .2, .4), dorpsSlot = u => heelDorp(meng(.55, 1, rustig ? 1 : glad(0, .62, u)), meng(-.07, .05, u), .38, .3);
// de kerstmarkt: rustig langs de kramen, tussen de boom en de toog. h = van en tot (graden rond de boom)
const marktRonde = (h0, h1, fov, r = 4.1, y = 4.3, k = 1.15) => u => { const e = rustig ? .5 : glad(0, 1, u) * .4 + u * .6, a = meng(h0, h1, e) * Math.PI / 180, b = a - .1 * Math.sign(h0 - h1); return [[Math.sin(b) * 8.6, k, Math.cos(b) * 8.6], [Math.sin(a) * r, y, Math.cos(a) * r], fov]; };
const kring = (x, z, r, y = 0, n = 12) => [...Array(n)].map((_, i) => [x + Math.sin(i / n * TAU) * r, y, z + Math.cos(i / n * TAU) * r]);
const OPNAMES = [
  O(0, 'dorp van boven', u => dorpsBegin(u)),
  O(2.5, 'het dorp stroomt vol', [[0, 7.2, 40], [0, 5.4, 0], 46, [0, 17.5, 58.5], [0, 14.5, -2], 46], [[0, 7.6, 41], [0, 6.2, 0], 60, [0, 19, 64], [0, 15.5, -2], 60], { glijd: 1 }),
  O(4, 'aftellen, drie', [[0, 17.5, 58.5], [0, 14.5, -2], 46, [0, 16.4, 56], [0, 15, -2], 46], [[0, 19, 64], [0, 15.5, -2], 60, [0, 18, 61], [0, 16, -2], 60], { tekst: 1 }), // de cijfers staan enkel in de lucht, nooit ook nog op de toren of het bord
  O(5.5, 'publiek telt mee, twee', [[2.3, 3.3, 17], [1.5, 2.75, 24], 54, [2.4, 3.3, 17.2], [1.6, 2.75, 24], 53], [[4.4, 2.3, 16.8], [5.35, 2.1, 24], 55, [4.55, 2.3, 17], [5.45, 2.1, 24], 54], { tekst: 1, lamp: [4.2, 3.4, 18.4, 24] }),
  O(6.75, 'aftellen, een', [[0, 14.6, 50], [0, 14.4, -4], 46, [0, 13.8, 47], [0, 14.4, -4], 46], [[0, 15.6, 54], [0, 15.6, -4], 60, [0, 14.8, 50.5], [0, 15.6, -4], 60], { tekst: 1 }),
  O(8.1, 'de boom gaat aan', [[8.4, 8.8, 17], [0, 6.7, 0], 46, [6.6, 10.4, 15.8], [0, 7.4, 0], 47], [[6, 8.9, 17], [0, 6.7, 0], 56, [4.6, 10.4, 15.8], [0, 7.7, 0], 53]),
  O(11.2, 'ster', [[1.3, 11.9, 6.6], [0, 12.55, 0], 38, [.5, 12.3, 5.6], [0, 12.65, 0], 36], [[1.2, 11.9, 7.4], [0, 12.5, 0], 46, [.4, 12.3, 6.2], [0, 12.6, 0], 44]),
  O(12.5, 'juichende gezichten', [[.3, 4.4, 15.4], [.7, 1, 21.6], 42, [.4, 4.4, 15.7], [.8, 1, 21.6], 41], [[-1.25, 4.6, 14.6], [-.55, .3, 20.2], 64, [-1.2, 4.6, 14.7], [-.5, .3, 20.2], 64]),
  O(14, 'kraan over het publiek', [[2.5, 15, 39], [0, 5.5, 4], 50, [-.8, 6.8, 36], [0, 4.6, 6], 48], [[2, 16, 43], [0, 6, 4], 60, [-1, 6.4, 38.5], [0, 4.6, 8], 60], { glijd: 1, licht: .74 }),
  O(16, 'het kerstpaar danst', [[-6.4, 3.8, 22.6], [-7, 1.8, 17], 48, [-6.7, 3.6, 22.4], [-7.1, 1.85, 17], 46], [...podiumOpname(.6, 4.6, 6.3, 0, 2.3, 0), 52, ...podiumOpname(-.2, 4.2, 6.5, .02, 2.35, 0), 49], { licht: 1.15, enkelSmal: 1, lamp: [...podiumPunt(1.2, 3.1, 4.6, new V3()).toArray(), 36], heel: () => [[-2.75, .3, 0], [2.75, .3, 0], [-2.3, 3.4, -.6], [2.3, 3.4, -.6], [0, 0, 2.7]].map(q => podiumPunt(...q, new V3()).toArray()) }),
  O(18, 'ijsballet van boven', [[-22.6, 14, 36], [-15.2, 0, 22], 46, [-19, 14.6, 37.2], [-15.2, 0, 22], 46], [[-17.6, 20.6, 37.8], [-15, 0, 20.6], 59, [-14.8, 21, 38.4], [-15, 0, 20.6], 59], { heel: kring(VIJVER.x, VIJVER.z, VIJVER.r + 1.5) }),
  O(19.5, 'feesttrein', voorTrein(8, 36.2, 2.7, [2, 1.7], 46), voorTrein(8.5, 36.4, 3.2, [.2, 2], 52), { lamp: ['mee', 9], dicht: .88 }),
  O(21, 'draaimolen', molenBeeld(10.4, 4.7, 50), molenBeeld(13.4, 6, 72), { lamp: ['mee', 14], heel: [...kring(CAROUSEL.x, CAROUSEL.z, 5.2, .2), ...kring(CAROUSEL.x, CAROUSEL.z, 5, 4.2)] }),
  O(tochtT('kermis'), 'de winterkermis', kermis.shots.kermis.breed, kermis.shots.kermis.smal, kermis.shots.kermis.meer),
  O(tochtT('heuvel'), 'de sleeheuvel', kermis.shots.heuvel.breed, kermis.shots.heuvel.smal, kermis.shots.heuvel.meer),
  O(tochtT('sneeuw'), 'het sneeuwballengevecht', kermis.shots.sneeuw.breed, kermis.shots.sneeuw.smal, kermis.shots.sneeuw.meer),
  O(tochtT('elf'), 'de speelgoedwerkplaats', kermis.shots.elf.breed, kermis.shots.elf.smal, kermis.shots.elf.meer),
  O(tochtT('boom'), 'de dans rond de elfenboom', kermis.shots.boom.breed, kermis.shots.boom.smal, kermis.shots.boom.meer),
  O(tochtT('laad'), 'de elfen vullen de slee', kermis.shots.laad.breed, kermis.shots.laad.smal, kermis.shots.laad.meer),
  O(tochtT('wei'), 'de rendierwei', kermis.shots.wei.breed, kermis.shots.wei.smal, kermis.shots.wei.meer),
  O(tochtT('huisjes'), 'bij de elfenhuisjes', kermis.shots.huisjes.breed, kermis.shots.huisjes.smal, kermis.shots.huisjes.meer),
  O(tochtT('glij'), 'de glijbaan', kermis.shots.glij.breed, kermis.shots.glij.smal, kermis.shots.glij.meer),
  O(tochtT('koek'), 'elfenkoekjes', kermis.shots.koek.breed, kermis.shots.koek.smal, kermis.shots.koek.meer),
  O(tochtT('halte'), 'de trein stopt aan het elfendorp', kermis.shots.halte.breed, kermis.shots.halte.smal, kermis.shots.halte.meer),
  O(31.5, 'dansende molen', [[-24, 6.6, -19.6], [-32.6, 11, -38], 51, [-25.2, 6.4, -21], [-33, 11, -38], 51], [[-23.8, 6.1, -19], [-33, 11.2, -38], 62, [-24.6, 6.1, -19.9], [-33, 11, -38], 62], { lamp: [-29, 7, -31, 38], dicht: .84 }),
  O(33, 'lichtshow op de kerk', [[-11.6, 8.2, 6.6], [-.8, 11.6, -17.5], 53, [-10.4, 9.2, 5.6], [-.6, 12.2, -17.5], 53], [[-9.6, 7, 9.6], [-.2, 12.2, -17.5], 60, [-8, 8.4, 10.2], [0, 12.6, -17.5], 58]),
  O(35, 'de slee vertrekt', [[-19.6, 3.6, 48.4], [-12.4, 1.1, 41], 49, [-19, 3.9, 49], [-11.8, 1.2, 41], 49], [[-21.4, 3.3, 46.8], [-15.8, 2, 41.2], 73, [-21.1, 3.5, 47], [-15.7, 2.1, 41.2], 73], { lamp: [-6, 4, 47, 40] }),
  O(36.5, 'heel het dorp', [[25, 27, 64], [0, 17, -8], 46, [18, 25, 67], [0, 18, -8], 46], [[17, 28, 72], [0, 19, -8], 60, [12, 26.5, 75], [0, 20, -8], 60]),
  O(38, 'de kerstman wuift', passeert([[38, 8.5, 7.2, 1.8, 52, 1], [39.3, 3.4, 5.8, 1.5, 42, -.55], [43.5, 2.2, 5.5, 1.35, 40, -.45]]), passeert([[38, 8.5, 7.9, 2.4, 67, 1], [39.3, 4.4, 8.1, 2, 66, .4], [43.5, 3.4, 8.3, 1.9, 68, .4]])),
  O(43.5, 'op de kerstmarkt', [[-3.75, 2.8, .62], [-8.6, 1.8, .3], 54, [-4, 2.5, .2], [-8.6, 1.8, .3], 53], [[-3.95, 2.75, .85], [-8.6, 1.8, .3], 90, [-4.08, 2.55, .6], [-8.6, 1.8, .3], 88], { glijd: 1, lamp: ['mee', 9] }),
  O(47, 'vrolijk kerstfeest', [[-5, 20, 66], [0, 23.5, -14], 48, [0, 21.5, 71], [0, 24, -14], 48], [[-3, 22, 72], [0, 27, -14], 62, [0, 24, 77], [0, 28, -14], 62], { tekst: 1 }),
  O(50, 'door de kerkdeuren tot bij de stal', kerkVlucht(58), kerkVlucht(68), { lamp: [0, 3.2, -11.5, 12] }),
  O(52.5, 'het koor in het vuurwerk', koorBoog(56), koorBoog(84, 1.13), { lamp: [...bijKoor(.4, 3.2, 4.4), 15] }),
  O(54.5, 'het station feest mee', [[33.8, 6.3, -18.4], [40.8, 2.5, -1.6], 35, [31.6, 7, -24], [40, 2.1, -3], 33], [[35.2, 7.5, -17.6], [41.3, 2.95, -.5], 61, [32.31, 9.2, -23.24], [40.46, 3.0, -1.81], 58], { glijd: 1, lamp: [40.35, 4.2, -2.01, 14] }),
  O(56, 'hart van schaatsers', [[-16.4, 14.4, 33.4], [-15.2, 0, 23.4], 46, [-15.4, 17, 31.4], [-15.2, 0, 23.2], 44], [[-17, 20.5, 34], [-15.7, 0, 23.6], 60, [-15.7, 23, 32], [-15.7, 0, 23.6], 58], { glijd: 1, dicht: .8, heel: kring(VIJVER.x, VIJVER.z, VIJVER.r + 1.5) }),
  O(58, 'groot slot', dorpsSlot, null, { tekst: 1 })
], RUSTOPNAMES = [0, 4, 8.1, 12.5, 22.5, tochtT('elf'), 38, 43.5, 47, 50, 52.5, 58]; // wie minder beweging wil, krijgt enkele stille beelden
let opnameNu = null;
const script = () => kshow.S || SCRIPT.kerst;
function welkeOpname(t) { const { opnames, rust } = script(); let q = opnames[0]; for (const o of opnames) if (o.t <= t + 1e-4 && (!rustig || rust.includes(o.t))) q = o; return q; }
const opnameStraks = () => welkeOpname(klem(kshow.T, script().van, SHOW.eind)); // de opname van dit beeld, ook voor de camera er staat: licht en tekst wisselen dan samen met het beeld
const smalBeeld = () => camera.aspect < 1;
// Wat in beeld hoort, staat er helemaal op: o.heel = punten in het dorp die tijdens heel de opname binnen het kader blijven. Staat er een buiten, dan gaat de camera zoveel achteruit als nodig. Per schermvorm een keer uitgerekend
const RUIMTE_ = new Map(), hCam = new THREE.PerspectiveCamera(), hPunt = new V3();
function ruimte(o) {
  const sleutel = o.naam + '|' + o.t + '|' + camera.aspect.toFixed(3), had = RUIMTE_.get(sleutel); if (had) return had; RUIMTE_.set(sleutel, 1); const L = script().opnames, tot = L[L.indexOf(o) + 1]?.t ?? SHOW.eind, P = typeof o.heel === 'function' ? o.heel() : o.heel, B = [0, .25, .5, .75, .98].map(u => showBeeld(meng(o.t, tot, u) + 1e-3));
  let s = 1; for (; s < 2.6; s += .02) if (B.every(([d, p, f]) => { hCam.fov = f; hCam.aspect = camera.aspect; hCam.position.copy(p).sub(d).multiplyScalar(s).add(d); hCam.lookAt(d); hCam.updateProjectionMatrix(); hCam.updateMatrixWorld(); return P.every(q => { hPunt.set(...q).project(hCam); return hPunt.z < 1 && Math.abs(hPunt.x) < .97 && Math.abs(hPunt.y) < 1; }); })) break;
  RUIMTE_.set(sleutel, s); return s;
}
function showBeeld(op = kshow.T, echt = false) { // geeft kijkpunt, plaats en hoek; alleen de echte camera (echt) mag de volgcamera bijsturen
  const L = script().opnames, t = klem(op, script().van, SHOW.eind), o = welkeOpname(t), volgende = L[L.indexOf(o) + 1], tot = rustig ? 1e9 : volgende ? volgende.t : SHOW.eind, K = o[smalBeeld() ? 'smal' : 'breed']; let u = rustig ? .5 : klem((t - o.t) / (tot - o.t), 0, 1), r;
  if (typeof K === 'function') { const vers = opnameNu !== o; if (echt) opnameNu = o; const oudP = volg.p.clone(), oudD = volg.d.clone(); const [d, p, f] = K(u, vers || !echt); if (!echt) { volg.p.copy(oudP); volg.d.copy(oudD); } r = [new V3(...d), new V3(...p), f]; }
  else { if (echt && opnameNu !== o) { opnameNu = o; } u = o.glijd ? glad(0, 1, u) * .75 + u * .25 : u; const m = (a, b) => new V3(meng(a[0], b[0], u), meng(a[1], b[1], u), meng(a[2], b[2], u)); r = [m(K[1], K[4]), m(K[0], K[3]), meng(K[2], K[5], u)]; }
  if (o.dicht && smalBeeld()) r[2] *= meng(1, o.dicht, glad(.5, .8, camera.aspect)); if (o.heel && !(o.enkelSmal && !smalBeeld())) { const s = ruimte(o); if (s > 1) r[1].sub(r[0]).multiplyScalar(s).add(r[0]); } r.opname = o; return r; // in een breder staand beeld (film voor sociale media) iets dichterbij
}
// Publiek: armen omhoog bij het aftellen, bij de ster, bij de grote knallen en aan het slot. [tijd, vanaf, tot]
const JUICH = [[4.5, -.3, .5], [5.75, -.3, .5], [7, -.3, .5], [11.45, -.2, 3.4], [28, 0, 1.5], [32, 0, 1.4], [36.6, 0, .9], [38.7, 0, 1.6], [43.2, 0, 2.4], [49, -.1, 1.9], [52.4, 0, 1.9], [56, 0, 1.4], [59.9, -.2, 3.1]];
const showBreed = () => smalBeeld() ? 78 * Math.tan(Math.PI / 6) * camera.aspect : Math.min(34, 78 * Math.tan(23 * Math.PI / 180) * camera.aspect); // halve beeldbreedte ter hoogte van het vuurwerk
// ---- het vrije stuk van het scherm: tekst, cijfers en vuurwerk komen nooit achter de titel of de knoppen
const TORENTOP = 25, kCam = new THREE.PerspectiveCamera(), rand = document.createElement('i'); rand.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(rand);
function showCam(t) { const [d, p, f] = showBeeld(t); kCam.fov = f; kCam.aspect = camera.aspect; kCam.position.copy(p); kCam.lookAt(d); kCam.updateProjectionMatrix(); kCam.updateMatrixWorld(); return kCam; }
const maatOp = (D, fov = kCam.fov) => scherm.h / (2 * D * Math.tan(fov * Math.PI / 360)); // schermpunten per meter op afstand D
function opPlek(cam, x, y, D, uit = new V3()) { const k = maatOp(D, cam.fov); return uit.set((x - scherm.w / 2) / k, (scherm.h / 2 - y) / k, -D).applyQuaternion(cam.quaternion).add(cam.position); } // schermpunt naar de wereld
function luchtTot(...tijden) { const zonder = tijden[0] === 'land'; if (zonder) tijden = tijden.slice(1); // hoogte op het scherm waar de bergen beginnen, het hoogste punt tijdens de gegeven tijden
  let y = scherm.h; const v = new V3(), op = (a, b, c, ruim = 1e9) => { v.set(a, b, c).project(kCam); if (v.z < 1 && Math.abs(v.x) < ruim) y = Math.min(y, (1 - v.y) / 2 * scherm.h); };
  for (const t of tijden) { const c = showCam(t), om = c.matrixWorld.elements[10] < 0 ? -1 : 1; if (!zonder && om > 0) op(0, TORENTOP, -17.5); for (let z = -40; z > -170; z -= 13) for (let x = -60; x <= 60; x += 20) op(x, hoogte(x, z * om) + 3, z * om, om < 0 ? 1.3 : 1e9); } return y;
}
const nietInDeWeg = new Set(['melding', 'wolk', 'hint', 'cadeau', 'laden']);
function vrijVak(verh, maxB, onder) { // grootste vlak met deze verhouding, zo dicht mogelijk bij het midden
  const st = getComputedStyle(rand), g = n => parseFloat(st[n]) || 0, m = Math.max(12, Math.min(scherm.w, scherm.h) * .018), W = scherm.w, H = scherm.h, D0 = doek.getBoundingClientRect();
  const tv = document.body.classList.contains('tv'), V = [...document.body.children].filter(e => (!tv || e.id === 'k-live' || e.id === 'k-over') && e !== doek && e !== rand && !nietInDeWeg.has(e.id) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect()).filter(q => q.width > 4 && q.height > 4).map(q => [q.left - D0.left - m, q.top - D0.top - m, q.right - D0.left + m, q.bottom - D0.top + m]);
  const x0 = m + g('paddingLeft'), x1 = W - m - g('paddingRight'), y0 = m + g('paddingTop'), y1 = Math.min(H - m, onder), X = [x0, x1, ...V.flatMap(q => [q[0], q[2]])].filter(x => x >= x0 && x <= x1), Y = [y0, y1, ...V.flatMap(q => [q[1], q[3]])].filter(y => y >= y0 && y <= y1);
  let beste = null, score = -1e9; for (const l of X) for (const r of X) if (r > l + 20) for (const t of Y) for (const b of Y) if (b > t + 20 && !V.some(q => q[0] < r && q[2] > l && q[1] < b && q[3] > t)) {
    const br = Math.min(r - l, (b - t) * verh, maxB), cx = klem(W / 2, l + br / 2, r - br / 2), sc = br - Math.abs(cx - W / 2) * vrijVak.midden + Math.sqrt((r - l) * (b - t)) * .02; if (sc > score) { score = sc; beste = { l, r, t, b, x: cx, br, h: br / verh }; }
  }
  return beste || { l: 0, r: W, t: 0, b: H, x: W / 2, br: Math.min(W * .8, maxB), h: H * .1 };
}
vrijVak.midden = .2; // hoe zwaar het telt dat iets uit het midden staat
// ---- lichtpunten die als drones cijfers en letters vormen
const dronen = { n: 960, groep: new THREE.Group(), m: 1, duur: 1, a: 0, doel: 0, plek: new V3(), vast: null, vormen: {} };
{
  const n = dronen.n, g = new THREE.BufferGeometry(), nul = () => new THREE.BufferAttribute(new Float32Array(n * 4), 4); dronen.van = nul(); dronen.naar = nul(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('van', dronen.van); g.setAttribute('naar', dronen.naar); g.setAttribute('zaad', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => (i * .61803) % 1), 1));
  dronen.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTijd, uSchaal, uM: { value: 1 }, uA: { value: 0 }, uG: { value: .6 }, uMaatje: { value: 1 }, uK1: { value: new THREE.Color('#ffd27a') }, uK2: { value: new THREE.Color('#fff6e0') } },
    vertexShader: `attribute vec4 van,naar; attribute float zaad; uniform float uTijd,uSchaal,uM,uA,uG,uMaatje; uniform vec3 uK1,uK2; varying vec3 vK; varying float vA;
      void main(){ float m=smoothstep(zaad*.35,.65+zaad*.35,uM), b=sin(m*3.1416)*min(1.,length(van.xyz-naar.xyz)); vec3 p=mix(van.xyz,naar.xyz,m)+b*vec3(sin(zaad*40.)*3.,cos(zaad*57.)*2.+1.2,sin(zaad*91.)*4.); p.y+=sin(uTijd*1.3+zaad*20.)*.06;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uG*uMaatje*length(modelMatrix[0].xyz)*uSchaal/-mv.z,2.,uSchaal*.05); vA=uA*mix(van.w,naar.w,m)*(.82+.18*sin(uTijd*2.2+zaad*30.)); vK=mix(uK1,uK2,.3+.3*sin(zaad*9.+p.x*.12)); }`,
    fragmentShader: `varying vec3 vK; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.||vA<.004) discard; gl_FragColor=vec4((vK*(smoothstep(.75,.45,d)*1.15+pow(1.-d,2.4)*.3)+vec3(smoothstep(.3,.1,d)*.1))*vA,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const p = new THREE.Points(g, dronen.mat); p.frustumCulled = false; p.renderOrder = 7; dronen.groep.add(p); dronen.groep.visible = false; scene.add(dronen.groep);
}
function dronenPunten(regels) { // tekst als raster van lichtpunten, breedte 1
  const sleutel = regels.join('|'); if (dronen.vormen[sleutel]) return dronen.vormen[sleutel];
  const c = document.createElement('canvas'), W = 720, F = 700; let g = c.getContext('2d', { willReadFrequently: true }), m = 200; g.font = `${F} ${m}px "Alegreya Sans", Arial, sans-serif`; m *= Math.min((W - 24) / Math.max(...regels.map(r => g.measureText(r).width)), 4); c.width = W; c.height = Math.ceil(m * (1.02 * regels.length + .25)); g = c.getContext('2d', { willReadFrequently: true }); g.font = `${F} ${m}px "Alegreya Sans", Arial, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; regels.forEach((r, i) => g.fillText(r, W / 2, m * (.86 + 1.02 * i)));
  const d = g.getImageData(0, 0, W, c.height).data; let uit = [], s = 5; do { uit = []; for (let y = 0, j = 0; y < c.height; y += s * .87, j++) for (let x = (j % 2) * s / 2; x < W; x += s) if (d[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 130) uit.push([x / W - .5, (c.height / 2 - y) / W]); s *= 1.06; } while (uit.length > dronen.n);
  const hoog = Math.max(...uit.map(q => q[1])), laag = Math.min(...uit.map(q => q[1])), br = Math.max(...uit.map(q => Math.abs(q[0]))) * 2, w = s / 1.06 / W; uit.forEach(q => { q[0] /= br + w; q[1] = (q[1] - (hoog + laag) / 2) / (br + w); }); // precies 1 breed en in het midden
  uit.stap = w / (br + w); uit.verh = (br + w) / (hoog - laag + w); return dronen.vormen[sleutel] = uit;
}
function dronenVorm(regels, breedte, plek, duur, k1, k2) {
  const P = dronenPunten(regels).map((p, i) => [p[0], p[1], (i * .37) % 1]), n = dronen.n, a = dronen.van.array, b = dronen.naar.array; P.sort((p, q) => p[0] + p[2] * .25 - q[0] - q[2] * .25);
  const donker = dronen.a < .02; if (!donker) a.set(b); // was de lucht leeg, dan lichten de letters op hun plaats op: er vliegt niets omhoog
  for (let i = 0; i < n; i++) { const p = P[Math.floor(i * P.length / n)], extra_ = i > 0 && Math.floor(i * P.length / n) === Math.floor((i - 1) * P.length / n); b.set([p[0] * breedte, p[1] * breedte, 0, extra_ ? 0 : 1], i * 4); }
  if (donker) for (let i = 0; i < n; i++) a.set([b[i * 4], b[i * 4 + 1], b[i * 4 + 2], 0], i * 4);
  dronen.van.needsUpdate = dronen.naar.needsUpdate = true; dronen.m = 0; dronen.duur = duur; dronen.doel = 1; dronen.plek.copy(plek); dronen.mat.uniforms.uG.value = klem(breedte * dronenPunten(regels).stap * 1.3, .25, 1.4); dronen.mat.uniforms.uK1.value.set(k1); dronen.mat.uniforms.uK2.value.set(k2);
}
function dronenOpScherm(keuzes, deel, hoogte_, zak, D, duur, kl, ...tijden) { // zoekt de beste schikking en houdt de tekst op die plek van het scherm
  let b = null; const onder = luchtTot(...tijden) - 8; for (const regels of keuzes) { const verh = dronenPunten(regels).verh, v = vrijVak(verh, Math.min(scherm.w * deel, scherm.h * hoogte_ * regels.length * verh), onder); v.regels = regels; v.letter = v.h / regels.length; if (!b || v.letter > b.letter) b = v; }
  b.y = b.t + b.h / 2 + (b.b - b.t - b.h) * zak; const cam = showCam(tijden[0]), over = duur === 0 && dronen.regels === b.regels.join(); if (!over) { dronen.regels = b.regels.join(); dronen.breed = b.br / maatOp(D); dronenVorm(b.regels, dronen.breed, opPlek(cam, b.x, b.y, D), duur || .7, ...kl); }
  dronen.vast = { ...b, D, weer: (nieuw = tijden, snel = .7) => dronenOpScherm(keuzes, deel, hoogte_, zak, D, snel, kl, ...nieuw) };
}
function dronenWeg(plek) { // vliegen uit elkaar, of naar een punt zoals de ster
  dronen.vast = null; dronen.groep.scale.setScalar(1); dronen.groep.updateMatrixWorld();
  const a = dronen.van.array, b = dronen.naar.array, v = new V3(); a.set(b); for (let i = 0; i < dronen.n; i++) { const h = i * 2.4, r = 14 + i % 13; if (plek) dronen.groep.worldToLocal(v.copy(plek)); else v.set(b[i * 4] + Math.sin(h) * r, b[i * 4 + 1] + Math.cos(h) * r * .6 + 4, Math.sin(h * 3) * 8); b.set([v.x, v.y, v.z, 0], i * 4); }
  dronen.van.needsUpdate = dronen.naar.needsUpdate = true; dronen.m = 0; dronen.duur = 1.5; dronen.doel = 1;
}
function zetDronen(dt) {
  dronen.a += (dronen.doel - dronen.a) * Math.min(1, dt * 3.2); if (dronen.doel === 0 && dronen.a < .01) dronen.a = 0; dronen.groep.visible = dronen.a > 0; if (!dronen.a) return;
  dronen.m = Math.min(1, dronen.m + dt / dronen.duur); dronen.mat.uniforms.uM.value = dronen.m; dronen.mat.uniforms.uA.value = dronen.a; const w = dronen.vast, inShow = zicht === 'show' && !vlucht, nu_ = kshow.aan ? opnameStraks() : opnameNu, mee = w && inShow && nu_?.tekst; if (mee) { camera.updateMatrixWorld(); opPlek(camera, w.x, w.y, w.D, dronen.plek); dronen.groep.scale.setScalar(w.br / maatOp(w.D, camera.fov) / dronen.breed); }
  dronen.groep.visible = !inShow || !!nu_?.tekst; const roep_ = Math.max(0, ...script().roep.map(q => { const u = kshow.T - q; return u < 0 ? 0 : glad(0, .12, u) * Math.exp(-u * 1.5); })); dronen.mat.uniforms.uA.value = dronen.a * (1 + 1.1 * roep_); dronen.mat.uniforms.uMaatje.value = 1 + .4 * roep_; // de tekst straalt als het publiek roept
  dronen.groep.position.copy(dronen.plek); if (mee) dronen.groep.quaternion.copy(camera.quaternion); else dronen.groep.lookAt(camera.position);
}
/* ---------- Feest in het hele dorp: alles hieronder leeft enkel tijdens de show en rekent zichzelf uit op de grafische kaart ---------- */
const feest = { groep: new THREE.Group(), uF: { value: new THREE.Vector4() } }; feest.groep.visible = false; scene.add(feest.groep);
// uF = (sterk, tel, show-tijd, kleurwissel)
{
  const { uF } = feest, additief = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, slot = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
  const punten = (lijst, velden, uniforms, vertexShader, fragmentShader) => { const g = new THREE.BufferGeometry(), n = lijst.length; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lijst.flatMap(q => q.p)), 3)); for (const [k, m] of velden) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(lijst.flatMap(q => q[k])), m)); const p = new THREE.Points(g, new THREE.ShaderMaterial({ ...additief, uniforms, vertexShader, fragmentShader })); p.frustumCulled = false; p.renderOrder = 6; feest.groep.add(p); return n; };
  const tv = i => ((Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1 + 1) % 1;
  // ---- de vaste plekken van de koude fonteinen, zie fontein.js
  const plek = []; const F = (x, z, groep, hoog, y = .1) => plek.push([x, hoogte(x, z) + y, z, groep, hoog]);
  for (const s of [-1, 1]) { F(s * 2.75, 14.25, 0, 3.4, 4.45); /* bovenop de pijlers van de poort, boven de menigte */ F(PODIUM.x + s * 3.1 * Math.cos(.32), PODIUM.z - s * 3.1 * Math.sin(.32) + .3, 0, 2.6); F(s * 3.5, -13.6, 3, 5); { const q = KOORPLEK, h = q.h + Math.PI, x = s * 2.75, z = -1.2; F(Math.sin(q.h) * q.R + x * Math.cos(h) + z * Math.sin(h), Math.cos(q.h) * q.R - x * Math.sin(h) + z * Math.cos(h), 3, 4.4); } } // ook links en rechts van het koor
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .82; F(Math.sin(a) * 3.3, Math.cos(a) * 3.3, 1, 3, .7); } /* de draaimolen spuit vanaf de rand van zijn dak, ver boven de ouders */ for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; F(CAROUSEL.x + Math.sin(a) * 4.3, CAROUSEL.z + Math.cos(a) * 4.3, 1, 2.2, 3.95); }
  for (let i = 0; i < 22; i++) { const a = (i - 10.5) / 22 * 3.5 + (i < 11 ? -.09 : .09); F(Math.sin(a) * (SPOOR + 2.3), Math.cos(a) * (SPOOR + 2.3), 2, 4.2); }
  feest.plek = plek; feest.fontein = maakFonteinen({ THREE, groep: feest.groep, uTijd, uSchaal, slot, mobiel, hoogte });
  // ---- glinsters in de sneeuw
  const glit = []; for (let i = 0; i < (mobiel ? 700 : 1300); i++) { const a = tv(i * 2.3) * TAU, r = 10 + Math.sqrt(tv(i * 5.1)) * 42, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - VIJVER.x, z - VIJVER.z) > 8) glit.push({ p: [x, hoogte(x, z) + .1, z], f: [tv(i * 9.7)] }); }
  punten(glit, [['f', 1]], { uTijd, uSchaal, uF, uTA, uTB }, `attribute float f; uniform float uTijd,uSchaal; uniform vec4 uF; uniform vec3 uTA,uTB; varying vec3 vK;
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float s=pow(.5+.5*sin(uTijd*(1.4+f*2.2)+f*90.),14.); vK=mix(vec3(1.),mix(uTA,uTB,step(.5,fract(f*7.))),.55)*s*uF.x; gl_PointSize=s<.02?0.:clamp(.3*uSchaal/-mv.z,2.,7.); }`,
    `varying vec3 vK; void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float k=max(0.,1.-q.x*q.y*14.-max(q.x,q.y)); gl_FragColor=vec4(vK*k*1.5,1.);${slot} }`);
  // ---- feestende silhouetten achter de ramen
  const pos = [], uv = [], zaadjes = [], v = new V3(); raamLijst.forEach(({ m, x, y, z, w, h }, i) => { if (tv(i * 3.7) > .74 && Math.hypot(m.elements[12] - 17.5, m.elements[14] + 6) > 3 || y > 12) return; const hoek = (a, b) => { v.set(x + a * w / 2, y + b * h, z + .086).applyMatrix4(m); pos.push(v.x, v.y, v.z); uv.push(a * .5 * w / h, b); zaadjes.push(tv(i * 1.9) * 10, w / h); }; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) hoek(a, b); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('q', new THREE.Float32BufferAttribute(zaadjes, 2));
  const ruit = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF }, vertexShader: 'attribute vec2 q; varying vec2 vU,vQ; void main(){ vU=uv; vQ=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU,vQ; uniform vec4 uF; float lijn(vec2 p,vec2 a,vec2 b,float r){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r; }
      float mens(vec2 p,float s,float g){ float b=uF.y*3.14159+s*2.; p.x+=sin(b*.5)*.055; p.y-=abs(sin(b*.5+s))*.05; p/=g; float a=sin(b+s)*.5, c=cos(b*.8+s*3.)*.5; float d=min(length(p-vec2(sin(b*.5)*.02,.6))-.105,lijn(p,vec2(0.,-.1),vec2(0.,.33),.15)); d=min(d,lijn(p,vec2(.13,.4),vec2(.27,.62+.2*a),.042)); return min(d,lijn(p,vec2(-.13,.4),vec2(-.27,.6+.2*c),.042)); }
      void main(){ float br=vQ.y, s=vQ.x, d=mens(vU-vec2(-.16*br*step(5.,s),0.),s,1.); if(s>5.) d=min(d,mens(vU-vec2(.25*br,-.02),s+1.7,.72)); float a=smoothstep(.02,-.015,d)*uF.x; if(a<.01) discard; gl_FragColor=vec4(.10,.035,.05,a*.88); }` }));
  ruit.frustumCulled = false; ruit.renderOrder = 3; feest.groep.add(ruit);
  // ---- lichtshow op de kerk: elke muzikale zin een ander tafereel, geprojecteerd op de toren en de spits. De torenklok met het echte uur is het hart van elk tafereel
  const atlas = document.createElement('canvas'), at = new THREE.CanvasTexture(atlas); atlas.width = 1024; atlas.height = 256; feest.atlas = () => { const c = atlas.getContext('2d'); c.clearRect(0, 0, 1024, 256); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '600 250px "Grenze Gotisch", Georgia, serif'; ['1', '2', '3'].forEach((q, i) => c.fillText(q, 128 + i * 256, 214)); c.font = '200px Georgia, serif'; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; c.lineTo(896 + 6.6 * 16 * Math.sin(a) ** 3, 122 - 6.6 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))); } c.fill(); at.needsUpdate = true; }; feest.atlas(); document.fonts?.load('600 90px "Grenze Gotisch"').then(feest.atlas).catch(() => {});
  feest.uK = { value: new THREE.Vector4(0, 0, 0, 0) }; // tafereel, vorig tafereel, overgang, sterkte
  const kerk = mergeGeometries([new THREE.BoxGeometry(5.6, 13.9, 5.6).translate(0, 7, 0), new THREE.CylinderGeometry(.1, 3.42, 9.5, 8, 1, true).rotateY(Math.PI / 8).translate(0, 18.9, 0)].map(q => { const u = q.toNonIndexed(); u.deleteAttribute('uv'); return u; }));
  const proj = new THREE.Mesh(kerk, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF, uKlok, uK: feest.uK, uTijd, uAt: { value: at }, uDeur: feest.uDeur = { value: 0 } }, vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; vec3 q=position; if(q.y<14.) q.xz*=1.+.058*(1.-q.y/14.); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',
    fragmentShader: `varying vec3 vP,vN; uniform float uDeur; uniform vec4 uF,uK; uniform vec2 uKlok; uniform float uTijd; uniform sampler2D uAt;
      ${KLOKJE}      float r(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); } vec2 r2(vec2 p){ return vec2(r(p),r(p+7.7)); } mat2 dr(float a){ return mat2(cos(a),-sin(a),sin(a),cos(a)); }
      float beeld(vec2 p,float n){ if(max(abs(p.x),abs(p.y))>.5) return 0.; return texture2D(uAt,vec2((p.x+.5+n)/4.,p.y+.5)).a; }
      float ster(vec2 p,float s){ float a=atan(p.x,p.y), l=length(p), t=abs(fract(a/6.2832*5.+.5)-.5)*2.; return smoothstep(.03,-.03,l-s*mix(.42,1.,pow(1.-t,1.5))); }
      float vlok(vec2 p){ float a=atan(p.x,p.y), l=length(p), t=abs(fract(a/6.2832*6.)-.5)*2.; return smoothstep(.44,.38,l)*smoothstep(.13,.05,(1.-t)*l*1.05)+smoothstep(.12,.08,l)+smoothstep(.44,.38,l)*smoothstep(.09,.04,abs(l-.26)*step(.55,t)+(1.-step(.55,t))); }
      vec3 regenboog(float h){ return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67))); }
      vec4 taf(float n,vec2 p,float ang,float spits,float b){ float slag=max(pow(1.-fract(b),2.),smoothstep(.7,1.,fract(b)));
        if(n<.5){ return vec4(0.); }
        if(n<3.5){ vec2 q=(p-vec2(0.,11.85))/4.9; float g=beeld(q,n-1.), rand=beeld(q*.955,n-1.); vec3 k=mix(vec3(.55,.02,.06),vec3(.36,.01,.04),step(.5,fract((p.x+p.y)*.32))); return vec4(mix(mix(k,vec3(1.,.72,.2),rand),vec3(1.,.95,.8),g)*(.75+.5*uK.w),.94); }
        if(n<4.5){ vec3 k=mix(vec3(.02,.07,.26),vec3(.08,.32,.68),p.y/15.); float s=0.; for(float i=0.;i<3.;i++){ vec2 q=p*(.42+i*.22)+vec2(sin(uTijd*.4+i*2.)*.3+i*5.,uTijd*(.5+i*.16)), c=floor(q); float z=r(c+i*9.); vec2 f=fract(q)-.5+(vec2(z,r(c.yx))-.5)*.22; s+=vlok(dr(z*6.+uTijd*(z-.5))*f)*(1.-i*.25); } return vec4(k+vec3(.85,.95,1.)*s,.9); }
        if(n<5.5){ float kol=floor((p.x+2.8)/.7), h=.22+.7*abs(sin(b*1.5708+kol*1.9)*cos(b*.785+kol*.8)); h=max(h,slag*.55)*14.; float y=p.y, blok=step(.14,fract(y/.62))*step(.12,fract((p.x+2.8)/.7)); vec3 k=mix(vec3(.05,.85,.3),mix(vec3(1.,.72,.05),vec3(1.,.1,.12),smoothstep(6.5,9.,y)),smoothstep(3.,5.,y)); if(spits>.5){ k=vec3(1.,.1,.12); return vec4(k*step(.5,fract(p.y*.5-b*.5))*.95+vec3(.015,.02,.07),.95); } return vec4(k*k*blok*step(y,h)*.95+vec3(.015,.02,.07)+vec3(.02,.025,.07)*blok,.95); }
        if(n<6.5){ vec2 q=p*.62, c=floor(q); vec2 f=fract(q)-.5; float s=ster(dr(r(c)*6.)*f,.24)*step(.25,r(c+3.)); vec3 k=mix(vec3(.72,.02,.07),vec3(1.,.86,.55),s); float l=min(abs(p.x),abs(p.y-8.)); if(spits>.5) l=abs(fract(ang/1.5708)-.5)*2.2; float li=smoothstep(.62,.56,l); float glans=.75+.45*pow(.5+.5*sin((p.x+p.y)*1.1-uTijd*2.4),6.); k=mix(k,vec3(1.,.68,.12)*glans,li); { vec2 q=p-vec2(0.,8.); float a=atan(q.x,q.y), l=length(q), bl=2.55+.42*cos(a*8.), b2=2.05+.25*cos(a*8.+3.14); float st=smoothstep(.08,-.04,l-bl)*step(spits,.5); vec3 g=vec3(1.,.72,.14)*(.55+.55*smoothstep(.0,1.,abs(cos(a*4.)))); g=mix(g,vec3(1.,.84,.36)*(.6+.5*abs(sin(a*4.))),smoothstep(.06,-.04,l-b2)); g=mix(g,vec3(1.,.9,.55),smoothstep(.34,.26,l)); k=mix(k,g,st); } return vec4(k,.95); }
        if(n<7.5){ float s=fract(ang/6.2832*2.+p.y*.17-uTijd*.16), a=smoothstep(0.,.03,s)*smoothstep(.5,.47,s); float d=smoothstep(.6,.62,s)*smoothstep(.68,.66,s); vec3 k=mix(vec3(1.,.97,.93),vec3(.86,.02,.08),clamp(a+d,0.,1.)); return vec4(k*(.85+.25*slag),.95); }
        if(n<8.5){ vec2 q=p*.95+vec2(0.,spits*3.); vec2 c=floor(q), f=fract(q); float m1=9.,m2=9.; vec2 id=c; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)), o=.5+.38*sin(r2(c+g)*6.28); float d=length(g+o-f); if(d<m1){ m2=m1; m1=d; id=c+g; } else if(d<m2) m2=d; } float lood=smoothstep(.04,.1,m2-m1); vec3 k=regenboog(r(id)*.9+floor(b*.25)*.13); k=mix(k,vec3(1.,.75,.3),.18); return vec4(k*k*lood*(.75+.75*pow(.5+.5*sin(b*1.5708+r(id)*6.28),2.))*1.25,.95); }
        if(n<9.5){ vec2 q=p-vec2(0.,8.); float l=length(q), a=atan(q.x,q.y); float st=smoothstep(.0,.25,sin(a*12.+uTijd*.7)), st2=smoothstep(.2,.5,sin(a*12.-uTijd*.5)); vec3 k=mix(vec3(.12,.02,.2),mix(vec3(1.,.42,.06),vec3(1.,.8,.25),st2),st); k=mix(k,vec3(1.,.92,.7),smoothstep(.16,.06,abs(l-2.05-.12*slag))); if(l<1.95){ float u=abs(fract(a/6.2832*12.+.5)-.5)*l*.52; k=mix(vec3(.1,.02,.12),vec3(1.,.85,.4),smoothstep(.09,.05,u)*step(1.35,l)); vec2 w1=dr(-uTijd*.8)*q, w2=dr(-uTijd*.1)*q; float wz=max(smoothstep(.1,.05,abs(w1.x))*step(0.,w1.y)*step(w1.y,1.4),smoothstep(.14,.08,abs(w2.x))*step(0.,w2.y)*step(w2.y,.95)); k=mix(k,vec3(1.,.96,.85),wz); } return vec4(k,.94); }
        if(n<10.5){ vec3 k=mix(vec3(.3,.01,.12),vec3(.62,.03,.2),p.y/20.); float s=0.; for(float i=0.;i<2.;i++){ vec2 q=p*(.4+i*.24)+vec2(i*3.3,-uTijd*(.55+i*.2)), c=floor(q); float z=r(c+i*5.); vec2 f=(fract(q)-.5+(vec2(z,r(c.yx))-.5)*.2)/(.72+.16*slag); s+=beeld(f,3.)*step(.2,z)*(1.-.35*i); } return vec4(mix(k,vec3(1.,.55,.7),clamp(s,0.,1.))*1.1,.94); }
        vec3 k=mix(vec3(.34,.13,.02),vec3(.12,.04,.03),p.y/22.); float s=0.; for(float i=0.;i<3.;i++){ vec2 q=vec2(p.x*(1.5+i*.6),p.y*(.5+i*.16)+uTijd*(1.5+i*.55)); vec2 c=floor(q), f=fract(q); float z=r(c+i*3.); s+=smoothstep(.12,.0,abs(f.x-.2-.6*z))*pow(f.y,2.5)*step(.35,z); } float gl=0.; { vec2 q=p*1.7, c=floor(q); gl=ster(fract(q)-.5,.3)*pow(.5+.5*sin(uTijd*5.+r(c)*40.),8.); } return vec4(k*.7+vec3(1.,.6,.14)*s*2.1+vec3(1.,.93,.7)*gl*1.5,.95); }
      void main(){ if(vN.y>.9||vN.y<-.5) discard; float spits=step(14.05,vP.y), ang=atan(vP.x,vP.z); vec2 p=vec2(spits>.5?ang*max(.2,(23.7-vP.y)*.36):abs(vN.x)>.8?vP.z*sign(-vN.x):vP.x*sign(vN.z),vP.y);
        float w=smoothstep(-.05,.05,uK.z*1.1-.05-vP.y/24.*1.); vec4 a=taf(uK.y,p,ang,spits,uF.y), b=taf(uK.x,p,ang,spits,uF.y), k=mix(a,b,w); float lijn=exp(-pow((uK.z*1.1-.05-vP.y/24.)*22.,2.))*step(.001,uK.z)*step(uK.z,.999);
        float schaduw=.8+.2*smoothstep(0.,.06,abs(abs(p.x)-2.35)); vec4 kj=spits>.5?vec4(0.):klokje(p-vec2(0.,8.),uF.y); k.rgb=mix(k.rgb*schaduw,kj.rgb,kj.a); gl_FragColor=vec4(k.rgb+vec3(1.,.9,.6)*lijn,k.a*min(1.,uK.w*1.2)*smoothstep(0.,.6,vP.y)*(vN.z>.5?mix(1.,smoothstep(-.1,.35,length(vec2(vP.x,max(vP.y-2.95,0.)))-2.),uDeur):1.));${slot} }` }));
  proj.position.set(0, 0, -17.5); proj.renderOrder = 4; proj.frustumCulled = false; feest.kerk = proj; feest.groep.add(proj);
  // de torenklok blijft tijdens de show verlicht: een warme wijzerplaat achter de echte uurstreepjes en wijzers
  { const g = mergeGeometries([0, 1, 2, 3].map(i => new THREE.CircleGeometry(1.2, 40).translate(0, 8, 2.553).rotateY(i * Math.PI / 2))); const m = feest.klok = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd68c', transparent: true, opacity: 0, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.position.set(0, 0, -17.5); m.renderOrder = 3; feest.groep.add(m); }
}
// Taferelen: 1-3 cijfers, 4 sneeuwvlokken, 5 kleurbalken op de maat, 6 inpakpapier met strik, 7 zuurstok, 8 glas in lood, 9 klok met stralen, 10 harten, 11 gouden regen
const KERKSHOW = [[0, 0], [4.4, 0], [5.5, 0], [6.68, 0], [7.88, 0], [11.45, 9], [16, 5], [20, 4], [24, 7], [28, 8], [32.9, 6], [34.2, 5], [36, 9], [40, 4], [42, 10], [47, 8], [49.9, 11], [61.8, 9], [64, 9]];
const kLoop = [{ value: new THREE.Vector4() }, { value: new THREE.Color('#ff3b3b') }, { value: new THREE.Color('#ffd23f') }], kMolen = [{ value: new THREE.Vector4() }, { value: new THREE.Color('#5fe0ff') }, { value: new THREE.Color('#ff5ad0') }];
for (const [punt, q] of [[draaimolen.lampen, kLoop], [wieken.lampen, kMolen]]) Object.assign(punt.material.uniforms, { uT2: q[0], uTA: q[1], uTB: q[2] }); // eigen looplicht
feest.sterk = [t => demp(t, script().start - .5, script().start, 15.8, 16.6) + demp(t, 27.8, 28.4, 42.4, 43.4) * .6, t => demp(t, 19.6, 20.4, 27, 28), t => demp(t, 20.6, 21.4, 27.4, 28.4) * .85 + demp(t, 35.8, 36.2, 38, 39) * .8, t => demp(t, 23.6, 24.4, 31, 32) * .8 + (script().nieuw ? 0 : demp(t, 43.3, 43.7, 45.2, 46.2) * .6 + demp(t, 49.8, 50.2, 54.3, 55))]; // welke vaste plekken op welk moment meedoen: poort en podium, boom en draaimolen, spoor, kerk en koor
function zetFeest(dt, k, t, tel, zacht) { // k = stand van de show
  const S = k.S, aan = glad(S.start - .1, S.start + 1, t) * (1 - glad(62.6, 64, t)) * k.m, KERKSHOW = S.kerk; feest.groep.visible = aan > .004 || t < S.start && !!opnameNu?.grond || t > KERKSHOW[1][0] - .1 && k.m > .01; if (!feest.groep.visible) return;
  feest.uF.value.set(aan, tel, t, Math.max(0, (t - 12) / 4)); const v = zacht * k.m;
  zetFonteinen(dt, t, tel, (opnameNu?.grond && (kshow.film || t < S.start) ? 1 : aan) * v);
  feest.klok.material.opacity = k.m;
  { let q = 0; while (q < KERKSHOW.length - 1 && KERKSHOW[q + 1][0] <= t) q++; feest.uK.value.set(KERKSHOW[q][1], KERKSHOW[Math.max(0, q - 1)][1], glad(0, q > 0 && q < 5 && !S.nieuw ? .22 : .7, t - KERKSHOW[q][0]), k.m * (KERKSHOW[q][1] || KERKSHOW[Math.max(0, q - 1)][1] ? 1 : 0) * (1 - glad(62.5, 63.8, t))); const w = feest.uK.value.w > 0; feest.kerk.visible = w && !S.nieuw; if (feest.kerkN) feest.kerkN.visible = w && !!S.nieuw; if (S.nieuw && w) zetTorenklok(k); }
  kLoop[0].value.set(aan, tel * 2, 2, 0); kMolen[0].value.set(aan, tel, 2, 0);
  if (!k.aan) return;
  if (t < 43 && Math.random() < dt * 60) { const e = elfen[Math.floor(Math.random() * elfen.length)]; if (e.p.z > 26 || e.rol === 'trein') { vP.set(e.p.x + willekeur(-.3, .3), e.p.y + .95, e.p.z + willekeur(-.3, .3)); for (let i = 0; i < 3; i++) schiet(vP, willekeur(-1.6, 1.6), willekeur(-.4, 2), willekeur(-1.6, 1.6), i ? '#ffe9b8' : '#ffffff', willekeur(.25, .55), .3, 0); } } // elfen met sterretjes
  if (t > 19 && t < 43 && Math.random() < dt * 46) { const a = trein.hoek + 1.65 / SPOOR; vP.set(Math.sin(a) * SPOOR, 3.4, Math.cos(a) * SPOOR); schiet(vP, willekeur(-1.3, 1.3), willekeur(3, 6.5), willekeur(-1.3, 1.3), pak(['#ffc04a', '#ffd98a', '#ff8a2c']), willekeur(.6, 1.2), .2, 0); } // vonken uit de schoorsteen
}
// Vuurwerk in elk beeld van de show: op de wissel gaat er meteen een open, en daarna om de twee tellen, links en rechts in het stuk lucht dat je ziet. Kijkt de camera naar beneden, dan spuiten er gouden fonteinen
const FV = { o: null, n: 0, tel: 0 }, FVORM = ['bol', 'ring', 'chrysant', 'palm', 'bol', 'goud'], FKL = [[4, 0, 2, 1, 3, 5], [4, 6, 7, 2]], ZONDERVUUR = /kerkdeuren|vrolijk kerstfeest|slot|aftellen|boom gaat aan|^ster$|dorp van boven|stroomt vol|telt mee/;
const opToren = () => [[-2.6, -14.9], [2.6, -14.9], [-2.6, -20.1], [2.6, -20.1]].map(([x, z]) => [x, z, 14.5]); // de vier hoektorentjes van de kerk
const rondVijver = () => [...Array(12)].map((_, i) => [VIJVER.x + Math.sin(i * TAU / 12) * (VIJVER.r + .8), VIJVER.z + Math.cos(i * TAU / 12) * (VIJVER.r + .8)]), opBoog = () => [1.4, 12.2].flatMap(q => [-1.62, 1.62].map(w => { const [x, z] = kermis.baan(q, w); return [x, z, 3.0]; }));
const FBRON = { // [x, z, hoogte boven de grond]: altijd links en rechts van iets dat er staat, of bovenop een boog of een dak
  'ijsballet van boven': rondVijver, 'hart van schaatsers': rondVijver, 'de winterkermis': opBoog, 'de sleeheuvel': opBoog,
  'het kerstpaar danst': () => [-1, 1].map(q => { const v = podiumPunt(q * 1.5, 0, -1.0, new V3()); return [v.x, v.z, 1.05]; }), 'de slee vertrekt': () => [[-19.6, 40.5], [-16.2, 40.2], [-11.4, 40.3], [-19.9, 44.6]],
  'de glijbaan': () => [1.5, 4.4].flatMap(q => [-1, 1].map(w => [-14.2 + q, 74.2 + w])), 'dansende molen': () => [-3.4, -1.9, 1.9, 3.4].map(w => [MOLEN[0] + 1.3 + w * .91, MOLEN[1] + 2.8 - w * .42]),
  'de speelgoedwerkplaats': () => [-15, -12.7, -10.4, -8.1, -6.2].map(x => [x, 52.4, 4.4]), 'de dans rond de elfenboom': () => [-15, -12, -9, -6.2].map(x => [x, 52.4, 4.4]), 'bij de elfenhuisjes': () => [[-21.35, 52.3, 4.65], [-27.0, 52.4, 4.65], [-24.37, 55.58, 3.55], [-23.93, 55.58, 3.55]],
  'de rendierwei': () => [[-26, 63.0, 3.0], [-26, 64.8, 3.65], [-26, 66.6, 3.0]], 'elfenkoekjes': () => [[-9.6, 66.1, 2.55], [-9.33, 67.27, 3.35], [-8.72, 69.9, 3.35], [-8.4, 71.1, 2.55]], 'de trein stopt aan het elfendorp': () => [-54, -50].map(g => [Math.sin(g * Math.PI / 180) * 41.2, Math.cos(g * Math.PI / 180) * 41.2, 3.0]),
  'het station feest mee': () => [76, 79, 82, 85, 88].map(g => [Math.sin(g * Math.PI / 180) * 41, Math.cos(g * Math.PI / 180) * 41, 3.35]), 'lichtshow op de kerk': opToren, 'heel het dorp': opToren, 'de kerstman wuift': opToren, 'het nieuwe jaar op de toren': opToren,
  'op de kerstmarkt': () => [88, 52, -52, -88, -124, -236].map(g => [Math.sin(g * Math.PI / 180) * 8.9, Math.cos(g * Math.PI / 180) * 8.9, 3.45])
};
const figuren = () => { const L = []; for (const A of [mensen, kermisVolk, menigte]) for (const m of A) { const x = m.px ?? m.x, z = m.pz ?? m.z; if (x !== undefined && !(m.py < -5) && !m.randWeg && !m.inWeg && !(m.schuil >= 1)) L.push([x, z]); } for (const e of elfen) if (e.p?.y > -5) L.push([e.p.x, e.p.z]); if (paar.man) for (const w of [paar.man, paar.vrouw]) { w.kop?.getWorldPosition(vV); L.push([vV.x, vV.z]); } return L; };
const zonderVolk = (L, x, z, r = 1.05) => !L.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < r * r); // een fontein op de grond spuit nooit tegen iemand aan
const ELFFONTEIN = { 'het sneeuwballengevecht': 'sneeuw', 'de speelgoedwerkplaats': 'elf', 'de dans rond de elfenboom': 'boom', 'de elfen vullen de slee': 'laad', 'bij de elfenhuisjes': 'huisjes', 'de glijbaan': 'glij', 'de trein stopt aan het elfendorp': 'halte' };
const heelInBeeld = (p, camT) => camT.every(t => { const c = showCam(t); for (const [dx, y] of [[-.3, -.1], [.3, -.1], [-.34, p.h * 1.04], [.34, p.h * 1.04]]) { vV.set(dx, 0, 0).applyQuaternion(c.quaternion).add(p); vV.y += y; vV.project(c); if (vV.z > 1 || Math.abs(vV.x) > .95 || vV.y < -.97 || vV.y > .97) return false; } return true; }); // de hele fontein, van het potje tot de hoogste vonk
const vrijNaast = (z, van = 3, tot = 8.4) => { const L = figuren(), uit = []; for (const s of [-1, 1]) for (let x = van; x <= tot; x += .2) if (zonderVolk(L, s * x, z, 1.35)) { uit.push([s * x, z]); break; } return uit; };
const pleinGrond = rijen => rijen.flatMap(q => { const [z, vanaf] = Array.isArray(q) ? q : [q]; return vrijNaast(z).map(([x, z_]) => [x, z_, .1, 2.6, vanaf]); }); // links en rechts van het publiek, rij na rij
const dorpGrond = () => [...opToren().map(q => [...q, 6.5]), ...[[-6.8, 30.4], [6.9, 30.2], [-23.4, 27.4], [22.6, 27.6], [-9.6, 32.6], [9.8, 32.8], [-4.9, 34], [4.9, 34], [-28, 18], [28, 18], [-15.5, 34.8], [15.5, 34.8]].map(([x, z]) => [x, z, .1, 10])]; // hoge fonteinen rond het hele dorp, links en rechts gelijk
const metGrond = o => o.naam === 'kraan over het publiek' || o.naam === 'juichende gezichten' ? { ...o, ...(o.naam[0] === 'k' ? { salvo: 'plein' } : {}), grond: () => pleinGrond([27, 24, 21, 18]) } : /slot/.test(o.naam) ? { ...o, salvo: 'dorp', grond: () => dorpGrond() } : o;
// Waaiers van de grond: gouden kometen die op de maat vanachter het publiek en de huizen omhoog schieten, altijd links en rechts tegelijk, van buiten naar binnen en terug
const SALVO = { dorp: [[13.6, 9.5], [9.6, 30.4], [10.4, -6], [6.2, 11.6], [3.4, 12.4]], plein: [[10.2, 9.5], [7.2, 11.4], [4.2, 12.6]], publiek: [[12.4, 35], [8.2, 36.4], [4.2, 37]] }, SV = { tel: null }, SALVOKL = [['#ffd27a', '#fff4d8'], ['#ff7ac0', '#ffe0f2'], ['#7ab8ff', '#e6f2ff'], ['#ffd27a', '#ffffff'], ['#8affc0', '#f0fff6'], ['#ffb040', '#fff0c8']];
function grondSalvo(t, tel) {
  const o = kshow.aan && zicht === 'show' && !rustig ? opnameNu : null, L = o?.salvo && SALVO[o.salvo]; if (!L) { SV.tel = null; return; } const n = Math.floor(tel + .02); if (n === SV.tel) return; const eerste = SV.tel === null; SV.tel = n; if (eerste && t > .3) return;
  const g = L.length, i = Math.abs(((n % (2 * g - 2)) + 2 * g - 2) % (2 * g - 2) - (g - 1)), KL_ = o.salvoKl || SALVOKL, kl = KL_[Math.abs(Math.floor(n / 8)) % KL_.length], alles = t >= 0 && t < .3 || n % 16 === 0, ver = o.salvo === 'dorp' ? 1.45 : 1, dik = o.salvo === 'dorp' ? 2 : 1;
  L.forEach(([x, z], j) => { if (j !== i && !alles) return; for (const s of [-1, 1]) { vP.set(s * x, hoogte(s * x, z) + .4, z); for (let k = 0; k < 5; k++) { const h = (k - 2) * .2 - s * .08, v = ver * willekeur(27, 30) * (1 - Math.abs(k - 2) * .06), a = willekeur(-.8, .8), q = Math.round(12 * DICHT); for (let w = 0; w < q; w++) schiet(vP, Math.sin(h) * v, Math.cos(h) * v, a, w ? kl[0] : kl[1], willekeur(1.5, 1.8) - w * .06, (w ? .8 - w * .04 : 1.2) * ver * dik, w % 3 ? 2 : 0, w * .03); } } });
}
const PARIG = /slee|heuvel|kermis|station|slot|publiek|fontein|jaar|kerk|toren/; // staan ze in paren links en rechts, dan valt met de ene ook de andere weg: nooit een scheef beeld
const paren = (goed, alle, o) => !kshow.film && !PARIG.test(o.naam) ? goed : goed.filter(p => { const i = alle.indexOf(p), q = alle[i ^ 1]; return !q || goed.includes(q); });
function kiesFonteinen(o, t) { // welke fonteinen horen bij dit beeld: enkel wie het hele beeld lang volledig te zien is
  const F = feest.fontein, L = script().opnames, tot = L[L.indexOf(o) + 1]?.t ?? SHOW.eind, eigen = o.grond ? o.grond() : ZONDERVUUR.test(o.naam) || o.tekst ? null : FBRON[o.naam]?.(), elf = kshow.film ? null : FONTEIN[ELFFONTEIN[o.naam]], K = [];
  const bij = (x, z, y, h, vanaf) => { const p = Object.assign(new V3(x, hoogte(x, z) + y, z), { h, vanaf, laag: y < .5 }); if (!K.some(q => q.distanceTo(p) < .9)) K.push(p); };
  for (const [x, z, y = .1, h, vanaf] of eigen || []) bij(x, z, y, h || (y > 9 ? 3.6 : y < .5 ? 2.3 : 1.7), vanaf); for (const [x, y, z, k] of elf || []) bij(x, z, y, k > 4.5 ? 2.4 : 1.6);
  const mid = (o.t + tot) / 2; if ((!o.grond || !o.tekst) && !kshow.film) for (const [x, y, z, gr, h] of feest.plek) if (feest.sterk[gr](mid) > .25) { const g = hoogte(x, z); bij(x, z, y - g, h * .85); }
  const cam = showCam(mid).position.clone(), tijden = p => { const van = Math.max(o.t, p.vanaf || 0); return [van + .02, (van + tot) / 2, tot - .06]; }; return paren(K.filter(p => heelInBeeld(p, tijden(p))), K, o).sort((a, b) => a.distanceToSquared(cam) - b.distanceToSquared(cam)).slice(0, F.N);
}
function zetFonteinen(dt, t, tel, kracht) {
  const F = feest.fontein, o = kshow.aan && zicht === 'show' ? opnameNu : null, sleutel = o ? o.naam + o.t + scherm.w : 'vrij'; if (rustig) kracht = 0;
  if (F.sleutel !== sleutel) { F.sleutel = sleutel; F.keur = 0; F.zet(o ? t > script().start - .6 || o.grond ? kiesFonteinen(o, t) : [] : feest.plek.filter(p => p[3] < 2).slice(0, F.N).map(([x, y, z, , h]) => Object.assign(new V3(x, y, z), { h: h * .85, laag: y - hoogte(x, z) < .5 }))); }
  if ((F.keur -= dt) <= 0) { F.keur = .25; const L = figuren(); for (const p of F.lijst) p.vrij = (!p.laag || zonderVolk(L, p.x, p.z)) && !(kshow.aan && t < p.vanaf); }
  F.beeld(dt, kracht, tel);
}
function feestVuur(dt, t, tel) {
  const o = kshow.aan && zicht === 'show' && t >= 12.4 && t < 61 ? opnameNu : null; if (!o || o.tekst || ZONDERVUUR.test(o.naam) || !scherm.h) { FV.o = null; return; } const nieuw = FV.o !== o;
  if (nieuw) { FV.o = o; FV.n = 0; FV.tel = Math.floor(tel); }
  const tl = Math.floor(tel); if (!nieuw && (tl === FV.tel || tl % 2)) return; FV.tel = tl; const c = showCam(t), B_ = scherm.w; c.getWorldDirection(vV); vV.y = 0; vV.normalize().multiplyScalar(100).add(c.position); vV.y += 13; vV.project(c); const H_ = klem((1 - vV.y) / 2, -1, .75) * scherm.h; if (H_ < scherm.h * -.08) return; /* zo hoog op het scherm eindigt de lucht, net boven de heuvels */
  const D = 96, kl = FKL[kshow.S?.nieuw ? 1 : 0], n = FV.n++, kant = o.naam === 'feesttrein' || (n + Math.round(o.t)) % 2 ? 1 : -1, x = B_ * (.5 + kant * willekeur(.2, .38)), y = Math.max(H_ * willekeur(.3, .62), scherm.h * willekeur(.05, .085)), k = maatOp(D), doel = Math.max(Math.min(H_ * .46, B_ * .27), Math.min(scherm.h * .1, B_ * .2)), S = klem(doel / (8 * k), .3, 2.6), P = opPlek(c, x, y, D);
  if (P.y > 6) pijlen.push({ t: uTijd.value, p: P.clone(), vorm: FVORM[(n + Math.floor(o.t)) % FVORM.length], kleur: VUURKLEUR[kl[(n * 2 + Math.floor(o.t * 2)) % kl.length]], s: S });
  if (rustig) return; const Q = opPlek(c, B_ * (.5 - kant * willekeur(.12, .42)), H_ * willekeur(.55, .85), 150); if (Q.y > 7) pijlen.push({ t: uTijd.value + (nieuw ? .12 : .5), p: Q.clone(), vorm: 'klein', kleur: VUURKLEUR[kl[(n * 2 + 1 + Math.floor(o.t)) % kl.length]], s: klem(H_ * .16 / (5 * maatOp(150, c.fov)), .5, 1.9) });
}
// ---- draaiboek: elk moment gebeurt een keer
const luchtTel = n => { vrijVak.midden = 4; try { dronenOpScherm([[String(n)]], smalBeeld() ? .8 : .5, smalBeeld() ? .27 : .42, .5, 68, rustig ? .01 : .28, n > 3 ? ['#ffb02e', '#fff0c4'] : n ? [['', '#ff4030', '#ff7a2a', '#ffa52e'][n], '#ffe2a8'] : ['#ffb02e', '#ffe9b0'], -n + .02, -n + .8); } finally { vrijVak.midden = .2; } }; // tien tot nul op oudejaarsavond: zo groot als de lucht het toelaat, boven het publiek
const cijfer = n => { if (n) dronenOpScherm([[String(n)]], .4, .24, .6, 68, n === 3 ? .55 : .3, [['', '#ff4030', '#ff9a2a', '#ffc63e'][n], '#ffe2a8'], ...rustig || n === 3 ? [4.1, 5.4] : n === 2 ? [5.6, 6.6] : [6.85, 8.05]); };
function vuurOpScherm(t, vorm, x, y, kleur, s) { // in het vrije stuk lucht, en in de finale onder en naast de tekst
  const D = 96, w = dronen.vast, slot = welkeOpname(t).tekst && t < 61.6 && w, onder = slot ? luchtTot(t) : luchtTot('land', t), k = maatOp(D); let X, Y, ruimte;
  if (slot) { ruimte = Math.max(onder - w.y - w.h / 2, scherm.h * .13); const breed = scherm.w * (smalBeeld() ? .34 : .43); X = scherm.w / 2 + x * breed; Y = Math.max(w.y + w.h / 2, onder - ruimte) + ruimte * (.5 - (y - 28) / 60); if (!smalBeeld() && Math.abs(x) > .8) Y -= w.h * .6; ruimte *= t === 60 ? 1.25 : 1; if (kshow.film) Y = Math.max(Y, w.y + w.h / 2 + ruimte * .36 * s + scherm.h * .012); }
  else { const v = vrijVak(1.2, scherm.w * .9, onder + scherm.h * .03); ruimte = Math.min(v.b - v.t, v.br * .85); X = v.x + x * (v.r - v.l) * (smalBeeld() ? .4 : .3); X = klem(X, v.l + ruimte * .22, v.r - ruimte * .22); Y = (v.t + v.b) / 2 - (y - 39) / 10 * ruimte * .35; }
  const S = s * klem(ruimte * .62 / (9.5 * k), .55, 3), P = opPlek(showCam(t), X, Y, D); if (P.y < 8) return; /* de camera kijkt naar beneden: daar is geen lucht */ if (t >= 44) pijlen.push({ t: uTijd.value + 1, p: P.clone(), vorm, kleur, s: S }); else lanceer(vorm, P, kleur, S, 1); // in de finale geen spoor van vonken dat opstijgt
}
function verVuur(t, x, hoog, kleur) { const D = 165; pijlen.push({ t: uTijd.value + .05, p: opPlek(showCam(t), scherm.w * (.5 + x * .5), luchtTot('land', t) - hoog * scherm.h, D), vorm: 'klein', kleur, s: smalBeeld() ? 1.7 : 1.9 }); }
let tvUit = -1e9, tvWas = false, liveWas = true; addEventListener('pointerdown', e => { if (kshow.aan && !e.target?.closest?.('#k-live,#k-over')) tvUit = performance.now(); }, { passive: true, capture: true });
function zetTv() { // de knoppen verdwijnen zoals bij een uitzending: de show loopt altijd tot het einde, enkel LIVE blijft staan. Neemt iemand zelf de camera, dan neemt de regie na zes seconden rust weer over
  const nu = performance.now(), rust_ = nu - Math.max(laatsteTik, tvUit), zelf = kshow.aan && zicht !== 'show' && zicht !== 'slee'; if (zelf && rust_ > 6000 && !vingers.size && (kshow.klok === null || kshow.film)) gaNaar('show', true);
  const live = !kshow.aan || zicht === 'show'; if (live !== liveWas) { liveWas = live; const b = $('k-live'); b.classList.toggle('weg', !live); b.lastElementChild.textContent = live ? 'LIVE' : 'Terug naar LIVE'; b.setAttribute('aria-label', live ? 'Je kijkt live mee' : 'Terug naar de live uitzending'); }
  const tv = kshow.aan; if (tv === tvWas) return; document.body.classList.toggle('show', tv); tvWas = tv; document.body.classList.toggle('tv', tv); if (kshow.aan && opnameNu?.tekst) dronen.vast?.weer(kshow.t > 57 ? [Math.max(kshow.t, 58.1), 60, 61.5] : undefined);
}
$('k-live').onclick = () => { tvUit = laatsteTik = -1e9; if (zicht !== 'show') gaNaar('show'); else meld('Je kijkt live mee', 1800); }; // LIVE: terug naar de uitzending als je zelf aan het rondkijken bent
let overgeslagen = -1e9; $('k-over').onclick = () => { // het feest overslaan: zacht terug naar het dorp. Wie op oudejaarsavond overslaat, krijgt het om middernacht niet opnieuw
  if (!kshow.aan) return; overgeslagen = performance.now(); if (kshow.S.van && kshow.T < 0) feestGehad(dagNu(new Date(Date.now() + 6e4))); const inBeeld = zicht === 'show', weg = () => { stopShow(); if (inBeeld) gaNaar('dorp', true); meld('Tik op Feest om de show te zien', 2800); }; if (overgang.t >= 0 && overgang.doe) weg(); else startOvergang(weg);
};
function vuurboek(vuur, ver) { return [...vuur.flatMap(([t, vorm, x, y, kl, s]) => knalA(t).map(A => [rekT(A - 1), () => vuurOpScherm(A > 88.9 ? t : rekT(A), vorm, x, y, VUURKLEUR[kl], s)])), ...ver.flatMap(([t, x, h, k]) => knalA(t).map(A => [rekT(A), () => verVuur(rekT(A), x, h, VUURKLEUR[k])]))]; } // een seconde klimmen, dan de knal: gelijk met het geluid
function wens(kl, duur, ...tijden) { dronenOpScherm(kshow.P.lucht, smalBeeld() ? .94 : .7, .13, .2, 84, duur, kl, ...tijden); }
function toonTitel() { const e = $('showtitel'); e.lastElementChild.textContent = kshow.P.show[0]; e.hidden = false; e.classList.remove('uit', 'aan'); void e.offsetWidth; e.classList.add('aan'); kshow.titel = true; } // openingstitel van de uitzending
function slotwens(kl) { dronenOpScherm(kshow.P.slotlucht, smalBeeld() ? .94 : .7, .13, .2, 84, 2, kl, 58.1, 59, 60, 61.5); } // de groet staat er maar een keer: het slot zegt wat hij dan ook uitspreekt
function slotboek(kl) { return [[SHOW.tekst, () => wens(kl, 2.2, 47.1, 49.5, 51.9)], [56.9, () => slotwens(kl)], [61.6, () => { dronen.doel = 0; }]]; }
const DRAAIBOEK = [
  [.05, toonTitel],
  [SHOW.telT[0] - .3, () => cijfer(3)], [SHOW.telT[1] - .25, () => cijfer(2)], [SHOW.telT[2] - .25, () => cijfer(1)], [SHOW.telT[3], () => { cijfer(0); dronenWeg(new V3(0, 12.5, 0)); }], [8.4, () => { dronen.doel = 0; }],
  [11.45, () => { for (let i = 0; i < 90; i++) { const h = willekeur(0, TAU), k = willekeur(3, 8), z = Math.cos(h) * k; schiet(ster.position, Math.sin(h) * k, willekeur(-1, 6), z > 0 && zicht === 'show' ? -z * .6 : z, pak(['#fff3c4', '#ffd77a', '#ffffff']), willekeur(1, 2.2), willekeur(.3, .6), 0); } flits.color.set('#ffe2a0'); flits.position.set(0, 13.5, 0); flits.intensity = 70; }],
  ...[11.56, 11.65, 11.74, 11.83].map((t, n) => [t, () => { for (let i = 0; i < 44; i++) { const h = willekeur(0, TAU), k = willekeur(1.5, 5.5); schiet(ster.position, Math.sin(h) * k, willekeur(-2, 5), Math.cos(h) * k * .7, pak(['#fff3c4', '#ffd77a', '#ffffff']), willekeur(1.2, 2.4), willekeur(.14, .4), 0); } flits.color.set('#ffe2a0'); flits.position.set(0, 13.5, 0); flits.intensity = 62 - n * 6; }]), // de ster straalt: haar eigen moment, voor de muziek begint
  ...vuurboek([...SHOWVUUR, ...FINALEVUUR], VERVUUR), ...slotboek(['#ffb638', '#ffe2a0'])
].sort((a, b) => a[0] - b[0]);
/* ---------- De nieuwjaarsshow: dezelfde motor en maat als de kerstshow, met een eigen script in goud, zilver en nachtblauw ---------- */
// Een script zegt wanneer wat gebeurt: van = begin op de showklok, uit = de lichten doven, boom, golf en op = ze gaan weer aan, start = vanaf hier feest, boek = elk moment een keer
const SCRIPT = { kerst: { van: 0, uit: 0, boom: SHOW.boom, golf: SHOW.golf, op: [11.6, 16], start: 12, ster: 11.4, roep: [49, 60.6], opnames: OPNAMES, rust: RUSTOPNAMES, vuur: SHOWVUUR, juich: JUICH, sprong: SPRONG, kerk: KERKSHOW, tint: TINTEN, boek: DRAAIBOEK } };
kshow.S = SCRIPT.kerst;
// Met Kerstmis zingt het koor vlak na de kerk en staat de kerstmarkt ervoor. Na Kerstmis zie je het koor eerder, en volgen na de kerk de markt en het reuzenrad van dichtbij
const KOORBEELD = O(43.5, 'het koor juicht', koorBoog(56), koorBoog(86, 1.2), { lamp: [...bijKoor(.6, 3.3, 4.2), 15] }), MARKTBEELD = { ...OPNAMES.find(o => o.t === 43.5), t: 52.5 }, RADBEELD = O(rekT(86.4), 'het reuzenrad in het feest', kermis.shots.rad.breed, kermis.shots.rad.smal, kermis.shots.rad.meer), metRad = L => L.flatMap(o => o.t === 43.5 ? [KOORBEELD] : o.t === 52.5 ? [MARKTBEELD, RADBEELD] : [o]);
SCRIPT.gewoon = { ...SCRIPT.kerst, rad: true, opnames: metRad(OPNAMES) };
const AANLOOP = 22; // Op oudejaarsavond loopt het aftellen vanaf 23.59.38 gelijk met de echte klok. Lukt het geluid niet, dan begint de show gewoon na middernacht
const NACHTKLANK = rustig ? 'show-middernacht' : 'film-nieuwjaar', NACHTVAN = rustig ? AANLOOP : 20; // het verhaal van middernacht begint twintig tellen voor nul
const magAftellen = (rest = totMiddernacht()) => rest <= NACHTVAN && rest > .3 && !!showGeluid[NACHTKLANK]?.klaar && !showGeluid[NACHTKLANK].nood;
function gelijkMetKlok(e, van) { // de muziek volgt de klok: een groot verschil springt ze over, een klein verschil haalt ze ongemerkt in
  const wil = (Date.now() - kshow.nul) / 1000, mis = e.currentTime + van - wil; if (Math.abs(mis) > .5 && (wil < -1.5 || wil > .5) && !e.seeking) e.currentTime = klem(wil - van, 0, SHOW.eind - van);
  e.playbackRate = Math.abs(mis) > .015 && wil < -.6 ? klem(1 - mis * .6, .9, 1.1) : 1; return Math.min(wil, SHOW.eind);
}
function zetTorenklok(k) { // de torenklok slaat twaalf, de eerste slag op 1,5 s en dan elke 0,75 s: wijzers, cijfer, hoeveel uren al geslagen zijn en de gloed van elke slag
  const T = k.T, van = k.S.van, u = van ? klem(-T, 0, 30) : 10 * (1 - glad(.4, 1.5, T)), n = van && T < 0 && T > -10.05 ? Math.min(10, Math.ceil(-T - .02)) : 0, nul = van && T >= 0 && T < .8, /* na de een komt nog een grote nul */ geslagen = klem(Math.floor((T - 1.5) / .75) + 1, 0, 12), sinds = nul ? T : T < 0 ? n ? 1 - ((-T) % 1) : 9 : T < 1.5 ? 9 : T < 10.5 ? (T - 1.5) % .75 : 9;
  const j = k.P.jaar; feest.uJ.value.set(Math.floor(j / 1000) % 10, Math.floor(j / 100) % 10, Math.floor(j / 10) % 10, j % 10); feest.uKl.value.set(u, 0, van && T < 0 ? 12 : T > 10.5 ? 12 : geslagen, Math.exp(-sinds * 4) * (rustig ? .3 : 1));
}
// het aftellen in de lucht: over de hoofden naar het cijfer boven de kerstboom, dan de roepende gezichten met het cijfer erachter, en nog dichter tussen het volk
const VRAAGBEELD = O(-13.6, 'tellen jullie mee', [[-.9, 8.8, 27.4], [0, 6.9, 0], 44, [-.2, 8.6, 26.4], [0, 6.9, 0], 43], [[-.7, 4.5, 27.4], [0, 8.6, 0], 62, [0, 4.6, 26], [0, 8.6, 0], 62], { tekst: 1 });
const TELBEELD = [O(-10.4, 'tien in de lucht', [[0, 9.6, 30.6], [0, 9.8, 0], 58, [0, 8.6, 30.2], [0, 9.8, 0], 58], [[0, 5.6, 38], [0, 9.4, 0], 62, [0, 5.1, 36], [0, 9.6, 0], 62], { tekst: 1 }), O(-7, 'iedereen roept mee', [[-.3, 3.5, 17.4], [0, 4.5, 28], 50, [.3, 3.4, 17.7], [.1, 4.5, 28], 50], [[-.5, 3.9, 14.4], [0, 4.4, 24], 68, [.4, 3.8, 14.7], [.2, 4.4, 24], 68], { tekst: 1, lamp: [0, 5, 18, 26] }), O(-4, 'drie, twee, een', [[0, 3.4, 31], [0, 8.4, 0], 54, [0, 3.2, 29.6], [0, 8.8, 0], 54], [[0, 3.6, 32], [0, 9, 0], 66, [0, 3.3, 30], [0, 9.6, 0], 66], { tekst: 1 })];
const PLEINLUCHT = [[[-1.2, 5.6, 30.4], [1, 12, 0], 54, [1.6, 5.2, 30], [1, 12.6, 0], 54], [[.1, 5.4, 37.4], [0, 14, 0], 70, [.7, 5, 36.4], [0, 14.6, 0], 70]], VIJVERLUCHT = [[[-24, 6.6, 33.2], [-3, 10, 4], 58, [-22.4, 6.2, 33.8], [-3, 10.4, 4], 58], [[-22, 6.2, 37], [-7, 13.2, 6], 70, [-20.6, 6, 37], [-6.4, 13.6, 6], 70]];
function maakScript(soort) { // de nieuwjaarsshow wordt pas gemaakt als ze in de buurt komt
  if (SCRIPT[soort]) return SCRIPT[soort];
  if (soort === 'middernacht') maakScript('nieuwjaar'); else maakTorenbeeld();
  const nacht = soort === 'middernacht', KL = [4, 6, 7, 2, 4, 7], GOUD_ = ['#ffc040', '#fff4d6'], opname = (naam, t, meer) => ({ ...(OPNAMES.find(o => o.naam === naam) || OPNAMES[0]), t, ...meer }), later = t => metRad(OPNAMES).filter(o => o.t >= t && o.t !== 56);
  const wijd = [[[-5, 20, 66], [0, 23.5, -14], 48, [0, 21.5, 71], [0, 24, -14], 48], [[-3, 22, 72], [0, 27, -14], 62, [0, 24, 77], [0, 28, -14], 62]];
  const toren = (t, naam, van = 0, tot = 1) => { const A = [[-5.2, 9, 3.8], [.1, 9.2, -17.5], 54], B = [[-3.6, 9.6, -1.6], [.1, 9.4, -17.5], 54], C = [[-4.7, 9.8, 3.4], [0, 10.6, -17.5], 66], D = [[-3.5, 10, -.6], [0, 10.4, -17.5], 63], /* recht van voren: een cijfer tegelijk */ m = (P, Q, u) => [0, 1].map(j => P[j].map((x, i) => meng(x, Q[j][i], u))).concat(meng(P[2], Q[2], u)); return O(t, naam, [...m(A, B, van), ...m(A, B, tot)], [...m(C, D, van), ...m(C, D, tot)]); };
  const opzij = (t, naam) => O(t, naam, [[9.6, 10.2, 7.2], [1.5, 9, -17.5], 48, [8.8, 10.4, 5.8], [1.2, 9.2, -17.5], 46], [[8.6, 10.6, 6.6], [.7, 10, -17.5], 62, [7.8, 10.8, 5.2], [.6, 10.2, -17.5], 60]); // van rechts, naast de kerstboom: niets staat voor het cijfer of het jaartal
  const vuur = SHOWVUUR.map(([t, vorm, x, y, k, s], i) => [t, vorm === 'hart' || vorm === 'bol' && i % 2 ? 'chrysant' : vorm, x, y, KL[k], s]), ver = VERVUUR.map(([t, x, h, k]) => [t, x, h, KL[k]]);
  // extra: bij de eerste wens, en op oudejaarsavond vanaf de eerste seconde van het jaar
  // de vuurwerkshow van middernacht, op de klok van het geluid: één knal over de hele breedte, dan van links naar rechts omhoog, ringen, palmen, gouden wilgen en telkens meer
  const eerste = nacht ? [[0, 'goud', -0.85, 38, 4, 1.1], [0, 'goud', 0.85, 38, 4, 1.1], [0, 'bol', 0, 42, 2, 1.15], [0, 'chrysant', -0.45, 30, 6, 0.75], [0, 'chrysant', 0.45, 30, 6, 0.75], [1.4, 'bol', -0.9, 29.0, 0, 0.79], [1.9, 'chrysant', -0.6, 30.5, 4, 0.83], [2.4, 'bol', -0.3, 32.0, 1, 0.87], [2.9, 'chrysant', 0, 33.5, 6, 0.91], [3.4, 'bol', 0.3, 35.0, 2, 0.95], [3.9, 'chrysant', 0.6, 36.5, 4, 0.99], [4.4, 'bol', 0.9, 38.0, 3, 1.02], [5.4, 'ring', -0.55, 38, 5, 1.22], [5.4, 'ring', 0.55, 38, 2, 1.22], [6.4, 'goud', 0, 41, 4, 1.6], [6.9, 'chrysant', -0.7, 34, 2, 0.9], [7.4, 'palm', -0.65, 38, 4, 1.28], [7.4, 'bol', 0.2, 40, 0, 1.02], [7.9, 'palm', 0.65, 38, 7, 1.28], [8.4, 'chrysant', 0, 36, 6, 1.34], [8.9, 'ring', -0.8, 36, 3, 1.02], [8.9, 'ring', 0.8, 36, 2, 1.02], [9.4, 'goud', -0.6, 41, 4, 1.34], [9.4, 'goud', 0.6, 41, 4, 1.34], [9.9, 'bol', 0, 37, 5, 1.09], [10.4, 'bol', -0.8, 35, 0, 1.02], [10.65, 'bol', -0.3, 38, 2, 1.02], [10.9, 'bol', 0.3, 38, 1, 1.02], [11.15, 'bol', 0.8, 35, 3, 1.02], [11.4, 'chrysant', 0, 40, 6, 1.54], [12.4, 'goud', -0.35, 41, 7, 1.54], [12.9, 'goud', 0.45, 40, 4, 1.41], [13.4, 'bol', -0.75, 36, 2, 1.02], [14.4, 'goud', -0.8, 40, 4, 1.41], [14.4, 'goud', 0.8, 40, 4, 1.41], [14.4, 'bol', 0, 36, 0, 1.22], [15.4, 'ring', -0.4, 38, 2, 1.15], [15.9, 'ring', 0.4, 38, 3, 1.15], [16.4, 'palm', 0, 40, 4, 1.41], [16.9, 'bol', -0.8, 36, 0, 1.09], [16.9, 'bol', 0.8, 36, 2, 1.09], [17.4, 'chrysant', -0.7, 37, 1, 1.15], [17.9, 'chrysant', 0.7, 37, 5, 1.15], [18.4, 'bol', -0.3, 39, 2, 1.28], [18.9, 'bol', 0.3, 39, 4, 1.28], [19.4, 'goud', 0, 42, 7, 1.6], [19.9, 'chrysant', -0.8, 37, 1, 1.09], [19.9, 'chrysant', 0.8, 37, 3, 1.09], [20.9, 'ring', -0.75, 36, 0, 1.09], [21.4, 'ring', 0.75, 36, 1, 1.09], [21.9, 'chrysant', -0.35, 38, 6, 1.22], [22.4, 'bol', 0.35, 38, 3, 1.22], [22.9, 'palm', -0.6, 39, 4, 1.28], [23.4, 'goud', 0.5, 41, 4, 1.41], [23.4, 'bol', -0.6, 37, 2, 1.15], [24.4, 'chrysant', 0, 40, 6, 1.47]].map(([A, ...q]) => [rekT(A), ...q])
    : [[12, 'goud', -.95, 30, 4, .85], [12, 'goud', .95, 30, 4, .85], [12.5, 'chrysant', 0, 22, 6, .55], [13.5, 'bol', -.9, 27, 7, .7], [14, 'bol', .9, 27, 2, .7], [14.7, 'chrysant', -.95, 28, 4, .7], [15.2, 'chrysant', .95, 28, 6, .7]];
  vuur.push(...eerste, [44.4, 'goud', -.7, 40, 4, 1.05], [44.8, 'chrysant', .7, 39, 6, 1.05], [45.2, 'bol', -.3, 37, 2, .95], [45.6, 'chrysant', -.8, 38, 7, 1], [46, 'goud', .75, 40, 4, 1], [46.4, 'ring', .2, 41, 6, 1], [53, 'chrysant', -.6, 38, 6, 1], [54.5, 'goud', .6, 40, 4, 1], [55.2, 'chrysant', -.7, 39, 7, 1], [48, 'chrysant', .95, 28, 6, .7], [49.5, 'chrysant', -.95, 28, 4, .7], [50.5, 'ring', .95, 28, 6, .7], [59.8, 'chrysant', .85, 30, 6, .9], [61, 'chrysant', -.85, 30, 6, 1], [61.9, 'chrysant', .85, 30, 7, 1], [62.3, 'chrysant', -.5, 36, 6, 1.1], [62.8, 'goud', .5, 40, 4, 1.2]);
  for (let i = 0; i < (nacht ? 22 : 8); i++) ver.push([(nacht ? .1 : 11.6) + i * .5, ((i * .618) % 1) * 1.9 - .95, .03 + ((i * .37) % 1) * .1, [4, 6, 2, 7][i % 4]]);
  const zend = [.05, toonTitel], klap = [nacht ? 0 : 11.45, () => { for (let i = 0; i < 90; i++) { const h = willekeur(0, TAU), k = willekeur(3, 8), z = Math.cos(h) * k; schiet(ster.position, Math.sin(h) * k, willekeur(-1, 6), z > 0 ? -z * .6 : z, pak(['#fff3c4', '#ffd77a', '#ffffff']), willekeur(1, 2.2), willekeur(.3, .6), 0); } }];
  const boek = [klap, ...vuurboek(vuur, ver), ...slotboek(GOUD_), ...(nacht ? [...[-AANLOOP + .1, -10.4].map(t => [t, () => melding.classList.add('weg')]), ...Array.from({ length: 11 }, (_, i) => [i - 10.28, () => luchtTel(10 - i)]), [.75, () => wens(GOUD_, .9, .8, 3, 6.2)], [6.3, () => { dronen.doel = 0; }]]
    : [zend, [10.6, () => wens(GOUD_, 1.5, 11.3, 13, 15.4)], [15.5, () => { dronen.doel = 0; }]])].sort((a, b) => a[0] - b[0]);
  const naar16 = [...later(16), toren(56, 'het jaartal op de toren', .1, .8)].sort((a, b) => a.t - b.t);
  const S = SCRIPT[soort] = { nieuw: true, rad: true, tint: [['#ffc24a', '#fff3d6'], ['#dfe8ff', '#4f7dff'], ['#ffb52e', '#e9efff'], ['#6f9bff', '#ffd46a'], ['#ffd27a', '#8fb4ff'], ['#ffb832', '#fff2cc']].map(p => p.map(k => new THREE.Color(k))), vuur, boek,
    ...(nacht ? { van: -30, uit: -12, boom: [0, 1.4], golf: [0, 2.6], op: [0, 1.6], start: 0, ster: 0, roep: [.1, 49, 60.6],
      opnames: [O(-AANLOOP, 'oudejaarsavond', u => dorpsBegin(u, .5)), opzij(-16.6, 'de laatste seconden'), VRAAGBEELD, ...TELBEELD.map((o, i) => i === 2 ? { ...o, grond: () => [-1, 1].flatMap(s => [[s * 2.75, 14.2, 4.75, 2.2, -3], [s * 4.15, 14.5, .1, 3.4, -2], [s * 5.7, 12.4, 3.05, 2.6, -1]]) } : o), O(0, 'nul', ...wijd, { tekst: 1, salvo: 'dorp', grond: () => dorpGrond() }), O(6.4, 'iedereen juicht', [[.6, 3.7, 17.2], [0, 5, 28], 52, [-.3, 3.9, 16.9], [0, 5.1, 28], 52], [[.7, 4.1, 14.2], [.1, 5.2, 24], 70, [-.3, 4.3, 13.9], [0, 5.3, 24], 70], { salvo: 'publiek', lamp: [0, 5, 18, 26] }), O(9.4, 'vuurwerk boven het plein', ...PLEINLUCHT, { glijd: 1, salvo: 'plein', grond: () => pleinGrond([23.4, 21.6, 20, 18.4, 17, 15.8]) }), toren(13, 'het nieuwe jaar op de toren', .2, .9), { ...opname('heel het dorp', 15), salvo: 'dorp', grond: () => dorpGrond() }, O(17, 'vuurwerk boven de vijver', ...VIJVERLUCHT, { glijd: 1, grond: rondVijver }), ...naar16.filter(o => o.t >= 20).map(metGrond)],
      laser: [[0, 21.6], [56.5, 64]], volk: -36,
      rust: [-AANLOOP, -13.6, -10.4, 0, 22.5, tochtT('elf'), 38, 43.5, 47, 50, 52.5, 58], kerk: [[-30, 0], [-29, 12], [.8, 15], [5.6, 13], [10, 17], [13.5, 15], [20, 16]], juich: [...Array.from({ length: 10 }, (_, i) => [i - 10, -.16, .42]), [0, -.1, 6.1], [6.4, -.1, 6.4], [13, 0, 1.8], [15, 0, 1.8], [17, 0, 4], ...JUICH.filter(q => q[0] > 22)], sprong: [...Array.from({ length: 10 }, (_, i) => [i - 10, 1, .55 + i * .04]), [.05, 9, 1.2], [4.4, 4, 1], [6.4, 7, 1.2], [9.4, 4, 1.1], [14.4, 4, 1], [16.9, 5, 1.1], [19.4, 4, 1.1], ...SPRONG.filter(q => q[0] > 22)] }
    : { van: 0, uit: 0, boom: [10.2, 11.5], golf: [11.4, 14.5], op: [11.45, 13.5], start: 11.45, ster: 11.45, roep: [11.6, 49, 60.6],
      opnames: [opname('dorp van boven', 0), toren(3, 'de torenklok slaat', 0, .5), opzij(6.4, 'het dorp luistert'), toren(9, 'twaalf uur', .55, 1), O(11.2, 'gelukkig nieuwjaar', ...wijd, { tekst: 1 }), ...naar16.map(metGrond)], laser: [[11.45, 21.6], [56.5, 64]], rust: [0, 3, 11.2, 22.5, tochtT('elf'), 38, 45, 47, 58],
      kerk: [[0, 0], [.3, 12], [11.45, 15], [16, 16], [20, 15]], juich: JUICH.filter(q => q[0] > 8), sprong: SPRONG.filter(q => q[0] > 8) }) };
  S.kerk.push([24, 17], [28, 18], [32.9, 14], [36, 15], [40, 16], [44, 17], [47, 13], [49.3, 15], [50.5, 14], [53.6, 13], [57.9, 15], [64, 15]); return S; // het jaartal staat enkel op de toren als de camera er vrij voor staat. In de verre beelden zou de kerstboom ervoor staan, daar schrijven de lichtjes het in de lucht
}
/* Eigen taferelen op de toren: 12 grote klok met cijfers, 13 jaartal, 14 klinkende glazen, 15 zonnestralen, 16 kleurbalken, 17 vuurpijlen, 18 gouden regen */
function maakTorenbeeld() {
  if (feest.kerkN) return; const c = document.createElement('canvas'), at = new THREE.CanvasTexture(c); c.width = 1024; c.height = 256;
  const teken_ = () => { const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 246px "Grenze Gotisch", Georgia, serif'; for (let i = 0; i < 10; i++) g.fillText(String(i), (i + .5) * 102.4, 212, 92); at.needsUpdate = true; }; teken_(); document.fonts?.load('600 90px "Grenze Gotisch"').then(teken_).catch(() => {});
  const oud = feest.kerk, U = oud.material.uniforms; feest.uKl = { value: new THREE.Vector4(0, 0, 0, 0) }; feest.uJ = { value: new THREE.Vector4() };
  const m = new THREE.Mesh(oud.geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: U.uF, uKlok, uK: U.uK, uTijd: U.uTijd, uDeur: feest.uDeur, uAt: { value: at }, uKl: feest.uKl, uJ: feest.uJ }, vertexShader: oud.material.vertexShader,
    fragmentShader: `varying vec3 vP,vN; uniform float uDeur; uniform vec4 uF,uK,uKl,uJ; uniform vec2 uKlok; uniform float uTijd; uniform sampler2D uAt;
      ${KLOKJE}      const vec3 GO=vec3(1.,.66,.13), LG=vec3(1.,.88,.5), ZI=vec3(.78,.87,1.); float r(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); } mat2 dr(float a){ return mat2(cos(a),-sin(a),sin(a),cos(a)); }
      float cijfer(vec2 p,float d){ if(abs(p.x)>.2||abs(p.y)>.5) return 0.; return texture2D(uAt,vec2((p.x/.4+.5+d)/10.,p.y+.5)).a; }
      vec4 goud(vec2 p,float d,float h){ vec2 q=p/h; float a=cijfer(q,d), o=0.; for(int i=0;i<8;i++){ float w=float(i)*.7854; o=max(o,cijfer(q+vec2(sin(w),cos(w))*.022,d)); } float glans=pow(.5+.5*sin((p.x*.6+p.y)*.9-uTijd*2.2),12.); return vec4(mix(vec3(.42,.2,.02),mix(GO,LG,smoothstep(-.4,.45,q.y))+glans*.5,a),max(o,a)); }
      float ster(vec2 p,float s){ vec2 q=abs(p)/s; return clamp((1.-q.x*q.y*26.-max(q.x,q.y))*1.6,0.,1.); }
      vec3 nacht(vec2 p){ vec3 k=mix(vec3(.012,.02,.1),vec3(.03,.075,.27),clamp(p.y/15.,0.,1.)); vec2 q=p*1.15, c=floor(q); float z=r(c); vec2 f=fract(q)-.5-(vec2(z,r(c+5.))-.5)*.5; return k+mix(LG,ZI,step(.5,z))*ster(f,.36)*pow(.5+.5*sin(uTijd*(1.5+z*2.)+z*40.),4.)*step(.35,z)*.9; }
      float glas(vec2 q,out float vocht){ float w=mix(.42,.74,smoothstep(0.,3.,q.y))*sqrt(clamp(q.y*3.+.05,0.,1.)), in_=step(0.,q.y)*step(q.y,3.3); vocht=in_*step(abs(q.x),w-.07)*step(q.y,2.45); float o=in_*smoothstep(.09,.04,abs(abs(q.x)-w)); o=max(o,step(abs(q.x),.07)*step(-2.,q.y)*step(q.y,.12)); return max(o,step(abs(q.x),.62)*smoothstep(.1,.05,abs(q.y+2.))); }
      vec4 taf(float n,vec2 p,float ang,float spits,float b){ float slag=max(pow(1.-fract(b),2.),smoothstep(.7,1.,fract(b)));
        if(n<.5) return vec4(0.);
        if(n<12.5){ vec3 k=nacht(p); float klaar=1.-clamp(uKl.x/10.,0.,1.); if(spits>.5){ float s=fract(ang/6.2832*3.+p.y*.22-uTijd*.12), op=step(p.y,14.+klaar*9.8); return vec4(mix(k,mix(GO,LG,s)*(.55+.45*step(.5,s)),op*smoothstep(.0,.05,s)*smoothstep(.62,.56,s)),.95); }
          vec2 q=p-vec2(0.,10.1); float l=length(q), a=atan(q.x,q.y), h=mod(a/6.2832+1.,1.), uur=floor(h*12.+.5), u=abs(fract(h*12.+.5)-.5)*l*.5236;
          if(l<2.72){ k=mix(vec3(.015,.03,.13),vec3(.06,.11,.34),smoothstep(2.4,0.,l))+GO*uKl.w*.35; float aan=step(uur<.5?12.:uur,uKl.z+.5); k=mix(k,mix(vec3(.2,.16,.12),LG,aan),smoothstep(uur==0.||uur==12.?.17:.1,.05,u)*step(1.75,l)*step(l,2.15)); k=mix(k,GO*(.85+.4*uKl.w),smoothstep(.12,.07,abs(l-2.34))); k=mix(k,LG,step(h,klaar)*smoothstep(.1,.06,abs(l-2.58)));
            vec2 w1=dr(uKl.x*.001745)*q, w2=dr(uKl.x*.000145)*q, w3=dr(uKl.x*.10472)*q; float wz=max(smoothstep(.13,.08,abs(w2.x)+max(0.,w2.y-1.)*.25)*step(-.25,w2.y)*step(w2.y,1.3),smoothstep(.09,.05,abs(w1.x)+max(0.,w1.y-1.5)*.15)*step(-.35,w1.y)*step(w1.y,1.95)); k=mix(k,vec3(1.,.97,.86),max(wz,smoothstep(.22,.17,l))); k=mix(k,vec3(1.,.24,.16),max(smoothstep(.06,.03,abs(w3.x))*step(-.6,w3.y)*step(w3.y,2.05),smoothstep(.22,.17,l))*smoothstep(0.,.05,uKl.x)); }
          else k+=GO*exp(-(l-2.72)*2.2)*(.14+.7*uKl.w);
          if(uKl.y>.5){ vec2 d=p-vec2(0.,5.3); float g=5.6*(1.+.1*uKl.w); vec4 c=uKl.y>9.5?goud(d+vec2(1.05,0.),1.,5.2):goud(d,floor(uKl.y),g); if(uKl.y>9.5){ vec4 e=goud(d-vec2(1.05,0.),0.,5.2); c=mix(c,e,e.a); } k=mix(k+GO*exp(-length(d)*.9)*(.25+.5*uKl.w),c.rgb,c.a); }
          return vec4(k,.96); }
        if(n<13.5){ vec3 k=nacht(p); if(spits>.5){ float s=fract(ang/6.2832*4.+.5); return vec4(mix(k,mix(GO,LG,slag),smoothstep(.06,.0,abs(s-.5)-.2)),.95); } float x=p.x<0.?-1.:1., hoog=step(7.85,p.y); vec2 d=p-vec2(x*1.24,mix(5.35,10.6,hoog)); float dg=hoog>.5?(x<0.?uJ.x:uJ.y):(x<0.?uJ.z:uJ.w); vec4 c=goud(d,dg,5.6+.15*slag); k+=GO*.14*(1.-smoothstep(1.,4.,length(d))); k=mix(k,c.rgb*(1.02+.2*slag),c.a); return vec4(mix(k,GO,smoothstep(.09,.04,abs(abs(p.x)-2.62))),.96); }
        if(n<14.5){ vec3 k=nacht(p); float s=0.; for(float i=0.;i<2.;i++){ vec2 q=vec2(p.x*(1.5+i*.7),p.y*(1.1+i*.5)-uTijd*(1.1+i*.5)), c=floor(q); float z=r(c+i*7.); vec2 f=fract(q)-.5-(vec2(z,.5)-.5)*.6; s+=smoothstep(.05,.0,abs(length(f)-.13*(.6+z*.6)))*step(.45,z); } k+=LG*s*.55*step(6.,p.y+spits*9.); if(spits>.5) return vec4(k,.95);
          float klink=pow(abs(cos(b*.7854)),10.); for(float z=-1.;z<2.;z+=2.){ vec2 q=dr(-z*(.2-.05*klink))*(p-vec2(z*(1.62-.14*klink),5.9))/1.3; float vo, o=glas(q,vo); vec2 bq=vec2(q.x*4.,q.y*2.4-uTijd*2.2), bc=floor(bq); float bel=smoothstep(.28,.12,length(fract(bq)-.5))*step(.55,r(bc+z)); k=mix(k,mix(vec3(.95,.5,.06),LG,smoothstep(0.,2.6,q.y))*(.85+.2*slag)+bel*.7,vo); k=mix(k,vec3(.95,.97,1.),o); }
          k+=LG*ster(p-vec2(0.,10.2),1.5+1.6*klink)*(.5+klink); return vec4(k,.96); }
        if(n<15.5){ vec2 q=p-vec2(0.,spits>.5?14.:.2); float a=spits>.5?ang*4.:atan(q.x,q.y)*7., l=spits>.5?p.y-14.:length(q), st=smoothstep(-.12,.12,sin(a*2.+sin(uTijd*.35)*2.2)), ring=fract(l*.21-b*.125); vec3 k=mix(vec3(.02,.045,.2),mix(GO,LG,smoothstep(3.,13.,l)),st); k=mix(k,ZI,smoothstep(.09,.03,abs(ring-.5))*.75); if(spits<.5&&l<2.4) k=mix(LG,GO,l/2.4)*(.9+.35*slag); return vec4(k,.95); }
        if(n<16.5){ float kol=floor((p.x+2.8)/.7), h=.22+.7*abs(sin(b*1.5708+kol*1.9)*cos(b*.785+kol*.8)); h=max(h,slag*.55)*14.; vec2 f=vec2(fract((p.x+2.8)/.7),fract(p.y/.7))-.5; float blok=smoothstep(.5,.42,abs(f.x)+abs(f.y)); vec3 k=mix(vec3(.16,.34,1.),mix(ZI,GO,smoothstep(5.,9.,p.y)),smoothstep(1.5,4.5,p.y)); if(spits>.5) return vec4(mix(vec3(.02,.04,.17),GO,step(.5,fract(p.y*.5-b*.5))*.9),.95); return vec4(vec3(.015,.025,.1)+k*blok*(step(p.y,h)*.95+.05),.95); }
        if(n<17.5){ vec3 k=nacht(p); for(float i=0.;i<4.;i++){ float t=b*.25+i*.25, c=floor(t), u=fract(t); vec2 m=vec2((r(vec2(c,i))-.5)*3.4,3.+r(vec2(i,c+3.))*(9.+spits*9.)), q=p-m; float l=length(q), R=3.1*(1.-pow(1.-u,2.5)), a=atan(q.x,q.y)/6.2832*18., st=smoothstep(.34,.1,abs(fract(a)-.5)*l*.7); vec3 kl=i<1.?GO:i<2.?ZI:i<3.?LG:vec3(.35,.55,1.); k+=kl*st*(smoothstep(R*.35,R,l)*smoothstep(R+.05,R-.1,l)*1.5+smoothstep(.22,.0,abs(l-R))*1.3)*(1.-u)*1.2; } return vec4(k,.95); }
        vec3 k=nacht(p); float s=0.; for(float i=0.;i<3.;i++){ vec2 q=vec2(p.x*(1.5+i*.6),p.y*(.5+i*.16)+uTijd*(1.5+i*.55)), c=floor(q), f=fract(q); float z=r(c+i*3.); s+=smoothstep(.12,.0,abs(f.x-.2-.6*z))*pow(f.y,2.5)*step(.35,z); } return vec4(k+vec3(1.,.62,.16)*s*2.1,.95); }
      void main(){ if(vN.y>.9||vN.y<-.5) discard; float spits=step(14.05,vP.y), ang=atan(vP.x,vP.z); vec2 p=vec2(spits>.5?ang*max(.2,(23.7-vP.y)*.36):abs(vN.x)>.8?vP.z*sign(-vN.x):vP.x*sign(vN.z),vP.y);
        float w=smoothstep(-.05,.05,uK.z*1.1-.05-vP.y/24.); vec4 k=uK.z>.999?taf(uK.x,p,ang,spits,uF.y):mix(taf(uK.y,p,ang,spits,uF.y),taf(uK.x,p,ang,spits,uF.y),w); float lijn=exp(-pow((uK.z*1.1-.05-vP.y/24.)*22.,2.))*step(.001,uK.z)*step(uK.z,.999);
        float eigen=mix(step(11.5,uK.y)*step(uK.y,13.5),step(11.5,uK.x)*step(uK.x,13.5),uK.z>.999?1.:w), an=max(spits,eigen); vec4 kj=klokje(p-vec2(0.,8.),uF.y); k.rgb=mix(k.rgb,kj.rgb,kj.a*(1.-an));
        gl_FragColor=vec4(k.rgb+vec3(1.,.9,.6)*lijn,k.a*min(1.,uK.w*1.2)*smoothstep(0.,.6,vP.y)*(vN.z>.5?mix(1.,smoothstep(-.1,.35,length(vec2(vP.x,max(vP.y-2.95,0.)))-2.),uDeur):1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  m.position.copy(oud.position); m.renderOrder = 4; m.frustumCulled = false; m.visible = false; feest.kerkN = m; feest.groep.add(m); if (opwarm.af) warmOpnieuw(false); // meteen mee opwarmen
}
// Beeld en geluid starten altijd samen: eerst speelt de muziek, pas dan begint het beeld te lopen
// film: op eigen klok, voor een opname of een proef. soort: 'kerst', 'nieuwjaar' of 'middernacht', anders beslist de kalender
// De klokken staan in showklok.js. rek = hoeveel seconden er in het echt voorbijgaan per seconde van het draaiboek
function zetShowklok(A) { const k = kshow; k.A = A; k.T = rekT(A); k.s = maat(A); k.rek = (rekA(k.T + .01) - rekA(Math.max(0, k.T - .01))) / (k.T > .01 ? .02 : .01 + k.T) || 1; }
function startShow(film, soort) {
  if (kshow.aan || kshow.straks) return; if (kman.soort) stopKman(true); sluitKeuze(); const nacht = soort ? soort === 'middernacht' : magAftellen(), P = nacht || soort === 'nieuwjaar' && periode().soort !== 'nieuwjaar' ? periode(new Date(new Date().getFullYear() + 1, 0, 1)) : periode(new Date(Date.now() + 500));
  if (nacht) kshow.nul = Date.now() + totMiddernacht() * 1000; // middernacht op de echte klok
  kshow.nacht = nacht; kshow.verhaal = verhaalVan(nacht ? 'nieuwjaar' : P.soort); kshow.S = maakScript(nacht || kshow.verhaal === 'nieuwjaar' ? 'middernacht' : P.soort === 'nieuwjaar' ? 'nieuwjaar' : P.soort === 'kerst' ? 'kerst' : 'gewoon'); if (kshow.verhaal) kshow.S = { ...kshow.S, ...kshow.verhaal === 'nieuwjaar' && { van: -NACHTVAN } }; kshow.P = { ...P, geluid: kshow.verhaal ? VERHAAL[kshow.verhaal] : nacht ? NACHTKLANK : OUDGELUID[P.soort] }; if (P.feest) feestWacht = false; $('k-feest').setAttribute('aria-pressed', true); if (film) return beginShow(true);
  kshow.straks = performance.now(); const nr = ++voor.nr, e = voor.el, los = () => { if (nr === voor.nr && voor.naam) { voor.naam = null; hervat(); } };
  const stuk = () => { if (nr !== voor.nr) return; los(); if (kshow.straks) beginShow(); }; // geen geluid mogelijk: dan loopt de show op zijn eigen klok
  dempTrein(true); stil.muziek?.pause(); e.pause(); voor.naam = 'show'; e.onended = los; e.onerror = stuk; e.src = haalShow(kshow.P.geluid).url; if (nacht) e.currentTime = klem(-kshow.S.van - totMiddernacht(), 0, -kshow.S.van - .1); // meteen op de juiste plek in de aanloop
  e.play().then(() => { gemeld = false; }).catch(f => { if (nr !== voor.nr || f?.name === 'AbortError') return; if (f?.name !== 'NotAllowedError') return stuk(); voor.naam = null; kshow.straks = 0; $('k-feest').setAttribute('aria-pressed', false); toonCadeau(); });
}
function beginShow(film) {
  const van = kshow.S.van, T = film || voor.naam !== 'show' ? van && !film && kshow.nacht ? -klem(totMiddernacht(), 0, -van) : van : voor.el.currentTime + van; if (van) kshow.gezien = true;
  melding.classList.add('weg'); Object.assign(kshow, { aan: true, straks: 0, T, A: T, s: T, t: Math.max(0, T), nr: 0, wacht: 0, tel: 0, klok: film ? van : null, sfeer: sfeerNaam, m: 0 }); if (kshow.verhaal) { feestfilm ||= maakFeestfilm({ k: window.kerstdorp, X: FX, THREE, MAAK: { kerst: filmKerst, eindejaar: filmEindejaar, nieuwjaar: filmNieuwjaar, winter: filmWinter } }); feestfilm.start(kshow.verhaal); kshow.film.A = T; kshow.film.proef = !!film; } openCadeau(); $('hint').hidden = true; controls.autoRotate = false; const laat = van && T > -14; kiesSfeer('nacht', true); startOvergang(() => gaNaar('show', true), true); // wie laat aansluit, staat meteen bij de klok
}
function stopShow(klaar) {
  if (!kshow.aan && !kshow.straks) return; const liep = kshow.aan; if (kshow.film) { feestfilm.stop(); kshow.S = SCRIPT.kerst; } kshow.aan = false; kshow.straks = 0; kshow.klok = null; kshow.titel = false; $('showtitel').hidden = true; $('k-feest').setAttribute('aria-pressed', false);
  if (voor.naam === 'show') { stopVoor(); hervat(); } if (!liep) return; paar.naFeest = true; // na het feest staat hij meteen op het podium
  voor.el.playbackRate = 1; kshow.tel = 0; bord.oud = ''; pijlen.length = klaar ? pijlen.length : 0; dronen.doel = 0; if (kshow.sfeer !== sfeerNaam && (sfeerNaam === 'nacht' || kshow.verhaal)) kiesSfeer(kshow.sfeer); if (zicht === 'show') gaNaar('dorp');
}
/* Weigert de browser geluid voor de eerste aanraking? Dan wacht de show in een cadeau: openen start beeld en muziek samen */
const cadeau = $('cadeau');
function toonCadeau() { if (!cadeau.hidden) return; if (opwarm.af) warmOpnieuw(false); clearTimeout(cadeau.weg); cadeau.zelf = false; zetWens(periode()); cadeau.classList.remove('open'); cadeau.querySelectorAll('i').forEach(q => q.remove()); cadeau.hidden = false; document.body.classList.add('cadeau'); cadeau.focus({ preventScroll: true }); }
function zetWens(P) { const nacht = magAftellen(); cadeau.classList.toggle('goud', nacht || P.soort === 'nieuwjaar'); cadeau.classList.toggle('lang', nacht); cadeau.querySelector('.groet').textContent = nacht ? 'Klaar voor middernacht?' : P.groet; cadeau.querySelector('.open').textContent = nacht ? 'Tik hier' : 'Open je cadeau';
  cadeau.setAttribute('aria-label', nacht ? 'Klaar voor middernacht? Tik hier en tel mee af naar het nieuwe jaar' : `${P.groet} Open je cadeau, de ${P.naam} start met muziek`); }
function openCadeau() {
  if (cadeau.hidden || cadeau.classList.contains('open')) return; document.body.classList.remove('cadeau'); if (document.activeElement === cadeau) { if (cadeau.toets) $('k-feest').focus({ preventScroll: true }); else cadeau.blur(); } if (rustig) { cadeau.hidden = true; return; }
  for (let i = 0; i < 34; i++) { const q = document.createElement('i'), h = i * 2.4, v = 90 + (i * 53) % 150; q.style.cssText = `--x:${Math.round(Math.sin(h) * v)}px;--y:${Math.round(Math.cos(h) * v - 90)}px;--k:${['#ffd46a', '#fff8f2', '#d8263a', '#4aa36f'][i % 4]};--s:${8 + i % 4 * 4}px`; cadeau.querySelector('.doos').append(q); }
  cadeau.classList.add('open'); cadeau.weg = setTimeout(() => { cadeau.hidden = true; }, 1000);
}
cadeau.onclick = e => { cadeau.toets = e?.detail === 0; if (!cadeau.classList.contains('open')) startShow(); };
{ let van_ = null; cadeau.addEventListener('touchstart', e => { const q = e.touches[0]; van_ = [q.clientX, q.clientY]; }, { passive: true }); cadeau.addEventListener('touchend', e => { const q = e.changedTouches[0]; if (van_ && Math.hypot(q.clientX - van_[0], q.clientY - van_[1]) > 10) cadeau.onclick(); van_ = null; }); } // ook een veeg opent het cadeau
/* Op 25 en 26 december en van 1 tot 6 januari opent het dorp met de show, maar enkel de eerste keer dat je die dag komt. Daarna start ze met de knop Feest. En ook als de klok middernacht slaat */
const FEESTDAG = 'kerstdorp-feestdag', dagNu = (nu = new Date()) => [nu.getFullYear(), nu.getMonth() + 1, nu.getDate()].join('-'); let feestDag = ''; try { feestDag = localStorage.getItem(FEESTDAG) || ''; } catch { /* dan onthoudt enkel dit bezoek het */ }
function feestGehad(dag = dagNu()) { if (window.__stil || feestDag === dag) return; feestDag = dag; try { localStorage.setItem(FEESTDAG, dag); } catch { /* dan onthoudt enkel dit bezoek het */ } }
let feestWacht = false, laatsteTik = -1e9; for (const n of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(n, e => { if (n !== 'pointermove' || e.buttons) laatsteTik = performance.now(); }, { passive: true });
try { if (sessionStorage.getItem('kerstdorp-gezien') && window.aftellen().feest) feestGehad(); sessionStorage.removeItem('kerstdorp-gezien'); } catch { /* opslag niet beschikbaar */ }
const magVanzelf = () => window.aftellen().feest && feestDag !== dagNu() && !window.__stil; feestWacht = magVanzelf();
document.addEventListener('visibilitychange', () => { if (!document.hidden && magVanzelf()) feestWacht = true; }); // de app bleef open staan en het is een nieuwe feestdag
const bezet = () => kshow.aan || kshow.straks || !cadeau.hidden || slee.t >= 0 || ['markt', 'slee', 'kerstman', 'kman', 'binnen'].includes(zicht) || !keuze.hidden || !!voor.naam || vingers.size > 0 || performance.now() - laatsteTik < 2500;
function zetFeestdag() {
  const P = periode(), rest = totMiddernacht(), nacht = magAftellen(rest), nu = P.soort + P.feest + nacht; STEM.show = haalShow(geluidVan(P)); haalShow(geluidVan(periode(new Date(Date.now() + 6e5)))); if (rest < 600) { haalShow(NACHTKLANK); maakScript('middernacht'); } else if (P.soort === 'nieuwjaar') maakScript(rustig ? 'nieuwjaar' : 'middernacht'); // wat straks nodig is, ligt tien minuten vooraf klaar
  if (nu !== wasPeriode) { // middernacht: een andere wens, en op een feestdag de show
    wasPeriode = nu; zetWens(P); const loopt = kshow.S?.van && (kshow.aan || kshow.straks); // wie al mee aftelt, zit goed
    if (nacht) { if (bezet() && cadeau.hidden) meld('Bijna middernacht! Kom naar het dorp en tel mee af', 6000); } else if (!loopt) { feestWacht = magVanzelf() && cadeau.hidden; if (feestWacht && bezet()) meld(`${P.groet} De ${P.naam} begint zo meteen`, 6000); }
    if (!P.feest && cadeau.zelf && !cadeau.hidden) { cadeau.hidden = true; document.body.classList.remove('cadeau'); }
  }
  if (nacht && rest > .8 && !document.hidden && !bezet() && performance.now() - overgeslagen > 6e4) startShow(); // mag het geluid nog niet, dan verschijnt het cadeau
  if (feestWacht && STEM.show.klaar && !document.hidden && !bezet()) { feestWacht = false; kshow.gezien = true; toonCadeau(); cadeau.zelf = true; }
  if (P.feest && (kshow.aan || cadeau.zelf && !cadeau.hidden && !laadbeeld && !buiten)) feestGehad(); // wie het cadeau of de show vandaag al zag, krijgt ze niet nog eens vanzelf. Op het startscherm telt het nog niet
}
const kSter = ster.children[0].material.color.clone();
// De gloed van de ster in de show: een warme halo met stralen die traag draaien. Enkel zichtbaar op haar eigen moment, daarna dooft ze zacht uit
const sterGloed = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTijd, uG: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*vec2(length(modelMatrix[0].xyz)); c.z-=.35; gl_Position=projectionMatrix*c; }',
  fragmentShader: `varying vec2 vU; uniform float uTijd,uG; void main(){ float r=length(vU); if(r>1.) discard; float a=atan(vU.y,vU.x), rand=pow(1.-r,2.); float s1=pow(.5+.5*cos(a*9.+uTijd*.35),9.), s2=pow(.5+.5*cos(a*14.-uTijd*.28+1.7),14.); float straal=(s1*.8+s2*.55)*pow(1.-r,1.35)*smoothstep(.04,.2,r); float halo=exp(-r*r*16.)*1.1+exp(-r*4.2)*.42; vec3 k=mix(vec3(1.,.62,.2),vec3(1.,.93,.72),exp(-r*5.)); gl_FragColor=vec4(k*(halo*rand+halo*.25*rand+straal*.75)*uG,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` })); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); return m; })();
function luisterKlok(k, dt, van) { // waar zit het geluid: beeld en vuurwerk volgen altijd wat je hoort. k.A = de vorige stand, van = hoeveel aanloop er voor nul zit
  const e = voor.el; if (voor.naam !== 'show') return k.A + dt; // zonder geluid loopt de show op zijn eigen klok
  if (!e.paused) { kshow.wacht = 0; if (van && kshow.nacht && k.A + dt < -.3) return gelijkMetKlok(e, van); if (e.playbackRate !== 1) e.playbackRate = 1; return klokNa(k.A, dt, e.currentTime + van); }
  if (!document.hidden && !e.ended) { if (!kshow.wacht) e.play().catch(() => {}); if ((kshow.wacht += dt) > 3) { voor.nr++; voor.naam = null; } return k.A; } // valt het geluid even weg, dan wacht het beeld mee
  return document.hidden ? k.A : k.A + dt;
}
let feestfilm = null; const VERHAAL = { kerst: 'film-kerst', eindejaar: 'film-eindejaar', nieuwjaar: 'film-nieuwjaar', winter: 'film-winter' }, OUDGELUID = { kerst: 'show', eindejaar: 'show-eindejaar', nieuwjaar: 'show-nieuwjaar', winter: 'show-winter' }, verhaalVan = soort => VERHAAL[soort] && !rustig ? soort : null, geluidVan = P => verhaalVan(P.soort) ? VERHAAL[P.soort] : OUDGELUID[P.soort]; // welke periode heeft een eigen verhaal, en met welk geluid
function filmTik(dt) { // net voor elke tik: zet het verhaal op de juiste tijd en op de juiste opname
  const Q = kshow.film; if (!Q || !kshow.aan) return; if (!Q.proef) { Q.A = luisterKlok(Q, dt, Q.V.van || 0); if (Q.A >= feestfilm.duur - .03) { stopShow(true); meld(kshow.P.show[1], 3000); return; } } feestfilm.naar(Q.A, dt);
}
function zetKerstshow(dt) {
  const k = kshow; if (k.straks) { // wachten tot de muziek echt loopt
    const w = performance.now() - k.straks, e = voor.el; if (!e.paused && e.currentTime > 0) beginShow(); else if (w > 12000) { voor.nr++; voor.naam = null; e.pause(); beginShow(); } else if (w > 1500 && !k.meld) { k.meld = true; meld('De show wordt klaargezet', 9000); }
  } else k.meld = false;
  if (k.aan) {
    const van = k.S.van, DRAAIBOEK = k.S.boek; if (k.klok !== null) k.A = k.klok; else k.A = luisterKlok(k, dt, van);
    zetShowklok(k.A);
    k.t = Math.max(0, k.T);
    if (k.nr > 0 && k.T < DRAAIBOEK[k.nr - 1][0] - .5) k.nr = 0; while (k.nr < DRAAIBOEK.length && DRAAIBOEK[k.nr][0] <= k.T) { const [t, f] = DRAAIBOEK[k.nr++]; if (k.T - t < .6) f(); } // wie vooruitspoelt, slaat over
    if (k.titel && k.T > 2.15) { k.titel = false; $('showtitel').classList.add('uit'); }
    if (k.t >= SHOW.eind && !k.film) { stopShow(true); meld(k.P.show[1], 3000); }
  }
  k.m = naarDoel(k.m, k.aan && !k.S.dag ? 1 : 0, dt * (k.aan ? 6 : 2.2)); if (!k.aan && k.m < .01) k.m = 0;
  if (!k.m) { if (k.vuil) { k.vuil = false; uT1.value.set(0, 0, 0, 0); uT2.value.set(0, 0, 0, 0); ster.children[0].material.color.copy(kSter); bundels.visible = lasers.mesh.visible = feest.groep.visible = sterGloed.visible = false; opnameNu = null; for (const q of [kLoop, kMolen]) q[0].value.set(0, 0, 0, 0); k.dans = k.kijk = k.arm = 0; pasSfeerToe(); } return; }
  k.vuil = true; const t = k.T, S = k.S, rond4 = x => ((x % 4) + 4) % 4, tel = (k.s - SHOW.muziek) / .5, zacht = rustig ? .4 : 1, golf = glad(...S.golf, t), slagU = ((tel % 2) + 2) % 2, slagP = Math.max(0, 1 - slagU * .9, glad(1.4, 2, slagU)); // zacht aanzwellen naar de tel: een harde sprong leest als flikkeren
  // lichten: uit, boom van onder naar boven, golf naar buiten, patronen op de maat
  const tm = t < 12 ? t : k.s, deel = Math.max(0, t < 12 ? rond4(Math.floor((t - 12) / 4)) : Math.floor((tm - 12) / 4)), patroon = [0, 1, 2, 3, 1, 0, 3, 2, 0, 0, 0, 0, 0][Math.min(12, deel)], tint = S.tint[t < 28 ? [0, 1, 2, 3][Math.min(3, deel)] : t < 36 ? 4 : t < 44 ? 1 : 5], wissel = glad(0, .5, rond4(tm - 12)) * (1 - glad(3.6, 4, rond4(tm - 12))), sterk = t < S.start ? 0 : (t < 28 ? .9 : t < 44 ? .55 : .42) * glad(S.start, S.start + 1, t) * (1 - glad(59.5, 61.5, t)) * wissel * zacht;
  uT1.value.set(k.m, glad(.3, 4, t - S.uit) * .999 + (t - S.uit > 4 ? .2 : 0), golf * 74, meng(-1, 14, glad(S.boom[0], S.boom[1] + .2, t) ** .9)); uT2.value.set(sterk, tel, patroon, S.boomUit || t > S.boom[0] - .25 && t < S.golf[1] + .5 ? 1 : 0); uTA.value.copy(tint[0]); uTB.value.copy(tint[1]);
  const donker = glad(.6, 4, t - S.uit) * (1 - glad(...S.op, t)) * k.m, vuurT = glad(27, 29, t) * (1 - glad(60, 63, t)) * k.m;
  renderer.toneMappingExposure = sfeer.belicht * (1 - .34 * donker - .1 * vuurT); { const fl = Math.min(1, fz.intensity / 900) * k.m; hemi.intensity = sfeer.hi * 1.6 * (1 - .3 * donker) * (1 + .3 * fl); hemi.color.copy(sfeer.hs).lerp(fz.color, .5 * fl); } // de sneeuw, de daken en het publiek kleuren mee met het vuurwerk
  puntLichten.forEach((l, i) => { const d = Math.hypot(l.position.x, l.position.z), uit = 1 - glad(.4 + i * .5, 1.1 + i * .5, t - S.uit), aan = glad(0, 1, (golf * 74 - d) / 4), f = Math.max(uit, aan) * (1 + (t > S.start ? slagP * .28 * zacht * sterk : 0)); l.intensity = l.userData.i * sfeer.punt * meng(1, f, k.m) * (1 - .52 * sterk * k.m);
    l.userData.k ||= l.color.clone(); l.color.copy(l.userData.k).lerp(kLicht.copy(tint[0]).lerp(tint[1], .5 + .5 * Math.cos(Math.PI * tel * .5 + i * 1.7)), Math.min(1, sterk * .72) * k.m); });
  // rijdt de camera voor de trein mee, dan liggen de dwarsliggers onder de sneeuw: donkere balken die met tien per seconde voorbijschieten lezen als een stroboscoop
  { const q = trein.bielzen, onder = kshow.aan && zicht === 'show' && opnameStraks().naam === 'feesttrein'; if (onder !== !!q.userData.onder) { q.userData.onder = onder; q.position.y = onder ? -.105 : 0; q.updateMatrix(); q.updateMatrixWorld(true); if (onder) q.material.color.set('#f4f6fd'); else q.material.color.copy(trein.biels); } }
  { // filmlamp: een bestaande lamp schuift voor deze opname naar het onderwerp
    const l = puntLichten[4], L = kshow.aan && zicht === 'show' && opnameStraks().lamp; l.userData.p ??= l.position.clone(); if (L) { if (L[0] === 'mee') { l.position.copy(camera.position); l.position.y += .5; } else l.position.set(L[0], L[1], L[2]); l.color.set('#ffd9a8'); l.intensity = L.at(-1); } else if (l.userData.filmt) l.position.copy(l.userData.p); l.userData.filmt = !!L; }
  { const o = kshow.aan && zicht === 'show' ? opnameStraks() : null; if (o?.licht) renderer.toneMappingExposure *= meng(1, o.licht, k.m); }
  hemel.uPool.value = (sfeer.ster > .5 ? (sfeer.ster - .5) * 2 : 0) * meng(1, t < S.start ? 1 - .8 * glad(1, 5, t - S.uit) : meng(1, .3, glad(27, 31, t)) * (.8 + .2 * Math.cos(tel * Math.PI / 4)) + glad(61, 64, t) * .7, k.m);
  const straal = glad(S.start, S.start + 2, t) * (1 - glad(59.5, 62, t)) * k.m * (t < 28 || S.laser && t > 56.5 ? 1 : t < 46 ? .5 : .3) * (rustig ? .5 : 1) * sfeer.ster + (S.van ? .75 * glad(-13.6, -1, t) * (1 - glad(0, 2, t)) * k.m * sfeer.ster : 0); bundels.visible = straal > .01; // zoeklichten achter het dorp zwaaien traag mee
  lasers.groot = opnameNu?.salvo === 'dorp' ? 1 : 0; const laserN = S.laser ? S.laser.reduce((a, [v, e]) => Math.max(a, glad(v - .02, v + .12, t) * (1 - glad(e - 1.8, e, t))), 0) : 0, laserT = S.van && t < 0 || laserN > 0 ? lasers.zet(t, k.m * sfeer.ster, rustig, dronen.groep.visible ? dronen.a : 0, laserN, k.A - rekA(S.laser?.[0][0] || 0)) || lasers.op : (lasers.mesh.visible = false, lasers.op = 0); if (laserT > .004) { // de brede bundels en de kleur op de sneeuw groeien mee naar nul
    if (dronen.groep.visible) { const c = camera; vV.copy(dronen.groep.position).project(c); const h = dronen.breed * dronen.groep.scale.x / (2 * Math.tan(c.fov * Math.PI / 360) * dronen.groep.position.distanceTo(c.position)); lasers.uVak.value.set(vV.x, vV.y, h / c.aspect * 1.25, h * 1.8); }
    { const w = t < 0 ? 1 : .45; hemi.color.lerp(lasers.kleur, .42 * laserT * w); hemi.intensity *= 1 + laserT * (.35 + .5 * lasers.puls) * w; } }
  if (bundels.visible) { bundels.children.forEach((b, i) => { const zij = i < 4 ? -1 : 1, q = i % 4; b.rotation.set(-.12 + .12 * Math.sin(tel * .3 + q), 0, zij * (.1 + q * .16 + (.16 + q * .03) * Math.sin(tel * Math.PI / 8 + q * .7))); b.material.uniforms.uK.value.copy(laserT > .004 && (t < 0 || i % 2 === 0) ? lasers.kleur : i % 2 ? tint[0] : tint[1]); b.material.uniforms.uS.value = straal * (.7 + .3 * Math.cos(Math.PI * tel * .5 + i)); }); }
  const flitsS = t > S.ster ? 1 + .7 * Math.exp(-(t - S.ster) * 1.2) : .1 + .9 * (1 - glad(.5, 2, t - S.uit)); ster.children[0].material.color.copy(kSter).multiplyScalar(meng(1, flitsS, k.m)); { const A = k.S.van ? t : k.A, g = k.m * (k.S.van ? demp(t, -.1, .4, 2, 4) : demp(A, 11.35, 11.9, 14.6, 17)) * (.9 + .1 * Math.sin(uTijd.value * 5.1)); sterGloed.visible = g > .01; if (g > .01) { sterGloed.position.copy(ster.position); sterGloed.scale.setScalar(5.5 + 3.5 * glad(11.4, 13.4, A)); sterGloed.material.uniforms.uG.value = g; } }
  // publiek: kijken naar de boom, meetellen, dansen
  k.kijk = glad(1.5, 3.5, t - S.uit) * (1 - glad(61, 63, t)) * k.m; k.arm = S.juich.reduce((a, [q, van, tot]) => Math.max(a, demp(t - q, van, van + .28, tot, tot + .55)), 0) * k.m;
  k.dans = t < S.start ? 0 : t < 28 ? 1 : t < 44 ? .45 : t < 60.5 ? .85 : 0;
  uRook.value.copy(sfeer.rook).lerp(tint[0], sterk * .5 * k.m); zetFeest(dt, k, t, tel, zacht); if (dt > 0) { feestVuur(dt, t, tel); grondSalvo(t, tel); }
  uVlok.value.copy(sfeer.vlok);
}
const kLicht = new THREE.Color(), bundels = new THREE.Group(), bundelMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 0 }, uK: { value: new THREE.Color() } },
  vertexShader: 'varying float vH,vR; void main(){ vH=position.y/64.; vec4 mv=modelViewMatrix*vec4(position,1.); vR=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz))); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'varying float vH,vR; uniform float uS; uniform vec3 uK; void main(){ float a=pow(vR,2.2)*pow(1.-vH,1.5)*smoothstep(0.,.04,vH)*uS*.1; gl_FragColor=vec4(uK*a,1.);\n#include <colorspace_fragment>\n gl_FragColor=vec4(gl_FragColor.rgb*smoothstep(0.,.1,a+.02),1.); }' });
{ const g = new THREE.CylinderGeometry(5.2, .35, 64, 24, 8, true).translate(0, 32, 0); for (let i = 0; i < 8; i++) { const m = bundelMat.clone(); m.uniforms = { uS: { value: 0 }, uK: { value: new THREE.Color() } }; const b = new THREE.Mesh(g, m); b.position.set((i < 4 ? -1 : 1) * (7 + (i % 4) * 5), 1, -24 - (i % 2) * 5); b.frustumCulled = false; b.renderOrder = 5; bundels.add(b); } bundels.visible = false; scene.add(bundels); }
const lasers = maakLasers({ THREE, scene, uTijd, uSchaal, hoogte }); // enkel voor de laatste halve minuut van het jaar, zie laser.js
const kGoud = new THREE.Color('#ffd877');

/* ---------- Reizigers en dienstregeling, zie station.js ---------- */
const slagbomen = maakSlagbomen({ Bouw, mergeGeometries, scene, dorp: overwegBouw, SPOOR, trein, extra, strik, popMat, camera, geluid, hoorbaar: () => !treinStil() && !kshow.aan && !kman.soort, oversteken: [ // de hoofdweg, en het voetpad naast het station
  { a: 0, kruis: true, planken: 2.05, bomen: [[2.5, 2.25, 2.35], [-2.5, 2.25, 2.35], [2.5, -2.0, 2.35], [-2.5, -2.0, 2.35]] }, { a: STATION + 14.1 / SPOOR, kruis: true, bomen: [[1.65, 2.25, 1.5], [-1.65, 2.25, 1.5], [1.65, -2.0, 1.5], [-1.65, -2.0, 1.5]] }] });
slagbomen.oversteken.forEach((o, nr) => { for (const [q, w] of o.bomen) { const h = o.a + q / SPOOR; raakvlak('slagboom', .9, 2.6, .9, Math.sin(h) * (SPOOR + w), 0, Math.cos(h) * (SPOOR + w), o.a, { laag: 1, nr }); } });
overwegBouw.klaar(scene, true, vastMat);
leefStation(station, { springt, kant, tint: () => [uTA.value, uTB.value, uT1.value.x > 0 ? klem(uT1.value.x * uT2.value.x, 0, 1) : 0, uT2.value.y], stoffen: [popMat, figuur.hoofd.material, vastMat], lampwaarden: { uTijd, uSchaal, uLamp, uT2 }, nacht: () => sfeer.ster, Bouw, scene, popMat, SPOOR, A: STATION, trein, extra, camera, mensen, elfen, H, HAND, VOET, grijp, reik, blik, wuif, staat, rustArmen, klapt, gebaar, lacht, wijst, kantZ, kantY, zetBeen, elfHandWereld, wil, omvat, draagtPak, elfZwaai, eT, meng, glad, klem, demp, ruis1, schiet, willekeur, hinder: () => { if (!hinder) kaartHinder(); return hinder; }, hoogte, kshow, uDans, opkijk, zetOpkijk, geluid, hoorbaar: () => zicht === 'trein' || uTijd.value - treinGeroepen < 45, stil: omroep => treinStil(omroep) || !navigator.userActivation?.hasBeenActive && !!navigator.userActivation, klinkt: treinKlinkt });
/* ---------- Tijd ---------- */
let klokTik = 0, wasPeriode = periode().soort + periode().feest + magAftellen(); zetWens(periode());
const basisSter = new V3(0, 12.5, 0), naarDoel = (nu, doel, v) => nu + (doel - nu) * Math.min(1, v);
function werkBij(dt) {
  uTijd.value += dt; const t = uTijd.value, m = stil.muziek;
  zetSfeer(dt); zetKerstshow(dt); zetTv(); kmanVroeg(dt); extra.feest = naarDoel(extra.feest, kshow.dans, dt * 1.6); if (extra.feest < .004) extra.feest = 0;
  uDans.value = extra.feest * (rustig ? .35 : 1); hemel.uGek.value = extra.feest * (kshow.aan ? .12 + .3 * demp(kshow.t, 12, 16, 25, 29) : .12);
  // maat: volg de muziek als die speelt, anders een eigen tempo
  { const volg = (tel, T, k) => { const mis = tel - uSlag.value; uSlag.value += Math.max(0, dt / T + (mis - 2 * Math.round(mis / 2)) * Math.min(1, dt * k)); }, e = voor.el; // de maat loopt nooit achteruit
    if (kshow.aan) volg((kshow.s - SHOW.muziek) / .5, .5, 4); else if (voor.naam === 'dans') { if (e.currentTime > 0) volg(e.currentTime / POLKA.tel, POLKA.tel, 8); else uSlag.value += dt / POLKA.tel; }
    else if (/^(koor|draai)/.test(voor.naam || '') && !e.paused && e.currentTime > 0) { let [n, M_, T] = liedVan(voor.naam).telOp(e.currentTime); if (T < .35) { n /= M_; T *= M_; } const mis = n - uSlag.value; uSlag.value += Math.max(0, dt / T + (mis - Math.round(mis)) * Math.min(1, dt * 4)); } // het kerstkoor en het orgeltje hebben hun eigen maat
    else if (m && !m.paused && !m.muted && m.currentTime > 0 && stil.lied >= 0) { const T = LIEDJES[stil.lied].tel; volg((m.currentTime - INZET) / T, T, 3); } else uSlag.value += dt / .6; }
  extra.storm = naarDoel(extra.storm, sneeuwStand === 2 ? 1 : 0, dt * 1.2); uWind.value += dt * (1 + extra.storm * 2.5);
  uDrift.value.y += dt * (1 + extra.storm * 2.2); uDrift.value.x += dt * (.55 + extra.storm * 13);
  // De trein rijdt om 22,7 s door het beeld, maakt een ronde en komt dan het station binnen. Hij stopt nergens anders dan juist aan het perron, zie station.js
  const over = kshow.aan && kshow.t > .3 && kshow.t < 22.2 ? 22.7 - kshow.t : 0;
  if (over) { if (trein.voor !== -.12) { trein.voor = -.12; let d = (((-.12 - trein.hoek) % TAU) + TAU) % TAU; while (d / over < .15) d += TAU; trein.doel = trein.hoek + d; } extra.trein = naarDoel(extra.trein, klem((trein.doel - trein.hoek) / over / trein.snelheid, 0, 5.4), dt * 1.8); }
  else { trein.voor = null; extra.trein = kshow.aan && kshow.t >= 22.2 ? showHalte(dt) ?? station.showtrein(dt) : (station.T.fase === 'rijdt' && EG.aan && (HALTE.fase || !station.T.roep) ? halteRijdt(dt, 1 + extra.feest * 1.3, trein, extra, HALTE.A + (trein.delen.at(-2).achter + trein.delen.at(-1).achter) / 2 / SPOOR, n => { if (!treinStil() && (zicht === 'trein' || zicht === 'halte' || Math.hypot(camera.position.x - Math.sin(HALTE.A) * 40, camera.position.z - Math.cos(HALTE.A) * 40) < 26)) geluid(n); }) : null) ?? station.rijdt(dt, (1 + extra.feest * 1.3) * haltHaast(dt)); }
  if (over || kman.soort === 'verhaal' && film.F.trein) station.spoed(); if (HALTE.fase && (kshow.aan && !(kshow.A > 40 && kshow.A < 62) || kman.soort === 'verhaal' && film.F.trein)) halteWeg();
  if (kman.soort === 'verhaal' && film.F.trein) { trein.thuis ??= trein.hoek; trein.hoek = film.F.trein.a; extra.trein = film.F.trein.v; } else { if (trein.thuis !== undefined) { trein.hoek = trein.thuis; trein.thuis = undefined; extra.trein = 1; } trein.hoek += trein.snelheid * extra.trein * dt; } zetTrein(); slagbomen.zet(dt); uTrein.value.set(trein.hoek, trein.snelheid * extra.trein, SPOOR);
  extra.paardFase += dt * 2 * extra.carrousel; { // tijdens de show regelt de molen zijn tempo heel licht bij: om 25 s rijden er drie kinderen naar de camera toe
    const vaart = .38 * extra.carrousel, rest = 25 - kshow.t; let bij = 0; if (kshow.aan && kshow.t > 13 && rest > .3) { const d = MOLENBEELD - (draaimolen.rotation.y + vaart * rest); bij = klem((d - Math.PI * Math.round(d / Math.PI)) / rest, -.16, .16); } draaimolen.rotation.y += dt * (vaart + bij); }
  draaimolen.paarden.forEach((p, i) => p.position.y = 1.7 + Math.sin(extra.paardFase + i * 1.6) * .28); // voor de ruiters
  zetRij(dt, t); koor.stap(dt); kermis.zet(dt, t, kman.soort === 'verhaal' && [0, 3, 4].includes(kman.verhaal)); /* Stip, Pim en het treintje spelen zelf op of vlak bij deze plek */ zetPosters(dt); station.stap(dt); dempTrein(); if (kanZacht && stil.muziek) { const w = voor.naam ? .55 : 1, v = stil.muziek.volume; if (v !== w) stil.muziek.volume = klem(v + klem(w - v, -dt * 2, dt * 1.2), 0, 1); } /* waar het toestel het toelaat, klinkt het liedje zacht onder een stem */ zetZicht(); zetMensen(t); if (kman.soort === 'verhaal') film.na(); zetPaar(t, dt); zetVeren(dt); zetCadeaus(dt); zetVuurwerk(dt); zetSlee(dt); zetElfen(t, dt); zetStokken();
  extra.molen = naarDoel(extra.molen, 1 + extra.storm * 2.5 + extra.feest * 2.2 + (t < extra.molenTot ? 2 : 0), dt * .7); extra.carrousel = naarDoel(extra.carrousel, 1 + (voor.naam === 'draai' ? .6 : extra.feest * .4), dt * .8); // hooguit 6 toeren per minuut
  wieken.rotation.z -= dt * .42 * extra.molen;
  if (kshow.aan && kshow.T > -.5 && kshow.T < 2.5) ster.rotation.y = .3 * Math.sin(kshow.T * 1.1 - .6); else ster.rotation.y += dt * (.5 + extra.feest * 2.5); /* in de openingstitel kijkt de ster naar de camera */ vervorm(basisSter, 22, 0, 0, ster.position);
  for (const [, , g] of wijzers) vervorm(g.userData.rust, 15, 0, -17.5, g.position);
  bord.groep.rotation.x = Math.sin(uWind.value * 1.3) * (.035 + extra.storm * .12);
  { // sneeuwman: springt na een tik en wiegt mee tijdens de show
    let s = 1, y = 0, plet = 0; if (extra.sprong >= 0) { extra.sprong += dt / 1.8; const u = extra.sprong, h = Math.abs(Math.sin(u * Math.PI * 3)); y = h * 1.6 * (1 - u); plet = (1 - h) * .22 * (1 - u); sneeuwman.rotation.y = .5 + glad(0, .7, u) * TAU; if (u >= 1) { extra.sprong = -1; sneeuwman.rotation.y = .5; } }
    const d = Math.sin(uSlag.value * TAU) * extra.feest; sneeuwman.position.y = y + Math.abs(Math.sin(uSlag.value * Math.PI)) * .5 * extra.feest; sneeuwman.scale.set(s * (1 + plet * .5 - d * .05), s * (1 - plet + d * .09), s * (1 + plet * .5 - d * .05)); sneeuwman.rotation.z = Math.sin(uSlag.value * Math.PI) * .16 * extra.feest + Math.sin(t * .9) * .015;
  }
  uSneeuw.value = naarDoel(uSneeuw.value, sneeuwStand ? .55 + .45 * extra.storm : 0, dt * 1.6);
  if (vonk.vers) { // enkel de nieuwe vonken doorsturen
    for (const k in vonk.a) { const a = vonk.a[k], z = a.itemSize; if (a.updateRanges.length > 200) { a.clearUpdateRanges(); a.addUpdateRange(0, vonk.n * z); } else if (vonk.aantal < vonk.n) { const e = vonk.van + vonk.aantal; a.addUpdateRange(vonk.van * z, (Math.min(e, vonk.n) - vonk.van) * z); if (e > vonk.n) a.addUpdateRange(0, (e - vonk.n) * z); } a.needsUpdate = true; }
    vonk.vers = false; vonk.van = -1; vonk.aantal = 0;
  }
  zetZegger(t); zetKman(dt); wegwijzers.kermis = kermis.groep; wegwijzers.beurt(); zetKerk(dt); zetCamera(dt); kerk.na(dt); if (kshow.aan && zicht === 'show' && opnameNu?.lamp?.[0] === 'mee') { const l = puntLichten[4]; l.position.copy(camera.position); l.position.y += .5; } zetDronen(dt); station.licht(); filmNa(); zetWaar(dt); zetLees(dt); zetWolk();
  if ((klokTik -= dt) < 0) { klokTik = .25; zetKlok(); zetUurwerk(); station.klok(); zetBord(); zetFeestdag(); } else if (bordStand() !== null || bord.vuur?.aan) zetBord();
}
await adem(29);
/* ---------- Opwarmen: wat pas later in beeld komt, ligt vooraf al klaar op de grafische kaart ---------- */
// In kleine stapjes, vlak voor het gewone beeld: shaders op de achtergrond laten vertalen en elk verborgen ding een keer tekenen op 1 punt van het scherm.
// Het gewone beeld gaat er meteen overheen. Werkt voor alles wat in de scene staat, dus ook voor wat er later nog bij komt
const opwarm = { rij: null, taken: [], gehad: new WeakMap(), progs: new WeakSet(), cam: new THREE.PerspectiveCamera(), begin: 0, wacht: 0, tik: 0, af: false }, WARMLAAG = 30;
const SHOWTEKST = () => [['3'], ...(rustig ? [['2'], ['1']] : []), ...periode().lucht, ...periode().slotlucht, ...totMiddernacht() < 600 ? periode(new Date(new Date().getFullYear() + 1, 0, 1)).lucht.concat(periode(new Date(new Date().getFullYear() + 1, 0, 1)).slotlucht) : []]; // teksten van de lichtpunten, enkel om ze vooraf uit te rekenen
const tekenbaar = o => o.isMesh || o.isPoints || o.isLine || o.isSprite, inBeeld = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
const warmProg = o => [].concat(o.material).every(m => { const p = renderer.properties.get(m).currentProgram; return !p || p.isReady(); });
const warmHad = o => [].concat(o.material).every(m => renderer.properties.get(m).currentProgram?.isReady()), warmDoel = new WeakMap(), warmNu = new WeakMap(), warmAf = o => { const D = warmDoel.get(o); return D ? D.every(q => !q || q.isReady()) : warmProg(o); }; // had: staat nu al goed in beeld. doel: de shaders met alle lampen aan, die op de achtergrond vertaald worden
const opGpu = o => { const L = o.geometry._listeners?.dispose; return !!L && L.length > 0 && [].concat(o.material).every(m => renderer.properties.get(m).currentProgram) && puntLichten.every(l => l.visible); }; // echt al getekend: de renderer luistert dan naar het opruimen van de vorm. Enkel 'staat in beeld' is niet genoeg, het kan achter iets nieuws of buiten het vorige beeld gestaan hebben
function warmMet(doen) { // met alle lampen aan, net als in de show: het aantal lampen zit in elke shader
  const L = puntLichten.filter(l => !l.visible); L.forEach(l => { l.visible = true; }); try { doen(); } finally { L.forEach(l => { l.visible = false; }); }
}
function warmLijst() { // alles wat nu niet getekend wordt en nog niet opgewarmd is; het publiek en het ijs komen als eerste in de show
  const eerst = new Set([drukte.lijf, drukte.lampen, drukte.vlek, ijsLicht.punten, ijsLicht.staaf, ijsLicht.vlak]), blik_ = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), rij = [];
  scene.traverse(o => { if (o.isLight && inBeeld(o)) o.layers.enable(WARMLAAG); if (!tekenbaar(o) || !o.material || opwarm.gehad.get(o) === o.material) return;
    for (const m of [].concat(o.material)) if (m.transparent && m.side === THREE.DoubleSide && m.blending === THREE.AdditiveBlending && !m.depthWrite) m.forceSinglePass = true; // licht optellen kan in een keer: zelfde beeld, half zoveel werk
    if (inBeeld(o) && o.count !== 0 && opGpu(o) && (!o.frustumCulled || !o.isSprite && blik_.intersectsObject(o))) { opwarm.gehad.set(o, o.material); return; } rij.push(o); });
  return rij.sort((a, b) => eerst.has(b) - eerst.has(a));
}
function warmTeken(dingen) {
  const terug = [], zet = (o, k, v) => { if (o[k] !== v) { const oud = o[k]; terug.push(() => { o[k] = oud; }); o[k] = v; } }, C = opwarm.cam.copy(camera, false), schaar = renderer.getScissorTest(), vak = renderer.getScissor(new THREE.Vector4()); C.layers.set(WARMLAAG);
  zet(renderer, 'sortObjects', false); zet(renderer.shadowMap, 'needsUpdate', false); zet(scene, 'matrixWorldAutoUpdate', false);
  for (const o of dingen) { for (let q = o; q; q = q.parent) zet(q, 'visible', true); zet(o, 'frustumCulled', false); if (o.count === 0) zet(o, 'count', 1); const g = o.geometry; if (g.isInstancedBufferGeometry && g.instanceCount === 0) zet(g, 'instanceCount', 1); if (g.drawRange.count === 0) { const n = g.drawRange.start; g.setDrawRange(n, 3); terug.push(() => g.setDrawRange(n, 0)); } if (!g.boundingSphere && g.attributes.position?.version === 0) g.computeBoundingSphere(); o.layers.enable(WARMLAAG); }
  renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); try { warmMet(() => renderer.render(scene, C)); } finally { renderer.setScissorTest(schaar); renderer.setScissor(vak); terug.reverse().forEach(f => f()); dingen.forEach(o => o.layers.disable(WARMLAAG)); }
}
function warmStap(ms) { // werkt hooguit ongeveer ms milliseconden; waar als alles klaar is
  const O = opwarm, t0 = performance.now(), op = () => performance.now() - t0 >= ms; if (O.af || renderer.getContext().isContextLost()) return O.af;
  if (O.uit?.length && t0 > (O.kijk || 0)) { O.kijk = t0 + 80; const laat = t0 - O.begin > 3000; O.uit = O.uit.filter(o => { if (!laat && warmNu.get(o)?.some(q => q && !q.isReady())) return true; o.layers.enable(0); return false; }); } // terug zodra het kan, en na drie tellen hoe dan ook
  if (!O.rij) { film.klaar(); O.rij = warmLijst(); O.vast = new Set(O.rij.filter(warmHad)); O.taal = [...O.rij]; O.begin = t0; O.taken = [...verRij.map(() => () => { maakVer(); }), () => dansKlaar(false), dansKop, () => { if (!O.geoefend) { O.geoefend = true; kopVan(IJSDANS.X, () => NAAR_BOOM); } }, ...SHOWTEKST().map(r => () => { if (document.fonts?.check('700 40px "Alegreya Sans"') !== false) dronenPunten(r); else return performance.now() - O.begin > 10000; })]; if (op()) return false; }
  if (O.taal.length) { // eerst alles laten vertalen: dat gebeurt naast het gewone werk. Tot het klaar is, houdt een ding zich even buiten beeld in plaats van het beeld op te houden
    const nep = { traverse: f => f(O.taal[0]), traverseVisible() { /* geen eigen lampen */ } }; do { const o = O.taal[0]; let nu_ = null; if (!O.vast.has(o) && inBeeld(o)) { renderer.compile(nep, camera, scene); nu_ = [].concat(o.material).map(m => renderer.properties.get(m).currentProgram); } warmMet(() => renderer.compile(nep, camera, scene)); warmDoel.set(o, [].concat(o.material).map(m => renderer.properties.get(m).currentProgram)); if (nu_?.some(q => q && !q.isReady()) && o.layers.isEnabled(0)) { /* wat al in beeld staat, verdwijnt nooit: overdag zijn de lampen uit en is de shader met alle lampen aan voor alles nieuw */ o.layers.disable(0); (O.uit ||= []).push(o); warmNu.set(o, nu_); } O.taal.shift(); } while (O.taal.length && !op()); return false;
  }
  if (O.rij.length && t0 > O.wacht) { // dan tekenen: hooguit een nieuwe shader per keer, en wat al eens getekend is met zes tegelijk. Niet te vaak vragen of een shader klaar is, ook dat kost tijd
    const p = o => warmDoel.get(o)?.[0] ?? renderer.properties.get([].concat(o.material)[0]).currentProgram, weet = new Map(), af = o => { const q = p(o); if (!weet.has(q)) weet.set(q, warmAf(o)); return weet.get(q); }; let klaar = t0 - O.begin > 60000 ? O.rij : O.rij.filter(af); if (!klaar.length) O.wacht = t0 + 80;
    while (klaar.length && !op()) { const nieuw = klaar.find(o => !O.progs.has(p(o))), deel = nieuw ? [nieuw] : klaar.slice(0, 6);
      warmTeken(deel); for (const o of deel) { O.progs.add(p(o) || o); O.gehad.set(o, o.material); if (O.uit?.includes(o)) { o.layers.enable(0); O.uit.splice(O.uit.indexOf(o), 1); } } O.rij = O.rij.filter(o => !deel.includes(o)); klaar = klaar.filter(o => !deel.includes(o)); if (nieuw) return false; }
  }
  if (O.taken.length && !op()) { let af = true; try { af = O.taken[0](); } catch { /* wordt in de show opnieuw geprobeerd */ } if (af !== false) O.taken.shift(); return false; } // rekenwerk: de banen op het ijs en de letters van lichtpunten
  return O.af = !O.rij.length && !O.taken.length;
}
function warmOpnieuw(alles) { // alles: het toestel is zijn grafische geheugen kwijt. Anders enkel wat er sinds de vorige keer bij kwam
  const O = opwarm; for (const o of O.uit || []) o.layers.enable(0); O.uit = []; O.rij = null; O.af = O.voor = false; if (alles) { O.gehad = new WeakMap(); O.progs = new WeakSet(); }
}
const telLampen = () => renderer.compile({ traverse() { /* enkel de lampen tellen */ }, traverseVisible() { /* idem */ } }, camera, scene); // zo krijgt de eerste schaduw meteen haar blijvende shader
function warmVoor() { // iemand kiest een verhaal: alles van de verhalen en het publiek schuift naar voren in de rij
  const O = opwarm, S = new Set(film.delen), voor_ = o => { if (o.publiek || o === monden || o === kussens) return 1; for (let q = o; q; q = q.parent) if (S.has(q)) return 1; return 0; }; if (!O.rij || O.voor) return; O.voor = true; for (const n of ['rij', 'taal']) { const w = new Map(O[n].map(o => [o, voor_(o)])); O[n].sort((a, b) => w.get(b) - w.get(a)); }
}
function warmBeeld(nu) { // vanuit de lus: rustig als er niets op komst is, vlugger onder het cadeau, bij het kiezen van een verhaal en tijdens het titelbeeld. Gaat er iets mis, dan doet de show het zoals vroeger
  const kiest = verhaalLijst() || kman.soort === 'verhaal' && kman.t < 1.4, haast = !cadeau.hidden || kshow.aan || kshow.straks || kiest; if (opwarm.af || !haast && (nu < 1200 || ++opwarm.tik % 3)) return; if (kiest) warmVoor();
  try { warmStap(kshow.aan || !haast ? 3 : kiest ? 6 : 10); } catch { warmOpnieuw(false); opwarm.af = true; }
}
async function warmShow(ms = 8) { const S = { stappen: 0, langst: 0, begin: performance.now() }; warmOpnieuw(false); for (let af = false; !af;) { const a = performance.now(); af = warmStap(ms); S.stappen++; S.langst = Math.max(S.langst, performance.now() - a); if (!af) await new Promise(r => setTimeout(r, 4)); } S.duur = performance.now() - S.begin; return S; } // in een keer, voor film en proef

// De kwaliteit past zich aan, altijd vlak voor het tekenen
let duur = 0, beelden = 0, vorige = 0, stappen = 0, laadTijd = 0;
// Het dorp staat er: de ster gaat aan en je gaat vanzelf naar binnen. Heb je nog niet getikt op het startscherm, dan wacht het dorp. Zolang wordt er niets getekend: dat spaart de batterij
let laadbeeld = 1, buiten = false; function dorpKlaar() {
  laadbeeld = 0; const L = $('laden'); if (!L) return; buiten = true; window.laad?.(33);
  (window.laadVol || Promise.resolve()).then(() => setTimeout(() => { buiten = false; groetBinnen(); L.classList.add('weg'); pasSfeerToe(); setTimeout(() => L.remove(), 900); }, 350));
} if (window.__stil) $('laden')?.remove();
function lus(nu) {
  const echt = (nu - vorige) / 1000; vorige = nu; if (moetMeten) meet(); if (buiten) { laadTijd ||= nu; warmBeeld(nu - laadTijd); return; }
  filmTik(Math.min(echt, .05)); werkBij(Math.min(echt, .05)); laadTijd ||= nu; warmBeeld(nu - laadTijd); teken(); if (laadbeeld && ++laadbeeld === 3) dorpKlaar();
  if (nu > 5000 && echt < .3 && opwarm.af) pasKwaliteit(echt);
}
// Loopt het traag, dan wordt het beeld iets minder fijn. Helpt dat niet (een iPhone in de spaarstand tekent altijd 30 beelden), dan komt de volle kwaliteit terug. In een verhaal of de show gebeurt het enkel op een beeldwissel, zo zie je er niets van
const fijn = { was: 0, traag: 0, stop: false, beeld: null };
function pasKwaliteit(echt) {
  const F = fijn; if (F.stop) return; const verhaalt = kman.soort === 'verhaal', film_ = kshow.aan || verhaalt; if (!film_ && stappen >= 2 && !F.was) { duur = beelden = 0; return; }
  duur += echt; beelden++; const nuBeeld = kshow.aan ? opnameNu : verhaalt ? kman.beeld : null, wissel = nuBeeld !== F.beeld; F.beeld = nuBeeld; if (beelden < 90 || film_ && !wissel) return;
  const g = duur / beelden; duur = beelden = 0; if (!film_) stappen++;
  if (F.was) { if (g > F.traag * .93) { pr = F.was; F.stop = moetMeten = true; } F.was = 0; if (F.stop) return; }
  if (g > .027 && pr > 1.25) { F.was = pr; F.traag = g; pr = Math.max(1.25, pr * .8); moetMeten = true; }
}
for (const o of [slee, ...Object.values(kudde)]) o.traverse?.(q => { if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map(warm) : warm(q.material); });
meet(); pasSfeerToe(); kiesSfeer('nacht', true); volgTijd(true); setInterval(() => volgTijd(true), 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { moetMeten = true; volgTijd(true); } }); // het juiste tijdstip staat er meteen, ook als je terugkomt
uSneeuw.value = .55; gestart = true; gaNaar('dorp', true); zetHoek(0); controls.autoRotate = !rustig; werkBij(.001);
document.fonts?.ready.then(() => { bord.oud = ''; });
{ // Tekeningen die nooit meer wijzigen (grond, naamborden) staan na het opladen op de grafische kaart: het doek zelf mag dan weg uit het geheugen
  const T = new Set(); let rijp = false; const leeg = t => { if (rijp && t.userData.op === t.version) { t.image.width = t.image.height = 1; t.onUpdate = null; T.delete(t); } };
  scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.map?.userData.vast) T.add(m.map); }); for (const t of T) t.onUpdate = () => { t.userData.op = t.version; leeg(t); };
  document.fonts?.ready.then(() => setTimeout(() => { rijp = true; for (const t of [...T]) leeg(t); }, 6000));
}
clearTimeout(window.laadTimer); MALLEN.clear();
const zichtbaar_ = () => { const L = []; for (const A of [mensen, kermisVolk, menigte]) for (const m of A) if (!m.randWeg && !(m.schuil >= 1)) { const x = m.px ?? m.x, z = m.pz ?? m.z; if (x !== undefined && Math.abs(x) < 1e5 && !(m.py < -5)) L.push([x, z]); } for (const e of elfen) if (e.p?.y > -5) L.push([e.p.x, e.p.z]); return L; }; // wie er echt te zien is: daar valt geen pakje op
const FX = { verkleed, zetSneeuw: v => { const o = sneeuwStand; sneeuwStand = v; return o; }, sfeerNu: () => sfeer, baanLampen: [...Array(8)].flatMap((_, i) => [-2.3, 2.3].map(q => { const l = 20 + i * 2, s = strook(l, q); return [s.x, s.y + .3, s.z, l]; })), dorpGrond, pleinGrond, vrijNaast, nieuwBeeld: () => { opnameNu = null; FV.o = null; }, zichtbaar: zichtbaar_, kerkVlucht, dansers, menigte, uTA, uTB, PODIUM, HUIZEN, schiet, gooiCadeau, cadeaus, flits, pijlen, VUURKLEUR, dronenOpScherm, vuurOpScherm, verVuur, SCRIPT, heelDorp, passeert, podiumOpname, podiumPunt, sfeer, opPlek, maatOp, luchtTot, smalBeeld, RUIMTE_, RAND, paar, rekT, rekA, maat }; // wat een verhaal uit het dorp nodig heeft
window.kerstdorp = { get feestfilm() { return feestfilm; }, gezin, dagritme, volgTijd, dagdeel, FV, FBRON, feest, figuren, mag, plaatsVan, kiesZin, stemVan, VOLK, RIJTEKST, tikOp, zetWolk, periode, wegwijzers, PALEN, maakVer, verRij, lees, vertel, pakIn, slagbomen, bovenKop, laatZeggen, RONDES, wolk, bovenElf, koor, KRAMEN, muziekNu, zegger, spreekt, kerk, luid, standpunt, overgang, postrij, rij, zichtbaar, IJSDANS, dansKlaar, baanPunt, dansers, uSlag, leefHouding, BANEN, KUNSTEN, kromme, H, show: { klokVan: rekA, start: startShow, stop: stopShow, stand: kshow, SHOW, SHOWVUUR, OPNAMES, vrijVak, luchtTot }, dronen, vonk, kaartHinder: () => hinder, rondSlee, loop, kaart, kiesWijze, startLoop, ROUTE, RONDE, routePunt, zetOverzicht, controls, naarKraam, elfen, elfDeel, strook, rijP, IJS, HAND, VIJVER, figuur, kudde, scene, hoogte, VLUCHT, riem, sleeSchaduw, SIER, trein, HUIZEN, werkBij, beeld: teken, meet, gaNaar, kiesSfeer, roepKerstman, renderer, raakvlakken, tik, camera, ACTIES, LIEDJES, EFFECT, klank, leesNoten, mensen, paar, stil, voor, STEM, extra, cadeaus, draaimolen, slee, uDans, veren, uTijd, wandel, SHOWVLUCHT, menigte, drukte, opwarm, warmStap, warmShow, kman, publiek, sneeuwman, raamLijst, meetKman, film, maakScript, station, kermis, zon, hoogte0 };
renderer.compile({ traverse() { /* enkel de lampen tellen */ }, traverseVisible() { /* idem */ } }, camera, scene); // zo krijgt de eerste schaduw meteen haar blijvende shader
telLampen();
for (const m of vasteVormen) if (!m.isInstancedMesh) zuinig(m.geometry); vasteVormen.clear();
// Vlugger openen: alle shaders van het eerste beeld gaan tegelijk naar de grafische kaart, terwijl de ster nog draait. Pas als ze vertaald zijn, wordt er getekend: zo wacht het beeld niet op elke shader apart
if (!window.__stil) {
  const zien = [], soort = new Set(); pakIn(camera); scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.layers.test(camera.layers)) { const m = [].concat(o.material), s = m.map(q => q.uuid).join() + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh; if (!soort.has(s)) { soort.add(s); zien.push(o); } } });
  try { renderer.compile({ traverse: f => zien.forEach(f), traverseVisible() { /* geen eigen lampen */ } }, camera, scene); } catch { zien.length = 0; }
  const t0 = performance.now(), wacht = () => { if (performance.now() - t0 < 25000 && !zien.every(warmProg)) { window.laad?.(29 + 3 * zien.filter(warmProg).length / Math.max(1, zien.length)); setTimeout(wacht, 12); } else renderer.setAnimationLoop(lus); }; wacht();
}
setTimeout(zetKlaar, 900);
// Sluit het toestel de pagina toch eens af, dan sta je na het herladen meteen terug waar je was, en niet weer bovenaan
function bewaarPlek() { if (window.__stil || kshow.aan || document.hidden && !kw) return; try { sessionStorage.setItem('kerstdorp-plek', JSON.stringify({ t: Date.now(), zicht, loop: loop.aan ? loop.u % RONDE : -1, nr: RONDES[zicht] ? kw.nr : zicht === 'markt' ? wandel.nr : 0 })); } catch { /* opslag niet beschikbaar */ } }
if (!window.__stil) { let q = null; try { q = JSON.parse(sessionStorage.getItem('kerstdorp-plek')); } catch { /* niets bewaard */ }
  if (q && Date.now() - q.t < 6e4) { if (q.loop > .3) { startLoop(0); loop.u = loop.doel = q.loop; loop.m = 0; } else if (q.zicht && q.zicht !== 'dorp' && q.zicht !== 'binnen' && document.querySelector(`[data-zicht="${CSS.escape(q.zicht)}"]`)) { gaNaar(q.zicht, true); if (RONDES[q.zicht]) { naarHalte(q.nr || 0); kw.u = kw.doel; } else if (q.zicht === 'markt') { naarKraam(q.nr || 0); wandel.h = wandel.doel; } } }
  setInterval(bewaarPlek, 1200); addEventListener('pagehide', bewaarPlek); }
{ const fijner = () => { if (!koor.verfijn()) setTimeout(fijner, 45); }; setTimeout(fijner, 600); } // het koor krijgt zijn fijne details in kleine stapjes, zodra het dorp er staat
let wijze = 'route'; try { wijze = localStorage.getItem('kerstdorp-wijze') || wijze; } catch { /* opslag niet beschikbaar */ }
function groetBinnen() { if (wijze !== 'vrij') meld(matchMedia('(pointer: coarse)').matches ? 'Veeg omhoog en ga door het hele dorp. Veeg opzij om rond te kijken' : 'Scroll en ga door het hele dorp. Sleep opzij om rond te kijken', 8000); }
if (wijze === 'vrij') kiesWijze('vrij'); if (window.__stil) groetBinnen();
