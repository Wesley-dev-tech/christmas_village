// De duiven van de kerktoren: een vloeiend lijf met slagpennen, scharnierende vleugels, een vlucht in een losse zwerm en rustig leven op de rand en op het plein.
// Alles staat in de groep van de toren. Elke duif is een instantie van een mesh; haar botjes (plaats, bocht en draaiing) staan in een textuur, zoals bij een skelet.
// De beweging hangt enkel af van dt. De vlucht zelf ligt vooraf vast (een zwerm die een keer is uitgerekend), dus ze klopt ook als een film de tijd per beeld vooruit stapt
const PI = Math.PI, TAU = PI * 2, GR = PI / 180, klem = (x, a, b) => Math.min(b, Math.max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, bult = (a, b, c, d, x) => glad(a, b, x) * (1 - glad(c, d, x)), hoekje = a => Math.atan2(Math.sin(a), Math.cos(a));
const reeks = z => () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const VLIEG = 17; // seconden: zo lang duurt een vlucht ongeveer
const RAND = 10.125, GROND = .055, HURK = .17; // hoogte van de rand (met sneeuw) en van het plein, en hoe lang een duif door haar poten zakt voor ze springt

/* ---------- Maten, in meter voor een duif van 33 cm ---------- */
const NP = 10, NS = 10, NT = 4, NL = 11, NV = NP + NS + NT + NL, NST = 12; // per vleugel: handpennen, armpennen, rugpennen en de voorrand. En staartpennen
const B = { lijf: 0, halsA: 1, halsB: 2, kop: 3, staart: 4, poot: 4 + NST, vleugel: 4 + NST + 6 }, NB = B.vleugel + 2 * NV;
const NEK = [[.026, .052], [.064, .084], [.096, .099]], L1 = Math.hypot(.038, .032), L2 = Math.hypot(.032, .015); // draaipunten van de hals [y, z]
const HEUP = [.023, -.026, -.014], DIJ = .052, LOOP = .037, STAARTP = [0, .012, -.112], SCHOUDER = [.025, .022, .043], ARM = [.06, .074, .05];
// Het lijf als een rij bollen die in elkaar vloeien: [y, z, straal, breedte]
const VORM = [[.011, -.122, .012, 1.5], [.006, -.088, .029, 1.18], [-.001, -.04, .046, 1.06], [-.002, .008, .054, 1.02], [.004, .044, .0505, 1], [.036, .073, .032, .98], [.068, .087, .0215, .98], [.096, .0995, .0178, .96], [.104, .11, .0165, .9], [.1025, .1235, .0092, .82]];
const afstand = (x, y, z, van = 0, tot = VORM.length - 1) => { let d = 9; for (let i = van; i < tot; i++) { const a = VORM[i], b = VORM[i + 1], uy = b[0] - a[0], uz = b[1] - a[1], h = klem(((y - a[0]) * uy + (z - a[1]) * uz) / (uy * uy + uz * uz), 0, 1), br = meng(a[3], b[3], h), q = Math.hypot(x / br, y - a[0] - uy * h, z - a[1] - uz * h) - meng(a[2], b[2], h), k = i < 5 ? .016 : .009, m = klem(.5 + .5 * (d - q) / k, 0, 1); d = i === van ? q : d + (q - d) * m - k * m * (1 - m); } return d; };

/* ---------- Vorm: punten met een of twee botjes ---------- */
function bouw(THREE, fijn) {
  const P = [], N = [], K = [], G = [], BOT = [], EX = [], VR = [], I = [];
  const punt = (p, n, k, g, bot, ex, vr) => { P.push(...p); N.push(...n); K.push(...k); G.push(...g); BOT.push(...bot); EX.push(...ex); VR.push(...vr); return P.length / 3 - 1; };
  const net = (v, n, r) => { for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const q = v + i * (r + 1) + j; I.push(q, q + 1, q + r + 1, q + 1, q + r + 2, q + r + 1); } };
  const grad = (x, y, z) => { const e = 5e-4, a = afstand(x + e, y, z) - afstand(x - e, y, z), b = afstand(x, y + e, z) - afstand(x, y - e, z), c = afstand(x, y, z + e) - afstand(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  const schouder = ([x, y, z]) => { const h = Math.atan2(y, Math.abs(x)) / GR; return .0165 * glad(.026, .04, z) * (1 - glad(.05, .074, z)) * glad(-62, -30, h) * (1 - glad(48, 84, h) * .75); }; // het kleed dat over de voorrand van een gevouwen vleugel valt
  { // het lijf: ringen in vlakken die mee draaien van het lijf naar de hals en terug naar de kop, elk punt op de huid gelegd
    const R = [[.011, -.1335, 0], [.01, -.126, 0], [.007, -.1, 0], [.002, -.065, 0], [0, -.028, 0], [0, .008, 3], [.004, .034, 15], [.014, .05, 31], [.03, .0635, 48], [.046, .074, 61], [.062, .083, 67], [.076, .0895, 64], [.087, .0945, 50], [.096, .1, 32], [.101, .109, 14], [.102, .118, 4], [.102, .127, 0], [.102, .1322, 0]];
    const n = fijn ? 46 : 20, r = fijn ? 26 : 12, v0 = P.length / 3, cr = (u, k) => { const i = Math.min(R.length - 2, Math.floor(u)), q = u - i, g = j => R[klem(j, 0, R.length - 1)][k], b = g(i), c = g(i + 1), m0 = (c - g(i - 1)) / 2, m1 = (g(i + 2) - b) / 2; return b + q * m0 + q * q * (3 * (c - b) - 2 * m0 - m1) + q * q * q * (2 * (b - c) + m0 + m1); };
    for (let i = 0; i <= n; i++) {
      const u = i / n * (R.length - 1), cy = cr(u, 0), cz = cr(u, 1), th = cr(u, 2) * GR, uy = Math.cos(th), uz = -Math.sin(th);
      const w0 = klem((u - 4.4) / 2.6, 0, 1) + klem((u - 7.2) / 2.6, 0, 1) + klem((u - 10.4) / 2.2, 0, 1);
      for (let j = 0; j <= r; j++) {
        const h = j / r * TAU, x = Math.cos(h), s = Math.sin(h), dy = uy * s, dz = uz * s; let t = 0; if (i > 0 && i < n) for (let q = 0; q < 26; q++) { const d = afstand(x * t, cy + dy * t, cz + dz * t); if (d > -2e-5) break; t -= d * .9; } else t = .0005;
        const p = [x * t, cy + dy * t, cz + dz * t], w = w0 * (1 - .62 * schouder(p) / .0165), a = Math.min(2, Math.floor(w)), f = glad(0, 1, w - a), g = grad(...p), hals = bult(5.2, 6.8, 10.6, 12, u), kop = glad(11.4, 12.4, u), stuit = 1 - glad(0, 2.4, u);
        const k = .86 + .14 * glad(-.7, .5, g[1]) - .03 * stuit, wit = [k, k * .992, k * .972]; // zachte creme schaduw onderaan
        const grijs = u > 6.6 ? [.2, .235, .31] : [.4, .44, .52];
        punt(p, g, wit, grijs, [a, Math.min(3, a + 1), f, u > 6.6 ? 0 : 1], [bult(1, 3, 5.4, 8, u), bult(6.2, 7.6, 9.4, 11, u) * (.35 + .65 * glad(.2, -.6, s)), bult(5.6, 7.4, 8.6, 11, u) * glad(.024, .05, p[1]), schouder(p)], [0, 0, 0]);
      }
    }
    net(v0, n, r);
  }
  const lijn = (v, p, n, k, g, bot, z = 1) => punt(p, n, k, g, [bot, bot, 0, z], [0, 0, 0, 0], v), los = (g, k, bot, x, y, z, grijs = k, zone = 3) => { const q = g.attributes.position, m = g.attributes.normal, v0 = P.length / 3; for (let i = 0; i < q.count; i++) { const kk = typeof k === 'function' ? k(q.getX(i), q.getY(i), q.getZ(i)) : k; lijn([0, 0, 0], [q.getX(i) + x, q.getY(i) + y, q.getZ(i) + z], [m.getX(i), m.getY(i), m.getZ(i)], kk, typeof k === 'function' ? kk : grijs, bot, zone); } for (let i = 0; i < g.index.count; i++) I.push(v0 + g.index.getX(i)); };
  const kl = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, rond = fijn ? [14, 12] : [8, 6];
  { // kop: snavel met een knikje, het witte washuidje, en een oranje oog met een zwarte pupil
    const wit = [.9, .88, .86], roos = kl('#b98a80'), punt_ = kl('#5b4a4e'), L = [[.1005, .1275, .0066, .0072], [.0995, .132, .005, .0058], [.0983, .1365, .0039, .0047], [.0968, .141, .0033, .0041], [.0945, .1448, .0023, .003], [.0916, .147, .0005, .0008]], r = fijn ? 10 : 6, v0 = P.length / 3;
    L.forEach(([y, z, a, b], i) => { for (let j = 0; j <= r; j++) { const h = j / r * TAU, x = Math.cos(h), s = Math.sin(h), t = glad(2.5, 5, i); lijn([0, 0, 0], [x * a, y + s * b, z], [x, s, .25], roos.map((q, n) => meng(q, punt_[n], t) * (s < -.15 ? .72 : 1)), punt_, B.kop, 3); } }); net(v0, L.length - 1, r);
    for (const s of [-1, 1]) los(new THREE.SphereGeometry(1, ...rond).scale(.0042, .0034, .0062).rotateX(.42).rotateZ(s * -.25), wit, B.kop, s * .0033, .1042, .1335);
    for (const s of [-1, 1]) { // het oog: ringen rond de as naar buiten
      const kr = [[0, 0], [.56, 0], [.58, 1], [.9, 1], [.9, 2], [1.25, 2], [1.5, 3], [1.62, 3]], kt = [kl('#0a0709'), kl('#e06a14'), kl('#3a2420'), kl('#e4d6d0')], v = P.length / 3, m = fijn ? 14 : 8, R_ = .0044, as = [s * .93, .1, .34], l = Math.hypot(...as); as.forEach((q, i) => as[i] = q / l); const T = [0, 1, 0], U = [as[1] * T[2] - as[2] * T[1], as[2] * T[0] - as[0] * T[2], as[0] * T[1] - as[1] * T[0]], ul = Math.hypot(...U); U.forEach((q, i) => U[i] = q / ul); const W = [U[1] * as[2] - U[2] * as[1], U[2] * as[0] - U[0] * as[2], U[0] * as[1] - U[1] * as[0]];
      kr.forEach(([a, c]) => { for (let j = 0; j <= m; j++) { const h = j / m * TAU, q = [0, 1, 2].map(i => as[i] * Math.cos(a) + (U[i] * Math.cos(h) + W[i] * Math.sin(h)) * Math.sin(a)); lijn([0, 0, 0], [s * .0118 + q[0] * R_, .1068 + q[1] * R_, .1145 + q[2] * R_], q, kt[c], kt[c], B.kop, 3); } }); net(v, kr.length - 1, m);
      los(new THREE.SphereGeometry(.0007, 5, 4), [2.4, 2.4, 2.4], B.kop, s * .0156, .1086, .1166); // glansje
    }
  }
  // Een veer: ligt langs +z vanaf haar voet, bol naar boven. lagen = de dekveren die op dezelfde schacht liggen
  const veer = (bot, l, b, { z0 = 0, op = 0, bol = .22, spits = 1, licht = 1, grijs = [.5, .54, .61], zone = 2, top = null, voet = .5, dik = 0 } = {}) => {
    const n = fijn ? 7 : 3, r = fijn ? 4 : 2, v0 = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, uit = t < .55 ? meng(voet, 1, glad(0, .55, t)) : Math.pow(Math.max(0, 1 - ((t - .55) / .45) ** (2 + spits)), .5 + .15 * spits); for (let j = 0; j <= r; j++) { const x = j / r * 2 - 1, w = x * b / 2 * Math.max(.06, uit), k = (.955 + .045 * t) * licht * (1 - .05 * (1 - t)), y = op * (1 - .55 * t) - bol * b * .25 * x * x; const g = top && t > top[0] && t < top[1] ? [.13, .14, .18] : grijs;
      punt([w, y, z0 + l * t], [x * bol * 1.5, 1, dik * (1 - t)], [k, k * .994, k * .98], g, [bot, bot, 0, zone], [0, 0, 0, 0], [x, t, 1]); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const q = v0 + i * (r + 1) + j; I.push(q, q + r + 1, q + 1, q + 1, q + r + 1, q + r + 2); }
  };
  for (const s of [0, 1]) for (let i = 0, b0 = B.vleugel + s * NV; i < NV; i++) {
    if (i < NP) { const q = i / (NP - 1), l = maat.pen(i); veer(b0 + i, l, .027 - .004 * q, { spits: 1.6 + q, bol: .18, voet: .42, grijs: [.3, .33, .4], top: [.72, 1.1] }); veer(b0 + i, l * .36, .0225, { op: .0016, z0: -.006 }); if (fijn) veer(b0 + i, l * .24, .02, { op: .003, z0: -.009 }); }
    else if (i < NP + NS) { const j = i - NP, l = maat.arm(j); veer(b0 + i, l, .0265, { spits: .4, voet: .62, top: [.7, .84] }); veer(b0 + i, l * .6, .024, { op: .0018, z0: -.008, voet: .7, spits: .2, top: j > 2 ? [.72, 1.1] : null }); if (fijn) veer(b0 + i, l * .38, .022, { op: .0034, z0: -.012, voet: .8, spits: .2 }); }
    else if (i < NP + NS + NT) veer(b0 + i, maat.rug(i - NP - NS), .033, { spits: .3, voet: .7, bol: .3 });
    else { // de voorrand: een dik, rond stukje vleugel met zachte dekveertjes, van de schouder tot de duim
      const v = P.length / 3, r = 4, L = [[.03, -.0045], [.012, -.0056], [-.001, -.0044], [-.0052, 0], [-.002, .0048], [.012, .0066], [.028, .0052], [.043, .0022], [.05, .0002]], j = i - NP - NS - NT, br = j > 7 ? .021 : .03, sm = j > 7 ? .62 : 1;
      L.forEach(([z, y], a) => { for (let c = 0; c <= r; c++) { const x = c / r * 2 - 1, p = L[Math.max(0, a - 1)], q = L[Math.min(L.length - 1, a + 1)], dz = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dz, dy), rnd = a > 6 ? Math.sqrt(1 - .55 * x * x) : 1; const k = a < 2 ? .9 : .985; punt([x * br / 2, y * sm * (1 - .2 * x * x) - .0035 * x * x * (a < 7 ? 1 : .4), z * sm * rnd + (a > 0 && a < 6 ? .005 * x * x : 0)], [x * .2, dz / l, -dy / l], [k, k * .994, k * .98], [.5, .54, .61], [b0 + i, b0 + i, 0, 2], [0, 0, 0, 0], [x * .8, a > 5 ? (a - 5) / 3 : 0, a > 3 ? 1 : 0]); } });
      for (let a = 0; a < L.length - 1; a++) for (let c = 0; c < r; c++) { const q = v + a * (r + 1) + c; I.push(q, q + r + 1, q + 1, q + 1, q + r + 1, q + r + 2); }
    }
  }
  for (let i = 0; i < NST; i++) { const q = Math.abs(i / (NST - 1) * 2 - 1); veer(B.staart + i, .108 - .008 * q * q, .0285, { spits: .1, voet: .5, bol: .12, zone: 3, top: [.76, .92] }); veer(B.staart + i, .05, .023, { op: .0032, z0: -.012, voet: .8, zone: 1 }); veer(B.staart + i, .056, .022, { op: -.0034, z0: -.014, voet: .8, zone: 1, licht: .93 }); }
  for (const s of [0, 1]) { // poot: gevederde dij, een schubbige loop en een voet met vier tenen en nageltjes
    const b = B.poot + s * 3, rood = kl('#b8433e'), licht = kl('#d2675c'), nagel = kl('#3a2a2c');
    { const L = [[-.014, .015, .019], [.004, .0185, .0215], [.02, .013, .0155], [.036, .008, .009], [.047, .0048, .0052], [.053, .003, .003]], r = fijn ? 10 : 6, v = P.length / 3; L.forEach(([z, a, c], i) => { for (let j = 0; j <= r; j++) { const h = j / r * TAU, k = .9 - .05 * i / 5; lijn([0, 0, 0], [Math.cos(h) * a, Math.sin(h) * c, z], [Math.cos(h), Math.sin(h), .35], [k, k * .99, k * .965], [.4, .44, .52], b, 1); } }); net(v, L.length - 1, r); }
    { const L = [[-.004, .0034], [.002, .0036], [.012, .0026], [.026, .0026], [.036, .0033], [.041, .0024]], r = fijn ? 7 : 5, v = P.length / 3; L.forEach(([z, a], i) => { for (let j = 0; j <= r; j++) { const h = j / r * TAU, k = i % 2 ? licht : rood; lijn([0, 0, 0], [Math.cos(h) * a, Math.sin(h) * a, z], [Math.cos(h), Math.sin(h), 0], k, k, b + 1, 3); } }); net(v, L.length - 1, r); }
    for (const [h, l] of [[-.55, .026], [0, .032], [.55, .026], [PI, .015]]) { const L = [[-.002, .0026], [.3, .0023], [.42, .0027], [.66, .002], [.76, .0023], [.86, .0016], [.93, .0011], [1.06, .0002]], r = fijn ? 6 : 4, v = P.length / 3, c = Math.cos(h), q = Math.sin(h); L.forEach(([t, a], i) => { const z = t < 0 ? t : t * l, k = i > 5 ? nagel : i % 2 ? licht : rood; for (let j = 0; j <= r; j++) { const m = j / r * TAU, x = Math.cos(m) * a, y = Math.sin(m) * a * .85 + (i > 6 ? -.0012 : 0); lijn([0, 0, 0], [x * c + z * q, y, z * c - x * q], [Math.cos(m) * c, Math.sin(m), -Math.cos(m) * q], k, k, b + 2, 3); } }); net(v, L.length - 1, r); }
  }
  const g = new THREE.BufferGeometry(), zet = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); zet('position', P, 3); zet('normal', N, 3); zet('color', K, 3); zet('grijs', G, 3); zet('bot', BOT, 4); zet('extra', EX, 4); zet('veer', VR, 3); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), .4); return g;
}
const maat = { pen: i => [.1, .108, .116, .125, .134, .143, .151, .156, .156, .148][i], arm: i => .1 - .012 * i / 9, rug: i => .086 - .006 * i };

/* ---------- Vleugel: van de stand van de gewrichten naar de plaats van elke pen ---------- */
function vleugelbouw(THREE) {
  const V3 = THREE.Vector3, D = GR, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new V3(), Y = new V3(), Z = new V3(), P = new V3(), A = [new V3(), new V3(), new V3()], H = [new V3(), new V3(), new V3()], S = new V3(...SCHOUDER), E = new V3(), W = new V3(), T = new V3(), t1 = new V3();
  const rij = (F, a, uit) => uit.copy(F[0]).multiplyScalar(Math.cos(a)).addScaledVector(F[2], Math.sin(a));
  const stel = (F, phi, psi, tau) => { M.makeRotationZ(phi); t.makeRotationY(-psi); M.multiply(t); t.makeRotationX(tau); M.multiply(t); return M; }, t = new THREE.Matrix4(), t2 = new THREE.Matrix4();
  const as = (y, z, uit) => { Z.copy(z).normalize(); X.crossVectors(y, Z).normalize(); Y.crossVectors(Z, X); t2.makeBasis(X, Y, Z); return uit.setFromRotationMatrix(t2); };
  // gevouwen: elke pen ligt op de huid. hoek = rond het lijf (0 = opzij, 90 = op de rug), z = langs het lijf, d = hoe ver erboven
  const huid = (hoek, z, d, uit) => { const c = Math.cos(hoek * D), s = Math.sin(hoek * D), cy = z > -.05 ? 0 : .006 * klem((-.05 - z) / .06, 0, 1); let r = .0; for (let i = 0; i < 40; i++) { const q = Math.min(afstand(c * r, cy + s * r, z, 0, 5), z < -.06 ? Math.hypot(c * r / 1.35, s * r + .002) - meng(.031, .011, klem((-.06 - z) / .15, 0, 1)) : 9); if (q > d - 2e-5) break; r += (d - q) * .8; } return uit.set(c * r, cy + s * r, z); };
  const dicht = []; for (let i = 0; i < NV; i++) {
    let h0, z0, h1, z1, d; if (i < NP) { const q = i / 9; h0 = meng(-4, -17, q); z0 = meng(-.006, -.04, q); h1 = meng(26, 64, q); z1 = z0 - maat.pen(i) * .97; d = .0034 + .0002 * i; } else if (i < NP + NS) { const q = (i - NP) / 9; h0 = meng(-30, 56, q); z0 = meng(.021, .012, q); h1 = meng(4, 70, q); z1 = z0 - maat.arm(i - NP) * .97; d = .0078 + .0003 * (i - NP); } else if (i < NP + NS + NT) { const q = (i - NP - NS) / 3; h0 = meng(56, 80, q); z0 = meng(.02, .034, q); h1 = meng(66, 84, q); z1 = z0 - maat.rug(i - NP - NS); d = .0118 - .0006 * q; }
    else { const q = Math.min(1, (i - NP - NS - NT) / 7), e = Math.max(0, i - NP - NS - NT - 7); h0 = meng(80, -24, q) + e * 1.5; z0 = .034 + .007 * Math.sin(q * PI) - .011 * e; h1 = h0 + 5 * q; z1 = z0 - .042; d = .0112 - .0026 * e; }
    const p = huid(h0, z0, i < NP + NS + NT ? d : -.007, new V3()), e = huid(h1, z1, d + (i < NP ? .001 : 0), new V3()), m = P.copy(p).add(e).multiplyScalar(.5), k = 1e-3, n = new V3(afstand(m.x + k, m.y, m.z, 0, 5) - afstand(m.x - k, m.y, m.z, 0, 5), afstand(m.x, m.y + k, m.z, 0, 5) - afstand(m.x, m.y - k, m.z, 0, 5), 0).normalize(); if (i < NP) n.lerp(t1.set(.9, .45, 0), .5).normalize();
    const mid = huid((h0 + h1) / 2, (z0 + z1) / 2, d, new V3()), lang = p.distanceTo(e), hol = -mid.sub(m).dot(n); const b = i < NP + NS + NT ? -klem(hol * 4 / (lang * lang), 0, 7) : 0; dicht.push({ p, q: as(n, e.clone().sub(p).addScaledVector(n, -b * lang * lang), new THREE.Quaternion()), b });
  }
  /* w: arm en hand (0 = gevouwen, 1 = gestrekt), phi = slag, psi = naar voren, tau = neus omlaag, phi2/tau2 = hetzelfde in de pols, buig = doorbuigen van de pennen, vouw = 1 ligt tegen het lijf */
  return function (w, s, uit, b0, bol = 0) {
    const f = klem(w.vouw, 0, 1), a1 = meng(-84, -26, w.arm) * D, a2 = meng(80, 22, w.arm) * D, a3 = meng(-92, -9, w.hand) * D; stel(0, w.phi, w.psi, w.tau).extractBasis(...A); t2.copy(M); M.makeRotationZ(w.phi2); t2.multiply(M); M.makeRotationX(w.tau2); t2.multiply(M); t2.extractBasis(...H);
    E.copy(S).addScaledVector(rij(A, a1, T), ARM[0]); W.copy(E).addScaledVector(rij(A, a2, T), ARM[1]); const hd = rij(H, a3, T);
    for (let i = 0; i < NV; i++) {
      let hoek, F = A, buig = 0, dak = 0; if (i < NP) { const q = i / 9; hoek = meng(a3 - .05, meng(-86, -13, Math.pow(q, .92)) * D, w.hand); F = H; P.copy(W).addScaledVector(hd, (i + .4) / NP * ARM[2]); dak = i * .0004; buig = w.buig * (.55 + .45 * q); }
      else if (i < NP + NS) { const q = (i - NP + .4) / NS; hoek = meng(-88, -96, q) * D; P.lerpVectors(W, E, q); dak = -(i - NP) * .0003; buig = w.buig * .35; }
      else if (i < NP + NS + NT) { const q = (i - NP - NS + .3) / NT; hoek = meng(-96, -101, q) * D; P.lerpVectors(E, S, q * .92); dak = -.003 - .0006 * (i - NP - NS); buig = w.buig * .2; }
      else { const j = i - NP - NS - NT; if (j < 8) { const q = j / 7; P.lerpVectors(S, W, q); P.addScaledVector(A[2], .012 * Math.sin(q * PI) * w.arm + .003); hoek = -92 * D; } else { P.copy(W).addScaledVector(hd, (j - 7.4) * .0145); F = H; hoek = meng(a3 - .1, a3 - 78 * D, w.hand); } }
      rij(F, hoek, T); X.copy(F[1]); if (i === NP || i === NP + 1) X.addScaledVector(H[1], i === NP ? .7 : .35).normalize(); P.addScaledVector(X, dak); as(X, T.clone ? T : T, Q);
      const d = dicht[i]; let bb = buig; if (f > 0) { P.lerp(t1.copy(d.p).addScaledVector(Y.set(0, 1, 0).applyQuaternion(d.q), bol * (i < NP ? .8 : i < NP + NS ? .95 * glad(-.5, 4, i - NP) : i < NP + NS + NT ? .95 : i < NV - 4 ? .5 : .1)), f); if (f >= 1) Q.copy(d.q); else Q.slerp(d.q, f); bb = meng(buig, d.b, f); }
      const k = (b0 + i) * 8; uit[k] = s * P.x; uit[k + 1] = P.y; uit[k + 2] = P.z; uit[k + 3] = bb; uit[k + 4] = Q.x; uit[k + 5] = s * Q.y; uit[k + 6] = s * Q.z; uit[k + 7] = Q.w;
    }
  };
}

/* ---------- De zwerm: een keer uitrekenen, daarna enkel nog aflezen ---------- */
const TIK = 30, KOL = 5; // per dertigste seconde: x, y, z, fase van de vleugelslag en zweven
function zwerm(D) {
  const n = D.length, S = D.map(d => ({ p: [...d.p], v: [0, 0, 0], a: [0, 0, 0], fase: d.f, zw: 0 })), stappen = Math.ceil(Math.max(...D.map(d => d.weg + d.Ts)) * TIK) + 2; for (const d of D) d.tafel = new Float32Array((Math.ceil(d.Ts * TIK) + 3) * KOL);
  const C = t => { const f = .15 + t * .56 + .32 * glad(0, 4, t) * t, a = f - .42 * Math.sin(f), R = 1 + .07 * Math.sin(t * .8); return [Math.sin(a) * 6.4 * R, 13.7 + 1.3 * glad(1, 5, t) + 1.1 * Math.sin(t * .62) - .7 * glad(9, 14, t), Math.cos(a) * 7.2 * R + 1.6]; }; // een ovaal rond de toren, met de meeste tijd aan de voorkant
  for (let k = 0; k < stappen; k++) {
    const T = k / TIK, c = C(T), c2 = C(T + .1); D.forEach((d, i) => { const t = T - d.weg, s = S[i], nr = Math.round(t * TIK); if (t < -.5 / TIK) return; if (nr * KOL + KOL <= d.tafel.length) { d.tafel.set([...s.p, s.fase, s.zw], nr * KOL); }
      const aan = glad(.15, 1.7, t), h = glad(0, .5, t), a = [0, 0, 0], vc = [0, 1, 2].map(j => (c2[j] - c[j]) / .1), sl = [d.sl[0] + .7 * Math.sin(T * .7 + d.f), d.sl[1] + .45 * Math.sin(T * 1.1 + d.f * 2), d.sl[2] + .7 * Math.sin(T * .9 + d.f * 3)];
      const doel = [c[0] + sl[0], c[1] + sl[1], c[2] + sl[2]]; { const h1 = Math.atan2(s.p[0], s.p[2]), dh = hoekje(Math.atan2(doel[0], doel[2]) - h1); if (Math.abs(dh) > 1.05) { const q = h1 + Math.sign(dh) * 1.05, r = 6.6; doel[0] = Math.sin(q) * r; doel[2] = Math.cos(q) * r; } const r = Math.hypot(doel[0], doel[2]); if (r < 6) { doel[0] *= 6 / r; doel[2] *= 6 / r; } } // wie achterblijft, vliegt om de toren heen
      for (let j = 0; j < 3; j++) a[j] = aan * ((doel[j] - s.p[j]) * 1.5 + (vc[j] - s.v[j]) * 1.9) + (1 - aan) * (d.sprong[j] * (j === 1 ? 9.5 : 6) * (1 - glad(.5, 1.2, t)) * (.4 + .6 * h) - s.v[j] * .5);
      { const al = Math.hypot(...a), mx = 14; if (al > mx) for (let j = 0; j < 3; j++) a[j] *= mx / al; }
      for (let q = 0; q < n; q++) if (q !== i && T >= D[q].weg) { const u = S[q].p, x = s.p[0] - u[0], y = s.p[1] - u[1], z = s.p[2] - u[2], l = Math.hypot(x, y * 1.4, z); if (l < 2.1) { const f = 20 * (1 - l / 2.1) / (l + .15); a[0] += x * f; a[1] += y * f; a[2] += z * f; } } // elkaar niet raken
      { const l = Math.hypot(s.p[0], s.p[2]); if (l < 5.2 && t > .5) { const in_ = Math.min(0, (s.v[0] * s.p[0] + s.v[2] * s.p[2]) / l), f = (5.2 - l) * 8 - in_ * 5 * glad(5.2, 4.2, l); a[0] += s.p[0] / l * f; a[2] += s.p[2] / l * f; } } // weg van de toren
      const al = Math.hypot(...a), mx = 24; if (al > mx) for (let j = 0; j < 3; j++) a[j] *= mx / al; for (let j = 0; j < 3; j++) { s.a[j] += (a[j] - s.a[j]) * Math.min(1, 9 / TIK); s.v[j] += s.a[j] / TIK; s.p[j] += s.v[j] / TIK; }
      const v = Math.hypot(...s.v), lui = t > 2.6 && t < d.Ts - .5 && s.a[1] < 1.2 && s.v[1] < .9 && Math.sin(T * d.rit + d.f) > .5 ? 1 : 0; s.zw += (lui - s.zw) * Math.min(1, 5.5 / TIK); const kracht = klem(.45 + .1 * s.v[1] + .045 * Math.hypot(s.a[0], s.a[1], s.a[2]) + .35 * (1 - klem(v / 6, 0, 1)), 0, 1); s.fase += TAU * meng(4.5, 7.6, kracht) * d.F / TIK * meng(1, .55, s.zw); });
  }
}
// Een vijfdegraads boog tussen twee toestanden: plaats, snelheid en versnelling sluiten aan
const boog = (p0, v0, a0, p1, v1, a1, T) => p0.map((_, j) => { const h = p1[j] - p0[j] - v0[j] * T - a0[j] * T * T / 2, k = v1[j] - v0[j] - a0[j] * T, l = a1[j] - a0[j]; return [p0[j], v0[j], a0[j] / 2, (20 * h - 8 * k * T + l * T * T) / (2 * T ** 3), (-30 * h + 14 * k * T - 2 * l * T * T) / (2 * T ** 4), (12 * h - 6 * k * T + l * T * T) / (2 * T ** 5)]; }), lees = (c, t, uit) => { for (let j = 0; j < 3; j++) { const q = c[j]; uit[j] = q[0] + t * (q[1] + t * (q[2] + t * (q[3] + t * (q[4] + t * q[5])))); } return uit; };

/* ---------- De duiven zelf ---------- */
export function maakDuiven({ THREE, root, camera, show = () => false }) {
  const V3 = THREE.Vector3, Qt = THREE.Quaternion, r0 = reeks(20261224), rT = reeks(3249) /* landingstijden, zo gekozen dat niemand elkaar of de toren raakt */;
  // kant 0 = voor, 1 = rechts, 3 = links. Dan de plaats op de rand en waar ze naar kijkt. De laatste vijf wonen op het plein
  const PLEKKEN = [[0, -1.72, .95], [0, -1, -1.15], [0, -.2, 1.25], [0, .62, -1.05], [0, 1.5, 1.1], [1, -1.5, -1.2], [1, -.2, 1.0], [1, 1.2, 1.3], [3, .6, -1.1], [3, 1.6, 1.0], [1, .5, -1.1], [3, -1.65, 1.2], [3, -.9, -1.0], [3, -.15, 1.15], [1, -.85, 1.2]].map(([kant, x, kijk], i) => {
    const a = kant * PI / 2, r = 2.69, plein = i >= 10, G = [[3.1, 6.9], [4.2, 7.5], [3.6, 8.1], [4.7, 6.7], [2.7, 7.9]][i - 10];
    return { nr: i, plein, a, x, rand: { p: [Math.cos(a) * x + Math.sin(a) * r, RAND, -Math.sin(a) * x + Math.cos(a) * r], ry: a + kijk, kant: a, x }, grond: G && { p: [G[0], GROND, G[1]], ry: [2.2, -1.9, .4, -.7, 1.3][i - 10] }, s: plein ? 1.18 + .1 * r0() : 1.48 + .14 * r0(), f: r0() * TAU, F: .94 + .12 * r0(), rit: .75 + .5 * r0(), weg: .02 + .5 * r0(), T: (r0(), VLIEG - 1.7 + 3.2 * rT()), sl: [(r0() - .5) * 5, (r0() - .5) * 3, (r0() - .5) * 5], tint: [[0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0], [.9, .12, .2, .9], [0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0], [.95, .1, 0, .95], [0, 0, 0, 0]][i], klim: r0() }; });
  const N = PLEKKEN.length, LAND = 3.1;
  for (const d of PLEKKEN) { const t = d.thuis = d.plein ? d.grond : d.rand, a = d.plein ? .7 : d.a + (r0() - .5) * .5; d.p = [...t.p]; d.sprong = [Math.sin(a) * 1.1, 1.25 + .3 * r0(), Math.cos(a) * 1.1]; if (d.plein) d.weg += .06; d.Ts = d.T - LAND; }
  zwerm(PLEKKEN);

  /* Mesh, botjes in een textuur en de schaduwvlekjes onder de poten */
  const bot = new Float32Array(NB * 2 * 4 * N), tex = new THREE.DataTexture(bot, NB * 2, N, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide, emissive: '#a9aec4', emissiveIntensity: .6 });
  mat.onBeforeCompile = s => {
    s.uniforms.tBot = { value: tex };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
uniform highp sampler2D tBot; attribute vec3 grijs; attribute vec4 bot; attribute vec4 extra; attribute vec3 veer; attribute vec4 iTint; attribute vec3 iStand; varying vec3 vVeer; varying vec2 vGlans; varying vec3 vRust;
vec3 draai(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void botje(float b,vec3 p,vec3 n,out vec3 P,out vec3 M){int i=int(b+.5)*2;vec4 a=texelFetch(tBot,ivec2(i,gl_InstanceID),0),q=texelFetch(tBot,ivec2(i+1,gl_InstanceID),0);float z=max(p.z,0.);if(a.w!=0.){p.y+=a.w*z*z;n=normalize(vec3(n.x,n.y,n.z-2.*a.w*z*n.y));}P=draai(q,p)+a.xyz;M=draai(q,n);}`)
      .replace('#include <beginnormal_vertex>', `vec3 dP,objectNormal;{vec3 p0=position+normal*(extra.x*iStand.x+extra.y*iStand.y+extra.w*iStand.z),P1,M1;botje(bot.x,p0,normal,dP,objectNormal);if(bot.z>0.){botje(bot.y,p0,normal,P1,M1);dP=mix(dP,P1,bot.z);objectNormal=normalize(mix(objectNormal,M1,bot.z));}}`)
      .replace('#include <begin_vertex>', 'vec3 transformed=dP;')
      .replace('#include <color_vertex>', `float zn=bot.w,tk=zn<.5?iTint.x:zn<1.5?iTint.y:zn<2.5?iTint.z:iTint.w;vColor.xyz=mix(color.xyz,grijs*(color.xyz/max(.02,max(color.x,max(color.y,color.z)))),tk);if(veer.z<.5&&zn>2.5)vColor.xyz=color.xyz;vVeer=veer;vGlans=vec2(extra.z,iTint.x);vRust=position*(1.-step(.5,veer.z))*(1.-step(2.5,zn));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVeer;varying vec2 vGlans;varying vec3 vRust;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ // rand, schacht en baarden van een pen, en fijne dekveertjes op het lijf
 if(vVeer.z>.5){float e=abs(vVeer.x),l=vVeer.y;diffuseColor.rgb*=(1.-.2*smoothstep(.62,1.,e))*(1.-.16*smoothstep(.8,1.,l))*(1.-.09*(1.-smoothstep(.02,.09,e))*step(.05,l))*(.985+.015*sin((l*46.-e*9.)*6.283));}
 else if(dot(vRust,vRust)>0.){vec2 u=vec2(atan(vRust.x,vRust.y+.0)*7.,(vRust.z*.8-vRust.y*.6)*95.);u.x+=.5*mod(floor(u.y),2.);vec2 f=fract(u)-.5;float d=length(vec2(f.x,f.y*.8+.12));diffuseColor.rgb*=1.-.055*smoothstep(.34,.6,d);}
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(vGlans.x>.01){float c=dot(normalize(vNormal),normalize(vViewPosition));vec3 g=mix(vec3(.5,1.15,.85),vec3(1.25,.7,1.2),smoothstep(.35,.8,c+.12*sin(vRust.y*160.)));diffuseColor.rgb*=mix(vec3(1.),g,vGlans.x*mix(.13,.8,vGlans.y));}
totalEmissiveRadiance*=diffuseColor.rgb;`);
  }; mat.customProgramCacheKey = () => 'duif2';
  const geo = [bouw(THREE, true), bouw(THREE, false)], stand = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), tint = new THREE.InstancedBufferAttribute(new Float32Array(PLEKKEN.flatMap(d => d.tint)), 4); stand.setUsage(THREE.DynamicDrawUsage); for (const g of geo) { g.setAttribute('iStand', stand); g.setAttribute('iTint', tint); }
  const D_ = { weg: false }; // weg: even niet te zien, voor een beeld waarin ze zouden storen
  const lijf = new THREE.InstancedMesh(geo[1], mat, N); lijf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lijf.frustumCulled = false; root.add(lijf);
  const vlekMat = new THREE.MeshBasicMaterial({ color: '#1b1630', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); vlekMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iVlek;varying vec3 vVl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVl=vec3(uv*2.-1.,iVlek);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVl;').replace('#include <color_fragment>', '#include <color_fragment>\n{float d=clamp(1.-dot(vVl.xy,vVl.xy),0.,1.);diffuseColor.a*=vVl.z*d*d;}'); }; vlekMat.customProgramCacheKey = () => 'duifvlek';
  const vg = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), vlekA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); vlekA.setUsage(THREE.DynamicDrawUsage); vg.setAttribute('iVlek', vlekA); const vlek = new THREE.InstancedMesh(vg, vlekMat, N); vlek.instanceMatrix.setUsage(THREE.DynamicDrawUsage); vlek.frustumCulled = false; vlek.renderOrder = 1; root.add(vlek);

  /* De stand van een duif. Alles hierin loopt vloeiend naar zijn doel, in de lucht en op de grond */
  const vl = () => ({ arm: 0, hand: 0, phi: -.9, psi: 0, tau: 0, phi2: 0, tau2: 0, buig: 0, vouw: 1 });
  const vogels = PLEKKEN.map(d => ({ d, rnd: reeks(977 + d.nr * 131), t: 1e9, doel: d.thuis, plek: d.thuis, p: new V3(...d.thuis.p), ry: d.thuis.ry, v: 0, af: null, schuif: [0, 0, 0], bogen: null,
    neus: 28 * GR, rol: 0, hoog: .092, kx: 0, ky: .127, kz: .05, kry: 0, krx: 0, krz: 0, bol: 0, bolw: 0, krop: 0, waaier: .06, stp: .12, wL: vl(), wR: vl(), los: 0, vouwtijd: 9,
    voet: [0, 1].map(() => ({ x: 0, y: 0, z: 0, ry: 0, x0: 0, z0: 0, ry0: 0, x1: 0, z1: 0, ry1: 0, t: 1, til: 0 })), vast: false, laatst: 0, kopw: null, zak: 0, zakv: 0,
    daad: null, dt: 0, wacht: 1 + 5 * r0(), kijk: { y: 0, x: 0, z: 0, t: 0 }, knik: 9, tocht: null, vuil: 3 }));
  const wereld = b => b.d.s, T = { p: [0, 0, 0], q: [0, 0, 0], r: [0, 0, 0] }, tmp = [0, 0, 0], A = new V3(), Bv = new V3(), Cv = new V3(), OP = new V3(0, 1, 0), QL = new Qt(), QI = new Qt(), QK = new Qt(), Q1 = new Qt(), Q2 = new Qt(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), M = new THREE.Matrix4(), M3 = new THREE.Matrix4(), SCH = new V3();
  const vouwen = vleugelbouw(THREE);
  function plant(b) { // beide poten onder het lijf
    const s = b.d.s, c = Math.cos(b.ry), q = Math.sin(b.ry); b.voet.forEach((v, i) => { const x = (i ? -1 : 1) * .021 * s, z = .006 * s; v.x = v.x0 = v.x1 = b.p.x + c * x + q * z; v.z = v.z0 = v.z1 = b.p.z - q * x + c * z; v.y = b.p.y; v.ry = v.ry0 = v.ry1 = b.ry + (i ? -.12 : .12); v.t = 1; v.til = 0; }); b.vast = true; b.kopw = null; }
  vogels.forEach(plant);
  function opvliegen(b, t = 0) {
    const d = b.d, naar = d.plein && !show() ? d.grond : d.rand; if (b.t < 1e8 && t > 0 || t > .1) b.schuif = [0, 0, 0]; else b.schuif = [b.p.x - d.p[0], b.p.y - d.p[1], b.p.z - d.p[2]];
    b.t = t; b.doel = naar; b.daad = null; b.tocht = null; b.ry0 = b.ry; b.vuil = 3; b.v = 0;
    const T0 = d.Ts, h = 1 / TIK, k = Math.round(T0 * TIK), g = i => [0, 1, 2].map(j => d.tafel[i * KOL + j]), p0 = g(k), q = g(k - 1), r = g(k + 1), v0 = p0.map((_, j) => (r[j] - q[j]) / 2 / h), a0 = p0.map((x, j) => (r[j] + q[j] - 2 * x) / h / h); // landen: eerst naar een punt ervoor, dan remmend tot op de plek
    const uit = naar.kant === undefined ? naar.ry + PI : naar.kant + klem(hoekje(naar.ry - naar.kant), -1, 1) * -.75, ver = naar.kant === undefined ? 1.7 : 1.35, w = [naar.p[0] + Math.sin(uit) * ver, naar.p[1] + (naar.kant === undefined ? .75 : .28), naar.p[2] + Math.cos(uit) * ver], v = [-Math.sin(uit) * 2.5, naar.kant === undefined ? -1.1 : -.35, -Math.cos(uit) * 2.5], a = [Math.sin(uit) * 1.6, .7, Math.cos(uit) * 1.6];
    b.kom = uit + PI; b.bogen = [boog(p0, v0, a0, w, v, a, LAND - .9), boog(w, v, a, [...naar.p], [-Math.sin(uit) * .35, -.22, -Math.cos(uit) * .35], [Math.sin(uit) * 1.5, 0, Math.cos(uit) * 1.5], .9)];
  }
  function baan(b, t, uit) { // plaats van de poten in de lucht
    const d = b.d; if (t >= d.T) return lees(b.bogen[1], .9, uit); if (t >= d.Ts) { const u = t - d.Ts; return u < LAND - .9 ? lees(b.bogen[0], u, uit) : lees(b.bogen[1], u - LAND + .9, uit); }
    const x = Math.max(0, t) * TIK, i = Math.floor(x), q = x - i, F = d.tafel, m = F.length / KOL - 1, g = (k, j) => F[klem(k, 0, m) * KOL + j], f = 1 - glad(.2, 3, t); for (let j = 0; j < 3; j++) { const b0 = g(i, j), c = g(i + 1, j), m0 = i ? (c - g(i - 1, j)) / 2 : 0, m1 = (g(i + 2, j) - b0) / 2; uit[j] = b0 + q * m0 + q * q * (3 * (c - b0) - 2 * m0 - m1) + q * q * q * (2 * (b0 - c) + m0 + m1) + b.schuif[j] * f; } return uit;
  }
  const kolom = (b, t, j) => { const x = klem(t, 0, b.d.Ts) * TIK, i = Math.floor(x), F = b.d.tafel, a = F[i * KOL + j], c = F[Math.min(F.length / KOL - 1, i + 1) * KOL + j]; return a + (c - a) * (x - i); };
  const naar = (b, k, doel, snel, dt) => { b[k] += (doel - b[k]) * (1 - Math.exp(-snel * dt)); }, vnaar = (w, D, snel, dt) => { const e = 1 - Math.exp(-snel * dt); for (const k in D) w[k] += (D[k] - w[k]) * e; };
  const SL = vl();
  function lucht(b, dt) { // in de vlucht volgt alles uit de baan: snelheid, versnelling en dus de kracht die de vleugels moeten geven
    const d = b.d, t = b.t - d.weg - HURK, s = d.s; if (t < 0) { // door de poten zakken, vleugels los
      const g = glad(-HURK, -.02, t); naar(b, 'hoog', .066, 30, dt); naar(b, 'neus', 12 * GR, 24, dt); naar(b, 'ky', .115, 20, dt); naar(b, 'kz', .075, 20, dt); naar(b, 'kry', 0, 20, dt); naar(b, 'krx', -.1, 20, dt); naar(b, 'krz', 0, 20, dt); naar(b, 'bol', 0, 20, dt); naar(b, 'krop', 0, 20, dt); if (g > .25) for (const w of [b.wL, b.wR]) vnaar(w, { arm: .7, hand: .5, phi: 1.1, psi: -.1, tau: 0, phi2: .1, tau2: 0, buig: 0, vouw: 0 }, 26, dt); b.kopw = null; b.los = 0; return true; }
    if (t >= d.T) { b.t = 1e9; b.p.set(...b.doel.p); b.plek = b.doel; b.vouwtijd = 0; b.zakv = -.5; b.wacht = 2.5 + 4 * b.rnd(); b.v = 0; plant(b); return false; }
    b.vast = b.vast && t < .06; const h = .05; baan(b, t, T.p); baan(b, Math.max(0, t - h), T.q); baan(b, Math.min(d.T, t + h), T.r); const h1 = Math.min(t, h), h2 = Math.min(d.T - t, h), hv = h1 + h2 || h; let vx = (T.r[0] - T.q[0]) / hv, vy = (T.r[1] - T.q[1]) / hv, vz = (T.r[2] - T.q[2]) / hv, ax = 0, ay = 0, az = 0; if (h1 >= h && h2 >= h) { ax = (T.r[0] + T.q[0] - 2 * T.p[0]) / h / h; ay = (T.r[1] + T.q[1] - 2 * T.p[1]) / h / h; az = (T.r[2] + T.q[2] - 2 * T.p[2]) / h / h; }
    const vh = Math.hypot(vx, vz), rem = glad(d.T - 1.25, d.T - .45, t), op = 1 - glad(.25, 1.6, t), eind = glad(d.T - .16, d.T, t), koers = vh > .25 && t > .05 ? Math.atan2(vx, vz) : t < 1 ? b.ry : b.kom, sn = meng(9, 30, glad(.3, 1.5, t));
    b.ry += hoekje((rem > .2 ? b.kom : koers) - b.ry) * (1 - Math.exp(-(t < .8 ? 5 : 12) * dt)); const dwars = vh > .4 ? (ax * Math.cos(b.ry) - az * Math.sin(b.ry)) : 0, klim = Math.atan2(vy, Math.max(1.4, vh)); // + = naar links versnellen
    const zw = kolom(b, t, 4) * (t < d.Ts ? 1 : 0), fase = t < d.Ts ? kolom(b, t, 3) : kolom(b, d.Ts, 3) + TAU * d.F * (5.4 * (t - d.Ts) + .32 * (t - d.Ts) ** 2), traag = 1 - glad(1.5, 5.5, vh), kracht = klem(.42 + .05 * ay + .09 * vy + .5 * traag + .02 * Math.abs(dwars), .2, 1);
    naar(b, 'neus', meng(klim * .55 + .02, .62 + .1 * op, Math.max(traag * .85, op * .8)) * (1 - rem) + rem * meng(1.08, .62, eind), sn, dt); naar(b, 'rol', -klem(Math.atan2(dwars, 9.8 + Math.max(-4, ay)), -.95, .95) * (1 - rem) * glad(.2, .9, t), 9, dt);
    // de slag: neer (iets langer, vleugel breed en vooruit) en op (pols gevouwen)
    const x = ((fase / TAU) % 1 + 1) % 1, NEER = .54, neer = x < NEER, u = neer ? x / NEER : (x - NEER) / (1 - NEER), co = Math.cos(PI * u) * (neer ? 1 : -1), si = Math.sin(PI * u), amp = meng(.52, 1.12, Math.max(kracht * .9, op, rem * .85)) * (1 - zw), mid = meng(.12, .2, traag) + zw * .16 * d.F, vouwslag = (neer ? 0 : Math.pow(si, .8)) * (1 - zw), vol = (neer ? si : 0) * (1 - zw), diep = Math.max(traag, rem, op);
    SL.phi = mid + amp * co; SL.arm = 1 - meng(.42, .6, diep) * vouwslag - .08 * zw; SL.hand = 1 - meng(.5, .72, diep) * vouwslag - .1 * zw * (1 - klem(-vy * .3, 0, 1)); SL.psi = .04 - meng(.1, .55, diep) * co * (1 - zw) + .05 * zw; SL.tau = (.1 * vol - meng(.18, .5, diep) * vouwslag) - rem * .18; SL.phi2 = (-.75 * vouwslag * amp + .1 * vol + .06 * zw) ; SL.tau2 = .16 * vol - .45 * diep * vouwslag; SL.buig = (3.2 * vol * (.5 + .7 * kracht) - 1.3 * vouwslag + .9 * zw); SL.vouw = 0;
    const wsn = t < .3 ? 45 : 400; for (const [w, k] of [[b.wL, 1], [b.wR, -1]]) { vnaar(w, SL, wsn, dt); w.phi += k * b.rol * -.06; }
    const wip = -.009 * co * amp * (1 - rem * .4); b.p.set(T.p[0], T.p[1] + wip * s, T.p[2]); naar(b, 'hoog', meng(.092, .078, op * glad(.1, .4, t)), 14, dt); // het lijf deint tegen de slag in
    naar(b, 'waaier', klem(.1 + .7 * rem + .75 * op + .035 * Math.abs(dwars) + .12 * zw, 0, 1), 9, dt); naar(b, 'stp', .1 - .5 * rem * (1 - glad(d.T - .4, d.T - .1, t)) + .3 * glad(d.T - .4, d.T, t) - .35 * op * glad(.1, .4, t) + .03 * vol, 14, dt);
    naar(b, 'ky', meng(.056, .1, Math.max(rem, op * .7)), 8, dt); naar(b, 'kz', meng(.12, .085, Math.max(rem, op * .7)), 8, dt); naar(b, 'kx', 0, 12, dt); naar(b, 'kry', klem(dwars * .012, -.3, .3), 5, dt); naar(b, 'krx', klem(-klim * .35, -.3, .3) + .12 * rem, 7, dt); naar(b, 'krz', b.rol * .12, 8, dt); naar(b, 'bol', 0, 5, dt); naar(b, 'krop', .0045 * (1 - rem), 6, dt);
    b.los = glad(.1, .22, t); b.trek = glad(.35, .95, t) * (1 - glad(d.T - 1.15, d.T - .5, t)); b.voor = glad(d.T - .95, d.T - .35, t); b.eind = glad(d.T - .1, d.T, t); return true;
  }

  /* Rust: een daad is een functie van haar tijd die de doelen even verzet */
  const D0 = {}, basis = () => Object.assign(D0, { neus: 28 * GR, rol: 0, hoog: .092, ky: .127, kz: .05, kx: 0, bol: 0, krop: 0, waaier: .04, stp: .14, kop: null, w: null, wz: 0, poot: -1, snel: 7 });
  const nijp = (t, f) => Math.max(0, Math.sin(t * TAU * f)) ** 2;
  const DADEN = { // [duur, functie(t, D, b)]. kop = [ry, rx, rz, snelheid] ten opzichte van het lijf
    koer: [4.6, (t, D, b) => { const g = bult(0, .4, 4, 4.6, t), p = nijp(t, .9); D.krop = g * (.011 + .006 * p); D.neus = meng(28, 17 - 7 * p, g) * GR; D.ky = .127 - g * (.026 + .012 * p); D.kz = .05 + g * .016; D.hoog = .092 - .008 * g * p; D.bol = .002 * g; D.waaier = .04 + .3 * g * p; D.kop = [.25 * Math.sin(t * 1.7) * g, (.38 + .3 * p) * g, 0, 9]; D.snel = 9; }],
    borst: [4.2, (t, D, b) => { const g = bult(0, .5, 3.6, 4.2, t), s = b.kant, n = nijp(t, 3.4) * bult(.5, .6, 3.4, 3.6, t); D.ky = .127 - (.035 + .006 * n) * g; D.kx = s * .02 * g; D.kz = .05 + (.052 - .007 * n) * g; D.kop = [s * .45 * g, (1.95 + .25 * n) * g, s * .25 * g, 11]; D.bol = .0032 * g; D.neus = 32 * GR; }],
    vleugel: [5.4, (t, D, b) => { const g = bult(0, .5, 4.8, 5.4, t), s = b.kant, n = nijp(t, 3.8) * bult(.6, .7, 4.5, 4.7, t), q = .5 + .5 * Math.sin(t * 1.5); D.ky = .127 - (.022 + .014 * q) * g; D.kx = s * (.066 + .005 * n) * g; D.kz = .05 - (.03 + .012 * q) * g; D.kop = [s * 2.35 * g, (.95 + .22 * n) * g, s * -.2 * g, 11]; D.bol = .0028 * g; D.neus = 24 * GR; D.wz = s; D.w = { arm: .1 * g, hand: 0, phi: -.72, psi: 0, tau: 0, phi2: 0, tau2: 0, buig: 0, vouw: 1 - .13 * g }; }],
    strek: [3.4, (t, D, b) => { const g = bult(.1, .9, 2.4, 3.2, t), s = b.kant; D.neus = meng(28, 14, g) * GR; D.rol = s * -.1 * g; D.wz = s; D.w = { arm: .62 * g, hand: .95 * g, phi: meng(-.9, -.36, g), psi: -.95 * g, tau: -.2 * g, phi2: -.12 * g, tau2: 0, buig: .4 * g, vouw: 1 - g }; D.poot = s > 0 ? 0 : 1; D.g = g; D.waaier = .04 + .55 * g; D.wst = s * .35 * g; D.hoog = .088; D.kop = [-s * .2 * g, .1 * g, 0, 6]; D.snel = 6; }],
    hoog: [2.6, (t, D) => { const g = bult(.1, .7, 1.5, 2.4, t); D.neus = meng(28, 8, g) * GR; D.ky = .127 - .03 * g; D.kz = .05 + .045 * g; D.wz = 2; D.w = { arm: .55 * g, hand: .22 * g, phi: meng(-.9, 1.25, glad(0, .8, g)), psi: .15 * g, tau: 0, phi2: -.35 * g, tau2: 0, buig: .5 * g, vouw: 1 - glad(0, .4, g) }; D.kop = [0, .1 * g, 0, 7]; }],
    schud: [1.3, (t, D) => { const g = bult(.05, .4, .8, 1.25, t), tr = Math.sin(t * TAU * 7.5); D.bol = .007 * g; D.rol = .17 * g * tr; D.kop = [0, .1, -.3 * g * Math.sin(t * TAU * 7.5 - 1), 30]; D.waaier = .04 + .4 * g; D.snel = 34; D.ky = .127 - .014 * g; }],
    bol: [15, (t, D) => { const g = bult(0, 1.6, 13.6, 15, t); D.bol = .0085 * g; D.hoog = .092 - .025 * g; D.ky = .127 - .027 * g; D.kz = .05 + .006 * g; D.neus = 25 * GR; D.snel = 3; }], // opbollen in de kou, kop tussen de schouders
    stap: [1.5, () => {}], pik: [2.2, (t, D, b) => { const n = Math.min(b.aantal, Math.floor(t / .52)), u = n < b.aantal ? t - n * .52 : 0, g = t < b.aantal * .52 ? 1 - .32 * (1 - bult(.0, .16, .3, .5, u)) : 1 - glad(0, .3, t - b.aantal * .52); const l = t < .22 ? glad(0, .22, t) * g : g; D.neus = meng(28, -17, l) * GR; D.hoog = .092 - .017 * l; D.ky = meng(.127, -.046, l * l); D.kz = meng(.05, .112, glad(0, .7, l)); D.kop = [0, .72 * l + .1 * bult(.12, .16, .2, .3, u), 0, 22]; D.snel = 15; D.stp = .14 + .1 * l; }]
  };
  const RUSTIG = ['koer', 'borst', 'vleugel', 'strek', 'hoog', 'schud', 'bol', 'stap', 'stap', 'vleugel', 'borst', 'bol'];
  let rustig = 0; // zo lang nog tot er iemand iets nieuws mag doen: nooit allemaal tegelijk
  const buur = (b, x, z, r) => vogels.some(q => q !== b && Math.hypot(q.p.x - x, q.p.z - z) < r && Math.abs(q.p.y - b.p.y) < 1);
  function kies(b) {
    const r = b.rnd, bezig = vogels.reduce((n, q) => n + (q.daad && q.daad !== 'pik' && q.daad !== 'stap' && q.daad !== 'bol' ? 1 : 0), 0); if (rustig > 0) { b.wacht = .3 + .5 * r(); return; }
    if (b.plek.kant === undefined && r() < .78) { if (r() < .5) { b.daad = 'pik'; b.aantal = 1 + Math.floor(r() * 3); b.dt = 0; b.wacht = .2 + .8 * r(); } else for (let k = 0; k < 8; k++) { const h = b.ry + (r() - .5) * 3.2, l = .35 + 1.1 * r(), x = b.p.x + Math.sin(h) * l, z = b.p.z + Math.cos(h) * l; if (x > 2.15 && x < 5 && z > 5.75 && z < 8.7 && Math.hypot(x, z - 17.5) > 9 && !buur(b, x, z, .55)) { b.tocht = { x, z }; b.wacht = .4 + 1.5 * r(); break; } } return; }
    let n = RUSTIG[Math.floor(r() * RUSTIG.length)]; if (b.plek.kant !== undefined && r() < .2) n = 'stap'; if (bezig >= 3 && n !== 'stap') { b.wacht = 1 + r(); return; } b.kant = r() < .5 ? -1 : 1; b.daad = n; b.dt = 0; b.wacht = 1.5 + 6 * r(); rustig = .7;
    if (n === 'stap') { const P = b.plek; if (P.kant === undefined) b.ryDoel = b.ry + (r() - .5) * 1.6; else { const g = klem((r() - .5) * .24, -.14, .14), x = P.x + g, c = Math.cos(P.kant), q = Math.sin(P.kant); b.ryDoel = P.kant + (r() < .3 ? -1 : 1) * Math.sign(hoekje(b.ry - P.kant) || 1) * (.75 + .55 * r()); const px = c * x + q * 2.69, pz = -q * x + c * 2.69; if (!buur(b, px, pz, .56)) b.tocht = { x: px, z: pz, zij: true }; } }
  }
  function rust(b, dt) {
    const s = b.d.s, D = basis(); b.wacht -= dt; b.vouwtijd += dt; if (b.vouwtijd > 1.6 && !b.daad && !b.tocht && b.wacht <= 0) kies(b); if (b.daad) { b.dt += dt; const [T, f] = DADEN[b.daad]; if (b.dt >= T || b.daad === 'pik' && b.dt > b.aantal * .52 + .3) b.daad = null; else f(b.dt, D, b); }
    /* wandelen: het lijf glijdt gelijkmatig, elke poot staat stil tot ze achterblijft */
    let vx = 0, vz = 0, w = 0; if (b.ryDoel === undefined) b.ryDoel = b.ry; if (b.vouwtijd < 9 && b.vouwtijd > .35 && !b.gedraaid) { b.ryDoel = b.plek.ry; b.gedraaid = true; }
    if (b.tocht) { const x = b.tocht.x - b.p.x, z = b.tocht.z - b.p.z, l = Math.hypot(x, z), dr = hoekje(Math.atan2(x, z) - b.ry); if (l < .025) b.tocht = null; else { const vmax = b.tocht.zij ? .16 : .36 * glad(0, .16, l + .03) * (1 - glad(.5, 1.3, Math.abs(dr))); b.v += klem(vmax - b.v, -1.6 * dt, .9 * dt); if (!b.tocht.zij) { b.ryDoel = Math.atan2(x, z); vx = Math.sin(b.ry) * b.v; vz = Math.cos(b.ry) * b.v; } else { const q = Math.min(b.v, l / dt); vx = x / l * q; vz = z / l * q; } } } if (!b.tocht) { b.v = Math.max(0, b.v - 2 * dt); if (b.v > .02 && b.plek.kant === undefined) { vx = Math.sin(b.ry) * b.v; vz = Math.cos(b.ry) * b.v; } }
    { const h = hoekje(b.ryDoel - b.ry); w = klem(h * 6, -3.4, 3.4); if (Math.abs(h) < .01) w = 0; b.ry += w * dt; } b.p.x += vx * dt; b.p.z += vz * dt; b.p.y = b.plek.p[1];
    const loopt = Math.hypot(vx, vz), duur = loopt > .1 ? .17 : .15; let zwaait = b.voet.some(v => v.t < 1); const c0 = Math.cos(b.ry), q0 = Math.sin(b.ry), poot = i => { const x = (i ? -1 : 1) * (loopt > .2 ? .013 : .021) * s, z = .006 * s; return [b.p.x + c0 * x + q0 * z, b.p.z - q0 * x + c0 * z]; };
    if (!zwaait && b.zak > -.004) { let beste = -1, mx = 1; for (let i = 0; i < 2; i++) { const v = b.voet[i], [x, z] = poot(i), over = loopt > .05 ? ((v.x - x) * vx + (v.z - z) * vz) / loopt : 0, ver = Math.hypot(v.x - x, v.z - z), e = Math.max((loopt > .05 ? -over / (.034 * s) : 0), ver / (.05 * s), Math.abs(hoekje(v.ry - b.ry - (i ? -.12 : .12))) / .3) + (i !== b.laatst ? .15 : 0); if (e > mx) { mx = e; beste = i; } } if (beste < 0 && loopt < .02 && w === 0) for (let i = 0; i < 2; i++) { const v = b.voet[i], [x, z] = poot(i); if (Math.hypot(v.x - x, v.z - z) > .012 * s) beste = i; }
      if (beste >= 0) { const v = b.voet[beste]; v.x0 = v.x; v.z0 = v.z; v.ry0 = v.ry; v.t = 0; v.T = duur; b.laatst = beste; b.kopstoot = loopt > .15; } }
    b.voet.forEach((v, i) => { if (v.t >= 1) return; v.t = Math.min(1, v.t + dt / v.T); const [x, z] = poot(i), vooruit = (1 - v.t) * v.T + .085, wx = x + vx * vooruit, wz = z + vz * vooruit; const e = glad(0, 1, v.t); if (v.t < .75) { v.x1 = wx; v.z1 = wz; v.ry1 = b.ry + w * vooruit + (i ? -.12 : .12); } v.x = meng(v.x0, v.x1, e); v.z = meng(v.z0, v.z1, e); v.ry = v.ry0 + hoekje(v.ry1 - v.ry0) * e; v.til = Math.sin(v.t * PI) * (loopt > .2 ? .02 : .014) * s; if (v.t >= 1) v.til = 0; });
    b.voet.forEach(v => { v.y = b.p.y; });
    /* landen: de poten vangen op, en de vleugels vouwen in twee tijden */
    b.zakv += (-b.zak * 420 - b.zakv * 26) * dt; b.zak += b.zakv * dt; const t = b.vouwtijd, vers = t < 1.7;
    if (vers) { const o = 1 - glad(.0, .28, t), weer = bult(.62, .78, .86, 1.12, t), half = (1 - glad(.1, .42, t)); D.waaier = .04 + .8 * (1 - glad(.1, .6, t)) + .2 * weer; D.neus = meng(28, 35, 1 - glad(.05, .5, t)) * GR; D.stp = .14 + .3 * (1 - glad(.1, .6, t)); D.snel = 13; D.wz = 2; D.w = { arm: .85 * o + .16 * half + .12 * weer, hand: .8 * o + .1 * half + .04 * weer, phi: meng(-.75, .95, o) + .22 * weer, psi: -.1, tau: -.1 * o, phi2: -.1, tau2: 0, buig: .4 * o, vouw: glad(.16, .5, t) * (1 - .32 * weer) }; D.wsn = 24; }
    /* de kop: schokkend kijken, stilhouden tijdens het stappen */
    const K = b.kijk, r = b.rnd; K.t -= dt; if (K.t <= 0) { K.t = r() < .3 ? .16 + .3 * r() : .5 + 2.4 * r() * (b.daad === 'bol' ? 2 : 1); const wijd = b.daad === 'bol' ? .5 : 1; K.y = (r() - .5) * 2.3 * wijd; K.x = (r() - .55) * .4; K.z = r() < .35 ? (r() - .5) * .7 : 0; if (r() < .16) b.knik = 0; } b.knik += dt; const kn = b.knik < .5 ? bult(0, .08, .12, .3, b.knik) : 0;
    let ky = K.y, kx = K.x + .12 * kn, kz = K.z, ks = 26; if (loopt > .1) { ky *= .15; kx = .02; kz = 0; } if (D.kop) { [ky, kx, kz, ks] = D.kop; } D.ky -= .014 * kn; D.kz += .012 * kn;
    for (const k of ['neus', 'rol', 'hoog', 'ky', 'kx', 'bol', 'krop', 'waaier', 'stp']) naar(b, k, D[k], k === 'bol' && b.daad === 'bol' ? 2 : D.snel, dt); naar(b, 'kry', ky, ks, dt); naar(b, 'krx', kx, ks, dt); naar(b, 'krz', kz, ks, dt); naar(b, 'wst', D.wst || 0, 6, dt);
    if (loopt > .15) { // de kop blijft in de wereld op haar plaats, en schiet bij elke stap naar voren
      const nu = b.p.x * q0 + b.p.z * c0; if (b.kopw === null) b.kopw = nu + b.kz * s; if (b.kopstoot) { b.kopstoot = false; b.kopd = nu + (.074 + .03) * s + b.v * .06; b.stoot = 0; } if (b.stoot < .12) { b.stoot += dt; b.kopw += (b.kopd - b.kopw) * (1 - Math.exp(-30 * dt)); } b.kz = klem((b.kopw - nu) / s, .02, .096); b.kopRy = b.ry; } else { b.kopw = null; naar(b, 'kz', D.kz, D.snel * 1.3, dt); }
    for (const [w_, k] of [[b.wL, 1], [b.wR, -1]]) { const mee = D.w && (D.wz === 2 || D.wz === k); if (mee) vnaar(w_, D.w, D.wsn || 12, dt); else if (w_.vouw < 1 || w_.arm > .001) { vnaar(w_, { arm: 0, hand: 0, phi: -.9, psi: 0, tau: 0, phi2: 0, tau2: 0, buig: 0, vouw: 1.02 }, 10, dt); if (w_.vouw > .999) { Object.assign(w_, vl()); b.vuil = Math.max(b.vuil, 2); } } }
    b.los = 0; b.trek = 0; b.voor = 0; b.pootg = D.poot >= 0 ? D.g : 0; if (D.poot >= 0) b.pooti = D.poot; if (b.vouwtijd > 1.7) b.gedraaid = b.vouwtijd > 3 ? false : b.gedraaid;
  }

  /* Van de stand naar de botjes */
  const zetBot = (b, k, x, y, z, buig, q) => { const i = (b.d.nr * NB + k) * 8; bot[i] = x; bot[i + 1] = y; bot[i + 2] = z; bot[i + 3] = buig; bot[i + 4] = q.x; bot[i + 5] = q.y; bot[i + 6] = q.z; bot[i + 7] = q.w; };
  const scharnier = (b, k, q, naarP, y, z) => { A.set(0, y, z).applyQuaternion(q); zetBot(b, k, naarP.x - A.x, naarP.y - A.y, naarP.z - A.z, 0, q); };
  const P0 = new V3(0, NEK[0][0], NEK[0][1]), D1 = new V3(0, NEK[1][0] - NEK[0][0], NEK[1][1] - NEK[0][1]).normalize(), D2 = new V3(0, NEK[2][0] - NEK[1][0], NEK[2][1] - NEK[1][1]).normalize(), P1 = new V3(), P2 = new V3(), R1 = new V3(), H = new V3(), VZ = new V3(0, 0, 1), HP = new V3(), VT = new V3(), KN = new V3();
  function knie(van, tot, l1, l2, hint, uit) { // twee stukken tussen twee punten, met de knik naar hint
    R1.subVectors(tot, van); let l = R1.length(); const mx = (l1 + l2) * .998; if (l > mx) { tot.copy(van).addScaledVector(R1, mx / l); l = mx; } R1.normalize(); const a = klem((l * l + l1 * l1 - l2 * l2) / (2 * l), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); uit.copy(hint).addScaledVector(R1, -hint.dot(R1)).normalize().multiplyScalar(h).addScaledVector(R1, a).add(van); return uit; }
  function schrijf(b, i) {
    const s = b.d.s, vliegt = b.t < 1e8 && b.t - b.d.weg > HURK; EU.set(-b.neus, b.ry, b.rol); QL.setFromEuler(EU); QI.copy(QL).invert(); const hoog = (b.hoog + b.zak) * s; A.set(b.p.x, b.p.y + hoog, b.p.z); SCH.setScalar(s); M.compose(A, QL, SCH); lijf.setMatrixAt(i, M); Q1.identity(); zetBot(b, B.lijf, 0, 0, 0, 0, Q1);
    // hals: de kop heeft een eigen plaats en richting in de wereld, de hals verbindt
    Q2.setFromAxisAngle(OP, b.ry); H.set(b.kx, b.ky - b.bol * 1.2, b.kz).applyQuaternion(Q2).applyQuaternion(QI); EU.set(b.krx, b.ry + b.kry, b.krz); QK.setFromEuler(EU).premultiply(QI); if (vliegt) { Q1.setFromEuler(EU.set(b.krx - b.neus * .45, b.kry, -b.rol * .8 + b.krz)); QK.slerp(Q1, .35); }
    VT.subVectors(H, P0); const l = VT.length(), rek = Math.max(1, l / (L1 + L2) / .985); if (l < .03) H.copy(P0).addScaledVector(VT, .03 / l); HP.set(b.kx * 16, -.25 + Math.abs(b.kx) * 9, 1); knie(P0, P2.copy(H), L1 * rek, L2 * rek, HP, P1); VT.set(0, 0, 1).applyQuaternion(QK); const twist = Math.atan2(VT.x, Math.max(VT.z, -2 * Math.abs(VT.x)) + .15 * Math.abs(VT.x));
    VT.subVectors(P1, P0).normalize(); Q1.setFromUnitVectors(D1, VT); Q2.setFromAxisAngle(VT, twist * .28); Q1.premultiply(Q2); scharnier(b, B.halsA, Q1, P0, NEK[0][0], NEK[0][1]); VT.subVectors(P2, P1).normalize(); Q1.setFromUnitVectors(D2, VT); Q2.setFromAxisAngle(VT, twist * .66); Q1.premultiply(Q2); scharnier(b, B.halsB, Q1, P1, NEK[1][0], NEK[1][1]); scharnier(b, B.kop, QK, P2, NEK[2][0], NEK[2][1]);
    for (let k = 0; k < NST; k++) { const u = k / (NST - 1) * 2 - 1, h = u * meng(.07, .92, b.waaier) + (b.wst || 0) * .5; EU.set(-b.stp * 1 + .1 * u * u * b.waaier, PI - h, -u * .16 * (1 - b.waaier) - u * .1); EU.x = b.stp * 1 + .0; Q1.setFromEuler(EU); zetBot(b, B.staart + k, -u * -.0085 * (1 + b.waaier * .5), STAARTP[1] - .0009 * Math.abs(k - 5.5), STAARTP[2] + .006 * u * u, -.25 * b.waaier, Q1); }
    // poten: vast op hun plek, of in de lucht: gestrekt, ingetrokken onder de staart, of vooruit
    for (let k = 0; k < 2; k++) {
      const v = b.voet[k], kt = k ? -1 : 1, bk = B.poot + k * 3; Bv.set(v.x - b.p.x, v.y + v.til + .0028 * s - b.p.y - hoog, v.z - b.p.z).divideScalar(s).applyQuaternion(QI); EU.set(v.til / s * 14, v.ry, 0); QK.setFromEuler(EU).premultiply(QI); let krul = -2 * v.til / s * 40 * .2;
      const los = b.los || 0; if (los > 0) { const tr = b.trek || 0, vr = b.voor || 0; Cv.set(kt * .021, meng(-.098, -.032, tr), meng(-.05, -.098, tr)); if (vr) { VT.set(kt * .026, -.066 - .02 * (b.eind || 0), .042).applyAxisAngle(R1.set(1, 0, 0), .15); Cv.lerp(VT, vr * (1 - (b.eind || 0) * .0)); } if (b.eind) { VT.set(kt * .021, -hoog / s, .006).applyQuaternion(Q2.setFromAxisAngle(OP, b.ry)).applyQuaternion(QI); Cv.lerp(VT, b.eind); } Bv.lerp(Cv, los); Q2.setFromEuler(EU.set(meng(1.1, 2.3, tr) * (1 - vr) + vr * -.5 + b.eind * .5, kt * .12, 0)); QK.slerp(Q2, los * (1 - .7 * b.eind)); krul = meng(krul, meng(meng(-9, -22, tr), 5, vr), los); }
      if (b.pootg > 0 && b.pooti === k) { Cv.set(kt * .034, -.064, -.082); Bv.lerp(Cv, b.pootg); Q2.setFromEuler(EU.set(2.1, kt * .1, 0)); QK.slerp(Q2, b.pootg); krul = -14 * b.pootg; }
      HP.set(kt * HEUP[0], HEUP[1], HEUP[2]); VT.set(kt * .12, .1, -1); knie(HP, Bv, DIJ, LOOP, VT, KN); VT.subVectors(KN, HP).normalize(); Q1.setFromUnitVectors(VZ, VT); zetBot(b, bk, HP.x, HP.y, HP.z, 0, Q1); VT.subVectors(Bv, KN).normalize(); Q1.setFromUnitVectors(VZ, VT); zetBot(b, bk + 1, KN.x, KN.y, KN.z, 0, Q1); zetBot(b, bk + 2, Bv.x, Bv.y, Bv.z, krul, QK);
    }
    if (b.wL.vouw < 1 || b.wR.vouw < 1 || b.vuil > 0 || Math.abs(b.bol - b.bolw) > 2e-4) { b.vuil--; b.bolw = b.bol; const u = bot.subarray(b.d.nr * NB * 8, (b.d.nr + 1) * NB * 8); vouwen(b.wL, 1, u, B.vleugel, b.bol); vouwen(b.wR, -1, u, B.vleugel + NV, b.bol); }
    stand.setXYZ(i, b.bol, b.krop, (b.wL.vouw + b.wR.vouw) / 2); const onder = b.plek.p[1], h = b.t > 1e8 ? 0 : Math.max(0, b.p.y - (b.t < 2 ? onder : b.doel.p[1])), nabij = b.t < 1e8 && b.t > 2 && b.t < b.d.T - 1 ? 0 : 1 - glad(0, .55, h); const erop = b.p.y < 5 ? 1 : 1 - glad(2.72, 2.86, Math.max(Math.abs(b.p.x), Math.abs(b.p.z))); vlekA.setX(i, .55 * nabij * erop); Q1.setFromAxisAngle(OP, b.ry); const zw = 1 + h * 1.4; M3.compose(A.set(b.p.x, (b.t < 1e8 && b.t > 2 ? b.doel.p[1] : onder) + .006, b.p.z), Q1, SCH.set(.17 * s * zw, 1, .3 * s * zw)); vlek.setMatrixAt(i, M3);
  }

  const V = new V3(); let wasShow = false, eerst = true;
  function zet(dt) {
    const sh = !!show(); if (sh !== wasShow) { wasShow = sh; for (const b of vogels) if (b.d.plein && b.t > 1e8) opvliegen(b); } // tijdens de show zitten ze allemaal hoog en droog
    const ver = camera.position.distanceTo(root.position), aan = ver < 120 && !D_.weg; lijf.visible = vlek.visible = aan; rustig -= dt; let dicht = 1e9; V.copy(camera.position); root.worldToLocal(V);
    const n = Math.max(1, Math.ceil(dt / .034 - 1e-6)), h = dt / n; vogels.forEach((b, i) => { for (let k = 0; k < n; k++) { if (b.t < 1e8) b.t += h; if (b.t < 1e8 && b.t > b.d.weg) { if (!lucht(b, h)) rust(b, 0); } else if (aan) rust(b, h); } if (aan) { dicht = Math.min(dicht, V.distanceTo(b.p)); schrijf(b, i); } });
    if (!aan) return; const g = geo[dicht < (lijf.geometry === geo[0] ? 15 : 14) ? 0 : 1]; if (eerst) { eerst = false; } if (lijf.geometry !== g) lijf.geometry = g; tex.needsUpdate = lijf.instanceMatrix.needsUpdate = vlek.instanceMatrix.needsUpdate = stand.needsUpdate = vlekA.needsUpdate = true;
  }
  function op(s) { // true = vlieg op, false = meteen weer op hun plek, een getal = zoveel seconden na het opvliegen
    if (s === false) for (const b of vogels) { b.t = 1e9; b.plek = b.doel = b.d.plein && !show() ? b.d.grond : b.d.rand; b.p.set(...b.plek.p); b.ry = b.ryDoel = b.plek.ry; b.daad = b.tocht = null; b.vouwtijd = 9; b.rol = b.zak = b.zakv = 0; Object.assign(b.wL, vl()); Object.assign(b.wR, vl()); b.vuil = 3; plant(b); }
    else for (const b of vogels) opvliegen(b, typeof s === 'number' ? s : 0); return VLIEG + 3; }
  Object.assign(D_, { lijf, vlek, vogels, PLEKKEN, zet, op, get rustig() { return vogels.every(b => b.t > 1e8); }, daad(i, n, kant = 1) { const b = vogels[i]; b.daad = n; b.dt = 0; b.kant = kant; b.aantal = 3; b.tocht = null; return DADEN[n][0]; }, geo }); return D_;
}
