// De winterkermis met de sleeheuvel, rechts van de ingangsweg en buiten het spoor.
// main.js geeft zijn bouwstenen door (k). Dit bestand bouwt de plek, en regelt elk beeld wie er waar is en wat er beweegt.
// Zolang de kermis niet in beeld is, loopt enkel de klok door: er wordt dan niets getekend en geen houding berekend.
import { VS } from './feestfilm.js';
import { TOCHT, tochtNu } from './showklok.js';
import { bouwHalte } from './halte.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { sin, cos, PI, hypot, abs, min, max, floor, sqrt, atan2 } = Math, TAU = PI * 2;
const klem = (x, a, b) => min(b, max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- Plattegrond ---------- */
import { ELFVOLK, bouwElfendorp, EG } from './elfendorp.js';
import { bouwPlein, PLEINBOMEN, maakDoek } from './elfensneeuw.js';
import { leefElfendorp } from './elfenleven.js';
import { KV, bouwKampvuur, leefKampvuur, kampvuurVolk, kampvuurGeluid } from './kampvuur.js';
import { haardGeluid } from './elfenhaard.js';
import { koekGeluid, koekPlek } from './koekjes.js';
export const KG = { aan: true }; // uit tijdens de verhalen die zelf op deze vlakte spelen: dan ligt er weer gewone sneeuw
const Y0 = .35, TOP = { x: 34, z: 46.4 }, KOERS = atan2(-3.4, 15.6), DX = sin(KOERS), DZ = cos(KOERS), HOOG = 4.2, EIND = 15.2; // de heuvel: bovenaan, en de richting van de baan
const PL = { poort: { x: 5.6, z: 58.4, ry: -.72 }, blik: { x: 9.6, z: 51.6, ry: -.04 }, eend: { x: 15, z: 52.1 }, choco: { x: 20.6, z: 51.9, ry: -.1 }, rad: { x: 25.6, z: 50.6, R: 2, as: 4.27 }, vuur: { x: 19.5, z: 63 }, zweef: { x: 26.2, z: 63.6 }, suiker: { x: 27.2, z: 67.3 }, pop: { x: 34.4, z: 68.2 } };
const BANKEN = [[7.75, 55, .75], [35.6, 63.6, 2.9]], TAFELS = [[23.2, 60.2], [26.8, 58.8], [21.2, 73.6]], TAFELHOEK = [[-2.35, -.9], [-1.9, .15, 2.1], [-2.6, -.5, 1.7]];
const ovaal = (x0, x1, z, R) => { const p = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; p.push([x1 + sin(a) * R, z - cos(a) * R]); } p.push([meng(x1, x0, .33), z + R], [meng(x1, x0, .66), z + R]); for (let i = 0; i <= 8; i++) { const a = PI * i / 8; p.push([x0 - sin(a) * R, z + cos(a) * R]); } p.push([meng(x0, x1, .33), z - R], [meng(x0, x1, .66), z - R]); return p; };
const VOORPAD = ovaal(14.5, 29.8, 70.65, 1.05), KRAAMPAD = ovaal(9.95, 20.2, 58, .95); // de rondjes van de wandelaars: rechte stukken met ronde bochten
const YR = Y0; // het reuzenrad staat op het plein, tussen de kramen en de heuvel
const VLAK = { x0: 2.2, x1: 51, z0: 35, z1: 73 }; // het stuk grond met een eigen tekening

/* ---------- De grond: vlak gelegd plein en een glooiende heuvel met een geul voor de sleetjes ---------- */
const slinger_ = s => .6 * sin(s * .3) * glad(0, 3, s) * (1 - glad(13, 16, s)); // de baan slingert een beetje
const helt = s => HOOG * (1 - glad(.2, 12.5, s)), alsBaan = (x, z) => [(x - TOP.x) * DX + (z - TOP.z) * DZ, (x - TOP.x) * DZ - (z - TOP.z) * DX];
export function kermisHoogte(x, z, h) { // h = de hoogte zonder kermis. Buiten de kermis verandert er niets
  if (!KG.aan || x < 2.4 || x > 51 || z < 34 || z > 80) return h; const r = hypot(x, z); if (r < 47) return h;
  const w = glad(47, 49.3, r) * glad(2.4, 5.4, x) * (1 - glad(67.5, 80, z)) * (1 - glad(39, 51, x)) * glad(35, 42, z), vlak = meng(h, Y0, w), [s, q0] = alsBaan(x, z), q = q0 - slinger_(s);
  const zij = q < 0 ? 1 - glad(0, meng(4.6, 2.4, glad(3, 10, s)), -q - 1.9) : 1 - glad(0, meng(10, 6, glad(3, 12, s)), q - 2.6), top = helt(s) * zij * (s < -3.2 ? 1 - glad(0, 6.2, -s - 3.2) : 1), rand = glad(47, 48.8, r), a = abs(q);
  let uit = vlak + top * rand; if (a > 5 || s < -.5 || s > 19) return uit;
  const op = glad(-.2, 1.2, s) * (1 - glad(14.6, 16, s)); uit += op * (-.12 * (1 - glad(.75, 1.05, a)) + .15 * glad(.95, 1.25, a) * (1 - glad(1.3, 1.85, a))); // de geul met een opstaande rand
  return uit + .75 * glad(16.3, 17.2, s) * (1 - glad(17.3, 18.6, s)) * (1 - glad(1.5, 2.9, a)); // onderaan een zachte sneeuwmuur, voor wie te laat remt
}

/* ---------- Wie er op de kermis is ---------- */
// taak = wat iemand doet, zie de houdingen verderop. De kleren en het gezicht komen uit dezelfde kast als bij de andere dorpelingen
const KIND = (vrouw, s, o = {}) => ({ kind: true, vrouw: !!vrouw, s, ...o }), GROOT = (vrouw, o = {}) => ({ vrouw: !!vrouw, s: vrouw ? .94 : 1.01, ...o });
const KVOLK = kampvuurVolk(KIND, GROOT);
export const KERMISVOLK = [
  { taak: 'blikman', ...GROOT(0, { romp: 'schort', jas: '#27496d', hoed: 'kerstmuts' }) }, { taak: 'gooier', nr: 0, ...KIND(1, .7, { jas: '#c8324a', haar: '#b98546', kapsel: 'staart' }) }, { taak: 'gooier', nr: 1, ...KIND(0, .72, { jas: '#2f6fb0', haar: '#4a2f1d' }) }, { taak: 'supporter', ...GROOT(0, { jas: '#4f5a63' }) },
  { taak: 'eendvrouw', ...GROOT(1, { romp: 'schort', jas: '#2f8f92', kapsel: 'lang' }) }, ...[[1, .66, -1.28], [0, .7, -.5], [1, .62, .55]].map(([v, s, hoek], nr) => ({ taak: 'visser', nr, hoek, ...KIND(v, s, { jas: ['#e0a63c', '#1f6b46', '#b8478f'][nr] }) })), { taak: 'eendmama', ...GROOT(1, { jas: '#8f2430', kapsel: 'staart' }) },
  { taak: 'chocoman', ...GROOT(0, { romp: 'schort', jas: '#8f2430', hoed: 'muts', dik: 1.08 }) }, { taak: 'chocoklant', ...GROOT(1, { jas: '#2f6f73' }) }, { taak: 'drinker', nr: 0, ...GROOT(0, { jas: '#7c4a35', ding: ['mok', null] }) }, { taak: 'drinker', nr: 1, ...GROOT(1, { jas: '#a33b4a', ding: ['mok', null] }) },
  { taak: 'bediener', ...GROOT(0, { jas: '#8f1d2c', romp: 'jas', hoed: 'baret', wol2: '#8f1d2c' }) },
  ...[[GROOT(0, { jas: '#27496d' }), KIND(1, .67, { jas: '#e06ab8' })], [GROOT(1, { jas: '#2f5d46' }), KIND(0, .7, { jas: '#d0752e' })], [GROOT(0, { jas: '#33364f' }), GROOT(1, { jas: '#b98a4a', kapsel: 'lang' })], [KIND(1, .72, { jas: '#b3283a' }), KIND(0, .72, { jas: '#2f5d8c' })], [GROOT(1, { haar: '#d8d6d2', jas: '#6b3f5c', s: .92 }), KIND(1, .64, { jas: '#e8c14a' })], [GROOT(1, { jas: '#a33b4a' }), GROOT(1, { jas: '#39507a', kapsel: 'staart' })]].flatMap((g, groep) => g.map((o, nr) => ({ taak: 'rad', gezel: groep, nr, ...o }))),
  ...[[KIND(1, .68, { jas: '#c8324a' })], [KIND(0, .71, { jas: '#2f8f63' })], [GROOT(0, { jas: '#24476e' }), KIND(1, .6, { jas: '#e06ab8' })], [KIND(1, .7, { jas: '#5b56b8' })], [KIND(0, .73, { jas: '#d0752e' }), KIND(1, .62, { jas: '#2fa3a0' })], [KIND(0, .67, { jas: '#b81f30' })]].flatMap((g, slee) => g.map((o, nr) => ({ taak: 'slee', slee, nr, ...o }))),
  ...[GROOT(1, { jas: '#b8478f', kapsel: 'lang' }), GROOT(0, { jas: '#2f5d46', tel: 'slee' }), KIND(1, .66, { jas: '#e8c14a' }), GROOT(1, { jas: '#6b3f5c' }), KIND(0, .7, { jas: '#c8324a' }), GROOT(0, { haar: '#8f8f92', jas: '#4f5a63' }), GROOT(1, { jas: '#2f8f92', kapsel: 'staart', tel: 'slee' }), GROOT(0, { jas: '#7c4a35' })].map((o, nr) => ({ taak: 'kijker', nr, ...o })),
  ...[KIND(1, .68, { jas: '#e06ab8' }), KIND(0, .7, { jas: '#2f6fb0' }), KIND(1, .64, { jas: '#e0a63c' }), KIND(0, .72, { jas: '#b81f30' }), KIND(1, .7, { jas: '#2fa3a0' }), KIND(0, .65, { jas: '#5b56b8' })].map((o, nr) => ({ taak: 'zweef', nr, ...o })),
  ...[GROOT(1, { jas: '#8f2430', kapsel: 'lang' }), GROOT(0, { jas: '#27496d' }), GROOT(1, { haar: '#d8d6d2', jas: '#3f6f5a', s: .92 })].map((o, nr) => ({ taak: 'zweefouder', nr, ...o })),
  { taak: 'suikerman', ...GROOT(1, { romp: 'schort', jas: '#b8478f', hoed: 'kerstmuts' }) }, { taak: 'suikerklant', nr: 0, ...KIND(0, .68, { jas: '#2f8f63', ding: [null, 'spin'] }) }, { taak: 'suikerklant', nr: 1, ...GROOT(1, { jas: '#a8692a', kapsel: 'staart' }) },
  ...[[1, GROOT(0, { jas: '#33364f' })], [1, GROOT(1, { jas: '#c23a4e', kapsel: 'lang' })], [1, GROOT(0, { jas: '#8a8f78', haar: '#8f8f92' })], [2, GROOT(1, { jas: '#39507a' })], [2, GROOT(0, { jas: '#a33b4a' })], [2, GROOT(1, { jas: '#5a7a48', kapsel: 'staart' })]].map(([tafel, o], i) => ({ taak: 'drinker', tafel, nr: i % 3, ...o, ding: ['mok', null] })),
  ...[[0, GROOT(1, { haar: '#e4e1dc', jas: '#7a4a86', s: .92 })], [0, GROOT(0, { haar: '#d8d6d2', jas: '#4a5a48' })], [1, GROOT(0, { jas: '#1f2a38' })], [1, KIND(1, .7, { jas: '#d0752e' })]].map(([bank, o], i) => ({ taak: 'bankzit', bank, nr: i % 2, ...o })),
  { taak: 'prater', nr: 0, ...GROOT(1, { jas: '#2f5d8c', kapsel: 'lang' }) }, { taak: 'prater', nr: 1, ...GROOT(0, { jas: '#7c2f3c' }) },
  { taak: 'popmaker', nr: 0, ...KIND(1, .69, { jas: '#3f8fdc' }) }, { taak: 'popmaker', nr: 1, ...KIND(0, .63, { jas: '#d8353a' }) }, { taak: 'popmaker', nr: 2, ...GROOT(0, { jas: '#6b4a32', tel: 'pop' }) },
  ...KVOLK.eerst, // rond het kampvuur, zie kampvuur.js
  ...[[GROOT(1, { jas: '#8a4b2a' }), KIND(1, .66, { jas: '#d98a9a', ding: [null, 'spin'] })], [GROOT(0, { jas: '#1f2a38', ding: [null, null] }), GROOT(1, { jas: '#c23a4e', ding: [null, 'puntzak'] })], [GROOT(0, { haar: '#8f8f92', jas: '#8a8f78' }), KIND(0, .7, { jas: '#2f6fb0', ding: [null, 'spin'] })],
    [GROOT(1, { jas: '#2f6f73' }), KIND(0, .69, { jas: '#e8a531' })], [GROOT(0, { jas: '#27496d' }), KIND(1, .62, { jas: '#e06ab8', ding: [null, 'spin'] }), GROOT(1, { jas: '#8f2430', kapsel: 'lang' })], [GROOT(0, { jas: '#4f5a63' }), GROOT(1, { jas: '#e0c8a0' })], [GROOT(1, { haar: '#d8d6d2', jas: '#6b3f5c', s: .92 }), KIND(1, .71, { jas: '#2f8f63' })], [GROOT(0, { jas: '#a8692a' }), GROOT(1, { jas: '#1f5a41', ding: [null, 'puntzak'] })]].flatMap((g, stel) => g.map((o, nr) => ({ taak: 'wandel', stel, nr, ...o }))),
  ...ELFVOLK, ...KVOLK.later // het publiek van het elfendorp, zie elfendorp.js
];
// Wie je aantikt, zegt een ingesproken zin die past bij wat hij doet: ids uit volk.js. main.js kiest daaruit wat bij zijn stem hoort, en heeft anders een algemene zin
const ZINNEN = {
  blikman: ['ballen'], gooier: ['joepie'], supporter: ['brr'], eendvrouw: ['eend'], visser: ['bijna'], chocoman: ['choco'], chocoklant: ['wafels'], drinker: ['brr', 'wafels', 'schaatsen'], bediener: ['instappen'], rad: ['zie', 'vasthouden', 'boom'],
  zweef: ['rondje', 'joehoe'], zweefouder: ['vasthouden', 'boom'], suikerklant: ['joepie', 'wafels'], popmaker: ['joepie', 'sneeuwbal', 'brr'], wandel: ['choco', 'brr', 'wafels', 'boom', 'gezien', 'sneeuwbal']
};

// Korte klanken, berekend zoals de andere effecten in main.js
export const kermisGeluid = ({ leeg, toon, ruis, glij, bel, galm, SR }) => ({
  ...kampvuurGeluid({ leeg, ruis, galm, SR }), ...haardGeluid({ leeg, toon, ruis, SR }), ...koekGeluid({ leeg, toon, SR }),
  spoorbel: () => { const u = leeg(.7); toon(u, 1240, 0, .5, .3); toon(u, 1865, 0, .3, .12); toon(u, 2790, 0, .16, .05); return [galm(u, .05), .16]; },
  blikken: () => { const u = leeg(1.5); ruis(u, .3, .05, .8, .1); for (let i = 0; i < 13; i++) { const t = .32 + Math.random() ** 1.5 * .75, f = 700 + Math.random() * 900; for (const [q, w] of [[1, .4], [2.31, .26], [3.9, .14]]) toon(u, f * q, t, .12 + Math.random() * .1, w); ruis(u, t, .02, .4, .1); } return [galm(u, .08), .55]; }
});

export async function maakKermis(k) {
  const { THREE, V3, Bouw, scene, hoogte, vastMat, popMat, figMat, woudMat, gloedMat, boomVorm, SIERKLEUR, BONT, PLANK, BALLEN, WIT, HOUT, GOUD, DENGROEN, KERSTROOD, lampjes, raakvlak, stok, kogel, rol, ring, groen, strik, sneeuwdek, plat, sterVorm, HART, ton, kist, lamp, pop3, lantaarn, uTijd, uSchaal, rustig } = k;
  let bordMeshes; const uVuur = { value: new THREE.Vector4(KV.x, 1, KV.z, 0) }, uKlaar = k.uKlaar, verlicht = m => { // tijdens de twee opnames van de show licht de kermis zelf op, warm en zonder extra lamp
    const c = m.clone(), eerst = m.onBeforeCompile, sleutel = m.customProgramCacheKey(); c.onBeforeCompile = (q, r) => { eerst.call(m, q, r); q.uniforms.uKlaar = uKlaar; q.uniforms.uAvond = k.uAvond; q.uniforms.uVuur = uVuur; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKlaar,uAvond; uniform vec4 uVuur;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float wit=smoothstep(.5,.7,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))*smoothstep(.3,.6,inverseTransformDirection(normal,viewMatrix).y); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.68)*max(uKlaar,uAvond*(1.-wit)'+(m===woudMat?'*.6':'')+'); vec3 nv=uVuur.xyz-cameraPosition-(vec4(-vViewPosition,0.)*viewMatrix).xyz; float av=length(nv); if(av<5.5){ vec3 wn=inverseTransformDirection(normal,viewMatrix); float lv=max(0.,dot(wn,nv/av)*.8+.2)*(1.-.58*smoothstep(.6,1.,wn.y))*pow(1.-av/5.5,2.)/(.45+.5*av); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.47,.17)*lv*uVuur.w; } }'); // rond het kampvuur valt flakkerend vuurlicht op de grond en de gezichten; sneeuw blijft blauw, zoals in de rest van het dorp
     }; c.customProgramCacheKey = () => sleutel + '-klaar'; return c; };
  const groep = new THREE.Group(), borden = [], stoom = []; let b = new Bouw(), lampen = [], gloed = []; groep.name = 'kermis'; scene.add(groep); // b, lampen en gloed: waar we nu aan bouwen
  const toeval = n => { const s = sin(n * 127.1 + 3.7) * 43758.5453; return s - floor(s); }, HP = PI / 2;
  const licht = (x, y, z, kl, f) => { const p = b.punt(x, y, z); lampen.push({ p, k: kl, f }); }; // lampje in de ruimte van wat we aan het bouwen zijn
  const reeks = (a, c, n, kl, door = 0) => { for (let i = 0; i <= n; i++) { const t = i / n; licht(meng(a[0], c[0], t), meng(a[1], c[1], t) - door * 4 * t * (1 - t), meng(a[2], c[2], t), kl[i % kl.length]); } };
  const baan = (s, q = 0) => { const c = q + slinger_(s); return [TOP.x + DX * s + DZ * c, TOP.z + DZ * s - DX * c]; }, baanKoers = s => KOERS + atan2(slinger_(s + .05) - slinger_(s - .05), .1);
  const hoop = (x, z, r, h, d = r) => b.geo(new THREE.SphereGeometry(1, 11, 6, 0, TAU, 0, HP), WIT, x, hoogte(x, z) - .06, z, { schaal: [r, h, d] });
  const op = (x, z, ry, fn, y = 0) => b.met(x, hoogte(x, z) + y, z, ry, fn);
  const raak = (deel, w, h, d, x, z, ry = 0, extra = {}) => raakvlak('kermis', w, h, d, x, hoogte(x, z), z, ry, { deel, kermis: true, ...extra });

  /* ---- Grondtekening: paden, platgelopen sneeuw en de sleebaan ---- */
  const nieuweGrond = (() => {
    const W = VLAK.x1 - VLAK.x0, D = VLAK.z1 - VLAK.z0, S = 30, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(W * S); c.height = Math.round(D * S);
    const X = x => (x - VLAK.x0) * S, Z = z => (z - VLAK.z0) * S; g.fillStyle = '#f3f6fd'; g.fillRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round';
    const vlek = (x, z, r, kl, sterk) => { const v = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * S); v.addColorStop(0, kl + sterk); v.addColorStop(1, kl + '00'); g.fillStyle = v; g.fillRect(X(x - r), Z(z - r), 2 * r * S, 2 * r * S); };
    // eerst alle buitenranden, dan de kernen: zo lopen de paden naadloos in elkaar over
    const pad = (p, br, kl) => { g.strokeStyle = kl; g.lineWidth = br * S; g.beginPath(); g.moveTo(X(p[0][0]), Z(p[0][1])); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(X(p[i][0]), Z(p[i][1]), X((p[i][0] + p[i + 1][0]) / 2), Z((p[i][1] + p[i + 1][1]) / 2)); const e = p[p.length - 1]; g.lineTo(X(e[0]), Z(e[1])); g.stroke(); };
    const PADEN = [[[[1, 61.8], [4, 59.7], [7, 57.4], [11, 56.9], [16, 56.9], [21, 57]], 3.4], [[[8, 57.4], [12, 57.4], [17, 58.2], [20.6, 59.8], [25.4, 61], [30, 61.5]], 2.6], [[[9.6, 53.8], [9.8, 57]], 3.2], [[[13.4, 54], [16.6, 54]], 1.6], [[[15, 53], [15, 57]], 3.6], [[[20.5, 53.8], [20.6, 57]], 3.4], [[[25.6, 53], [25.2, 56.6], [23, 57.4]], 3.2], [[[19.8, 58], [19.8, 62]], 2.6], [[[26, 57], [26.4, 60.5], [28.6, 60.6]], 2.6], [[[2, 71.6], [8, 70.8], [14.5, 69.6], ...VOORPAD, VOORPAD[0]], 2.1], [[[27.2, 68.4], [27.2, 70]], 2.4], [[[30.2, 61.3], ...PADPUNTEN.slice(1)], 1.2]];
    for (const [f, kl] of [[1.4, '#e6eaf3'], [1.18, '#dadeea'], [1, '#d0d4e1'], [.62, '#c9cbd9']]) for (const [p, br] of PADEN) pad(p, br * f + (f > 1 ? .12 : 0), kl);
    for (let i = 0; i < 90; i++) vlek(6 + toeval(i) * 18, 53.4 + toeval(i + 200) * 7, .5 + toeval(i + 400) * 1.3, i % 3 ? '#c9cedd' : '#ffffff', '38'); // platgelopen
    vlek(PL.vuur.x, PL.vuur.z, 3, '#8d8594', 'aa'); vlek(PL.vuur.x, PL.vuur.z, 1.5, '#4a4048', 'cc'); vlek(PL.zweef.x, PL.zweef.z, 3.4, '#c3c8d8', 'cc'); vlek(PL.pop.x, PL.pop.z, 1.8, '#cbd2e2', '99'); vlek(10.5, 64.9, 4.2, '#cfd6e8', '66'); vlek(6.9, 64.6, 1.6, '#c3cbdf', '88'); vlek(14.2, 65.6, 1.6, '#c3cbdf', '88');
    { // het spoor van de rollende sneeuwbal, en de sleebaan met twee glijsporen
      const lijn = (q, br, kl, van = -.6, tot = 15.8) => { g.strokeStyle = kl; g.lineWidth = br * S; g.beginPath(); for (let s = van; s <= tot; s += .3) { const [x, z] = baan(s, q); g[s === van ? 'moveTo' : 'lineTo'](X(x), Z(z)); } g.stroke(); };
      lijn(0, 1.9, '#e2e9f6'); lijn(0, 1.4, '#d6dff0'); for (const q of [-.21, .21]) { lijn(q, .13, '#bccae3'); lijn(q, .05, '#a9badb'); } for (const [q, a, e] of [[-.45, 1, 9], [.5, 3, 13], [-.1, 6, 15]]) lijn(q, .05, '#c3cfe5', a, e);
    }
    const schaduw = (x, z, ry, w, d) => { g.save(); g.translate(X(x), Z(z)); g.rotate(-ry); for (let i = 5; i > 0; i--) { g.fillStyle = 'rgba(70,70,120,.09)'; const m = i * .2; g.beginPath(); g.roundRect(-(w / 2 + m) * S, -(d / 2 + m) * S, (w + 2 * m) * S, (d + 2 * m) * S, m * S); g.fill(); } g.restore(); };
    schaduw(PL.blik.x, PL.blik.z - .1, PL.blik.ry, 3.4, 2.5); schaduw(PL.choco.x, PL.choco.z, PL.choco.ry, 3.4, 2.5); schaduw(PL.eend.x, PL.eend.z, 0, 2.4, 2.4); schaduw(PL.suiker.x, PL.suiker.z, 0, 1.7, .9); schaduw(PL.zweef.x, PL.zweef.z, 0, 1.6, 1.6); schaduw(PL.rad.x, PL.rad.z + .3, 0, 3, 2.6);
    for (let i = 0; i < 34; i++) { // voetstappen naast de paden
      let a = toeval(i + 60) * TAU, x = 5 + toeval(i + 70) * 20, z = 53 + toeval(i + 80) * 14; for (let s = 0; s < 12; s++) { x += sin(a) * .4; z += cos(a) * .4; a += (toeval(i * 13 + s) - .5) * .3; const q = s % 2 ? .12 : -.12; g.fillStyle = '#ccd4e7'; g.beginPath(); g.ellipse(X(x + cos(a) * q), Z(z - sin(a) * q), .07 * S, .13 * S, -a, 0, TAU); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.vast = true;
    // het net: om de 42 cm een punt, aan de rand net onder de gewone sneeuw
    const nx = 116, nz = 90, pos = [], uv = [], ix = [], rand = (x, z) => min(hypot(x, z) - 47, VLAK.x1 - x, VLAK.z1 - z, z - VLAK.z0); nieuweRand = rand;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = meng(VLAK.x0, VLAK.x1, i / nx), z = meng(VLAK.z0, VLAK.z1, j / nz), e = rand(x, z); pos.push(x, hoogte(x, z) + .025 - .3 * (1 - glad(0, .8, e)), z); uv.push(i / nx, 1 - j / nz); }
    const goed = n => rand(pos[n * 3], pos[n * 3 + 2]) > -.6; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = a + 1, v = a + nx + 1, w = v + 1; if (goed(a) || goed(q) || goed(v) || goed(w)) ix.push(a, v, q, v, w, q); }
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); n.setIndex(ix); n.computeVertexNormals();
    const m = new THREE.Mesh(n, new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); m.receiveShadow = true; groep.add(m); return m;
  });
  let nieuweRand = null;

  /* ---- Pad naar boven ---- */
  const PADPUNTEN = [baan(EIND, .62), [32.1, 62.2], [34, 62.1], [36.3, 60.5], [38.3, 57.3], [39.3, 53.4], [39.2, 49.8], [38.1, 47.2], [36.4, 45.4], [35.2, 44.15], [34.55, 44.0], [34.32, 44.6], [34.18, 45.4], baan(-.1, 0)];
  nieuweGrond();

  /* ---- Bouwstenen voor de kramen ---- */
  const HERMELIJN = '#f6ece0', WARMWIT = ['#ffdf9e', '#ffc873'];
  const bord = (nr, w, h, x, y, z, ry = 0) => { b.met(x, y, z, ry, () => { b.doos(w + .1, h + .1, .06, 0, -h / 2 - .05, -.035, '#3d2417'); borden.push({ nr, w, h, m: b.m.clone() }); }); };
  function chalet(o) { // houten kraam: 3,4 breed, toonbank vooraan (+z). o = kleur, bord, nr, achterwand
    const W = 1.62, A = -1.25, V = .98, G = 2.42, N = 3.32, OV = 1.92, hoek = atan2(N - G, W + .12), L = OV / cos(hoek), pl = i => PLANK[(i * 7 + o.nr * 3) % 5];
    b.doos(3.5, .14, 2.45, 0, -.06, -.12, '#5f3d28');
    for (let i = 0; i < 6; i++) { const y = .08 + i * .39; for (const s of [-1, 1]) b.doos(.07, .38, V - A, s * W, y, (V + A) / 2, pl(i + (s > 0 ? 3 : 0))); b.doos(W * 2, .38, .07, 0, y, A, pl(i + 1)); }
    for (let i = 0; i < 10; i++) b.doos(.315, 2.2, .02, -1.42 + i * .315, .12, A + .05, lamp(o.wand?.[i % o.wand.length] || ['#9a6236', '#8a552e', '#a56c3e'][(i * 5 + o.nr) % 3], .72), {}, 'licht');
    for (const s of [-1, 1]) b.doos(.02, 1.4, 1.95, s * (W - .05), 1, -.15, lamp('#9a6236', .52), {}, 'licht');
    for (const [x, z] of [[-W, V], [W, V], [-W, A], [W, A]]) { b.doos(.15, G + .05, .15, x, 0, z, '#5f3a24'); }
    for (let i = 0; i < 13; i++) b.doos(.238, .92, .06, -1.44 + i * .24, .06, 1.03, i % 2 && o.streep ? HERMELIJN : o.streep || pl(i)); for (const y of [.12, .82]) b.doos(3.14, .09, .03, 0, y, 1.075, '#5f3a24');
    b.doos(3.44, .06, .62, 0, .99, .83, '#b98353'); b.doos(3.3, .16, .13, 0, 2.3, V, '#5f3a24'); for (const s of [-1, 1]) stok(b, [s * W, 1.95, V], [s * (W - .38), 2.32, V], .045, '#6b4530');
    b.vorm([[-W, G], [W, G], [0, N - .05]], .05, '#7b4d30', V - .02); b.vorm([[-W, G], [W, G], [0, N - .05]], .05, '#7b4d30', A - .03);
    for (const s of [-1, 1]) {
      for (let r = 0; r < 5; r++) { const l = (r + .5) / 5 * L; b.geo(new THREE.BoxGeometry(L / 5 + .07, .05, 2.72), pl(r + 2), s * cos(hoek) * l, N - sin(hoek) * l + .03, -.13, { rz: -s * (hoek - .09) }); }
      for (const z of [1.24, -1.5]) b.geo(new THREE.BoxGeometry(L + .04, .17, .055), '#e9d9bd', s * cos(hoek) * L / 2, N - sin(hoek) * L / 2, z, { rz: -s * hoek });
      sneeuwdek(b, s, L * .97, 2.66, hoek, 0, N + .1, -.13, o.nr * 1.7 + s); for (let i = 0; i < 9; i++) { const l = .1 + abs(sin(i * 2.3 + o.nr)) * .24; b.geo(new THREE.ConeGeometry(.032, l, 4), '#dbe9fb', s * OV, N - sin(hoek) * L - .02 - l / 2, -1.3 + i * .3, { rx: PI }); }
      { const van = (1.5 - .12) / (OV - .16), yz = N - sin(hoek) * L; reeks([s * 1.5, meng(N + .05, yz + .1, van), 1.36], [s * (OV - .04), yz + .1, 1.36], 3, WARMWIT); } // niet voor het bord
    }
    b.geo(new THREE.CapsuleGeometry(.14, 2.42, 3, 8), WIT, 0, N + .17, -.13, { rx: HP, schaal: [1.35, 1, .8] });
    for (let i = 0; i < 10; i++) { const kl = i % 2 ? HERMELIJN : o.kleur, x = -1.53 + i * .34; b.doos(.34, .035, .62, x, 2.29, 1.3, kl, { rx: .24 }); b.doos(.34, .12, .025, x, 2.1, 1.595, kl); b.geo(new THREE.CircleGeometry(.17, 6, PI, PI), kl, x, 2.1, 1.608, { schaal: [1, .55, 1] }); }
    reeks([-1.42, 3.2, 1.44], [1.42, 3.2, 1.44], 9, WARMWIT); reeks([-1.65, 2.23, 1.64], [1.65, 2.23, 1.64], 13, BONT); b.geo(new THREE.CapsuleGeometry(.05, 3.1, 2, 6), WIT, 0, 2.38, 1.12, { rz: HP, schaal: [1, 1, 1.5] });
    for (let i = 0; i < 3; i++) groen(b, [-1.66 + i * 1.107, .97, 1.17], [-.553 + i * 1.107, .97, 1.17], 6, .16, .95); for (let i = 0; i < 4; i++) strik(b, -1.66 + i * 1.107, .95, 1.24, .95);
    bord(o.bord, 2.76, .62, 0, 2.83, 1.42);
    for (const s of [-1, 1]) { stok(b, [s * .8, 2.62, .1], [s * .8, 2.42, .1], .01, '#2b2a30'); rol(b, .03, .11, .1, s * .8, 2.33, .1, '#3a3a42', 'vast', {}, 8); kogel(b, .05, s * .8, 2.32, .1, '#ffe2a8', 'licht'); licht(s * .8, 2.31, .1, '#ffcf8a'); }
    gloed.push([b.punt(0, 0, 1.9), 3.6]);
  }
  const beer = (x, y, z, s, kl, ry = 0) => b.met(x, y, z, ry, () => { // knuffelbeer als prijs
    const L = lamp(kl, .95), M = lamp('#f4e3c8', .95); kogel(b, .1 * s, 0, 0, 0, L, 'licht', [1, 1.15, .85]); kogel(b, .085 * s, 0, .16 * s, .01, L, 'licht'); kogel(b, .04 * s, 0, .14 * s, .075 * s, M, 'licht'); kogel(b, .062 * s, 0, 0, .045 * s, M, 'licht');
    for (const q of [-1, 1]) { kogel(b, .032 * s, q * .065 * s, .235 * s, 0, L, 'licht'); kogel(b, .042 * s, q * .1 * s, .03 * s, .04 * s, L, 'licht'); kogel(b, .045 * s, q * .06 * s, -.1 * s, .06 * s, L, 'licht', [1, .8, 1.3]); kogel(b, .011 * s, q * .03 * s, .185 * s, .075 * s, '#241a18', 'licht'); }
  });
  const spar = []; // versierde en gewone dennen: x, z, grootte, kleur van de lichtjes

  /* ---- De poort aan de weg ---- */
  op(PL.poort.x, PL.poort.z, PL.poort.ry, () => {
    for (const s of [-1, 1]) {
      b.doos(.62, .3, .62, s * 1.95, -.05, 0, '#6b4630'); for (let i = 0; i < 11; i++) b.cil(.17, .17, .3, s * 1.95, .22 + i * .3, 0, i % 2 ? HERMELIJN : KERSTROOD, 12, { rz: 0 });
      b.sneeuw(.6, .22, .6, s * 1.95, 3.5, 0); kogel(b, .17, s * 1.95, 3.86, 0, GOUD); b.geo(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, HP), WIT, s * 1.95, -.05, .1, { schaal: [.62, .3, .58] });
      for (let i = 0; i < 16; i++) { const a = i * .8; licht(s * 1.95 + sin(a) * .2, .4 + i * .19, cos(a) * .2, BONT[i % 5]); } strik(b, s * 1.95, 2.35, .2, 1.5);
    }
    b.doos(4.3, .16, .2, 0, 2.62, 0, '#6b4630'); b.doos(4.3, .16, .2, 0, 3.5, 0, '#6b4630'); bord(0, 3.3, .74, 0, 3.06, .135); bord(1, 3.3, .74, 0, 3.06, -.135, PI);
    const B = []; for (let i = 0; i <= 18; i++) { const u = i / 18, a = PI * (1 - u); B.push([cos(a) * 1.95, 3.62 + sin(a) * .72, 0]); } for (let i = 0; i < 18; i++) { stok(b, B[i], B[i + 1], .085, DENGROEN, 'vast', 6); const [x, y] = B[i]; b.geo(new THREE.ConeGeometry(.13, .3, 5), i % 2 ? '#2a6d49' : DENGROEN, x, y, .03, { rz: i * 1.9, rx: .6 }); if (i % 3 === 1) kogel(b, .07, x, y - .04, .12, BALLEN[i % 5]); licht(x, y + .1, .1, WARMWIT[i % 2]); licht(x, y + .1, -.1, WARMWIT[(i + 1) % 2]); }
    plat(b, sterVorm(.34, .15), .08, '#ffd27a', 0, 4.62, -.04, {}, 'licht'); licht(0, 4.62, .1, '#ffd27a'); b.sneeuw(4.2, .16, .3, 0, 3.6, 0); groen(b, [-1.8, 2.58, .12], [1.8, 2.58, .12], 12, .14); reeks([-1.8, 2.56, .16], [1.8, 2.56, .16], 16, BONT, .16);
    gloed.push([b.punt(0, 0, 1.2), 3.4]);
  });
  raak('poort', 4.5, 4.4, .8, PL.poort.x, PL.poort.z, PL.poort.ry);

  /* ---- Blikken gooien ---- */
  const BLIK = { y: 1.2, z: -.72, r: .085, h: .21, x: [-.72, .72] };
  op(PL.blik.x, PL.blik.z, PL.blik.ry, () => {
    chalet({ kleur: KERSTROOD, streep: '#a3222f', bord: 2, nr: 3, wand: ['#a02534', '#8d1f2d'] });
    for (const x of BLIK.x) { b.doos(1.15, .07, .42, x, BLIK.y - .07, BLIK.z, lamp('#d9a56e', .9), {}, 'licht'); b.doos(1.05, 1.02, .3, x, .1, BLIK.z, lamp('#7b4d30', .7), {}, 'licht'); plat(b, sterVorm(.24, .1), .015, lamp('#f3d98a', .95), x, 2.02, -1.17, {}, 'licht'); }
    [['#b9763d', -1.3, 1.78], ['#e9e0d2', -.36, 1.92], ['#d98a9a', 0, 1.92], ['#8a5a38', .36, 1.92], ['#c98a4a', 1.3, 1.78]].forEach(([kl, x, y], i) => beer(x, y, -1.02, 1.25, kl, (i - 2) * -.1)); b.doos(1.3, .035, .26, 0, 1.76, -1.05, lamp('#b9804c', .8), {}, 'licht');
    b.met(1.18, 1.05, .86, .2, () => kist(b, 0, .03, 0, .44, .32, 0, c => { for (let i = 0; i < 6; i++) kogel(c, .065, -.13 + i % 3 * .13, .07, -.06 + floor(i / 3) * .13, ['#d8263a', '#f0e6da', '#2f7d57'][i % 3]); }));
  });
  raak('blik', 3.7, 3.6, 2.6, PL.blik.x, PL.blik.z, PL.blik.ry);

  /* ---- Eendjes vissen: rond bad onder een gestreepte luifel ---- */
  const BAD = { r: 1.18, y: .56 };
  op(PL.eend.x, PL.eend.z, 0, () => {
    b.cil(BAD.r + .1, BAD.r + .02, .62, 0, -.04, 0, '#2f6f9f', 24); for (let i = 0; i < 24; i++) if (i % 2) b.met(0, 0, 0, i / 24 * TAU, () => b.doos(.31, .6, .03, 0, -.02, BAD.r + .07, HERMELIJN));
    ring(b, BAD.r + .05, .07, 0, .6, 0, '#e9d9bd', 'vast', { rx: HP }, TAU, 26); b.geo(new THREE.CircleGeometry(BAD.r, 26), '#4d9cc4', 0, BAD.y + .025, 0, { rx: -HP }); for (const r of [.42, .8, 1.05]) b.geo(new THREE.RingGeometry(r, r + .025, 26), '#8fcbe4', 0, BAD.y + .031, 0, { rx: -HP });
    b.cil(.16, .2, .72, 0, 0, 0, '#c9853c', 12); b.cil(.3, .1, .1, 0, .7, 0, '#e9d9bd', 14); kogel(b, .12, 0, .86, 0, '#d8263a'); // middenzuil
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { for (let i = 0; i < 8; i++) b.cil(.07, .07, .325, x * 1.65, i * .325, z * 1.65, i % 2 ? HERMELIJN : '#2c6b8f', 8); b.geo(new THREE.SphereGeometry(1, 8, 4, 0, TAU, 0, HP), WIT, x * 1.65, -.05, z * 1.65, { schaal: [.32, .18, .3] }); }
    for (let z = 0; z < 4; z++) b.met(0, 0, 0, z * HP, () => { // tentdak in banen, met een sneeuwlaag erop en een schulprand
      const n = 8, R = 1.92; for (let i = 0; i < n; i++) { const x0 = -R + i * 2 * R / n, x1 = x0 + 2 * R / n, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 2.58, R, x1, 2.58, R, 0, 3.62, 0], 3)); g.computeVertexNormals(); const kl = (i + z) % 2 ? HERMELIJN : '#2c7fa8'; b.geo(g, kl); b.doos(2 * R / n, .15, .025, (x0 + x1) / 2, 2.44, R, kl); b.geo(new THREE.CircleGeometry(R / n, 6, PI, PI), kl, (x0 + x1) / 2, 2.44, R + .013, { schaal: [1, .5, 1] }); }
      { const g = new THREE.BufferGeometry(), S = .74; g.setAttribute('position', new THREE.Float32BufferAttribute([-R * S, 3.62 - 1.04 * S + .06, R * S, R * S, 3.62 - 1.04 * S + .06, R * S, 0, 3.72, 0], 3)); g.computeVertexNormals(); b.geo(g, WIT); for (let i = 0; i < 7; i++) { const x = (i / 6 - .5) * 2 * R * S; b.geo(new THREE.SphereGeometry(.13 + .05 * toeval(i + z * 9), 7, 5), WIT, x * .97, 3.62 - 1.04 * S + .02, R * S * .98, { schaal: [1.7, .5, 1] }); } }
      if (z) reeks([-R, 2.62, R + .04], [R, 2.62, R + .04], 11, BONT); else reeks([-R, 2.33, R + .06], [R, 2.33, R + .06], 11, BONT); b.doos(3.3, .08, .08, 0, 2.5, 1.65, '#6b4630'); stok(b, [1.65, 2.55, 1.65], [0, 3.55, 0], .035, '#6b4630');
    });
    kogel(b, .13, 0, 3.78, 0, GOUD); bord(3, 2.76, .62, 0, 2.86, 1.98); reeks([-1.42, 3.23, 2], [1.42, 3.23, 2], 9, WARMWIT); licht(0, 2.35, 0, '#ffd59a'); kogel(b, .07, 0, 2.36, 0, '#ffe2a8', 'licht'); stok(b, [0, 2.4, 0], [0, 3.5, 0], .012, '#2b2a30');
    for (let i = 0; i < 4; i++) beer(-1.1 + i * .73, 2.32, -1.62, .95, ['#e8c14a', '#d98a9a', '#7fb2d8', '#e9e0d2'][i]); gloed.push([b.punt(0, 0, 1.6), 3.4]);
  });
  raak('eend', 3.9, 3.9, 3.9, PL.eend.x, PL.eend.z);

  /* ---- Warme chocolademelk en oliebollen ---- */
  op(PL.choco.x, PL.choco.z, PL.choco.ry, () => {
    chalet({ kleur: '#2c6b49', bord: 4, nr: 5 });
    for (const y of [1.3, 1.75]) b.doos(3.05, .035, .26, 0, y, -1.08, lamp('#b9804c', .8), {}, 'licht'); for (let i = 0; i < 11; i++) { const x = -1.35 + i * .27; b.cil(.065, .055, .15, x, 1.335, -1.06, lamp(['#c22b3c', '#f0e6da', '#2f7d57'][i % 3], .95), 8, {}, 'licht'); if (i % 2) b.cil(.07, .07, .2, x, 1.785, -1.06, lamp(['#7a4a2a', '#e8c98a'][(i >> 1) % 2], .9), 8, {}, 'licht'); }
    b.met(.82, 1.05, .72, 0, () => { rol(b, .25, .22, .36, 0, .06, 0, '#b5762f', 'vast', {}, 14); ring(b, .25, .022, 0, .42, 0, '#e0a95a', 'vast', { rx: HP }, TAU, 14); b.geo(new THREE.CircleGeometry(.235, 14), '#4a2413', 0, .4, 0, { rx: -HP }); for (const q of [-1, 1]) ring(b, .06, .014, q * .27, .28, 0, '#7a4a1c', 'vast', {}, TAU, 8); stok(b, [.05, .36, 0], [.16, .72, -.12], .014, '#d9c7a0'); stoom.push([b.punt(0, .45, 0), 1, 0]); });
    b.met(-.62, 1.05, .8, 0, () => { b.cil(.36, .3, .05, 0, 0, 0, '#e9e0d2', 16); for (let i = 0; i < 15; i++) { const l = i < 8 ? 0 : i < 13 ? 1 : 2, n = [8, 5, 2][l], j = i - [0, 8, 13][l], r = [.24, .14, .05][l], a = j / n * TAU + l; kogel(b, .085, sin(a) * r, .1 + l * .12, cos(a) * r, ['#b9702f', '#a9612a', '#c47c38'][i % 3]); kogel(b, .06, sin(a) * r, .155 + l * .12, cos(a) * r, '#fbf4ec', 'vast', [1, .45, 1]); } stoom.push([b.punt(0, .35, 0), .55, 0]); });
    for (let i = 0; i < 3; i++) { const x = .18 + i * .16; b.cil(.05, .042, .12, x, 1.05, .98, ['#c22b3c', '#f0e6da', '#2f7d57'][i], 8); kogel(b, .044, x, 1.18, .98, '#fff8ee', 'vast', [1, .7, 1]); }
    ton(b, -2.05, .35, .28, .8, .1);
  });
  raak('choco', 3.7, 3.6, 2.6, PL.choco.x, PL.choco.z, PL.choco.ry);
  for (const [tx, tz] of TAFELS) op(tx, tz, tx, () => { ton(b, 0, 0, .3, .98); rol(b, .44, .44, .05, 0, .98, 0, '#b98353', 'vast', {}, 14); rol(b, .05, .05, .12, .05, 1.03, .05, '#f7f0e0', 'vast', {}, 7); b.geo(new THREE.ConeGeometry(.018, .06, 5), '#ffc861', .05, 1.19, .05, {}, 'licht'); licht(.05, 1.2, .05, '#ffc873'); rol(b, .09, .07, .04, -.17, 1.03, -.12, '#f3ece0', 'vast', {}, 10); for (let i = 0; i < 3; i++) kogel(b, .05, -.17 + sin(i * 2.1) * .04, 1.09, -.12 + cos(i * 2.1) * .04, '#b9702f'); });

  /* ---- Het reuzenrad: vaste delen ---- */
  const RAD = PL.rad, RY = YR + RAD.as;
  b.met(RAD.x, YR, RAD.z, 0, () => {
    for (const z of [-1.02, 1.02]) { for (const s of [-1, 1]) { stok(b, [s * 1.72, -.3, z * 1.12], [0, RAD.as + .1, z * .98], .085, '#8f1d2c', 'vast', 8); b.geo(new THREE.SphereGeometry(1, 9, 5, 0, TAU, 0, HP), WIT, s * 1.72, -.06, z * 1.12, { schaal: [.38, .24, .34] }); reeks([s * 1.66, .3, z * 1.13], [s * .1, RAD.as - .1, z * 1.06], 11, WARMWIT); } b.doos(1.05, .1, .09, 0, 2.78, z * 1.04, '#8f1d2c'); }
    b.geo(new THREE.CylinderGeometry(.13, .13, 2.3, 14), GOUD, 0, RAD.as, 0, { rx: HP });
  });
  b.met(RAD.x, YR, RAD.z, 0, () => { // houten instapvloer met treden en leuningen
    for (let i = 0; i < 9; i++) b.doos(2.7, .06, .16, 0, .34, .78 + i * .165, i % 2 ? '#a3714a' : '#96653f'); b.doos(2.66, .36, .08, 0, 0, 2.2, '#6b4630'); for (const s of [-1, 1]) b.doos(.08, .36, 1.5, s * 1.3, 0, 1.45, '#6b4630');
    for (let i = 0; i < 2; i++) b.doos(1.5, .24 - i * .12, .36, 0, 0, 2.38 + i * .34, i ? '#96653f' : '#8a5a38'); b.doos(1.6, .34, 1.3, 0, 0, -.1, '#5f3d28');
    for (const s of [-1, 1]) { for (const z of [.95, 2.12]) { b.cil(.045, .05, .95, s * 1.28, .38, z, '#c9ced6', 8); kogel(b, .07, s * 1.28, 1.36, z, GOUD); } stok(b, [s * 1.28, 1.24, .95], [s * 1.28, 1.24, 2.12], .03, KERSTROOD, 'vast', 6); stok(b, [s * 1.28, .85, .95], [s * 1.28, .85, 2.12], .022, KERSTROOD, 'vast', 6); stok(b, [s * 1.28, 1.24, 2.12], [s * .78, 1.24, 2.12], .03, KERSTROOD, 'vast', 6); b.cil(.045, .05, .95, s * .78, .38, 2.12, '#c9ced6', 8); kogel(b, .07, s * .78, 1.36, 2.12, GOUD); }
    b.doos(.3, .9, .3, -1.02, .38, 1.35, '#2c6b49'); b.doos(.36, .06, .36, -1.02, 1.28, 1.35, GOUD); // kastje van de bediener
    bord(5, 1.85, .42, 0, 2.66, 1.18); gloed.push([b.punt(0, 0, 3), 3.6]);
  });
  raak('rad', 5.4, 6.6, 2, RAD.x, RAD.z);

  /* ---- De sleeheuvel: vlag, lampjes langs de baan, hekje, borden ---- */
  for (let i = 0; i < 7; i++) for (const q of [-1.72, 1.72]) { // zuurstokken met een lichtje, aan weerszijden van de baan
    const s = .4 + i * 2.15, [x, z] = baan(s, q); op(x, z, baanKoers(s), () => { for (let j = 0; j < 4; j++) b.cil(.045, .045, .19, 0, j * .19 - .05, 0, j % 2 ? HERMELIJN : KERSTROOD, 7); b.bol(.085, 0, .8, 0, '#ffdf9a', {}, 'licht'); licht(0, .8, 0, BONT[i % 5], s * .5); hoopje(.18); });
    if (i) { const [ox, oz] = baan(s - 2.15, q); reeks([ox, hoogte(ox, oz) + .74, oz], [x, hoogte(x, z) + .74, z], 6, BONT, .13); stok(b, [ox, hoogte(ox, oz) + .74, oz], [(ox + x) / 2, (hoogte(ox, oz) + hoogte(x, z)) / 2 + .6, (oz + z) / 2], .008, '#3a2a24', 'vast', 3); stok(b, [(ox + x) / 2, (hoogte(ox, oz) + hoogte(x, z)) / 2 + .6, (oz + z) / 2], [x, hoogte(x, z) + .74, z], .008, '#3a2a24', 'vast', 3); }
  }
  function hoopje(r) { b.geo(new THREE.SphereGeometry(1, 8, 4, 0, TAU, 0, HP), WIT, 0, -.05, 0, { schaal: [r, r * .6, r] }); }
  const VLAG = baan(-1.7, -1.95); op(...VLAG, 0, () => { b.cil(.05, .07, 3.7, 0, -.2, 0, '#d9c7a0', 8); kogel(b, .1, 0, 3.55, 0, GOUD); hoopje(.45); });
  { // hekje rond de achterkant van het plateau
    const p = [[-3.1, 2.35], [-3.25, .9], [-3.25, -.6], [-2.7, -1.9], [-1.2, -2.25], [.4, -2.3]].map(([s, q]) => { const x = TOP.x + DX * s + DZ * q, z = TOP.z + DZ * s - DX * q; return [x, hoogte(x, z), z]; });
    p.forEach(([x, y, z], i) => { b.met(x, y, z, 0, () => { b.doos(.12, 1.05, .12, 0, -.15, 0, '#8a5f44'); b.sneeuw(.2, .1, .2, 0, .9, 0); }); if (i) { const o = p[i - 1]; for (const h of [.35, .7]) stok(b, [o[0], o[1] + h, o[2]], [x, y + h, z], .045, '#9a6b4a', 'vast', 5); b.met(0, 0, 0, 0, () => reeks([o[0], o[1] + .84, o[2]], [x, y + .84, z], 5, BONT, .06)); } });
  }
  { const [x, z] = baan(6.4, 1), m = raak('heuvel', 7, 4.4, 15, x, z, KOERS, { laag: 1 }); m.position.y = 2.2; m.rotation.x = .3; m.rotation.order = 'YXZ'; m.updateMatrixWorld(); } // enkel om op te tikken

  /* ---- Het sneeuwballenplein: een hekje van zuurstokken. De forten, het scorebord en de rest: zie elfensneeuw.js ---- */
  const zuurstok = (x, z, ry = 0) => op(x, z, ry, () => { for (let i = 0; i < 9; i++) { const u = i / 8, h = klem((u - .62) / .38, 0, 1) * PI; b.cil(.055, .055, .15, (1 - cos(h)) * .13, u < .62 ? u * 1.28 : .79 + sin(h) * .14, 0, i % 2 ? HERMELIJN : KERSTROOD, 7, { rz: -h }); } hoopje(.17); });
  const koord = (p, n = 9) => { for (let i = 0; i < p.length; i++) { zuurstok(...p[i], i % 2 ? .5 : -.5); if (!i) continue; const [x0, z0] = p[i - 1], [x1, z1] = p[i]; for (let j = 1; j < n; j++) { const u = j / n, x = meng(x0, x1, u), z = meng(z0, z1, u), y = .58 - sin(u * PI) * .2; op(x, z, 0, () => { b.geo(new THREE.ConeGeometry(.075, .19, 5), j % 2 ? DENGROEN : '#2c7a50', 0, y, 0, { rz: 1.4 + j * .5, rx: j }); if (j % 4 === 2) kogel(b, .055, 0, y - .07, .04, j % 8 === 2 ? '#e03048' : GOUD); if (j % 2) licht(0, y + .04, 0, BONT[j % 5]); }); } } };
  koord([[4.9, 61.6], [4.8, 63.4], [4.9, 65.2], [5.3, 66.9], [7.2, 67.4], [9.1, 67.5], [11, 67.5], [12.9, 67.5], [14.8, 67.4], [16.6, 66.9]]); koord([[7.9, 60.2], [9.7, 60.0], [11.5, 60.2]]);

  /* ---- Palen met lichtslingers, sneeuwhopen, pakjes, dennen en zitbankjes ---- */
  const PALEN = { A: [7.0, 49.5], B: [12.4, 49.3], C: [17.8, 49.3], H: [22.6, 49.0] } /* achter de kramen: zo hangt er niets boven het plein en blijft het zicht vrij */, paalTop = n => { const [x, z] = PALEN[n]; return [x, Y0 + 4.55, z]; };
  for (const [x, z] of Object.values(PALEN)) b.met(x, Y0, z, 0, () => { b.cil(.06, .09, 4.65, 0, -.1, 0, '#5b3a2a', 7); kogel(b, .13, 0, 4.65, 0, GOUD); hoopje(.34); groen(b, [-.16, 2.9, 0], [.16, 2.9, 0], 4, .05, 1.1); strik(b, 0, 2.86, .1, 1); });
  const poortTop = s => [PL.poort.x + cos(PL.poort.ry) * 1.95 * s, Y0 + 3.55, PL.poort.z - sin(PL.poort.ry) * 1.95 * s];
  for (const [p, q, n, kl] of [[paalTop('A'), paalTop('B'), 13, WARMWIT], [paalTop('B'), paalTop('C'), 13, BONT], [paalTop('C'), paalTop('H'), 12, WARMWIT]]) {
    const pt = t => [meng(p[0], q[0], t), meng(p[1], q[1], t) - .5 * 4 * t * (1 - t), meng(p[2], q[2], t)]; for (let i = 0; i < 6; i++) stok(b, pt(i / 6), pt((i + 1) / 6), .012, '#3a2a24', 'vast', 3); reeks(p, q, n, kl, .5);
  }
  for (const [x, z, r, h, d] of [[4.3, 57.0, .7, .4, .6], [12.35, 50.4, .9, .5, .7], [17.2, 47.9, 1.0, .55, .7], [29.2, 49.0, .9, .5, .7], [41.0, 58.8, .9, .45, .7], [37.4, 63.6, 1.3, .6, .9], [32.6, 66.4, .8, .35, .6], [8.6, 72.6, 1.2, .5, .8]]) hoop(x, z, r, h, d);
  const pakje = (x, z, m, h, kl, l, ry, y = 0) => op(x, z, ry, () => { b.doos(m, h, m, 0, y, 0, kl); b.doos(m + .02, h + .02, m * .16, 0, y, 0, l); b.doos(m * .16, h + .02, m + .02, 0, y, 0, l); for (const w of [-1, 1]) kogel(b, m * .13, w * m * .13, y + h + .03, 0, l, 'vast', [1.25, .7, .6]); });
  spar.push([6.15, 55.6, .55, 'bont'], [12.35, 51.6, .5, 'warm'], [17.8, 50.5, .38, 'ijs'], [29.1, 51.3, .45, 'rood'], [39.2, 63.2, .8, 'bont'], [36.4, 66, .85, 'warm'], ...PLEINBOMEN.filter(q => q[0] !== 18.3)); // die ene stond voor het kampvuur
  bouwKampvuur({ THREE, b, op, licht, reeks, bord, raak, spar, stoom, toeval, stok, kogel, ring, groen, strik, WIT, GOUD, KERSTROOD, HERMELIJN, WARMWIT, BONT });
  for (const [x, z] of [[6.15, 55.6], [16.4, 61.4], [36.4, 66], [39.2, 63.2]]) { const v = x > 20 ? 1.35 : 1.05; pakje(x + v * .8, z + .5, .5, .42, '#c22b3c', '#fbe7b2', .3); pakje(x - v * .75, z + .75, .44, .36, '#2f7d57', '#ffe9a8', .9); pakje(x + .1, z + v, .4, .5, '#3f77ad', '#ffffff', .5); }
  const bank = (x, z, ry) => op(x, z, ry, () => { for (const q of [-.7, .7]) b.doos(.1, .42, .42, q, -.04, 0, '#3a3a42'); for (let i = 0; i < 3; i++) b.doos(1.7, .05, .12, 0, .38, -.14 + i * .14, '#96653f'); for (const y of [.62, .8]) b.doos(1.7, .11, .05, 0, y, -.24, '#96653f', { rx: -.15 }); for (const q of [-.7, .7]) b.doos(.07, .5, .06, q, .4, -.24, '#3a3a42', { rx: -.15 }); b.sneeuw(.6, .06, .36, -.5, .42, 0); }); for (const q of BANKEN) bank(...q);
  // de bosrand achter en naast de heuvel. De kleinste staan het dichtst bij de baan van de slee
  for (const [x, z, s, sier] of [[39.6, 42.6, .9, 'rood'], [42.2, 43.6, 1.1], [44.6, 42.4, 1.25], [43, 47.3, 1.2, 'warm'], [43.6, 51.2, 1.3], [43.2, 55.2, 1.2, 'ijs'], [44.9, 49, 1.45], [45.4, 53.2, 1.5], [44.4, 57.6, 1.35], [45.8, 45.6, 1.4], [47.6, 49.4, 1.5], [47.8, 53.8, 1.6], [46.6, 58.2, 1.5], [42.8, 60.2, 1.3, 'bont'], [41.4, 64.6, 1.2], [44.8, 63.6, 1.6], [40.8, 67.2, 1.45, 'rood'], [44.6, 69.6, 1.7], [38.6, 71.6, 1.4, 'warm'], [35.6, 40.6, .8, 'bont'], [41.6, 39.6, 1.2], [45.4, 41, 1.5], [48.8, 45, 1.6], [50.6, 51.4, 1.7], [50.2, 57.2, 1.7], [49.2, 62.8, 1.8], [49.4, 40, 1.6]]) spar.push([x, z, s, sier]);
  function zetDennen(spar, groep) {
    k.hangBallen(spar.filter(q => q[3]), groep); for (const [x, z, s, sier] of spar) if (sier && s < 1.15) raak('sierboom', 2.6 * s, 5.3 * s, 2.6 * s, x, z, 0, { laag: 1, boom: [x, z, s, sier] });
    const m = new THREE.InstancedMesh(boomVorm, woudMat, spar.length), o = new THREE.Object3D(), kl = new THREE.Color(); spar.forEach(([x, z, s, sier], i) => { const lang = sier ? 1 : .9 + toeval(i) * .35; o.position.set(x, hoogte(x, z) - .1, z); o.scale.set(s, s * lang, s); o.rotation.y = sier ? 0 : i * 1.7; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, kl.setScalar(.84 + .16 * toeval(i + 50))); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); groep.add(m);
    for (const [x, z, s, sier] of spar) if (sier) { const y0 = hoogte(x, z) - .1, n = s >= 1 ? 74 : 30; for (let i = 0; i < n; i++) { const t = i / n, y = .75 + t * 4.1, r = 1.62 * (1 - t) ** .9 + .06, a = i * .78; lampen.push({ p: new V3(x + sin(a) * r * s, y0 + y * s, z + cos(a) * r * s), k: SIERKLEUR[sier][i % SIERKLEUR[sier].length] }); } b.met(x, y0 + 5.3 * s, z, 0, () => plat(b, sterVorm(.3 * s, .13 * s), .05, '#ffd27a', 0, 0, -.025, {}, 'licht')); lampen.push({ p: new V3(x, y0 + 5.3 * s, z + .05), k: '#ffd27a' }); }
  }
  zetDennen(spar, groep);

  /* ---- Rijkere aankleding: lichtbogen, sterren, sneeuwvlokken, vlaggetjes, zweefmolen, suikerspin ---- */
  const vlok = (x, y, z, r, ry = 0) => { b.met(x, y, z, ry, () => { for (let i = 0; i < 3; i++) { b.geo(new THREE.BoxGeometry(2 * r, .11 * r, .03), '#d6eaff', 0, 0, 0, { rz: i * PI / 3 }, 'licht'); } for (let i = 0; i < 6; i++) { const a = i * PI / 3; for (const q of [-1, 1]) b.geo(new THREE.BoxGeometry(.36 * r, .09 * r, .03), '#d6eaff', cos(a) * r * .72 + cos(a + q * 1) * r * .15, sin(a) * r * .72 + sin(a + q * 1) * r * .15, 0, { rz: a + q }, 'licht'); } }); lampen.push({ p: new V3(x, y, z), k: '#bfe0ff' }); };
  const hangster = (x, y, z, r, ry = 0) => { b.met(x, y, z, ry, () => plat(b, sterVorm(r, r * .44), .05, '#ffd27a', 0, 0, -.025, {}, 'licht')); lampen.push({ p: new V3(x, y, z), k: '#ffd27a' }); };
  const VLAGKL = ['#c4263a', '#f6ece0', '#2f8f63', '#e0a030', '#3b78b8'], vlaggetjes = (a, c, door, stap = .42) => { // wimpels aan een koord
    const L = hypot(c[0] - a[0], c[2] - a[2]), n = max(3, Math.round(L / stap)), pt = t => [meng(a[0], c[0], t), meng(a[1], c[1], t) - door * 4 * t * (1 - t), meng(a[2], c[2], t)]; for (let i = 0; i < 6; i++) stok(b, pt(i / 6), pt((i + 1) / 6), .009, '#e9dcc0', 'vast', 3);
    for (let i = 0; i < n; i++) { const p = pt((i + .5) / n), dx = (c[0] - a[0]) / L * .13, dz = (c[2] - a[2]) / L * .13, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([p[0] - dx, p[1], p[2] - dz, p[0] + dx, p[1], p[2] + dz, p[0], p[1] - .32, p[2], p[0] + dx, p[1], p[2] + dz, p[0] - dx, p[1], p[2] - dz, p[0], p[1] - .32, p[2]], 3)); g.computeVertexNormals(); b.geo(g, VLAGKL[i % 5]); }
  };
  for (const [i, [x, z0, z1]] of [].entries()) { // geen lichtbogen meer boven de wandelstraat: ze hingen in beeld tijdens de rondgang
    const g0 = hoogte(x, z0), B = []; for (let j = 0; j <= 20; j++) { const a = PI * j / 20; B.push([x, g0 + 1.75 + sin(a) * 2.35, meng(z0, z1, .5 - .5 * cos(a))]); } for (const z of [z0, z1]) { b.met(x, g0, z, 0, () => { b.cil(.05, .07, 1.85, 0, -.1, 0, i % 2 ? '#2c6b49' : KERSTROOD, 7); hoopje(.24); strik(b, 0, 1.35, .08, .9); }); reeks([x, g0 + .3, z], [x, g0 + 1.7, z], 5, WARMWIT); }
    for (let j = 0; j < 20; j++) { stok(b, B[j], B[j + 1], .045, i % 2 ? '#2c6b49' : KERSTROOD, 'vast', 5); reeks(B[j], B[j + 1], 1, i % 2 ? BONT.slice(j % 4) : WARMWIT); } if (i % 2) hangster(x, g0 + 3.62, (z0 + z1) / 2, .3, HP); else vlok(x, g0 + 3.62, (z0 + z1) / 2, .34, HP);
  }
  raak('fort', 9.6, 1.5, 3.4, 10.5, 64.9); // tikken = de grote aanval
  bouwPlein({ THREE, b, op: (x, z, ...q) => { if (x !== 16.9 || z !== 63.6) op(x, z, ...q); } /* de lantaarnpaal in de zitkring van het kampvuur is weg: het vuur geeft licht genoeg */, bord, kogel, stok, licht, reeks, gloed, WIT, GOUD, hoogte, plat, sterVorm, BONT, WARMWIT, KERSTROOD, HERMELIJN, groen, strik, lantaarn, vlaggetjes, hoop });
  vlok(...paalTop('A').map((q, i) => q + [0, .55, 0][i]), .34); hangster(...paalTop('H').map((q, i) => q + [0, .5, 0][i]), .26); hangster(...paalTop('B').map((q, i) => q + [0, .5, 0][i]), .32);
  { const laag = (n, d = .75) => paalTop(n).map((q, i) => i === 1 ? q - d : q); vlaggetjes(laag('A'), laag('B'), .12); vlaggetjes(laag('B'), laag('C'), .12); vlaggetjes(laag('C'), laag('H'), .12); }
  // start en finish van de sleebaan
  const sleeboog = (s, nr, kl) => { const [x, z] = baan(s); b.met(x, hoogte(x, z), z, baanKoers(s), () => {
    for (const q of [-1, 1]) { for (let i = 0; i < 9; i++) b.cil(.085, .085, .34, q * 1.62, -.3 + i * .34, 0, i % 2 ? HERMELIJN : kl, 9); kogel(b, .13, q * 1.62, 2.86, 0, GOUD); b.geo(new THREE.SphereGeometry(1, 8, 4, 0, TAU, 0, HP), WIT, q * 1.62, -.1, 0, { schaal: [.36, .3, .36] }); reeks([q * 1.62, .4, .1], [q * 1.62, 2.6, .1], 8, BONT); }
    b.doos(3.4, .1, .12, 0, 2.2, 0, '#6b4630'); bord(nr, 2.5, .54, 0, 2.62, .08); bord(nr, 2.5, .54, 0, 2.62, -.08, PI); b.sneeuw(3.2, .14, .3, 0, 2.92, 0); groen(b, [-1.5, 2.2, .1], [1.5, 2.2, .1], 11, .1); reeks([-1.5, 3.04, .06], [1.5, 3.04, .06], 11, WARMWIT); reeks([-1.5, 2.12, .1], [1.5, 2.12, .1], 11, BONT, .08);
  }); };
  sleeboog(1.4, 8, '#2c6b49'); sleeboog(12.2, 9, KERSTROOD);
  const baal = (s, q, dr = 0, y = 0) => { const [x, z] = baan(s, q); op(x, z, baanKoers(s) + HP + dr, () => { b.geo(new RoundedBoxGeometry(1.05, .5, .55, 1, .06), '#d8b052', 0, .22 + y, 0); for (const w of [-.27, .27]) b.doos(.04, .52, .57, w, -.03 + y, 0, '#8a5a38'); if (!y || y > .3) b.sneeuw(.7, .07, .4, .1, .46 + y, 0); }); };
  baal(13.3, -2.4); baal(14.5, -2.35, .12); baal(15.7, -2.1, .3); baal(9.9, -2.5, .06); baal(9.4, 2.6, -.05); baal(10.6, 2.6, .08); // naast de uitloop
  { // lichtpaaltjes langs het pad naar boven, aan de buitenkant
    const c = new THREE.CatmullRomCurve3(PADPUNTEN.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal'); let vorig = null; for (let i = 0; i < 9; i++) { const u = .1 + i * .083, p = c.getPointAt(u), t = c.getTangentAt(u), h = atan2(t.x, t.z), x = p.x - cos(h) * 1.0, z = p.z + sin(h) * 1.0, y = hoogte(x, z); b.met(x, y, z, 0, () => { b.cil(.035, .05, .95, 0, -.15, 0, '#5b3a2a', 6); b.cil(.09, .06, .16, 0, .8, 0, '#ffd48c', 6, {}, 'licht'); b.cil(.02, .12, .09, 0, .96, 0, '#2c3a3a', 6); hoopje(.16); }); lampen.push({ p: new V3(x, y + .88, z), k: '#ffc061' }); if (vorig) reeks([vorig[0], vorig[1] + .74, vorig[2]], [x, y + .74, z], 6, WARMWIT, .16); vorig = [x, y, z]; }
  }
  for (const [s, q, kl] of [[4.0, -3.6, '#c4263a'], [8.4, -3.7, '#2f8f63'], [3.4, 3.7, '#e0a030'], [8.6, 3.7, '#3b78b8']]) { const [x, z] = baan(s, q); op(x, z, -.35, () => { b.cil(.03, .045, 2.3, 0, -.2, 0, '#d9c7a0', 7); kogel(b, .06, 0, 2.12, 0, GOUD); for (const r of [0, PI]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(r ? [.02, 1.45, 0, .02, 2.05, 0, .85, 1.72, .05] : [.02, 2.05, 0, .02, 1.45, 0, .85, 1.72, .05], 3)); g.computeVertexNormals(); b.geo(g, kl); } hoopje(.22); }); }
  const KORF = [33.3, 44.5]; op(...KORF, 0, () => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; stok(b, [sin(a) * .3, -.1, cos(a) * .3], [sin(a) * .2, .5, cos(a) * .2], .022, '#2b2a30', 'vast', 5); } for (const [r, y] of [[.2, .46], [.27, .64], [.31, .84]]) ring(b, r, .018, 0, y, 0, '#2b2a30', 'vast', { rx: HP }, TAU, 14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; stok(b, [sin(a) * .2, .46, cos(a) * .2], [sin(a) * .31, .86, cos(a) * .31], .013, '#2b2a30', 'vast', 4); } for (let i = 0; i < 6; i++) kogel(b, .08, sin(i * 2.4) * .12, .58 + .03 * (i % 3), cos(i * 2.4) * .12, ['#ff7a2a', '#ffb04e', '#e8481c'][i % 3], 'licht'); gloed.push([b.punt(0, 0, 0), 2.2, .9]); });
  // zweefmolen: het vaste deel
  const ZW = PL.zweef, ZY = hoogte(ZW.x, ZW.z); b.met(ZW.x, ZY, ZW.z, 0, () => {
    b.cil(.95, 1.05, .2, 0, -.05, 0, '#8a5a38', 20); b.cil(.62, .72, .3, 0, .15, 0, KERSTROOD, 16); for (let i = 0; i < 9; i++) b.cil(.17, .17, .3, 0, .42 + i * .3, 0, i % 2 ? HERMELIJN : KERSTROOD, 12); for (let i = 0; i < 24; i++) { const a = i * .9; licht(sin(a) * .2, .5 + i * .105, cos(a) * .2, BONT[i % 5]); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; licht(sin(a) * .98, .18, cos(a) * .98, WARMWIT[i % 2]); }
    gloed.push([b.punt(0, 0, 0), 3.8, .8]); });
  b.met(ZW.x, ZY, ZW.z, .2, () => { b.cil(.05, .06, .95, 0, 3.6, 0, HOUT, 8); bord(11, 1.55, .34, 0, 4.38, .05); bord(11, 1.55, .34, 0, 4.38, -.05, PI); b.sneeuw(1.68, .1, .2, 0, 4.55, 0); reeks([-.78, 4.66, .06], [.78, 4.66, .06], 7, BONT); });
  raak('zweef', 4.4, 3.9, 4.4, ZW.x, ZW.z);
  // karretje met suikerspin
  op(PL.suiker.x, PL.suiker.z, 0, () => {
    b.doos(1.5, .72, .8, 0, .34, 0, '#e58ab4'); for (let i = 0; i < 6; i++) if (i % 2) b.doos(.25, .7, .02, -.625 + i * .25, .35, .41, HERMELIJN); b.doos(1.62, .06, .92, 0, 1.06, 0, '#b98353'); for (const x of [-.55, .55]) { ring(b, .3, .035, x, .3, .47, '#7a4e32', 'vast', {}, TAU, 16); for (let i = 0; i < 4; i++) b.geo(new THREE.BoxGeometry(.58, .03, .03), '#c9853c', x, .3, .47, { rz: i * PI / 4 }); kogel(b, .05, x, .3, .49, GOUD); }
    rol(b, .34, .26, .16, -.32, 1.12, 0, '#d9dde2', 'vast', {}, 16); b.geo(new THREE.CircleGeometry(.31, 16), '#f7c2d8', -.32, 1.265, 0, { rx: -HP }); kogel(b, .13, -.32, 1.32, 0, '#ffb3d1', 'vast', [1.3, .7, 1.1]);
    for (let i = 0; i < 4; i++) { const x = .12 + i * .17; b.geo(new THREE.ConeGeometry(.02, .24, 6), '#fbf6ee', x, 1.24, -.12, { rx: PI }); for (let j = 0; j < 4; j++) kogel(b, .075, x + sin(j * 2.4) * .04, 1.42 + (j % 3) * .045, -.12 + cos(j * 2.4) * .04, ['#ffb3d1', '#bfe0ff', '#fff3b8', '#ffc7dd'][i]); }
    for (const x of [-.7, .7]) b.cil(.03, .03, 1.3, x, 1.06, -.34, HERMELIJN, 7); for (let i = 0; i < 8; i++) b.doos(.235, .04, 1.1, -.82 + i * .235, 2.36, 0, i % 2 ? HERMELIJN : '#e0609a', { rx: .12 }); for (let i = 0; i < 8; i++) b.geo(new THREE.CircleGeometry(.117, 6, PI, PI), i % 2 ? HERMELIJN : '#e0609a', -.82 + i * .235, 2.31, .56); b.sneeuw(1.8, .12, .8, 0, 2.42, -.1); bord(10, 1.74, .4, 0, 2.86, .3); b.cil(.03, .03, .5, -.7, 2.36, .24, HOUT, 6); b.cil(.03, .03, .5, .7, 2.36, .24, HOUT, 6); reeks([-.88, 2.2, .58], [.88, 2.2, .58], 9, BONT); licht(0, 2.2, 0, '#ffcf8a'); gloed.push([b.punt(0, 0, .9), 2.4]);
  });
  raak('suiker', 1.9, 3, 1.1, PL.suiker.x, PL.suiker.z);
  // sneeuwpoppen: een met hoed en sjaal bij het pad, en een waar de kinderen nog aan bouwen
  const sneeuwpop = (x, z, ry, s_, kl, af) => op(x, z, ry, () => { b.bol(.55 * s_, 0, .44 * s_, 0, WIT); b.bol(.4 * s_, 0, 1.14 * s_, 0, WIT); if (af) { b.bol(.28 * s_, 0, 1.68 * s_, 0, WIT); b.geo(new THREE.ConeGeometry(.045 * s_, .3 * s_, 7), '#ef7d2a', 0, 1.68 * s_, .38 * s_, { rx: HP }); for (const q of [-1, 1]) b.bol(.035 * s_, q * .1 * s_, 1.77 * s_, .24 * s_, '#2a2430'); b.cil(.3 * s_, .3 * s_, .04, 0, 1.88 * s_, 0, '#2a2430', 14); b.cil(.19 * s_, .2 * s_, .3 * s_, 0, 1.9 * s_, 0, '#2a2430', 14); b.cil(.205 * s_, .205 * s_, .07, 0, 1.93 * s_, 0, kl, 14); ring(b, .25 * s_, .06 * s_, 0, 1.47 * s_, 0, kl, 'vast', { rx: HP }, TAU, 14); b.doos(.12 * s_, .4 * s_, .05, .14 * s_, 1.06 * s_, .36 * s_, kl, { rx: -.12 }); }
    for (const y of [.95, 1.12, 1.29]) b.bol(.04 * s_, 0, y * s_, .39 * s_, '#2a2430'); for (const q of [-1, 1]) b.geo(new THREE.CylinderGeometry(.018, .03, .7 * s_, 5), '#5b3a2a', q * .62 * s_, 1.32 * s_, 0, { rz: -q * 1.05 }); });
  sneeuwpop(7.7, 69.7, .3, 1, '#c4263a', true); sneeuwpop(PL.pop.x, PL.pop.z, .1, .95, '#2f8f63', false); { const [x, z] = [PL.pop.x + 1.15, PL.pop.z + .75]; op(x, z, 0, () => { b.bol(.27, 0, .22, 0, WIT); b.cil(.17, .12, .26, -.55, 0, .25, '#b9862f', 12); }); }
  op(38.4, 65.6, -.6, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const x = (i - (3 - r) / 2) * .27; b.geo(new THREE.CylinderGeometry(.125, .125, .85, 8), i % 2 ? '#7f5434' : '#6b4630', x, .12 + r * .23, 0, { rx: HP }); b.geo(new THREE.CylinderGeometry(.11, .11, .87, 8), '#cfa06a', x, .12 + r * .23, 0, { rx: HP }); } b.sneeuw(.7, .1, .8, 0, .68, 0); });

  /* ---- Alles samenvoegen ---- */
  const gloedVlak = () => new THREE.Mesh(mergeGeometries(gloed.map(([p, r, sterk = .75]) => { const v = new THREE.PlaneGeometry(r * 2, r * 2, 8, 8).rotateX(-HP).translate(p.x, 0, p.z), q = v.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, hoogte(q.getX(i), q.getZ(i)) + .112 /* 12 mm boven de tegels: op gelijke hoogte vochten ze om dezelfde plek en flikkerde het licht */); v.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.count * 3).fill(sterk), 3)); return v; })), gloedMat);
  b.klaar(groep, true, vastMat, 13); for (const m of groep.children) if (m.isMesh && !m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  const vastLicht = lampjes(lampen, groep, .14); vastLicht.frustumCulled = true; vastLicht.geometry.computeBoundingSphere(); groep.add(gloedVlak());
  await k.adem(20);
  /* ---- Het elfendorp aan de overkant: zelfde bouwstenen, eigen groep, zodat het apart buiten beeld kan vallen ---- */
  const elfGroep = new THREE.Group(); elfGroep.name = 'elfendorp'; scene.add(elfGroep); b = new Bouw(); lampen = []; gloed = []; const sparE = [], halo = [];
  const elfBouw = { THREE, Bouw, vastMat, get b() { return b; }, groep: elfGroep, op, licht, reeks, gloed, bord, spar: sparE, raak, hoop, pakje, bank, zuurstok, stok, kogel, rol, ring, groen, strik, sneeuwdek, plat, sterVorm, HART, ton, kist, lamp, pop3, lantaarn, beer, hangster, vlok, vlaggetjes, hoogte, hoogte0: k.hoogte0, stoom, toeval, PLANK, WIT, HOUT, GOUD, DENGROEN, KERSTROOD, HERMELIJN, WARMWIT, BONT, grondVlak: k.grondVlak, halo };
  const legElfGrond = bouwElfendorp(elfBouw); elfBouw.gloed = gloed; { const los = elfBouw.losPaal = new Bouw(), paal = new THREE.Group(); bouwHalte(elfBouw); los.klaar(paal, false); paal.userData.naam = 'losse lantaarn'; elfGroep.add(paal); elfGroep.paal = paal; } if (halo.length) k.lampjes(halo.map(p => ({ p, k: '#c9762f' })), elfGroep, .75, 0, .2); // zachte gloed rond elke lantaarn, zoals in het dorp
  await k.adem(22); zetDennen(sparE, elfGroep); b.klaar(elfGroep, true, vastMat, 11); /* in vakken: wat buiten beeld ligt, wordt niet getekend */ for (const m of elfGroep.children) if (m.isMesh && !m.isInstancedMesh && !m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const elfLicht = lampjes(lampen, elfGroep, .14); elfLicht.frustumCulled = true; elfLicht.geometry.computeBoundingSphere(); elfGroep.add(gloedVlak());
  { // alle borden op een tekening
    const T = ['Winterkermis', 'Tot gauw!', 'Blikken', 'Eendjes', 'Oliebollen', 'Reuzenrad', 'Sleeheuvel', 'Sneeuwballen', 'Start', 'Finish', 'Suikerspin', 'Zweefmolen', 'Rad', 'Heuvel', 'Vuur', 'Elfendorp', 'Speelgoedwerkplaats', 'Rendierwei', 'Elfenkoekjes', 'Naar de trein', 'Halte Elfendorp', 'Inpakmachine', 'Voor de slee', 'Glijbaan', 'Word een elf', 'Verhaaltjes', 'Elfen', 'Kinderen', 'Konijntjes', 'Elf van de dag', 'Pashokje', 'Kampvuur'], R = 212, RIJEN = Math.ceil(T.length / 2), c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 1280; c.height = R * RIJEN * .625; g.scale(.625, .625); t.userData.vast = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const prent = (g, i, q, x, y, r) => { // een beeldje aan weerszijden van de naam
      g.save(); g.translate(x, y); g.lineWidth = r * .07; g.strokeStyle = '#3d0a14'; const vul = (kl, fn) => { g.fillStyle = kl; g.beginPath(); fn(); g.fill(); g.stroke(); };
      if (i === 2) for (const [a, o, kl] of [[-.52, .5, '#e0a030'], [.52, .5, '#3b78b8'], [0, -.46, '#2f8f63']]) { vul(kl, () => g.roundRect((a - .42) * r, (o - .42) * r, .84 * r, .84 * r, .1 * r)); g.fillStyle = '#f6ece0'; g.fillRect((a - .38) * r, (o - .12) * r, .76 * r, .24 * r); }
      else if (i === 3) { g.scale(-q, 1); vul('#ffcf2e', () => { g.moveTo(-.95 * r, -.1 * r); g.quadraticCurveTo(-.5 * r, .15 * r, 0, .02 * r); g.lineTo(.5 * r, -.1 * r); g.quadraticCurveTo(1.05 * r, .85 * r, 0, .85 * r); g.quadraticCurveTo(-.85 * r, .85 * r, -.95 * r, -.1 * r); }); vul('#ffcf2e', () => g.arc(.36 * r, -.38 * r, .42 * r, 0, TAU)); vul('#ee7a22', () => { g.moveTo(.74 * r, -.48 * r); g.lineTo(1.16 * r, -.3 * r); g.lineTo(.74 * r, -.18 * r); g.closePath(); }); g.fillStyle = '#1d1715'; g.beginPath(); g.arc(.48 * r, -.48 * r, .075 * r, 0, TAU); g.fill(); }
      else if (q < 0) { vul('#c22b3c', () => g.arc(.62 * r, .15 * r, .32 * r, 0, TAU)); vul('#7a1222', () => g.arc(.62 * r, .15 * r, .16 * r, 0, TAU)); vul('#f0e6da', () => g.roundRect(-.62 * r, -.45 * r, 1.24 * r, 1.35 * r, .16 * r)); vul('#fff8ee', () => { g.arc(-.32 * r, -.5 * r, .3 * r, 0, TAU); g.arc(.28 * r, -.5 * r, .32 * r, 0, TAU); g.arc(0, -.68 * r, .32 * r, 0, TAU); }); g.fillStyle = '#fff8ee'; g.fillRect(-.5 * r, -.62 * r, r, .3 * r); }
      else { vul('#b9702f', () => g.arc(0, .1 * r, .82 * r, 0, TAU)); g.fillStyle = '#fbf4ec'; g.beginPath(); g.arc(0, .02 * r, .7 * r, PI * 1.02, PI * 1.98); g.quadraticCurveTo(.4 * r, .2 * r, .2 * r, 0); g.quadraticCurveTo(0, .28 * r, -.2 * r, 0); g.quadraticCurveTo(-.4 * r, .22 * r, -.7 * r, -.02 * r); g.fill(); g.fillStyle = '#5a2f14'; for (const [a, o] of [[-.35, .42], [.1, .55], [.42, .35]]) { g.beginPath(); g.arc(a * r, o * r, .08 * r, 0, TAU); g.fill(); } }
      g.restore(); };
    const teken = () => { T.forEach((tekst, i) => { // het kader past zich aan de vorm van het bord aan, zodat de letters nooit uitgerekt of afgekapt zijn
      const o = borden.find(q => q.nr === i); if (!o) return; const h = min(R, 1024 * o.h / o.w), y = (i >> 1) * R; g.save(); g.translate(i % 2 * 1024, 0); for (const q of borden) if (q.nr === i) q.f = h / R; g.fillStyle = i === 7 || i === 8 || i > 14 && i !== 16 && i !== 31 ? '#1d5a3a' : i === 10 ? '#a83a72' : '#7a1222'; g.fillRect(0, y, 1024, R); g.strokeStyle = '#e8b54a'; g.lineWidth = 9; g.strokeRect(14, y + 14, 996, h - 28); g.lineWidth = 3; g.strokeRect(28, y + 28, 968, h - 56);
      const beeld = i > 1 && i < 5; let m = h * (beeld ? .82 : .74); do { m -= 3; g.font = `600 ${m}px "Grenze Gotisch", "Alegreya Sans", serif`; } while (g.measureText(tekst).width > (beeld ? 600 : 890)); if (beeld) for (const q of [-1, 1]) prent(g, i, q, 512 + q * 392, y + h / 2, h * .33); g.fillStyle = '#ffedc4'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(tekst); g.fillText(tekst, 512, y + h / 2 + (w.actualBoundingBoxAscent - w.actualBoundingBoxDescent) / 2); g.restore();
    }); t.needsUpdate = true; };
    teken(); document.fonts?.load('600 120px "Grenze Gotisch"').then(teken).catch(() => {});
    const mat = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .34, roughness: .6 });
    bordMeshes = [q => [5, 8, 9].includes(q.nr), q => ![1, 5, 8, 9].includes(q.nr) && (q.nr < 15 || q.nr === 31), q => q.nr > 14 && q.nr !== 31, q => q.nr === 1].map(f => { const m = new THREE.Mesh(mergeGeometries(borden.filter(f).map(o => { const q = new THREE.PlaneGeometry(o.w, o.h).applyMatrix4(o.m), uv = q.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, (o.nr % 2 + uv.getX(j)) / 2, 1 - ((o.nr >> 1) + (1 - uv.getY(j)) * o.f) / RIJEN); return q; })), mat); (f(borden.find(q => q.nr === 15)) ? elfGroep : groep).add(m); return m; }); // rad, start en finish apart: tijdens de opname van de heuvel vallen de andere namen aan de rand weg
  }
  /* ====================================================================
     Alles wat beweegt. De klok van elk onderdeel loopt altijd door, het
     tekenwerk gebeurt enkel als de kermis in beeld is.
     ==================================================================== */
  const { toestel, springt, uSlag, H, HAND, VOET, STAP, camera, volk, volkMeshes, staat, stapt, zetBeen, reik, grijp, rustArmen, wuif, gebaar, blik, lacht, wijst, klapt, ruis1, demp, maakM, schiet, willekeur, kshow, slee } = k;
  const met = taak => volk.filter(m => m.taak === taak), pop = taak => met(taak)[0], vW = new V3(), vA = new V3(), vB = new V3(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), S1 = new V3(), NUL = new THREE.Matrix4().makeScale(0, 0, 0), OP = new V3(0, 1, 0), wit = new THREE.Color();
  const losMesh = (fn, n, mat = figMat, kleur, bij) => { const q = new Bouw(); q.eigen = f => { q.spil = [0, 0, 1]; f(); q.spil = [0, 0, 0]; }; fn(q); const m = new THREE.InstancedMesh(mergeGeometries(q.vast), mat, n); m.frustumCulled = false; m.receiveShadow = true; for (let i = 0; i < n; i++) { m.setMatrixAt(i, NUL); if (kleur) m.setColorAt(i, wit.set(kleur(i))); } (bij || groep).add(m); if (!bij) beweegt.push(m); return m; };
  const beweegt = [], lang = p => { const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal'); c.arcLengthDivisions = 300; c.lang = c.getLength(); return c; };
  const naarHoek = (a, b_, w) => a + atan2(sin(b_ - a), cos(b_ - a)) * w, wereld = (m, x, y, z, uit) => { const c = cos(H.ry), s = sin(H.ry); return uit.set(H.x + (x * c + z * s) * m.s, H.y + .04 + y * m.s, H.z + (-x * s + z * c) * m.s); };
  const helling = (x, z, ry, e = .3) => (hoogte(x + sin(ry) * e, z + cos(ry) * e) - hoogte(x - sin(ry) * e, z - cos(ry) * e)) / (2 * e);
  const plaats = (m, x, z, ry, y = hoogte(x, z)) => { H.x = x; H.z = z; H.ry = ry; H.y = m.grond = y; };
  function stapOp(m, weg, kracht, hel = 0, armen = 1) { // stappen op een helling: elke voet volgt de sneeuw
    if (kracht <= .01) return; const l = (m.kind ? 1.3 : 1.12) * m.gang.pas; stapt(m, weg / m.s, l, kracht, armen); if (abs(hel) < .03) return; let D = .768; for (const j of [0, 1]) D = min(D, sqrt(max(.3, .58 - STAP[j].z ** 2)) + STAP[j].y + STAP[j].z * hel);
    D = min(D, .755); for (const j of [0, 1]) { zetBeen(j, STAP[j].z, STAP[j].y + STAP[j].z * hel, D, m.gang.wijd); VOET[j] = STAP[j].p - Math.atan(hel); } H.hoog = D; H.buk += klem(hel, -.2, .5) * .35 * kracht;
  }
  const stil = f => { for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= f; };
  function zitten(m, heup, z, w, voetY = 0, spreid = .06, tenen = 0) { // heup = hoogte van de heup boven de voetzool, z = voeten zover naar voren
    const D = heup / m.s - .08, oud = H.b.map(q => [...q]); for (const j of [0, 1]) { zetBeen(j, z / m.s, voetY / m.s, D, spreid); for (let n = 0; n < 3; n++) H.b[j][n] = meng(oud[j][n], H.b[j][n], w); if (w > .5) VOET[j] = tenen; } H.grond = w; H.hoog = D;
  }
  const reis = (t, van, d0, d1, v) => { const duur = abs(d1 - d0) / v * 1.12 + .3, u = klem((t - van) / duur, 0, 1), r = .1, e = (u < r ? u * u / (2 * r) : u > 1 - r ? 1 - r - (1 - u) ** 2 / (2 * r) : u - r / 2) / (1 - r); return { d: d0 + (d1 - d0) * e, k: min(glad(0, .06, u), 1 - glad(.94, 1, u)), duur, u }; };
  const spring = (t, w, h = .1) => { if (!rustig) H.y += abs(sin(t * 7)) * h * w; };
  let feestje = 0; const kijkLucht = (m, t, w = 1) => { // vuurwerk of een overvliegende slee: iedereen kijkt op
    const om = kshow.aan ? kshow.kijk : slee.t >= 0 && slee.position.y > 3 && hypot(slee.position.x - H.x, slee.position.z - H.z) < 45 ? 1 : 0; m.op_ = (m.op_ || 0) + klem(om - (m.op_ || 0), -.03, .03); const p = glad(0, 1, m.op_) * w; if (p <= 0) return 0;
    if (kshow.aan) blik(m, 0, 24, -10, p, .3); else blik(m, slee.position.x, slee.position.y + 1, slee.position.z, p, .3); if (m.stijl % 3 === 0 && !m.ding[0]) wuif(m, t, 0, p * demp((t + m.f) % 7, .6, 1.2, 4.6, 5.4)); return p; };

  /* ---- Stokken, touwen en hengels: een tekenopdracht voor alles wat dun is ---- */
  const DUN = { touw: 0, hengel: 6, lijn: 9, spies: 12 }, dun = losMesh(q => q.geo(new THREE.CylinderGeometry(.7, 1, 1, 6), '#fff', 0, .5, 0), 15, figMat, i => i < 6 ? '#c9473e' : i < 9 ? '#b9834a' : i < 12 ? '#e9eef4' : '#8a5a38');
  const zetDun = (i, a, c, r) => { vW.subVectors(c, a); const l = vW.length() || .001; dun.setMatrixAt(i, M1.compose(a, Q1.setFromUnitVectors(OP, vW.multiplyScalar(1 / l)), S1.set(r, l, r))); };

  /* ---------- Het reuzenrad ---------- */
  const wiel = new THREE.Group(); wiel.position.set(RAD.x, RY, RAD.z); groep.add(wiel);
  {
    const q = new Bouw(), L = [], R = RAD.R; for (const z of [-.74, .74]) {
      q.geo(new THREE.TorusGeometry(R, .06, 6, 56), KERSTROOD, 0, 0, z); q.geo(new THREE.TorusGeometry(R * .62, .035, 5, 40), GOUD, 0, 0, z); q.geo(new THREE.TorusGeometry(.42, .07, 6, 20), GOUD, 0, 0, z);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stok(q, [sin(a) * .35, cos(a) * .35, z], [sin(a) * R, cos(a) * R, z], i % 2 ? .022 : .038, i % 2 ? '#e9d9bd' : HERMELIJN, 'vast', 5); }
      for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; L.push({ p: new V3(sin(a) * R, cos(a) * R, z + (z > 0 ? .09 : -.09)), k: BONT[i % 5] }); } if (z > 0) for (let i = 0; i < 6; i++) for (const f of [.42, .8]) { const a = i / 6 * TAU; L.push({ p: new V3(sin(a) * R * f, cos(a) * R * f, z + .07), k: WARMWIT[0] }); }
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; stok(q, [sin(a) * R, -cos(a) * R, -.8], [sin(a) * R, -cos(a) * R, .8], .05, '#c9ced6', 'vast', 7); kogel(q, .08, sin(a) * R, -cos(a) * R, .82, GOUD); } for (const z of [-.86, .82]) plat(q, sterVorm(.44, .19), .05, '#ffd27a', 0, 0, z, {}, 'licht');
    q.klaar(wiel, false, vastMat); const p = lampjes(L, wiel, .17); p.frustumCulled = true; p.geometry.computeBoundingSphere();
  }
  const N_B = 6, BAK = 1.85, KLEURBAK = ['#c4263a', '#2f8f63', '#e0a030', '#3b78b8']; // vloer onder de as
  const bakjes = losMesh(q => { // open bakje met bankje, wit randje en een dakje
    const y = -BAK; q.doos(1.18, .06, 1.04, 0, y - .06, 0, '#fff'); q.doos(1.18, .86, .05, 0, y, -.5, '#fff'); for (const s of [-1, 1]) { q.doos(.05, .56, 1.0, s * .57, y, 0, '#fff'); q.doos(.28, .5, .05, s * .42, y, .5, '#fff'); }
    q.eigen(() => { q.doos(1.08, .05, .42, 0, y + .38, -.27, '#9a6b4a'); q.doos(1.08, .38, .05, 0, y, -.07, '#7a4e32'); q.doos(1.24, .05, .1, 0, y + .86, -.5, HERMELIJN); for (const s of [-1, 1]) { q.doos(.09, .05, 1.06, s * .57, y + .56, 0, HERMELIJN); q.doos(.3, .05, .09, s * .42, y + .5, .5, HERMELIJN); for (const z of [-.48, .48]) q.cil(.022, .022, BAK - .28 - (z > 0 ? .5 : .5), s * .55, y + .5, z, GOUD, 6); q.geo(new THREE.CylinderGeometry(.02, .02, .55, 6), '#c9ced6', s * .3, -.12, 0, { rz: s * .9 }); } });
    q.geo(new THREE.CylinderGeometry(.1, .88, .3, 4, 1), '#fff', 0, -.16, 0, { ry: PI / 4, schaal: [1, 1, .8] }); q.eigen(() => { q.geo(new THREE.CylinderGeometry(.1, .6, .17, 4, 1), WIT, 0, -.055, 0, { ry: PI / 4, schaal: [1, 1, .8] }); for (let i = 0; i < 6; i++) q.geo(new THREE.CircleGeometry(.1, 6, PI, PI), i % 2 ? HERMELIJN : GOUD, -.5 + i * .2, -.31, .56); kogel(q, .09, 0, 0, 0, GOUD); });
  }, N_B, figMat, i => KLEURBAK[i % 4]);
  // de weg van het bakje naar buiten, achteraan aanschuiven, en weer naar binnen
  const RP = lang([[0, .28], [0, 1.2], [0, 2.2], [.25, 3.2], [1.2, 3.95], [1, 5.05], [-.4, 5.75], [-1.8, 5.65], [-2.75, 5.0], [-2.75, 4.1], [-1.9, 3.6], [-.75, 3.5], [-.02, 2.7], [0, 1.9], [0, 1.1], [0, .28]].map(([x, z]) => [RAD.x + x, RAD.z + z]));
  const opPad = (p, x, z) => { let u0 = 0, b0 = 1e9; for (let i = 0; i <= 400; i++) { const q = p.getPointAt(i / 400), a = hypot(q.x - x, q.z - z); if (a < b0) { b0 = a; u0 = i / 400; } } return u0 * p.lang; }, RIJ = [opPad(RP, RAD.x - 1.3, RAD.z + 3.52), opPad(RP, RAD.x - 2.75, RAD.z + 4.6)];
  const R = { hoek: 0, h0: 0, fase: 'draait', T: 0, bak: Array(N_B).fill(null), wacht: [], groepen: [...Array(6)].map((_, n) => met('rad').filter(m => m.gezel === n)), stap: 5, duur: rustig ? 40 : 24, beurten: 0 };
  [0, 1, 2, 4, 5].forEach((b_, i) => { R.bak[b_] = R.groepen[i]; }); R.wacht.push(R.groepen[5]);
  R.feest = 0; for (const g of R.groepen) g.forEach((m, j) => { const zit = R.bak.indexOf(g) >= 0; Object.assign(m, { d: zit ? 0 : RIJ[0], vd: 0, doel: zit ? 0 : RIJ[0], zt: zit ? 1 : 0, weg: 0, kr: zit ? 0 : PI, zij: j ? 1 : -1, traag: 0 }); });
  const dekY = (x, z) => { const dz = z - RAD.z, h = hoogte(x, z); return abs(x - RAD.x) > 1.4 || dz > 3.1 || dz < -1 ? h : meng(YR + .4, h, glad(2.25, 3.0, dz)); };
  const bakPlek = i => { const a = R.hoek + i * TAU / N_B; return [RAD.x + sin(a) * RAD.R, RY - cos(a) * RAD.R]; };
  function zetRad(dt) {
    R.T += dt * (kshow.aan && kshow.film && R.traag || 1); if (R.fase === 'draait') { const u = klem(R.T / R.duur, 0, 1), r = .14, e = (u < r ? u * u / (2 * r) : u > 1 - r ? 1 - r - (1 - u) ** 2 / (2 * r) : u - r / 2) / (1 - r); R.hoek = R.h0 + R.stap / N_B * TAU * e; if (u >= 1) { R.hoek = R.h0 = (R.h0 + R.stap / N_B * TAU) % TAU; R.fase = 'uit'; R.T = 0; R.i = ((Math.round(-R.hoek / TAU * N_B) % N_B) + N_B) % N_B; R.gaat = R.bak[R.i]; } }
    else if (R.fase === 'uit') { if (R.T > .7) { const g = R.gaat; if (g) { R.bak[R.i] = null; R.wacht.push(g); g.forEach((m, j) => { m.uit = true; m.traag = j * 1.05; m.vd = 0; }); } R.fase = 'in'; R.T = 0; R.komt = null; } }
    else if (R.fase === 'in') {
      const g = R.gaat, vrij = !g || g.every(m => m.d > 4.3); if (vrij && !R.komt && R.wacht[0] && R.wacht[0] !== g) { R.komt = R.wacht.shift(); R.komt.forEach((m, j) => { m.doel = RP.lang; m.traag = j * 1.0; }); }
      if (R.komt ? R.komt.every(m => m.d >= RP.lang - .02 && m.zt >= 1) : vrij && R.T > 2.5) { if (R.komt) { R.bak[R.i] = R.komt; for (const m of R.komt) Object.assign(m, { d: 0, doel: 0, vd: 0 }); } R.fase = 'klaar'; R.T = 0; }
    } else if (R.T > 1.1) { R.fase = 'draait'; R.T = 0; R.beurten++; }
    R.wacht.forEach((g, j) => { for (const m of g) if (!m.uit || m.zt <= 0) { m.doel = RIJ[min(j, 1)]; m.uit = false; } });
    for (const g of R.groepen) for (const m of g) { // stappen, instappen en gaan zitten
      const inBak = R.bak.includes(g), wilZit = inBak || R.komt === g && m.d >= RP.lang - .02; if (!inBak && m.traag > 0) { m.traag -= dt; if (m.zt > 0 && m.uit) continue; if (R.komt === g) continue; }
      m.zt = klem(m.zt + (wilZit ? dt / 1.1 : -dt / .9), 0, 1); if (m.zt > 0 && !wilZit) continue; const rest = m.doel - m.d, wil = min(.95, sqrt(2.4 * max(0, rest))); m.vd += (wil - m.vd) * (1 - Math.exp(-dt * 5)); let s = m.vd * dt; if (rest < .004 || s > rest) { s = max(0, rest); m.vd = 0; } m.d += s; m.weg += s;
    }
    wiel.rotation.z = R.hoek; wiel.updateMatrix();
  }
  function radDraait() { // wie nog aan het instappen was, zit meteen: het rad draait op volle vaart
    if (R.fase !== 'draait') { let g = R.komt || (R.bak[R.i] ? null : R.wacht.shift()); if (g) { R.bak[R.i] = g; R.wacht = R.wacht.filter(q => q !== g); } R.h0 = R.hoek; R.fase = 'draait'; R.beurten++; }
    for (const g of R.groepen) { const zit = R.bak.includes(g), j = min(max(0, R.wacht.indexOf(g)), 1); for (const m of g) Object.assign(m, { d: zit ? 0 : RIJ[j], doel: zit ? 0 : RIJ[j], vd: 0, zt: zit ? 1 : 0, uit: false, traag: 0 }); } R.komt = R.gaat = null; R.T = R.duur * .3;
  }
  wiel.matrixAutoUpdate = false;
  function radHouding(m, t, dt) {
    const g = R.groepen[m.gezel], bak = R.bak.indexOf(g), ander = g[1 - m.nr], inBak = bak >= 0 || m.zt > 0, gaat = glad(.05, .4, m.vd); let px, pz, y, wens;
    if (m.zt > 0 || bak >= 0) { const [bx, by] = bakPlek(bak >= 0 ? bak : R.i), w = glad(0, .75, m.zt); px = bx + m.zij * .27 * w; pz = RAD.z + meng(.28, -.2, w); y = by - BAK; wens = m.zt > .12 || bak >= 0 && !m.uit ? 0 : m.uit ? 0 : PI; }
    else { const u = klem(m.d / RP.lang, 0, 1), z = m.zij * .28 * glad(3, 4.4, m.d) * (1 - glad(RIJ[0] + .1, RIJ[0] + 1.1, m.d)); RP.getPointAt(u, vA); RP.getTangentAt(klem(u, .004, .996), vB); const ko = atan2(vB.x, vB.z); px = vA.x + cos(ko) * z; pz = vA.z - sin(ko) * z; y = dekY(px, pz); wens = gaat > .3 ? ko : R.wacht.includes(g) ? atan2(RAD.x - px, RAD.z + 1 - pz) : ko; }
    m.kr = naarHoek(m.kr, wens, 1 - Math.exp(-dt * 6)); plaats(m, px, pz, m.kr, y); staat(m, t); stil(1 - gaat); if (gaat > 0) stapOp(m, m.weg, gaat); const w = glad(.35, 1, m.zt), st = 1 - gaat; rustArmen(m, t, [st * (1 - w), st * (1 - w)]);
    if (w > 0) { // op het bankje: uitkijken, naar elkaar lachen en zwaaien
      zitten(m, .43 + (m.kind ? .06 : .09), .36, w, 0, .07); m.vlekWeg = true; stil(1 - w * .6); for (const q of [0, 1]) grijp(q, (q ? 1 : -1) * .13, .95, .27, w); const hoog = (y - YR) / 4.2, tel = (t + m.f * 3) % 17, zw = max(demp(tel, 2, 2.6, 6, 6.8) * (hoog > .3 ? 1 : .3), t < R.feest ? 1 : 0), sam = demp(tel, 8, 8.8, 12, 12.8);
      H.hy += ruis1(t * .3 + m.f, m.stijl) * .5 * (1 - sam); blik(m, px - m.zij, y + 1.0 * ander.s + .25, pz, sam, 0); lacht(t, m, max(sam, zw) * .7); const arm = m.zij > 0 ? 1 : 0; wuif(m, t, arm, zw * w, .4); if (m.kind && hoog > .75) for (const q of [0, 1]) grijp(q, (q ? 1 : -1) * .3, 1.72 + .04 * sin(t * 8 + q), .12, demp(tel, 13, 13.5, 15.5, 16.2)); kijkLucht(m, t);
    } else if (st > .3) { const o = (t + m.f) % 11; blik(m, RAD.x, meng(3, 7, .5 + .5 * sin(t * .4)), RAD.z, demp(o, 1, 2, 5, 6) * st, .2); blik(m, ander.px ?? px, 1.5 * ander.s + YR, ander.pz ?? pz, demp(o, 6.4, 7.2, 10, 10.8) * st, .3); kijkLucht(m, t); }
    if (!m.kind && w <= 0) H.buk += .42 * max(m.zt > 0 ? 1 : 0, 1 - glad(.3, 1.3, m.d), glad(RP.lang - 1.3, RP.lang - .4, m.d)) * (bak >= 0 || R.komt === g || m.d < 3 ? 1 : 0); // bukken onder de as door
    if (m.kind && !ander.kind && !inBak && m.zij && hypot((ander.px ?? 99) - px, (ander.pz ?? 99) - pz) < .75) handje(m, ander); else if (!m.kind && ander.kind && !inBak && hypot((ander.px ?? 99) - px, (ander.pz ?? 99) - pz) < .75) handje(m, ander);
  }
  function handje(m, a) { // hand in hand: de hand aan de kant van de ander, halverwege
    const rx = (a.px - H.x) * cos(H.ry) - (a.pz - H.z) * sin(H.ry), q = rx > 0 ? 1 : 0; if (m.ding[q]) return; reik(q, (H.x + a.px) / 2, H.y + .7, (H.z + a.pz) / 2, 1, false);
  }

  /* ---------- De sleeheuvel ---------- */
  const DSL = .02, GLIJ = []; { let s = 0, v = .75, rem = 0; for (let n = 0; n < 900 && s < EIND - .004 && v > .01; n++) { GLIJ.push(s); const h = -(helt(s + .1) - helt(s - .1)) / .2; if (s < 11.4) v += (9.8 * .4 * h - .28) * DSL; else { rem ||= v * v / (2 * (EIND - 11.4)); v = max(.03, v - rem * DSL); } v = max(v, .03); s += v * DSL; } GLIJ.push(EIND); }
  const glijPlek = u => { const i = klem(u / DSL, 0, GLIJ.length - 1.001), n = floor(i); return meng(GLIJ[n], GLIJ[n + 1], i - n); }, tGlij = (GLIJ.length - 1) * DSL;
  const SP = lang([...PADPUNTEN]), W1 = SP.lang - 3.9, W2 = W1 - 3, V_ = .92; // twee wachtplaatsen op het plateau
  const ZT = { start: 1.6 }; ZT.neer = ZT.start + tGlij; ZT.op = ZT.neer + 1; ZT.weg = ZT.op + 1.5; { const d1 = reis(0, 0, 0, W2, V_).duur, d3 = reis(0, 0, W1, SP.lang, V_ * .9).duur, G = 2.6; ZT.D = (ZT.weg + d1 + d3 + G - .2) / 5; ZT.T = 6 * ZT.D; ZT.zit = ZT.T - G; ZT.ga1 = ZT.zit - d3; ZT.ga2 = ZT.ga1 - ZT.D + .8; }
  const wandelStand = u => { if (u < ZT.ga2) { const r = reis(u, ZT.weg, 0, W2, V_); return [r.d, r.k]; } if (u < ZT.ga1) { const r = reis(u, ZT.ga2, W2, W1, V_ * .9); return [r.d, r.k]; } const r = reis(u, ZT.ga1, W1, SP.lang, V_ * .9); return [r.d, r.k]; };
  const TREK = []; { // hoe de slee achter het touw aankomt, om de 5 cm
    let [x, z] = baan(EIND), ry = baanKoers(EIND); for (let d = 0; d <= SP.lang + .05; d += .05) { const p = SP.getPointAt(klem(d / SP.lang, 0, 1)), dx = p.x - x, dz = p.z - z, a = hypot(dx, dz); ry = naarHoek(ry, atan2(dx, dz), .07 * glad(.6, 1.1, a)); if (a > 1.32) { x += dx * (1 - 1.32 / a); z += dz * (1 - 1.32 / a); } TREK.push([x, z, ry]); }
  }
  const trek = d => { const i = klem(d / .05, 0, TREK.length - 1.001), n = floor(i), a = TREK[n], c = TREK[n + 1], u = i - n; return [meng(a[0], c[0], u), meng(a[1], c[1], u), naarHoek(a[2], c[2], u)]; };
  const sleetjes = losMesh(q => { for (const s of [-1, 1]) { q.geo(new THREE.BoxGeometry(.045, .04, 1.0), '#7b4d30', s * .17, .03, -.04); for (let i = 0; i < 4; i++) { const a = i / 3 * 1.5; q.geo(new THREE.BoxGeometry(.045, .04, .12), '#7b4d30', s * .17, .04 + (1 - cos(a)) * .13, .46 + sin(a) * .13, { rx: -a }); } for (const z of [-.34, .02, .34]) q.doos(.035, .17, .04, s * .15, .05, z, '#8a5a38'); q.geo(new THREE.BoxGeometry(.05, .012, .98), '#c9ced6', s * .17, .006, -.04); }
    for (const x of [-.15, -.05, .05, .15]) q.geo(new THREE.BoxGeometry(.085, .028, .98), abs(x) > .1 ? '#c9853c' : '#d99a50', x, .235, -.02); for (const z of [-.34, .34]) q.doos(.36, .03, .05, 0, .195, z, '#8a5a38'); q.eigen(() => q.geo(new THREE.CylinderGeometry(.017, .017, .4, 6), KERSTROOD, 0, .2, .52, { rz: HP })); }, 6, figMat, () => '#ffffff');
  const SLEE = [...Array(6)].map((_, i) => ({ i, lang: i === 2 ? 1.42 : i === 4 ? 1.3 : 1, leden: met('slee').filter(m => m.slee === i), x: 0, y: 0, z: 0, ry: 0, rx: 0, u: 0, s: 0, v: 0, hand: new V3(), touw: false, M: new THREE.Matrix4() }));
  const regieCam = new V3(30, 5, 72); let lijnNu = false, schuif = 0, regie = '', regieT = 0; /* regie = welke opname van de show hier speelt, regieT = het begin ervan */ const TOON = { 0: 6.5, 2: 4.3, 4: 2.3, 1: -.9, 3: -3.9, 5: ZT.weg + 8.6 - ZT.start }, sleeTijd = (S, t) => typeof VS.slede === 'number' ? (VS.slede + S.i * ZT.D) % ZT.T : regie === 'heuvel' ? S.i === 5 ? ZT.start + TOON[5] + t - regieT : min(ZT.op - .05, ZT.start + TOON[S.i] + t - regieT) : ((t + schuif + S.i * ZT.D) % ZT.T + ZT.T) % ZT.T, opSlee = (S, zij, op_, voor, uit) => uit.set(zij, op_, voor).applyMatrix4(S.M);
  function zetSleetjes(t) {
    for (const S of SLEE) {
      dun.setMatrixAt(S.i, NUL); // het touw komt er pas bij als wie het vasthoudt ook te zien is: zo blijft er nooit een los touw hangen
      const u = S.u = sleeTijd(S, t); let x, z, ry; S.v = 0;
      if (u < ZT.weg) { S.s = u < ZT.start ? regie === 'heuvel' ? -min(1.9, .24 * (ZT.start - u) ** 2) : 0 : glijPlek(u - ZT.start); S.v = u > ZT.start && u < ZT.neer ? (glijPlek(u - ZT.start + .05) - glijPlek(u - ZT.start - .05)) / .1 : 0; { const uit = regie === 'heuvel' && S.i === 0 ? glad(12.4, 15.2, S.s) : 0; [x, z] = baan(S.s + 1.2 * uit, 1.6 * uit); ry = baanKoers(S.s) - .55 * uit * (1 - .6 * glad(.9, 1, uit)); } /* de voorste zwenkt opzij, zo heeft de volgende plaats */ S.fase = u < ZT.op ? 'zit' : 'op'; S.d = 0; }
      else { const [d, w] = wandelStand(u); S.d = d; S.loopt = w; [x, z, ry] = trek(d); S.fase = 'loopt'; if (u > ZT.zit) { S.fase = 'neer'; const v = glad(0, 1.1, u - ZT.zit), [bx, bz] = baan(0); x = meng(x, bx, v); z = meng(z, bz, v); ry = naarHoek(ry, baanKoers(0), v); } }
      const e = .42 * S.lang, ya = hoogte(x + sin(ry) * e, z + cos(ry) * e), yb = hoogte(x - sin(ry) * e, z - cos(ry) * e); if (hypot(x - S.x, z - S.z) > 1.5) { dun.setMatrixAt(S.i, NUL); S.hand.set(0, 0, 0); } /* een sprong in de tijd: het touw mag niet op de oude plek blijven liggen */ Object.assign(S, { x, z, ry, y: (ya + yb) / 2 + .015, rx: atan2(yb - ya, 2 * e) }); const schuin = 0;
      maakM(S.M, x, S.y, z, S.rx, ry, schuin); S.leeg = S.leden.every(m => (m.randWeg || m.inWeg) && !VS.als.has(m)); /* neemt het gezin de plaats in, dan blijft de slee */ sleetjes.setMatrixAt(S.i, S.leeg ? NUL : M1.copy(S.M).scale(S1.set(1, 1, S.lang))); /* wie even weg is voor een beeld, laat geen slee achter die alleen verder rijdt */
      if (S.v > 1.2 && !rustig && R.beeld % 2 === 0) { opSlee(S, willekeur(-.2, .2), .05, -.45, vA); schiet(vA.clone(), willekeur(-.5, .5) - sin(ry) * .8, willekeur(.3, 1.1) * min(1.4, S.v / 4), willekeur(-.5, .5) - cos(ry) * .8, '#ffffff', .6, .09, 1); if (S.s > 11.4) for (const q of [-1, 1]) { opSlee(S, q * .28, .06, .5, vA); schiet(vA.clone(), willekeur(-.3, .3) + q * cos(ry) * .9, willekeur(.6, 1.5), willekeur(-.3, .3) - q * sin(ry) * .9, '#ffffff', .7, .1, 1); } }
    }
  }
  function sleeHouding(m, t) {
    const S = SLEE[m.slee], duo = S.leden.length > 1, voorste = duo && m.nr === 1, blijft = voorste && m.slee === 2, u = S.u, plekZ = duo ? voorste ? .3 : -.34 : -.14; // bij papa blijft het kleintje op de slee zitten, ook naar boven
    const W = blijft ? 1 : S.fase === 'zit' ? 1 : S.fase === 'op' ? 1 - glad(0, 1.2, u - ZT.op) : S.fase === 'neer' ? glad(1.05, 2.4, u - ZT.zit) : 0, kant = voorste ? -1 : 1; // 1 = zit op de slee
    const zy = opSlee(S, 0, 0, plekZ, vA), zx = zy.x, zz = zy.z, zyy = zy.y; let x, z, ry, y, hel = 0, loopt = 0;
    if (S.fase === 'loopt' && !blijft) { const zij = duo ? voorste ? -.34 : .2 : 0, d = S.d, ru = klem(d / SP.lang, 0, 1); SP.getPointAt(ru, vA); SP.getTangentAt(klem(ru, .003, .997), vB); ry = atan2(vB.x, vB.z); const zf = zij * glad(0, 1.5, d) * (1 - .4 * glad(SP.lang - 1.5, SP.lang, d)); x = vA.x + cos(ry) * zf + (voorste ? DZ * .5 * (1 - glad(0, 1.5, d)) : 0); z = vA.z - sin(ry) * zf - (voorste ? DX * .5 * (1 - glad(0, 1.5, d)) : 0); loopt = S.loopt; }
    else if (S.fase === 'op') { const [ax, az] = baan(EIND, voorste ? 1.12 : .62); x = ax; z = az; ry = naarHoek(baanKoers(EIND), SPKOERS, glad(.6, 1.5, u - ZT.op)); }
    else if (S.fase === 'neer') { const e = u - ZT.zit, q = glad(0, .8, e), [ax, az] = baan(-.05, duo ? voorste ? -.2 : .12 : 0), [bx, bz] = baan(-.05, duo && !voorste ? .55 : -.55); x = meng(ax, bx, q); z = meng(az, bz, q); ry = baanKoers(0); loopt = demp(e, 0, .2, .6, .9) * .5; }
    if (W >= 1) { x = zx; z = zz; y = zyy; ry = S.ry; } else { y = hoogte(x, z); hel = helling(x, z, ry); if (W > 0) { x = meng(x, zx, W); z = meng(z, zz, W); y = meng(y, zyy, W) ; ry = naarHoek(ry, S.ry, W); } }
    const nu = (m.kr2 = naarHoek(m.kr2 ?? ry, ry, W > .5 ? 1 : .22)); plaats(m, x, z, nu, y); staat(m, t); stil(1 - max(W, loopt)); m.vlekWeg = W > .6;
    if (loopt > 0) stapOp(m, S.fase === 'neer' ? (u - ZT.zit) * .7 : S.d, loopt, hel, .8); rustArmen(m, t, [(1 - W) * (1 - loopt), (1 - W) * (1 - loopt)]);
    if (W > 0) { // zitten, het touw vasthouden, meeleunen met de baan en juichen
      H.lx = S.rx * W; zitten(m, .25 + (m.kind ? .06 : .09), duo && !voorste ? .5 : .42, W, .08, voorste || !duo ? .05 : .3, -.25); const v = S.v, dal = klem(S.rx * 1.2, 0, .5), bocht = (slinger_(S.s + .4) - 2 * slinger_(S.s) + slinger_(S.s - .4)) * v * 3.2, duw = S.fase === 'zit' && u < ZT.start ? sin(klem((u - .5) / 1.1, 0, 1) * PI) : 0, rem = S.fase === 'zit' && u > ZT.start ? glad(11, 12.4, S.s) * (1 - glad(ZT.neer - .2, ZT.neer + .3, u)) : 0;
      H.buk = meng(H.buk, .1 - dal * .8 + duw * .34 - rem * .2 + (blijft && S.fase !== 'zit' ? .06 : 0), W); H.zij = klem(-bocht, -.22, .22) * W; H.hx = meng(H.hx, .02 - S.rx * .35 + dal * .3, W); const joep = m.stijl % 3, hoera = S.fase === 'zit' && !(duo && !voorste) ? (t < S.feest ? demp(S.s, 1.6, 2.4, 11, 12.2) : demp(S.s, 3.2, 4.2, 8.6, 10) * (joep !== 1 ? 1 : 0)) : 0, blij = S.fase === 'zit' ? max(hoera, demp(u, ZT.neer - .5, ZT.neer, ZT.op - .1, ZT.op + .2)) : 0;
      if (duo && !voorste) for (const q of [0, 1]) grijp(q, (q ? 1 : -1) * .12, 1.04, .36, W); // de armen rond wie vooraan zit
      else if (!(blijft && S.fase !== 'zit')) { for (const q of [0, 1]) { opSlee(S, (q ? 1 : -1) * .07, .46 * (m.s / .68), plekZ + .3, vA); reik(q, vA.x, vA.y, vA.z, W, false); } } else for (const q of [0, 1]) { opSlee(S, (q ? 1 : -1) * .19, .27, plekZ + .16, vA); reik(q, vA.x, vA.y, vA.z, 1, false); }
      if (duw > 0) for (const q of [0, 1]) { opSlee(S, (q ? 1 : -1) * .33, .1 + .1 * (1 - duw), plekZ + .1 - .32 * glad(.6, 1.5, u), vA); if ((!duo || !voorste) && !HAND[q].lok) HAND[q].p.lerp(vA, duw); }
      if (hoera > 0) for (const q of [0, 1]) { const a = HAND[q], z_ = q ? 1 : -1; vA.set(z_ * (.3 + .04 * sin(t * 9 + q)), 1.74 + .05 * sin(t * 10 + q * 2), .06); if (hoera > .02) { a.p.lerp(wereldLijf(m, vA, S.rx, vB), rustig ? hoera * .6 : hoera); a.lok = false; a.w = 1; } } lacht(t, m, blij); m.mondO = blij; if (rem > 0) for (const q of [0, 1]) { zetBeen(q, .62 / m.s * .72, .0, (.31 + (m.kind ? 0 : .03)) / m.s - .08, .26); VOET[q] = -.5 * rem; }
    }
    // het touw: op de slee in beide handen, op het pad in de rechterhand
    if (!voorste) { const T = S.touwP ||= new V3(); if (W > .5 || VS.als.has(m) /* in de reportage zit de familie op deze slee: het touw blijft bij het stuur */) opSlee(S, 0, .42 * (duo ? 1 : m.s / .68), duo ? .5 : plekZ + .32, T); else { const q = 0; wereld(m, -.2, .82, -.12, T); reik(q, T.x, T.y, T.z, 1 - W, false); } opSlee(S, 0, .2, .52 * S.lang, vB); S.hand.lerp(T, S.hand.lengthSq() ? .4 : 1); if (S.leeg) dun.setMatrixAt(S.i, NUL); else if (!(m.inWeg || m.randWeg) || VS.als.has(m)) zetDun(S.i, vB, W > .5 && !duo ? T : S.hand, .011); }
    if (S.fase === 'loopt' && loopt < .4) { const w = 1 - loopt / .4, V = SLEE[(S.i + 5) % 6]; blik(m, V.x, V.y + .6, V.z, w * demp((t + m.f) % 9, .5, 1.2, 6.5, 7.5), .3); kijkLucht(m, t, w); if (m.kind) spring(t, w * demp((t + m.f * 2) % 8, 1, 1.2, 2.6, 2.8), .07); } m.zit_ = W;
  }
  const SPKOERS = (() => { const v = SP.getTangentAt(.003); return atan2(v.x, v.z); })();
  const wereldLijf = (m, p, rx, uit) => { const heup = (H.hoog + .08) * m.s, up = (p.y - .86) * m.s + heup, c = cos(rx + H.buk), s = sin(rx + H.buk), v = p.z * m.s, f = up * s + v * c, o = up * c - v * s; return uit.set(H.x + sin(H.ry) * f + cos(H.ry) * p.x * m.s, H.y + .04 + o, H.z + cos(H.ry) * f - sin(H.ry) * p.x * m.s); };


  /* ---------- Blikken gooien ---------- */
  const T_B = 15, WORP = [1.5, 3.8, 6.1], ORDE = [[5, 4], [3, 0], [1, 2]], RAAKT = Array(6); ORDE.forEach((l, n) => l.forEach(j => { RAAKT[j] = WORP[n] + .42; }));
  const blikken = losMesh(q => { q.cil(BLIK.r, BLIK.r, BLIK.h, 0, -BLIK.h / 2, 0, '#fff', 12); q.eigen(() => { q.cil(BLIK.r * 1.02, BLIK.r * 1.02, .02, 0, -BLIK.h / 2, 0, '#e3e6ea', 12); q.cil(BLIK.r * 1.02, BLIK.r * 1.02, .02, 0, BLIK.h / 2 - .02, 0, '#e3e6ea', 12); q.cil(BLIK.r * 1.012, BLIK.r * 1.012, .05, 0, -.025, 0, HERMELIJN, 12); }); }, 12, k.lichtMat, i => lamp(['#e03048', '#35a870', '#f0b040', '#4a90d8', '#e03048', '#f0b040'][i % 6], .8)); // in het lamplicht van de kraam
  const ballen = losMesh(q => q.geo(new THREE.SphereGeometry(.062, 10, 8), '#fff'), 3, figMat, i => ['#d8263a', '#f0e6da', '#ffd27a'][i]);
  const kraamM = new THREE.Matrix4(); maakM(kraamM, PL.blik.x, hoogte(PL.blik.x, PL.blik.z), PL.blik.z, 0, PL.blik.ry, 0); const inKraam = (x, y, z, uit) => uit.set(x, y, z).applyMatrix4(kraamM);
  const stapel = j => [[-.19, 0], [0, 0], [.19, 0], [-.095, 1], [.095, 1], [0, 2]][j], BS = { t0: 0, raak: -99, dicht: [null, null] };
  const blikTijd = (n, t) => { const e = t - BS.t0; return e < T_B / 2 && n ? 14.5 : (e + n * T_B / 2) % T_B; };
  function blikPlek(n, j, t, uit) { // geeft de draaiing terug; terugzetten gebeurt van onder naar boven
    const [sx, rij] = stapel(j), x0 = BLIK.x[n] + sx, y0 = BLIK.y + BLIK.h * (rij + .5), z0 = BLIK.z, q = t - BS.raak, u = blikTijd(n, t), h = q < 10 ? .3 + j * .02 : RAAKT[j], nu = q < 10 ? q : u, terug = q < 10 ? 3.4 + n * 2.7 + j * .42 : 8.9 + j * .55, e = j + n * 6 + (q < 10 ? 40 : floor((t - BS.t0) / T_B) * 7);
    if (nu < h || nu > terug + .5) { inKraam(x0, y0, z0, uit); return 0; } const vx = (toeval(e) - .5) * 1.9, vy = 1 + toeval(e + 9) * 1.5, tl = (vy + sqrt(vy * vy + 19.6 * (y0 - .2))) / 9.8, f = min(nu - h, tl), zf = f < .2 ? z0 - 1.5 * f : z0 - .3 + (f - .2) * (.75 + .5 * toeval(e + 20)), rol_ = nu - h > tl ? .12 * (1 - Math.exp(-(nu - h - tl) * 3)) : 0;
    const x1 = klem(x0 + vx * f, -1.4, 1.4) + rol_ * Math.sign(vx), y1 = max(.2 + (nu - h > tl ? abs(sin((nu - h - tl) * 9)) * .09 * Math.exp(-(nu - h - tl) * 5) : 0), y0 + vy * f - 4.9 * f * f), w = glad(terug, terug + .5, nu); inKraam(meng(x1, x0, w), meng(y1, y0, w) + sin(w * PI) * .22, meng(zf, z0, w) + sin(w * PI) * .16, uit); BS.dicht[n] = w > .02 && w < .98 ? uit.clone() : BS.dicht[n]; return (f * (6 + 5 * toeval(e + 3)) + rol_ * 9) * (1 - w);
  }
  function zetBlikken(t) {
    BS.dicht[0] = BS.dicht[1] = null; for (let n = 0; n < 2; n++) for (let j = 0; j < 6; j++) { const r = blikPlek(n, j, t, vA); blikken.setMatrixAt(n * 6 + j, maakM(M1, vA.x, vA.y, vA.z, r, PL.blik.ry + r * .3, r * .7)); }
    const q = t - BS.raak; if (q >= 0 && q < .34 && BS.van) { const u = q / .34; inKraam(0, BLIK.y + .25, BLIK.z, vA); ballen.setMatrixAt(2, maakM(M1, meng(BS.van.x, vA.x, u), meng(BS.van.y, vA.y, u) + sin(u * PI) * .5, meng(BS.van.z, vA.z, u), 0, 0, 0, 1.6)); } else ballen.setMatrixAt(2, NUL);
  }
  function gooiHouding(m, t) {
    inKraam(BLIK.x[m.nr] * 1.02, 0, 2.02, vA); plaats(m, vA.x, vA.z, PL.blik.ry + PI); const u = blikTijd(m.nr, t), speelt = t - BS.raak > 10; staat(m, t, .3); let hand = 0, vlucht = null, w = -1; if (speelt) WORP.forEach((v, n) => { if (u > v - 1.2 && u < v + 1) w = n; });
    if (w >= 0) { // naar achter halen, werpen en nawijzen
      const e = u - WORP[w], haal = demp(e, -.95, -.35, -.2, -.02), gooi = demp(e, -.2, 0, .12, .6), vast = e < 0 ? 1 : 0, X = [meng(meng(-.1, -.27, haal), -.1, gooi), meng(meng(1.12, 1.5, haal), 1.5, gooi), meng(meng(.3, -.2, haal), .44, gooi)]; H.romp += haal * .5 - gooi * .45; H.buk += gooi * .22 - haal * .08; H.b[1] = [meng(H.b[1][0], -.3, haal + gooi), H.b[1][1] + .1 * gooi, .05]; grijp(0, ...X, demp(e, -1.2, -.8, .4, 1)); grijp(1, .14, 1.2, .36, haal * .9);
      hand = 1; if (vast) wereld(m, ...X, vA).add(vB.set(0, .03, 0)); else if (e < .42) { const v = e / .42; wereld(m, -.1, 1.5, .44, vB); const l = ORDE[w][0], [sx, rij] = stapel(l); inKraam(BLIK.x[m.nr] + sx, BLIK.y + BLIK.h * (rij + .4), BLIK.z, vA); vA.set(meng(vB.x, vA.x, v), meng(vB.y, vA.y, v) + sin(v * PI) * .22, meng(vB.z, vA.z, v)); } else hand = 0;
    }
    ballen.setMatrixAt(m.nr, hand && !(m.inWeg || m.randWeg) ? maakM(M1, vA.x, vA.y, vA.z, 0, 0, 0, 1) : NUL); const juich = max(speelt ? demp(u, 6.7, 6.95, 8.2, 8.8) : 0, demp(t - BS.raak, .4, .6, 2.6, 3.1)); rustArmen(m, t, w >= 0 ? [0, 0] : [1 - juich, 1 - juich]); inKraam(BLIK.x[m.nr], 1.35, BLIK.z, vA); blik(m, vA.x, vA.y, vA.z, w >= 0 ? .8 : .4, 0);
    if (juich > 0) { for (const q of [0, 1]) grijp(q, (q ? 1 : -1) * .3, 1.72 + .05 * sin(t * 9 + q), .1, juich); spring(t, juich, .13); lacht(t, m, juich); } if (w < 0) kijkLucht(m, t, 1 - juich);
  }
  function blikmanHouding(m, t) {
    const q = t - BS.raak, z0 = q < 10 ? [demp(q, 2.4, 3.2, 6, 6.6), demp(q, 5.8, 6.4, 8.9, 9.6)] : [0, 1].map(n => demp(blikTijd(n, t), 7.9, 8.7, 12.3, 13)), w = klem(z0[0] + z0[1], 0, 1), xw = w > 0 ? (z0[0] * BLIK.x[0] + z0[1] * BLIK.x[1]) / max(.001, z0[0] + z0[1]) : 0; m.vx = m.vx ?? 0; const x = xw * w; inKraam(x, .1, .16, vA); plaats(m, vA.x, vA.z, PL.blik.ry + PI * w, vA.y); staat(m, t); const lo = abs(x - m.vx); m.vx = x; if (lo > .002) stapOp(m, x, .45, 0, .3);
    const d = BS.dicht[0] || BS.dicht[1]; m.reikt = klem((m.reikt || 0) + (d ? .12 : -.06), 0, 1); if (d) (m.doelH ||= new V3()).copy(d); if (m.reikt > 0 && m.doelH) { reik(0, m.doelH.x, m.doelH.y + .03, m.doelH.z, m.reikt, false); H.buk += .35 * m.reikt * (1 - glad(.6, 1.3, m.doelH.y - H.y)); blik(m, m.doelH.x, m.doelH.y, m.doelH.z, m.reikt * .8, 0); }
    const leuk = max(q < 10 ? demp(q, .4, .7, 2, 2.4) : 0, ...[0, 1].map(n => q < 10 ? 0 : demp(blikTijd(n, t), 6.6, 6.9, 7.7, 8.1))) * (1 - w); rustArmen(m, t, [(1 - w) * (1 - leuk), (1 - w) * (1 - leuk)]); if (w < 1) for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .24, 1.03, .42, (1 - w) * (1 - leuk) * demp((t + 2) % 13, 1, 2, 9, 10)); if (leuk > 0) klapt(m, t, leuk);
  }

  /* ---------- Eendjes vissen ---------- */
  const EY = hoogte(PL.eend.x, PL.eend.z) + BAD.y + .02, N_E = 8, W_E = .2, STUK = TAU / N_E / W_E, ES = { plons: -99, schuif: 0 };
  const eendjes = losMesh(q => { q.geo(new THREE.SphereGeometry(.105, 12, 8), '#fff', 0, .045, 0, { schaal: [.88, .72, 1.18] }); q.geo(new THREE.ConeGeometry(.05, .1, 7), '#fff', 0, .085, -.115, { rx: -.9 }); q.geo(new THREE.SphereGeometry(.066, 11, 8), '#fff', 0, .155, .068); for (const s of [-1, 1]) q.geo(new THREE.SphereGeometry(.05, 7, 5), '#efe0b0', s * .08, .06, -.015, { schaal: [.45, .7, 1.2] }); q.eigen(() => { q.geo(new THREE.ConeGeometry(.03, .06, 6), '#ee7a22', 0, .145, .142, { rx: HP, schaal: [1.2, 1, .6] }); for (const s of [-1, 1]) q.geo(new THREE.SphereGeometry(.011, 6, 4), '#1d1715', s * .033, .172, .118); q.geo(new THREE.TorusGeometry(.032, .007, 4, 9), '#d9dde2', 0, .235, .06, { ry: HP }); }); }, N_E, figMat, i => ['#ffcf2e', '#ffcf2e', '#ff9ab0', '#ffcf2e', '#8fd0ff', '#ffcf2e', '#ffcf2e', '#b8e06a'][i]);
  const vis = nr => { const m = met('visser')[nr]; return m; }, VIS = [0, 1, 2].map(nr => ({ hoek: vis(nr).hoek, t0: nr * 4.1, tip: new V3() })), haakT = 14.2 / 14.2 * STUK * 3;
  function visStand(n, t) { // welke eend hangt er aan de haak, en hoe hoog
    const V = VIS[n], e = (t * W_E - V.hoek) / (TAU / N_E), nr = floor(e), sinds = (e - nr) * STUK, beurt = ((nr + n) % 3 + 3) % 3 === 0, eend = ((-nr) % N_E + N_E) % N_E; return { eend, sinds, op: beurt ? demp(sinds, .15, 1, 1.9, 2.9) : 0, bij: beurt ? 1 - glad(2.9, 3.4, sinds) : ((nr + 1 + n) % 3 + 3) % 3 === 0 ? glad(STUK - 1.1, STUK - .1, sinds) * 0 : 0 };
  }
  const eendPlek = (i, t, uit) => { const a = t * W_E + i * TAU / N_E, r = .82 + .1 * sin(i * 2.4); return uit.set(PL.eend.x + sin(a) * r, EY + .012 * sin(t * 2.1 + i * 1.7), PL.eend.z + cos(a) * r); };
  function zetEendjes(t) { t += ES.schuif; // schuif: een film zet de vijver zo dat er in het korte shot een eendje wordt opgevist
    const op_ = Array(N_E).fill(0), pl = t - ES.plons; VIS.forEach((V, n) => { const s = V.st = visStand(n, t), m = vis(n); if ((m.inWeg || m.randWeg) && !VS.als.has(m)) s.op = s.bij = 0; op_[s.eend] = max(op_[s.eend], s.op); });
    for (let i = 0; i < N_E; i++) { eendPlek(i, t, vA); const a = t * W_E + i * TAU / N_E, hop = pl < 1.6 ? abs(sin(pl * 5 + i)) * .3 * Math.exp(-pl * 1.6) : 0; eendjes.setMatrixAt(i, maakM(M1, vA.x, vA.y + op_[i] * .42 + hop, vA.z, op_[i] * .25 * sin(t * 6) + .05 * sin(t * 1.9 + i), a + HP + .25 * sin(t * .5 + i * 2), .06 * sin(t * 2.3 + i), 1.12)); }
  }
  function visHouding(m, t) { t += ES.schuif;
    const V = VIS[m.nr], st = V.st, x = PL.eend.x + sin(m.hoek) * 1.72, z = PL.eend.z + cos(m.hoek) * 1.72; plaats(m, x, z, m.hoek + PI); staat(m, t, .3); H.buk += .1; const rust = vB.set(PL.eend.x + sin(m.hoek) * .82, EY + .5 + .03 * sin(t * 1.3 + m.nr), PL.eend.z + cos(m.hoek) * .82), wens = st.bij > 0 ? eendPlek(st.eend, t, vA).add(OPT.set(0, .27 + .42 * st.op + .52, 0)).lerp(rust, 1 - st.bij) : rust; V.tip.lerp(wens, V.tip.lengthSq() ? .16 : 1);
    wereld(m, -.05, 1.1, .33, vA); const greep = vA.clone(); reik(0, vA.x, vA.y, vA.z, 1, false); wereld(m, .07, 1.0, .22, vA); reik(1, vA.x, vA.y, vA.z, 1, false); zetDun(DUN.hengel + m.nr, vA, V.tip, .016); // hengel van de onderste hand naar de top
    const haak = st.bij > .5 && st.sinds < 3 ? eendPlek(st.eend, t, vB).add(OPT.set(0, .27 + .42 * st.op, 0)) : vB.set(V.tip.x, V.tip.y - .42, V.tip.z); zetDun(DUN.lijn + m.nr, haak, V.tip, .0055); if ((m.inWeg || m.randWeg) && !VS.als.has(m)) for (const d of [DUN.hengel, DUN.lijn]) dun.setMatrixAt(d + m.nr, NUL); /* geen hengel zonder visser */ void greep; blik(m, haak.x, haak.y, haak.z, .85, 0); lacht(t, m, st.op); H.hx += .05; spring(t, st.op * (m.nr === 2 ? 1 : .4), .05); V.tip.y = max(V.tip.y, EY + .3);
  }
  const OPT = new V3();

  /* ---------- Kampvuur: vlammen, vonken en alle damp in een puntenwolk ---------- */
  {
    const F = PL.vuur, fy = hoogte(F.x, F.z), P = [], D = [], M = [], ky = hoogte(...KORF); for (let i = 0; i < 22; i++) { const a = toeval(i + 7) * TAU, r = toeval(i + 70) * .15; P.push(KORF[0] + sin(a) * r, ky + .62, KORF[1] + cos(a) * r); D.push(toeval(i + 19), .42 + .3 * toeval(i + 33), 1); M.push(...KORF); } for (const p of elfBouw.vuurtjes || []) { for (let i = 0; i < 26; i++) { const a = toeval(i + 107) * TAU, r = toeval(i + 170) * .16; P.push(p.x + sin(a) * r, p.y, p.z + cos(a) * r); D.push(toeval(i + 119), .5 + .35 * toeval(i + 133), 1); M.push(p.x, p.z); } for (let i = 0; i < 8; i++) { P.push(p.x, p.y + .2, p.z); D.push(toeval(i + 105), toeval(i + 190), 2); M.push(p.x, p.z); } } for (let i = 0; i < 34; i++) { P.push(F.x, fy + .4, F.z); D.push(toeval(i + 5), toeval(i + 90), 2); } for (let i = 0; i < 5; i++) { P.push(F.x, fy + 1.5, F.z); D.push(i / 5, 1.7, 3); }
    for (const [p, s] of stoom) for (let i = 0; i < 9; i++) { P.push(p.x, p.y, p.z); D.push(i / 9 + s * .13, s, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); while (M.length < P.length / 3 * 2) M.push(F.x, F.z); g.setAttribute('d', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('m2', new THREE.Float32BufferAttribute(M, 2));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTijd, uSchaal, uRook: k.uRook || { value: new THREE.Color('#e9ecf4') } },
      vertexShader: `attribute vec3 d; attribute vec2 m2; uniform float uTijd,uSchaal; varying vec4 vK; void main(){ vec3 p=position; float s=d.z, m=d.y, u, g;
        if(s<.5){ u=fract(uTijd/2.8+d.x); p.y+=u*(.45+.7*m); p.x+=sin(u*5.+d.x*40.)*.09*u; g=(.12+u*.5)*(.5+.5*m); vK=vec4(vec3(1.,.96,.92)*.34*smoothstep(0.,.15,u)*pow(1.-u,1.4),.34*smoothstep(0.,.15,u)*pow(1.-u,1.4)); }
        else if(s<1.5){ u=fract(uTijd*(.75+.35*d.x)+d.x*7.); p.xz=mix(p.xz,position.xz-(position.xz-m2)*.85,u); p.y+=u*1.05*m; p.x+=sin(uTijd*3.+d.x*30.)*.06*u; g=mix(.62,.12,u)*m; float a=smoothstep(0.,.12,u)*(1.-u); vK=vec4(mix(vec3(1.,.62,.2),vec3(.95,.2,.05),u)*a*.85,0.); }
        else if(s<2.5){ u=fract(uTijd*(.28+.2*d.y)+d.x); p.y+=u*2.4; p.x+=sin(u*7.+d.x*30.)*.35*u; p.z+=cos(u*6.+d.x*50.)*.35*u; g=.05; vK=vec4(vec3(1.,.6,.2)*(1.-u)*1.6,0.); }
        else { u=fract(uTijd/5.5+d.x); p.y+=u*2.6; p.x+=.5*u*u+sin(u*4.+d.x*20.)*.12*u; g=.3+u*.9; float a=.15*smoothstep(0.,.2,u)*(1.-u); vK=vec4(vec3(.72,.7,.76)*a,a); }
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(g*uSchaal*1.1/-mv.z,1.,240.); }`,
      fragmentShader: `varying vec4 vK; uniform vec3 uRook; void main(){ float d=length(gl_PointCoord-.5)*2., a=smoothstep(1.,.08,d); if(a<.004) discard; float damp=step(.001,vK.a); gl_FragColor=vec4(mix(vK.rgb,vK.rgb/max(vK.a,.001)*uRook,damp),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a*mix(1.,vK.a,damp),vK.a*a); }` })); p.renderOrder = 4; g.computeBoundingSphere(); g.boundingSphere.radius += 3; groep.add(p);
  }

  /* ---------- Kramers, klanten en wandelaars ---------- */
  const PLEKKEN = { supporter: () => [inKraam(1.5, 0, 2, vA).clone(), PL.blik.ry + PI], eendvrouw: () => [new V3(PL.eend.x + .15, 0, PL.eend.z - 1.62), 0], eendmama: () => [new V3(PL.eend.x + sin(2.4) * 1.95, 0, PL.eend.z + cos(2.4) * 1.95), 2.4 + PI], chocoman: () => [new V3(PL.choco.x + sin(PL.choco.ry) * .1, 0, PL.choco.z + cos(PL.choco.ry) * .1), PL.choco.ry], chocoklant: () => [new V3(PL.choco.x + sin(PL.choco.ry) * 1.98 - cos(PL.choco.ry) * .9, 0, PL.choco.z + cos(PL.choco.ry) * 1.98 + sin(PL.choco.ry) * .9), PL.choco.ry + PI], bediener: () => [new V3(RAD.x - 1.02, YR + .4, RAD.z + 1.82), PI], kijker: m => { const [x, z] = KIJKERS[m.nr]; return [new V3(x, 0, z), m.nr === 7 ? atan2(KORF[0] - x, KORF[1] - z) : atan2(baan(6)[0] - x, baan(6)[1] - z)]; },
    suikerman: () => [new V3(PL.suiker.x, 0, PL.suiker.z - .78), 0], suikerklant: m => [new V3(PL.suiker.x + (m.nr ? 1.05 : -1), 0, PL.suiker.z + .95), PI + (m.nr ? .5 : -.5)], zweefouder: m => { const a = [-1.9, 2.9, -.5][m.nr], r = m.nr === 1 ? 2.95 : 3.1; return [new V3(ZW.x + sin(a) * r + (m.nr === 1 ? -.3 : 0), 0, ZW.z + cos(a) * r), a + PI]; }, prater: m => [new V3(m.nr ? 16.9 : 16.1, 0, 73.2), m.nr ? -HP : HP], popmaker: m => { const a = [-1.0, 1.25, .1][m.nr], r = m.nr === 2 ? 1.9 : .86; return [new V3(PL.pop.x + sin(a) * r, 0, PL.pop.z + cos(a) * r), a + PI]; } };
  const KIJKERS = [[28.9, 60.7], baan(2.1, -2.2), baan(3.5, -2.15), baan(1.1, 2.15), baan(2.1, 2.2), baan(5, -2.25), baan(3.6, 2.2), [32.65, 45.25]];
  function filmt(m, x, y, z, w, hoog) { // het toestel boven halen en volgen wat er beweegt
    const d = atan2(x - H.x, z - H.z) - H.ry, r = atan2(sin(d), cos(d)); H.ry += r * .6 * w; toestel(m, w, hoog, klem(r * .4, -.9, .9), klem(atan2(y - H.y - 1.55 * m.s, hypot(x - H.x, z - H.z)), -.4, .4), 1, 0); }
  function kramer(m, t) {
    if (regie && m.taak === 'prater') return feestPlek(m, t);
    const [p, ry] = m.plek ||= PLEKKEN[m.taak](m), W = m.taak; plaats(m, p.x, p.z, ry, W === 'bediener' ? p.y : hoogte(p.x, p.z) + (W === 'chocoman' ? .08 : 0)); staat(m, t); const q = (t + m.f * 2) % 13;
    if (W === 'supporter') { const u = max(demp(blikTijd(0, t), 6.7, 7, 8.4, 9), demp(blikTijd(1, t), 6.7, 7, 8.4, 9), demp(t - BS.raak, .4, .7, 2.6, 3.2)); rustArmen(m, t, [1 - u, 1 - u]); inKraam(0, 1.4, 0, vA); blik(m, vA.x, vA.y, vA.z, .5, 0); klapt(m, t, u); lacht(t, m, u); }
    else if (W === 'eendvrouw') { const w = demp(q, 2, 2.8, 6, 7); rustArmen(m, t, [0, 0]); for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .2, 1.0, .3, 1 - w); const v = met('visser')[floor(t / 13) % 3]; if (v.px) { wijst(m, 0, v.px * .4 + PL.eend.x * .6, EY + .1, v.pz * .4 + PL.eend.z * .6, w); blik(m, v.px, 1.2, v.pz, w, .1); } H.buk += .1 * w; }
    else if (W === 'eendmama') { rustArmen(m, t); const st = max(...VIS.map(v => v.st?.op || 0)), v = VIS.findIndex(o => o.st?.op > .1), d = v >= 0 ? met('visser')[v] : met('visser')[2]; if (d.px) blik(m, d.px, 1.1, d.pz, .8, .2); klapt(m, t, glad(.4, .9, st)); lacht(t, m, st); }
    else if (W === 'chocoman') { const T = 12, c = t % T, schep = demp(c, .5, 1.3, 4, 4.8), geef = demp(c, 5, 5.9, 7.6, 8.4), r = sin(t * 4.4) * .05; for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .26, 1.02, .42, 1 - max(schep, geef) * .98); grijp(1, .3 + r, 1.3 + .04 * cos(t * 4.4), .5, schep); H.romp += .4 * schep; H.buk += .08 + .1 * geef; grijp(0, -.05, 1.2, .52, geef); grijp(1, .08, 1.18, .5, geef); H.hx += .15 * schep; }
    else if (W === 'chocoklant') { const c = t % 12, neem = demp(c, 5.6, 6.5, 8.4, 9.4), w = demp(c, 1, 1.8, 3.6, 4.4); rustArmen(m, t, [1 - neem, 1 - neem]); wijst(m, 0, PL.choco.x + cos(PL.choco.ry) * -.6, 1.4, PL.choco.z - sin(PL.choco.ry) * -.6, w * .7); for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .07, 1.17, .42, neem); H.buk += .12 * neem; }
    else if (W === 'bediener') { const om = R.fase === 'draait' ? 1 - demp(R.T, 0, .4, 1, 1.6) : 0, roept = R.fase === 'in' || R.fase === 'uit' ? 1 : 0; m.kr3 = naarHoek(m.kr3 ?? ry, roept ? .95 : ry, .06); H.ry = m.kr3; const hefboom = R.fase !== 'draait' || R.T < 1.6 ? 1 : .35 + 0 * om; if (!roept) { vA.set(RAD.x - 1.02, YR + 1.42, RAD.z + 1.45); reik(0, vA.x, vA.y, vA.z, hefboom, false); } else { const w = demp(R.T % 6, .4, 1, 4, 5); grijp(0, -.42, 1.3 + .1 * sin(t * 4), .24, w); blik(m, RAD.x, 1.6, RAD.z + 3, .6, .1); } rustArmen(m, t, [0, 1]); if (!roept) blik(m, RAD.x, 5 + 2 * sin(t * .3), RAD.z, .6, .1); }
    else if (W === 'kijker') { const S = SLEE.filter(s => s.v > .2).sort((a, c) => c.s - a.s)[0], top = m.nr === 7; rustArmen(m, t, m.tel ? [0, 0] : [1, 1]); if (S && !top) { m.zk = min(1, (m.zk || 0) + .04); (m.kp ||= new V3()).set(S.x, S.y + .5, S.z); } else m.zk = max(0, (m.zk || 0) - .03);
      if (top) { const w = demp(q, .5, 1.5, 9, 10.5); for (const j of [0, 1]) { grijp(j, (j ? 1 : -1) * .13, 1.08 + .012 * sin(t * 2 + j), .4, w); m.palm[j] = (j ? 1 : -1) * .9 * w; } blik(m, KORF[0], p.y + hoogte(...KORF) + .7, KORF[1], w * .7, 0); const V = SLEE.find(s => s.fase === 'neer' || s.fase === 'zit' && s.u < 3); if (V) blik(m, V.x, V.y + .7, V.z, 1 - w, .3); }
      else if (m.kp && m.zk > 0) { const w = m.zk * glad(2, 5, S?.s || 5), klap = floor(t / ZT.D + m.nr) % 2 ? glad(9, 12, S?.s || 0) : 0; if (m.tel) { filmt(m, m.kp.x, m.kp.y, m.kp.z, 1, m.zk); } else { blik(m, m.kp.x, m.kp.y, m.kp.z, m.zk, .4); klapt(m, t, w * klap); wuif(m, t, m.nr % 2, w * (1 - klap), .3); if (m.kind) spring(t, w * glad(4, 6, S?.s || 0), .1); } lacht(t, m, w * .6); } else if (m.tel) toestel(m, 1, 0, 0, .3, 0, 0); }
    else if (W === 'suikerman') { const w = demp(q, 1, 1.8, 8, 9), g = demp(q, 9, 9.8, 11.4, 12.4); rustArmen(m, t, [0, 0]); const a = t * 3.2; for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .22, 1.2, .34, 1 - max(w, g)); grijp(1, -.02 + cos(a) * .1, 1.42, .52 + sin(a) * .08, w); grijp(0, -.2, 1.22, .38, w); grijp(1, .08, 1.36, .6, g); grijp(0, -.2, 1.22, .38, g); H.buk += .1 + .08 * g; H.hx += .18 * w; }
    else if (W === 'suikerklant') { const A = volk.find(o => o.taak === W && o.nr !== m.nr); rustArmen(m, t, [1, m.ding[1] ? 0 : 1]); if (A.px !== undefined) blik(m, A.px, 1.35 * A.s + p.y + Y0, A.pz, demp(q, 5, 6, 10, 11), .3); if (m.kind) { spring(t, demp(q, 9, 9.3, 11, 11.4), .08); lacht(t, m, .5); } else gebaar(m, t, 0, demp(q, 5.5, 6.2, 9.5, 10)); }
    else if (W === 'zweefouder') { const a = [-1.9, 2.9, -.5][m.nr], h = Z.hoek + m.nr * 2 * TAU / 6, d = atan2(sin(h - a), cos(h - a)), w = demp(d, -1.3, -.8, .5, 1), kx = ZW.x + sin(h) * 2.03, kz = ZW.z + cos(h) * 2.03; rustArmen(m, t); blik(m, meng(ZW.x, kx, w), ZY + 1.7, meng(ZW.z, kz, w), .9, .2); if ((floor((h - a) / TAU + .5) + m.nr) % 3) wuif(m, t, m.nr % 2, w, .4); else klapt(m, t, w); lacht(t, m, w * .7); }
    else if (W === 'prater') { const A = volk.find(o => o.taak === W && o.nr !== m.nr), z = glad(-.2, .3, ruis1(t * .25, 11)), zegt = m.nr ? 1 - z : z; if (A.px !== undefined) blik(m, A.px, 1.5 * A.s + .1, A.pz, .8, .1); rustArmen(m, t, [1 - zegt, 1 - zegt]); gebaar(m, t, 0, zegt * .8); gebaar(m, t, 1, zegt); lacht(t, m, demp(q, 8, 8.6, 11, 11.8)); }
    else if (W === 'popmaker') { const y0 = hoogte(PL.pop.x, PL.pop.z); if (m.kind) { for (const j of [0, 1]) { const f = t * 1.5 + j * .5 + m.nr, c = f - floor(f), h = ry + PI + (j ? -1 : 1) * .42, R_ = .4 + (c < .3 ? sin(c / .3 * PI) * .07 : 0), y = y0 + 1.16 - .14 * c; vA.set(PL.pop.x + sin(h) * R_, y, PL.pop.z + cos(h) * R_); reik(j, vA.x, vA.y, vA.z, 1, false); } H.buk += .16; blik(m, PL.pop.x, y0 + 1.1, PL.pop.z, .8, 0); lacht(t, m, demp(q, 6, 6.6, 9, 9.8)); } else { const w = demp(q, 1, 2, 9, 10); filmt(m, PL.pop.x, y0 + 1.1, PL.pop.z, 1, w); } }
    kijkLucht(m, t, W === 'chocoman' || W === 'eendvrouw' ? .5 : .8);
  }
  function drinkHouding(m, t) { // aan de statafel, met een warme mok
    const T3 = m.tafel || 0, [tx, tz] = TAFELS[T3], a = TAFELHOEK[T3][m.nr], x = tx + sin(a) * .74, z = tz + cos(a) * .74, mee = volk.filter(o => o.taak === 'drinker' && (o.tafel || 0) === T3); plaats(m, x, z, a + PI); staat(m, t, .5); const wie = floor((t + 9 + ruis1(t * .2, 5 + T3) * 2) / 5.5) % mee.length, zegt = m.zg = klem((m.zg || 0) + (wie === m.nr ? .05 : -.05), 0, 1), B = mee[wie === m.nr ? (m.nr + 1 + floor(t / 3) % max(1, mee.length - 1)) % mee.length : wie], slok = demp((t + m.f * 3) % 12, 1, 1.8, 2.8, 3.6) * (1 - zegt); if (B.px) blik(m, B.px, 1.5 * B.s + Y0, B.pz, .75 * (1 - slok), .1); reik(0, meng(-.14, -.045, slok), meng(1.14, 1.455, slok), meng(.28, .19, slok)); m.kantel = slok; H.hx -= .14 * slok; rustArmen(m, t, [0, 1 - zegt]); gebaar(m, t, 1, zegt); lacht(t, m, demp((t + 3) % 17, 9, 9.6, 12, 12.8)); kijkLucht(m, t);
  }
  const LP = (() => { const c = new THREE.CatmullRomCurve3(KRAAMPAD.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal'); c.arcLengthDivisions = 300; c.lang = c.getLength(); return c; })();
  const LV = (() => { const c = new THREE.CatmullRomCurve3(VOORPAD.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal'); c.arcLengthDivisions = 400; c.lang = c.getLength(); return c; })();
  // tijdens de twee opnames van de show staan de wandelaars en de praters op het plein en langs de sleebaan te juichen, met hun gezicht naar ons
  const PLEIN = [[29.4, 64.3], [28.95, 63.2], [30.2, 63.5], [29.6, 62.3], [30.9, 64.4], [31.7, 63.7], [25.2, 57.3], [26.1, 57.0], [27.1, 57.3], [28.0, 57.8], [27.8, 60.0], [25.0, 60.3], [25.9, 60.0], [24.5, 58.7], [25.4, 58.8], [22.5, 61.7], [23.0, 62.6], [22.2, 62.9], [24.1, 61.5]],
    LANGS = [[5.9, -2.3], [9.7, 4.7], [7.7, -2.3], [8.6, -2.4], [11.0, -2.45], [10.9, 5.3], [12.6, -2.75], [4.9, 2.25], [5.7, 2.3], [6.6, 2.35], [7.5, 2.4], [8.4, 2.5], [11.6, 2.5], [12.6, 2.9], [13.5, 3.5], [4.0, 3.0], [7.0, 3.1], [9.0, -3.2], [8.0, 3.3]], feestVolk = volk.filter(m => m.taak === 'wandel' || m.taak === 'prater'), dichtBijLens = r => hypot(camera.position.x - H.x, camera.position.z - H.z) < r;
  function feestPlek(m, t) {
    const i = feestVolk.indexOf(m), [x, z] = regie === 'heuvel' ? baan(...LANGS[i % LANGS.length]) : PLEIN[i % PLEIN.length], naar = atan2(regieCam.x - x, regieCam.z - z); plaats(m, x, z, regie === 'heuvel' ? naarHoek(naar, atan2(baan(9)[0] - x, baan(9)[1] - z), .35) : naar + (toeval(i) - .5) * .5); staat(m, t); blik(m, regieCam.x, regieCam.y, regieCam.z, .85, .1); H.lz += .05 * sin(uSlag.value * PI + i * .3); }
  function wandelHouding(m, t) {
    if (regie) return feestPlek(m, t); // drie stellen op een rondje langs de kramen: samen stappen, samen even kijken
    const voor = m.stel > 2, P = voor ? LV : LP, C = 17, n = floor(t / C), u = t - n * C, stuk = P.lang / (voor ? 6 : 3), r = reis(u, 0, 0, stuk, .78), d = (n + (voor ? m.stel - 3 : m.stel)) * stuk + r.d + 1.2, w = ((d / P.lang) % 1 + 1) % 1; P.getPointAt(w, vA); P.getTangentAt(w, vB); const ko = atan2(vB.x, vB.z), zij = m.stel === 4 ? [-.46, 0, .46][m.nr] : m.nr ? .27 : -.27, st = 1 - r.k, x = vA.x + cos(ko) * zij, z = vA.z - sin(ko) * zij, A = met('wandel').find(o => o.stel === m.stel && o.nr === (m.nr === 1 ? 0 : 1));
    plaats(m, x, z, ko); staat(m, t, .5); stil(st); stapOp(m, d * (1 - zij * .0), r.k); const kijkt = demp(u, r.duur - .3, r.duur + .7, C - 1.4, C - .2); const doel = voor ? [x - 2, 62] : z < 57 ? [x + 1, 51.8] : [x + 2, 62.5]; m.kr = ko; if (kijkt > 0) { blik(m, doel[0], 1.4, doel[1], kijkt, .55); H.hy += .2 * ruis1(t * .4, m.stijl) * kijkt; }
    rustArmen(m, t, [m.nr ? 0 : st, m.nr ? 0 : 0]); if (A.px !== undefined && hypot(A.px - H.x, A.pz - H.z) < .9) { if (m.kind || A.kind) handje(m, A); else if (m.nr) { wereld(A, 0, 0, 0, vB); reik(0, (H.x + A.px) / 2 + sin(H.ry) * .06, H.y + 1.02, (H.z + A.pz) / 2 + cos(H.ry) * .06, 1, false); } else reik(1, (H.x + A.px) / 2 + sin(H.ry) * .06, H.y + 1.0, (H.z + A.pz) / 2 + cos(H.ry) * .06, 1, false); }
    if (st > .5) kijkLucht(m, t, st); if (m.kind) lacht(t, m, demp((t + m.f) % 11, 3, 3.6, 6, 6.8) * .7);
  }
  /* ---------- Zweefmolen: draait als een geheel, de stoeltjes hangen schuin naar buiten ---------- */
  const Z = { hoek: 0, groep: new THREE.Group() }, ZT_ = .26, ZR = 2.03, ZH = 1.25, ZB = .26; Z.groep.position.set(ZW.x, ZY, ZW.z); groep.add(Z.groep);
  {
    const q = new Bouw(), L = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = (i + 1) / 12 * TAU, g = new THREE.BufferGeometry(), R_ = 1.72; g.setAttribute('position', new THREE.Float32BufferAttribute([sin(a) * R_, 3.1, cos(a) * R_, sin(c) * R_, 3.1, cos(c) * R_, 0, 3.72, 0], 3)); g.computeVertexNormals(); q.geo(g, i % 2 ? HERMELIJN : KERSTROOD); q.met(0, 0, 0, (a + c) / 2, () => { q.doos(.9, .2, .03, 0, 2.92, 1.66, i % 2 ? KERSTROOD : HERMELIJN); q.geo(new THREE.CircleGeometry(.2, 6, PI, PI), i % 2 ? KERSTROOD : HERMELIJN, 0, 2.92, 1.68, { schaal: [1.1, .5, 1] }); q.geo(new THREE.CircleGeometry(.1, 5), GOUD, 0, 3.02, 1.69); }); L.push({ p: new V3(sin(a) * 1.76, 2.96, cos(a) * 1.76), k: BONT[i % 5] }, { p: new V3(sin((a + c) / 2) * 1.74, 2.96, cos((a + c) / 2) * 1.74), k: WARMWIT[0] }, { p: new V3(sin(a) * .9, 3.45, cos(a) * .9), k: BONT[(i + 2) % 5] }); }
    q.geo(new THREE.CylinderGeometry(1.7, 1.7, .05, 24), '#7a4e32', 0, 3.07, 0); { const g = new THREE.SphereGeometry(.95, 12, 4, 0, TAU, 0, .72); q.geo(g, WIT, 0, 2.82, 0, { schaal: [1, 1, 1] }); } kogel(q, .13, 0, 3.86, 0, GOUD); 
    // elk zitje kijkt in de draairichting (+x): zitvlak, rugleuning, en links en rechts een ketting die onderaan splitst naar de voor- en achterkant
    const op = (x, y, z) => [x, ZH + y * cos(ZT_) + z * sin(ZT_), ZR - y * sin(ZT_) + z * cos(ZT_)];
    for (let i = 0; i < 6; i++) q.met(0, 0, 0, i / 6 * TAU, () => { for (const z of [-ZB, ZB]) { stok(q, op(.05, .62, z), [.05, 3.05, ZR - (3.05 - ZH) * Math.tan(ZT_) + z], .009, '#c9ced6', 'vast', 4); for (const x of [-.18, .16]) stok(q, op(x, .02, z), op(.05, .62, z), .009, '#c9ced6', 'vast', 4); } q.met(0, ZH, ZR, 0, () => { q.doos(.38, .04, ZB * 2 + .03, -.01, -.045, 0, KLEURBAK[i % 4]); q.doos(.035, .2, ZB * 2 + .03, -.2, .1, 0, KLEURBAK[i % 4]); for (const z of [-ZB, ZB]) q.doos(.03, .16, .03, -.2, -.02, z, KLEURBAK[i % 4]); }, -ZT_); });
    q.klaar(Z.groep, false, vastMat); const p = lampjes(L, Z.groep, .15); p.frustumCulled = true; p.geometry.computeBoundingSphere(); Z.lamp = p; for (const m of Z.groep.children) if (m.isMesh) m.geometry.computeBoundingSphere();
  }
  function zweefHouding(m, t) { // op een stoeltje, handen aan de kettingen, benen los
    const a = Z.hoek + m.nr * TAU / 6, r = ZR + .43 * sin(ZT_); plaats(m, ZW.x + sin(a) * r, ZW.z + cos(a) * r, a + HP, ZY + ZH - .43 - .02); staat(m, t); stil(.25); H.lz = -ZT_; zitten(m, .49, .27, 1, 0, .05, .3); m.vlekWeg = true; H.buk = -.06; const e = (t + m.f * 3) % 11, los = demp(e, 2, 2.5, 5.5, 6.1);
    for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * (ZB + .01) / m.s, 1.3, .1, 1); wuif(m, t, 0, max(los, t < (Z.feest || 0) ? 1 : 0), .5); if (m.nr % 3 === 1) for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .34, 1.74 + .03 * sin(t * 8 + j), .06, demp(e, 7, 7.4, 9.4, 9.9)); H.hy = .35 * ruis1(t * .5 + m.f, m.stijl); lacht(t, m, .5 + .4 * los); m.mondO = los;
  }
  function bankHouding(m, t) {
    const [bx, bz, ry] = BANKEN[m.bank], zij = m.nr ? .4 : -.4, x = bx + cos(ry) * zij + sin(ry) * .02, z = bz - sin(ry) * zij + cos(ry) * .02; plaats(m, x, z, ry, hoogte(bx, bz)); staat(m, t, .5); stil(.4); zitten(m, .43 + (m.kind ? .06 : .09), m.kind ? .34 : .44, 1, m.kind ? .1 : 0, .07); m.vlekWeg = true; const B = volk.find(o => o.taak === 'bankzit' && o.bank === m.bank && o.nr !== m.nr), q = (t + m.bank * 5) % 15, praat = demp(q, 2, 3, 9, 10);
    for (const j of [0, 1]) grijp(j, (j ? 1 : -1) * .1, .98, .3, 1); if (B.px !== undefined) blik(m, B.px, H.y + 1.2 * B.s, B.pz, praat, 0); gebaar(m, t, m.nr, praat * (m.nr === floor(t / 4) % 2 ? 1 : 0)); lacht(t, m, demp(q, 7, 7.6, 10, 10.8)); if (m.bank) { const S = SLEE.find(s => s.v > 1); if (S) blik(m, S.x, S.y + .5, S.z, 1 - praat, 0); } kijkLucht(m, t, .8);
  }
  // tijdens de show juicht iedereen mee: armen omhoog op de regie van het feest, kinderen springen op de tel
  function juicht(m, t) {
    if (elfdorp.feestje.mens(m)) return;
    if (/^ed(voer|aai|fort|sup|halte|wuift|vuur|lees|muts|konijn)$/.test(m.taak)) return; if (elfdorp.regie && m.taak === 'edkijk' && !m.fort) { if (m.tel) m.gsm.s = 0; blik(m, elfdorp.cam.x, elfdorp.cam.y, elfdorp.cam.z, 1, .8); }
    if (!kshow.aan || m.taak === 'slee' && m.zit_ < .5 && m.ding.some(Boolean)) return; if (regie && !m.vlekWeg && ['drinker', 'zweefouder', 'suikerklant', 'supporter', 'eendmama', 'kijker', 'popmaker'].includes(m.taak) && !(regie === 'heuvel' && m.nr === 7)) { if (m.tel) m.gsm.s = 0; blik(m, regieCam.x, regieCam.y, regieCam.z, 1, m.taak === 'popmaker' ? 0 : .8); }
    const p = kshow.kijk * max(klem(kshow.arm * 1.15, 0, 1), glad(9, 12, kshow.t) * (regie ? .75 + .25 * glad(-.6, -.1, sin(t * 2.1 + m.f)) : .55 + .45 * glad(-.5, .1, sin(t * .7 + m.f)))), vrij = !(m.taak === 'slee' || m.taak === 'visser' || m.taak === 'gooier'); if (p <= .01) return; const beide = m.stijl % 3 !== 1;
    if (vrij) for (const j of [0, 1]) if (!m.ding[j] && !m.bezet?.[j] && (beide || j === m.stijl % 2)) { const z = j ? 1 : -1, zw = sin(uSlag.value * PI + m.f * (rustig ? 0 : .4)); grijp(j, z * (.33 + .03 * (m.stijl % 3)) + zw * .07, 1.76 + .03 * (m.stijl % 4), .1, p * (m.tel && m.gsm.s > .5 ? 0 : 1)); m.palm[j] = z * 1.2 * p; } lacht(t, m, p * .6);
    if (!rustig && vrij && !m.vlekWeg && !m.ding[0]) H.y += abs(sin(uSlag.value * PI)) * (m.kind ? .09 : .035) * p;
    if (!rustig && vrij && !m.vlekWeg && !['chocoman', 'blikman', 'bediener', 'suikerman'].includes(m.taak)) H.y += springt(m.f) * (m.kind ? .28 : .1);
  }
  const HOUDING = { zweef: zweefHouding, bankzit: bankHouding, rad: (m, t, dt) => radHouding(m, t, dt), slee: sleeHouding, blikman: blikmanHouding, gooier: gooiHouding, visser: visHouding, drinker: drinkHouding, wandel: wandelHouding };

  await k.adem(24);
  /* ---- Het leven in het elfendorp ---- */
  const hulp = { plaats, stapOp, stil, spring, kijkLucht, handje, wereld, filmt, losMesh, lang, met, toeval, reis, zitten, get K() { return K; } }, elfdorp = leefElfendorp(k, hulp, elfGroep, legElfGrond); Object.assign(HOUDING, elfdorp.HOUDING);

  const kampvuur = leefKampvuur({ k, h: Object.assign(Object.create(hulp), { groep, uVuur, zetSpies: (i, a, c) => { if (a) zetDun(DUN.spies + i, a, c, .0085); else dun.setMatrixAt(DUN.spies + i, NUL); } }), g: { ring, GOUD, toeval } }); Object.assign(HOUDING, kampvuur.HOUDING); // zie kampvuur.js

  /* ---- Vlag op de heuvel ---- */
  const vlag = maakDoek(THREE, { w: 1.5, h: .95, f: 5, stil: rustig, sterk: .9, teken: (g, W, H) => { // rood met een witte sneeuwster en een gouden rand
    g.scale(W / 192, H / 122); g.fillStyle = '#b81f30'; g.fillRect(0, 0, 192, 122); g.strokeStyle = '#e8b54a'; g.lineWidth = 9; g.strokeRect(4, 4, 184, 114);
    g.strokeStyle = '#fff4e2'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * PI / 3, l = (r, h) => [96 + cos(a + h) * r, 61 + sin(a + h) * r]; g.beginPath(); g.moveTo(96, 61); g.lineTo(...l(42, 0)); g.moveTo(...l(26, 0)); g.lineTo(...l(38, .42)); g.moveTo(...l(26, 0)); g.lineTo(...l(38, -.42)); g.stroke(); }
  } }); vlag.position.set(VLAG[0] + .04, hoogte(...VLAG) + 3.4, VLAG[1]); vlag.rotation.y = -.5; groep.add(vlag);
  const zetVlag = t => vlag.zet(t);

  /* ---------- Elk beeld ---------- */
  const vlekken = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 14).rotateX(-HP), k.vlekMat, volk.length); vlekken.frustumCulled = false; groep.add(vlekken); beweegt.push(vlekken); for (const m of volk) m.vlekken = vlekken;
  const blikveld = new THREE.Frustum(), P1 = new THREE.Matrix4(), BOLLEN = [[12, 1.5, 58, 11.5], [24, 3, 55, 10], [35, 3, 54, 11], [22, 1.5, 68.5, 14]].map(q => new THREE.Sphere(new V3(...q.slice(0, 3)), q[3])); const ALLES = [...BOLLEN, ...elfdorp.BOLLEN];
  // wie buiten beeld staat, wordt niet berekend en ook niet getekend: de anderen schuiven vooraan in elke mesh
  const deel_ = new Map(volkMeshes.map(m => [m, m.instanceColor ? m.instanceColor.array.slice() : null])), delen = volk.map(m => Object.keys(m).filter(n => /^op[A-Z]/.test(n)).flatMap(n => m[n].map(q => ({ q, mesh: q[0], van: q[1] })))), aantal = new Map(volkMeshes.map(m => [m, 0])); for (const l of delen) for (const d of l) d.n = 0;
  for (const mesh of volkMeshes) { const l = delen.flat().filter(d => d.mesh === mesh); for (const d of l) d.n = mesh.count / l.length; }
  const inZicht = [], bol = new THREE.Sphere(), zieIk = m => { const S = m.taak === 'slee' ? SLEE[m.slee] : null; if (S) bol.set(vA.set(S.x, S.y + .8, S.z), 2.6); else if (m.taak === 'rad') bol.set(vA.set(RAD.x, 4.2, RAD.z + 2), 6); else if (m.taak === 'wandel') m.stel > 2 ? bol.set(vA.set(20.6, 1.2, 70.7), 11.5) : bol.set(vA.set(14.8, 1.2, 57.2), 8); else if (m.taak === 'zweef') bol.set(vA.set(ZW.x, 1.6, ZW.z), 3.2); else if (m.taak.startsWith('ed')) return !!elfdorp.regie && (m.taak !== 'edfort' || elfdorp.regie === 'sneeuw') || blikveld.intersectsSphere(elfdorp.bol(m, bol)); else bol.set(vA.set(m.px ?? RAD.x, 1.3, m.pz ?? RAD.z), m.px === undefined ? 40 : 2); return K.altijd || !!regie && !kshow.film /* in een film enkel wie in beeld is: anders beweegt en tekent heel de kermis mee in elk beeld, ook als de camera op het ijs staat */ || blikveld.intersectsSphere(bol); };
  // van ver volstaan minder driehoeken: punten binnen een halve duim vallen samen, dat is kleiner dan een beeldpunt
  const grof = (g, cel) => { const P = g.attributes.position, hok = new Map(), nr = new Int32Array(P.count); for (let i = 0; i < P.count; i++) { const s = Math.round(P.getX(i) / cel) + ',' + Math.round(P.getY(i) / cel) + ',' + Math.round(P.getZ(i) / cel); let h = hok.get(s); if (!h) hok.set(s, h = { n: hok.size, x: 0, y: 0, z: 0, c: 0 }); h.x += P.getX(i); h.y += P.getY(i); h.z += P.getZ(i); h.c++; nr[i] = h.n; }
    const H_ = [...hok.values()], uit = new THREE.BufferGeometry(), hou = []; for (let i = 0; i < P.count; i += 3) if (nr[i] !== nr[i + 1] && nr[i + 1] !== nr[i + 2] && nr[i] !== nr[i + 2]) hou.push(i, i + 1, i + 2); for (const naam of Object.keys(g.attributes)) { const A = g.attributes[naam], n = A.itemSize, a = new Float32Array(hou.length * n); hou.forEach((i, j) => { if (naam === 'position') { const h = H_[nr[i]]; a.set([h.x / h.c, h.y / h.c, h.z / h.c], j * 3); } else for (let q = 0; q < n; q++) a[j * n + q] = A.array[i * n + q]; }); uit.setAttribute(naam, new THREE.BufferAttribute(a, n)); } return uit; };
  const vormen = volkMeshes.map(m => [m, m.geometry, grof(m.geometry, .025), grof(m.geometry, .045)]), klein = new Set(volkMeshes.filter(m => { m.geometry.computeBoundingSphere(); return m.geometry.boundingSphere.radius < .085; })); let ver = -1; // klein = gezicht, broche, mok: van heel ver onzichtbaar, dus ook niet getekend
  const zetVorm = () => { let d = 1e9; for (const m of inZicht) if (m.px !== undefined) d = min(d, hypot(m.px - camera.position.x, m.pz - camera.position.z, camera.position.y - 1)); const px = k.renderer.domElement.height / (2 * Math.tan(camera.fov * PI / 360) * d); /* beeldpunten per meter bij wie het dichtst staat */
    const w = px < (ver > 1 ? 24 : 19) ? 2 : px < (ver > 0 ? 44 : 34) ? 1 : 0; /* pas wisselen als het verschil kleiner is dan een beeldpunt, met ruime marge heen en terug: anders zie je de hele menigte even verspringen */ if (w === ver) return; ver = w; for (const v of vormen) { v[0].geometry = v[1 + w]; v[0].visible = v[0].count > 0 && !(w === 2 && klein.has(v[0])); } };
  let wieNu = ''; function kiesVolk() {
    let wie = ''; for (const m of volk) wie += zieIk(m) ? '1' : '0'; if (wie === wieNu) return; wieNu = wie; inZicht.length = 0; for (const m of volkMeshes) aantal.set(m, 0);
    volk.forEach((m, i) => { if (wie[i] === '0') return; inZicht.push(m); for (const d of delen[i]) { const n = aantal.get(d.mesh), kl = deel_.get(d.mesh); d.q[1] = n; if (kl) d.mesh.instanceColor.array.set(kl.subarray(d.van * 3, (d.van + d.n) * 3), n * 3); aantal.set(d.mesh, n + d.n); } });
    for (const [m, n] of aantal) { m.count = n; m.visible = n > 0 && !(ver === 2 && klein.has(m)); if (m.instanceColor) m.instanceColor.needsUpdate = true; } vlekken.count = inZicht.length;
  }
  // tikken: van ver ga je eerst kijken, van dichtbij gebeurt er iets leuks
  const lampR = wiel.children.find(m => m.isPoints), WAAR = { poort: [PL.poort.x, 4.6, PL.poort.z], blik: [PL.blik.x, 4, PL.blik.z], eend: [PL.eend.x, 4.3, PL.eend.z], choco: [PL.choco.x, 4, PL.choco.z], rad: [RAD.x, 6, RAD.z + 1.2], zweef: [ZW.x, 4.6, ZW.z], suiker: [PL.suiker.x, 3.4, PL.suiker.z], heuvel: [...baan(3)] };
  function tik(deel, mens) {
    if (deel === 'vuur' || deel.startsWith('kv')) { if (camera.position.distanceTo(vA.set(PL.vuur.x, 1, PL.vuur.z)) > 40) k.naarKermis(); kampvuur.tik(deel, mens); return; }
    if (/^(epoort|werk|wei|koek\w*|eboom|huis\d|fort|spop|halte|haard\w*|glij|muts\w*|lees|dier|band\w+)$/.test(deel)) { elfdorp.tik(deel, k.laatZeggen); return; }
    const t = uTijd.value, w = WAAR[deel], p = deel === 'heuvel' ? new V3(w[0], hoogte(w[0], w[1]) + 2.4, w[1]) : new V3(...w), zegt = (id, plek = () => p.clone()) => k.spreekt(id, plek); // toont de zin en spreekt ze uit
    if (camera.position.distanceTo(p) > 40 || deel === 'poort' && camera.position.distanceTo(p) > 26) k.naarKermis();
    if (deel === 'poort') { k.geluid('tover'); k.regenVonken(p, rustig ? 14 : 46, ['#ffd58a', '#ff6b6b', '#ffffff', '#7fd69a', '#8fc8ff'], 6); }
    else if (deel === 'blik') { if (t - BS.raak < 9.8) return; /* hij zet ze nog recht */ BS.raak = t; BS.t0 = t + 10; BS.van = camera.position.clone().lerp(inKraam(0, 1.6, 4, new V3()), .85); BS.van.y = 1.9; k.geluid('blikken'); zegt(['ballen', 'blikM2']); setTimeout(() => k.regenVonken(inKraam(0, 1.6, .2, new V3()), rustig ? 10 : 30, ['#ffd58a', '#ffffff', '#ff6b6b'], 4), 420); }
    else if (deel === 'eend') { ES.plons = t; zegt(['eend', 'eendV2']); for (let i = 0; i < (rustig ? 8 : 28); i++) schiet(new V3(PL.eend.x + willekeur(-.8, .8), EY + .05, PL.eend.z + willekeur(-.8, .8)), willekeur(-.6, .6), willekeur(1.4, 2.8), willekeur(-.6, .6), i % 2 ? '#bfe6ff' : '#ffffff', .8, .1, 1); }
    else if (deel === 'choco') { zegt(['choco', 'oliM']); }
    else if (deel === 'rad') { R.feest = t + 5; zegt(['zie', 'wolkK', 'hoogV', 'hoogM']); if (!rustig) k.regenVonken(new V3(RAD.x, RY, RAD.z + 1), 40, ['#ffd58a', '#ff9ab0', '#9fd8ff', '#ffffff'], 7); }
    else if (deel === 'heuvel') { const S = SLEE.filter(q => q.v > .3)[0]; for (const q of SLEE) q.feest = t + 4; if (S) zegt(['joehoe', 'snelK'], () => new V3(S.x, S.y + 1.9, S.z)); else zegt(['straks', 'sleeK', 'sleeM']); if (!rustig) { const q = S ? new V3(S.x, S.y + .2, S.z) : p; for (let i = 0; i < 40; i++) schiet(q.clone(), willekeur(-2, 2), willekeur(.8, 3), willekeur(-2, 2), '#ffffff', 1, .12, 1); } }
    else if (deel === 'zweef') { Z.feest = t + 5; zegt(['rondje', 'joehoe', 'vliegK']); if (!rustig) k.regenVonken(new V3(ZW.x, ZY + 3.4, ZW.z), 30, ['#ffd58a', '#ff9ab0', '#9fd8ff', '#ffffff'], 5); }
    else if (deel === 'suiker') { zegt(['spinV', 'spinV2']); }
  }
  { const nieuw = new Map(), ruil = o => { if (o.isMesh && o.material !== k.lichtMat && !o.material.isShaderMaterial && o.material.isMeshStandardMaterial && !o.material.emissiveMap) { if (!nieuw.has(o.material)) nieuw.set(o.material, verlicht(o.material)); o.material = nieuw.get(o.material); } }; groep.traverse(ruil); elfGroep.traverse(ruil); volkMeshes.forEach(ruil); }
  let teller = 0, schuld = 0, klokT = 0, terugT = 0; R.beeld = 0; K_init();
  function K_init() { for (const m of beweegt) { m.visible = false; } for (const m of volkMeshes) { m.visible = false; scene.add(m); } scene.add(vlekken); } // het volk hoort bij de kermis en bij het elfendorp samen
  // de gewone sneeuwvlakte zakt onder de eigen grond van de kermis, en komt terug als de kermis er tijdens een verhaal niet is
  const grondP = k.grondVlak.geometry.attributes.position, grondN = k.grondVlak.geometry.attributes.normal, net = []; let rijen = [1e9, 0];
  for (let i = 0; i < grondP.count; i++) { const x = grondP.getX(i), z = grondP.getZ(i); if (x < 3 || x > 56 || z < 30 || z > 84 || hypot(x, z) < 44) continue; const e = nieuweRand(x, z), h = hoogte(x, z), d = 1, nx = hoogte(x - d, z) - hoogte(x + d, z), nz = hoogte(x, z - d) - hoogte(x, z + d), l = hypot(nx, 2 * d, nz); net.push([i, k.hoogte0(x, z), e > 3 ? h - .7 : e > .3 ? h - .07 : h, [grondN.getX(i), grondN.getY(i), grondN.getZ(i)], [nx / l, 2 * d / l, nz / l]]); rijen = [min(rijen[0], i), max(rijen[1], i)]; }
  function legGrond(aan) { for (const [i, uit, in_, n0, n1] of net) { grondP.setY(i, aan ? in_ : uit); grondN.setXYZ(i, ...(aan ? n1 : n0)); } for (const a of [grondP, grondN]) { a.addUpdateRange(rijen[0] * 3, (rijen[1] - rijen[0] + 1) * 3); a.needsUpdate = true; } }
  legGrond(true); legElfGrond(true); for (const m of [...groep.children, ...elfGroep.children]) if (m !== wiel && m !== Z.groep) { m.matrixAutoUpdate = false; m.updateMatrix(); }
  const inBeeld = () => { camera.updateMatrixWorld(); /* ook op een beeldwissel het blikveld van dit beeld, niet van het vorige */ blikveld.setFromProjectionMatrix(P1.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); return ALLES.some(q => blikveld.intersectsSphere(q)); };
  function zetAan(aan) { KG.aan = aan; groep.visible = aan; legGrond(aan); elfdorp.zetAan(aan); k.renderer.shadowMap.needsUpdate = true; }
  // een opname in het elfendorp: van boven de hoofden, rustig dichterbij, zodat niemand half in beeld staat en niets voor de lens hangt
  const kp = (x, y, z) => { const [a, c] = koekPlek(x, z); return [a, y, c]; }; // een plek gezien vanuit de bakkerij
  const rij = (p, d, hoek) => u => { const e = (rustig ? .5 : glad(0, 1, u) * .5 + u * .5) * .07; return [d, p.map((q, i) => meng(q, d[i], e)), hoek]; };
  const K = {
    borden, tik, inZicht, vormen, kampvuur, elfdorp, elfGroep, grof,
    // wandelen langs de kermis, zoals op de markt: p = camera, d = kijkpunt, via = tussenpunten naar de volgende halte. De ronde is gesloten
    haltes: [
      { naam: 'Winterkermis', p: [.5, 2.8, 63.5], d: [7.2, 3.2, 57.2], via: [{ p: [2.6, 7.8, 62.8], d: [8.6, 2.2, 55] }, { p: [7.6, 7.4, 61.4], d: [9.6, 1.9, 52.6] }] },
      { naam: 'Blikken', p: [10.9, 3.15, 58.3], d: [10.05, 1.75, 51.6], via: [{ p: [12.3, 2.8, 56.9], d: [12.4, 1.6, 52] }] },
      { naam: 'Eendjes', p: [15, 3.2, 58.9], d: [15, 1.75, 52.1], via: [{ p: [17.6, 2.9, 56.9], d: [17.8, 1.6, 52] }] },
      { naam: 'Oliebollen', p: [20.3, 3.15, 58.6], d: [20.6, 1.75, 51.9], via: [{ p: [22.6, 4.6, 60.4], d: [23.2, 2.4, 51.2] }] },
      { naam: 'Reuzenrad', p: [24.4, 4.6, 60.2], d: [25.5, 2.9, 50.6], via: [{ p: [29.6, 7.6, 57], d: [33.6, 5, 47] }, { p: [38.6, 11.0, 48.6], d: [33.6, 4.6, 50] }] },
      { naam: 'Heuveltop', p: [36.6, 9.0, 40.4], d: [33.4, 4.9, 49.4], via: [{ p: [40.4, 11.2, 50.0], d: [33, 3.6, 53] }, { p: [37.6, 6.2, 60.8], d: [32.4, 2.4, 57.5] }] },
      { naam: 'Sleeheuvel', p: [31.1, 2.6, 65.3], d: [32, 3, 54] },
      { naam: 'Zweefmolen', p: [32.2, 3.4, 65.8], d: [26.4, 2.5, 62.9] },
      { naam: 'Suikerspin', p: [27.2, 2.4, 72.5], d: [27.2, 1.4, 67.4], via: [{ p: [27.6, 6.0, 74.6], d: [25, 1.6, 66] }, { p: [22.0, 6.6, 73.4], d: [20.4, 1.2, 64] }] },
      { naam: 'Kampvuur', p: [19.5, 5.6, 70.1], d: [19.5, 1.1, 62.9] },
      { naam: 'Sneeuwballen', p: [17.8, 5.0, 69.8], d: [10.2, 0.7, 64.2], via: [{ p: [10.6, 5.4, 73.4], d: [10.4, 0.8, 64.4] }, { p: [1.8, 5.2, 70.4], d: [8, 0.9, 64] }, { p: [-1, 5, 65.6], d: [1.4, 1.6, 55] }] }
    ],
    eekhoorns: () => elfdorp.buurt?.eekhoorns.E || [],
    elfHaltes: [ // over de weg: het elfendorp, met een eigen ronde. De camera zweeft boven de hoofden, de lantaarns en de daken, met vrij zicht op elk onderdeel
      { naam: 'Elfendorp', p: [3.4, 3.7, 59.8], d: [-6, 2.5, 59.4], via: [{ p: [0.4, 6.8, 60.8], d: [-9.4, 1.8, 57] }, { p: [-4.8, 7.4, 62.0], d: [-10.6, 1.8, 54] }] },
      { naam: 'Speelgoedwerkplaats', p: [-8.6, 3.8, 61.1], d: [-10.7, 2.3, 53], via: [{ p: [-13.4, 3.4, 58.2], d: [-14.6, 1.3, 52.4] }] },
      { naam: 'Rolband', p: [-17.7, 4.8, 56.5], d: [-17.8, .5, 49.6], via: [{ p: [-17.1, 5.2, 53.4], d: [-17.7, .7, 46.6] }] }, // de hele band: van het luik in de werkplaats tot bij de slee
      { naam: 'De slee laden', p: [-21.1, 3.0, 47.5], d: [-16.2, 1.0, 43.1], via: [{ p: [-20.4, 3.3, 43.6], d: [-16.0, 1.2, 41.0] }, { p: [-22.6, 6.6, 43.4], d: [-28, 2, 30] }, { p: [-24.2, 5.4, 32], d: [-31, 1.8, 25.4] }] },
      { naam: 'Treinhalte', p: [-26.4, 3.1, 21.7], d: [-31.9, 1.5, 24.9], via: [{ p: [-21.6, 6.8, 34], d: [-25, 2, 43] }, { p: [-17.4, 8.6, 48.2], d: [-23, 1.6, 58] }, { p: [-16.8, 7.6, 58], d: [-25, 1.3, 58.4] }] },
      { naam: 'Elfenhuisjes', p: [-23.9, 3.8, 63.2], d: [-24.15, 1.3, 55.4], via: [{ p: [-26, 6.2, 63.4], d: [-30.5, 1.2, 58.4] }, { p: [-29.4, 5, 61], d: [-33.2, 1.3, 56.6] }] },
      { naam: 'Verhaaltjes', p: [-30.7, 2.8, 57.7], d: [-33.1, 1.3, 54.8], via: [{ p: [-30, 4.2, 59.8], d: [-33.5, 1.2, 57] }] },
      { naam: 'Word een elf', p: [-27.3, 2.85, 60.75], d: [-33, 1.45, 59.1], dicht: .25, via: [{ p: [-29.8, 5, 61.2], d: [-33.4, 0.8, 63] }] },
      { naam: 'Konijntjes', p: [-29.1, 3.0, 62.6], d: [-33.1, .55, 66.6], via: [{ p: [-29.6, 6.6, 59.4], d: [-30.4, 1, 65.4] }, { p: [-24.8, 6.6, 58.4], d: [-23.8, 1.0, 64.4] }, { p: [-18.4, 5.6, 62.0], d: [-23.8, 1, 65] }] },
      { naam: 'Rendierwei', p: [-15.0, 4.9, 64.0], d: [-23.6, 1.9, 64.6], via: [{ p: [-9.4, 6.8, 63.8], d: [-7.6, 1.4, 69] }, { p: [-3.8, 5.6, 65.6], d: [-9.4, 1.5, 69.6] }] },
      { naam: 'Glijbaan', p: [-3.3, 2.9, 75.0], d: [-11.6, 1.35, 74.0], via: [{ p: [-4.2, 3.2, 72.6], d: [-10.4, 1.9, 72.2] }] },
      { naam: 'Elfenkoekjes', p: kp(0, 1.0, 9.3), d: kp(0, 1.95, 0), via: [{ p: [-3.6, 3.7, 65.9], d: [-11, 2.7, 60.6] }, { p: [-6.4, 4.3, 65.4], d: [-7.6, 2.4, 56.4] }] },
      { naam: 'Sneeuwman', p: [-9.0, 3.1, 64.2], d: [-5.0, 1.6, 63.8], via: [{ p: [-7.2, 5.6, 67.0], d: [-11, 2.0, 62.4] }] },
      { naam: 'Kerstboom', p: [-4, 5.4, 65.4], d: [-12.2, 3, 61.4], via: [{ p: [-0.6, 6.8, 68.4], d: [-11, 1.8, 60] }] }
    ],
    // de opnames voor de show, in de vorm van OPNAMES: [plaats, kijkpunt, hoek, plaats, kijkpunt, hoek]. Wanneer ze komen, staat in showklok.js
    shots: {
      kermis: { klaar: .12, breed: [[33.8, 7.4, 73.2], [22.6, 1.7, 52], 47, [34.2, 8.4, 73.8], [22.8, 1.3, 52], 47], smal: u => { // het rad boven, het lichtbord ernaast en de zweefmolen eronder: de hoek volgt het scherm, zodat het rad overal zo groot mogelijk is
        const e = rustig ? .5 : glad(0, 1, u) * .75 + u * .25, a = camera.aspect, half = meng(12.3, 12.6, glad(.46, .574, a)) * PI / 180; return [[meng(22.7, 22.6, e), meng(2.3, 1.9, e), 50.6], [meng(30.3, 29.8, e), meng(9.6, 10.6, e), meng(80, 80.8, e)], klem(2 * Math.atan(Math.tan(half) / a) * 180 / PI, 34, 54)]; }, midden: [30, 7.5, 76.3], meer: { glijd: 1, lamp: [28.6, 6, 62.5, 27] } },
      heuvel: { klaar: .11, breed: u => { const e = rustig ? .5 : glad(0, 1, u) * .6 + u * .4; return [[33.4, meng(1.5, 1.2, e), 50], [meng(30.7, 30.5, e), meng(7.4, 6.6, e), meng(67.6, 66.9, e)], klem(2 * Math.atan(1 / camera.aspect) * 180 / PI, 46, 58)]; }, smal: [[31.4, 6, 69.4], [32.6, 3.1, 53], 62, [31.4, 4.6, 67.8], [32.6, 2, 53], 62], meer: { lamp: [31.4, 6, 60, 28] } },
      elf: { klaar: .13, midden: [-9.3, 2.2, 63.3], breed: rij([-8.8, 4.1, 61.7], [-10.1, 2.3, 54], 50), smal: rij([-8.2, 4.6, 63.2], [-10.4, 2.3, 53.5], 80), meer: { glijd: 1, lamp: [-9.5, 5.2, 59.5, 30] } },
      sneeuw: { klaar: .1, midden: [16.85, 2.2, 68.2], breed: rij([17.4, 4.6, 68.4], [11.4, 1.7, 64.9], 50), smal: rij([17.4, 4.4, 69.4], [12.9, 2.3, 63.3], 64), meer: { glijd: 1, lamp: [11.5, 4.6, 67.5, 22] } },
      boom: { klaar: .13, midden: [-5, 4.6, 68], breed: u => { const e = rustig ? .5 : glad(0, 1, u) * .4 + u * .6, a = meng(1.3, 1.44, e); return [[-11.7, 3.1, 60.6], [-12.2 + sin(a) * 9.4, meng(5.2, 6, e), 61.2 + cos(a) * 9.4], 55]; }, smal: u => { const e = rustig ? .5 : glad(0, 1, u) * .4 + u * .6, a = meng(1.0, 1.17, e); return [[-12.2, 3.1, 61.6], [-12.2 + sin(a) * 9.1, meng(4.6, 5.6, e), 61.6 + cos(a) * 9.1], 70]; }, meer: { glijd: 1, lamp: [-8.4, 6, 65.6, 34] } }, // de elfen dansen rond hun kerstboom
      laad: { klaar: .13, midden: [-18.45, 2.2, 47.65], breed: rij([-24.4, 5.2, 48], [-15, .9, 41], 43), smal: rij([-24.6, 4.7, 46.3], [-13, 1.8, 40.7], 63), meer: { glijd: 1, lamp: [-18.6, 4.6, 47.4, 22] } },
      huisjes: { klaar: .13, midden: [-24.1, 2.2, 61.5], breed: rij([-24, 4.6, 62.3], [-23.9, 1.9, 54], 44), smal: rij([-22.8, 4.3, 61.7], [-22.5, 2.1, 54], 82), meer: { glijd: 1, lamp: [-23, 4.8, 59.6, 20] } },
      glij: { klaar: .13, midden: [-3.95, 2.2, 71.8], breed: rij([-3, 7.4, 74.4], [-11.8, 1.6, 74.8], 40), smal: rij([-1.6, 6.6, 74.2], [-11.6, 1.5, 74.5], 46), meer: { glijd: 1, lamp: [-7, 4.6, 72, 18] } },
      halte: { klaar: .13, midden: [-27.4, 2.4, 26.4], breed: rij([-26.6, 3.5, 27.4], [-32.4, 1.9, 23.0], 50), smal: rij([-26.8, 3.9, 28.1], [-32.4, 1.85, 23.1], 76), meer: { glijd: 1, lamp: [-27.6, 4.4, 25.0, 34] } },
      koek: { klaar: .13, midden: kp(0, 2.0, 9.4), breed: rij(kp(0, 1.25, 9.3), kp(0, 1.85, 0), 52), smal: rij(kp(0, 1.2, 10.4), kp(0, 2.35, 0), 78), meer: { glijd: 1, lamp: [...kp(0, 3.6, 4.6), 13] } },
      wei: { klaar: .13, midden: [-14.95, 2.2, 64.1], breed: rij([-15.4, 4.9, 64.2], [-24.1, 1.2, 64.6], 45), smal: rij([-12.2, 5.8, 62.9], [-22, 1.4, 63.4], 66), meer: { glijd: 1, lamp: [-19, 5, 63.5, 30] } },
      rad: { klaar: .14, breed: [[28.6, 3.4, 58.6], [24.6, 4.3, 50.6], 43, [29.4, 4, 60], [24.3, 4.6, 50.2], 42], smal: [[30, 4.3, 60.4], [25.5, 4.7, 50.4], 55, [30.6, 5, 61.3], [25.2, 4.9, 50], 54], meer: { glijd: 1, lamp: [28.4, 5.4, 56.4, 30] } } // het rad van dichtbij met het dorp erachter, voor de shows na Kerstmis
    },
    straal_: () => new THREE.Raycaster(),
standpunt(a) { const s = 1 - glad(.7, 1.5, a); return [new V3(meng(21.8, 21.5, s), meng(2, 1.2, s), meng(54, 55, s)), new V3(meng(17.5, 14.5, s), meng(11.5, 13, s), meng(86, 82, s))]; }, // liggend past alles naast elkaar, staand kijk je van wat verder
    // voor de reportage: het rad en de zweefmolen beginnen altijd in dezelfde stand, met dezelfde mensen erin
    film: { vaart(v) { R.traag = v; }, rad(m, hoek, traag = 1, extra = 0) { R.traag = traag; /* 1 = gewone vaart; extra = zoveel verder gedraaid */ R.bak.fill(null); [0, 1, 2, 4, 5].forEach((b_, i) => { R.bak[b_] = R.groepen[i]; }); R.wacht = [R.groepen[5]]; R.fase = 'draait'; radDraait(); R.stap = 5; const i = R.bak.findIndex(g => g?.includes(m)); R.h0 = -i * TAU / N_B + extra; const e = hoek / (R.stap / N_B * TAU); R.T = R.duur * (e * .86 + .07); zetRad(0); }, zweef(hoek) { Z.hoek = hoek; }, eend(t, na = .3) { const stap_ = TAU / N_E / W_E; let nr = Math.ceil(((t + na) * W_E - VIS[2].hoek) / (TAU / N_E)); while (((nr + 2) % 3 + 3) % 3) nr++; ES.schuif = (nr * (TAU / N_E) + VIS[2].hoek) / W_E - (t + na); void stap_; } /* de derde visser haalt vlak na het begin van het shot een eendje op */, blik(t, na = .75) { BS.t0 = t - (WORP[0] - na); BS.raak = -99; } /* de eerste worp valt kort na het begin van het shot */, afscheid(aan) { bordMeshes[3].visible = aan; } /* de tekst op de achterkant van de poort */ },
    groep, elfdorp, PL, R, SLEE, ZT, BS, SP, RP, LP, RIJ, volk, baan, helt, reis, wandelStand, trek, sleeTijd, zichtbaar: false, zetAan, TAFELS, PALEN, spar,
    // weg = de kermis moet plaatsmaken voor een verhaal. Terugkomen doet ze liefst als niemand kijkt
    zet(dt, t, weg) {
      if (weg === KG.aan) { if (weg) zetAan(false); else if ((terugT += dt) > 2.4 || !inBeeld()) zetAan(true); } if (KG.aan) terugT = 0; klokT = t; zetRad(dt); Z.hoek = (Z.hoek + dt * (rustig ? .3 : 1.13)) % (TAU * 60); schuld += dt; { const T = kshow.aan ? kshow.T : -1, waar = kshow.aan ? kshow.film && kshow.waar || tochtNu(kshow.A) : '', nuE = rustig ? T >= 22.5 && T < 38 && waar !== 'kermis' && !['heuvel', 'sneeuw'].includes(waar) ? 'elf' : '' : waar !== 'kermis' && waar !== 'heuvel' ? waar : '', nu = rustig ? ['kermis', 'heuvel', 'sneeuw'].includes(waar) ? 'kermis' : '' : waar === 'kermis' || waar === 'heuvel' ? waar : kshow.S?.rad && kshow.A >= 86.4 && T < 54.5 ? 'rad' : ''; if (nu !== regie) { regie = nu; regieT = t; if (nu) { const q = K.shots[nu][camera.aspect < 1 ? 'smal' : 'breed']; if (typeof q === 'function') regieCam.set(...(K.shots[nu].midden || q(.5, true)[1])); else regieCam.set(...q[0]).lerp(vA.set(...q[3]), .5); } teller = 0; wieNu = ''; schuld = max(schuld, .03); if (nu === 'kermis' || nu === 'rad') radDraait(); for (const S of SLEE) { S.hand.set(0, 0, 0); S.feest = nu === 'heuvel' ? t + 9 : 0; for (const m of S.leden) m.kr2 = undefined; } } if (waar === 'elf' && !rustig) { if (!lijnNu) { lijnNu = true; elfdorp.lijnOp(); } } else lijnNu = false; { const nS = nuE, vorm = camera.aspect < 1 ? 'smal' : 'breed'; elfdorp.feestje.opname(nS && nS + vorm, nS && K.shots[nS][vorm], nS); } if (nuE !== elfdorp.regie) { elfdorp.regie = nuE; if (nuE) elfdorp.cam.set(...K.shots[nuE].midden); if (nuE === 'sneeuw') elfdorp.startSalvo(t); teller = 0; wieNu = ''; schuld = max(schuld, .03); } k.uAvond.value = k.nacht() * .13; uKlaar.value = max(0, nu ? K.shots[nu].klaar * kshow.m : nuE ? K.shots[nuE].klaar * kshow.m : 0); /* 's avonds geven de slingers en de lantaarns de mensen een warme gloed */ bordMeshes[1].visible = nu !== 'heuvel' || !!kshow.film; }
      const ziet_ = KG.aan && inBeeld(), achter = kshow.S?.vol && kshow.aan && kshow.achter /* de camera kijkt weg van de kermis en het elfendorp */, zieK = KG.aan && !achter && (K.altijd || !!regie || elfdorp.regie === 'sneeuw' || ziet_ && BOLLEN.some(q => blikveld.intersectsSphere(q))), zieE = KG.aan && !achter && (K.altijd || !!elfdorp.regie || elfdorp.inBeeld()), zie = zieK || zieE, stand = (zieK ? 1 : 0) + (zieE ? 2 : 0); K.kermisZicht = zieK;
      if (stand !== K.stand) { K.stand = stand; K.zichtbaar = zie; for (const m of beweegt) m.visible = m === vlekken ? zie : zieK; for (const m of volkMeshes) m.visible = zie; elfdorp.zie(zieE); wieNu = ''; schuld = max(schuld, .03); teller = 0; } R.beeld++;
    },
    // hoeveel tijd er te verwerken valt, of 0 als deze beurt mag overgeslagen worden: wat ver weg is, beweegt om de paar beelden
    beurt(dt) { if (!K.zichtbaar) return 0; // licht en vlaggen elk beeld, ook als de rest een beurt overslaat: anders schokken ze zichtbaar
      const t = klokT, puls = kshow.aan ? kshow.m * (rustig ? .2 : .25 + .45 * max(0, cos(uSlag.value * TAU)) ** 2) : 0; /* de lampen kloppen mee op de tel */ Z.feest = (Z.feest || 0) + ((t < R.feest ? 1 : 0) - (Z.feest || 0)) * min(1, dt * 5); if (lampR) lampR.material.uniforms.uMaat.value = .15 * (regie ? .55 : 1) * (1 + (rustig ? 0 : Z.feest * (.45 + .3 * sin(t * 6))) + puls); Z.lamp.material.uniforms.uMaat.value = .15 * (regie ? .55 : 1) * (1 + puls); vastLicht.material.uniforms.uMaat.value = .14 * (regie ? .5 : 1) * (1 + puls * .6); elfLicht.material.uniforms.uMaat.value = .14 * (elfdorp.regie ? .5 : 1) * (1 + (kshow.aan ? kshow.m * (rustig ? .1 : .16 + .26 * (.5 + .5 * cos(uSlag.value * TAU))) : 0)); zetVlag(t); elfdorp.zetVlag(t);
      const a = min(...ALLES.map(q => camera.position.distanceTo(q.center) - q.radius)) + 10, ver3 = !!kshow.film && camera.position.y > 40, om = ver3 ? 3 /* van heel ver, in een film: om de drie beelden */ : kshow.S?.vol && kshow.aan ? 2 /* in de nieuwjaarsfilm staat de kermis enkel klein op de achtergrond */ : dt > .04 || regie || elfdorp.regie ? 1 : (a > 90 || kshow.aan && a > 40 ? 3 : a > 46 ? 2 : 1); if (teller++ % om) return 0; Z.groep.rotation.y = Z.hoek; Z.groep.updateMatrix(); const d = min(schuld, ver3 ? .16 : .1); schuld = 0; zetSleetjes(t); kiesVolk(); zetVorm(); elfdorp.beurt(t, d); kampvuur.beurt(t, d); elfdorp.buurt.haard.licht(uVuur); elfdorp.buurt.bakkerij.licht(uVuur); zetBlikken(t); zetEendjes(t); for (let i = 0; i < N_B; i++) { const [x, y] = bakPlek(i); bakjes.setMatrixAt(i, maakM(M1, x, y, RAD.z, 0, 0, rustig ? 0 : .025 * sin(t * 1.1 + i * 1.9))); } K.dt = d; return d; },
    houding(m, t) { m.vlekWeg = false; m.mondO = 0; if (m.actie && t - m.actie.t > 3) m.actie = null; const a = m.actie, f = HOUDING[m.taak] || kramer; m.actie = null; f(m, t, K.dt); juicht(m, t); m.actie = a; if (a && !(m.zit_ > .5) && !['visser', 'zweef', 'popmaker'].includes(m.taak)) { const w = demp(t - a.t, 0, .3, 2.2, 2.9) * (m.loopt_ ? .5 : 1); blik(m, camera.position.x, camera.position.y, camera.position.z, w, m.taak === 'rad' && m.zt > 0 || m.taak === 'bankzit' ? 0 : .5); if (!m.ding[0]) wuif(m, t, 0, w, .3); } },
    na(m) { const i = inZicht.indexOf(m); m.py = (m.grond ?? H.y) + (m.zt > .5 && m.taak === 'rad' || m.taak === 'zweef' || m.taak === 'bankzit' ? .9 : .95 * m.s); if (m.vlekWeg || m.randWeg || m.inWeg) { vlekken.setMatrixAt(i, NUL); return; } const x = H.x, z = H.z, op_ = m.taak === 'rad' && dekY(x, z) > hoogte(x, z) + .02 || m.taak === 'bediener', y = op_ ? m.grond : hoogte(x, z), hx = op_ ? 0 : (hoogte(x, z + .2) - hoogte(x, z - .2)) / .4, hz = op_ ? 0 : (hoogte(x + .2, z) - hoogte(x - .2, z)) / .4; vlekken.setMatrixAt(i, M1.compose(vA.set(x, y + .062, z), Q1.setFromUnitVectors(OP, vB.set(-hz, 1, -hx).normalize()), S1.setScalar(m.s * (1 - klem(H.y - m.grond, 0, .6) * .6)))); },
    rooster: (...a) => kampvuur.rooster(...a), nadien: vind => kampvuur.nadien(vind),
    klaar() { kampvuur.klaar(); for (const m of beweegt) m.instanceMatrix.needsUpdate = true; for (const m of volkMeshes) m.instanceMatrix.needsUpdate = true; elfdorp.klaar(); },
    zegt(m) { if (m.taak.startsWith('ed')) return elfdorp.zin(m); if (m.taak === 'slee') return SLEE[m.slee].v > .3 ? ['joehoe', 'vasthouden'] : ['straks', 'rondje', 'vasthouden']; if (m.taak === 'kijker') return m.tel ? ['oma', 'vasthouden'] : ['vasthouden', 'straks', 'boom']; return ZINNEN[m.taak] || []; }
  };
  return K;
}
