// "Word een elf": het atelier van het elfendorp. Kinderen schuiven aan achter het bord met het elfenlijf, worden gemeten, krijgen een muts, kleden zich om in het pashokje,
// draaien een rondje voor de spiegel en krijgen op het kleed een belletje. Daarna gaan de kleren terug en schuift iedereen weer aan. Alles volgt een vaste klok: niemand loopt ooit door een ander.
import { Y1 } from './elfendorp.js';
const { sin, cos, PI, hypot, atan2, abs, min, max, floor } = Math, TAU = PI * 2, HP = PI / 2;
const klem = (x, a, b) => min(b, max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// waar alles staat (x, z). Tussen z 61.3 en 62.6 blijft alles lager dan 1,3 m: daarachter ligt het konijnenpark
const KRAAM = [-33.6, 58.75], SPIEGEL = [-33.35, 60.05], HOKJE = [-33.5, 60.82], REK = [-33.62, 61.87], TAFEL = [-32.3, 61.92], NAAI = [-32.77, 61.92], LAT = [-31.87, 57.75], MEET = [-31.77, 57.2], STANDAARD = [-33.0, 57.5], TREDE = [-32.55, 57.62], BANK = [-31.28, 62.1], SCHOEN = [-33.17, 59.15], BORD = [-30.73, 57.95], GEEF = [-31.1, 59.0], MAND = [-31.42, 59.12];
export const ATELIER = { x: -32.1, z: 59.8, bank: [-31.28, 62.04] };
const Q2 = [-30.1, 59.4], Q1 = [-30.95, 57.95], L = [-31.55, 57.75], M = [-32.55, 58.2], H0 = [-32.72, 60.8], HIN = [-33.5, 60.82], S = [-32.35, 60.05], F = [-31.3, 59.65];
export const NK = 5, SLAG = 14, LUS = NK * SLAG; // vijf kinderen, om de veertien seconden schuift alles een plaats op

/* De tocht van een kind: tijd van en tot, de weg, en waar het naar kijkt als het er staat. Tussen de stukken staat het stil */
const TOCHT = [
  { t: [3.4, 5.0], p: [Q1, [-31.25, 57.86], L], ry: HP - .25 }, { t: [10.5, 12.3], p: [L, [-31.66, 58.2], [-32.1, 58.4], M], ry: PI }, { t: [22.0, 24.7], p: [M, [-32.3, 59.3], [-32.1, 59.9], [-32.22, 60.55], H0], ry: -HP },
  { t: [25.0, 25.9], p: [H0, HIN], ry: HP }, { t: [28.9, 29.8], p: [HIN, H0], ry: HP }, { t: [29.8, 30.9], p: [H0, [-32.38, 60.5], S], ry: -HP }, { t: [34.3, 35.9], p: [S, [-31.88, 59.86], F], ry: HP - .35 },
  { t: [44.5, 46.4], p: [F, [-31.6, 60.2], [-32.1, 60.66], H0], ry: -HP }, { t: [46.7, 47.6], p: [H0, HIN], ry: HP }, { t: [49.6, 50.4], p: [HIN, H0], ry: HP }, { t: [50.4, 54.2], p: [H0, [-32.0, 60.75], [-31.0, 60.45], [-30.3, 60.0], Q2], ry: HP - .6 },
  { t: [60.3, 61.9], p: [Q2, [-30.38, 58.8], [-30.85, 58.4], Q1], ry: HP }
];
const HOKTIJD = [[25.9, 28.9], [47.6, 49.6]], ELFJE = [27, 48.6], MUTS_OP = 16.4, MUTS_AF = 48.6; // binnen in het hokje, en van wanneer tot wanneer het kind een elfje is

/* ---------- Wat vaststaat ---------- */
export function bouwAtelier(g) {
  const { THREE, b, op, licht, reeks, gloed, halo, bord, raak, stok, kogel, ring, groen, strik, plat, sterVorm, WIT, GOUD, KERSTROOD, HERMELIJN, BONT, WARMWIT, lamp } = g, H1 = '#9a5f38', H2 = '#6d3b22', G_ = '#2f7d57';
  const zuur = (h, x, z, r = .042) => { const n = Math.round(h / .14); for (let i = 0; i < n; i++) b.cil(r, r, .142, x, i * .14, z, i % 2 ? HERMELIJN : KERSTROOD, 8); };
  const muts = (x, y, z, kl, s = 1) => b.met(x, y, z, 0, () => { b.geo(new THREE.ConeGeometry(.105 * s, .27 * s, 10), kl, 0, .15 * s, 0); b.geo(new THREE.TorusGeometry(.1 * s, .026 * s, 4, 9), '#f6ece0', 0, .025 * s, 0, { rx: HP }); kogel(b, .024 * s, 0, .295 * s, 0, GOUD); });
  // het kleed: vlakken naast elkaar, nooit over elkaar
  op(-31.85, 59.8, 0, () => { const v = (w, d, x, z, kl) => b.geo(new THREE.PlaneGeometry(w, d), kl, x, .032, z, { rx: -HP }), W = 2.0, D = 1.2; v(W, D, 0, 0, '#6b0a1c'); for (const s of [-1, 1]) { v(W + .2, .1, 0, s * (D / 2 + .05), '#cfc3ab'); v(.1, D, s * (W / 2 + .05), 0, '#cfc3ab'); for (let i = 0; i < 9; i++) b.doos(.012, .012, .05, -.96 + i * .24, .02, s * (D / 2 + .13), '#8a7f6c'); } b.met(F[0] + 31.85, .042, F[1] - 59.8, 0, () => b.geo(new THREE.CircleGeometry(.24, 5), '#cfc3ab', 0, .004, 0, { rx: -HP })); });

  /* het kraam met de mutsen */
  op(...KRAAM, HP, () => {
    b.doos(1.84, .06, .5, 0, .7, 0, '#b98353'); b.doos(1.78, .56, .04, 0, .14, .22, G_); for (let i = 0; i < 6; i++) b.geo(new THREE.CircleGeometry(.152, 8, PI, PI), i % 2 ? KERSTROOD : HERMELIJN, -.76 + i * .304, .72, .262);
    for (const s of [-1, 1]) { b.doos(.07, .7, .46, s * .86, 0, 0, H2); zuur(2.1, s * .93, -.4); zuur(2.1, s * .93, .27); }
    b.met(0, 2.06, -.06, 0, () => { for (let i = 0; i < 7; i++) b.doos(.3, .04, 1.05, -.9 + i * .3, 0, 0, i % 2 ? '#f6ece0' : '#2f6a45', { rx: .16 }); b.sneeuw(2.0, .12, .88, 0, .04, -.05, { rx: .16 }); }); bord(24, 1.6, .3, 0, 1.96, .49); reeks([-1.0, 1.75, .46], [1.0, 1.75, .46], 11, BONT); groen(b, [-.95, 1.81, .38], [0, 1.81, .38], 5, .1, .85); groen(b, [0, 1.81, .38], [.95, 1.81, .38], 5, .1, .85); for (const s of [-1, 1]) strik(b, s * .94, 1.82, .43, .8);
    b.doos(1.78, 1.9, .04, 0, .1, -.42, lamp('#a06637', .75), {}, 'licht'); for (const y of [1.0, 1.4]) { b.doos(1.74, .04, .22, 0, y, -.31, lamp('#b9804c', .85), {}, 'licht'); for (let i = 0; i < 6; i++) muts(-.7 + i * .28, y + .04, -.3, [KERSTROOD, G_, '#3b78b8', '#e0a030'][(i + (y > 1.2 ? 2 : 0)) % 4], .88); }
    b.met(-.6, .76, 0, 0, () => { b.doos(.4, .1, .26, 0, 0, 0, '#c4263a'); b.doos(.42, .05, .28, 0, .1, 0, '#f1e6d4'); strik(b, 0, .16, 0, .8); }); for (const [x, kl] of [[-.1, '#c4263a'], [.12, G_], [.34, '#e0a030']]) ring(b, .05, .03, x, .79, .04, kl, 'vast', { rx: HP }, TAU, 12); b.met(.66, .76, .02, -.3, () => { b.cil(.015, .05, .16, 0, 0, 0, GOUD, 8); muts(0, .15, 0, KERSTROOD, .85); });
    licht(0, 1.7, .05, '#ffcf8a'); kogel(b, .055, 0, 1.72, .05, '#ffe2a8', 'licht'); for (const k of [-1, 1]) gloed.push([b.punt(k * 1.75, 0, 1.2), 1.35, .5]); /* naast de loper, zodat die mooi rood blijft */
  });

  /* de grote spiegel met lampjes rondom */
  op(...SPIEGEL, HP, () => {
    const W = .56, D = 1.36; b.doos(W + .12, .05, .34, 0, 0, -.02, H2); b.doos(W + .1, D + .1, .05, 0, .05, 0, '#8a5a24'); b.doos(W, D, .012, 0, .1, .025, '#5f86ad', {}, 'licht');
    for (const [x, y, l, w] of [[-.1, .78, .7, .05], [.0, .7, .5, .025]]) b.geo(new THREE.PlaneGeometry(w, l), '#a9c8e2', x, y, .036, { rz: -.5 }, 'licht'); // de glans in het glas
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) licht(s * (W / 2 + .045), .16 + i * .205, .05, '#ffd98a'); for (let i = 0; i < 4; i++) licht(-.18 + i * .12, 1.51, .05, '#ffd98a'); bord(29, .54, .135, -.05, 1.74, .05); strik(b, -.05, 1.92, .04, .45); gloed.push([b.punt(0, 0, .7), 1.5, .35]);
  });

  /* het pashokje: houten wanden, een gestreept dak en een gordijn (dat beweegt, zie leefAtelier) */
  op(...HOKJE, HP, () => {
    const W = .9, D = .88; b.doos(W, .03, D, 0, 0, 0, '#5b3a26'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.doos(.035, 1.62, D / 4 - .006, s * W / 2, .03, -D / 2 + D / 8 + i * D / 4, i % 2 ? '#8f2434' : '#f1e6d4'); for (let i = 0; i < 4; i++) b.doos(W / 4 - .012, 1.62, .035, -(W - .04) / 2 + (W - .04) / 8 + i * (W - .04) / 4, .03, -D / 2, i % 2 ? '#8f2434' : '#f1e6d4');
    for (const s of [-1, 1]) { b.cil(.035, .035, 1.7, s * (W / 2 - .01), 0, D / 2 + .02, H2, 8); kogel(b, .05, s * (W / 2 - .01), 1.76, D / 2 + .02, GOUD); } b.geo(new THREE.CylinderGeometry(.016, .016, W, 8), GOUD, 0, 1.56, D / 2 + .02, { rz: HP });
    b.met(0, 1.66, 0, 0, () => { for (let i = 0; i < 5; i++) b.doos(.186, .035, D + .26, -.376 + i * .188, 0, .03, i % 2 ? '#f6ece0' : '#8f2434'); b.sneeuw(W, .1, D + .1, 0, .03, 0); }); bord(30, .8, .19, 0, 1.78, D / 2 + .21); reeks([-.46, 1.55, D / 2 + .19], [.46, 1.55, D / 2 + .19], 7, WARMWIT, .05); gloed.push([b.punt(0, 0, .8), 1.4, .3]);
  });

  /* het kledingrek: hier hangen de jasjes aan die zachtjes schommelen */
  op(...REK, HP, () => { for (const s of [-1, 1]) { stok(b, [s * .44, 0, -.17], [s * .44, .06, .0], .018, H2); stok(b, [s * .44, 0, .17], [s * .44, .06, .0], .018, H2); b.cil(.02, .022, 1.18, s * .44, .03, 0, H2, 7); kogel(b, .032, s * .44, 1.22, 0, GOUD); } b.geo(new THREE.CylinderGeometry(.016, .016, .88, 8), GOUD, 0, 1.16, 0, { rz: HP }); b.doos(.86, .025, .2, 0, .14, 0, H1); gloed.push([b.punt(0, 0, .5), 1.2, .3]); });

  /* de tafel van de kleermaker */
  op(...TAFEL, HP, () => {
    b.doos(.8, .04, .44, 0, .52, 0, '#b98353'); for (const s of [-1, 1]) for (const z of [-.16, .16]) b.doos(.045, .52, .045, s * .35, 0, z, H2); b.doos(.78, .07, .03, 0, .45, .17, H1); // blad en poten
    [[-.3, .12, '#c4263a', .2], [-.22, .14, '#3b78b8', -.4], [-.27, .04, '#e0a030', .7]].forEach(([x, z, kl, r], i) => b.met(x, .562 + i * .009, z, r, () => b.doos(.15, .008, .11, 0, 0, 0, kl)));
    for (const [x, kl] of [[.2, '#c4263a'], [.27, '#2f7d57'], [.34, '#e0a030']]) { b.cil(.022, .022, .06, x, .56, .14, kl, 9); for (const y of [.556, .618]) b.cil(.028, .028, .008, x, y, .14, '#e8d5b5', 9); } // klosjes garen
    b.met(.05, .568, .13, .5, () => { for (const s of [-1, 1]) { b.geo(new THREE.BoxGeometry(.012, .006, .1), '#c9ced6', s * .012, s * .004, .05, { ry: s * .22 }); ring(b, .02, .006, s * .024, 0, -.02, KERSTROOD, 'vast', { rx: HP }, TAU, 10); } }); // de schaar
    b.met(.32, .56, -.05, 0, () => { b.geo(new THREE.SphereGeometry(.035, 9, 5, 0, TAU, 0, HP), '#8f2434', 0, 0, 0); for (let i = 0; i < 4; i++) kogel(b, .006, sin(i * 1.6) * .02, .037, cos(i * 1.6) * .02, i % 2 ? GOUD : '#ffffff'); }); // speldenkussen
    b.cil(.13, .12, .3, 0, 0, -.47, H1, 12); b.cil(.14, .13, .05, 0, .3, -.47, '#a92638', 12); gloed.push([b.punt(0, 0, .5), 1.2, .3]);
  });

  /* de meetlat: een zuurstok met streepjes, de mutsenboom en het opstapje */
  op(...LAT, HP, () => { zuur(1.4, 0, 0, .05); for (let i = 0; i < 6; i++) { const h = i / 5 * PI; b.geo(new THREE.CylinderGeometry(.05, .05, .1, 8), i % 2 ? HERMELIJN : KERSTROOD, (1 - cos(h)) * .11, 1.42 + sin(h) * .11, 0, { rz: -h }); } b.doos(.085, 1.1, .012, .0, .28, .054, '#fff4e2'); for (let i = 0; i < 11; i++) b.doos(i % 5 ? .035 : .065, .01, .006, i % 5 ? -.022 : -.008, .32 + i * .1, .063, '#4a1a1a'); strik(b, 0, 1.38, .06, .6); b.geo(new THREE.SphereGeometry(.17, 9, 4, 0, TAU, 0, HP), WIT, 0, -.03, -.02); });
  op(...STANDAARD, 0, () => { b.cil(.13, .16, .04, 0, 0, 0, H2, 12); b.cil(.022, .026, .92, 0, .04, 0, H1, 7); muts(0, .93, 0, G_, .8); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, x = sin(a) * .16, z = cos(a) * .16; stok(b, [0, .62, 0], [x, .7, z], .012, H1); muts(x, .69, z, ['#c4263a', '#e0a030', '#3b78b8'][i], .66); } });
  op(...TREDE, 0, () => { b.doos(.46, .035, .4, 0, .2, 0, '#a9774a'); for (const x of [-.16, .16]) for (const z of [-.13, .13]) b.doos(.05, .2, .05, x, 0, z, H2); });

  /* het bankje om te passen en het schoenenrekje */
  op(...BANK, PI, () => { b.doos(1.02, .05, .34, 0, .36, -.03, H1); b.geo(new THREE.CapsuleGeometry(.045, .9, 4, 8), '#a92638', 0, .425, -.03, { rz: HP, schaal: [1, 1, 3.4] }); for (const s of [-1, 1]) { b.doos(.05, .36, .3, s * .44, 0, -.03, H2); strik(b, s * .44, .3, .13, .45); } b.met(.36, .47, -.03, .3, () => { b.doos(.2, .1, .15, 0, 0, 0, '#2f7d57'); b.doos(.21, .025, .16, 0, .1, 0, '#e0a030'); }); });
  op(...SCHOEN, HP, () => { for (const [y, z] of [[.1, .06], [.32, -.07]]) b.doos(.75, .03, .19, 0, y, z, H1); for (const s of [-1, 1]) b.doos(.03, .42, .3, s * .39, 0, -.01, H2); });

  /* het bord met het elfenlijf: je eigen hoofd komt er bovenuit */
  op(...BORD, HP, () => {
    const D = .03; b.vorm([[-.2, .3], [.2, .3], [.15, .56], [.17, .82], [.09, .845], [-.09, .845], [-.17, .82], [-.15, .56]], D, G_, 0); for (const s of [-1, 1]) { const V = P => s > 0 ? P : P.map(([x, y]) => [-x, y]).reverse(); b.vorm(V([[.165, .8], [.14, .67], [.235, .545], [.29, .6]]), D * .7, '#276a49', .003); b.geo(new THREE.CircleGeometry(.036, 10), '#f3cdb0', s * .275, .545, D + .004); for (let i = 0; i < 4; i++) b.doos(.085, .05, D, s * .09, .08 + i * .055, D / 2, i % 2 ? '#f6ece0' : '#c4263a'); b.vorm(V([[.04, .02], [.26, .02], [.3, .1], [.22, .06], [.13, .08], [.04, .08]]), D, '#c4263a', .001); kogel(b, .02, s * .3, .115, D / 2, GOUD); }
    for (let i = 0; i < 5; i++) b.geo(new THREE.CircleGeometry(.045, 3), '#c4263a', -.16 + i * .08, .31, D + .004, { rz: -HP }); for (let i = 0; i < 4; i++) b.geo(new THREE.CircleGeometry(.05, 3), '#f6ece0', -.105 + i * .07, .8, D + .004, { rz: -HP }); b.doos(.31, .045, .008, 0, .53, D + .003, '#3a2418'); b.doos(.07, .06, .008, 0, .5225, D + .009, GOUD); for (const y of [.65, .73]) kogel(b, .014, 0, y, D + .008, GOUD);
    for (const s of [-1, 1]) stok(b, [s * .1, .4, -.01], [s * .13, 0, -.1], .013, H2); b.geo(new THREE.SphereGeometry(.24, 9, 4, 0, TAU, 0, HP), WIT, 0, -.045, 0, { schaal: [1.2, .4, .5] });
  });
  op(...MAND, .4, () => { b.cil(.02, .022, .44, 0, 0, 0, H2, 7); b.cil(.1, .12, .03, 0, 0, 0, H2, 10); b.cil(.11, .075, .1, 0, .44, 0, '#b9834a', 12); ring(b, .11, .013, 0, .54, 0, '#8a5a38', 'vast', { rx: HP }, TAU, 14); for (let i = 0; i < 5; i++) kogel(b, .028, sin(i * 2.4) * .055, .53, cos(i * 2.4) * .055, GOUD); }); // mandje met belletjes
  for (const [x, z] of [[-31.05, 57.2], [-30.05, 61.1]]) op(x, z, .4, () => { b.geo(new THREE.SphereGeometry(.15, 8, 4, 0, TAU, 0, HP), WIT, 0, -.03, 0); b.cil(.045, .045, .15, 0, .08, 0, '#ffe2a8', 7, {}, 'licht'); licht(0, .26, 0, '#ffb861'); });
  halo.push(new THREE.Vector3(KRAAM[0] + .5, Y1 + 1.7, KRAAM[1])); gloed.push([new THREE.Vector3(-31.3, Y1, 59.0), 2.4, .3]);

  raak('muts', 1.9, 2.3, 1.0, ...KRAAM, HP); raak('mutsspiegel', .75, 1.9, .5, ...SPIEGEL, HP); raak('mutshok', 1.0, 1.9, 1.0, ...HOKJE, HP); raak('mutsrek', 1.0, 1.28, .5, ...REK, HP); raak('mutstafel', .95, .9, 1.0, TAFEL[0] - .15, TAFEL[1], HP); raak('mutslat', .5, 1.6, .5, ...LAT, HP); raak('mutsschoen', .85, .62, .45, ...SCHOEN, HP); raak('mutsbord', .7, 1.2, .35, ...BORD, HP);
}

/* ---------- Wat leeft ---------- */
export function maakTocht(THREE) { // plaats, richting en stap van een kind op tijdstip u van de lus
  const V = (x, z) => new THREE.Vector3(x, 0, z), P = new THREE.Vector3(), T = new THREE.Vector3(), st = TOCHT.map(s => { const c = new THREE.CatmullRomCurve3(s.p.map(q => V(...q)), false, 'centripetal'); c.arcLengthDivisions = 80; return { ...s, c, lang: c.getLength() }; }); let d = 0; for (const s of st) { s.d0 = d; d += s.lang; }
  const hoekNaar = (a, b, w) => a + atan2(sin(b - a), cos(b - a)) * w;
  return (u, uit) => {
    let i = -1; for (let j = 0; j < st.length; j++) if (u >= st[j].t[0]) i = j; const s = i < 0 ? st.at(-1) : st[i], nu = i < 0 ? u + LUS : u, D = s.t[1] - s.t[0], q = klem((nu - s.t[0]) / D, 0, 1), r = min(.3, .28 / D), e = (q < r ? q * q / (2 * r) : q > 1 - r ? 1 - r - (1 - q) ** 2 / (2 * r) : q - r / 2) / (1 - r); // rustig vertrekken en rustig stoppen
    s.c.getPointAt(e, P); s.c.getTangentAt(klem(e, .01, .99), T); uit.x = P.x; uit.z = P.z; uit.weg = s.d0 + e * s.lang; uit.loopt = min(glad(0, .09, q), 1 - glad(.9, 1, q)); const vorig = st[(st.indexOf(s) - 1 + st.length) % st.length];
    let ry = hoekNaar(vorig.ry, s.p[0] === HIN ? HP : atan2(T.x, T.z), glad(0, .45, nu - s.t[0])); ry = hoekNaar(ry, s.ry, glad(-.25, .4, nu - s.t[1])); uit.ry = ry; uit.stil = nu - s.t[1]; return uit; };
}
export const wieWaar = { VAST: { kraam: [KRAAM, .27, .95], spiegel: [SPIEGEL, .18, .34], rek: [REK, .17, .48], tafel: [TAFEL, .24, .42], lat: [LAT, .06, .06], standaard: [STANDAARD, .16, .16], bank: [BANK, .55, .2], schoen: [SCHOEN, .16, .41], bord: [BORD, .05, .28], mand: [MAND, .12, .12], voeten: [[-31.28, 61.66], .2, .1] }, ELF: { hoed: TREDE, meet: MEET, naai: NAAI, geef: GEEF } };

export function leefAtelier({ k, h, D, los, maakM, uTijd, volkVan, zit, keert, demp }) {
  const { THREE, V3, H, hoogte, staat, rustArmen, wuif, blik, lacht, klapt, reik, grijp, schiet, willekeur, rustig } = k, { plaats, stil, spring, kijkLucht, wereld, filmt, stapOp, zitten } = h, NUL = new THREE.Matrix4().makeScale(0, 0, 0), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), v = new V3(), v2 = new V3(), KL = new THREE.Color(), bal = (q, r, x, y, z, kl, o) => q.geo(new THREE.SphereGeometry(r, r > .05 ? 14 : 8, r > .05 ? 8 : 5), kl, x, y, z, o);
  const A = { beeld: 0, klok: 5.5, tik: {}, kleur: 0, fig: {}, maat: [], wie: undefined, hand: new V3() }, tocht = maakTocht(THREE), KLEUREN = ['#c4263a', '#2f7d57', '#3b78b8', '#d99a26'], JAS = ['#2f7d57', '#b3283a'], MUTS = Array.from({ length: NK }, (_, i) => new THREE.Color(KLEUREN[i % 4])), kinderen = Array.from({ length: NK }, (_, i) => ({ i, x: 0, z: 0, ry: 0, weg: 0, loopt: 0, stil: 9, u: 0 })), sinds = n => uTijd.value - (A.tik[n] ?? -99), na = (n, a, b) => demp(sinds(n), 0, .3, a, b);
  const L2 = P => P.map(p => new THREE.Vector2(...p));

  /* de kleren van een elfje: muts, jasje met korte mouwen en schoentjes met een belletje, over de eigen kleren heen */
  const zig = (q, n, y, r, diep, m) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; q.geo(new THREE.ConeGeometry(m, m * 1.5, 4), '#f7f4f0', sin(a) * r, y, cos(a) * r * diep, { rx: PI, schaal: [1, 1, .4] }); } };
  const muts = los(q => { q.geo(new THREE.SphereGeometry(.142, 16, 6, 0, TAU, 0, HP), '#fff', 0, .2, -.012, { schaal: [.95, 1.0, 1.02] }); for (const [y, z, r, ry] of [[.33, -.03, .09, .35], [.4, -.075, .062, .8], [.43, -.135, .04, 1.4], [.41, -.19, .026, 2.0]]) q.geo(new THREE.ConeGeometry(r, r * 1.9, 9), '#fff', 0, y, z, { rx: -ry }); q.eigen(() => { q.geo(new THREE.TorusGeometry(.132, .027, 6, 18), '#f7f4f0', 0, .205, -.01, { rx: HP, schaal: [.96, 1.03, 1.2] }); bal(q, .026, 0, .375, -.235, '#e3b341'); }); }, NK + 1, i => KLEUREN[i % 4]);
  const jasje = los(q => { q.geo(new THREE.LatheGeometry(L2([[.236, .66], [.224, .8], [.214, .96], [.213, 1.12], [.226, 1.24], [.218, 1.34], [.15, 1.415], [.084, 1.452]]), 16), '#fff', 0, 0, 0, { schaal: [1, 1, .77] }); for (const s of [-1, 1]) bal(q, .078, s * .136, 1.35, 0, '#fff', { schaal: [1.35, .98, 1] }); q.eigen(() => { zig(q, 12, .655, .232, .77, .05); zig(q, 10, 1.36, .165, .8, .055); q.geo(new THREE.LatheGeometry(L2([[.217, .955], [.228, .96], [.228, 1.0], [.217, 1.005]]), 16), '#3a2418', 0, 0, 0, { schaal: [1, 1, .77] }); q.doos(.075, .065, .015, 0, .948, .176, '#e3b341'); for (const y of [1.1, 1.2]) bal(q, .017, 0, y, .172 + (y - 1.1) * .06, '#e3b341'); }); }, NK, i => JAS[i % 2]);
  const mouw = los(q => { q.geo(new THREE.CylinderGeometry(.079, .073, .17, 10, 1, true), '#fff', 0, -.06, 0); q.eigen(() => q.geo(new THREE.TorusGeometry(.073, .017, 5, 12), '#f7f4f0', 0, -.145, 0, { rx: HP })); }, NK * 2, i => JAS[(i >> 1) % 2]);
  const schoen = los(q => { q.geo(new THREE.SphereGeometry(1, 12, 7), '#fff', 0, -.022, .05, { schaal: [.066, .056, .15] }); q.geo(new THREE.CylinderGeometry(.07, .072, .12, 11, 1, true), '#fff', 0, .02, -.004); for (const [y, z, r] of [[-.012, .19, .032], [.012, .222, .024], [.045, .234, .017]]) bal(q, r, 0, y, z, '#fff'); q.eigen(() => { q.geo(new THREE.TorusGeometry(.069, .015, 5, 12), '#f7f4f0', 0, .085, -.004, { rx: HP }); bal(q, .019, 0, .07, .222, '#e3b341'); }); }, NK * 2 + 6, i => i < NK * 2 ? JAS[1 - (i >> 1) % 2] : ['#c4263a', '#2f7d57', '#d99a26', '#3b78b8', '#8a4b9a', '#c4263a'][i - NK * 2]);
  // jasjes op een kapstokje: aan het rek, en een in de handen van de kleermaker
  const hanger = los(q => { q.eigen(() => { q.geo(new THREE.TorusGeometry(.022, .005, 4, 9, PI * 1.4), '#c9ced6', 0, .03, 0, { rz: -.5 }); q.geo(new THREE.CylinderGeometry(.008, .008, .2, 5), '#b98353', 0, -.02, 0, { rz: HP }); }); q.geo(new THREE.CylinderGeometry(.09, .15, .36, 10), '#fff', 0, -.21, 0, { schaal: [1, 1, .4] }); for (const s of [-1, 1]) q.geo(new THREE.CapsuleGeometry(.034, .15, 3, 7), '#fff', s * .125, -.13, 0, { rz: s * .42 }); q.eigen(() => { for (let i = 0; i < 5; i++) q.geo(new THREE.ConeGeometry(.036, .05, 3), '#f7f4f0', -.11 + i * .055, -.395, .035, { rx: PI, schaal: [1, 1, .3] }); q.doos(.25, .025, .108, 0, -.25, 0, '#3a2418'); q.doos(.04, .036, .012, 0, -.256, .056, '#e3b341'); q.geo(new THREE.TorusGeometry(.055, .017, 5, 10), '#f7f4f0', 0, -.035, 0, { rx: HP, schaal: [1, .55, 1] }); }); }, 7, i => [JAS[0], JAS[1], JAS[0], '#c4892a', JAS[1], JAS[0], JAS[1]][i]);
  const gordijn = los(q => { for (let i = 0; i < 7; i++) q.geo(new THREE.CylinderGeometry(.04, .044, 1.44, 7, 1, true), i % 2 ? '#2f6a45' : '#347a50', .035 + i * .063, .82, 0); q.doos(.45, .035, .05, .222, .1, 0, '#e3b341'); }, 2);
  const bel = los(q => { q.geo(new THREE.SphereGeometry(.036, 11, 6, 0, TAU, 0, 1.75), '#e3b341', 0, -.055, 0, { schaal: [1, 1.15, 1] }); q.geo(new THREE.TorusGeometry(.036, .007, 5, 12), '#f5cf6a', 0, -.066, 0, { rx: HP }); bal(q, .011, 0, -.078, 0, '#8a5a24'); for (const s of [-1, 1]) q.geo(new THREE.SphereGeometry(.022, 7, 5), '#c4263a', s * .022, -.008, 0, { schaal: [1, .7, .5], rz: s * .3 }); }, 1);

  const fase = () => A.klok % SLAG, bezigHok = u => HOKTIJD.some(([a, b]) => u > a - .1 && u < b + .1), opWacht = p => kinderen.find(o => o.stil >= 0 && hypot(o.x - p[0], o.z - p[1]) < .05), grond = hoogte(...F);
  function beurt(t, dt) {
    A.beeld++; A.klok = (A.klok + dt) % LUS; for (const o of kinderen) { o.u = (A.klok + o.i * SLAG) % LUS; tocht(o.u, o); }
    const f = fase(), vol = kinderen.some(o => bezigHok(o.u)), open = max(demp(f, .2, .8, 1.9, 2.5), demp(f, 4.0, 4.6, 5.7, 6.2), demp(f, 6.9, 7.5, 8.5, 8.95), demp(f, 10.3, 10.9, 12.0, 12.5), vol ? 0 : na('mutshok', 2.4, 3.2)), rits = (vol ? .5 + na('mutshok', 1.6, 2.2) * 2 : 0) * (rustig ? .2 : 1) * (1 - open);
    maakM(M1, HOKJE[0], grond, HOKJE[1], 0, HP, 0, 1); for (const n of [0, 1]) { const s = n ? 1 : -1, w = meng(1, .24, open); maakM(M2, s * .44, 0, .46 + (n ? 0 : .012) + .012 * rits * sin(t * 7 + n * 2), 0, n ? PI : 0, 0, 1); M2.multiply(M3.makeScale(w, 1, meng(1, 1.4, open))); gordijn.setMatrixAt(n, M2.premultiply(M1)); }
    const rk = na('mutsrek', 1.6, 2.8); maakM(M1, REK[0], grond, REK[1], 0, HP, 0, 1); for (let i = 0; i < 6; i++) hanger.setMatrixAt(i, maakM(M2, -.36 + i * .144, 1.13, 0, .02 * sin(t * 1.6 + i * 1.3) + .12 * rk * sin(t * 8 - i), HP - .5 + (rustig ? 0 : .05 * sin(t * 1.1 + i)) + .3 * rk * sin(t * 7 - i * .9), 0, i % 3 === 1 ? .82 : i % 3 === 2 ? .92 : 1).premultiply(M1));
    maakM(M1, SCHOEN[0], grond, SCHOEN[1], 0, HP, 0, 1); const hup = na('mutsschoen', 1.8, 2.4); for (let i = 0; i < 6; i++) { const boven = i > 2 ? 1 : 0, x = -.25 + (i % 3) * .25; schoen.setMatrixAt(NK * 2 + i, maakM(M2, x, (boven ? .35 : .13) + .068 + (rustig ? 0 : .09 * hup * abs(sin(t * 8 + i * .8))), boven ? -.13 : .0, 0, .8, 0, .86).premultiply(M1)); }
    for (let i = 0; i < NK; i++) { MUTS[i].lerp(KL.set(KLEUREN[(i + A.kleur) % 4]), min(1, dt * 3)); muts.setColorAt(i, MUTS[i]); } muts.setColorAt(NK, MUTS[A.wie ?? 0]); muts.instanceColor.needsUpdate = true;
  }

  /* ---------- De kinderen en de ouder ---------- */
  function kind(m, t) {
    const o = kinderen[m.nr], u = o.u, st = o.loopt, blijf = 1 - st, bij = p => o.stil >= 0 && hypot(o.x - p[0], o.z - p[1]) < .04, tikt = na(`kind${m.nr}`, 1.5, 2.1) * blijf; let hop = tikt, lach = .5, vrij = [1, 1];
    const draai = u > 31.4 && u < 34 ? TAU * 2 * glad(31.4, 33.9, u) : 0; m.beeld_ = A.beeld; plaats(m, o.x, o.z, o.ry + draai); m.elf = u > ELFJE[0] && u < ELFJE[1]; m.muts_ = u > MUTS_OP && u < MUTS_AF; staat(m, t, blijf); if (st > .02) stapOp(m, o.weg, st);
    if (bij(HIN)) { for (const n of [0, 1]) { wereld(m, (n ? 1 : -1) * (.17 + .05 * sin(t * 5 + n)), 1.0 + .25 * sin(t * 3 + n * 2), .14, v); reik(n, v.x, v.y, v.z, glad(0, .4, o.stil), false); } lacht(t, m, .5); return; }
    if (bij(Q2)) { hop = max(hop, demp((t + m.f) % 6, 3, 3.3, 4.4, 4.8) * .6); blik(m, F[0], Y1 + 1, F[1], .8, .1); wuif(m, t, 1, demp((t + m.f) % 9, 1, 1.5, 3, 3.6)); }
    else if (bij(Q1)) { const w = glad(.1, .6, o.stil) * (u > 2.8 && u < 5 ? 1 - glad(2.8, 3.3, u) : 1); vrij = [1 - w, 1 - w]; for (const n of [0, 1]) { wereld(m, (n ? 1 : -1) * .27, .98, .2, v); reik(n, v.x, v.y, v.z, w, false); } H.hz += .12 * sin(t * 1.5) * w; H.hy += .15 * sin(t * .8) * w; lach = .9; } // achter het bord met het elfenlijf
    else if (bij(L)) { const r = demp(u, 5.5, 6.1, 9.1, 9.8), w = demp(u, 9.2, 9.5, 10.0, 10.4); H.y += (rustig ? .01 : .028) * r; H.hx -= .06 * r; for (const n of [0, 1]) { wereld(m, (n ? 1 : -1) * .2, .72, .02, v); reik(n, v.x, v.y, v.z, r, false); } hop = max(hop, w); lach = max(.5, w); vrij = [1 - r, 1 - r]; }
    else if (bij(M)) { const q = u - 14, op_ = demp(q, .6, 1.2, 2.6, 3.0), w = demp(q, 3.4, 3.8, 5.6, 6.2); blik(m, TREDE[0], Y1 + 1.45, TREDE[1], .75, 0); H.hx += .1 * op_; for (const n of [0, 1]) grijp(n, (n ? 1 : -1) * .15, 1.7, .04, demp(q, 3.0, 3.4, 4.3, 4.8)); klapt(m, t, demp(q, 5.4, 5.8, 7.0, 7.5)); hop = max(hop, w); lach = max(.4, glad(2.4, 3, q)); }
    else if (bij(S)) { const w = demp(u, 31.2, 31.7, 33.7, 34.1), nog = sinds('mutsspiegel') < 1.4 ? demp(sinds('mutsspiegel'), 0, .3, 1.0, 1.4) : 0; for (const n of [0, 1]) grijp(n, (n ? 1 : -1) * .42, 1.12 + .05 * sin(t * 5), .05, max(w, nog)); vrij = [1 - w, 1 - w]; hop = max(hop, nog); H.y += rustig ? 0 : .02 * abs(sin(t * 9)) * w; lach = .95; }
    else if (bij(F)) { const q = u - 28, krijgt = demp(q, 9.4, 10.1, 10.8, 11.2), heeft = glad(10.6, 11.1, q), schudt = heeft * (1 - glad(16.0, 16.4, q)); blik(m, q < 10.9 ? GEEF[0] : BANK[0], Y1 + 1.05, q < 10.9 ? GEEF[1] : BANK[1], .6, 0); wereld(m, .24, .98, .26, v); reik(1, v.x, v.y, v.z, krijgt * (1 - heeft), false); if (schudt > .02) grijp(1, .3 + .05 * sin(t * 13), 1.5 + .03 * sin(t * 9), .16, glad(0, .5, schudt)); wuif(m, t, 0, demp(q, 12.4, 12.9, 15.2, 15.8)); hop = max(hop, demp(q, 11.2, 11.5, 12.6, 13)); vrij = [1, 1 - max(krijgt, schudt)]; lach = 1; }
    rustArmen(m, t, vrij.map(q => q * blijf)); if (tikt > .02) wuif(m, t, 0, tikt); spring(t + m.nr * .3, hop * blijf, .09); lacht(t, m, max(lach, tikt)); kijkLucht(m, t, .5);
  }
  function ouder(m, t) { // op het bankje: filmt wie op het kleed staat
    const f = fase(), w = max(glad(8.4, 9.4, f), 1 - glad(2.0, 2.8, f)), [x, z] = ATELIER.bank; plaats(m, x, z, PI + .16); staat(m, t, .5); stil(.4); zitten(m, .4 + .09, .42, 1, 0, .09); m.vlekWeg = true; m.zit_ = 1; H.buk += .06; filmt(m, F[0], Y1 + .9, F[1], w, .2); for (const n of [0, 1]) { wereld(m, (n ? 1 : -1) * .13, .78, .36, v); reik(n, v.x, v.y, v.z, 1 - w, false); } blik(m, F[0], Y1 + 1, F[1], .8, .1); lacht(t, m, .5 + .4 * w); kijkLucht(m, t, .8);
  }

  /* ---------- De elfen ---------- */
  const ELF = {
    hoed(e, t) { // neemt een muts van de mutsenboom en zet ze het kind op
      A.fig.hoed = e; const q = (fase() - 12.3 + SLAG) % SLAG, neem = demp(q, .3, .9, 1.1, 1.8), om = demp(q, .05, .6, 1.2, 2.2), op_ = demp(q, 2.7, 3.7, 4.6, 5.2), blij = max(demp(q, 5.4, 5.9, 8.8, 9.4), na('muts', 1.6, 2.2)); H.x = TREDE[0]; H.z = TREDE[1]; H.ry = keert(e, -om * 1.93 + (q > 9.6 ? .5 * sin(t * .6) : 0), 9); e.vl = Y1 + .235; e.buk = .05 + .1 * op_ + .12 * neem; H.hy *= 1 - max(op_, neem);
      const vast = demp(q, .8, 1.1, 4.1, 4.6), w = klem(max(vast, op_, neem), 0, 1); for (const n of [0, 1]) { const s = n ? 1 : -1; e.wil(n, w, [s * .125, meng(meng(.86, .74, neem), 1.02, op_), meng(.27, .43, max(op_, neem))], [-s, 0, 0], [0, .1, 1], .4, [s, -.6, -.3]); } e.klap(t, blij * (1 - w)); const o = opWacht(M); if (o) A.wie = o.i;
      e.na = () => { const o_ = A.wie !== undefined ? kinderen[A.wie] : null; if (!(q > .95 && q < 6 && o_ && o_.u < MUTS_OP && o_.u > 12.4)) { muts.setMatrixAt(NK, NUL); return; } v.setFromMatrixPosition(k.elf.elfHandWereld[0]).add(v2.setFromMatrixPosition(k.elf.elfHandWereld[1])).multiplyScalar(.5); muts.setMatrixAt(NK, maakM(M1, v.x, v.y - .15, v.z, 0, H.ry + PI * glad(2.4, 3.2, q), 0, .72)); }; return .5; },
    meet(e, t) { // houdt haar hand plat boven het hoofd en leest de lat af
      A.fig.meet = e; const o = opWacht(L), u = o ? o.u : 0, r = o ? demp(u, 5.6, 6.6, 8.8, 9.4) : 0, blij = max(o ? demp(u, 9.0, 9.4, 10.2, 10.7) : 0, na('mutslat', 1.6, 2.2)), s = o ? A.maat[o.i] || .69 : .69; H.x = MEET[0]; H.z = MEET[1]; H.ry = keert(e, o ? .38 : .9 + .3 * sin(t * .5), 5); e.buk = .06 * r; e.wil(1, r * (1 - blij), [L[0] - .02, grond + 1.735 * s + .035 + .16 * (1 - glad(6.0, 7.0, u)), L[1] - .04], [0, -1, 0], [.35, 0, 1], .05, [.9, -.3, -.3], true); H.hy = meng(H.hy, 0, r); e.wil(0, r * (1 - blij), [-.13, .8, .24], [1, 0, 0], [0, .3, 1], .4, [-.9, -.6, -.2]); e.klap(t, blij); if (blij < .05 && r < .05) e.zwaai(t, 1, demp((t + 3) % 13, 1, 1.5, 3.4, 4)); return .3; },
    naai(e, t) { // naait aan een jasje en houdt het af en toe trots omhoog
      A.fig.naai = e; const zw = max(na('mutstafel', 2, 2.7), na('mutsrek', 2, 2.7)), hoog = demp(t % 19, 13, 14, 16, 17) * (1 - zw), y = hoogte(...NAAI); zit(e, NAAI[0], NAAI[1], HP, .38, .3); e.buk = .2 - .12 * max(hoog, zw); H.hx += .28 * (1 - hoog) * (1 - zw); H.hy *= .3; const st = t * 2.6, op_ = max(0, sin(st)), X_ = NAAI[0] + .36, Yt = y + .6; for (const n of [0, 1]) { const s = n ? 1 : -1; e.wil(n, hoog, [s * .11, .98, .32], [-s, 0, 0], [0, .4, 1], .8, [s, -.6, -.2]); } e.wil(0, 1 - hoog, [X_ - .03, Yt + .015, NAAI[1] + .12], [0, -1, 0], [1, 0, -.3], .3, [-.9, -.5, -.3], true); e.wil(1, (1 - hoog) * (1 - zw), [X_ + .01 + .02 * cos(st), Yt + .035 + .13 * op_, NAAI[1] - .07 - .06 * op_], [0, -1, .3], [1, -.2, .2], .75, [.9, -.4, -.3], true); e.zwaai(t, 1, zw);
      e.na = () => { v.setFromMatrixPosition(k.elf.elfHandWereld[0]).add(v2.setFromMatrixPosition(k.elf.elfHandWereld[1])).multiplyScalar(.5); const p = glad(0, 1, hoog); hanger.setMatrixAt(6, maakM(M1, meng(X_ + .22, v.x + .02, p), meng(Yt + .02, v.y + .02, p), meng(NAAI[1], v.z, p), meng(HP, 0, p), HP, 0, .8)); }; return .15; },
    kiek(e, t) { // geeft het belletje, klapt en wuift het kersverse elfje uit
      A.fig.kiek = e; const f = fase(), pak = demp(f, 7.9, 8.5, 8.7, 9.3), geef = demp(f, 9.3, 10.1, 10.7, 11.3), houd = demp(f, 8.5, 8.8, 10.7, 11.1), sp = sinds('mutsspiegel'), blij = max(demp(f, 11.2, 11.6, 13.4, 13.9), demp(sp, 1.4, 1.7, 2.8, 3.3)); H.x = GEEF[0]; H.z = GEEF[1]; H.ry = keert(e, -.3 - .97 * pak, 7) + (sp < 1.5 && !opWacht(S) && !houd && !pak ? TAU * glad(0, 1.4, sp) : 0); e.buk = .05 + .16 * pak + .1 * geef; H.hy *= 1 - max(pak, geef);
      e.wil(1, pak, [MAND[0] + .02, Y1 + .66, MAND[1]], [0, -1, 0], [-.6, -.7, 0], .7, [.8, -.5, -.3], true); e.wil(1, max(houd, geef) * (1 - pak), [.08, meng(.84, .9, geef), meng(.24, .38, geef)], [-1, 0, 0], [0, .1, 1], .8, [.9, -.7, -.2]); e.klap(t, blij * (1 - max(pak, geef, houd))); e.zwaai(t, 1, demp(f, .4, .9, 2.6, 3.2)); e.na = () => A.hand.setFromMatrixPosition(k.elf.elfHandWereld[1]); return .4; }
  };

  /* ---------- Na de houdingen: de kleren volgen het lijf ---------- */
  function klaar() {
    const pak = (q, i) => { q[0].getMatrixAt(q[1] + i, M1); return M1; }; let belOp = false;
    for (const m of volkVan('edmuts')) {
      if (!m.kind || !m.opKop) continue; const i = m.nr, o = kinderen[i], aan = m.beeld_ === A.beeld && m.elf; A.maat[i] = m.s; if (m.beeld_ === A.beeld && m.muts_) muts.setMatrixAt(i, pak(m.opKop[0], 0)); else muts.setMatrixAt(i, NUL);
      jasje.setMatrixAt(i, aan ? pak(m.opRomp[0], 0) : NUL); for (const j of [0, 1]) { mouw.setMatrixAt(i * 2 + j, aan ? pak(m.opArm[0], j) : NUL); schoen.setMatrixAt(i * 2 + j, aan ? pak(m.opVoet[0], j) : NUL); }
      if (m.beeld_ === A.beeld && !(m.inWeg || m.randWeg) && o.u > 38.75 && o.u < 47.7) { pak(m.opHand[0], 1); v.set(0, -.085, .02).applyMatrix4(M1); bel.setMatrixAt(0, maakM(M2, v.x, v.y, v.z, 0, o.ry, .35 * sin(uTijd.value * 13) * (o.u < 44 ? 1 : .2), 1)); belOp = true; }
    }
    const f = fase(); if (!belOp) { if (f > 8.55 && f < 10.8) bel.setMatrixAt(0, maakM(M2, A.hand.x, A.hand.y - .02, A.hand.z, 0, 0, 0, 1)); else bel.setMatrixAt(0, NUL); }
  }

  /* ---------- Tikken: elk stuk heeft zijn eigen antwoord ---------- */
  const plek = (p, y) => new V3(p[0], Y1 + y, p[1]), GOUD_ = ['#ffd58a', '#fff3d6', '#ffffff'];
  function tik(deel, zegt) {
    const t = uTijd.value; A.tik[deel] = t; const vonk = (p, y, n = 14) => k.regenVonken(plek(p, y), rustig ? 5 : n, GOUD_, 2);
    if (deel === 'muts') { A.kleur++; k.geluid('tover'); vonk(M, 1.5); zegt(['mutsE', 'staatE'], plek(TREDE, 1.4)); }
    else if (deel === 'mutsspiegel') { k.geluid('tover'); for (let i = 0; i < (rustig ? 6 : 22); i++) schiet(v.set(SPIEGEL[0] + .08, Y1 + willekeur(.2, 1.4), SPIEGEL[1] + willekeur(-.27, .27)), willekeur(.05, .5), willekeur(-.05, .4), willekeur(-.15, .15), GOUD_[i % 3], willekeur(.6, 1.3), willekeur(.04, .09), 1); k.laatSpreken(A.fig.kiek, ['spiegelE', 'staatE']); }
    else if (deel === 'mutshok') { k.geluid('plop'); const vol = kinderen.some(o => bezigHok(o.u)); if (!vol) vonk(HOKJE, 1.2, 10); k.laatSpreken(A.fig.kiek, vol ? ['kijkniE'] : ['vrijE']); }
    else if (deel === 'mutsrek') { k.geluid('pling'); k.laatSpreken(A.fig.naai, ['naaiE2']); }
    else if (deel === 'mutstafel') { k.geluid('pling'); vonk(TAFEL, .8, 8); k.laatSpreken(A.fig.naai, ['naaiE', 'naaiE2']); }
    else if (deel === 'mutslat') { k.geluid('pling'); k.laatSpreken(A.fig.meet, ['meetE', 'meetE2']); }
    else if (deel === 'mutsschoen') { k.geluid('pling'); setTimeout(() => k.geluid('pling'), 260); vonk(SCHOEN, .6, 10); /* de belletjes rinkelen zelf, daar hoort geen tekst bij */ }
    else if (deel === 'mutsbord') { k.geluid('plop'); const o = opWacht(Q1); if (o) A.tik[`kind${o.i}`] = t; zegt(['straks', 'beurtK'], plek(Q1, 1)); }
    else if (/^mutskind\d$/.test(deel)) { const i = +deel.at(-1), o = kinderen[i]; A.tik[`kind${i}`] = t; k.geluid('pling'); k.regenVonken(new V3(o.x, Y1 + 1.3, o.z), rustig ? 4 : 10, GOUD_, 2); zegt(o.u < 5 || o.u > 50 ? ['straks', 'beurtK'] : ['elfK', 'mutsK'], new V3(o.x, 1, o.z)); }
    else return false; return true;
  }
  const regie = () => { A.klok = 8.2 + SLAG * floor(A.klok / SLAG); }; // in de show krijgt een elfje net zijn belletje
  return { A, ELF, kind, ouder, beurt, klaar, tik, regie, kinderen, fase };
}
