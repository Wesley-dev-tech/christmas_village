// De versiering van de grote kerstbomen, op de markt en in het elfendorp: glazen ballen met een kapje en een haakje, strikken van gevouwen lint, zuurstokken,
// peperkoek met glazuur, belletjes, dennenappels en houten speelgoed. Elke vorm wordt een keer gemaakt en daarna telkens opnieuw opgehangen
const { sin, cos, PI, floor } = Math, TAU = PI * 2, HP = PI / 2, meng = (a, b, t) => a + (b - a) * t;

const BASIS = new WeakMap(); // van welk gewoon materiaal een glansmateriaal gemaakt is: daar maakt zetGlans ook de naalden van
// Glas en gepolijst metaal: weerspiegelt de sneeuw, de lucht en de lampjes, met een helder raampje licht erop
export function maakGlans(basis) {
  const m = basis.clone(), eerst = basis.onBeforeCompile, sleutel = basis.customProgramCacheKey(); m.roughness = .22; m.metalness = .12;
  m.onBeforeCompile = (s, r) => { eerst.call(basis, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 kV=normalize(vViewPosition), kR=reflect(-kV,normal), kW=inverseTransformDirection(kR,viewMatrix); float rand=pow(1.-clamp(dot(normal,kV),0.,1.),3.), op=smoothstep(-.35,.75,kW.y);
  vec3 om=mix(vec3(.5,.27,.15),vec3(.26,.33,.52),op); float raam=smoothstep(.93,.975,dot(kR,normalize(vec3(-.42,.52,.74)))), klein=smoothstep(.975,.992,dot(kR,normalize(vec3(.55,-.2,.8)))), onder=smoothstep(.2,-.9,kW.y)*(1.-rand);
  totalEmissiveRadiance+=diffuseColor.rgb*(.2+.34*op)+om*(.03+.5*rand)+diffuseColor.rgb*vec3(1.,.62,.36)*onder*.5+vec3(1.,.95,.86)*(raam*.8+klein*.22); }`); };
  m.customProgramCacheKey = () => sleutel + '-glans'; BASIS.set(m, basis); return m;
}

// Takken, lint en koekjes die meeglimmen met de lichtjes ertussen
export function maakWarm(basis, sterk = .3) {
  const m = basis.clone(), eerst = basis.onBeforeCompile, sleutel = basis.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { eerst.call(basis, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.6)*${sterk.toFixed(2)};`); };
  m.customProgramCacheKey = () => sleutel + '-warm' + sterk; return m;
}

// een ster met schuine vlakken, zoals van geslepen glas: twee vormen, de lichte en de donkere kanten
export function sterVlakken(THREE, R, r, dik) { const L = [[], []], q = Array.from({ length: 10 }, (_, i) => { const h = i / 10 * TAU, s = i % 2 ? r : R; return [sin(h) * s, cos(h) * s, 0]; }); for (const z of [1, -1]) for (let i = 0; i < 10; i++) { const a = q[i], c = q[(i + 1) % 10]; L[i % 2].push(...(z > 0 ? [0, 0, dik, ...c, ...a] : [0, 0, -dik, ...a, ...c])); } return L.map(l => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); return g; }); }

export function maakSier({ THREE, b, glans }) { // b = de gewone bouwer, glans = de bouwer voor alles wat blinkt
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), vorm = (L, dicht = true) => { const s = new THREE.Shape(); s.setFromPoints(L.map(([x, y]) => new THREE.Vector2(x, y))); if (dicht) s.closePath(); return s; };
  const GOUD = '#d9a336', ROOD = '#c8142a', WIT = '#fbf4ea';
  // een lint met breedte langs een lijn, aan twee kanten te zien
  const lint = (P, br, n = 18, r = [0, 0, 1]) => { const c = new THREE.CatmullRomCurve3(P), L = []; let oud = null; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), w = br(i / n), a = [p.x - r[0] * w, p.y - r[1] * w, p.z - r[2] * w], z = [p.x + r[0] * w, p.y + r[1] * w, p.z + r[2] * w]; if (oud) { L.push(...oud[0], ...a, ...z, ...oud[0], ...z, ...oud[1]); L.push(...oud[0], ...z, ...a, ...oud[0], ...oud[1], ...z); } oud = [a, z]; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.computeVertexNormals(); return g; };
  const buis = (P, r, n = 24, dicht = false, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, dicht), n, r, m, dicht), plaat = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -d / 2);
  const omtrek = (L, z, r = .007) => buis(L.map(([x, y]) => V(x, y, z)), r, L.length * 3, true, 4);

  /* ---- de vormen, een keer gemaakt ---- */
  const BOL = new THREE.SphereGeometry(1, 20, 14), KAP = new THREE.CylinderGeometry(.2, .24, .2, 12), DRUP = new THREE.LatheGeometry([[0, -1.5], [.07, -1.25], [.3, -.95], [.72, -.5], [.95, -.05], [.88, .4], [.55, .78], [.22, .95], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 18), BAND = new THREE.TorusGeometry(1.0, .045, 5, 24);
  const stok = (() => { const c = new THREE.CatmullRomCurve3([V(0, -.24), V(0, -.1), V(0, .06), V(.012, .13), V(.06, .175), V(.115, .16), V(.135, .11), V(.135, .07)]), g = new THREE.TubeGeometry(c, 54, .024, 10).toNonIndexed(), p = g.attributes.position, u = g.attributes.uv, D = [[], []]; for (let i = 0; i < p.count; i += 3) { const x = (u.getX(i) + u.getX(i + 1) + u.getX(i + 2)) / 3, y = (u.getY(i) + u.getY(i + 1) + u.getY(i + 2)) / 3, k = floor((x * 7 + y) * 2 + 40) % 2; for (let j = 0; j < 3; j++) D[k].push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); } return D.map(L => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); q.computeVertexNormals(); return q; }); })();
  // peperkoekmannetje, hart en ster: de omtrek van het deeg, en het glazuur er net binnen
  const rondje = (x, y, r, a, z, n) => Array.from({ length: n }, (_, i) => { const h = meng(a, z, i / (n - 1)); return [x + sin(h) * r, y + cos(h) * r]; });
  const MAN = [...rondje(0, .12, .075, -2.55, 2.55, 13), ...rondje(.135, .012, .034, .1, 2.9, 5), [.07, -.04], ...rondje(.072, -.175, .038, 1.0, 4.2, 6), [0, -.1], ...rondje(-.072, -.175, .038, 2.1, 5.3, 6), [-.07, -.04], ...rondje(-.135, .012, .034, 3.4, 6.2, 5)];
  const HARTJE = Array.from({ length: 26 }, (_, i) => { const t = i / 26 * TAU; return [.0098 * 16 * sin(t) ** 3 * .8, .0098 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * .8]; }), STERRE = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .072 : .145, h = i / 10 * TAU; return [sin(h) * r, cos(h) * r]; }), krimp = (L, f, y0 = 0) => L.map(([x, y]) => [x * f, y0 + (y - y0) * f]);
  const koek = [[MAN, null], [HARTJE, krimp(HARTJE, .74)], [STERRE, krimp(STERRE, .7)]].map(([L, G]) => ({ deeg: plaat(vorm(L), .035), glazuur: G && omtrek(G, .027) })), stip = new THREE.SphereGeometry(.013, 6, 4), lach = buis([V(-.03, .1, .026), V(0, .086, .028), V(.03, .1, .026)], .005, 6, false, 4), pols = [[-.125, .012, 1], [.125, .012, 1], [-.075, -.155, 0], [.075, -.155, 0]].map(([x, y, s]) => buis(s ? [V(x, y - .03, .026), V(x + .008, y, .028), V(x, y + .03, .026)] : [V(x - .03, y, .026), V(x, y + .008, .028), V(x + .03, y, .026)], .006, 5, false, 4));
  // strik: twee lussen, twee slippen en een knoop
  const lus = s => lint([V(0, 0, .02), V(s * .08, .035, .075), V(s * .19, .06, .085), V(s * .265, .05, .04), V(s * .2, .035, -.01), V(s * .09, .015, -.005), V(0, 0, 0)], t => .024 + .062 * sin(PI * t) ** .8, 26, [s * -.12, .95, .28]), slip = s => lint([V(0, -.02, .03), V(s * .045, -.12, .05), V(s * .1, -.22, .03), V(s * .13, -.34, .05)], t => .03 + .04 * t, 12, [.94, s * .3, .12]), STRIK = [lus(-1), lus(1), slip(-1), slip(1)], KNOOP = new THREE.SphereGeometry(.05, 10, 8).scale(1, 1.05, 1);
  const BEL = new THREE.LatheGeometry([[.118, -.15], [.106, -.13], [.09, -.07], [.082, 0], [.062, .05], [.03, .075], [0, .08]].map(([x, y]) => new THREE.Vector2(x, y)), 18), KLEPEL = new THREE.SphereGeometry(.028, 8, 6);
  const schub = new THREE.SphereGeometry(1, 6, 4);
  // hobbelpaard, uit een plankje gezaagd
  const PAARD = [[-.17, -.02], [-.175, .06], [-.1, .075], [0, .06], [.045, .09], [.07, .17], [.1, .205], [.115, .19], [.17, .155], [.19, .125], [.175, .1], [.13, .11], [.115, .06], [.115, -.01], [.135, -.13], [.1, -.135], [.07, -.03], [-.07, -.03], [-.1, -.135], [-.135, -.13], [-.125, -.03]], paard = plaat(vorm(PAARD), .05), schommel = [-.028, .028].map(z => buis([V(-.22, -.1, z), V(-.12, -.155, z), V(0, -.17, z), V(.12, -.155, z), V(.22, -.1, z)], .012, 12, false, 5)), manen = buis([V(.02, .1, 0), V(.045, .165, 0), V(.085, .21, 0)], .022, 8, false, 6), zadel = plaat(vorm([[-.05, .05], [-.045, .085], [0, .075], [.03, .09], [.035, .03], [0, -.02], [-.03, -.02]]), .062);
  const TROM = new THREE.CylinderGeometry(.1, .1, .14, 16), HOEP = new THREE.TorusGeometry(.102, .011, 5, 18).rotateX(HP), zigzag = buis(Array.from({ length: 16 }, (_, i) => V(sin(i / 16 * TAU) * .104, i % 2 ? .055 : -.055, cos(i / 16 * TAU) * .104)), .005, 48, true, 3);

  const DING = [
    () => { b.geo(stok[0], ROOD); b.geo(stok[1], WIT); },
    () => { b.geo(koek[0].deeg, '#8f4f22'); for (const [x, y] of [[-.026, .135], [.026, .135]]) b.geo(stip, WIT, x, y, .026); b.geo(lach, WIT); for (const p of pols) b.geo(p, WIT); for (const y of [.01, -.045]) b.geo(stip, ROOD, 0, y, .028); },
    () => { for (const g of STRIK) b.geo(g, '#c01226'); b.geo(KNOOP, '#a50f20', 0, 0, .01); },
    () => { glans.geo(BEL, GOUD); glans.geo(KLEPEL, '#a87418', 0, -.155, 0); for (const g of STRIK) b.geo(g, '#c01226', 0, .1, .02, { schaal: [.5, .5, .5] }); },
    () => { for (let r = 0; r < 7; r++) { const n = [4, 6, 7, 7, 6, 5, 3][r], y = -.13 + r * .038, w = [.035, .058, .068, .066, .056, .042, .024][r]; for (let i = 0; i < n; i++) { const h = (i + .5 * (r % 2)) / n * TAU; b.geo(schub, r % 2 ? '#6b4426' : '#7d5230', sin(h) * w, y, cos(h) * w, { schaal: [.027, .013, .036], ry: h, rx: 0 }); } } b.cil(.03, .055, .22, 0, -.13, 0, '#4d2f1a', 8); },
    () => { b.geo(koek[1].deeg, '#8f4f22'); b.geo(koek[1].glazuur, WIT); for (const [x, y] of [[0, .03], [-.03, .0], [.03, 0]]) b.geo(stip, ROOD, x, y, .026); },
    () => { b.geo(paard, '#b8202c'); b.geo(manen, '#f0dfb8'); b.geo(zadel, '#1d5f9c'); for (const g of schommel) b.geo(g, '#e2c58c'); for (const z of [-.03, .03]) b.geo(stip, '#241a16', .13, .155, z); },
    () => { b.geo(koek[2].deeg, '#8f4f22'); b.geo(koek[2].glazuur, WIT); b.geo(stip, ROOD, 0, 0, .026); },
    () => { b.geo(TROM, '#1f5fae'); for (const y of [-.066, .066]) glans.geo(HOEP, GOUD, 0, y, 0); b.geo(zigzag, '#f0dfb8'); b.cil(.094, .094, .008, 0, .066, 0, '#f3e6cd', 16); }
  ], M = new THREE.Matrix4();
  const zet = (x, y, z, a, maat, fn) => b.met(x, y, z, a, () => { const oud = b.m, oudG = glans.m; b.m = oud.clone().multiply(M.makeScale(maat, maat, maat)); glans.m = b.m; fn(); b.m = oud; glans.m = oudG; });
  return {
    // zet ding i op [x, y, z] tussen de takken, met het gezicht naar buiten (hoek a) en een beetje achterover, zoals de boom zelf
    ding(i, x, y, z, a, maat, kip = .16) { b.met(x, y, z, a, () => zet(0, 0, 0, 0, maat, DING[i]), -kip); },
    // een glazen bal met straal d en een klein gouden kapje
    bal(i, x, y, z, d, kleur) { zet(x, y, z, i * 1.7, d, () => { const druppel = i % 11 === 4; glans.geo(druppel ? DRUP : BOL, kleur); if (i % 5 === 1 && !druppel) glans.geo(BAND, '#d9a336', 0, 0, 0, { rx: HP }); glans.geo(KAP, '#d9a336', 0, 1.0, 0); }); }
  };
}

// Alles wat glanst in een mesh. Van ver vallen de parels, de kapjes en de belletjes weg: die zijn daar kleiner dan een beeldpunt
export function zetGlans(THREE, glans, ouder, mat, dichtbij = 34) {
  const straal = g => { if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius; }; glans.vast.sort((p, q) => straal(q) - straal(p));
  const tel = g => (g.index || g.attributes.position).count; let veel = 0, alles = 0; for (const g of glans.vast) { if (straal(g) > .1) veel += tel(g); alles += tel(g); }
  if (glans.naald) { const { g, veel, gloed } = glans.naald, n = new glans.constructor(), hoek = new THREE.Vector3(), totaal = g.index.count; g.userData.id = -1; n.vast.push(g); const t = n.klaar(ouder, true, maakNaaldMat(THREE, BASIS.get(mat) || mat, gloed)).vast; t.geometry.computeBoundingSphere(); glans.naald = null; t.name = 'naalden';
    t.onBeforeRender = (r, sc, cam, q) => { const ver = hoek.copy(q.boundingSphere.center).applyMatrix4(t.matrixWorld).distanceTo(cam.position) - q.boundingSphere.radius; q.setDrawRange(0, ver > dichtbij * 1.4 ? veel : totaal); }; }
  const m = glans.klaar(ouder, true, mat).vast, plek = new THREE.Vector3(); m.castShadow = false; m.geometry.computeBoundingSphere(); // de takken geven de schaduw al
  m.onBeforeRender = (r, sc, cam, g) => { const ver = plek.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld).distanceTo(cam.position) - g.boundingSphere.radius; g.setDrawRange(0, ver > dichtbij ? veel : alles); };
  return m;
}

/* ---------- De naalden: een takje en een topje, een keer getekend op een klein doek ---------- */
// Links een takje (de voet boven, de punt onder), rechtsboven een topje recht van voren, rechtsonder een hoekje schors. De kleinere versies houden evenveel naald over als de grote: van ver wordt de boom niet kaal
let naaldBeeld = null;
function maakNaalden(THREE) {
  if (naaldBeeld) return naaldBeeld;
  const N = 256, doek = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d', { willReadFrequently: true }); }, kl = doek(), al = doek(), T = n => { const q = sin(n * 57.31 + 2.7) * 24634.6345; return q - floor(q); };
  kl.fillStyle = '#4d8a58'; kl.fillRect(0, 0, N, N); al.fillStyle = '#000'; al.fillRect(0, 0, N, N);
  const naald = (x, y, h, l, b, licht, krom) => { const dx = sin(h), dy = cos(h), mx = x + dx * l * .5 + dy * krom, my = y + dy * l * .5 - dx * krom, ex = x + dx * l, ey = y + dy * l, vorm = g => { g.beginPath(); g.moveTo(x - dy * b * .3, y + dx * b * .3); g.quadraticCurveTo(mx - dy * b, my + dx * b, ex, ey); g.quadraticCurveTo(mx + dy * b, my - dx * b, x + dy * b * .3, y - dx * b * .3); g.closePath(); g.fill(); };
    const v = kl.createLinearGradient(x, y, ex, ey), t = q => `rgb(${q.map(w => Math.round(Math.min(255, w * licht))).join()})`; v.addColorStop(0, t([44, 88, 52])); v.addColorStop(.6, t([74, 134, 80])); v.addColorStop(1, t([124, 182, 116])); kl.fillStyle = v; vorm(kl); al.fillStyle = '#fff'; al.lineWidth = .7; al.strokeStyle = '#fff'; vorm(al); al.stroke();
    kl.strokeStyle = t([126, 182, 128]); kl.lineWidth = .7; kl.beginPath(); kl.moveTo(x, y); kl.quadraticCurveTo(mx, my, ex, ey); kl.stroke(); };
  const twijg = (x, y0, y1, b0, b1) => { for (const [g, k] of [[kl, '#8a6240'], [al, '#fff']]) { g.fillStyle = k; g.beginPath(); g.moveTo(x - b0, y0); g.lineTo(x + b0, y0); g.lineTo(x + b1, y1); g.lineTo(x - b1, y1); g.fill(); } };
  // het takje: eerst de donkere naalden eronder, dan de twijg, dan de lichte erop
  for (let laag = 0; laag < 2; laag++) { if (laag) twijg(64, 0, 214, 3.2, 1.6); for (let i = 0; i < 44; i++) for (const k of [-1, 1]) { const n = i * 2 + (k > 0) + laag * 200, y = 1 + i * 5 + T(n) * 3, u = y / 222, l = (laag ? 50 : 60) * (.84 + .3 * T(n + 30)) * (u < .7 ? 1 : 1 - (u - .7) * 1.15), h = k * (1.02 - .5 * u ** 2.2 + (T(n + 60) - .5) * .26 - laag * .12); naald(64 + k * 1.5, y, h, Math.min(l, 60 / Math.abs(sin(h))), 2.5, laag ? 1 : .66, -k * (2 + 4 * T(n + 90))); } }
  for (let i = 0; i < 9; i++) naald(64, 212, (i - 4) * .15, 40 - Math.abs(i - 4) * 2, 2.3, 1.1, (i - 4) * .5);
  // het topje, recht van voren: een ster van naalden rond een knopje
  for (let laag = 0; laag < 3; laag++) for (let i = 0; i < 17; i++) { const n = 500 + laag * 40 + i, h = (i + T(n) * .7 + laag * .33) / 17 * TAU; naald(192 + sin(h) * 3, 64 + cos(h) * 3, h, [59, 48, 32][laag] * (.8 + .24 * T(n + 9)), 2.6, [.62, .86, 1.12][laag], (T(n + 5) - .5) * 5); }
  for (const [g, k] of [[kl, '#b98a58'], [al, '#fff']]) { g.fillStyle = k; g.beginPath(); g.arc(192, 64, 4.5, 0, TAU); g.fill(); }
  // schors
  kl.fillStyle = '#7a5436'; kl.fillRect(192, 192, 64, 64); al.fillStyle = '#fff'; al.fillRect(192, 192, 64, 64);
  const K = kl.getImageData(0, 0, N, N).data, A = al.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4); for (let i = 0; i < d.length; i += 4) { d[i] = K[i]; d[i + 1] = K[i + 1]; d[i + 2] = K[i + 2]; d[i + 3] = A[i]; }
  const dek = (q, f) => { let n = 0; for (let i = 3; i < q.length; i += 4) if (q[i] * f > 127) n++; return n / (q.length / 4); }, doel = dek(d, 1), lagen = [{ data: d, width: N, height: N }];
  for (let w = N / 2, ruw = d; w >= 1; w /= 2) { const q = new Uint8Array(w * w * 4), W = w * 2; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const L = [0, 4, W * 4, W * 4 + 4].map(o => (y * 2 * W + x * 2) * 4 + o); let som = 0; for (const i of L) som += ruw[i + 3]; const o = (y * w + x) * 4; for (let c = 0; c < 3; c++) { let v = 0; for (const i of L) v += ruw[i + c] * (ruw[i + 3] + 1); q[o + c] = v / (som + 4); } q[o + 3] = som / 4; }
    ruw = q; let a = 1, z = 6; for (let i = 0; i < 12; i++) { const f = (a + z) / 2; if (dek(q, f) < doel) a = f; else z = f; } const uit = q.slice(); for (let i = 3; i < uit.length; i += 4) uit[i] = Math.min(255, uit[i] * a); lagen.push({ data: uit, width: w, height: w }); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.mipmaps = lagen; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  return naaldBeeld = t;
}
// Het materiaal van de naalden: geknipt op het beeld, zonder doorzichtigheid, en van voren en van achteren even licht
function maakNaaldMat(THREE, basis, gloed) {
  const m = basis.clone(), eerst = basis.onBeforeCompile, sleutel = basis.customProgramCacheKey(), uGloed = { value: gloed }; m.map = maakNaalden(THREE); m.alphaTest = .5; m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.roughness = .74;
  m.onBeforeCompile = (s, r) => { eerst.call(basis, s, r); s.uniforms.uGloed = uGloed; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGloed;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal), nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.6)*uGloed;'); };
  m.customProgramCacheKey = () => sleutel + '-naald'; return m;
}

/* ---------- De hele boom: honderden takken rond een donkere kern, en alles wat erin hangt ---------- */
// y0 en y1 = onderkant en top, R0 = straal onderaan, s = schaal van tak en versiering, licht = zet een lampje, kleuren = van de ballen, extra = ook houten speelgoed
export function bouwPronkboom({ THREE, b, glans, y0, y1, R0, s, licht, kleuren, extra = false }) {
  const H = y1 - y0, toeval = n => { const q = sin(n * 91.7 + 4.1) * 43758.5453; return q - floor(q); }, straal = y => { const t = Math.min(1, Math.max(0, (y - y0) / H)); return R0 * ((1 - t) ** .86 * .97 + .03); }, sier = maakSier({ THREE, b, glans }), GOUDEN = 2.399963;
  const op = (y, a, uit = 0) => { const r = straal(y) + uit; return [sin(a) * r, y, cos(a) * r]; };
  const baan = (h, a, d) => { let best = h, dichtst = 9; for (let k = 0; k < 6; k++) { const t = ((((a % TAU) + TAU - 3.9) % TAU + k * TAU) / (4.6 * TAU)) ** (1 / .72); if (t > 1) break; const y = meng(y1 - .5 * s, y0 + .42 * s, t ** .8) + .05 * s * Math.cos(a * 7) - .03 * s, e = h - y; if (Math.abs(e) < Math.abs(dichtst)) { dichtst = e; const ruim = .16 * s + d; best = Math.abs(e) < ruim ? y + (e < 0 ? -1.12 : 1) * ruim : h; } } return best; }; // niets hangt half achter het lint
  const LINT = new Float32Array(360 * 6).fill(-99); for (let i = 0; i < 360; i++) for (let k = 0; k < 6; k++) { const a = i / 360 * TAU, t = (((a + TAU - 3.9) % TAU + k * TAU) / (4.6 * TAU)) ** (1 / .72); if (t <= 1) LINT[i * 6 + k] = meng(y1 - .5 * s, y0 + .42 * s, t ** .8) + .05 * s * cos(a * 7); } // de hoogtes van het lint per graad, want elk twijgje vraagt ernaar
  const lintVer = (h, a) => { const i = (Math.round(a / TAU * 360) % 360 + 360) % 360 * 6; let ver = 9; for (let k = 0; k < 6; k++) { const d = Math.abs(h - LINT[i + k]); if (d < ver) ver = d; } return ver; }; // hoever is het lint
  const BREED = Float32Array.from({ length: 1025 }, (_, i) => straal(y0 + H * i / 1024)), vlug = y => BREED[Math.max(0, Math.min(1024, Math.round((y - y0) / H * 1024)))];
  // de ballen: groot, middelmaat en klein door elkaar, half tussen de takken. Hier en daar iets anders
  const RIJ = Math.round(H / (.44 * s)), ding = extra ? [1, 2, 0, 6, 3, 5, 2, 8, 4, 7] : [2, 1, 3, 0, 2, 5, 4, 7]; const bezet = [], vrij = (x, y, z, r) => { if (bezet.some(([a, c, e, w]) => Math.hypot(a - x, c - y, e - z) < w + r)) return false; bezet.push([x, y, z, r]); return true; }; let q = 0, d_ = 0; // niets hangt voor iets anders
  const beurt = [];
  for (let i = 0; i < RIJ; i++) { const y = y0 + .3 * s + (H - 1.0 * s) * i / (RIJ - 1), R = straal(y), n = Math.max(3, Math.round(TAU * R / (.47 * s))); for (let j = 0; j < n; j++, q++) { const a = (j + .22 * (toeval(q + 40) - .5)) / n * TAU + i * GOUDEN * 1.31, h = y + (toeval(q + 70) - .5) * .14 * s;
beurt.push([q % 5 === 2 && i < RIJ - 2, i, q, a, h]); } }
  for (const [groot, i, q, a, h] of beurt.sort((x, y) => y[0] - x[0] || x[2] % 5 - y[2] % 5)) { if (groot) { const k = ding[d_++ % ding.length], P = op(baan(h, a, .2 * s), a, .11 * s); if (vrij(...P, .2 * s)) sier.ding(k, ...P, a, s * (k === 2 ? .95 : .92)); } else { const d = [.135, .1, .115, .078, .1][q % 5] * s * (1 - .25 * i / RIJ), P = op(baan(h, a, d), a, d * .42); if (vrij(...P, d * 1.12)) sier.bal(q, ...P, d, kleuren[(q * 3 + i) % kleuren.length]); } }
  // De takken. Elke tak is een houten nerf die eerst wat doorhangt en aan de punt weer opkrult, met zijtwijgjes schuin naar voren als een visgraat. Een twijgje is een kruis van twee smalle strookjes met naalden, zodat het van elke kant vol is
  const rijen = Math.round(H / (.2 * s)), perRij = Array.from({ length: rijen }, (_, i) => Math.max(5, Math.round(TAU * straal(y0 + H * i / rijen) / (.235 * s)))), aantal = perRij.reduce((q, w) => q + w, 0), RUIM = aantal * 220 + 400;
  const NP = new Float32Array(RUIM * 3), NN = new Int8Array(RUIM * 4), NK = new Uint8Array(RUIM * 4), NU = new Uint16Array(RUIM * 2), NI = new Uint32Array(aantal * 270 + 600), NV = new Uint32Array(aantal * 270 + 600); let np = 0, ni = 0, nv = 0; // plaats, normaal, kleur, plek op het beeld, vlakken, en de vlakken die van ver wegvallen
  const punt = (x, y, z, nx, ny, nz, r, g, b_, u, v) => { const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) * 127, o = np * 3, q = np * 4; NP[o] = x; NP[o + 1] = y; NP[o + 2] = z; NN[q] = nx * l; NN[q + 1] = ny * l; NN[q + 2] = nz * l; NK[q] = Math.min(255, r * 255); NK[q + 1] = Math.min(255, g * 255); NK[q + 2] = Math.min(255, b_ * 255); NK[q + 3] = 255; NU[np * 2] = u * 65535; NU[np * 2 + 1] = v * 65535; return np++; };
  const diepte = (x, y, z) => { const d = Math.max(0, (vlug(y) + .05 * s - Math.sqrt(x * x + z * z)) / (.62 * s)), l = Math.max(.32, 1 - d * 1.05); return l * (.4 + .6 * l); }; // binnenin donker, aan de buitenkant licht
  let buren = []; // het speelgoed en de ballen vlak bij deze tak: een twijgje dat ervoor zou komen, blijft korter
  const ervoor = (x, y, z, bij) => { const r = Math.sqrt(x * x + z * z); for (let i = 0; i < buren.length; i++) { const B = buren[i], X = x - B[0], Y = y - B[1], Z = z - B[2], m = B[3]; if (X * X + Y * Y + Z * Z < m * m * 1.35 && r > Math.sqrt(B[0] * B[0] + B[2] * B[2]) - m * .55) return true; } return bij && r > vlug(y) + .025 * s && lintVer(y, Math.atan2(x, z)) < .14 * s; };
  const twijg = (px, py, pz, dx, dy, dz, lang, br, tint, rol, fijn, bij) => { // p = voet, d = richting, br = halve breedte
    const L = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); dx *= L; dy *= L; dz *= L; for (let i = 0; i < 3 && (ervoor(px + dx * lang, py + dy * lang, pz + dz * lang, bij) || buren.length && ervoor(px + dx * lang * .6, py + dy * lang * .6, pz + dz * lang * .6, false)); i++) lang *= .62;
    const h = Math.sqrt(dx * dx + dz * dz) || 1e-6, sx = dz / h, sz = -dx / h, ux = -dy * dx / h, uy = h, uz = -dy * dz / h, r = Math.sqrt(px * px + pz * pz) || 1, ox = px / r * .62 + dx * .15, oz = pz / r * .62 + dz * .15, ex = px + dx * lang, ey = py + dy * lang, ez = pz + dz * lang, k0 = diepte(px, py, pz), k1 = diepte(ex, ey, ez) * 1.25;
    for (let j = 0; j < 2; j++) { const q = (j ? -.62 : .62) + rol, c = cos(q), n = sin(q), wx = (sx * c + ux * n) * br, wy = uy * n * br, wz = (sz * c + uz * n) * br, m = .45 / br, i = np;
      punt(px - wx, py - wy, pz - wz, ox - wx * m, .5 - wy * m, oz - wz * m, tint[0] * k0, tint[1] * k0, tint[2] * k0, .002, .004); punt(px + wx, py + wy, pz + wz, ox + wx * m, .5 + wy * m, oz + wz * m, tint[0] * k0, tint[1] * k0, tint[2] * k0, .498, .004);
      punt(ex - wx, ey - wy, ez - wz, ox - wx * m, .5 - wy * m, oz - wz * m, tint[0] * k1, tint[1] * k1, tint[2] * k1, .002, .996); punt(ex + wx, ey + wy, ez + wz, ox + wx * m, .5 + wy * m, oz + wz * m, tint[0] * k1, tint[1] * k1, tint[2] * k1, .498, .996);
      if (fijn && j) { NV[nv++] = i; NV[nv++] = i + 1; NV[nv++] = i + 3; NV[nv++] = i; NV[nv++] = i + 3; NV[nv++] = i + 2; } else { NI[ni++] = i; NI[ni++] = i + 1; NI[ni++] = i + 3; NI[ni++] = i; NI[ni++] = i + 3; NI[ni++] = i + 2; } }
    return lang;
  };
  const topje = (px, py, pz, dx, dy, dz, r, tint) => { // de punt van de tak, recht van voren: een sterretje van naalden, een beetje hol
    const L = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); dx *= L; dy *= L; dz *= L; const h = Math.sqrt(dx * dx + dz * dz) || 1e-6, sx = dz / h, sz = -dx / h, ux = -dy * dx / h, uy = h, uz = -dy * dz / h, k = diepte(px, py, pz) * 1.25, m = punt(px, py, pz, dx, dy + .4, dz, tint[0] * k, tint[1] * k, tint[2] * k, .75, .25);
    for (let i = 0; i < 4; i++) { const a = i * HP + PI / 4, c = cos(a) * 1.414, n = sin(a) * 1.414, wx = sx * c + ux * n, wy = uy * n, wz = sz * c + uz * n; punt(px + (wx - dx * .5) * r, py + (wy - dy * .5) * r, pz + (wz - dz * .5) * r, dx + wx * .5, dy + .4 + wy * .5, dz + wz * .5, tint[0] * k, tint[1] * k, tint[2] * k, .75 + c * .1755, .25 + n * .1755); NI[ni++] = m; NI[ni++] = m + 1 + i; NI[ni++] = m + 1 + (i + 1) % 4; } };
  const TINT = [[.52, .72, .62], [.58, .8, .66], [.48, .68, .6], [.62, .84, .66], [.52, .76, .7]];
  { const c = new THREE.CylinderGeometry(R0 * .02, R0 * .62, H * .95, 18, 5, true); b.geo(c, '#163a26', 0, y0 + H * .475 + .02 * s, 0); b.geo(new THREE.CircleGeometry(R0 * .62, 18), '#0a2217', 0, y0 + .02 * s, 0, { rx: HP }); }
  const tak = (a, y, start, eind, t, nr, bij) => { // van start tot eind (afstand tot de stam), de punt op hoogte y
    const T = k => toeval(nr * 3.7 + k * 19.3), lang = eind - start, tint = TINT[nr % 5], ox = sin(a), oz = cos(a), helling = meng(.34, -.5, t ** 1.2) + (T(1) - .5) * .24, zak = lang * meng(.1, .03, t), krul = .1 * s * meng(1, .5, t), bocht = (T(2) - .5) * .16 * s;
    const P = u => { const r = start + lang * u, w = bocht * u * u, h = y + lang * helling * (1 - u) - zak * sin(PI * u) + krul * (Math.max(0, u - .55) / .45) ** 2 - krul * .5; return [ox * r + oz * w, h, oz * r - ox * w]; }, richt = u => { const p = P(Math.max(0, u - .03)), q = P(Math.min(1, u + .03)), x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = 1 / Math.sqrt(x * x + y * y + z * z); return [x * l, y * l, z * l]; };
    for (let i = 0, oud = 0; i < 4; i++) { const p = P([0, .4, .75, .97][i]), r = (.017 - .0037 * i) * s, k = diepte(...p) * .9, nu = np; for (let j = 0; j < 3; j++) { const h = j / 3 * TAU, c = cos(h), n = sin(h); punt(p[0] + oz * n * r, p[1] + c * r, p[2] - ox * n * r, oz * n, c + .2, -ox * n, k, k, k, .875, .875); } if (i) for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; NV[nv++] = oud + j; NV[nv++] = oud + q; NV[nv++] = nu + q; NV[nv++] = oud + j; NV[nv++] = nu + q; NV[nv++] = nu + j; } oud = nu; }
    const vol = Math.min(lang * .86, .95 * s), van = 1 - vol / lang, n = Math.max(4, Math.round(vol / (.09 * s))), smal = Math.min(1, .42 + straal(y) / (.95 * s)), br = .076 * s * (.4 + .6 * smal); // naar de top toe worden de twijgjes kleiner
    for (let i = 0; i < n; i++) { const w = i / n, kant = (i + nr) % 2 ? 1 : -1; for (let g = 0; g < 2; g++) { const k = g ? -kant : kant, u = Math.min(.95, van + (1 - van) * (w + (g ? .45 / n : 0) + (T(i + 7 + k) - .5) * .3 / n) * .95), p = P(u), d = richt(u), hoek = meng(1.05, .62, w) + (T(i + 20 + k) - .5) * .26, c = cos(hoek), z = sin(hoek) * k, op_ = (T(i * 2 + 40 + k) - .5) * .85 - .04;
      twijg(p[0], p[1], p[2], d[0] * c + oz * z, d[1] * c + op_, d[2] * c - ox * z, s * smal * meng(.32, .16, w) * (.8 + .4 * T(i + 60 + k * 9)), br * meng(1.05, .88, w), tint, (T(i + 80 + k) - .5) * .8, true, bij); } }
    for (const u of [.42, .7]) { const v = van + (1 - van) * u, p = P(v), d = richt(v); twijg(p[0], p[1], p[2], d[0], d[1], d[2], .26 * s, br, tint, .5, true, bij); } // de naalden op de nerf zelf
    const p = P(Math.max(.2, 1 - .2 * s / lang)), q = P(1), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], D = Math.sqrt(dx * dx + dy * dy + dz * dz), f = twijg(p[0], p[1], p[2], dx, dy, dz, D * 1.12, br, tint, 0, false, bij) / D * .86; topje(p[0] + dx * f, p[1] + dy * f, p[2] + dz * f, dx, dy, dz, br * .84, tint);
  };
  for (let i = 0, nr = 0; i < rijen; i++) { const t = i / rijen, y = y0 + H * t, R = straal(y), n = perRij[i]; for (let j = 0; j < n; j++, nr++) { const a = (j + toeval(nr) * .5) / n * TAU + i * GOUDEN, yy = Math.max(y0 + .04 * s, y + (toeval(nr + 300) - .5) * .19 * s), lang = (R * .62 + .2 * s) * (.88 + .22 * toeval(nr + 500)), lint = lintVer(yy, a), r0 = straal(yy), X = sin(a) * r0, Z = cos(a) * r0;
    buren = bezet.filter(([x, h, z, m]) => (x - X) ** 2 + (h - yy) ** 2 + (z - Z) ** 2 < (m + .42 * s) ** 2); const vlak = buren.some(([x, h, z, m]) => (x - X) ** 2 + (h - yy) ** 2 + (z - Z) ** 2 < (m + .03 * s) ** 2);
    const eind = r0 + (lint < .13 * s ? -.02 : vlak ? -.03 : .015 + .06 * toeval(nr + 700) + (lint > .3 * s && !buren.length ? .15 * toeval(nr + 900) ** 2 : 0)) * s; tak(a, yy, Math.max(.02, eind - lang), eind, t, nr, lint < .5 * s); } }
  // de top: een rechte scheut met een krans van kleinere eromheen
  buren = []; twijg(0, y1 - .5 * s, 0, 0, 1, .01, .5 * s, .06 * s, TINT[1], 0, false); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = i % 2; twijg(sin(a) * .02 * s, y1 - (h ? .44 : .3) * s, cos(a) * .02 * s, sin(a), h ? 1.5 : 2.6, cos(a), (h ? .19 : .16) * s, .055 * s, TINT[i % 5], i, false); }
  { const g = new THREE.BufferGeometry(), S = b.spil[2] ? b.spil : [0, 0, 0], sp = new Int8Array(np * 4), ix = new (np < 65536 ? Uint16Array : Uint32Array)(ni + nv); for (let i = 0; i < np; i++) for (let j = 0; j < 3; j++) sp[i * 4 + j] = S[j]; ix.set(NI.subarray(0, ni)); ix.set(NV.subarray(0, nv), ni);
    g.setAttribute('position', new THREE.BufferAttribute(NP.slice(0, np * 3), 3)); for (const [k, l] of [['normal', NN], ['color', NK]]) g.setAttribute(k, new THREE.BufferAttribute(l.slice(0, np * 4), 4, true)); g.setAttribute('spil', new THREE.BufferAttribute(sp, 4)); g.setAttribute('uv', new THREE.BufferAttribute(NU.slice(0, np * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.applyMatrix4(b.m); glans.naald = { g, veel: ni, gloed: extra ? .36 : .1 }; } // zetGlans hangt ze in de boom

  // het lint: breed rood satijn met een gouden randje, in golven rondom naar beneden
  { const L = [[], [], []], beurten = 4.6, N = 330, br = .095 * s; let oud = null; for (let i = 0; i <= N; i++) { const t = (i / N) ** (1 / .72), y = meng(y1 - .5 * s, y0 + .42 * s, t ** .8), a = beurten * TAU * i / N + 3.9, rust = Math.min(1, straal(y) / (.9 * s)) /* bovenaan strak, onderaan zwierig */, golf = sin(a * 7) * rust, uit = (.05 + .05 * rust) * s + .045 * s * golf, yy = y + .05 * s * Math.cos(a * 7) * rust, P = [-1, -.8, .8, 1].map(q => op(yy + q * br, a, uit + .03 * s * q * golf)); if (oud) for (let k = 0; k < 3; k++) { const [A, B, C, D] = [oud[k], oud[k + 1], P[k], P[k + 1]]; L[k].push(...A, ...C, ...B, ...B, ...C, ...D, ...A, ...B, ...C, ...B, ...D, ...C); } oud = P; }
    L.forEach((l, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); const n = g.attributes.normal.array; // elk stuk is zes punten voorkant en zes achterkant: het licht loopt vloeiend over het satijn
      const bron = n.slice(), W = [[0, 1, 0, 0, 1, 1], [0, 0, 1, 0, 1, 1]]; for (let i = 0; i < N; i++) for (let z = 0; z < 2; z++) for (let q = 0; q < 6; q++) { const j = Math.min(N - 1, Math.max(0, i + (W[z][q] ? 1 : -1))), o = (i * 12 + z * 6 + q) * 3, A = (i * 12 + z * 6) * 3, B = (j * 12 + z * 6) * 3; for (let c = 0; c < 3; c++) n[o + c] = bron[A + c] + bron[A + 9 + c] + bron[B + c] + bron[B + 9 + c]; } g.normalizeNormals();
      (k === 1 ? b : glans).geo(g, k === 1 ? '#b0142a' : '#d9a336'); }); }
  // de gouden parelslinger, tussen de banen van het lint door
  { const parel = new THREE.SphereGeometry(.03 * s, 7, 5); for (let y = y1 - .7 * s, a = 6.9; y > y0 + .3 * s;) { const R = straal(y); glans.geo(parel, '#dcae4c', ...op(y - .05 * s * Math.abs(sin(a * 4)), a, .1 * s)); const da = .072 * s / Math.max(.2, R); a += da; y -= da / TAU * H * .2; } }
  // en de lichtjes: warm wit, overal tussen de takken
  const M = Math.round(TAU * R0 * H * .5 / (.092 * s * s)); for (let i = 0; i < M; i++) { const t = 1 - Math.sqrt(1 - (i + .5) / M), y = y0 + .16 * s + (H - .4 * s) * t, a = i * GOUDEN; licht(...op(y, a, .045 * s), i % 6 ? '#ffd693' : '#fff1d2'); }
  return { straal, op };
}
