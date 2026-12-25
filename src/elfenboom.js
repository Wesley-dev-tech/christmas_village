// De grote kerstboom van het elfendorp: zie boomsier.js, met een stralende ster, en eronder een berg cadeaus met een speelgoedtreintje dat rondjes rijdt.
import { PE } from './elfendorp.js';
import { bouwPronkboom, maakGlans, maakWarm, sterVlakken, zetGlans } from './boomsier.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, HP = PI / 2, meng = (a, b, t) => a + (b - a) * t;
const HOOG = 6.6, SPOOR = 2.35, WAGENS = 4;

// Een laag lantaarntje met een kaars, met zijn voet in een kraagje sneeuw. De gloed op de grond ligt er precies onder
export function zetLantaarntje({ THREE, b, op, licht, gloed, ring, WIT, GOUD }, x, z, ry = 0, straal = 1.05, sterk = .6) {
  const IJZER = '#2f3338'; op(x, z, ry, () => {
    b.geo(new THREE.SphereGeometry(.17, 10, 4, 0, TAU, 0, HP), WIT, 0, -.01, 0, { schaal: [1, .4, 1] }); b.doos(.17, .03, .17, 0, .045, 0, IJZER); for (const s of [-1, 1]) for (const q of [-1, 1]) b.doos(.016, .22, .016, s * .07, .07, q * .07, IJZER);
    b.cil(.04, .04, .1, 0, .07, 0, '#fbf3df', 9); b.geo(new THREE.ConeGeometry(.024, .08, 7), '#ffd98a', 0, .21, 0, {}, 'licht'); b.cil(.022, .135, .09, 0, .285, 0, IJZER, 4, { ry: PI / 4 }); ring(b, .038, .008, 0, .41, 0, GOUD); licht(0, .2, 0, '#ffb861'); gloed.push([b.punt(0, 0, 0), straal, sterk]);
  });
}

export function bouwElfenboom(g) {
  const { THREE, b, op, licht, plat, sterVorm, kogel, pakje, toeval, HERMELIJN, Bouw, vastMat } = g, glans = new Bouw(), warm = new Bouw(), { x: X, z: Z } = PE.boom;
  op(X, Z, 0, () => {
    // de voet: een stam in een rode rok met een witte rand
    b.cil(.17, .24, 1.1, 0, 0, 0, '#5a3b2a', 9); warm.m = b.m; warm.geo(new THREE.ConeGeometry(2.08, .3, 40, 1, true), '#c4283a', 0, .17, 0); for (let i = 0; i < 66; i++) { const a = i / 66 * TAU; kogel(warm, .1, sin(a) * 2.08, .07, cos(a) * 2.08, HERMELIJN, 'vast', [1.35, .8, 1.35]); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.met(sin(a) * 1.3, .145, cos(a) * 1.3, a, () => plat(b, sterVorm(.13, .058), .014, '#ffd27a', 0, 0, 0, { rx: -HP + .14 })); }
    glans.m = warm.m = b.m; bouwPronkboom({ THREE, b: warm, glans, y0: .62, y1: HOOG, R0: 1.95, s: 1, licht, extra: true, kleuren: ['#c21228', '#dba53a', '#c21228', '#f0d3a0', '#1c7a4c', '#dba53a', '#2766ae'] });
    for (const ry of [0, HP]) b.met(0, HOOG + .44, 0, ry, () => sterVlakken(THREE, .5, .18, .12).forEach((v, i) => b.geo(v, ['#ffc95e', '#fff0c4'][i], 0, 0, 0, {}, 'licht'))); licht(0, HOOG + .44, .16, '#ffe2a0'); licht(0, HOOG + .44, -.16, '#ffe2a0'); g.halo.push(b.punt(0, HOOG + .44, 0));
    // het spoor van het treintje
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; b.doos(.26, .02, .05, sin(a) * SPOOR, .035, cos(a) * SPOOR, '#7a5236', { ry: a + HP }); } for (const s of [-.075, .075]) b.geo(new THREE.TorusGeometry(SPOOR + s, .012, 4, 64), '#c9ced6', 0, .068, 0, { rx: HP });
  });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .262; zetLantaarntje(g, X + sin(a) * 3.46, Z + cos(a) * 3.46, a, 1, .5); } // een kring van gelijke lantaarntjes tussen de dansers en de wandelaars, met telkens anderhalve meter om door te lopen. Zo gedraaid dat er in de showopname van de werkplaats op telefoon en laptop geen half in beeld staat
  const K = [['#c22b3c', '#fbe7b2'], ['#2f7d57', '#ffe9a8'], ['#3f77ad', '#ffffff'], ['#e0a63c', '#c22b3c'], ['#8f3f7a', '#ffd0dc'], ['#2f9d8a', '#ffe9a8'], ['#f2ebe0', '#c22b3c']]; // cadeaus onder de takken, dicht bij de stam zodat het treintje vrij rondrijdt
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .2, r = 1.7 + .08 * (i % 2); pakje(X + sin(a) * r, Z + cos(a) * r, .36 + toeval(i + 60) * .12, .26 + toeval(i + 80) * .2, ...K[i % 7], a); }
  warm.klaar(g.groep, true, maakWarm(vastMat, .36)); zetGlans(THREE, glans, g.groep, maakGlans(vastMat));
}

// Het treintje onder de boom: een locomotief en drie wagentjes. Na een tik op de boom rijdt het een tijdje vlugger
export function leefElfenboom({ THREE, Bouw, vastMat, hoogte }, groep) {
  const { x: X, z: Z } = PE.boom, Y = hoogte(X, Z) + .08, stukken = [];
  const wielen = b => { for (const x of [-.11, .11]) for (const s of [-1, 1]) b.geo(new THREE.CylinderGeometry(.05, .05, .03, 10), '#2b2a30', x, .05, s * .085, { rx: HP }); };
  for (let i = 0; i < WAGENS; i++) {
    const b = new Bouw(), T = new THREE.Group(); wielen(b);
    if (!i) { b.doos(.38, .05, .17, 0, .06, 0, '#1d5a3a'); b.geo(new THREE.CylinderGeometry(.075, .075, .24, 12), '#c4263a', .05, .19, 0, { rz: HP }); b.doos(.14, .2, .17, -.12, .11, 0, '#1d5a3a'); b.doos(.18, .025, .21, -.12, .31, 0, '#c4263a'); b.cil(.026, .036, .11, .11, .25, 0, '#2b2a30', 8); b.cil(.042, .03, .03, .11, .34, 0, '#e0a63c', 8); b.geo(new THREE.SphereGeometry(.03, 8, 6), '#fff0c0', .18, .2, 0, {}, 'licht'); b.doos(.05, .05, .19, .2, .04, 0, '#c4263a'); }
    else { b.doos(.32, .05, .17, 0, .07, 0, '#7a5236'); b.doos(.32, .1, .015, 0, .11, .08, ['', '#c4263a', '#3f77ad', '#e0a63c'][i]); b.doos(.32, .1, .015, 0, .11, -.08, ['', '#c4263a', '#3f77ad', '#e0a63c'][i]); for (const s of [-1, 1]) b.doos(.015, .1, .17, s * .155, .11, 0, ['', '#c4263a', '#3f77ad', '#e0a63c'][i]);
      if (i === 1) for (const [x, k] of [[-.08, '#f2ebe0'], [.07, '#2f9d6a']]) { b.doos(.12, .12, .12, x, .12, 0, k); b.doos(.125, .125, .025, x, .12, 0, '#c22b3c'); } else if (i === 2) { b.geo(new THREE.ConeGeometry(.08, .2, 8), '#2c8656', -.03, .24, 0); b.geo(new THREE.ConeGeometry(.055, .14, 8), '#f4f7ff', -.03, .31, 0); } else { b.geo(new THREE.SphereGeometry(.07, 10, 8), '#a8713f', 0, .19, 0); b.geo(new THREE.SphereGeometry(.052, 10, 8), '#a8713f', .02, .29, 0); for (const s of [-1, 1]) b.geo(new THREE.SphereGeometry(.02, 6, 5), '#8a5a30', .01, .335, s * .036); b.doos(.02, .03, .07, .055, .225, 0, '#c4263a'); } }
    b.klaar(T, true, vastMat); T.traverse(o => { if (o.isMesh) o.geometry.computeBoundingSphere(); }); groep.add(T); stukken.push(T);
  }
  let weg = 0, snel = 0;
  return { vlug() { snel = 6; }, beurt(dt, w = 0) { snel = max(0, snel - dt); weg = (weg + dt * (.42 + .3 * w + .7 * min(1, snel))) % (TAU * SPOOR * 100); for (let i = 0; i < WAGENS; i++) { const a = (weg - i * .43) / SPOOR, T = stukken[i]; T.position.set(X + sin(a) * SPOOR, Y, Z + cos(a) * SPOOR); T.rotation.y = a; T.updateMatrix(); T.updateMatrixWorld(true); } } };
}

const { hypot, atan2, sqrt, floor, abs, exp, log, asin, acos } = Math, klem = (x, a, b) => min(b, max(a, x)), glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ====================================================================
   Echte stappen, voor de dansers en de wandelaars op het plein. De tijd loopt in tellen, met om beurten een stap links en rechts.
   Een voet landt waar het lijf 1,4 tel later is en blijft daar staan tot zijn volgende stap. p.plek(voet, tel) = [x, z, draai] van die landing, p.mark = extra optillen op de plaats
   ==================================================================== */
// maten van een mens en van een elf (op schaal 1): zie zetMensen en zetElf in main.js
const MENS = { heup: .088, been: .78, zool: .08, teen: .17, hiel: .1, basis: .04, breed: .168, schouder: 1.335, arm: .57, spoor: .085, til: .06 }, ELFJE = { heup: .052, been: .555, zool: .06, teen: .085, hiel: .045, basis: .035, breed: .1, schouder: .933, arm: .42, spoor: .055, til: .042 };
const ZWAAI = .8; // deel van een tel dat een voet in de lucht is
export function maakStappen({ THREE, V3, H, VOET, hoogte, maakM }) {
  const lM = new THREE.Matrix4(), V = new V3(), draai = (a, b) => atan2(sin(b - a), cos(b - a)), vooruit = (p, A, B) => klem(((B[0] - A[0]) * sin(B[2]) + (B[1] - A[1]) * cos(B[2])) / (.78 * p.s), 0, 1);
  const kant = (M, p) => p > 0 ? [M.teen * (1 - cos(p)) + M.zool * sin(p), M.zool * (cos(p) - 1) + M.teen * sin(p)] : [-M.hiel * (1 - cos(p)) + M.zool * sin(p), M.zool * (cos(p) - 1) - M.hiel * sin(p)]; // de enkel schuift mee als de voet over tenen of hiel kantelt
  function voet(p, j, b) { // zet p.doel (de enkel in de wereld), p.ry en p.kip. Geeft hoe ver de voet in zijn zwaai is, of 0 als hij staat
    const n = floor((b - j) / 2) * 2 + j, u = b - n, A = p.plek(j, n - 2), B = p.plek(j, n), M = p.M, s = p.s; let x = B[0], z = B[1], ry = B[2], kip, y, lucht = 0;
    if (u < ZWAAI) {
      const v = u / ZWAAI, g = vooruit(p, A, B), p0 = .7 * g, p1 = -.28 * g, k0 = kant(M, p0), k1 = kant(M, p1), e = glad(.05, .92, v), dr = draai(A[2], ry), ver = hypot(x - A[0], z - A[1]) + abs(dr) * .4;
      kip = meng(p0, p1, glad(.02, .85, v)); x = meng(A[0] + sin(A[2]) * k0[0] * s, x + sin(ry) * k1[0] * s, e); z = meng(A[1] + cos(A[2]) * k0[0] * s, z + cos(ry) * k1[0] * s, e); ry = A[2] + dr * e; lucht = v; y = meng(k0[1], k1[1], v) * s + max(0, sin(v * PI)) ** .7 * max(glad(0, .08, ver) * M.til * s, (p.mark || 0) * .05);
    } else { const v = (u - ZWAAI) / (2 - ZWAAI), q = kant(M, kip = -.28 * vooruit(p, A, B) * (1 - glad(0, .16, v)) + .7 * vooruit(p, B, p.plek(j, n + 2)) * glad(.55, 1, v)); x += sin(ry) * q[0] * s; z += cos(ry) * q[0] * s; y = q[1] * s; }
    p.doel[j].set(x, hoogte(x, z) + M.basis + M.zool * s + y, z); p.ry[j] = ry; p.kip[j] = kip; return lucht;
  }
  function heup(p, b, x, z, ry, veer = 0) { // de voeten, en hoe hoog de heupen er dan boven staan
    const M = p.M, s = p.s, grond = p.grond = hoogte(x, z), zacht = .006, L = .988 * M.been * s; let som = exp(-(M.zool * s + .966 * M.been * s - veer) / zacht);
    for (const j of [0, 1]) { const lucht = voet(p, j, b), q = (j ? 1 : -1) * M.heup * s, E = p.doel[j], dx = E.x - x - cos(ry) * q, dz = E.z - z + sin(ry) * q; som += exp(-(E.y - grond - M.basis + sqrt(max(.04, L * L - dx * dx - dz * dz)) + .1 * s * sin(PI * lucht)) / zacht); }
    return p.heup = grond + M.basis - zacht * log(som);
  }
  function benen(m, p, los = 0) { // de benen van een mens: van de heup naar waar de voeten echt staan. los = zo hoog springt hij
    lM.copy(maakM(lM, H.x, H.y + .04, H.z, 0, H.ry, H.lz, m.s)).invert(); const hoog = (p.heup + los - H.y - .04) / m.s - MENS.zool, A = .4, B = .38; H.grond = 1; H.hoog = hoog; m.vry ||= [0, 0];
    for (const j of [0, 1]) { const g = j ? 1 : -1; V.copy(p.doel[j]); V.y += los; V.applyMatrix4(lM); const x = V.x - g * MENS.heup, v = hoog - V.y + MENS.zool, l = klem(hypot(x, v, V.z), .2, A + B - .001), b1 = PI - acos(klem((A * A + B * B - l * l) / (2 * A * B), -1, 1)), neer = A + B * cos(b1), f = asin(klem(x / neer, -.9, .9)), b0 = atan2(V.z, -v) - atan2(-B * sin(b1), -neer * cos(f)); H.b[j] = [atan2(sin(b0), cos(b0)), b1, g * f]; VOET[j] = p.kip[j]; m.vry[j] = draai(H.ry, p.ry[j]) + g * .1; }
  }
  const nieuw = (M, s) => ({ M, s, doel: [new V3(), new V3()], ry: [0, 0], kip: [0, 0] });
  function staan(m, t) { // wie ter plaatse staat: de voeten blijven staan terwijl het lijf wiegt, en pas als hij zich echt draait, zet hij een pasje bij. Roep dit op na al de rest
    const p = m.sta_ ||= Object.assign(nieuw(MENS, m.s), { n: [], van: [], naar: [] }), b = (t + m.f) / .42, los = max(0, H.y - (m.grond ?? H.y)), g = klem(sin(t * .37 + m.f * 3) * 1.8, -1, 1) * .022 * m.s;
    for (const j of [0, 1]) { const n = floor((b - j) / 2) * 2 + j, z = (j ? 1 : -1) * .095 * m.s, x1 = H.x + cos(H.ry) * z, z1 = H.z - sin(H.ry) * z, o = p.naar[j], ver = o ? hypot(o[0] - x1, o[1] - z1) : 9; if (ver > .2) p.van[j] = p.naar[j] = [x1, z1, H.ry]; else if (n !== p.n[j]) { p.van[j] = o; if (ver > .045 || abs(draai(o[2], H.ry)) > .22) p.naar[j] = [x1, z1, H.ry]; } p.n[j] = n; }
    p.plek ||= (j, n) => n < p.n[j] ? p.van[j] : p.naar[j]; H.x += cos(H.ry) * g; H.z -= sin(H.ry) * g; H.lz = -g * .7; heup(p, b, H.x, H.z, H.ry); benen(m, p, los);
  }
  return { heup, benen, staan, nieuw };
}

/* ====================================================================
   De rondedans: tien elfen en tien kinderen, om en om, hand in hand in een gesloten kring rond de boom.
   De dans is een rij tellen (X). Elke tel zegt hoever de kring opschuift, hoe ieder gedraaid staat en hoe hoog de handen zijn. Alles volgt daaruit:
   een voet landt waar het lijf 1,4 tel later is en blijft daar staan tot zijn volgende stap, en elke twee buren krijgen dezelfde plek voor hun handen.
   ==================================================================== */
const BAAN = 2.81; // straal van de dans: buiten het spoor, binnen de lantaarntjes
const HEEN = .72, TERUG = PI - .72; // draai van het lijf: 0 = recht in de looprichting, een kwartslag = met het gezicht naar de boom
const NAAR_BOOM = r => [[1, .6 * r, r > 0 ? .85 : PI - .85, 0, 0], [1, .15 * r, HP, 0, 0], [1, 0, HP, .5, -.05], [1, 0, HP, 1, -.05], [3, 0, HP, 1, 0], [1, 0, HP, .4, .05], [1, 0, HP, 0, .05], [1, 0, HP, 0, 0], [1, -.5 * r, r > 0 ? PI - .85 : .85, 0, 0]];
const PASSEN = [[16, 1, HEEN, 0, 0], ...NAAR_BOOM(1), [11, -1, TERUG, 0, 0], ...NAAR_BOOM(-1)].flatMap(([n, ...q]) => Array(n).fill(q)); // per tel: stap, draai, handen, straal

export function leefRondedans(k, h, D) {
  const { V3, H, hoogte, volk, camera, uSlag, reik, lacht, demp, ruis1, rustig } = k, { plaats, toeval } = h, stappen = maakStappen(k), X = [], Q = new V3(), F = new V3();
  const kinderen = volk.filter(m => m.taak === 'edring'), N = kinderen.length * 2, rij = Array.from({ length: N }, (_, i) => Object.assign(stappen.nieuw(i % 2 ? MENS : ELFJE, i % 2 ? kinderen[i >> 1]?.s ?? .7 : 1), { i, o: (toeval(i * 7 + 3) - .5) * .1, groet: -99, x: 0, z: 0, hoek: 0 })), R = { b: 64, n0: 0, pas: 0, t: -1, regie: '' };
  { const half = p => sqrt((.95 * p.M.arm * p.s) ** 2 - .16 ** 2) + p.M.breed * p.s * .88; let c = 0, som = 0; for (const p of rij) som += 2 * (p.half = half(p)); for (const p of rij) { p.c = -(c + p.half) / som * TAU; c += 2 * p.half; } } // de kring is rond: ieder krijgt plaats naar de lengte van zijn armen, en de laatste geeft de eerste een hand

  /* ---------- De tellen ---------- */
  function volgende() { // een tel erbij, met de sfeer van nu: tijdens het feest grotere passen en vaker de handen omhoog
    const v = X.at(-1), nr = R.pas++ % PASSEN.length, [stap, draai, op, dr] = PASSEN[nr], w = rustig ? 0 : D.w || 0, loopt = abs(stap) === 1; X.push({ a: v.a + stap * meng(.31, .36, w) / BAAN, r: v.r + dr, d: draai, op: loopt && w > .5 && nr % 8 > 3 ? .9 : op, m: loopt ? 0 : w });
  }
  function begin(a, pas = 0) { const s = floor(R.b); X.length = 0; R.pas = pas; R.n0 = s - 8; const L = meng(.31, .36, D.w || 0) / BAAN; for (let i = 0; i < 10; i++) X.push({ a: a + (i - 9) * L, r: BAAN, d: HEEN, op: 0, m: 0 }); while (X.length < 18) volgende(); }
  const op = (b, n) => { // waarde op tijdstip b, vloeiend tussen de tellen en zonder doorschieten
    const x = klem(b - R.n0, 1, X.length - 2.001), i = floor(x), u = x - i, p = X[i][n], q = X[i + 1][n], e = q - p, d0 = p - X[i - 1][n], d2 = X[i + 2] ? X[i + 2][n] - q : e, h_ = (c, d) => c * d > 0 ? 2 * c * d / (c + d) : 0, m0 = h_(d0, e), m1 = h_(e, d2), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q + (u3 - u2) * m1; };
  function beurt(t, dt) {
    if (D.regie !== R.regie) { R.regie = D.regie; if (D.regie === 'boom') { R.b = floor(R.b) + 1 + ((uSlag.value + ZWAAI) % 1 + 1) % 1; begin(0, 2); } } // de opname van de dans begint: na vier tellen gaan de handen omhoog
    const v = dt > 0 && R.slag !== undefined ? (uSlag.value - R.slag) / dt : 2, mis = uSlag.value + ZWAAI - R.b - Math.round(uSlag.value + ZWAAI - R.b); /* de voet komt neer precies op de tel van het liedje */ R.slag = uSlag.value; if (!X.length) begin(0); R.b += dt * (rustig ? 1.1 : klem(v, 1.2, 2.6) + klem(mis * 1.6, -.35, .35)); // op de maat, maar nooit gejaagd
    while (R.n0 + X.length < R.b + 8) volgende(); while (X.length > 18) { X.shift(); R.n0++; }
    for (const m of kinderen) if (m.actie) { rij[m.nr * 2 + 1].groet = m.actie.t; m.actie = null; }
  }

  /* ---------- Een danser op tijdstip b ---------- */
  const golf = i => .16 * (1 - cos(i / N * TAU * 2)), traag = p => golf(p.i); // draaien en handen lopen als een zachte golf door de kring
  const stand = (p, b) => ({ a: op(b, 'a') + p.c, r: op(b, 'r'), d: op(b - traag(p), 'd') });
  function plek(p, j, n) { const { a, r, d } = stand(p, n + 1.4), ry = a + HP + d - .25 * sin(2 * d), z = (j ? 1 : -1) * p.M.spoor * p.s * (1 + .45 * glad(.6, 1, sin(d))); return [X_ + sin(a) * r + cos(ry) * z, Z_ + cos(a) * r - sin(ry) * z, ry]; }
  const X_ = PE.boom.x, Z_ = PE.boom.z; for (const p of rij) p.plek = (j, n) => plek(p, j, n);
  function lijf(p) { // waar het bekken is: boven de voeten, met een zachte veer op de tel
    const b = R.b + p.o, s = p.s, w = rustig ? 0 : D.w || 0, { a, r, d } = stand(p, b), ry = a + HP + d, stapt = min(1, abs(op(b + .5, 'a') - op(b - .5, 'a')) * BAAN / .25 + op(b, 'm')), wieg = cos(PI * (b - .4)) * stapt, zij = wieg * .02 * s, x = X_ + sin(a) * r + cos(ry) * zij, z = Z_ + cos(a) * r - sin(ry) * zij; p.b = b; p.a = a; p.d = d; p.x = x; p.z = z; p.hoek = ry; p.wieg = wieg; p.stapt = stapt;
    p.mark = op(b, 'm'); stappen.heup(p, b, x, z, ry, rustig ? 0 : (.006 + .028 * w) * (.5 + .5 * cos(TAU * (b - .38)))); return p;
  }
  const hand = (n, uit) => { // waar danser n en de danser achter hem elkaars hand vasthouden
    const A = rij[n = (n + N) % N], B = rij[(n + 1) % N], b = R.b, w = rustig ? 0 : D.w || 0, f = A.half / (A.half + B.half), a = op(b, 'a') + meng(A.c, B.c - (n === N - 1 ? TAU : 0), f), r = op(b, 'r'), t = R.t, tik = max(demp(t - A.groet, 0, .4, 2.1, 2.8), demp(t - B.groet, 0, .4, 2.1, 2.8)), hoog = max(op(b - golf(n + .5) - .1, 'op'), tik), zw = sin(PI * (b - .1)) * (1 - hoog) * (rustig ? 0 : .012 + .008 * w), rr = r - .05 * sin(PI * hoog), aa = a + zw / BAAN;
    uit.set(X_ + sin(aa) * rr, 0, Z_ + cos(aa) * rr); uit.y = hoogte(uit.x, uit.z) + .04 + meng(.79, 1.06, hoog) + max(0, BAAN - r) * .6 + abs(zw) * .5 + hoog * (rustig ? 0 : .01 + .015 * w) * sin(TAU * (b - .3)); uit.hoog = hoog; uit.a = a; return uit; };
  function kijkt(p, t) { // [hoofd opzij, hoofd op of neer] tegenover het bekken: vooruit, naar de ster, naar een buur, en na een tik naar jou
    const { a, d, hoek, i } = p, T = 6.2 + i * .47, c = (t + i * 2.3) % T, beurt_ = floor((t + i * 2.3) / T), naar = q => atan2(sin(q - hoek), cos(q - hoek)), voor = naar(d < HP ? a + HP + .25 : a - HP - .25) * (1 - sin(d) ** 6), wB = demp(c, 3.0, 3.6, 5.0, 5.6), wS = max(demp(c, .2, .9, 2.2, 2.9), .8 * sin(d) ** 6 * (1 - wB)), o = rij[(i + ((beurt_ + i) % 2 ? 1 : N - 1)) % N];
    let y = voor, x = .02; y = meng(y, naar(a + PI), wS); x = meng(x, -.42, wS); y = meng(y, naar(atan2(o.x - p.x, o.z - p.z)), wB); x = meng(x, .03, wB); const g = max(demp(t - p.groet, 0, .4, 2.1, 2.8), rustig ? 0 : .55 * glad(.4, .9, D.w || 0) * demp((t + i * 1.1) % 3.1, .3, .8, 1.9, 2.5)); y = meng(y, naar(atan2(camera.position.x - p.x, camera.position.z - p.z)), g); x = meng(x, -.12, g);
    const m = p.hy === undefined ? 1 : min(1, (p.dt || .02) * 7); p.hy = meng(p.hy ?? 0, klem(y, -1.15, 1.15), m); p.hx = meng(p.hx ?? 0, x, m); return p; }
  const houding = (p, t) => { p.dt = klem(t - (p.t ?? t), 0, .1); p.t = R.t = t; lijf(p); kijkt(p, t); H.x = p.x; H.z = p.z; H.ry = p.hoek; H.lx = 0; H.lz = -p.wieg * .02; H.romp = .34 * sin(2 * p.d) + p.wieg * .05; H.hz = -p.wieg * .03 + .03 * ruis1(t * .4, p.i); return p; };

  function kind(m, t) {
    const p = houding(rij[m.nr * 2 + 1], t); plaats(m, p.x, p.z, p.hoek); H.buk = .035; H.hy = p.hy; H.hx = p.hx; lacht(t, m, .3 + .5 * demp((t + m.nr * 3) % 9, 1, 1.6, 3.6, 4.4)); m.danst_ = true;
    for (const j of [0, 1]) { hand(p.i - 1 + j, Q); reik(j, Q.x, Q.y, Q.z, 1, false); }
    stappen.benen(m, p);
  }
  function elf(e, t) { // geeft 0: tijdens het feest danst hij deze dans en niet de gewone feestpas
    const p = rij[e.nr * 2]; p.s = e.s; if (t - e.actie < 2.6) { p.groet = e.actie; e.actie = -99; } houding(p, t); H.y = 0; e.zij = 0; e.hurk = 0; e.buk = .035; H.hy = p.hy - H.romp * .4; H.hx = p.hx; e.sport = p.doel; e.heupY = p.heup; e.voetR = p.ry; e.voetKip = p.kip;
    for (const j of [0, 1]) { const g = j ? 1 : -1;
      hand(p.i - 1 + j, Q); const c = cos(p.hoek + H.romp), q = sin(p.hoek + H.romp), sx = p.x + c * g * ELFJE.breed * p.s, sz = p.z - q * g * ELFJE.breed * p.s, u = Q.hoog; F.set(Q.x - sx, Q.y - (p.heup + (ELFJE.schouder - .615) * p.s), Q.z - sz).normalize(); // vingers verlengen de arm, de handpalm gaat van achter over onder naar voren mee omhoog
      e.wil(j, 1, [Q.x, Q.y, Q.z], [sin(Q.a) * cos(PI * u), -sin(PI * u) - .001, cos(Q.a) * cos(PI * u)], [F.x, F.y, F.z], .8, [g * meng(.45, 1, u), meng(-.7, -.5, u), meng(-.6, -.1, u)], true); }
    e.na = null; return 0;
  }
  const zet = (nr, hoek) => { R.b = floor(R.b) + 1 + ((uSlag.value + ZWAAI) % 1 + 1) % 1; begin(hoek - rij[nr * 2 + 1].c, 0); }; // voor de reportage: dit kind staat nu op deze plaats van de kring
  return { beurt, kind, elf, rij, R, stappen, MENS, zet };
}
