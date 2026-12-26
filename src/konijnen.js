// De konijnenhoek van het elfendorp: een rond park met een poortje, twee huisjes met een deurtje, een sneeuwtunnel, een springparcours met een bruggetje, een kerstboompje vol wortels en een bak met eten.
// Elf konijnen, waarvan vijf kleintjes, leven er hun eigen leven: springen over het parcours, eten, drinken, zich wassen, elkaar achternazitten, de tunnel door en de huisjes in en uit. De kleintjes huppelen achter hun mama aan.
// Tik je erop, dan vallen er wortels en komt iedereen aangehuppeld. Tik je nog eens, dan springen ze een voor een over het parcours.
import { Y1 } from './elfendorp.js';
const { sin, cos, PI, hypot, atan2, abs, min, max, floor, sqrt } = Math, TAU = PI * 2, HP = PI / 2;
const klem = (x, a, b) => min(b, max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hoek = a => atan2(sin(a), cos(a));

export const HOK = { x: -33.0, z: 66.4, rx: 2.5, rz: 2.1 };
const CX = HOK.x, CZ = HOK.z, P_ = (x, z) => [CX + x, CZ + z];
const TA = .68, TU = [cos(TA), -sin(TA)], TM = [1.25, .75], TL = .6; // de tunnel: richting, midden en halve lengte
const HUIZEN = [{ p: P_(-1.35, 1.1), ry: atan2(.35, -.9), r: .52, muur: '#c08a56', dak: '#7b4d30' }, { p: P_(-.3, 1.5), ry: atan2(-.1, -1), r: .52, muur: '#b8606a', dak: '#5b3a3a' }];
const TUIT = [1, -1].map(q => ({ in: P_(TM[0] + TU[0] * TL * .35 * q, TM[1] + TU[1] * TL * .35 * q), uit: P_(TM[0] + TU[0] * (TL + .42) * q, TM[1] + TU[1] * (TL + .42) * q), ry: atan2(TU[0] * q, TU[1] * q) }));
const BOOM = { p: P_(.15, .45), r: .24 }, BAK = { p: P_(-.55, .15), r: .22 }, DRINK = { p: P_(-2.0, .5), r: .14 };
const LZ_ = -1.05, HORDE = [.985, .445, -.1], BRUG = { x: -.85, l: .43, h: .19 }, BAAN = [1.25, .72, .17, -.37, -.85, -1.33], brugY = x => abs(x - BRUG.x) < BRUG.l ? BRUG.h * cos((x - BRUG.x) / BRUG.l * HP) : 0;
export const KIND_ = P_(2.0, -.5), ELF_ = P_(-2.05, -.2), VOER = P_(-1.62, -.2), KNUF = P_(1.0, 2.66); // waar het kind en de elf zitten, waar de elf de wortel houdt, en waar de elf met een konijn op de arm staat
const uitw = (a, c, mx, mz) => { const nx = a[1] - c[1], nz = c[0] - a[0], s = nx * (mx - CX) + nz * (mz - CZ) > 0 ? 1 : -1; return atan2(nx * s, nz * s); }; // de richting naar buiten, haaks op het hek
const naar = (q, d) => [q.p[0] + sin(q.ry) * d, q.p[1] + cos(q.ry) * d];

/* ---------- Wat vaststaat ---------- */
export function bouwHok(g) {
  const { THREE, b, op, licht, reeks, gloed, halo, raak, stok, kogel, ring, strik, plat, bord, bank, groen, sterVorm, HART, WIT, GOUD, KERSTROOD, DENGROEN, HERMELIJN, WARMWIT, BONT, spar } = g, H1 = '#9a6a42', H2 = '#7b4d30', HL = Y1;
  const wortel = (x, y, z, rx, ry, m = 1) => b.met(x, y, z, ry, () => { b.geo(new THREE.ConeGeometry(.026 * m, .15 * m, 8), '#ff8a30', 0, 0, 0, { rx }); for (const j of [-1, 0, 1]) b.geo(new THREE.CapsuleGeometry(.007 * m, .05 * m, 2, 5), j ? '#3f9a4a' : '#63b84f', j * .013 * m, -cos(rx) * .1 * m, -sin(rx) * .1 * m, { rx, rz: j * .3 }); });
  // het hekje: laag, met twee latten en een snoer warme lichtjes. Tussen paal 7 en 8 staat de poort
  const N = 20, H = i => { const a = i / N * TAU; return [CX + sin(a) * (HOK.rx + .02), CZ + cos(a) * (HOK.rz + .02)]; };
  for (let i = 0; i < N; i++) {
    const [x, z] = H(i), [x2, z2] = H(i + 1); if (i !== 7 && i !== 8) op(x, z, 0, () => { b.cil(.034, .038, .4, 0, 0, 0, H2, 7); b.geo(new THREE.SphereGeometry(.052, 8, 4, 0, TAU, 0, HP), WIT, 0, .395, 0); });
    if (i === 7) continue; for (const y of [.13, .29]) stok(b, [x, HL + y, z], [x2, HL + y, z2], .019, H1, 'vast', 6); reeks([x, HL + .4, z], [x2, HL + .4, z2], 4, WARMWIT, .07);
  }
  { // het poortje: twee zuurstokken met een boogje van dennengroen en een laag deurtje met een hart
    const [a, c] = [H(7), H(8)], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, w = hypot(a[0] - c[0], a[1] - c[1]) / 2; op(mx, mz, uitw(a, c, mx, mz) + .3, () => {
      for (const q of [-1, 1]) { for (let i = 0; i < 9; i++) b.cil(.045, .045, .135, q * w, i * .135, 0, i % 2 ? HERMELIJN : KERSTROOD, 9); kogel(b, .06, q * w, 1.26, 0, GOUD); b.geo(new THREE.SphereGeometry(.17, 9, 4, 0, TAU, 0, HP), WIT, q * w, -.03, 0); }
      const B = q => [sin(q) * (w + .02), 1.2 + cos(q) * .3, 0]; for (let i = 0; i < 6; i++) { groen(b, B(-HP + i * PI / 6), B(-HP + (i + 1) * PI / 6), 3, .0, .7); for (const s of [-1, 1]) reeks(B(-HP + i * PI / 6).map((v, n) => n === 2 ? s * .1 : v), B(-HP + (i + 1) * PI / 6).map((v, n) => n === 2 ? s * .1 : v), 2, BONT); }
      b.met(0, 1.5, .1, 0, () => { plat(b, HART(.12), .03, '#e0263c', 0, 0, .012); licht(0, 0, .07, '#ffd0a0'); });
      
      for (const y of [.12, .32]) b.doos(w * 2 - .12, .035, .025, 0, y, 0, H1); for (let i = 0; i < 5; i++) b.doos(.05, .36 + .06 * sin(i / 4 * PI), .02, (i - 2) * (w * 2 - .2) / 4, .04, .022, '#f3ead8'); b.met(0, .27, .04, 0, () => plat(b, HART(.06), .016, '#e0263c', 0, 0, 0));
    }); gloed.push([new THREE.Vector3(mx + .3, Y1, mz - .4), 2.0, .3]); halo.push(new THREE.Vector3(mx, Y1 + 1.35, mz));
  }
  // de sneeuwtunnel: een lange bult met aan elke kant een donkere ingang
  op(CX + TM[0], CZ + TM[1], TA, () => {
    b.geo(new THREE.SphereGeometry(1, 24, 9, 0, TAU, 0, HP), WIT, 0, -.02, 0, { schaal: [TL + .04, .46, .43] }); b.geo(new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, HP), '#eef2fb', -.1, -.03, .3, { schaal: [.34, .25, .22] });
    for (const q of [-1, 1]) b.met(q * (TL - .06), 0, 0, q * HP, () => { b.geo(new THREE.CylinderGeometry(.235, .25, .2, 16, 1, true), WIT, 0, .165, .02, { rx: HP }); ring(b, .235, .045, 0, .165, .12, WIT, 'vast', {}, TAU, 18); b.geo(new THREE.CircleGeometry(.222, 18), '#2a2438', 0, .165, .07); for (let i = 0; i < 5; i++) licht(sin(i * .5 - 1) * .285, .165 + cos(i * .5 - 1) * .285, .14, ['#ffd58a', '#ff8a8a', '#ffd58a', '#8fd6a0', '#ffd58a'][i]); });
    b.cil(.014, .016, .34, 0, .42, 0, H2, 6); b.met(.0, .7, 0, 0, () => { b.vorm([[0, -.06], [.24, 0], [0, .06]], .012, '#d42a40', 0); kogel(b, .024, 0, .075, .0, GOUD); });
  });
  // twee houten huisjes: warm licht binnen, een dak vol sneeuw. Het deurtje zelf beweegt, zie leefHok
  HUIZEN.forEach((q, nr) => op(...q.p, q.ry, () => {
    const B = .82, D = .56, Z = D / 2, M = q.muur; b.doos(B + .1, .035, D + .14, 0, 0, .02, H2); b.doos(B, .46, .03, 0, .03, -Z, M); for (const s of [-1, 1]) { b.doos(.03, .46, D, s * B / 2, .03, 0, M); b.doos(.225, .46, .03, s * .2975, .03, Z, M); b.doos(.025, .4, .04, s * .19, .03, Z + .006, '#f3ead8'); b.doos(.11, .11, .012, s * .305, .21, Z + .02, '#ffd98a', {}, 'licht'); b.doos(.13, .018, .02, s * .305, .195, Z + .022, '#f3ead8'); b.doos(.013, .11, .018, s * .305, .21, Z + .022, '#f3ead8'); } b.doos(.4, .07, .03, 0, .42, Z, M); b.doos(.42, .03, .04, 0, .41, Z + .006, '#f3ead8');
    b.vorm([[-B / 2, .49], [B / 2, .49], [0, .78]], .03, M, Z - .015); b.vorm([[-B / 2, .49], [B / 2, .49], [0, .78]], .03, M, -Z - .015); b.doos(B - .06, .38, .01, 0, .05, -Z + .02, '#ffc873', {}, 'licht');
    const l = hypot(B / 2 + .1, .31), a = atan2(.31, B / 2 + .02); for (const s of [-1, 1]) { b.geo(new THREE.BoxGeometry(l, .035, D + .2), q.dak, s * (B / 4 + .035), .645, 0, { rz: -s * a }); b.geo(new THREE.BoxGeometry(l * .97, .055, D + .17), WIT, s * (B / 4 + .035), .69, 0, { rz: -s * a }); reeks([s * (B / 2 + .08), .5, Z + .12], [0, .84, Z + .12], 6, ['#ffd58a', '#ff8a8a', '#8fd6a0', '#8fc8ff'], .0); }
    if (nr) wortel(0, .61, Z + .04, PI - .0, 0, 1.1); else plat(b, HART(.075), .02, KERSTROOD, 0, .58, Z + .03); b.cil(.045, .045, .2, .2, .7, -.08, '#a05a48', 8); b.geo(new THREE.SphereGeometry(.055, 8, 4, 0, TAU, 0, HP), WIT, .2, .895, -.08); licht(0, .39, Z - .06, '#ffd58a'); gloed.push([b.punt(0, 0, .6), 1.3, .28]);
  }));
  // het wortelkerstboompje, met klokjes en een ster
  op(...BOOM.p, 0, () => {
    b.cil(.13, .1, .13, 0, 0, 0, '#b8343f', 12); ring(b, .125, .012, 0, .125, 0, GOUD, 'vast', { rx: HP }, TAU, 14); b.cil(.03, .035, .12, 0, .1, 0, '#6b4630', 7); [[.25, .34, .17], [.2, .32, .37], [.14, .28, .56]].forEach(([r, h, y], i) => b.geo(new THREE.ConeGeometry(r, h, 12), i % 2 ? '#2f7d4d' : DENGROEN, 0, y + h / 2, 0));
    for (let i = 0; i < 11; i++) { const q = i * 2.4, y = .24 + i * .046, r = .225 - i * .0155; if (i % 3 === 2) { b.met(sin(q) * r, y, cos(q) * r, q, () => { b.geo(new THREE.ConeGeometry(.024, .04, 9, 1, true), GOUD, 0, 0, .01); kogel(b, .008, 0, -.022, .01, '#a87a2a'); }); } else wortel(sin(q) * (r + .015), y, cos(q) * (r + .015), PI - .18, q, .62); licht(sin(q + 1.2) * (r + .012), y + .02, cos(q + 1.2) * (r + .012), ['#ffd58a', '#ff8a8a', '#8fd6a0', '#8fc8ff'][i % 4]); }
    b.met(0, .9, 0, PI, () => { plat(b, sterVorm(.09, .04), .025, '#ffd06a', 0, 0, 0); licht(0, 0, .03, '#ffe2a0'); }); gloed.push([b.punt(0, 0, 0), 1.4, .15]);
  });
  // de bak met wortels en sla
  op(...BAK.p, .4, () => { // een houten kuipje waar de wortels en de kroppen sla bovenuit steken
    b.cil(.2, .165, .15, 0, 0, 0, '#9a6a42', 16); for (const y of [.035, .11]) ring(b, .176 + y * .2, .011, 0, y, 0, '#4a3021', 'vast', { rx: HP }, TAU, 18); for (let i = 0; i < 12; i++) stok(b, [sin(i / 12 * TAU) * .168, .005, cos(i / 12 * TAU) * .168], [sin(i / 12 * TAU) * .202, .15, cos(i / 12 * TAU) * .202], .008, '#6b4630', 'vast', 4); ring(b, .2, .014, 0, .15, 0, '#b98353', 'vast', { rx: HP }, TAU, 18);
    for (let i = 0; i < 7; i++) { const q = i / 7 * TAU + .3, c = cos(q), s_ = sin(q); b.met(s_ * .1, .15, c * .1, q, () => { b.geo(new THREE.ConeGeometry(.028, .17, 9), '#ff8a30', 0, .045, .03, { rx: PI + .75 }); for (const j of [-1, 0, 1]) b.geo(new THREE.CapsuleGeometry(.007, .06, 2, 5), j ? '#3f9a4a' : '#63b84f', j * .014, .135, .115, { rx: .75, rz: -j * .35 }); }); }
    for (const [x, z, m] of [[.045, -.02, 1], [-.055, .045, .85]]) for (let i = 0; i < 9; i++) b.geo(new THREE.SphereGeometry(.05 * m, 8, 5), ['#8fd06a', '#6abb52', '#b9e08a'][i % 3], x + sin(i * 2.4) * .035, .19 + (i % 3) * .02, z + cos(i * 2.4) * .035, { schaal: [1, .6, 1], rx: sin(i) * .6, rz: cos(i) * .6 });
  });
  op(...DRINK.p, 0, () => { b.cil(.13, .115, .06, 0, 0, 0, '#3b78b8', 16); ring(b, .125, .012, 0, .06, 0, '#e6eefb', 'vast', { rx: HP }, TAU, 16); b.geo(new THREE.CircleGeometry(.115, 16), '#a9d8f4', 0, .052, 0, { rx: -HP }); }); // vers water
  // het springparcours: drie hindernissen in rood en wit, een vlag aan het begin en een bruggetje op het einde
  op(CX, CZ + LZ_, 0, () => {
    for (const [n, x] of HORDE.entries()) { for (const s of [-1, 1]) { b.cil(.022, .026, .25, x, 0, s * .29, WIT, 7); kogel(b, .03, x, .26, s * .29, [KERSTROOD, GOUD, '#2f8f63'][n]); } for (const y of [.06, .13]) for (let i = 0; i < 6; i++) b.geo(new THREE.CylinderGeometry(.014, .014, .094, 7), i % 2 ? WIT : [KERSTROOD, '#3b78b8', '#2f8f63'][n], x, y, -.235 + i * .094, { rx: HP }); }
    const M = 9; for (let i = 0; i < M; i++) { const x = BRUG.x + (i - (M - 1) / 2) * (BRUG.l * 2 - .06) / M, h = brugY(x), a = -atan2(brugY(x + .02) - brugY(x - .02), .04); b.doos(.085, .022, .46, x, h - .004, 0, i % 2 ? '#a9774a' : '#96653f', { rz: -a }); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x0 = BRUG.x - BRUG.l + i * BRUG.l / 3, x1 = x0 + BRUG.l / 3; stok(b, [x0, brugY(x0) + .15, s * .24], [x1, brugY(x1) + .15, s * .24], .013, '#c4263a', 'vast', 6); if (i) stok(b, [x0, brugY(x0) - .01, s * .24], [x0, brugY(x0) + .16, s * .24], .011, WIT, 'vast', 5); }
    for (const [x, kl] of [[1.5, '#2f8f63'], [-1.5, '#d42a40']]) { b.cil(.013, .015, .5, x, 0, -.33, H2, 6); b.met(x, .43, -.33, 0, () => b.vorm([[0, -.07], [-.2, 0], [0, .07]], .012, kl, 0)); kogel(b, .022, x, .51, -.33, GOUD); }
  });
  // twee strobalen om op te zitten
  for (const [q, ry] of [[KIND_, -HP], [ELF_, HP]]) op(...q, ry, () => { b.doos(.52, .22, .34, 0, 0, -.05, '#d6ae58'); for (const s of [-1, 1]) b.doos(.03, .228, .348, s * .14, 0, -.05, '#a87a34'); for (let i = 0; i < 8; i++) stok(b, [-.24 + i * .068, .21, .1], [-.26 + i * .072, .235 + .02 * (i % 2), .16], .006, '#ecc974', 'vast', 4); });
  // buiten het hek: een slee vol wortels, een bankje, lichtjes en twee boompjes achteraan
  op(CX + 2.75, CZ - 1.2, .1, () => {
    for (const s of [-1, 1]) { stok(b, [s * .2, .03, -.42], [s * .2, .03, .4], .02, '#c4263a'); stok(b, [s * .2, .03, .4], [s * .2, .16, .56], .02, '#c4263a'); for (const z of [-.28, .24]) stok(b, [s * .2, .03, z], [s * .17, .17, z], .016, '#c4263a'); } b.doos(.42, .03, .86, 0, .17, 0, H1); for (const s of [-1, 1]) { b.doos(.03, .15, .84, s * .2, .2, 0, H2); b.doos(.4, .15, .03, 0, .2, s * .41, H2); } b.doos(.37, .08, .78, 0, .2, 0, '#5b3a2a');
    for (let i = 0; i < 22; i++) wortel(-.13 + (i % 4) * .087, .3 + floor(i / 8) * .035, -.3 + (i * .37 % 1) * .6, HP + .1 * sin(i), (i % 2 ? .4 : -.5) + i * .3, 1.25); strik(b, 0, .3, .44, 1);
  });
  bank(CX - 1.95, CZ + 2.85, PI);
  for (const [x, z] of [[3.1, -2.3], [-.4, -2.6], [-3.1, -.9], [-2.75, 1.75], [2.85, 1.6]]) op(CX + x, CZ + z, 0, () => { b.geo(new THREE.SphereGeometry(.15, 8, 4, 0, TAU, 0, HP), WIT, 0, -.03, 0); b.cil(.045, .045, .15, 0, .08, 0, '#ffe2a8', 7, {}, 'licht'); licht(0, .26, 0, '#ffb861'); });
  spar.push([CX - 3.4, CZ + 2.6, .5, 'warm'], [CX + 2.35, CZ + 3.2, .5, 'bont']);
  gloed.push([new THREE.Vector3(CX, Y1, CZ - .5), 3.6, .72], [new THREE.Vector3(CX + .9, Y1, CZ + .2), 2.2, .24], [new THREE.Vector3(CX - 1.1, Y1, CZ + .2), 2.2, .24], [new THREE.Vector3(CX + .4, Y1, CZ + 2.5), 2.4, .5]); raak('dier', HOK.rx * 2 + .1, 1.0, HOK.rz * 2 + .1, CX, CZ);
}

/* ---------- Wat leeft ---------- */
const SOORT = [['#fbf6ee', 1.38, 'muts'], ['#d09a62', 1.30, 'rood'], ['#9a97a0', 1.32, 0], ['#7a543c', 1.23, 'groen'], ['#4a444c', 1.28, 'muts'], ['#e6c794', 1.21, 'groen'], ['#f0ddbb', 0.81, 'rood'], ['#c9c4c8', 0.75, 'muts'], ['#5a4f55', 0.77, 0], ['#fbf6ee', 0.70, 'rood'], ['#c08a58', 0.79, 'muts'], ['#f3e6d2', 1.16, 'rood']], NK = SOORT.length - 1; // kleur, grootte, muts of strikje. Eerst de zes grote, dan de vijf kleintjes, en het laatste zit bij de elf op de arm
export function leefHok({ k, los, maakM, uTijd }) {
  const { THREE, V3, camera, hoogte, schiet, willekeur, rustig } = k, NUL = new THREE.Matrix4().makeScale(0, 0, 0), B = new THREE.Matrix4(), K = new THREE.Matrix4(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), v = new V3(), n = SOORT.length, S = (r, a = 11, b = 8) => new THREE.SphereGeometry(r, a, b);
  const kleur = i => SOORT[i % n][0], paar = i => SOORT[floor(i / 2)][0];
  const lijf = los(q => { q.geo(S(.098, 14, 10), '#fff', 0, .1, -.06, { schaal: [.92, .95, 1.12] }); q.geo(S(.078, 12, 9), '#fff', 0, .112, .045, { schaal: [.9, .98, 1.15] }); for (const s of [-1, 1]) { q.geo(S(.056), '#fff', s * .064, .07, -.066, { schaal: [.6, 1.05, 1.25] }); q.geo(S(.03, 8, 6), '#fff', s * .064, .019, -.02, { schaal: [.75, .62, 1.9] }); } }, n, kleur);
  const wit = los(q => { q.geo(S(.042, 9, 7), '#fffdf8', 0, .115, -.172); q.geo(S(.066, 10, 8), '#fff6ea', 0, .098, .066, { schaal: [.72, .95, 1.1] }); }, n);
  const kop = los(q => { q.geo(S(.064, 13, 10), '#fff', 0, .03, .03, { schaal: [.96, 1, 1.14] }); for (const s of [-1, 1]) q.geo(S(.033, 9, 7), '#fff', s * .029, .011, .06); }, n, kleur);
  const snoet = los(q => { q.geo(S(.027, 9, 7), '#fff8ee', 0, .008, .09, { schaal: [1.2, .85, .8] }); q.geo(S(.0105, 7, 6), '#ef8f9f', 0, .022, .11, { schaal: [1.2, .8, .8] }); for (const s of [-1, 1]) { q.geo(S(.0135, 8, 7), '#1b1216', s * .0495, .042, .06); q.geo(S(.0045, 5, 4), '#ffffff', s * .058, .049, .068); q.geo(S(.012, 6, 5), '#f6b9bd', s * .048, .012, .075, { schaal: [.6, .7, 1] }); } }, n);
  const oor = los(q => { q.geo(new THREE.CapsuleGeometry(.0205, .1, 4, 9), '#fff', 0, .07, 0, { schaal: [1, 1, .5] }); q.geo(new THREE.CapsuleGeometry(.0115, .078, 3, 7), '#f3a9b4', 0, .068, .0062, { schaal: [1, 1, .5] }); }, n * 2, paar);
  const poot = los(q => { q.geo(new THREE.CapsuleGeometry(.0175, .035, 3, 7), '#fff', 0, -.022, 0); q.geo(S(.02, 7, 6), '#fff', 0, -.042, .008, { schaal: [.9, .7, 1.3] }); }, n * 2, paar);
  const sier = SOORT.map((q, i) => [q[2], i]).filter(q => q[0]), muts = los(q => { q.geo(new THREE.ConeGeometry(.036, .085, 10), '#c4263a', 0, .045, 0, { rx: -.18 }); q.geo(new THREE.TorusGeometry(.035, .0105, 6, 14), '#f6ece0', 0, .006, 0, { rx: HP }); q.geo(S(.0125, 7, 6), '#fffaf0', 0, .092, -.012); }, sier.filter(q => q[0] === 'muts').length), strikje = los(q => { for (const s of [-1, 1]) q.geo(S(.024, 8, 6), '#fff', s * .025, 0, 0, { schaal: [1, .75, .5], rz: s * .35 }); q.geo(S(.0115, 7, 6), '#fff', 0, 0, .004); }, sier.filter(q => q[0] !== 'muts').length, i => sier.filter(q => q[0] !== 'muts')[i][0] === 'rood' ? '#d42a40' : '#2f9a5c');
  const wortel = los(q => { q.geo(new THREE.ConeGeometry(.024, .15, 9), '#ef7d2a', 0, 0, .0, { rx: HP }); for (let i = 0; i < 4; i++) q.geo(new THREE.CapsuleGeometry(.007, .045, 2, 5), i % 2 ? '#3f9a4a' : '#63b84f', sin(i * 1.6) * .012, cos(i * 1.6) * .012, -.1, { rx: HP + cos(i * 1.6) * .3, ry: sin(i * 1.6) * .3 }); }, 10), deurtje = los(q => { q.doos(.35, .37, .022, .175, 0, 0, '#7d2430'); for (const y of [.06, .27]) q.doos(.33, .03, .03, .175, y, 0, '#5b1a24'); q.geo(new THREE.SphereGeometry(.016, 7, 6), '#e8b54a', .3, .18, .022); q.geo(new THREE.TorusGeometry(.055, .016, 6, 14), '#2f7d4d', .175, .235, .02); q.geo(new THREE.SphereGeometry(.014, 6, 5), '#e0263c', .175, .185, .034); }, 2), DO = [0, 0]; // acht die vallen, een in de hand van de elf, een op de grond bij het kind

  const R = SOORT.slice(0, NK).map(([, s], i) => { const a = i / NK * TAU + .4; return { i, s, r: .155 * s, x: 0, z: 0, ry: a, y: 0, hop: null, rust: willekeur(.2, 2), taak: 'zit', tot: 0, doel: null, p: { recht: 0, eet: 0, was: 0, oor: 0, op: 0, ky: 0, lig: 0 }, kant: i % 2 ? 1 : -1, weg: false, binnen: 0, blij: 0, sprong: 0, snel: 0, zoekt: 0, baan: -1 }; }), klein = r => r.s < .95;
  [[1.25, -1.05], [-.88, -.02], [.75, -.3], [-.37, .85], [1.53, -.52], [-.05, -.45], [1.15, .1], [-1.1, .3], [-.45, -.5], [.35, -.55], [-1.72, .47]].forEach(([x, z], i) => { [R[i].x, R[i].z] = P_(x, z); });
  const VAST = [...[-.38, 0, .38].map(q => [CX + TM[0] + TU[0] * q, CZ + TM[1] + TU[1] * q, .38]), ...HUIZEN.map(q => [...q.p, q.r - .02]), [...BOOM.p, BOOM.r], [...BAK.p, BAK.r], [...DRINK.p, DRINK.r], [KIND_[0] + .06, KIND_[1], .37], [ELF_[0] + .04, ELF_[1], .4]];
  const PLEK = { // waar je iets kan doen, en hoe je er dan staat
    bak0: P_(-.93, .0), bak1: P_(-.44, -.25), bak2: P_(-.14, .1), hooi0: P_(-1.66, .46), voer: [VOER[0] + .29, VOER[1]], aai: [KIND_[0] - .5, KIND_[1] - .02], tun0: TUIT[0].uit, tun1: TUIT[1].uit, huis0: naar(HUIZEN[0], .73), huis1: naar(HUIZEN[1], .73), start: P_(BAAN[0], LZ_)
  }, KIJK = { bak: BAK.p, hooi: DRINK.p, voer: [VOER[0] - 1, VOER[1]], aai: [KIND_[0] - .5, CZ - 5] }, bezet = {}, vrijSinds = { voer: -9, aai: -9, start: -9 }, IN = n => n[0] === 't' ? TUIT[+n[3]].in : naar(HUIZEN[+n[4]], -.04), opBaan = z => z < CZ + LZ_ + .31; // ten zuiden van deze lijn ligt het parcours: daar komt enkel wie gaat springen
  const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = klem(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hypot(px - ax - dx * u, pz - az - dz * u); };
  const vrij = (r, x, z, marge = .02) => { // is het hier vrij: binnen het hek, niet tegen iets dat vaststaat en nergens tegen een ander konijn
    const q = r.r + .06; if (((x - CX) / (HOK.rx - q)) ** 2 + ((z - CZ) / (HOK.rz - q)) ** 2 > 1) return false; if (opBaan(z) && !opBaan(r.z) && r.taak !== 'spring') return false; for (const [a, b, o] of VAST) { const d = hypot(x - a, z - b); if (d < o + r.r * .8 && d <= hypot(r.x - a, r.z - b) + .001) return false; }
    for (const o of R) { if (o === r || o.weg) continue; const h = o.hop, d = h ? segD(x, z, h.ax, h.az, h.bx, h.bz) : hypot(x - o.x, z - o.z); if (d < r.r + o.r + marge && d <= hypot(r.x - o.x, r.z - o.z) + .001) return false; if (o.poort && segD(x, z, ...o.poort) < r.r + o.r + marge) return false; } return true;
  };
  const laat = r => { if (r.slot) { if (bezet[r.slot] === r) { bezet[r.slot] = null; vrijSinds[r.slot] = uTijd.value; } r.slot = null; } }, neem = (r, slot) => { laat(r); r.slot = slot; bezet[slot] = r; r.doel = PLEK[slot]; r.zoekt = 0; };
  const los_ = r => { for (let i = 0; i < 24; i++) { const a = willekeur(0, TAU), q = sqrt(willekeur(0, .8)), x = CX + sin(a) * q * HOK.rx, z = CZ + cos(a) * q * HOK.rz; if (opBaan(z)) continue; if (vrij(r, x, z, .05) && hypot(x - r.x, z - r.z) > .3 && !Object.values(PLEK).some(p => hypot(p[0] - x, p[1] - z) < .2)) return [x, z]; } return null; };
  function kies(r, t) { // wat ga ik nu doen?
    if (r.parade && t - r.parade > 45) r.parade = 0; laat(r); r.snel = 0; r.maat = r.moeder = null; r.doel = null; r.zoekt = 0; r.baan = -1; const w = Math.random(), groot = !klein(r);
    const eerst = r.parade && !R.some(o => o !== r && o.parade && o.taak === 'zit' && !o.binnen && !o.weg && hypot(o.x - PLEK.start[0], o.z - PLEK.start[1]) < hypot(r.x - PLEK.start[0], r.z - PLEK.start[1])); if (!bezet.start && (eerst || !r.parade && (w < .8 && hypot(r.x - PLEK.start[0], r.z - PLEK.start[1]) < 1.5 || t - vrijSinds.start > 6))) { r.taak = 'spring'; r.snel = 1; neem(r, 'start'); return; } if (r.parade) { r.taak = 'zit'; r.tot = t + willekeur(.3, .8); if (Math.random() < .35) r.sprong = 1; else if (Math.random() < .3) r.doel = los_(r); return; }
    if (!bezet.aai && t - vrijSinds.aai > 2.5 && w < .55) { r.taak = 'aai'; neem(r, 'aai'); return; } if (!bezet.voer && t - vrijSinds.voer > 2.5 && w < .8) { r.taak = 'voer'; neem(r, 'voer'); return; }
    if (!groot && Math.random() < .45) { const L = R.filter(o => !klein(o) && !o.weg && !o.binnen && !o.poort && o.baan < 0 && R.filter(q => q.moeder === o).length < 2); if (L.length) { r.moeder = L[floor(Math.random() * L.length)]; r.taak = 'volg'; r.tot = t + willekeur(8, 15); return; } }
    const q = Math.random(), eet = ['bak0', 'bak1', 'bak2', 'hooi0'].filter(s => !bezet[s]), gat = ['tun0', 'tun1'].filter(s => !bezet[s]), hs = ['huis0', 'huis1'].filter(s => !bezet[s]), een = L => L[floor(Math.random() * L.length)];
    if (q < .26 && eet.length) { const s = een(eet); r.taak = s.slice(0, -1); neem(r, s); } else if (q < .48 && gat.length) { r.taak = 'poort'; neem(r, een(gat)); } else if (q < .62 && hs.length) { r.taak = 'poort'; neem(r, een(hs)); }
    else if (q < .78 && !R.some(o => o.maat)) { const L = R.filter(o => o !== r && !o.weg && !o.binnen && !o.poort && o.baan < 0 && /^(zit|was|rust)$/.test(o.taak) && !o.hop && !klein(o) === groot); if (L.length) { const o = L[floor(Math.random() * L.length)]; laat(o); Object.assign(o, { taak: 'vlucht', maat: r, snel: 1, doel: null, tot: t + 6.5, zoekt: 0 }); Object.assign(r, { taak: 'jaag', maat: o, snel: 1, tot: t + 6.5 }); } else r.taak = 'zit'; }
    else r.taak = ['zit', 'was', 'rust'][floor(Math.random() * 3)]; if (/^(zit|was|rust)$/.test(r.taak)) r.doel = los_(r); r.tot = t + (r.doel ? 40 : willekeur(2, 5));
  }
  const wortels = Array.from({ length: 8 }, () => ({ aan: false, x: 0, z: 0, y: 0, v: 0, ry: 0, op: 1, t: 0 })), VALPLEK = [[-.86, -.5], [-.38, -.5], [.1, -.5], [.58, -.5], [1.06, -.5], [.75, 0], [1.24, -.06], [-1.18, .06]].map(([x, z]) => P_(x, z));
  function begin(r, x, z) { const d = hypot(x - r.x, z - r.z); r.hop = { ax: r.x, az: r.z, bx: x, bz: z, t: 0, ya: r.vloer || 0, yb: 0, d: (r.snel ? .23 : .3) + d * .16, h: (r.snel ? .1 : .07) * (.7 + .5 * r.s) + d * .12 }; r.wil = atan2(x - r.x, z - r.z); }
  function stapNaar(r, x, z, dt) { // een sprong in de richting van het doel, met een boogje om wat in de weg zit
    const d = hypot(x - r.x, z - r.z); if (d < .035) return true; r.zoekt += dt; const L = min(d, (r.snel ? .42 : .3) * (.55 + .45 * r.s)), h = atan2(x - r.x, z - r.z); for (const f of [0, .4, -.4, .8, -.8, 1.25, -1.25, 1.75, -1.75, 2.3, -2.3]) { const a = h + f * r.kant, l = f ? min(L, .26) : L, nx = r.x + sin(a) * l, nz = r.z + cos(a) * l; if (vrij(r, nx, nz) && vrij(r, (r.x + nx) / 2, (r.z + nz) / 2)) { if (abs(f) > 1 && Math.random() < .25) r.kant *= -1; begin(r, nx, nz); return false; } } r.rust = .2; r.zoekt += .35; if (Math.random() < .5) { const o = R.find(q => q !== r && !q.hop && !q.doel && !q.weg && !q.binnen && !q.poort && q.baan < 0 && /^(zit|was|rust)$/.test(q.taak) && hypot(q.x - r.x, q.z - r.z) < q.r + r.r + .3 && cos(atan2(q.x - r.x, q.z - r.z) - h) > .2); if (o) { o.doel = los_(o); o.zoekt = 0; o.rust = min(o.rust, .1); } } return false; // zit er iemand in de weg, dan schuift die op
  }
  function denk(r, t, dt) { // enkel als hij met zijn vier pootjes op de grond staat
    if (r.binnen) { // in een huisje, of onderweg in de tunnel
      if (t < r.tot) return; const [x, z] = PLEK[r.slot]; r.weg = false; if (!vrijVoor(r, x, z)) { if (r.slot[0] === 't') r.weg = true; r.tot = t + .4; return; } r.poort = [r.x, r.z, x, z]; begin(r, x, z); r.hop.kruip = 1; r.binnen = 0; r.uit = 1; return;
    }
    if (r.uit) { r.uit = 0; r.poort = null; const roep = r.roep; r.roep = null; if (roep !== null && roep !== undefined) return opWortel(r, roep, t); return kies(r, t); }
    if (r.inpoort) { r.inpoort = 0; r.binnen = 1; r.poort = null; if (r.slot[0] === 't') { const n = 1 - r.slot[3], s = r.slot; laat(r); r.slot = 'tun' + n; [r.x, r.z] = TUIT[n].in; r.ry = TUIT[n].ry; r.wil = undefined; r.weg = true; r.tot = t + willekeur(.7, 1.5); void s; } else { r.tot = t + willekeur(3, 7); r.wil = HUIZEN[+r.slot[4]].ry; } return; }
    if (r.baan >= 0) { // over het parcours: van hindernis naar hindernis, het bruggetje op en af
      const n = r.baan + 1; if (n > BAAN.length) { r.baan = -1; r.parade = false; r.sprong = 1; r.taak = 'zit'; r.tot = t + willekeur(.5, 1.5); return; }
      const [x, z] = n < BAAN.length ? P_(BAAN[n], LZ_) : P_(-1.42, -.72); if (R.some(o => o !== r && (o.baan === n || o.baan === n + 1) && o.baan >= 0 || o !== r && !o.weg && hypot(o.x - x, o.z - z) < o.r + r.r + .03)) { r.rust = .12; r.wacht_ = (r.wacht_ || 0) + 1; if (r.wacht_ > 50) { r.wacht_ = 0; if (n === BAAN.length) { r.baan = -1; return kies(r, t); } } return; } r.wacht_ = 0;
      begin(r, x, z); r.hop.yb = n < BAAN.length ? brugY(BAAN[n]) : 0; if (n < 4) { r.hop.h = .23; r.hop.d = .46; } else { r.hop.h = .1; r.hop.d = .4; } r.baan = n; if (r.slot) laat(r); return;
    }
    if (r.taak === 'volg') { const o = r.moeder; if (t > r.tot || !o || o.weg || o.binnen || o.poort || o.baan >= 0 || o.taak === 'spring') { r.moeder = null; r.taak = 'zit'; r.tot = t + willekeur(.5, 2); return; } const d = hypot(o.x - r.x, o.z - r.z); if (d > r.r + o.r + .16) { r.snel = d > .8 ? 1 : 0; stapNaar(r, o.x, o.z, 0); } else { r.wil = atan2(o.x - r.x, o.z - r.z); r.rust = willekeur(.2, .6); if (Math.random() < .2) r.blij = 1; } return; }
    if (r.taak === 'jaag') { const o = r.maat; if (t > r.tot || !o || o.maat !== r) { r.taak = 'zit'; r.maat = null; r.snel = 0; r.tot = t + willekeur(2, 4); r.doel = null; return; } if (hypot(o.x - r.x, o.z - r.z) > r.r + o.r + .1) stapNaar(r, o.x, o.z, 0); return; }
    if (r.taak === 'vlucht') { if (t > r.tot) { r.taak = 'zit'; r.maat = null; r.snel = 0; r.tot = t + willekeur(2, 4); r.doel = null; return; } if (!r.doel || stapNaar(r, ...r.doel, dt) || r.zoekt > 1) { r.doel = los_(r); r.zoekt = 0; } return; }
    if (r.doel) {
      if (r.taak === 'wortel' && r.zoekt > .5 && Math.random() < .3) ruil(r); if (r.zoekt > (r.taak === 'wortel' ? 10 : r.taak === 'spring' ? 3 : 5)) { r.kant *= -1; return kies(r, t); } if (!stapNaar(r, ...r.doel, dt)) return; r.doel = null;
      if (r.taak === 'poort') { const [x, z] = IN(r.slot), n = r.slot[0] === 'h' ? +r.slot[4] : -1; if (n >= 0 && DO[n] < .8) { r.doel = [r.x, r.z]; r.klopt = n; r.wil = atan2(x - r.x, z - r.z); r.rust = .15; return; } r.poort = [r.x, r.z, x, z]; begin(r, x, z); r.hop.kruip = 1; r.inpoort = 1; return; } // voor een huisje wacht hij tot het deurtje open is
      if (r.taak === 'spring') { r.baan = 0; r.wil = -HP; r.rust = r.parade ? .1 : .5; return; }
      r.tot = t + ({ bak: willekeur(6, 11), hooi: willekeur(5, 9), voer: willekeur(8, 13), aai: willekeur(9, 15), wortel: 9 }[r.taak] || willekeur(3, 7)); const o = KIJK[r.taak]; if (o) r.wil = atan2(o[0] - r.x, o[1] - r.z); if (r.taak === 'wortel') { r.wil = PI; r.sprong = 2; } return;
    }
    if (r.sprong && r.blij <= 0) { r.sprong--; r.blij = 1; return; } if (t > r.tot) kies(r, t);
  }
  const vrijVoor = (r, x, z) => R.every(o => o === r || o.weg || hypot(o.x - x, o.z - z) > o.r + r.r + .02 && (!o.hop || segD(x, z, o.hop.ax, o.hop.az, o.hop.bx, o.hop.bz) > o.r + r.r + .02));
  function opWortel(r, i, t) { laat(r); r.maat = null; r.snel = 1; r.zoekt = 0; r.taak = 'wortel'; r.w = i; const [x, z] = VALPLEK[i]; r.doel = [x, z + .115 + .105 * r.s]; r.tot = t + 14; }
  function ruil(r) { // raakt hij er niet door, dan neemt hij een wortel die dichterbij ligt, ook als die voor een ander bedoeld was
    const wpunt = (i, o) => [VALPLEK[i][0], VALPLEK[i][1] + .115 + .105 * o.s], ver = (o, i) => { const [x, z] = wpunt(i, o); return hypot(x - o.x, z - o.z); }; let b = null, w = -.02;
    for (let i = 0; i < 8; i++) { if (i === r.w) continue; const o = R.find(q => q.taak === 'wortel' && q.w === i); if (o && !o.doel || r.s > .95 && i > 6) continue; const winst = o ? ver(r, i) + (o.s > .95 && r.w > 6 ? 9 : ver(o, r.w)) - ver(r, r.w) - ver(o, i) : ver(r, i) - ver(r, r.w); if (winst < w) { w = winst; b = [i, o]; } }
    if (b) { const [i, o] = b, oud = r.w; if (o) { o.w = oud; o.doel = wpunt(oud, o); } r.w = i; r.doel = wpunt(i, r); } else r.kant *= -1;
  }
  let beurt = 0;
  function tik(t) { // om de beurt: wortels vallen en iedereen komt aangehuppeld, of ze springen een voor een over het parcours. Geeft terug wat het wordt
    const los__ = r => !r.binnen && !r.inpoort && !r.uit && r.baan < 0; if (beurt++ % 2) { for (const r of R) { r.parade = t; if (los__(r)) { r.maat = r.moeder = null; r.doel = null; laat(r); r.taak = 'zit'; r.sprong = 1; r.tot = t + .3 + r.i * .12; r.rust = min(r.rust, .1 + r.i * .06); } else if (r.binnen) r.tot = min(r.tot, t + .3); } return 'parade'; }
    const opX = (a, b) => a.x - b.x, X_ = VALPLEK.map((q, i) => i).sort((a, b) => VALPLEK[a][0] - VALPLEK[b][0]), L = [...R.filter(r => !klein(r) && r.baan < 0), ...R.filter(r => klein(r) && r.baan < 0)].slice(0, 8).sort(opX); L.forEach((r, n) => { const i = X_[n]; r.parade = false; if (r.binnen || r.inpoort || r.uit) { r.roep = i; r.tot = min(r.tot, t + .2 + n * .12); } else opWortel(r, i, t); });
    for (const r of R) if (!L.includes(r) && los__(r)) { r.maat = r.moeder = null; if (!bezet.aai || bezet.aai.taak === 'wortel') { r.taak = 'aai'; neem(r, 'aai'); } else kies(r, t); }
    wortels.forEach((w, i) => { Object.assign(w, { aan: true, x: VALPLEK[i][0], z: VALPLEK[i][1], y: 1.5 + .22 * ((i * 3) % 5), v: 0, ry: HP + (i % 3 - 1) * .3, op: 1, t, stil: false }); }); return 'wortels';
  }
  // een konijn tekenen: m = nummer in de groep, B = waar het lijf staat, K = de kop
  const mutsNr = SOORT.map((q, i) => q[2] ? SOORT.slice(0, i).filter(o => (o[2] === 'muts') === (q[2] === 'muts') && o[2]).length : -1);
  const verberg = i => { for (const m of [lijf, wit, kop, snoet]) m.setMatrixAt(i, NUL); for (const j of [0, 1]) { oor.setMatrixAt(i * 2 + j, NUL); poot.setMatrixAt(i * 2 + j, NUL); } const d = SOORT[i][2]; if (d) (d === 'muts' ? muts : strikje).setMatrixAt(mutsNr[i], NUL); };
  const opKop = i => { const d = SOORT[i][2]; if (d === 'muts') muts.setMatrixAt(mutsNr[i], M.multiplyMatrices(K, maakM(T, 0, .083, .008, -.12, 0, .12, 1))); else if (d) strikje.setMatrixAt(mutsNr[i], M.multiplyMatrices(K, maakM(T, .026, .086, .036, -.3, .2, -.2, 1))); };
  function opArm(x, y, z, ry, t) { // het konijntje dat de elf vasthoudt: het ligt in zijn armen, snuffelt en kijkt rond
    const i = NK, s = SOORT[i][1]; maakM(B, x, y, z, .06, ry, .05 * sin(t * 1.1), s); lijf.setMatrixAt(i, B); wit.setMatrixAt(i, B); K.multiplyMatrices(B, maakM(T, 0, .15, .1, -.12 + .1 * sin(t * .8), .55 * sin(t * .6), .06 * sin(t * 1.7), 1)); kop.setMatrixAt(i, K); snoet.setMatrixAt(i, M.multiplyMatrices(K, maakM(T, 0, .0016 * sin(t * 21), 0, 0, 0, 0, 1)));
    for (const j of [0, 1]) { const q = j ? 1 : -1; oor.setMatrixAt(i * 2 + j, M.multiplyMatrices(K, maakM(T, q * .027, .078, .012, -.55 - .12 * sin(t * 1.3 + j), q * .12, -q * .3, 1))); poot.setMatrixAt(i * 2 + j, M.multiplyMatrices(B, maakM(T, q * .038, .05, .1, -.7, 0, 0, 1))); } opKop(i);
  }
  function zet(t, dt) {
    dt = min(dt, .1); const cam = camera.position, bij = hypot(cam.x - CX, cam.y - Y1, cam.z - CZ) < 6.5; const wilOpen = [0, 0];
    for (const r of R) if (r.slot?.[0] === 'h' && (r.klopt >= 0 || r.poort || r.binnen && r.tot - t < .7)) wilOpen[+r.slot[4]] = 1;
    for (const n of [0, 1]) { DO[n] += klem(wilOpen[n] - DO[n], -dt * 2.2, dt * 3); const q = HUIZEN[n], [x, z] = [q.p[0] + sin(q.ry) * .305 - cos(q.ry) * .176, q.p[1] + cos(q.ry) * .305 + sin(q.ry) * .176], e = DO[n] * DO[n] * (3 - 2 * DO[n]); deurtje.setMatrixAt(n, maakM(M, x, Y1 + .04, z, 0, q.ry - 1.95 * e, 0, 1)); }
    for (const r of R) {
      const p = r.p; if (r.klopt >= 0 && (r.poort || r.slot !== 'huis' + r.klopt)) r.klopt = -1; if (r.hop) { const h = r.hop; h.t += dt / (h.d * (h.kruip ? 3 : 1) * (rustig ? 1.4 : 1)); if (h.t >= 1) { r.x = h.bx; r.z = h.bz; r.hop = null; r.vloer = r.y = h.yb; r.rust = h.kruip ? .1 : r.baan >= 0 ? r.parade ? .05 : willekeur(.1, .3) : r.snel ? willekeur(.02, .07) : willekeur(.12, .42) + (Math.random() < .12 ? willekeur(.6, 1.6) : 0); } }
      if (!r.hop) { if (r.blij > 0) { r.blij -= dt / .62; r.y = (r.vloer || 0) + (rustig ? 0 : .3 * r.s * 4 * r.blij * (1 - r.blij) * (r.blij > 0 ? 1 : 0)); if (r.blij <= 0) { r.y = r.vloer || 0; r.blij = 0; r.rust = .12; } } else { r.rust -= dt; if (r.rust <= 0) denk(r, t, dt); } }
      let hup = 0, u = 0; if (r.hop) { const h = r.hop; u = h.t; const e = u * u * (3 - 2 * u) * .4 + u * .6; r.x = meng(h.ax, h.bx, e); r.z = meng(h.az, h.bz, e); hup = 4 * u * (1 - u); r.y = meng(h.ya, h.yb, e) + (h.kruip ? .012 * abs(sin(u * PI * 3)) : rustig && r.baan < 0 ? .02 * hup : h.h * hup); }
      const zitStil = !r.hop && !r.doel && r.blij <= 0, f = (t + r.i * 2.7) % 9, w = min(1, dt * 7), naarCam = atan2(cam.x - r.x, cam.z - r.z), op = bij && zitStil && !/^(voer)$/.test(r.taak) ? glad(0, .4, f) - glad(2.2, 2.8, f) : 0, eet = zitStil && /^(bak|hooi|wortel|voer)$/.test(r.taak);
      const D = { recht: zitStil && (r.taak === 'zit' && f > 3 || r.taak === 'was') ? 1 : r.taak === 'voer' && zitStil ? .28 : r.taak === 'bak' && zitStil ? klein(r) ? .62 : .12 : op * .35, eet: eet && r.taak !== 'voer' ? (1 - op) * (r.taak === 'bak' ? .3 : 1) : 0, was: zitStil && r.taak === 'was' ? 1 : 0, oor: r.hop ? r.hop.kruip ? 1 : .45 + .3 * hup : r.taak === 'aai' && zitStil ? .55 : r.taak === 'rust' && zitStil ? .5 : r.binnen ? .35 : 0, op, lig: zitStil && r.taak === 'rust' ? 1 : 0, ky: 0 };
      if (r.wil !== undefined) { const a = hoek(r.wil - r.ry); r.ry += a * min(1, dt * (r.hop ? 14 : 7)); if (abs(a) < .002) r.wil = undefined; } D.ky = zitStil ? op > .02 ? klem(hoek(naarCam - r.ry), -1, 1) * op : r.taak === 'zit' ? .7 * sin(t * .9 + r.i) * (f > 3 ? 1 : .4) : 0 : 0; for (const q in D) p[q] += (D[q] - p[q]) * w;
      if (r.weg) { verberg(r.i); continue; }
      const kauw = sin(t * 15 + r.i * 2), helt = r.hop && !r.hop.kruip ? -.55 * cos(u * PI) * (rustig ? .3 : 1) : 0, draai = r.blij > 0 ? .5 * sin(r.blij * PI * 2) : 0;
      maakM(B, r.x, hoogte(r.x, r.z) + r.y + .003, r.z, 0, r.ry + draai, draai * .4, r.s); B.multiply(maakM(T, 0, .06, -.085, helt - .98 * p.recht + .1 * p.eet, 0, 0, 1)).multiply(maakM(T, 0, -.06 - .016 * p.lig, .085, 0, 0, 0, 1)); if (r.hop && !r.hop.kruip) B.multiply(T.makeScale(1, 1 - .05 * hup, 1 + .13 * hup)); lijf.setMatrixAt(r.i, B); wit.setMatrixAt(r.i, B);
      const knik = .5 * p.eet + .05 * kauw * p.eet + (r.taak === 'voer' && zitStil ? .035 * kauw : 0) + .9 * p.recht - helt * .75 - .28 * p.op + .16 * p.was * sin(t * 7 + r.i) + .1 * p.lig; K.multiplyMatrices(B, maakM(T, 0, .145 - .035 * p.eet - .02 * p.lig, .1 + .012 * p.eet, knik, p.ky, .22 * p.was * sin(t * 3.4 + r.i), 1)); kop.setMatrixAt(r.i, K); snoet.setMatrixAt(r.i, M.multiplyMatrices(K, maakM(T, 0, .0016 * sin(t * 21 + r.i * 3), 0, 0, 0, 0, 1)));
      for (const j of [0, 1]) { const s = j ? 1 : -1, tril = max(0, sin(t * 1.7 + r.i * 2 + j * 1.9) - .93) * 5; oor.setMatrixAt(r.i * 2 + j, M.multiplyMatrices(K, maakM(T, s * .027, .078, .012, -.14 - 1.15 * p.oor + .25 * tril, s * .12, -s * (.13 + .2 * p.oor + (r.i === 3 && j ? .5 : 0)), 1))); const was = p.was * (.62 + .3 * sin(t * 9 + r.i + j * .5)); poot.setMatrixAt(r.i * 2 + j, M.multiplyMatrices(B, maakM(T, s * meng(.04, .026, p.was), .062 + .03 * p.was, .092 + .012 * p.was, (r.hop && !r.hop.kruip ? .9 * cos(u * PI) : 0) - .25 * p.recht - 1.5 * was, 0, 0, 1))); }
      opKop(r.i);
    }
    wortels.forEach((w, i) => { // vallen, een keer opstuiteren, en opgeknabbeld worden
      if (!w.aan) { wortel.setMatrixAt(i, NUL); return; } const g0 = hoogte(w.x, w.z) + .024; if (!w.stil) { w.v -= 6.5 * dt; w.y += w.v * dt; if (Y1 + w.y < g0) { w.y = g0 - Y1; if (w.v < -1.4) { w.v *= -.3; if (!rustig) for (let q = 0; q < 5; q++) schiet(v.set(w.x, g0 + .03, w.z), willekeur(-.5, .5), willekeur(.4, 1.1), willekeur(-.5, .5), '#ffffff', .4, .045, 1); } else { w.v = 0; w.stil = true; } } }
      const e = R.find(r => r.taak === 'wortel' && r.w === i && !r.doel && !r.hop && !r.sprong && r.blij <= 0); if (e) w.op -= dt / 7; if (w.op < .12 || t - w.t > 24) { w.aan = false; if (e) e.tot = t + .5; } maakM(M, w.x, Y1 + w.y, w.z, w.stil ? 0 : (t - w.t) * 5, w.ry, 0, max(.1, .35 + .65 * w.op)); wortel.setMatrixAt(i, M);
    });
  }
  const hand = (x, y, z, ry, rx) => wortel.setMatrixAt(8, maakM(M, x, y, z, rx, ry, 0, 1)); // de wortel in de hand van de elf
  wortel.setMatrixAt(9, maakM(M, KIND_[0] - .42, Y1 + .024, KIND_[1] + .3, 0, 2.2, 0, .9));
  const bijMij = s => { const r = bezet[s]; return r && !r.doel && !r.hop ? r : null; };
  return { R, wortel, zet, tik, hand, opArm, bijMij, vrij, VAST, PLEK, wortels, DO };
}
