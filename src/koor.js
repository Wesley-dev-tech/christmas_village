// Het kerstkoor op de markt, naast het pad naar de kerkdeur: acht zangers met een liedboek en een lantaarn, een dirigente, vier muzikanten en drie luisteraars.
// main.js geeft zijn bouwstenen door (k) en laat iedereen via teken() op zijn benen staan; dit bestand maakt de gezichten, handen en instrumenten, en regelt het zingen en spelen.
// Alles volgt de muziek die op dat moment echt klinkt (k.bron): het wiegen valt op de sterke tel, strijkstok, balg, ventielen en hamertjes volgen de noten van dat lied.
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { maakMonden, volgMond, PRAAT, DICHT, KLANK } from './mond.js';
import { maakBreisel, maakSjaal, EIND, MID, NS } from './sjaal.js';
import * as KLANKEN from './koorklank.js';

const { sin, cos, PI, hypot, abs, min, max, floor, sqrt, atan2, exp, sign } = Math, TAU = PI * 2, HP = PI / 2;
const klem = (x, a, b) => min(b, max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, g1 = (v, s) => exp(-(v * v) / (s * s));

/* ---------- Plaats ---------- */
// x = opzij, z = naar de boom toe, gezien vanaf het midden van het verhoog. TREE = hoogte van de twee treden
export const KOORPLEK = { h: -155 * PI / 180, R: 9.15 }, TREDE = [0, .2, .42];
const KX = sin(KOORPLEK.h) * KOORPLEK.R, KZ = cos(KOORPLEK.h) * KOORPLEK.R, KRY = KOORPLEK.h + PI, KC = cos(KRY), KN = sin(KRY), wereld = (x, z) => [KX + x * KC + z * KN, KZ - x * KN + z * KC];

/* ---------- Wie er zingt en speelt ---------- */
// gezicht: neus, wang, kaak, oud, baard, snor, oog, bril ... zie hoofd(). kap: kort, bob, lang, knot, vlecht, krans
const V = (naam, taak, x, z, trede, ry, s, o) => ({ naam, taak, lx: x, lz: z, trede, lry: ry, s, ...o });
export const KOORVOLK = [
  // achterste rij
  V('Bas', 'zingt', -.93, -.62, 2, .1, 1.03, { hoed: 'muts', wol2: '#2f5a49', jas: '#2f3e58', want: '#6b4a32', das: ['#8f2430', '#efe6d6'], gez: { man: 1, huid: '#edb996', oud: .8, neus: 1.25, baard: '#d9d5cd', snor: '#dcd8d0', wenk: '#c9c4bb', oog: '#5d86a0' }, haar: '#cfcac2', kap: 'kort' }),
  V('Alt', 'zingt', -.31, -.64, 2, .03, .95, { vrouw: 1, romp: 'mantel', hoed: 'oor', wol2: '#f3ece0', jas: '#7a2438', want: '#f0e8da', das: ['#e9ddc6', '#b3202f'], gez: { huid: '#f6cfb4', oud: .3, oog: '#6b8a4a', wang: 1.1 }, haar: '#8c3f22', kap: 'bob' }),
  V('Tenor', 'zingt', .31, -.63, 2, -.03, 1.01, { hoed: 'muts', wol2: '#c8892e', jas: '#4c5a3a', want: '#3a2a22', das: ['#c8892e', '#5a2f1c'], gez: { man: 1, huid: '#8a5636', neus: 1.15, breed: 1.03, stoppel: '#2a1a12', baard: '#1d1310', kort: 1, snor: '#1d1310', wenk: '#1a100c', oog: '#3a2416', lip: '#8a5044' }, haar: '#17110f', kap: 'kort' }),
  V('Oma', 'zingt', .93, -.62, 2, -.1, .9, { vrouw: 1, romp: 'mantel', hoed: 'baret', wol2: '#5b4a86', jas: '#5d4a78', want: '#e8dfd0', das: ['#d98a9a', '#f7efe4'], gez: { huid: '#f5cdb4', oud: 1, oog: '#5f86a0', bril: '#c99a3c', wang: 1.15, wenk: '#b9b2aa' }, haar: '#e6e3de', kap: 'krans' }),
  // voorste rij
  V('Sopraan', 'zingt', -.9, .12, 1, .12, .94, { vrouw: 1, hoed: 'baret', wol2: '#b81f30', jas: '#24605a', want: '#f4efe6', das: ['#b81f30', '#f6ece0'], gez: { huid: '#fbdac5', oog: '#4a86ad', wenk: '#8a6236' }, haar: '#c4995c', kap: 'lang' }),
  V('Meisje', 'zingt', -.3, .16, 1, .04, .69, { vrouw: 1, kind: 1, hoed: 'oor', wol2: '#d8455a', jas: '#c9404f', want: '#f4efe6', das: ['#f0e4cf', '#1f6b46'], gez: { kind: 1, huid: '#fbd6bf', oog: '#5b7d4e', wenk: '#9a6a35' }, haar: '#c98f45', kap: 'vlecht' }),
  V('Jongen', 'zingt', .3, .16, 1, -.04, .66, { kind: 1, hoed: 'kerstmuts', jas: '#2f62a0', want: '#b81f30', das: ['#1f6b46', '#f6ece0'], gez: { kind: 1, huid: '#f0c39f', oog: '#5a3a22', wenk: '#5a3a22', sproet: 1 }, haar: '#6b4020', kap: 'kort' }),
  V('Bariton', 'zingt', .9, .12, 1, -.12, 1.0, { hoed: 'baret', wol2: '#4a4f58', jas: '#6a4630', want: '#2a2220', das: ['#27496d', '#d8cdb8'], gez: { man: 1, huid: '#f0c1a0', oud: .45, neus: 1.1, snor: '#7a4a28', wenk: '#6b4326', oog: '#6b8a9a' }, haar: '#7a4d2a', kap: 'kort' }),
  // muzikanten
  V('Violiste', 'viool', -1.27, .92, 0, .4, .95, { vrouw: 1, romp: 'mantel', hoed: null, jas: '#1f4a3a', want: null, das: null, gez: { huid: '#e9b592', oog: '#4a2f1d', wenk: '#2a1b14' }, haar: '#33211a', kap: 'knot' }),
  V('Trompettist', 'trompet', -2.02, -.25, 0, .46, 1.0, { hoed: 'kerstmuts', jas: '#8f2430', want: null, das: ['#f0e6d6', '#2f5d46'], gez: { man: 1, huid: '#f6cbb0', neus: 1.05, stoppel: '#b0602c', wenk: '#a5562a', oog: '#5b8a8a', wang: 1.2 }, haar: '#b5602c', kap: 'kort' }),
  V('Accordeonist', 'accordeon', 2.05, -.3, 0, -.42, .99, { hoed: 'baret', wol2: '#2b2f38', jas: '#3b4a34', want: null, das: ['#a8692a', '#e8dcc4'], gez: { man: 1, huid: '#eeb593', oud: 1, neus: 1.35, snor: '#eceae5', wenk: '#d6d2ca', oog: '#5f86a0', wang: 1.25 }, haar: '#dedad3', kap: 'kort' }),
  V('Klokkenspeelster', 'klokken', 1.3, .86, 0, -.38, .92, { vrouw: 1, hoed: 'muts', wol2: '#e6ded0', jas: '#a8692a', want: '#f0e8da', das: ['#27496d', '#f2efe8'], gez: { huid: '#efc6a0', oog: '#2a1a12', wenk: '#1a1412', smal: 1 }, haar: '#17131a', kap: 'bob' }),
  V('Dirigente', 'dirigent', -.52, 1.72, 0, 2.5, .95, { vrouw: 1, romp: 'mantel', hoed: null, jas: '#27243a', want: null, das: ['#b3202f', '#d9a63c'], gez: { huid: '#f1c4a4', oud: .55, oog: '#5a6a4a', wenk: '#6e5a4a', bril: '#3a3238' }, haar: '#8d7a6b', kap: 'bob' }),
  // luisteraars, opzij zodat niemand in de weg staat
  V('Luisteraar', 'luistert', -2.3, 1.95, 0, 2.27, 1.02, { hoed: 'muts', wol2: '#8f2430', jas: '#4f5a63', want: '#2a2220', das: ['#4f6a86', '#e8dcc4'], gez: { man: 1, huid: '#f0c0a0', stoppel: '#5a3a24', wenk: '#4a2f1d', oog: '#5a7a9a' }, haar: '#4a2f1d', kap: 'kort' }),
  V('Luisteraarster', 'luistert', -2.72, 1.42, 0, 2.02, .94, { vrouw: 1, romp: 'mantel', hoed: 'kerstmuts', jas: '#2f6f73', want: '#b81f30', das: ['#f0e6d6', '#c9404f'], gez: { huid: '#f3c7ab', oog: '#6b4a2a', wenk: '#6b4326' }, haar: '#7a4d2a', kap: 'lang' }),
  V('Kleintje', 'luistert', -1.82, 2.35, 0, 2.55, .6, { vrouw: 1, kind: 1, hoed: 'oor', wol2: '#f4efe6', jas: '#8a4b9a', want: '#e0a63c', das: ['#e0a63c', '#f6ece0'], gez: { kind: 1, huid: '#f8cfb6', oog: '#4a86ad', wenk: '#7a5230' }, haar: '#8c5a30', kap: 'vlecht' })
].map(o => { const [x, z] = wereld(o.lx, o.lz); return { broek: { Bas: '#2b3046', Tenor: '#35302c', Bariton: '#3a3a3f', Trompettist: '#26324a' }[o.naam] || ['#2b3046', '#3a3a3f', '#4a3c30', '#26324a'][o.naam.length % 4], schoen: ['#2a2220', '#4a3021', '#1d1d22'][o.naam.length % 3], romp: 'jas', vrouw: 0, kind: 0, x, z, ry: KRY + o.lry, ...o, mutskleur: '#b8182b', wol: '#fff', sjaal: false, streep: false, lampjes: false, broche: false, tooi: null, dame: true, kapsel: 'eigen', ding: [null, null], vloer: TREDE[o.trede] }; });

/* ---------- Welk lied klinkt er, en waar zitten we erin? ---------- */
// tel = duur van een tel, maat = tellen per maat, inzet = eerste sterke tel, noten = [begin, duur, midi]
const GEWOON = { jingle: { tel: .5, maat: 4, inzet: .06 }, wish: { tel: .46, maat: 3, inzet: .06 }, dennenboom: { tel: .5, maat: 3, inzet: .06 }, stille: { tel: .52, maat: 3, inzet: .06 }, draai: { tel: .28, maat: 3, inzet: 0 }, dans: { tel: 60 / 132, maat: 2, inzet: 0 }, show: { tel: .5, maat: 4, inzet: 12 } };
const KLINKERS = 'eoaieuaoeaioeuai', MIDI0 = [67, 69, 71, 72, 71, 69, 67, 64], boekje = {};
export function liedVan(id) { // alles wat we van een lied weten, een keer uitgerekend
  if (boekje[id]) return boekje[id]; const L0 = KLANKEN.LIED || {}, bron = id === 'koor' ? KLANKEN.KOOR : id === 'kerknacht' ? KLANKEN.KERKNACHT : L0[id] || (id.startsWith('show') ? L0.show : null), basis = GEWOON[id.startsWith('show') ? 'show' : id] || { tel: .5, maat: 4, inzet: 0 }, L = { id, ...basis, duur: 60, ...bron };
  // stukken met een eigen tempo; fase telt halve wiegbewegingen: per maat van 3 (of halve maat van 4 en 6) een keer naar de andere kant
  const per = m => m === 3 || m === 6 ? 3 : m === 9 || m === 12 ? 3 : 2; let f = 0; const D = L.delen?.length ? L.delen.map(d => ({ tel: L.tel, maat: L.maat, ...d })) : [{ van: L.inzet || 0, tot: L.duur, tel: L.tel, maat: L.maat }]; D.sort((a, b) => a.van - b.van);
  L.stuk = D.map((d, i) => { const s = { van: i ? d.van : -1e9, een: d.een ?? d.van, zang: d.zang, tel: d.tel, maat: d.maat, stap: d.tel * per(d.maat), f, maatF: d.maat / per(d.maat) }, tot = D[i + 1]?.van ?? d.tot; const n = max(1, Math.round((tot - s.een) / s.stap / s.maatF)) * s.maatF; f += n; return s; });
  L.deelOp = t => { let i = L.stuk.length - 1; while (i && L.stuk[i].van > t + 1e-6) i--; return L.stuk[i]; };
  L.wieg = t => { const s = L.deelOp(t); return s.f + (t - s.een) / s.stap; }; // geheel getal = sterke tel
  L.telOp = t => { const s = L.deelOp(t), n = (t - s.een) / s.tel; return [((n % s.maat) + s.maat) % s.maat, s.maat, s.tel]; };
  let N = (L.noten || []).map(n => Array.isArray(n) ? n : [n.t, n.duur, n.midi]).filter(n => n[2] > 0).sort((a, b) => a[0] - b[0]);
  if (!N.length) { L.verzonnen = true; const s = L.stuk[0]; for (let t = s.een, i = 0; t < min(L.duur, 90); t += s.tel, i++) if (i % 8 !== 7) N.push([t, s.tel * (i % 8 === 6 ? 1.8 : .92), MIDI0[i % 8]]); }
  L.gezongen = L.verzonnen || L.mond?.length > 0; L.noten = N; const b = N.map(n => n[0]); L.nootOp = t => { let a = 0, e = b.length; while (a < e) { const m = (a + e) >> 1; b[m] <= t ? a = m + 1 : e = m; } return a - 1; }; // laatste noot die al begonnen is
  // strijkstok: elke noot een streek de andere kant op, lange noten over meer stok. stok[i] = plek op de stok aan het einde van noot i
  L.stok = N.map(([, d], i) => .29 + (i % 2 ? -1 : 1) * min(.19, .045 + .16 * d));
  // balg: per frase open en weer dicht. Een nieuwe frase begint na een rust of een lange noot, en duurt minstens anderhalve seconde
  L.balg = [N[0]?.[0] ?? 0]; for (let i = 1; i < N.length; i++) { const v = L.balg.at(-1), rust = N[i][0] - N[i - 1][0] - N[i - 1][1], lang = N[i - 1][1] > 1.6 * L.stuk[0].tel; if (N[i][0] - v > 1.5 && (rust > .16 || lang) || N[i][0] - v > 4.2) L.balg.push(N[i][0]); } L.balg.push(L.duur + 4);
  // hamertjes: om beurten links en rechts
  L.slag = [[], []]; N.forEach((n, i) => L.slag[i % 2].push(n)); L.laag = min(...N.map(n => n[2])); L.hoog = max(...N.map(n => n[2]), L.laag + 5);
  // adem: vlak voor een frase begint na stilte
  L.mondOp = (t, uit) => { // [hoe ver open 0-1, klankvorm]; uit het bestand als dat er is, en anders op de noten
    if (L.mond?.length && L.klank?.length) { const p = klem(t * 15 - .5, 0, L.mond.length - 1), i = floor(p), u = p - i, o = meng(+L.mond[i] || 0, +(L.mond[i + 1] ?? 0) || 0, u) / 9, A = KLANK[L.klank[min(i, L.klank.length - 1)]] || KLANK.m, B = KLANK[L.klank[min(i + 1, L.klank.length - 1)]] || KLANK.m; for (let q = 0; q < 3; q++) uit[q + 1] = meng(A[q], B[q], glad(.2, .8, u)); const straks = +L.mond[min(L.mond.length - 1, floor((t + .3) * 15))] || 0; uit[4] = o < .06 && straks > 2 && t >= 0 ? 1 : 0; uit[0] = t < 0 || t > L.duur ? 0 : o; return uit; }
    const i = L.nootOp(t), n = N[i], A = KLANK[KLINKERS[(i * 5 + 3) % 16]] || KLANK.a; uit[0] = uit[4] = 0; uit[1] = A[0]; uit[2] = A[1]; uit[3] = A[2]; const v = N[i + 1]; if (v && v[0] - t < .3 && (!n || v[0] - n[0] - n[1] > .3)) uit[4] = 1; if (!n || t > n[0] + n[1] + .02) return uit;
    const q = t - n[0], e = n[0] + n[1] - t; uit[0] = (.62 + .3 * min(1, n[1])) * glad(-.01, .09, q) * glad(-.02, .08, e); return uit; };
  return boekje[id] = L;
}

/* ---------- Bouwen: alles van iedereen in een vorm, elk punt weet bij welk bot het hoort ---------- */
// Botten: 0 romp, 1 hoofd, 2-3 bovenarm, 4-5 onderarm, 6-7 hand, 8-9 dij, 10-11 scheen, 12-13 voet, 14 oogleden, 15 ogen, 16-21 wat iemand vasthoudt
const NB = 22, BOTVAN = { opRomp: 0, opKop: 1, opArm: 2, opPols: 4, opHand: 6, opDij: 8, opScheen: 10, opVoet: 12 }, LID = 14, OOG = 15, D0 = 16;

export function maakKoor(k) {
  const { THREE, V3, Bouw, scene, camera, H, popMat, volk, delen, rustig } = k, M4 = THREE.Matrix4, kA = new THREE.Color(), kB = new THREE.Color(), N = volk.length;
  const groep = new THREE.Group(); scene.add(groep);

  /* ---- bouwdoos met vlakken en buizen, per punt een kleur en een bot ---- */
  let DET = 1; const fijn = (n, laag) => DET === 1 ? n : max(laag, Math.round(n * DET)); // DET < 1: een lichte versie voor van ver
  const stof = [], licht = []; // stukken voor de gewone en voor de lichtende laag
  function erbij(g, wie, bot, laag = stof, M, kaak) { // g heeft position, normal, color
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n); if (!g.index) g = mergeVertices(g, 1e-5); if (M) g.applyMatrix4(M); const n = g.attributes.position.count, a = new Float32Array(n * 3), P = g.attributes.position; for (let i = 0; i < n; i++) { a[i * 3] = bot; a[i * 3 + 1] = wie; if (kaak) a[i * 3 + 2] = kaak(P.getX(i), P.getY(i), P.getZ(i)); } g.setAttribute('aBot', new THREE.BufferAttribute(a, 3)); laag.push(g);
  }
  class Doos { // verzamelt stukken voor een bot
    constructor() { this.b = new Bouw(); this.eigen = []; }
    vlak(f, nu, nv, kleur, sluit = false, om = false) { nu = nu > 6 ? fijn(nu, 5) : nu; nv = nv > 6 ? fijn(nv, 4) : nv;
      const pos = [], kl = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); pos.push(p[0], p[1], p[2]); const c = typeof kleur === 'function' ? kleur(u, v, p) : kA.set(kleur); kl.push(c.r, c.g, c.b); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; om ? ix.push(a, c, a + 1, a + 1, c, c + 1) : ix.push(a, a + 1, c, a + 1, c + 1, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3)); g.setIndex(ix); g.computeVertexNormals();
      if (sluit) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), c = a + nu, x = n.getX(a) + n.getX(c), y = n.getY(a) + n.getY(c), z = n.getZ(a) + n.getZ(c), l = 1 / (hypot(x, y, z) || 1); n.setXYZ(a, x * l, y * l, z * l); n.setXYZ(c, x * l, y * l, z * l); } } this.eigen.push(g); return this;
    }
    slang(punten, dik, kleur, { n = 10, m = 6, groef = 0, plat = 1, draai = 2, donker = .75, dicht = false } = {}) { n = fijn(n, 3); if (DET < 1) m = 4;
      const c = new THREE.CatmullRomCurve3(punten.map(q => new V3(...q)), dicht), fr = c.computeFrenetFrames(n, dicht), q = new V3(), o = new V3();
      this.vlak((v, u) => { const i = Math.round(u * n), h = v * TAU; c.getPointAt(dicht && u === 1 ? 0 : u, o); let r = typeof dik === 'function' ? dik(u) : dik; r *= 1 + groef * cos(h * 4 + u * draai); q.copy(fr.normals[i]).multiplyScalar(cos(h) * r).addScaledVector(fr.binormals[i], sin(h) * r * plat).add(o); return [q.x, q.y, q.z]; }, m, n, v => kA.set(kleur).multiplyScalar(groef ? meng(donker, 1, .5 + .5 * cos(v * TAU * 4)) : 1), true); return this;
    }
    geo(g, kleur, x = 0, y = 0, z = 0, r = {}) { this.b.geo(g, kleur, x, y, z, r); return this; }
    bol(r, x, y, z, kleur, schaal, n = 10, m = 7) { n = fijn(n, 5); m = fijn(m, 4); this.b.geo(new THREE.SphereGeometry(r, n, m), kleur, x, y, z, schaal ? { schaal } : {}); return this; }
    doos(w, h, d, x, y, z, kleur, r) { this.b.geo(new THREE.BoxGeometry(w, h, d), kleur, x, y, z, r); return this; }
    buis(a, b, r, kleur, r2 = r, seg = 7) { const A = new V3(...a), d = new V3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, seg); g.applyMatrix4(new M4().compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1))); this.b.geo(g, kleur); return this; }
    klaar(wie, bot, laag, M, kaak) { for (const g of [...this.b.vast, ...this.eigen]) erbij(g, wie, bot, laag, M, kaak); }
  }

  /* ---- gezichten: een glad oppervlak met neus, oogkassen, wangen, lippen en kin; zelfde bouw als de dames in de verhalen, met eigen trekken ---- */
  const MY = .175, spits = (r0, piek = .3, eind = .15) => u => r0 * (u < piek ? .45 + .55 * sin(u / piek * HP) : 1 - (1 - eind) * ((u - piek) / (1 - piek)) ** 1.5);
  function trekken(G) { // geeft het punt op het gezicht voor hoek a en hoogte e
    const man = G.man || 0, ki = G.kind || 0, br = (G.breed || 1) * (man ? 1.045 : ki ? 1.03 : 1), nz = (G.neus || 1) * (man ? 1.15 : ki ? .78 : 1), wg = (G.wang || 1) * (ki ? 1.35 : 1), kaak = man ? .19 : ki ? .22 : .27, kin = man ? 1.25 : ki ? .8 : 1, oogD = G.smal ? .7 : 1;
    return (a, e, op = 0) => { const ce = cos(e), voor = glad(-.1, .5, cos(a)); let x = .094 * br * ce * sin(a), y = .131 * sin(e), z = (cos(a) > 0 ? .111 : .116) * ce * cos(a); if (y < -.02) { const q = (-.02 - y) / .115; x *= 1 - kaak * q ** 1.15; if (cos(a) < 0) z *= 1 - .3 * q; }
      const X = abs(x); let d = g1(x, .0105 * sqrt(nz)) * (.004 * g1(y + .002, .04) + .0075 * nz * g1(y + .012, .02) + .0155 * nz * g1(y + .029, .0125)) + .0045 * nz * g1(X - .0095 * nz, .006) * g1(y + .0335, .007);
      d -= .0105 * oogD * g1(X - .04, .019) * g1(y - .009, .0145); d += .0075 * wg * g1(X - .052, .023) * g1(y + .03, .022); d += .0058 * g1(x, .024) * g1(y + .064, .0052) + .0068 * g1(x, .02) * g1(y + .0745, .0062) - .0028 * g1(x, .026) * g1(y + .0688, .0022); d += .0095 * kin * g1(x, .02 * (man ? 1.35 : 1)) * g1(y + .108, .017); d -= .0035 * g1(y + .088, .008) * g1(x, .024); if (man) d += .0035 * g1(y - .034, .009) * g1(x, .06);
      const l = op ? op / (hypot(x, y, z) || 1) : 0; return [x * (1 + l), MY + y * (1 + l), z * (1 + l) + d * voor]; };
  }
  const zoekOp = (F, x, y) => { let e = Math.asin(klem((y - MY) / .131, -1, 1)), a0 = 0, a1 = 1.45; for (let i = 0; i < 22; i++) { const a = (a0 + a1) / 2; F(a, e)[0] < x ? a0 = a : a1 = a; } return F(a0, e); };
  function hoofd(m, wie) {
    const G = m.gez, F = trekken(G), man = G.man, ki = G.kind, oud = G.oud || 0, D = new Doos(), huid = G.huid, donkerH = '#' + kA.set(huid).multiplyScalar(.86).getHexString(), lidK = '#' + kA.set(huid).lerp(kB.set('#c9705a'), .16).getHexString(), H0 = m.haar, H9 = '#' + kA.set(H0).multiplyScalar(oud > .7 || G.man && /^#[c-e]/.test(H0) ? .7 : .5).getHexString(), HL = '#' + kA.set(H0).lerp(kB.set('#fff2dc'), .28).getHexString();
    const rood = kB.clone();
    D.vlak((u, v) => { const s = u * 2 - 1, a = PI * (.35 * s + .65 * s ** 3), q = v * 2 - 1; return F(a, q * HP * (.5 + .5 * q * q)); }, 38, 42, (u, v, p) => { const X = abs(p[0]), y = p[1] - MY, vz = p[2] > .03 ? 1 : 0; kA.set(huid); rood.copy(kA).lerp(kB.set('#e0503f'), .46 * glad(.12, .5, kA.g)); kA.lerp(rood, vz * (.75 * g1(X - .054, .022) * g1(y + .031, .019) + (man || ki ? .5 : .32) * g1(p[0], .013) * g1(y + .03, .012)));
      if (G.stoppel) kA.lerp(kB.set(G.stoppel), vz * .3 * glad(-.045, -.075, y + X * -.35) * (1 - .8 * g1(p[0], .02) * g1(y + .069, .01))); if (G.sproet && vz) kA.multiplyScalar(1 - .16 * max(0, sin(p[0] * 700) * sin(y * 640 + p[0] * 90)) ** 3 * g1(X - .04, .025) * g1(y + .022, .014)); kA.lerp(kB.set(H9), glad(.082, .09, y + X * .3)); return kA; });
    D.b.cil(man ? .05 : .041, man ? .06 : .052, .15, 0, -.06, -.006, donkerH, 14);
    for (const q of [-1, 1]) {
      const ex = q * .0395, ey = MY + .0075, ez = .0815, R = ki ? .0212 : man ? .0185 : .0194, OD = new Doos(), LD = new Doos(), sm = G.smal ? .86 : 1;
      D.bol(R, ex, ey, ez, '#f8f5f0', [1, 1, 1], 12, 8);
      OD.bol(R * .64, ex - q * .0008, ey, ez + R * .625, G.oog, [1, 1, .66], 12, 8); OD.bol(R * .36, ex - q * .0008, ey, ez + R * .87, '#10131a', [1, 1, .62], 9, 6); OD.bol(.0027, ex + .0042, ey + .0052, ez + R * 1.03, '#ffffff', null, 6, 5); OD.klaar(wie, OOG);
      LD.geo(new THREE.SphereGeometry(R + .0014, 14, 6, 0, TAU, 0, G.smal ? 1.16 : oud > .7 ? 1.12 : 1.0), lidK, ex, ey + .0004, ez, { rx: .3 }); const W = [[-.0165, .0035, .0098], [-.009, .0112, .0174], [.001, .0133, .018], [.012, .0105, .0145], [.0195, .0078, .0062]].map(([x, y, z]) => [ex + q * x, ey + y * sm, ez + z]);
      const wimper = !man && m.vrouw; LD.slang(W, u => (wimper ? .0016 : .0009) * sin(PI * klem(u * .85 + .14, 0, 1)) + .0003, wimper ? '#2f1d15' : donkerH, { n: 10, m: 4 }); if (wimper) for (const [i, l] of [[2, .0055], [3, .0075]]) LD.slang([W[i], [W[i][0] + q * l * .45, W[i][1] + l * .7, W[i][2] + l * .35]], u => .0011 * (1 - u) + .0002, '#2f1d15', { n: 3, m: 4 }); LD.klaar(wie, LID);
      D.geo(new THREE.SphereGeometry(R + .001, 14, 5, 0, TAU, 0, .72), lidK, ex, ey, ez, { rx: PI - .32 });
      const wb = [[.0185, .0375], [.038, man ? .043 : .0455], [.061, man ? .0365 : .0385]].map(([x, y]) => { const p = zoekOp(F, x, MY + y); return [q * p[0], p[1], p[2] + .001]; }); D.slang(wb, spits(man ? (oud > .7 ? .0066 : .0052) : ki ? .0026 : .0031), G.wenk || H9, { n: 10, m: 5, plat: .6, groef: man ? .14 : 0 });
      D.bol(.021 * (man ? 1.15 : 1), q * .0935 * (man ? 1.04 : 1), MY - .012, -.004, lidK, [.4, 1.1, .7], 9, 7); if (!man && !ki) D.bol(.005, q * .0985, MY - .038, .002, '#f0d48c', null, 7, 5);
      if (G.bril) { D.geo(new THREE.TorusGeometry(.0265, .0019, 5, 22), G.bril, q * .0405, MY + .0055, .1165, { ry: q * .16 }); D.slang([[q * .0665, MY + .009, .1115], [q * .092, MY + .008, .06], [q * .1, MY + .004, 0]], .0016, G.bril, { n: 5, m: 4 }); }
      if (oud > .25) { const rk = '#' + kA.set(huid).multiplyScalar(.8).getHexString(); for (const [x0, y0, x1, y1] of [[.062, .012, .073, .017], [.063, .004, .074, .003]]) { const a = zoekOp(F, x0, MY + y0), b = zoekOp(F, x1, MY + y1); D.slang([[q * a[0], a[1], a[2] + .0003], [q * b[0], b[1], b[2] + .0003]], .0005 + .0005 * oud, rk, { n: 3, m: 4 }); }
        const L = [[.024, -.037], [.034, -.052], [.037, -.068]].map(([x, y]) => zoekOp(F, x, MY + y)).map(p => [q * p[0], p[1], p[2] + .0003]); D.slang(L, u => (.0005 + .0009 * oud) * sin(u * PI) + .0002, rk, { n: 7, m: 4 }); }
      if (G.snor) { const P = [[.003, -.0475], [.017, -.051], [.031, -.06], [.04, -.069]].map(([x, y]) => zoekOp(F, x, MY + y)).map(p => [q * p[0], p[1], p[2] + .0035]); D.slang(P, spits(G.kort ? .0048 : .0088, .3, .12), G.snor, { n: 12, m: 7, groef: .12, plat: .75 }); }
    }
    if (G.bril) D.slang([[-.0145, MY + .008, .119], [0, MY + .0125, .122], [.0145, MY + .008, .119]], .0016, G.bril, { n: 5, m: 4 });
    if (G.baard) { // langs de kaak, onder de mond door: de mond blijft vrij
      const dik = G.kort ? .006 : .019, lang = G.kort ? 0 : .03; D.vlak((u, v) => { const s = u * 2 - 1, a = s * 1.62, boven = meng(-.082, -.005, glad(.28, .85, abs(s))), y0 = boven + (-.133 - boven) * v, e = Math.asin(klem(y0 / .131, -.985, 1)), bol = sin(PI * klem(v * .94 + .05, 0, 1)) ** .5 * (1 - .75 * glad(.72, 1, abs(s))), p = F(a, e, (dik * (1 + .12 * sin(a * 23 + v * 5))) * bol + .0004), c = max(0, cos(a)) ** 1.5; return [p[0], p[1] - lang * glad(.35, 1, v) * c, p[2] + lang * .35 * glad(.4, .8, v) * c * (1 - glad(.8, 1, v))]; }, 30, 9, (u, v) => kA.set(G.baard).multiplyScalar(.74 + .26 * (.5 + .5 * sin(u * 118 + 2 * sin(v * 7)))), false, true);
    }
    D.klaar(wie, 1, stof, null, (x, y, z) => glad(-.066, -.1, y - MY) * glad(.0, .05, z)); { const HD_ = new Doos(); haar(HD_, m, H0, H9, HL); HD_.klaar(wie, 1); } // de kin zakt mee als de mond opengaat
    const my = MY - .0688, mz = zoekOp(F, .0001, my), W = (man ? .0255 : ki ? .0195 : .023) * (G.breed || 1), zW = zoekOp(F, W, my); // de mond ligt op de ronding van dit gezicht
    m.mondSpec = { x: 0, y: my + .0003, z: mz[2] + .0042, W, H: man ? .031 : ki ? .026 : .03, bocht: max(8, (mz[2] - zW[2]) / (W * W) * .92), dik: man ? .0027 : oud > .7 ? .0028 : ki ? .0027 : .0034, lip: G.lip || '#' + kA.set(huid).lerp(kB.set(man ? '#a8524a' : '#c04a52'), man ? .4 : ki ? .42 : .62).getHexString(), onder: G.lip || '#' + kA.set(huid).lerp(kB.set(man ? '#b8625a' : '#cc5c62'), man ? .36 : ki ? .38 : .58).getHexString() };
  }
  /* ---- haar: een kap van strengen vanaf de kruin tot de haarlijn, en wat langer is valt daarna naar beneden ---- */
  function haar(D, m, H0, H9, HL) {
    const st = m.kap, man = m.gez.man, vol = { kort: man ? 1.055 : 1.07, bob: 1.1, lang: 1.09, knot: 1.06, vlecht: 1.065, krans: 1.09 }[st], K = { kort: [.6, .52, .2, -.32, -.72], bob: [.5, .34, .04, -.1, -.5], lang: [.62, .42, .05, -.1, -.5], knot: [.66, .52, .12, .0, -.8], vlecht: [.42, .34, .06, .0, -.82], krans: [.6, .45, .08, -.1, -.75] }[st], AP = [0, .8, 1.2, 1.7, PI], rand = a => { a = abs(a); let i = 0; while (i < 3 && a > AP[i + 1]) i++; return meng(K[i], K[i + 1], glad(0, 1, (a - AP[i]) / (AP[i + 1] - AP[i]))); };
    const hoed = /muts|baret/.test(m.hoed || ''), L = { bob: .085, lang: .2 }[st] || 0, NV = L ? 20 : 11, kk = L ? .5 : 1, lijn = (a, v) => klem(.5 + .32 * cos(a * 17 + 2 * sin(a * 5) + v * 3) + .22 * cos(a * 31 + 1.5 * sin(a * 9)), 0, 1), scheef = st === 'krans' || st === 'knot' ? 0 : .22;
    D.vlak((u, v) => { const a = (u * 2 - 1) * PI, w1 = min(1, v / kk), eind = rand(a), el = meng(HP, eind, w1), hang = L * glad(.95, 1.3, abs(a)), gr = lijn(a, v), sch = g1(sin(a) * cos(el) + (scheef ? .28 : 0) * sin(el) * (cos(a) > -.2 ? 1 : 0), .07) * glad(.2, .6, sin(el)) * (cos(a) > 0 ? 1 : .4);
      let f = vol + .02 * sin(w1 * PI * .8) + .013 * gr - .03 * sch; if (hoed) f = meng(f, 1.012, glad(.25, .62, sin(el))); if (!hang || !L) f = meng(f, 1.0, glad(.86, 1, w1)); const ce = cos(el), ye = .134 * sin(el); let x = .0965 * sin(a) * ce * f, y = MY + ye * f, z = (cos(a) > 0 ? .1125 : .118) * cos(a) * ce * f - .003; if (ye < -.02) { const q = (-.02 - ye) / .115; x *= 1 - .2 * q; if (cos(a) < 0) z *= 1 - .24 * q; }
      if (L && v > kk) { const w = (v - kk) / (1 - kk), q = sign(a), g_ = sin(w * 7.5 + a * 4) * (st === 'lang' ? .009 : .002) * glad(.05, .4, w), uit = st === 'lang' ? 1 + .16 * glad(0, .6, w) - .1 * glad(.7, 1, w) : 1 + .09 * sin(w * PI * .8) - .16 * glad(.55, 1, w); y -= w * hang; if (hang > .001) { x = x * uit + g_ * sin(a) + q * .002 * w; z = z * uit + g_ * cos(a) + (abs(a) < 1.7 ? .008 * w : 0); } if (st === 'lang' && hang > .02) { const R_ = hypot(x, z), eis = .146 * glad(MY - .06, MY - .12, y); if (R_ < eis) { x *= eis / R_; z *= eis / R_; } } if (w > .93 || hang < .004) { x *= hang < .004 ? .985 : .9; z *= hang < .004 ? .985 : .9; } } return [x, y, z]; }, L ? 66 : 54, NV, (u, v) => { const a = (u * 2 - 1) * PI, g_ = lijn(a, v); return kA.set(H9).lerp(kB.set(H0), .3 + .7 * g_).lerp(kB.set(HL), .4 * g_ * (.5 + .5 * sin(a * 8 + v * 2)) + .12 * sin(v * 8) ** 2 * g_); }, true, true);
    const krul = (x, y, z, r, n = 14) => D.vlak((u, v) => { const a = u * TAU, e = (v - .5) * PI, g_ = 1 + .05 * cos(a * 8 + v * 9); return [x + cos(e) * cos(a) * r * g_, y + sin(e) * r * .86 * g_, z + cos(e) * sin(a) * r * g_]; }, n * 2, n, (u, v) => kA.set(H9).lerp(kB.set(H0), .35 + .65 * (.5 + .5 * cos(u * TAU * 8 + v * 9))), true, true);
    if (st === 'knot') { krul(0, MY + .09, -.128, .045); D.geo(new THREE.TorusGeometry(.034, .009, 6, 14), '#b3202f', 0, MY + .078, -.106, { rx: .62 }); }
    if (st === 'krans') { krul(0, MY + .02, -.13, .042); for (let i = 0; i < 10; i++) { const A = meng(-1.25, 1.25, i / 9), e = .56 - .42 * abs(A) ** 1.6, x = sin(A) * cos(e) * .106, y = MY + sin(e) * .14, z = cos(A) * cos(e) * .124; D.slang(Array.from({ length: 7 }, (_, j) => { const h = j / 6 * 6.6 + i; return [x + cos(h) * .0105, y + sin(h) * .0105, z + .002 + j * .0007]; }), .0066, i % 2 ? H0 : HL, { n: 14, m: 5, groef: .12 }); } }
    if (st === 'vlecht') for (const q of [-1, 1]) { const P = [[q * .088, MY - .045, -.03], [q * .108, MY - .09, -.012], [q * .112, MY - .15, .018], [q * .1, MY - .215, .04]]; for (const o of [0, PI]) { const c = new THREE.CatmullRomCurve3(P.map(p => new V3(...p))), R = Array.from({ length: 15 }, (_, i) => { const u = i / 14, p = c.getPoint(u), h = u * 17 + o; return [p.x + cos(h) * .0105, p.y, p.z + sin(h) * .0105]; }); D.slang(R, u => .0145 * (1 - .4 * u), o ? H0 : HL, { n: 26, m: 6, groef: .1 }); } D.geo(new THREE.TorusGeometry(.015, .006, 5, 10), '#c81f34', q * .1, MY - .212, .04, { rx: HP }); D.geo(new THREE.ConeGeometry(.0155, .045, 8), H0, q * .099, MY - .236, .043, { rx: PI }); }
  }

  /* ---- handen met vingers. In handmaat: vingers wijzen naar -y, de handpalm kijkt naar -q*x, de duim zit aan +z ---- */
  function hand(m, wie, kn, c, soort, kleur) {
    const q = kn ? 1 : -1, D = new Doos(), top = u => u > .8 ? sqrt(max(.03, 1 - ((u - .8) / .2) ** 2)) : 1, bloot = !m.want, sp = bloot ? .92 : 1.06, kl = kleur || m.want || m.gez.huid;
    D.bol(.041, 0, -.038, 0, kl, [.6, 1.14, 1.02], 11, 8); if (!bloot) D.geo(new THREE.TorusGeometry(.036, .0115, 5, 12), kl, 0, .004, 0, { rx: HP, schaal: [.92, 1, 1.1] }); else D.buis([0, .03, 0], [0, -.012, 0], .026, kl, .029, 9);
    const vinger = (i, buig, spreid = 1) => { const z = (i - 1.5) * .0188, l = [.054, .064, .061, .05][i]; let a = 0, x = 0, y = -.052; const P = [[0, y + .012, z * .95], [0, y, z]]; [[1.35, .46], [1.6, .32], [1.0, .26]].forEach(([w, d], j) => { a += w * (buig[j] ?? buig[0]) + .03; x -= q * sin(a) * l * d * 1.28; y -= cos(a) * l * d * 1.28; P.push([x, y, z * meng(1.12 * spreid, 1, min(1, a))]); }); D.slang(P, u => .0104 * sp * top(u), kl, { n: 9, m: 6 }); };
    if (soort !== 'ventiel') for (let i = 0; i < 4; i++) vinger(i, [].concat(Array.isArray(c) ? c[i] ?? c[0] : c), soort === 'open' ? 1.25 : 1);
    const duim = { vuist: [[0, -.02, .026], [-q * .026, -.04, .04], [-q * .046, -.058, .018]], boek: [[0, -.018, .026], [-q * .03, -.03, .042], [-q * .05, -.062, .04], [-q * .05, -.088, .036]], open: [[0, -.018, .026], [q * .002, -.036, .056], [q * .002, -.058, .08]], stok: [[0, -.02, .026], [-q * .022, -.045, .036], [-q * .036, -.078, .022]], hals: [[0, -.02, .026], [-q * .02, -.03, .046], [-q * .05, -.036, .05]], ventiel: [[0, -.02, .026], [-q * .02, -.036, .036], [-q * .034, -.064, .026]] }[soort] || [[0, -.02, .028], [0, -.042, .056], [0, -.066, .08]];
    D.slang(duim, u => .0124 * sp * top(u), kl, { n: 7, m: 6 }); D.klaar(wie, 6 + kn);
  }

  /* ---- wat ze vasthouden ---- */
  const GOUDK = '#d9a63c', KOPER = '#e2b04a';
  function boek(wie, bot, kaft) { // x = breedte, y = naar boven op het blad, z = naar de lezer
    const D = new Doos(), h = .2, br = .145, hoek = .3; for (const q of [-1, 1]) { const M = (x, y, z) => [q * (x * cos(hoek)), y, x * sin(hoek) + z];
      D.vlak((u, v) => M(u * br, (v - .5) * h, -.001), 6, 1, kaft, false, q > 0); D.vlak((u, v) => M(u * br, (v - .5) * h, -.007), 6, 1, kaft, false, q < 0); // kaft
      D.vlak((u, v) => { const x = u * (br - .008); return M(x, (v - .5) * (h - .014), .004 + .011 * sin(min(1, u * 2.4) * HP) * (1 - .45 * u)); }, 8, 1, '#fbf3e0', false, q < 0); // bladen, met een zachte bolling
      D.vlak((u, v) => M((br - .008) * (1 - u * 0), (v - .5) * (h - .014), .004 * (1 - u) + .0098 * u * .55 + .002), 1, 1, '#e8dcc2', false, q < 0);
      if (DET === 1) for (let r = 0; r < 5; r++) for (const o of [0, .0042, .0084]) D.vlak((u, v) => { const x = .02 + u * (br - .045), uu = x / (br - .008); return M(x, h / 2 - .036 - r * .031 - o - v * .0011, .0052 + .011 * sin(min(1, uu * 2.4) * HP) * (1 - .45 * uu)); }, 4, 1, '#7a6a58', false, q > 0);
      if (DET === 1) for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const x = .026 + i * .017 + (r * 7 + i * 5) % 4 * .002, uu = x / (br - .008), y = h / 2 - .04 - r * .031 + ((i * 3 + r) % 3 - 1) * .0036; D.vlak((u, v) => M(x + (u - .5) * .0062, y + (.5 - v) * .0045, .0058 + .011 * sin(min(1, uu * 2.4) * HP) * (1 - .45 * uu)), 1, 1, '#2a2020', false, q > 0); }
      for (const y of [-h / 2 + .012, h / 2 - .014]) D.vlak((u, v) => M(.012 + u * (br - .024), y + v * .003, -.0082), 5, 1, KOPER, false, q < 0); for (const x of [.012, br - .015]) D.vlak((u, v) => M(x + u * .003, (v - .5) * (h - .026), -.0082), 1, 1, KOPER, false, q < 0); }
    D.doos(.012, h, .01, 0, 0, -.004, kaft); { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, l = i % 2 ? .012 : .028; s[i ? 'lineTo' : 'moveTo'](sin(a) * l, cos(a) * l); } for (const q of [-1, 1]) D.geo(new THREE.ShapeGeometry(s), KOPER, q * .068, 0, .0118 * 0 + .068 * .309 - .0092, { ry: PI - q * hoek * 0 + 0, rx: 0 }); } D.klaar(wie, bot);
  }
  const VLAMK = '#ffe9b0';
  function lantaarn(wie, bot, kleur = '#2b2620') { // het draaipunt is de beugel in de hand; de lantaarn hangt eronder
    const D = new Doos(), L = new Doos(); D.geo(new THREE.TorusGeometry(.043, .0042, 6, 18), kleur, 0, -.043, 0); D.buis([0, -.086, 0], [0, -.1, 0], .008, kleur); D.geo(new THREE.ConeGeometry(.062, .045, 6), kleur, 0, -.12, 0); D.geo(new THREE.CylinderGeometry(.066, .066, .008, 6), kleur, 0, -.145, 0); D.geo(new THREE.CylinderGeometry(.02, .026, .02, 6), kleur, 0, -.098, 0);
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU + 0; D.buis([sin(a) * .056, -.15, cos(a) * .056], [sin(a) * .056, -.262, cos(a) * .056], .0045, kleur, .0045, 5); } D.geo(new THREE.CylinderGeometry(.062, .066, .016, 6), kleur, 0, -.27, 0); D.geo(new THREE.CylinderGeometry(.052, .05, .012, 6), kleur, 0, -.283, 0);
    D.geo(new THREE.CylinderGeometry(.021, .022, .05, 10), '#f3e8d0', 0, -.238, 0); L.geo(new THREE.CylinderGeometry(.049, .049, .108, 6, 1, true), '#ff9c3a', 0, -.206, 0); L.geo(new THREE.SphereGeometry(.017, 8, 7), VLAMK, 0, -.197, .034, { schaal: [.8, 1.75, .8] }); for (const h of [2.1, -2.1]) L.geo(new THREE.SphereGeometry(.013, 7, 6), VLAMK, sin(h) * .036, -.197, cos(h) * .036, { schaal: [.8, 1.75, .8] }); D.klaar(wie, bot); L.klaar(wie, bot, licht);
  }
  // Viool: z = van kin naar krul, y = de kant van de snaren. Oorsprong onder de kin
  function viool(wie, bot, stokBot) {
    const D = new Doos(), HTK = '#8a3f1c', rand = [[0, .03], [.012, .062], [.045, .083], [.09, .08], [.125, .058], [.16, .052], [.195, .06], [.225, .07], [.262, .068], [.29, .045], [.3, .0]], br = z => { let i = 0; while (i < rand.length - 2 && z > rand[i + 1][0]) i++; const a = rand[i], b = rand[i + 1]; return meng(a[1], b[1], klem((z - a[0]) / (b[0] - a[0]), 0, 1)); }, ZV = 20;
    for (const o of [1, -1]) D.vlak((u, v) => { const z = v * .3, x = (u * 2 - 1) * br(z); return [x, o * (.017 + .008 * (1 - (u * 2 - 1) ** 2) * sin(PI * klem(v, .05, .95))), z]; }, 8, ZV, u => kA.set(HTK).lerp(kB.set('#c9742e'), .55 * (1 - (u * 2 - 1) ** 2)), false, o > 0);
    for (const q of [-1, 1]) D.vlak((u, v) => { const z = v * .3; return [q * br(z), meng(-.017, .017, u), z]; }, 1, ZV, '#5e2812', false, q < 0);
    D.vlak((u, v) => [(u - .5) * .023, .031 + (1 - v) * .006, .195 + v * .3], 2, 1, '#17120f', false, true); D.doos(.021, .018, .24, 0, .021, .4, '#7a3818'); D.doos(.03, .018, .07, 0, .02, .53, '#7a3818'); D.geo(new THREE.CylinderGeometry(.016, .016, .034, 12), '#7a3818', 0, .012, .575, { rz: HP }); D.geo(new THREE.CylinderGeometry(.009, .009, .04, 8), '#5e2812', 0, .012, .575, { rz: HP }); for (const [q, z] of [[-1, .512], [1, .524], [-1, .54], [1, .55]]) D.geo(new THREE.CapsuleGeometry(.0045, .022, 2, 5), '#17120f', q * .028, .024, z, { rz: HP });
    D.doos(.034, .024, .004, 0, .034, .125, '#e3c08c'); D.geo(new THREE.CylinderGeometry(.011, .017, .085, 6), '#17120f', 0, .03, .055, { rx: HP, schaal: [1, 1, .35] }); for (let i = 0; i < 4; i++) D.buis([(i - 1.5) * .0072, .036, .08], [(i - 1.5) * .0072, .047, .125], .0007, '#eae4d8', .0007, 3), D.buis([(i - 1.5) * .0072, .047, .125], [(i - 1.5) * .0045, .033, .495], .0007, '#eae4d8', .0007, 3); D.bol(.034, .02, .022, .012, '#17120f', [1, .4, .8], 9, 6); for (const q of [-1, 1]) D.doos(.004, .002, .045, q * .031, .0236, .135, '#1d0f0a', { ry: q * .18 });
    D.klaar(wie, bot); const S = new Doos(); // strijkstok: x = van de hand naar de punt
    S.buis([-.03, .012, 0], [.56, .016, 0], .0042, '#6a2f16', .003, 6); S.doos(.03, .02, .012, .0, .002, 0, '#17120f'); S.doos(.012, .026, .009, .558, .006, 0, '#f1e9da'); S.doos(.545, .0016, .0085, .285, -.008, 0, '#f6f1e6'); S.klaar(wie, stokBot);
  }
  // Accordeon: rechts het klavier (vast aan de borst), links de bassen; de balg ertussen rekt uit
  function accordeon(wie, r, l, b) {
    const R = new Doos(), L = new Doos(), B = new Doos(), RD = '#a3182a'; R.geo(new RoundedBoxGeometry(.075, .33, .165, 2, .014), RD, 0, 0, 0); R.doos(.079, .31, .006, 0, 0, .083, KOPER); R.doos(.07, .295, .008, 0, 0, .084, RD); for (let i = 0; i < 5; i++) R.doos(.05, .008, .006, 0, -.1 + i * .05, .089, KOPER);
    R.doos(.05, .31, .055, -.056, 0, .045, '#17120f'); for (let i = 0; i < 15; i++) R.doos(.046, .0175, .012, -.058, -.135 + i * .0193, .078, '#fbf6ea'); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) R.doos(.026, .009, .013, -.046, -.125 + i * .0193, .083, '#17120f');
    L.geo(new RoundedBoxGeometry(.075, .31, .16, 2, .014), RD, 0, 0, 0); L.doos(.079, .29, .006, 0, 0, .08, KOPER); L.doos(.07, .275, .008, 0, 0, .081, RD); for (let i = 0; i < 24; i++) L.bol(.005, .04, -.09 + (i % 8) * .025, -.02 + floor(i / 8) * .02, '#f4efe4', null, 6, 4); L.doos(.006, .25, .034, .062, 0, .0, '#4a2d1c'); for (const q of [-1, 1]) L.doos(.03, .012, .034, .048, q * .122, 0, '#4a2d1c');
    const nP = 9; B.vlak((u, v) => { const h = v * TAU, zig = abs(((u * nP) % 1) * 2 - 1), kx = .5 + zig * .035, X = klem(cos(h) * 1.5, -1, 1), Y = klem(sin(h) * 1.5, -1, 1); return [u, Y * (.148 + .012 * zig), X * (.07 + .01 * zig)]; }, nP * 4, 16, u => kA.set((((u * nP) % 1) + 1) % 1 > .42 && (((u * nP) % 1) + 1) % 1 < .58 ? KOPER : '#6d101c')); R.klaar(wie, r); L.klaar(wie, l); B.klaar(wie, b);
    const T = new Doos(); for (const q of [-1, 1]) T.slang([[q * .125, 1.31, .152], [q * .135, 1.405, .1], [q * .14, 1.425, 0], [q * .135, 1.36, -.115], [q * .13, 1.2, -.142], [q * .18, 1.08, -.09], [q * .212, 1.03, .02], [q * .17, 1.02, .14]], .012, '#4a2d1c', { n: 20, m: 6, plat: .4 }); T.klaar(wie, 0);
  }
  // Trompet: z = van het mondstuk naar de beker, y = boven. De ventielen zijn drie aparte stukjes, met de vingers erop
  const VENT = [.178, .206, .234];
  function trompet(wie, bot, v0, m) {
    const D = new Doos(), K = KOPER; D.geo(new THREE.CylinderGeometry(.0128, .006, .022, 10), '#f0e6cf', 0, 0, .011, { rx: -HP }); D.buis([0, 0, .02], [0, 0, .07], .0048, '#f0e6cf', .0062); D.buis([0, 0, .06], [0, 0, .33], .0068, K); D.slang([[0, 0, .33], [0, -.012, .352], [0, -.034, .358], [0, -.056, .352], [0, -.068, .33]], .0068, K, { n: 10, m: 8 }); D.buis([0, -.068, .335], [0, -.068, .13], .0068, K); D.slang([[0, -.068, .13], [0, -.056, .108], [0, -.034, .1], [0, -.01, .108], [0.002, -.002, .13]].map(([x, y, z]) => [x + .016, y, z]), .0066, K, { n: 10, m: 8 });
    D.buis([.016, -.002, .13], [.016, -.002, .36], .0068, K); D.vlak((u, v) => { const h = u * TAU, r = .0068 + .054 * v ** 3.4; return [.016 + cos(h) * r, -.002 + sin(h) * r, .355 + .15 * v]; }, 22, 14, K, true); D.vlak((u, v) => { const h = u * TAU, r = .006 + .054 * v ** 3.4; return [.016 + cos(h) * r, -.002 + sin(h) * r, .3553 + .15 * v]; }, 22, 14, '#8a5a1c', true, true); D.geo(new THREE.TorusGeometry(.0608, .0018, 5, 24), '#f7dfa0', .016, -.002, .505);
    for (const z of VENT) { D.geo(new THREE.CylinderGeometry(.0125, .0125, .092, 10), K, 0, -.036, z); D.geo(new THREE.CylinderGeometry(.0135, .0135, .008, 10), '#f7dfa0', 0, .012, z); D.geo(new THREE.CylinderGeometry(.0135, .0135, .008, 10), '#f7dfa0', 0, -.082, z); } D.klaar(wie, bot);
    VENT.forEach((z, i) => { const T = new Doos(), hk = m.gez.huid, top = u => u > .82 ? sqrt(max(.03, 1 - ((u - .82) / .18) ** 2)) : 1; T.buis([0, .012, z], [0, .03, z], .003, '#f0e6cf'); T.geo(new THREE.CylinderGeometry(.0085, .0085, .004, 10), '#f7f0df', 0, .032, z); T.slang([[-.052, .024, z - .026 + i * .003], [-.042, .05, z - .012 + i * .002], [-.02, .058, z - .004], [-.002, .043, z]], u => .0094 * top(u), hk, { n: 9, m: 6 }); T.klaar(wie, v0 + i); });
  }
  const STAAF = 13, staafX = i => (i / (STAAF - 1) - .5) * .56; // klokkenspel: dertien klinkende staven op een houten standaard
  function klokken(wie, bot, sl) {
    const D = new Doos(), HT = '#7a4a2a'; for (const z of [.36, .52]) D.doos(.66, .03, .026, 0, .985, z, HT, { ry: z < .4 ? 0 : 0 }); for (const q of [-1, 1]) { D.doos(.026, .03, .2, q * .32, .985, .44, HT); for (const z of [.37, .51]) D.buis([q * .31, .97, z], [q * .35, 0, .44 + (z - .44) * 2.1], .014, HT, .012, 7); D.buis([q * .335, .4, .37], [q * .335, .4, .51], .009, HT); } D.buis([-.33, .4, .44], [.33, .4, .44], .01, HT);
    for (let i = 0; i < STAAF; i++) D.geo(new RoundedBoxGeometry(.034, .011, .215 - i * .0068, 1, .004), ['#f2d27a', '#e8c35e'][i % 2], staafX(i), 1.01, .44); for (let i = 0; i < 9; i++) D.geo(new THREE.ConeGeometry(.045, .13, 5), ['#1f5a3c', '#2a6d49'][i % 2], -.3 + i * .075, .955, .548, { rx: 1.2 + sin(i * 2) * .4, rz: cos(i * 2.4) * 1.1 }); for (let i = 0; i < 4; i++) D.bol(.018, -.24 + i * .16, .95, .57, i % 2 ? GOUDK : '#c81f34', null, 8, 6); D.klaar(wie, bot);
    for (const j of [0, 1]) { const S = new Doos(); S.buis([0, 0, -.05], [0, 0, .24], .0048, '#d8b27c', .004, 6); S.bol(.0145, 0, 0, .245, '#c81f34', null, 9, 7); S.klaar(wie, sl + j); }
  }

  /* ---- iedereen samenstellen ---- */
  const heel = L => { const g = mergeGeometries(L); g.boundingSphere = new THREE.Sphere(new V3(KX, 1, KZ), 6); return g; };
  const maakLijf = det => { DET = det; stof.length = licht.length = 0;
  for (const d of delen) { // kledingstukken uit de gewone kleerkast
    if (/^(hand|glimlach)$/.test(d.naam)) continue; // eigen handen en een echte mond
    if (!d.klein) { const q = d.vormen.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'spil'].includes(n)) q.deleteAttribute(n); d.klein = mergeVertices(q, 1e-5); } d.leden.forEach(p => { const wie = volk.indexOf(p), kl = d.kleur ? new THREE.Color(d.kleur(p, 0)) : null, basis = d.klein.clone(), C = basis.attributes.color, S = basis.attributes.spil; if (kl) for (let i = 0; i < C.count; i++) if (!S || S.getZ(i) < .5) C.setXYZ(i, C.getX(i) * kl.r, C.getY(i) * kl.g, C.getZ(i) * kl.b);
      const HD = { muts: [.03, -.012, -.17, 1.0], baret: [.024, -.006, -.1, 1.0], kerstmuts: [.03, -.012, -.17, 1.0], oor: [.004, 0, 0, 1.03] }[d.naam], M = HD ? new M4().compose(new V3(0, HD[0], HD[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(HD[2], 0, 0)), new V3(HD[3], HD[3], HD[3])) : null; const g = basis;
      for (let j = 0; j < d.n; j++) erbij(j < d.n - 1 ? g.clone() : g, wie, BOTVAN[d.plek] + j, stof, M); }); }
  const KAFT = ['#7d1022', '#1f4a3a', '#24406a', '#7d1022', '#1f4a3a', '#24406a', '#7d1022', '#1f4a3a'];
  volk.forEach((m, i) => { m.nr = i; hoofd(m, i);
    if (m.taak === 'zingt') { hand(m, i, 1, [.2, .16, .14, .2], 'boek'); hand(m, i, 0, .92, 'vuist'); boek(i, D0, KAFT[i]); lantaarn(i, D0 + 1, i % 2 ? '#2b2620' : '#6b4a22'); }
    else if (m.taak === 'luistert') { hand(m, i, 0, .92, 'vuist'); hand(m, i, 1, .3, ''); lantaarn(i, D0 + 1); }
    else if (m.taak === 'viool') { hand(m, i, 1, [[.55, .8, .7], [.6, .8, .7], [.62, .8, .7], [.6, .85, .7]], 'hals'); hand(m, i, 0, [[.5, .5, .4], [.62, .5, .4], [.62, .5, .4], [.4, .45, .3]], 'stok'); viool(i, D0, D0 + 1); }
    else if (m.taak === 'accordeon') { hand(m, i, 0, [[.3, .5, .3], [.34, .5, .3], [.34, .5, .3], [.3, .5, .3]], 'open'); hand(m, i, 1, [[.25, .4, .3]], 'open'); accordeon(i, D0, D0 + 1, D0 + 2); }
    else if (m.taak === 'trompet') { hand(m, i, 0, 0, 'ventiel'); hand(m, i, 1, .86, 'vuist'); trompet(i, D0, D0 + 1, m); }
    else if (m.taak === 'klokken') { for (const q of [0, 1]) hand(m, i, q, .84, 'stok'); klokken(i, D0, D0 + 1); }
    else if (m.taak === 'dirigent') { hand(m, i, 0, [[.6, .75, .6], [.8], [.85], [.85]], 'stok'); hand(m, i, 1, [[.12], [.16], [.2], [.26]], 'open'); const S = new Doos(); S.buis([0, 0, -.03], [0, 0, .3], .0042, '#fbf6ea', .0016, 6); S.geo(new THREE.SphereGeometry(.0125, 8, 6), '#c9985a', 0, 0, -.035, { schaal: [1, 1, 1.7] }); S.klaar(i, D0); } });
    const uit = [heel(stof), heel(licht)]; stof.length = licht.length = 0; return uit; }, [lijfG, glasG] = maakLijf(1), lijfVer = maakLijf(.42)[0];

  /* ---- sjaals: echte stof van sjaal.js, een keer rond elke hals gelegd en laten vallen op de borst ---- */
  const breisel = maakBreisel(THREE), sjaalG = [], sjaalV = [], dunner = (I, st) => { // elke tweede ring van de sjaal volstaat: half zoveel driehoeken, zelfde vorm
    const M_ = 14, uit = []; for (let i = 0; i < NS - 1; i += st) { const j2 = min(NS - 1, i + st); for (let j = 0; j < M_; j++) { const a = i * M_ + j, b = i * M_ + (j + 1) % M_, c = j2 * M_ + j, d = j2 * M_ + (j + 1) % M_; uit.push(a, b, c, b, d, c); } } return [...uit, ...I.slice((NS - 1) * M_ * 6)]; };
  { const LIJF = { jas: [[.5, .17], [.8, .205], [.86, .217], [1.0, .214], [1.24, .222], [1.34, .206], [1.41, .15], [1.47, .1]], mantel: [[.5, .262], [.6, .25], [.85, .214], [1.03, .186], [1.2, .2], [1.33, .2], [1.41, .15], [1.47, .1]] }, jE = new V3();
    for (const m of volk) { if (!m.das) continue; const S = maakSjaal({ THREE, scene: { add() { /* enkel de vorm */ } }, breisel, kleur: m.das[0], streep: m.das[1], banen: [[.3, .42], [.52, .64], [.76, .84], [.9, .96]] }), P = S.P, Nn = S.N, i_ = m.nr, L = LIJF[m.romp] || LIJF.jas, R = y => { let r = L[0][1]; for (let i = 1; i < L.length; i++) if (y >= L[i - 1][0]) r = meng(L[i - 1][1], L[i][1], klem((y - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), 0, 1)); return r; };
      const bots = (p, d) => { if (p.y > 1.5 || p.y < .5 || p.z < -.02) return; const r = R(p.y) + d, x = klem(p.x, -r * .95, r * .95), z = .76 * sqrt(r * r - x * x) + .004; if (p.z < z) p.z = z; }, hr = m.gez.man ? .104 : .098;
      for (let i = 0; i < MID; i++) { const u = i / (MID - 1), q = u * TAU * 2, r = hr - .013 * glad(.35, .65, u), y = 1.45 + .034 * glad(.38, .62, u) - .016 - cos(q) * r * .1; P[EIND + i].set(sin(q) * r * 1.04, y, cos(q) * r + .008); Nn[EIND + i].set(sin(q), .12, cos(q)); S.W[EIND + i] = .035; S.D[EIND + i] = .027; }
      S.zetKnoop(new V3(.004, 1.418, .128), new V3(0, .3, 1), new V3(.1, 1, 0), .04); S.S.botsen = bots; S.S.fr = .036; S.S.t = 0; const dikE = .0105;
      for (const e of [0, 1]) { const zij = e ? 1 : -1, a = new V3(zij * -.022 + .004, 1.408, .137 + e * .006); S.val(e, a, new V3(zij * .12, -1, .35).normalize(), (e ? .34 : .44) * (m.kind ? .82 : 1) - (i_ % 3) * .02, bots, (p, t, u, uit) => uit.set(0, 0, 0), 0, 0, true, dikE + e * .006); for (let i = 0; i < EIND; i++) { const q = S.ix(e, i); Nn[q].set(0, .1, 1).normalize(); S.W[q] = .041 * meng(.65, 1, glad(0, .22, i / EIND)); S.D[q] = dikE; } }
      S.vorm(); S.knoop.updateMatrix(); const kg = S.knoop.geometry.clone().applyMatrix4(S.knoop.matrix), g = S.mesh.geometry; for (const q of [g, kg]) { const c = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color', 'uv']) c.setAttribute(n, new THREE.BufferAttribute(new Float32Array(q.attributes[n].array), q.attributes[n].itemSize)); c.setIndex(q === g ? dunner(q.index.array, 2) : [...q.index.array]); const a = new Float32Array(c.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a[i + 1] = i_; c.setAttribute('aBot', new THREE.BufferAttribute(a, 3)); sjaalG.push(c); if (q === g) { const v = c.clone(); v.setIndex(dunner(q.index.array, 5)); sjaalV.push(v); } } S.mat.dispose(); } }

  /* ---- botten in een textuur, en de drie lagen ---- */
  const bot = new Float32Array((NB * 3 + 1) * N * 4), tex = new THREE.DataTexture(bot, NB * 3 + 1, N, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; const uBot = { value: tex }, uKoor = { value: 0 }, B = volk.map(() => Array.from({ length: NB }, () => new M4()));
  const BOTCODE = `attribute vec3 aBot; uniform highp sampler2D uBot; mat4 koorBot(){ int b=int(aBot.x+.5)*3, w=int(aBot.y+.5); vec4 r0=texelFetch(uBot,ivec2(b,w),0),r1=texelFetch(uBot,ivec2(b+1,w),0),r2=texelFetch(uBot,ivec2(b+2,w),0); return mat4(r0.x,r1.x,r2.x,0.,r0.y,r1.y,r2.y,0.,r0.z,r1.z,r2.z,0.,r0.w,r1.w,r2.w,1.); }`;
  const metBot = (mat, naam) => { mat.onBeforeCompile = s => { s.uniforms.uBot = uBot; s.uniforms.uKoor = uKoor; s.uniforms.uKrans = k.krans; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BOTCODE).replace('#include <beginnormal_vertex>', 'mat4 bM=koorBot(); vec3 objectNormal=mat3(bM)*normal;').replace('#include <begin_vertex>', naam === 'koor-licht' ? 'vec3 transformed=(koorBot()*vec4(position,1.)).xyz;' : `vec3 pK=position; if(aBot.z>0.){ float o=texelFetch(uBot,ivec2(${NB * 3},int(aBot.y+.5)),0).x*aBot.z; pK.y-=.0125*o; pK.z-=.003*o; } vec3 transformed=(bM*vec4(pK,1.)).xyz;`);
    if (naam !== 'koor-licht') s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKoor; uniform vec3 uKrans;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.7,.42)*uKoor*(.16+.7*pow(max(dot(normal,normalize(vec3(.1,-.12,.98))),0.),1.6))+uKrans*.6);'); }; mat.customProgramCacheKey = () => naam; return mat; }; // de lantaarns geven een zachte gloed op gezichten en jassen, zonder extra lamp
  const matS = metBot(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74, side: THREE.FrontSide }), 'koor'), matD = metBot(new THREE.MeshStandardMaterial({ vertexColors: true, map: breisel.kaart, bumpMap: breisel.relief, bumpScale: 1.6, roughness: .95, side: THREE.DoubleSide }), 'koor-das'), matL = metBot(new THREE.MeshBasicMaterial({ vertexColors: true }), 'koor-licht');
  const lijf = new THREE.Mesh(lijfG, matS), dassen = new THREE.Mesh(heel(sjaalG), matD), glas = new THREE.Mesh(glasG, matL), lijfV = new THREE.Mesh(lijfVer, matS), dassenV = new THREE.Mesh(heel(sjaalV), matD); for (const m of [lijf, dassen, glas, lijfV, dassenV]) { m.frustumCulled = false; m.receiveShadow = m !== glas; groep.add(m); }
  const mondMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), MO = maakMonden(THREE, volk.map(m => m.mondSpec), mondMat); MO.mesh.receiveShadow = true; groep.add(MO.mesh);
  mondMat.onBeforeCompile = s => { s.uniforms.uKoor = uKoor; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKoor;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.42)*uKoor*.6;'); }; mondMat.customProgramCacheKey = () => 'koor-mond';
  const vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 16).rotateX(-HP), k.vlekMat, N); vlek.frustumCulled = false; groep.add(vlek);
  const dragers = volk.filter(m => m.taak === 'zingt' || m.taak === 'luistert'), gloed = k.lampjes(dragers.map(m => ({ p: new V3(m.x, 1, m.z), k: '#ffa24a' })), groep, .34, 0, .16), gP = gloed.geometry.attributes.position;
  volk.forEach((m, i) => { const pen = { setMatrixAt(b, M) { B[i][b].copy(M); } }; for (const n in BOTVAN) m[n] = [[pen, BOTVAN[n]]]; m.vlekken = vlek; m.hd = [0, 1].map(() => ({ W: new V3(), F: new V3(), P: new V3(), pool: new V3() })); m.sl = { p: new V3(), v: new V3(), a: [0, 0], w: [0, 0], n: 0 }; m.st = [0, 1, .6, 0]; m.sw = 0; });

  /* ---------- Het verhoog: twee houten treden met een rood kleed, een lichtboog en twee boompjes ---------- */
  const podium = new THREE.Group(); podium.position.set(KX, 0, KZ); podium.rotation.y = KRY; groep.add(podium); const lampen = [];
  { const b = new Bouw(), P = k.PLANK, RD = '#a3111f', GD = '#d9a63c', T1 = TREDE[1], T2 = TREDE[2], TOP = .04; // de zolen staan op trede + .04
    for (const [y, h, w, z0, z1] of [[0, T1 + TOP, 1.36, -1.1, .58], [T1 + TOP, T2 - T1, 1.36, -1.1, -.28]]) { for (let i = 0; i < 9; i++) b.doos(w * 2 / 9 - .008, h - .02, .04, -w + (i + .5) * w * 2 / 9, y, z1 - .02, P[(i * 3 + (y ? 2 : 0)) % 5]); for (const q of [-1, 1]) b.doos(.04, h - .02, z1 - z0, q * (w - .02), y, (z0 + z1) / 2, P[q > 0 ? 1 : 3]); for (let i = 0; i < 6; i++) { const d = (z1 - z0 + .06) / 6; b.doos(w * 2 + .06, .03, d - .008, 0, y + h - .03, z0 + (i + .5) * d, P[(i * 2 + 1) % 5]); }
      b.doos(w * 2 - .3, .008, z1 - z0 - .12, 0, y + h - .001, (z0 + z1) / 2, RD); b.doos(w * 2 - .3, h * .62, .012, 0, y + h * .38, z1 + .036, RD); b.doos(w * 2 - .3, .018, .016, 0, y + h * .38, z1 + .038, GD); for (const q of [-1, 1]) b.doos(.022, .01, z1 - z0 - .12, q * (w - .19), y + h, (z0 + z1) / 2, GD); }
    b.doos(2.72, T2 + TOP - .02, .04, 0, 0, -1.09, P[4]); for (let i = 0; i < 7; i++) b.geo(new THREE.SphereGeometry(1, 7, 4, 0, TAU, 0, HP), '#f2f6ff', -1.3 + i * .43, -.01, .66 + (i % 2) * .03, { schaal: [.24, .07 + (i * 7 % 3) * .015, .1] });
    // boog: twee palen, een gebogen balk, dennengroen eromheen en de lichtjes in het groen
    const BX = 1.5, BZ = -1.22, YP = 2.2, boog = u => [(u * 2 - 1) * BX, YP + .62 * sin(u * PI) ** .8, BZ]; for (const q of [-1, 1]) { b.doos(.1, YP + .06, .1, q * BX, 0, BZ, '#5f3a24'); b.doos(.16, .12, .16, q * BX, 0, BZ, '#4a2d1c'); b.geo(new THREE.SphereGeometry(1, 7, 4, 0, TAU, 0, HP), '#f2f6ff', q * BX, -.01, BZ + .02, { schaal: [.24, .13, .22] }); }
    for (let i = 0; i < 12; i++) { const a = boog(i / 12), c = boog((i + 1) / 12), d = new V3(...c).sub(new V3(...a)); b.geo(new THREE.BoxGeometry(d.length() + .02, .07, .08), '#5f3a24', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, BZ, { rz: atan2(d.y, d.x) }); k.groen(b, a, c, 4, 0, .62); }
    for (const q of [-1, 1]) for (let i = 0; i < 9; i++) { const y = .45 + i * .2, h = i * 1.9; b.geo(new THREE.ConeGeometry(.062, .19, 5), ['#1f5a3c', '#2a6d49'][i % 2], q * BX + cos(h) * .055, y, BZ + .02 + sin(h) * .05, { rx: sin(h) * 1.1 + .4, rz: cos(h) * -1.1 }); lampen.push({ p: new V3(q * BX + cos(h) * .075, y + .02, BZ + .085), k: i % 2 ? '#ffdf9e' : '#ffc873' }); }
    for (let i = 1; i < 20; i++) { const p = boog(i / 20); lampen.push({ p: new V3(p[0], p[1] + .02 * (i % 2 ? 1 : -1.6), BZ + .095), k: i % 2 ? '#ffdf9e' : '#ffc873' }); } k.strik(b, 0, YP + .6, BZ + .1, .9); for (const q of [-1, 1]) k.strik(b, q * BX, YP + .02, BZ + .1, .55);
    // boompjes in een houten bak
    for (const [x, z, s] of [[-1.72, -.86, .27], [1.74, -1.02, .25]]) { b.doos(.3, .2, .3, x, 0, z, P[2]); b.doos(.32, .03, .32, x, .18, z, '#5f3a24'); const o = new THREE.InstancedMesh(k.boomVorm, k.woudMat, 1); o.setMatrixAt(0, new M4().compose(new V3(KX + x * KC + z * KN, .1, KZ - x * KN + z * KC), new THREE.Quaternion(), new V3(s, s, s))); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); groep.add(o); for (let i = 0; i < 26; i++) { const t = i / 26, r = 1.62 * (1 - t) ** .9 + .06, a = i * .78, c = KRY; const wx = sin(a) * r * s, wz = cos(a) * r * s; lampen.push({ p: new V3(x + wx * cos(c) - wz * sin(c), .1 + (.75 + t * 4.1) * s, z + wx * sin(c) + wz * cos(c)), k: ['#ffd58a', '#ff6a5a', '#ffe9c0'][i % 3] }); } lampen.push({ p: new V3(x, .1 + 5.3 * s, z), k: '#ffc94d' }); }
    b.klaar(podium, true, popMat); }
  const lampen_ = k.lampjes(lampen, podium, .075); lampen_.frustumCulled = false;
  { const L = [[0, .1, 2.6], [-1.6, .9, 1.7], [1.6, .9, 1.7]].map(([x, z, r]) => { const [X, Z] = wereld(x, z), q = new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-HP).translate(X, .1, Z); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(.55), 3)); return q; }); groep.add(new THREE.Mesh(mergeGeometries(L), k.gloedMat)); }
  { const [x, z] = wereld(0, .1); k.raakvlak('koor', 4.6, 2.5, 2.2, x, 0, z, KRY, { laag: true }); }

  /* ---------- De klok: volg wat er echt klinkt ---------- */
  const S = { id: null, t: 0, W: 0, Wm: 0, stil: 0, film: null, fase: 0, dt: 0, dtA: 0, tijd: 0, zicht: false, beeld: 0, uit: new Float32Array(5) };
  function stap(dt) { // elk beeld, ook buiten beeld: enkel de klok
    S.tijd += dt; let b = null; if (S.film) { if (!S.film.vast) S.film.t += dt; const L = liedVan(S.film.id); if (S.film.t > L.duur + .2) S.film = null; else b = { id: S.film.id, t: S.film.t, loopt: true, vast: true }; } else b = k.bron(); if (b && !b.loopt) b = null;
    if (b && b.id !== S.id) { S.W = max(0, S.W - dt * 3.4); if (S.W <= 0 || !S.id) { S.id = b.id; S.t = b.t; } else { S.t += dt; } } // eerst even los, dan pas in de nieuwe maat
    else if (b) { const nu = b.t; if (b.vast) S.t = nu; else { S.t += dt; const mis = nu - S.t; S.t = abs(mis) > .12 ? nu : S.t + mis * min(1, dt * 9); } S.W = min(1, S.W + dt * 3); } else { S.t += dt; S.W = max(0, S.W - dt * 1.7); if (S.W <= 0) S.id = null; }
    S.fase += dt / 1.7; S.b = b; S.dtA += dt;
  }
  const lied = () => S.id ? liedVan(S.id) : null, speelt = () => !!S.id && !!S.b && S.b.id === S.id;
  const kant = p => .94 * (sin((p + .5) * PI) + .1 * sin(3 * (p + .5) * PI)); // helemaal links of rechts op de sterke tel
  const wiegt = (na = 0) => { const L = lied(), stil = kant((S.fase - na * .5) * .5) * .42; return L ? meng(stil, kant(L.wieg(S.t) - na), glad(0, 1, S.W) * (L.inzet > 2 ? glad(L.inzet - 1, L.inzet, S.t) : 1)) : stil; };

  /* ---------- Houdingen ---------- */
  const { staat, blik, ruis1, demp, kshow, uDans } = k, v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), mA = new M4(), mC = new M4(), mI = new M4(), qA = new THREE.Quaternion(), qC = new THREE.Quaternion(), een = new V3(1, 1, 1), eA = new THREE.Euler();
  const zetHand = (m, j, W, F, P, pool) => { const h = m.hd[j]; h.W.set(...W); h.F.set(...F); h.P.set(...P); pool ? h.pool.set(...pool) : h.pool.set((j ? 1 : -1) * .42, -1, -.38); };
  const DIRI = { 4: [[0, 0], [.13, .05], [-.17, .05], [0, .3]], 3: [[0, 0], [-.17, .05], [0, .3]], 2: [[0, 0], [0, .3]] }; // waar het stokje op elke tel tikt, gezien vanaf haar borst
  const kijkNaar = (t, duur, kies) => { const u = t / duur, n = floor(u), a = volk[kies(n - 1)], b = volk[kies(n)], w = glad(0, .22, u - n); return [meng(a.x, b.x, w), meng(a.vloer + 1.6 * a.s, b.vloer + 1.6 * b.s, w), meng(a.z, b.z, w)]; }; // de blik glijdt van de een naar de ander
  const DIR = volk.find(m => m.taak === 'dirigent');
  function houding(m, t) {
    const i = m.nr, W = glad(0, 1, S.W), L = lied(), T = S.t, f = m.f, q = m.taak, ks = kshow.aan ? kshow.kijk : 0; staat(m, t, .3); H.x = m.x; H.z = m.z; H.ry = m.ry; H.y = m.vloer;
    // wiegen: het gewicht gaat op de sterke tel naar het andere been, het lijf en het hoofd komen iets later
    const eig = .012 * ((i * 5) % 4), A = (q === 'zingt' ? 1 : q === 'dirigent' ? .5 : q === 'klokken' ? .45 : q === 'luistert' ? .75 : .7) * (.86 + .1 * ((i * 3) % 4)) * (rustig ? .5 : 1), c = wiegt(eig), l = wiegt(eig + .1), h = wiegt(eig + .2); for (const j of [0, 1]) { const vrij = klem((j ? 1 + c : 1 - c) / 2, 0, 1); H.b[j] = [.012 - .15 * vrij, .035 + .27 * vrij, .03 + .045 * vrij]; }
    H.lz = -.042 * A * c; H.zij = .03 * A * l; H.romp = H.romp * .4 + .045 * A * l; H.hz = -.05 * A * h; H.buk = .012 + .006 * sin(t * 1.5 + f); H.hx *= .5; H.hy *= .5; m.wiegt = c; m.oogDicht = 0; m.oogLaag = 0;
    const knip = (t * (.9 + .06 * (i % 4)) + f) % (3.4 + (i % 3) * .5); m.oogDicht = knip < .17 ? sin(knip / .17 * PI) : 0;
    if (q === 'zingt') zanger(m, t, W, i, ks); else if (q === 'luistert') luisteraar(m, t, W, i, ks); else if (q === 'dirigent') dirigent(m, t, W, L, T); else if (q === 'viool') violist(m, t, W, L, T); else if (q === 'accordeon') accordeonist(m, t, W, L, T); else if (q === 'trompet') trompettist(m, t, W, L, T); else klokkenist(m, t, W, L, T);
    if (ks > 0 && kshow.arm > .02) H.y += max(0, k.springt(f)) * .06;
  }
  // de hand met de lantaarn: vuist om de beugel, handpalm omlaag
  function draagt(m, j, x, y, z) { zetHand(m, j, [(j ? 1 : -1) * x, y, z], [(j ? 1 : -1) * -.06, -.3, .95], [0, -.95, -.3]); }
  function zanger(m, t, W, i, ks) {
    const T = 6.5 + (i * 7 % 5) * .8, u = (t + m.f * 3) % T, leest = max(demp(u, .2, .75, 2.4 + (i % 3) * .3, 3.1 + (i % 3) * .3)) * (1 - .8 * ks), arm = ks * kshow.arm; m.leest = leest; H.hx += .3 * leest - .05 * (1 - leest) - .16 * ks; H.hy = meng(H.hy, .1, leest); H.buk += .02 * leest; m.oogLaag = .85 * leest; m.oogDicht = max(m.oogDicht, .34 * leest);
    if (leest < 1) { const d = demp((t * .8 + m.f * 2) % 9, 1, 1.8, 5, 6); blik(m, d > 0 ? DIR.x : camera.position.x, 1.6, d > 0 ? DIR.z : camera.position.z, (1 - leest) * (d > 0 ? d : .0) * .55 * (1 - ks), 0); }
    const kd = m.kind ? .02 : 0, by = 1.205 + .012 * m.wiegt * .5 + .02 * leest - .05 * ks, C = [.055, by + kd, .345], cN = .62, sN = -.78; m.boek = C; // liedboek: normaal naar de ogen
    const U = [0, .78, .62], Nz = [0, cN, sN], w = [C[0] + .035, C[1] - .138 * U[1] - .03 * Nz[1], C[2] - .138 * U[2] - .03 * Nz[2]]; zetHand(m, 1, w, [-.3, .75, .58], [0, cN, sN], [.55, -1, -.25]);
    draagt(m, 0, .255 + .02 * sin(t * .7 + m.f), 1.075 + .06 * (i % 3) * .5 + .43 * arm + .02 * m.wiegt, .275 - .06 * arm); if (arm > .3) m.hd[0].pool.set(-1, -.5, -.2);
  }
  function luisteraar(m, t, W, i, ks) {
    const [zx, zy, zz] = kijkNaar(t + m.f * 4 + 50, 5, n => (n * 3 + i) % 13); blik(m, zx, zy, zz, .8 * (1 - ks), .1); const arm = ks * kshow.arm; draagt(m, 0, .25, 1.05 + .5 * arm + .015 * m.wiegt, .27 - .08 * arm); if (arm > .3) m.hd[0].pool.set(-1, -.5, -.2); zetHand(m, 1, [.215, .93 + .004 * sin(t * 1.5), .1], [-.2, -.75, .6], [-.85, .0, -.4], [.7, -.6, -.8]); // de andere hand rust op de jaszak
  }
  function dirigent(m, t, W, L, T) {
    const [tel, maat] = L ? L.telOp(T + .02) : [0, 4], P = DIRI[maat === 6 ? 2 : maat] || DIRI[4], n = P.length, b = (maat === 6 ? tel / 3 : tel) % n, i0 = floor(b), u = b - i0, a = P[i0], e = P[(i0 + 1) % n], veer = sin(u * PI), g_ = 1 - (1 - u) ** 1.0, w = u < .25 ? glad(0, .5, u * 2) * .5 : glad(0, 1, u), px = meng(a[0], e[0], glad(.1, 1, u)), py = meng(a[1], e[1], glad(.15, 1, u) ** 1.2) + .085 * veer * (1 - .3 * u);
    H.lz *= .6; const om = demp((t + 4) % 13, 0, 1.2, 4.6, 6) * (1 - .3 * W); blik(m, ...kijkNaar(t + 50, 3.1, n => n * 5 % 8), .75 * (1 - om), .12); if (om > 0) { H.hy = meng(H.hy, 1.0, om); H.hx = meng(H.hx, .02, om); H.romp = meng(H.romp, .22, om); } // nu en dan kijkt ze over haar schouder naar het publiek
    H.hx += .05 * W * (.5 + .5 * cos(b * TAU)); const sw = L ? .5 + .5 * sin(T * .42) : 0, y0 = meng(1.0, 1.17, W), z0 = meng(.2, .33, W);
    zetHand(m, 0, [meng(-.06, -.21 + px, W), y0 + py * W, z0 + .05 * veer * W], [meng(.55, .12 + px * .8, W), meng(-.25, .22 + .35 * veer - .25 * (1 - u) * (u < .2 ? 1 : 0), W), .85], [meng(0, .25, W), -.95, -.1], [-.9, -.75, -.25]);
    zetHand(m, 1, [meng(.075, .2 - px * .55 * (.4 + .6 * sw), W), meng(.985, 1.14 + (py * .6 + .1 * sw) * (.45 + .55 * sw), W), meng(.215, .33, W)], [meng(-.6, -.15, W), meng(-.2, .5, W), .8], [meng(0, -.45, W), meng(.9, -.6 + .7 * sw, W), meng(-.2, -.4, W)], [.95, -.7, -.25]);
  }
  /* Instrumenten: plek en richting in de maat van het bovenlijf. basis() maakt van vooruit (z) en boven (y) een stand */
  const X_ = new V3(), Y_ = new V3(), Z_ = new V3(), basis = (uit, p, z, y) => { Z_.copy(z).normalize(); X_.crossVectors(y, Z_).normalize(); Y_.crossVectors(Z_, X_); return uit.makeBasis(X_, Y_, Z_).setPosition(p); };
  const vP = new V3(), vD = new V3(), vN = new V3(), sP = new V3(), sD = new V3(), sN = new V3(), VIA = { p: [.06, 1.45, .092], d: [.6, -.08, .8], n: [-.42, .88, .2] }, VIB = { p: [.13, .98, .2], d: [.15, .82, .3], n: [-.35, -.1, .9] };
  const mix3 = (uit, a, b, w) => uit.set(meng(a[0], b[0], w), meng(a[1], b[1], w), meng(a[2], b[2], w)), VS = .9;
  const instrument = (m, doel, op, neer) => { m.sw = klem(m.sw + klem(doel - m.sw, -S.dt * neer, S.dt * op), 0, 1); return glad(0, 1, m.sw); }; // rustig naar boven, rustig weer omlaag
  function violist(m, t, W, L, T) {
    const w = instrument(m, S.b ? 1 : 0, 1.7, 1.2), noot = L ? L.nootOp(T) : -1, n = noot >= 0 ? L.noten[noot] : null, klinkt = n && T < n[0] + n[1] + .06; H.hy = meng(H.hy, .42, w); H.hz = meng(H.hz, .1, w); H.hx = meng(H.hx, .17, w); H.romp += .06 * w * sin(T * .9) * (L ? 1 : 0); m.oogDicht = max(m.oogDicht, .3 * w);
    mix3(vP, VIB.p, VIA.p, w); mix3(vD, VIB.d, VIA.d, w).normalize(); mix3(vN, VIB.n, VIA.n, w); basis(m.p0 ||= new M4(), vP, vD, vN); m.p0.scale(v1.setScalar(VS)); const p0 = m.p0, op = (x, y, z, uit) => uit.set(x, y, z).applyMatrix4(p0), rX = X_.clone(), rY = Y_.clone(), rZ = Z_.clone();
    // plek op de strijkstok: van het einde van de vorige noot naar het einde van deze
    let s = .29; if (L && noot >= 0) { const van = noot ? L.stok[noot - 1] : .2, naar = L.stok[noot], u = klem((T - n[0]) / max(.06, n[1]), 0, 1); s = meng(van, naar, u < .12 ? u * u / .24 : u > .9 ? 1 - (1 - u) ** 2 / .2 - 0 : (u - .06) / .89); s = meng(van, naar, klem(glad(0, 1, u) * .35 + u * .65, 0, 1)); } if (m.vanLied !== S.id) { m.schuif = (m.stokplek ?? s) - s; m.vanLied = S.id; } m.schuif *= exp(-S.dt * 9); s += m.schuif; m.stokplek = s; m.streek = noot;
    const snaar = n ? klem((n[2] - L.laag) / (L.hoog - L.laag), 0, 1) : .5, kantel = (.5 - snaar) * .3; m.snaar = m.snaar === undefined ? kantel : m.snaar + (kantel - m.snaar) * (1 - exp(-S.dt * 12)); const ks_ = m.snaar;
    op(0, .058, .155, sP); sD.copy(rX).multiplyScalar(-cos(ks_)).addScaledVector(rY, -sin(ks_)); sN.copy(rY).multiplyScalar(cos(ks_)).addScaledVector(rX, -sin(ks_)); // de stok staat dwars op de snaren: sD wijst van de snaren naar haar rechterhand
    const lift = (klinkt ? 0 : .012) * w; v1.copy(sP).addScaledVector(sD, s).addScaledVector(sN, lift + .008 * VS); v2.set(-.29, .97, .22); v1.lerp(v2, 1 - w); v3.copy(sD).negate(); v4.set(.25, -.75, .6); v3.lerp(v4, 1 - w).normalize(); v4.copy(sN).lerp(v2.set(.2, .5, .6), 1 - w); // hand aan de slof
    m.p1 ||= new M4(); X_.copy(v3); Z_.crossVectors(X_, v4).normalize(); Y_.crossVectors(Z_, X_); m.p1.makeBasis(X_, Y_, Z_).setPosition(v1);
    // rechterhand boven op de stok, vingers erover; linkerhand onder de hals, vingers op de snaren
    const F = v2.copy(X_).multiplyScalar(.5).addScaledVector(Y_, -.62).addScaledVector(Z_, .1).normalize().toArray(), PP = v4.copy(X_).multiplyScalar(-.45).addScaledVector(Y_, -.7).addScaledVector(Z_, -.35).toArray(); v1.addScaledVector(v3, .01); zetHand(m, 0, [v1.x - F[0] * .082 + Y_.x * .012, v1.y - F[1] * .082 + Y_.y * .012, v1.z - F[2] * .082 + Y_.z * .012], F, PP, [-.75, -.62, -.25]);
    const pos = .43 - .07 * snaar + .004 * sin(T * 36) * (klinkt && n[1] > .35 ? 1 : 0); op(.034, -.012, pos, v1); const f1 = v2.copy(rX).multiplyScalar(-.32).addScaledVector(rY, .95).addScaledVector(rZ, .12).normalize().toArray(), p1 = v4.copy(rX).multiplyScalar(-.95).addScaledVector(rY, -.32).toArray(); zetHand(m, 1, [v1.x - f1[0] * .058, v1.y - f1[1] * .058, v1.z - f1[2] * .058], f1, p1, [.35, -1, -.05]);
  }
  function accordeonist(m, t, W, L, T) {
    let o = .05; if (L) { let i = 0; const Bg = L.balg; while (i < Bg.length - 2 && Bg[i + 1] <= T) i++; const u = klem((T - Bg[i]) / max(.3, Bg[i + 1] - Bg[i]), 0, 1), open = i % 2 ? 1 - u : u; o = .05 + .17 * (open + .05 * sin(u * PI * 2) * 0); m.frase = i; } m.balg = meng(m.balg ?? .05, T < 0 ? .05 : o, 1); const b = m.balg = meng(.05, o, W), n = L ? L.nootOp(T) : -1, noot = n >= 0 ? L.noten[n] : null, hg = noot ? klem((noot[2] - L.laag) / (L.hoog - L.laag), 0, 1) : .5; m.kl = m.kl === undefined ? hg : m.kl + (hg - m.kl) * (1 - exp(-S.dt * 16)); H.hx += .1 * W; H.hy = meng(H.hy, -.25, W * .7); H.buk -= .02; H.zij += .02 * (b - .12) * 4;
    const y = 1.165, z = .262, waaier = (b - .05) * .9; (m.p0 ||= new M4()).compose(v1.set(-.115, y, z), qA.setFromEuler(eA.set(-.04, .1, .06)), een); (m.p1 ||= new M4()).compose(v2.set(-.075 + .04 + b + .03, y - waaier * .16, z - waaier * .1), qC.setFromEuler(eA.set(-.04, -.1 - waaier * .8, -.05 - waaier * 1.1)), een);
    { const a = v3.set(.0375, 0, 0).applyMatrix4(m.p0), e = v4.set(-.0375, 0, 0).applyMatrix4(m.p1); X_.subVectors(e, a); const l = X_.length(); qA.slerp(qC, .5); Y_.set(0, 1, 0).applyQuaternion(qA); Z_.crossVectors(X_, Y_).normalize(); Y_.crossVectors(Z_, X_).normalize(); (m.p2 ||= new M4()).makeBasis(X_, Y_, Z_).setPosition(a); m.lang = l; }
    const druk = noot && T < noot[0] + .12 ? sin(klem((T - noot[0]) / .12, 0, 1) * PI) : 0, hy = y - .07 + .13 * (1 - m.kl); // hoge noten liggen onderaan het klavier
    v1.set(-.115, hy + .035 - .006 * druk, .085).applyMatrix4(mA.makeTranslation(0, 0, z)); zetHand(m, 0, [-.268, hy + .05, z + .055], [.72, -.28, .42 + .06 * druk], [.42, -.1, -.88], [-1, -.75, -.3]);
    v1.set(.055, -.0, -.055).applyMatrix4(m.p1); zetHand(m, 1, [v1.x + .012, v1.y + .005, v1.z - .02], [-.12, -.12, .98], [-.98, 0, -.1], [.9, -.75, -.35]);
  }
  const TRA = { p: [0, 1.5, .135], d: [0, -.1, 1], n: [0, 1, .1] }, TRB = { p: [-.12, 1.0, .2], d: [.62, .32, .42], n: [-.2, .95, -.1] }, GREEP = [[], [0, 1, 2], [0, 2], [1, 2], [0, 1], [0], [1], [], [1, 2], [0, 1], [0], [1]]; // welke ventielen omlaag bij welke noot
  function trompettist(m, t, W, L, T) {
    const n = L ? L.nootOp(T) : -1, N0 = n >= 0 ? L.noten[n] : null, volgt = L?.noten[n + 1], klinkt = N0 && T < N0[0] + N0[1] - .02; const rustLang = !klinkt && (!volgt || volgt[0] - T > 1.6), g_ = instrument(m, S.b && !rustLang ? 1 : 0, 2, 1.3); m.blaast = g_ > .97 && klinkt && W > .5 ? 1 : 0; H.hx = meng(H.hx, -.02, g_); H.hy = meng(H.hy, .06, g_); H.hz *= 1 - .6 * g_; H.buk -= .03 * g_ - .012 * (klinkt ? 1 : 0) * g_; // iets naar achter om te blazen, met adem op elke frase
    m.w0 = g_; mix3(vP, TRB.p, TRA.p, g_); mix3(vD, TRB.d, TRA.d, g_).normalize(); mix3(vN, TRB.n, TRA.n, g_); basis(m.p0 ||= new M4(), vP, vD, vN); m.trD = vD.clone(); m.trN = vN.clone(); const g = N0 && klinkt ? GREEP[((N0[2] - 46) % 12 + 12) % 12] : []; m.v ||= [0, 0, 0]; for (let j = 0; j < 3; j++) m.v[j] += ((Array.isArray(g) && g.includes(j) ? 1 : 0) - m.v[j]) * (1 - exp(-S.dt * 34)); m.greep = g;
  }
  function trompetHanden(m) { // pas als het mondstuk op de lippen ligt weten we waar de handen moeten zijn
    const p = m.p0, r = (x, y, z, uit) => uit.set(x, y, z).transformDirection(p), W0 = v1.set(-.058, -.062, .155).applyMatrix4(p), F0 = r(.12, .86, .28, v2), P0 = r(.96, -.12, .12, v3); const h = m.hd[0]; h.W.copy(W0); h.F.copy(F0); h.P.copy(P0); h.pool.set(-.85, -.7, -.15);
    const W1 = v1.set(.05, -.062, .165).applyMatrix4(p), F1 = r(-.25, .3, .75, v2), P1 = r(-.94, -.1, -.3, v3), e = m.hd[1]; e.W.copy(W1); e.F.copy(F1); e.P.copy(P1); e.pool.set(.85, -.7, -.15);
  }
  function klokkenist(m, t, W, L, T) {
    H.hx = meng(H.hx + .12, .36, W); H.buk += .05 * W; H.hy *= .4; m.oogLaag = .6 * W; m.oogDicht = max(m.oogDicht, .22 * W); m.kH = [0, 1].map(j => { const q = j ? 1 : -1; let x = q * .1, y = .1, z = .44; if (L) { const R = L.slag[j]; let a = 0, e = R.length; while (a < e) { const g = (a + e) >> 1; R[g][0] <= T ? a = g + 1 : e = g; } const V0 = R[a - 1], N1 = R[a], X = n => n ? staafX(Math.round(klem((n[2] - L.laag) / max(12, L.hoog - L.laag), 0, 1) * (STAAF - 1))) : q * .1, D1 = N1 ? N1[0] - T : 9, D0_ = V0 ? T - V0[0] : 9, gat = V0 && N1 ? N1[0] - V0[0] : 1.2, u = klem(D0_ / gat, 0, 1); x = meng(X(V0), X(N1 || V0), glad(.12, .7, u)); y = .012 + min(.13, .05 + gat * .12) * (glad(0, .13, D0_)) * glad(0, .11, D1); if (D0_ > 1.4 && D1 > 1.4) y = .1; m.tik = m.tik || [9, 9]; m.tik[j] = min(D0_, D1); } return [x, y, z, W]; });
  }
  const W_ = new V3();
  function klokkenHanden(m, RM) { // de standaard staat stil op de grond, het lijf wiegt: reken de slag om naar het bovenlijf
    mI.copy(RM).invert().multiply(m.wortel); for (const j of [0, 1]) { const q = j ? 1 : -1, [x, y, z, w] = m.kH[j]; v1.set(meng(q * .13, x, w), 1.03 + meng(.1, y, w), z).applyMatrix4(mI); v2.set(-q * .22 + (x * -.25), -.42 - y * -2.2, .86).normalize(); const st = m['p' + (j + 1)] ||= new M4(); basis(st, v3.copy(v1).addScaledVector(v2, -.245), v2, v4.set(0, 1, .2)); W_.copy(v1).addScaledVector(v2, -.245 - .05); zetHand(m, j, [W_.x + Y_.x * .024, W_.y + Y_.y * .024, W_.z + Y_.z * .024], [v2.x, v2.y - .1, v2.z], [-q * .3, -.92, -.25], [q * .75, -.8, -.4]); }
  }

  /* ---------- Na het tekenen: armen, handen, ogen en wat ze vasthouden ---------- */
  const R1 = .28, R2 = .25, aS = new V3(), aE = new V3(), aW = new V3(), aU = new V3(), aV = new V3(), aN = new V3(), aK = new V3(), buiten = (p, br) => { if (p.y > 1.38 || p.y < .78) return 1; const u = klem((p.y - .8) / .5, 0, 1); return (p.x / (br - .02 * u)) ** 2 + (p.z / .19) ** 2; };
  function arm(m, j, RM) { // van schouder over elleboog naar pols, in de maat van het bovenlijf
    const h = m.hd[j], q = j ? 1 : -1, b = B[m.nr]; aS.set(q * (m.vrouw || m.kind ? .168 : .178), 1.335, 0); aU.subVectors(h.W, aS); const l0 = aU.length(), l = klem(l0, .12, (R1 + R2) * .975); m.reik ||= [0, 0]; m.reik[j] = l0 / (R1 + R2); aU.multiplyScalar(1 / (l0 || 1)); aW.copy(aS).addScaledVector(aU, l); const u = (R1 * R1 - R2 * R2 + l * l) / (2 * l), hh = sqrt(max(0, R1 * R1 - u * u));
    aV.copy(h.pool).addScaledVector(aU, -h.pool.dot(aU)).normalize(); aK.crossVectors(aU, aV); const kt = sign(aK.x * q) || 1; for (let i = 0; i < 20; i++) { const a = i * .08 * kt; aN.copy(aV).multiplyScalar(cos(a)).addScaledVector(aK, sin(a)); aE.copy(aS).addScaledVector(aU, u).addScaledVector(aN, hh); if (buiten(aE, .25) >= 1) break; } m.elb ||= [new V3(), new V3()]; m.elb[j].copy(aE);
    const been = (uit, van, naar) => { Y_.subVectors(van, naar).normalize(); X_.set(1, 0, 0).addScaledVector(Y_, -Y_.x); if (X_.lengthSq() < .02) X_.set(0, 0, 1).addScaledVector(Y_, -Y_.z); X_.normalize(); Z_.crossVectors(X_, Y_); uit.makeBasis(X_, Y_, Z_).setPosition(van).premultiply(RM); }; been(b[2 + j], aS, aE); been(b[4 + j], aE, aW);
    Y_.copy(h.F).normalize().negate(); X_.copy(h.P).multiplyScalar(-q); X_.addScaledVector(Y_, -X_.dot(Y_)).normalize(); Z_.crossVectors(X_, Y_); mA.makeBasis(X_, Y_, Z_).setPosition(aW); m.handM ||= [new M4(), new M4()]; m.handM[j].copy(mA); b[6 + j].copy(mA).premultiply(RM);
  }
  const D_ = [0, 0, 0, 0], KLV = [0, 0, 0];
  function na(m) {
    const b = B[m.nr], RM = b[0], KM = b[1], i = m.nr, dt = S.dt, L = lied(), W = S.W; m.wortel ||= new M4(); m.wortel.compose(v1.set(m.x, m.vloer + .04, m.z), qA.setFromEuler(eA.set(0, m.ry, 0)), v2.setScalar(m.s)); for (let j = D0; j < NB; j++) b[j].makeScale(0, 0, 0);
    if (m.taak === 'trompet') { if (m.w0 > 0) { mI.copy(RM).invert().multiply(KM); const Sx = m.mondSpec; v1.set(0, Sx.y - .002, Sx.z + .004).applyMatrix4(mI); v3.setFromMatrixPosition(m.p0).lerp(v1, m.w0); v4.set(0, -.05, 1).transformDirection(mI); m.trD.lerp(v4, m.w0).normalize(); v4.set(0, 1, .05).transformDirection(mI); m.trN.lerp(v4, m.w0); basis(m.p0, v3, m.trD, m.trN); } trompetHanden(m); }
    if (m.taak === 'klokken') klokkenHanden(m, RM);
    arm(m, 0, RM); arm(m, 1, RM);
    if (m.taak === 'zingt') { X_.set(-1, 0, 0); Y_.set(0, .78, .62); Z_.set(0, .62, -.78); mA.makeBasis(X_, Y_, Z_).setPosition(...m.boek); /* het boek ligt in de hand: het schuift mee als de arm niet verder kan */ b[D0].multiplyMatrices(RM, mA); }
    else if (m.taak === 'viool') { b[D0].multiplyMatrices(RM, m.p0); b[D0 + 1].multiplyMatrices(RM, m.p1); }
    else if (m.taak === 'accordeon') { b[D0].multiplyMatrices(RM, m.p0); b[D0 + 1].multiplyMatrices(RM, m.p1); mA.copy(m.p2); b[D0 + 2].multiplyMatrices(RM, mA); }
    else if (m.taak === 'trompet') { b[D0].multiplyMatrices(RM, m.p0); for (let j = 0; j < 3; j++) b[D0 + 1 + j].copy(b[D0]).multiply(mA.makeTranslation(0, -.0085 * m.v[j], 0)); }
    else if (m.taak === 'klokken') { b[D0].copy(m.wortel); for (const j of [0, 1]) b[D0 + 1 + j].multiplyMatrices(RM, m['p' + (j + 1)]); }
    else if (m.taak === 'dirigent') { b[D0].copy(b[6]).multiply(mA.makeRotationX(HP * .92)); b[D0].multiply(mC.makeTranslation(.02, .0, .075)); }
    if (m.taak === 'zingt' || m.taak === 'luistert') { // de lantaarn slingert na: een slinger aan een bewegende hand
      const sl = m.sl; v1.set(.026, -.066, 0).applyMatrix4(b[6]); if (dt > .3 || sl.n < 2 || v1.distanceTo(sl.p) > .5) { sl.v.set(0, 0, 0); if (!sl.n) sl.a = [0, 0], sl.w = [0, 0]; } else if (dt > 1e-5) { v2.subVectors(v1, sl.p).divideScalar(dt); v3.subVectors(v2, sl.v).divideScalar(dt).clampLength(0, 6); sl.v.copy(v2); const h = dt / 4, L_ = .2; for (let s = 0; s < 4; s++) [v3.x, v3.z].forEach((a, j) => { sl.w[j] += (-9.8 / L_ * sin(sl.a[j]) - a / L_ * .55 - 2.4 * sl.w[j]) * h; sl.a[j] = klem(sl.a[j] + sl.w[j] * h, -.5, .5); }); } sl.n++; sl.p.copy(v1);
      b[D0 + 1].compose(v1, qA.setFromEuler(eA.set(-sl.a[1], 0, sl.a[0])).multiply(qC.setFromEuler(eA.set(0, m.pr + HP * 0, 0))), v2.setScalar(m.s * (m.kind ? 1.12 : 1))); const g = dragers.indexOf(m); v3.set(0, -.2, 0).applyMatrix4(b[D0 + 1]); gP.setXYZ(g, v3.x, v3.y, v3.z); }
    // ogen: leden dicht of half dicht, de blik omlaag naar het boek
    const kY = MY + .0075, kZ = .0815; b[LID].copy(KM).multiply(mA.makeTranslation(0, kY, kZ)).multiply(mC.makeRotationX(1.02 * klem(m.oogDicht, 0, 1))).multiply(mA.makeTranslation(0, -kY, -kZ)); b[OOG].copy(KM).multiply(mA.makeTranslation(0, kY, kZ)).multiply(mC.makeRotationX(.34 * m.oogLaag)).multiply(mA.makeTranslation(0, -kY, -kZ));
    // mond: zingen op de klank, blazen met getuite lippen, en anders een rustige glimlach
    const show = kshow.aan && S.id?.startsWith('show'); let vlug = false; if (m.taak === 'trompet' && m.w0 > .5) { D_[0] = .02; D_[1] = m.blaast ? .56 : .64; D_[2] = 0; D_[3] = 1; }
    else if ((m.taak === 'zingt' || m.taak === 'dirigent') && L && speelt() && W > .3 && L.gezongen && !(L.deelOp(S.t).zang === 'solo' && m.naam !== 'Sopraan')) { const later = ((i * 7) % 8) / 7 * .04, U = L.mondOp(S.t + .03 - later, S.uit); KLV[0] = U[1]; KLV[1] = U[2]; KLV[2] = U[3]; const kr = m.taak === 'dirigent' ? .6 : .86 + .05 * ((i * 3) % 5); if (U[4] > 0) { D_[0] = .16 + .03 * (i % 3); D_[1] = .94; D_[2] = .1; D_[3] = .2; } else PRAAT(klem(U[0] * kr * 1.08, 0, 1), KLV, .35 + .12 * (i % 3), D_); D_[1] *= .97 + .02 * ((i * 5) % 4); vlug = true; }
    else DICHT(show ? .95 : .7 + .1 * (i % 4), D_);
    const s = volgMond(m.st, D_, min(dt, .1), vlug); MO.zet(i, KM, s[0], s[1], s[2], s[3]); m.mondNu = s;
    { const o = i * (NB * 12 + 4); bot[o + NB * 12] = s[0]; for (let j = 0; j < NB; j++) { const e = b[j].elements, p = o + j * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) bot[p + r * 4 + c] = e[c * 4 + r]; } if (m.taak === 'accordeon') { /* de balg rekt in de lengte: x-as is al zo lang als het gat */ } }
  }
  const alles = [lijf, dassen, glas, MO.mesh, vlek, gloed];
  function beurt() { // hoeveel tijd er te tekenen valt; 0 = niet in beeld of deze beurt overgeslagen
    const weg = k.verborgen(), d = hypot(camera.position.x - KX, camera.position.z - KZ, camera.position.y), zie = !weg && (k.inZicht(KX, 1.3, KZ, 3.6) || S.altijd); groep.visible = !weg; for (const m of alles) m.visible = zie; S.ver = d > (S.ver ? 15 : 17); lijf.visible = dassen.visible = MO.mesh.visible = zie && !S.ver; lijfV.visible = dassenV.visible = zie && S.ver; if (!zie) { S.dtA = min(S.dtA, .5); return 0; }
    S.beeld++; if (!S.altijd && S.dtA < .1 && d > 24 && S.beeld % (d > 55 ? 3 : 2)) return 0; S.dt = S.dtA; S.dtA = 0; const nacht = k.nacht(); uKoor.value = .3 * nacht.lamp * (1 - .2 * nacht.ster); matL.color.setScalar(1.15 * nacht.lamp); return S.dt || 1e-4;
  }
  function klaar() { tex.needsUpdate = true; vlek.instanceMatrix.needsUpdate = true; gP.needsUpdate = true; }

  /* ---------- Bediening ---------- */
  const API = {
    volk, groep, houding, na, klaar, beurt, stap, liedVan, S, MO, bot: B, plek: { x: KX, z: KZ, ry: KRY, h: KOORPLEK.h, R: KOORPLEK.R },
    get zingt() { return !!S.film || k.voor() === 'koor'; }, get tijd() { return S.t; }, set tijd(t) { if (S.film) S.film.t = t; S.t = t; }, get duur() { return liedVan('koor').duur; }, get lied() { return S.id; }, get wieg() { return wiegt(); },
    // zing(true) speelt muziek/koor.mp3. zing(true, { klok: 0 }) loopt zonder geluid op de tijd van werkBij(dt), voor een opname; met vast: true zet je koor.tijd zelf. lied = 'koor', 'kerknacht', 'jingle' ...
    zing(aan = true, { klok, vast = false, lied: id = 'koor' } = {}) { if (!aan) { if (S.film) S.film = null; else if (k.voor() === 'koor') k.stop(); return; } if (klok !== undefined) { S.film = { id, t: klok, vast }; S.id = id; S.t = klok; S.W = max(S.W, .001); } else { S.film = null; k.speel(); } },
    // camera: p = plaats, d = waar ze naar kijkt, breed = 1 is het wijde beeld van de kramen. Getest op 393x750
    camera: (() => { const w = (x, y, z) => { const [a, c] = wereld(x, z); return [a, y, c]; }; return { halte: { p: w(0, 2.45, 5.0), d: w(0, 1.42, 0), breed: 1 }, breed: { p: w(.35, 2.5, 5.6), d: w(0, 1.5, 0), breed: 1 }, dicht: { p: w(.35, 1.9, 2.95), d: w(-.05, 1.42, -.2), breed: .3 }, zangers: { p: w(1.1, 1.8, 2.2), d: w(-.25, 1.52, -.2), breed: .2 }, viool: { p: w(-.6, 1.65, 2.5), d: w(-1.3, 1.35, .9), breed: 0 }, klokken: { p: w(.55, 1.75, 2.7), d: w(1.25, 1.15, 1), breed: 0 }, accordeon: { p: w(1.95, 1.65, 1.7), d: w(2.03, 1.25, -.3), breed: 0 }, trompet: { p: w(-1.75, 1.7, 1.55), d: w(-2, 1.4, -.25), breed: 0 }, dirigente: { p: w(.9, 1.75, .95), d: w(-.5, 1.45, 1.7), breed: 0 } }; })()
  };
  return API;
}
