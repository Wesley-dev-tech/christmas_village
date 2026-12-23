// Het station: gebouw, perron en rijtuigen, de dienstregeling van de trein, en de reizigers die in- en uitstappen.
// Alles op het perron staat in twee maten: s = meter vooruit langs het spoor vanaf het midden van het perron, q = meter weg van het spoor (en van het dorp)
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, hypot = Math.hypot, PI = Math.PI;
export const PERRON = .5, VLOER = .8, RAND = 1.12, GEVEL = 5.8, HALF = 9.6, HELLING = 2.2, OVERWEG = 13.1, DEUREN = [2.625, -2.625]; // hoogte van het perron en van de wagenvloer, rand, voorgevel, halve lengte, hellingen en overweg
const HOUT = '#6b4630', GROEN = '#2f5a46', CREME = '#f3e6d2', ROOD = '#b3202f', GOUD = '#e8b54a', STEEN = '#8f8995', IJZER = '#2c3a3a';

// Reizigersrijtuig met open ramen: binnen een bank langs de dorpskant, aan de perronkant staanplaatsen achter de ramen
export function rijtuig(b, laatste) {
  const L = 4.7, z = .83; b.doos(4.9, .2, 1.4, 0, .52, 0, '#2a2a34'); b.doos(L, .1, 1.62, 0, VLOER - .1, 0, '#8a5a38');
  for (const x of [-1.95, 1.95]) for (const s of [-1, 1]) b.doos(.7, .3, .1, x, .38, s * .64, '#2a2a34');
  const pand = (x, w, s) => { b.doos(w, .82, .07, x, VLOER - .04, s * z, ROOD); b.doos(w, .2, .075, x, VLOER + .5, s * z, CREME); for (const y of [VLOER + .47, VLOER + .7]) b.doos(w, .025, .082, x, y, s * z, GOUD); b.doos(w + .02, .05, .12, x, VLOER + .78, s * z, GOUD); };
  pand(0, L, -1); for (const s of [-1, 1]) pand(s * 1.45, 1.8, 1);
  for (const s of [-1, 1]) { // stijlen, bovenlijst en kopwanden
    for (const x of s > 0 ? [-2.3, -1.45, -.59, .59, 1.45, 2.3] : [-2.3, -1.38, -.46, .46, 1.38, 2.3]) b.doos(.09, 1.1, .08, x, VLOER + .8, s * z, CREME);
    b.doos(L, .24, .09, 0, 2.66, s * z, ROOD); b.doos(L, .03, .1, 0, 2.67, s * z, GOUD);
    b.doos(.07, .85, 1.66, s * 2.32, VLOER - .04, 0, ROOD); b.doos(.075, .2, 1.67, s * 2.32, VLOER + .5, 0, CREME); b.doos(.07, .3, 1.66, s * 2.32, 2.6, 0, ROOD); for (const y of [-.36, .36]) b.doos(.07, 1.05, .1, s * 2.32, 1.6, y, CREME);
    b.cil(.11, .11, .14, s * 2.52, .66, s * .45, '#8d93a3', 10, { rz: PI / 2 }); b.cil(.11, .11, .14, s * 2.52, .66, -s * .45, '#8d93a3', 10, { rz: PI / 2 });
  }
  b.doos(5, .1, 1.98, 0, 2.88, 0, '#4a3540'); b.sneeuw(4.96, .26, 1.92, 0, 2.94, 0); b.sneeuw(4.7, .2, 1.2, 0, 3.08, 0);
  b.doos(4.6, .02, 1.6, 0, 2.855, 0, '#6e4522', {}, 'licht'); b.doos(4.55, .74, .02, 0, VLOER + .02, -z + .045, '#7a4c26', {}, 'licht'); for (const s of [-1, 1]) b.doos(.02, .74, 1.55, s * 2.27, VLOER + .02, 0, '#5f3a1d', {}, 'licht'); // warm licht binnen, zodat de reizigers ook 's nachts te zien zijn
  b.doos(4.3, .03, .34, 0, 2.84, 0, '#c98a45', {}, 'licht'); for (const x of [-1.5, 0, 1.5]) b.bol(.075, x, 2.76, 0, '#ffd48c', {}, 'licht'); // lampen aan het plafond
  for (const s of [-1, 1]) { b.doos(1.62, .07, .42, s * 1.42, VLOER + .38, -.56, '#a9713f'); b.doos(1.62, .4, .06, s * 1.42, VLOER + .45, -.75, '#a9713f'); for (const x of [.7, 2.1]) b.doos(.07, .38, .36, s * x, VLOER, -.56, '#5b3a26'); }
  b.doos(1.3, .06, .22, 0, .56, z + .1, '#6b4630'); for (const x of [-.6, .6]) b.cil(.018, .018, 1.05, x, VLOER + .15, z + .07, GOUD, 6); // treeplank en handgrepen
  for (let i = 0; i < 15; i++) b.bol(.045, -2.24 + i * .32, 2.6 - abs(sin(i / 14 * PI * 4)) * .07, z + .08, ['#ff5a4a', '#ffd25a', '#4fe07f', '#5aa8ff', '#ffb0e0'][i % 5], {}, 'licht');
  if (laatste) for (const q of [-1, 1]) { b.cil(.1, .1, .08, -2.4, 1.5, q * .62, '#2a2a34', 10, { rz: PI / 2 }); b.cil(.075, .075, .05, -2.46, 1.515, q * .62, '#ff3a2a', 10, { rz: PI / 2 }, 'licht'); } // sluitlichten
}

export function bouwStation(k) {
  const { THREE, Bouw, scene, dorp: b, SPOOR, A, trein, dak, raam, schouw, slinger, groen, strik, zetLamp, kogel, stok, ton, plat, sterVorm, gloedPlekken, raakvlak, hoogte, meng, glad, klem, popMat, WIT, DENGROEN, BONT, rustig } = k, S = { A };
  const hoekS = s => A + s / SPOOR, plek = (s, q, y = 0) => new THREE.Vector3(sin(hoekS(s)) * (SPOOR + q), y, cos(hoekS(s)) * (SPOOR + q)), naarSQ = (x, z) => { const a = Math.atan2(x, z) - A; return [Math.atan2(sin(a), cos(a)) * SPOOR, hypot(x, z) - SPOOR]; };
  Object.assign(S, { plek, naarSQ, hoekS }); const op = (s, q, y, fn, ry = 0) => { const p = plek(s, q, y); b.met(p.x, p.y, p.z, hoekS(s) + ry, fn); }; // x = vooruit, z = weg van het spoor
  // Blok dat de bocht van het spoor volgt; top(s, q) geeft de hoogte van het bovenvlak
  const boog = (s0, s1, q0, q1, y0, y1, kleur, laag = 'vast') => { const n = Math.max(1, Math.round((s1 - s0) / .9)), top = typeof y1 === 'function' ? y1 : () => y1, g = new THREE.BoxGeometry(s1 - s0, 1, q1 - q0, n, 1, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getX(i) + (s0 + s1) / 2, q = p.getZ(i) + (q0 + q1) / 2, v = plek(s, q, p.getY(i) > 0 ? top(s, q) : y0); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const m = b.m; b.m = new THREE.Matrix4(); b.geo(g, kleur, 0, 0, 0, {}, laag); b.m = m; };

  // ---- perron met rand, veiligheidslijn, tegels en hellingen
  const H1 = HALF, H2 = HALF + HELLING, af = s => PERRON * (1 - klem((abs(s) - H1) / HELLING, 0, 1)); S.af = af;
  boog(-H1, H1, RAND, GEVEL + .2, -.1, PERRON - .02, '#7d7684'); boog(-H1, H1, RAND + .02, GEVEL + .1, PERRON - .02, PERRON, '#a49daa'); boog(-H1, H1, RAND - .05, RAND + .3, PERRON - .13, PERRON + .012, '#c9c2c8');
  for (const t of [-1, 1]) { const [a, c] = t > 0 ? [H1, H2] : [-H2, -H1]; boog(a, c, RAND + .5, 4.6, -.1, s => af(s) + .005, '#a49daa'); boog(a, c, RAND + .42, RAND + .52, -.1, s => af(s) + .06, '#c9c2c8'); boog(a, c, 4.6, 4.72, -.1, s => af(s) + .06, '#c9c2c8'); }
  boog(-H1 + .1, H1 - .1, RAND + .42, RAND + .53, PERRON, PERRON + .014, '#fbfaf6');
  for (let i = 0; i < 21; i++) { const s = -H1 + .45 + i * .915; op(s, 3.6, PERRON, () => b.doos(.025, .006, 3.9, 0, 0, 0, '#8b8492')); } for (const q of [2.35, 3.2, 4.05, 4.9]) boog(-H1, H1, q, q + .025, PERRON, PERRON + .006, '#8b8492');
  // sneeuw: weggeveegd tegen de achterkant en op de hoeken
  for (const [s, q, w, h, d] of [[-7.4, 5.9, 2.4, .5, .75], [-9.0, 5.6, 1.4, .34, .7], [7.6, 5.95, 2.6, .46, .8], [9.1, 5.5, 1.3, .3, .7], [-5.7, 6.3, .9, .7, .9], [5.7, 6.4, .9, .6, .9], [-11.2, 5.3, 1.2, .3, .7], [11.3, 5.35, 1.3, .34, .7]]) op(s, q, abs(s) > H1 ? 0 : PERRON - .06, () => b.geo(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, PI / 2), WIT, 0, 0, 0, { schaal: [w * .62, h, d] }));
  for (const [s, q, r] of [[-6.6, 4.4, .55], [-8.4, 2.3, .35], [6.4, 4.6, .4], [8.9, 3.4, .5], [-3.3, 2.6, .25], [4.9, 2.4, .28]]) op(s, q, PERRON - .02, () => b.geo(new THREE.SphereGeometry(1, 12, 5, 0, TAU, 0, PI / 2), WIT, 0, 0, 0, { schaal: [r * 1.5, .035, r], ry: s }));
  boog(-H1, -4.9, GEVEL + .15, GEVEL + .5, -.1, PERRON + .05, WIT); boog(4.9, H1, GEVEL + .15, GEVEL + .5, -.1, PERRON + .05, WIT);

  // ---- het gebouw. In dit assenstelsel wijst x naar het spoor en z vooruit
  const W = 4.6, D = 9.4, h = 4.1, g = 2.5, muur = '#a8503e', lei = '#4d4450', kap = CREME, m0 = plek(0, GEVEL + W / 2);
  b.met(m0.x, 0, m0.z, A + PI / 2, () => {
    for (const s of [-1, 1]) { b.doos(W, h, 2.1, 0, 0, s * 3.65, muur, { voet: .78 }); b.doos(.25, h, 1.65, 2.175, 0, s * 1.775, muur, { voet: .78 }); b.doos(W + .14, .78, 2.18, 0, 0, s * 3.65, '#7d7684'); b.doos(.3, .78, 1.6, 2.2, 0, s * 1.79, '#7d7684'); b.doos(W + .16, .1, 2.2, 0, .76, s * 3.65, WIT); }
    b.doos(1.6, h, 5.2, -1.5, 0, 0, muur, { voet: .78 }); b.doos(1.68, .78, 5.2, -1.54, 0, 0, '#7d7684'); b.doos(.25, 1.15, 1.9, 2.175, 2.95, 0, muur); b.doos(W + .1, .16, 9.5, 0, 3.5, 0, kap); b.doos(W, .5, 5.3, 0, 3.6, 0, muur);
    // de hal: warm verlicht, met een loket en een krant aan de muur
    b.doos(3, PERRON, 5.2, .6, 0, 0, '#9a8f8a'); b.doos(.04, 3, 5.2, -.68, PERRON, 0, '#a8703a', {}, 'licht'); for (const s of [-1, 1]) b.doos(2.8, 3, .04, .65, PERRON, s * 2.58, '#7d5029', {}, 'licht'); b.doos(2.8, .06, 5.2, .65, 3.42, 0, '#6b4424', {}, 'licht');
    b.doos(.5, 1, 2.2, -.4, PERRON, 0, HOUT); b.doos(.62, .07, 2.4, -.38, PERRON + 1, 0, '#8a5a38'); b.doos(.03, .8, 1.5, -.63, PERRON + 1.25, 0, '#ffdca0', {}, 'licht'); for (const z of [-.75, -.25, .25, .75]) b.doos(.04, .8, .04, -.6, PERRON + 1.25, z, GOUD); kogel(b, .13, .7, 3.1, 0, '#ffe2a8', 'licht'); stok(b, [.7, 3.42, 0], [.7, 3.2, 0], .015, '#2b2a30');
    // deuromlijsting met krans
    for (const s of [-1, 1]) b.doos(.14, 2.5, .16, 2.3, PERRON, s * 1.02, kap); b.doos(.16, .18, 2.24, 2.31, 2.95, 0, kap);
    // dak tussen de trapgevels
    dak(b, W, D - .9, h, g, lei, .45, 0); const n = 4, gg = g + .7, st = (W / 2 + .1) / (n + .45), P = [[-W / 2 - .1, 0]]; for (let i = 0; i < n; i++) P.push([-W / 2 - .1 + st * i, h + gg / n * i + .35], [-W / 2 - .1 + st * (i + 1), h + gg / n * i + .35]); P.push([-st * .45, h + gg + .35]); P.push(...P.map(([x, y]) => [-x, y]).reverse());
    for (const s of [1, -1]) {
      b.vorm(P, .5, muur, s > 0 ? D / 2 - .45 : -D / 2 - .05); for (let i = 0; i < n; i++) for (const t of [1, -1]) { const x = t * (W / 2 + .1 - st * (i + .5)), y = h + gg / n * i + .33; b.sneeuw(st + .1, .24, .66, x, y, s * (D / 2 - .2)); zetLamp(b, x, y - .12, s * (D / 2 + .12), i % 2 ? '#ffe2b0' : '#ffd08a'); } b.sneeuw(st * .9 + .16, .28, .66, 0, h + gg + .33, s * (D / 2 - .2));
      b.met(0, 0, 0, s > 0 ? 0 : PI, () => { const z = D / 2 + .05; for (const y of [2.92, h + .1]) b.doos(W + .24, .14, .1, 0, y, z, kap); b.doos(W + .26, .78, .12, 0, 0, z, '#7d7684'); [-1, 1].forEach(t => raam(b, t * W * .25, 1.35, z, 1, 1.35)); groen(b, [-1.75, 1.32, z + .12], [-.55, 1.32, z + .12], 8, .05); groen(b, [.55, 1.32, z + .12], [1.75, 1.32, z + .12], 8, .05); b.geo(new THREE.CylinderGeometry(.74, .74, .1, 28), '#3d2417', 0, 5.12, z + .02, { rx: PI / 2 }); b.geo(new THREE.TorusGeometry(.72, .055, 8, 30), GOUD, 0, 5.12, z + .08); });
    }
    // dwarskap boven de ingang, met klok en naambord; de achterkant krijgt een raam
    b.met(0, 0, 0, PI / 2, () => {
      b.vorm([[-1.5, 3.7], [1.5, 3.7], [1.5, 5.25], [0, 6.62], [-1.5, 5.25]], 2.9, muur, .05); b.met(0, 0, 1.5, 0, () => dak(b, 3, 2.9, 5.25, 1.37, lei, .3, .14)); b.doos(3.1, .12, .1, 0, 5.2, 2.96, kap);
      b.geo(new THREE.CylinderGeometry(.56, .56, .1, 24), '#3d2417', 0, 5.65, 2.96, { rx: PI / 2 }); b.geo(new THREE.TorusGeometry(.545, .045, 8, 26), GOUD, 0, 5.65, 3.02);
      for (const s of [-1, 1]) slinger(b, [s * 1.72, 5.1, 3.12], [0, 6.75, 3.12], 8, ['#ffdf9e', '#ffc873']); strik(b, 0, 6.35, 3.1, 1.5);
      const z = W / 2 + .03; for (const s of [-1, 1]) { raam(b, s * 1.78, 1.45, z, .85, 1.35); raam(b, s * 3.68, 1.45, z, 1.15, 1.35); }
    });
    b.met(0, 0, 0, -PI / 2, () => { for (const x of [-3.5, -1.2, 1.2, 3.5]) raam(b, x, 1.45, W / 2 + .03, 1, 1.35); });
    schouw(b, -.9, h + g * .55, -2.9, 2.4); schouw(b, -.9, h + g * .55, 2.9, 2.1);
    // ---- luifel op ijzeren palen, met lichtjes en dennengroen
    const y0 = 3.42, y1 = 3.1, R = 5.45, ho = Math.atan2(y0 - y1, R - 2.3), Lk = hypot(R - 2.3, y0 - y1); b.geo(new THREE.BoxGeometry(Lk, .09, 11), '#6f8f7d', (2.3 + R) / 2, (y0 + y1) / 2, 0, { rz: -ho }); b.geo(new THREE.BoxGeometry(Lk, .02, 10.9), '#e9dcc6', (2.3 + R) / 2, (y0 + y1) / 2 - .06, 0, { rz: -ho }); b.sneeuw(Lk - .1, .2, 10.9, (2.3 + R) / 2, (y0 + y1) / 2 + .03, 0, { rz: -ho });
    b.doos(.06, .2, 11.04, R, y1 - .16, 0, ROOD); for (let i = 0; i < 32; i++) { const z = -5.35 + i * .345; b.geo(new THREE.CircleGeometry(.17, 6, PI, PI), i % 2 ? CREME : ROOD, R + .035, y1 - .155, z, { ry: PI / 2, schaal: [1, .6, 1] }); b.geo(new THREE.CircleGeometry(.17, 6, PI, PI), i % 2 ? CREME : ROOD, R - .035, y1 - .155, z, { ry: -PI / 2, schaal: [1, .6, 1] }); }
    slinger(b, [R + .06, y1 - .02, -5.45], [R + .06, y1 - .02, 5.45], 30, ['#ffdf9e', '#ffc873']);
    for (const z of [-5.1, -2.15, 2.15, 5.1]) { const x = 4.8; b.cil(.13, .17, .22, x, PERRON, z, GROEN, 10); b.cil(.06, .075, 2.4, x, PERRON + .2, z, GROEN, 10); b.cil(.13, .07, .14, x, 2.98, z, GROEN, 10); b.cil(.078, .078, .07, x, PERRON + 1.55, z, GOUD, 10); for (const t of [-1, 1]) b.geo(new THREE.TorusGeometry(.42, .028, 5, 8, PI / 2), GROEN, x, 2.68, z + t * .42, { ry: t > 0 ? PI / 2 : -PI / 2, rz: 0 }); for (let i = 0; i < 9; i++) { const u = i / 8, a = i * 1.9; b.geo(new THREE.ConeGeometry(.06, .17, 5), i % 2 ? DENGROEN : '#2a6d49', x + cos(a) * .09, PERRON + .55 + u * 1.75, z + sin(a) * .09, { rx: sin(a) * 1.1, rz: -cos(a) * 1.1 }); if (i % 3 === 1) kogel(b, .035, x + cos(a + 1) * .13, PERRON + .55 + u * 1.75, z + sin(a + 1) * .13, '#d8263a'); } }
    for (let i = 0; i < 6; i++) groen(b, [R - .06, y1 - .2, -5.4 + i * 1.8], [R - .06, y1 - .2, -3.6 + i * 1.8], 11, .09, .95); for (let i = 0; i < 5; i++) b.met(R - .02, y1 - .2, -3.6 + i * 1.8, PI / 2, () => strik(b, 0, 0, .06, 1));
    for (const z of [-3.6, 0, 3.6]) { stok(b, [3.9, 3.2, z], [3.9, 2.95, z], .012, '#2b2a30'); b.cil(.04, .16, .13, 3.9, 2.84, z, GROEN, 10); kogel(b, .07, 3.9, 2.83, z, '#ffe2a8', 'licht'); zetLamp(b, 3.9, 2.8, z, '#ffcf8a'); }
    for (const z of [-3.6, 3.6]) { // banken tegen de gevel
      for (let i = 0; i < 3; i++) b.doos(.12, .045, 1.8, 2.66 + i * .15, PERRON + .42, z, ['#a9713f', '#9a6436', '#b07a46'][i]); for (let i = 0; i < 3; i++) b.doos(.04, .1, 1.8, 2.54 - i * .02, PERRON + .55 + i * .14, z, ['#a9713f', '#9a6436', '#b07a46'][i], { rz: .1 }); for (const t of [-.75, .75]) { b.doos(.4, .42, .05, 2.76, PERRON, z + t, IJZER); b.doos(.05, .95, .05, 2.52, PERRON, z + t, IJZER); }
    }
    b.met(2.36, 2.45, 1.32, 0, () => { b.doos(.3, .035, .05, .12, 0, 0, IJZER); b.geo(new THREE.LatheGeometry([[.0, .0], [.045, -.01], [.06, -.08], [.085, -.14], [.115, -.17]].map(([r, y]) => new THREE.Vector2(r, y)), 14), GOUD, .22, -.01, 0); kogel(b, .025, .22, -.17, 0, '#8a6a2a'); b.cil(.005, .005, .3, .22, -.46, 0, '#d8b27a', 5); }); // bel naast de deur
    for (const s of [-1, 1]) b.met(2.42, 2.3, s * 1.78, PI / 2, () => { b.geo(new THREE.TorusGeometry(.24, .085, 7, 18), DENGROEN, 0, .85, .02); for (let i = 0; i < 7; i++) kogel(b, .035, sin(i * .9) * .24, .85 + cos(i * .9) * .24, .1, i % 2 ? '#d8263a' : GOUD); });
    // hangborden dwars op het perron
    for (const z of [-5.32, 5.32]) { b.doos(2.56, .68, .07, 4.0, 2.42, z, '#3d2417'); for (const x of [3.05, 4.95]) stok(b, [x, 3.08, z], [x, 3.3 - (x - 2.3) * .1 + .06, z], .016, IJZER); }
    b.doos(.05, 1.06, 1.06, 2.32, 1.5, 2.72, '#3d2417'); // dienstregeling
    gloedPlekken.push([b.punt(4.1, 0, -3.6), 3.2, -1, PERRON], [b.punt(4.1, 0, 0), 3.6, -1, PERRON], [b.punt(4.1, 0, 3.6), 3.2, -1, PERRON], [b.punt(-4, 0, 0), 3.4, -1]);
  });
  for (const s of [-1, 1]) for (const q of [5.3]) op(s * 9.1, q, PERRON, () => { // lantaarns op het perron
    b.cil(.14, .2, .36, 0, 0, 0, IJZER, 8); b.cil(.05, .07, 2.5, 0, .3, 0, IJZER, 6); b.cil(.26, .14, .1, 0, 2.75, 0, IJZER, 6); b.cil(.2, .13, .44, 0, 2.84, 0, '#ffd48c', 6, {}, 'licht'); b.cil(.04, .3, .23, 0, 3.28, 0, IJZER, 6); b.sneeuw(.46, .18, .46, 0, 3.4, 0); b.geo(new THREE.TorusGeometry(.18, .06, 6, 12), DENGROEN, 0, 2.15, -.1); b.bol(.05, 0, 2, -.17, '#e03040'); gloedPlekken.push([b.punt(0, 0, 0), 3.6, -1, PERRON]); zetLamp(b, 0, 3.05, 0, '#ffcf8a');
  });
  // ---- kerstboom, bagagekar, pakjes en een ton
  op(6.7, 4.75, PERRON, () => { ton(b, 0, 0, .34, .42); for (let i = 0; i < 4; i++) { b.geo(new THREE.ConeGeometry(.78 - i * .16, .85, 10), ['#1e5a3c', '#266646', '#2c7350', '#32805a'][i], 0, .82 + i * .47, 0, { ry: i }); b.geo(new THREE.ConeGeometry(.53 - i * .11, .52, 10), WIT, 0, 1.03 + i * .47, 0, { ry: i + .4 }); } for (let i = 0; i < 34; i++) { const t = i / 34, a = i * 2.4, r = .74 * (1 - t) + .06; (i % 3 ? zetLamp(b, sin(a) * r, .6 + t * 1.85, cos(a) * r, BONT[i % 5]) : kogel(b, .06, sin(a) * r, .55 + t * 1.8, cos(a) * r, ['#d8263a', GOUD, '#3f8fdc'][i % 9 / 3 | 0])); } plat(b, sterVorm(.18, .08), .05, '#ffd27a', 0, 2.78, 0, { ry: PI / 2 }, 'licht'); });
  const koffer = (x, y, z, w, hh, d, kl, ry = 0) => b.met(x, y, z, ry, () => { b.doos(w, hh, d, 0, 0, 0, kl); for (const t of [-.3, .3]) b.doos(.035, hh + .01, d + .012, t * w, 0, 0, '#4a2d1c'); b.geo(new THREE.TorusGeometry(.055, .012, 5, 8, PI), '#4a2d1c', 0, hh, 0); });
  op(-7.15, 5.0, PERRON, () => { // bagagekar met koffers
    b.doos(1.7, .07, .8, 0, .36, 0, '#8a5a38'); for (const x of [-.55, .55]) for (const z of [-.42, .42]) { b.geo(new THREE.TorusGeometry(.19, .035, 6, 16), IJZER, x, .22, z); b.cil(.05, .05, .07, x, .185, z, GOUD, 8, { rx: PI / 2 }); for (let i = 0; i < 3; i++) b.geo(new THREE.BoxGeometry(.36, .025, .025), IJZER, x, .22, z, { rz: i * PI / 3 }); } for (const z of [-.36, .36]) b.doos(.05, .95, .05, .84, .4, z, '#6b4630'); b.doos(.05, .05, .78, .84, 1.3, 0, '#6b4630');
    koffer(.45, .43, 0, .62, .42, .3, '#7c4a2a', .1); koffer(-.18, .43, .1, .55, .36, .26, '#2f5a6e', -.15); koffer(.36, .86, .02, .5, .26, .3, '#8f3440', .05); b.met(-.55, .43, -.05, .3, () => { b.doos(.4, .34, .4, 0, 0, 0, '#2f7d57'); b.doos(.41, .35, .08, 0, 0, 0, '#fbe7b2'); b.doos(.08, .35, .41, 0, 0, 0, '#fbe7b2'); }); b.met(-.16, .8, .08, .2, () => { b.doos(.3, .26, .3, 0, 0, 0, '#d8263a'); b.doos(.31, .27, .06, 0, 0, 0, '#fff3dc'); b.doos(.06, .27, .31, 0, 0, 0, '#fff3dc'); });
  });
  op(5.55, 5.35, PERRON, () => { b.met(0, 0, 0, .2, () => { b.doos(.46, .4, .46, 0, 0, 0, '#3f77ad'); b.doos(.47, .41, .09, 0, 0, 0, '#fbe7b2'); b.doos(.09, .41, .47, 0, 0, 0, '#fbe7b2'); }); b.met(.02, .41, 0, -.2, () => { b.doos(.32, .28, .32, 0, 0, 0, '#c22b3c'); b.doos(.33, .29, .07, 0, 0, 0, '#fff3dc'); b.doos(.07, .29, .33, 0, 0, 0, '#fff3dc'); }); });
  // ---- sein aan het einde van het perron, hekje achteraan en de overweg naar het dorp
  op(11.1, 1.75, 0, () => { b.cil(.14, .18, .5, 0, 0, 0, IJZER, 8); b.cil(.05, .06, 2.9, 0, .4, 0, '#e9e4dc', 8); b.doos(.12, .7, .3, -.02, 2.62, 0, '#1d1d24'); b.cil(.02, .08, .16, 0, 3.32, 0, IJZER, 8); b.sneeuw(.3, .1, .36, 0, 3.34, 0); });
  for (const t of [-1, 1]) for (let i = 0; i < 5; i++) { const s = t * (5.6 + i * 1.02), q = GEVEL + .12; op(s, q, PERRON - .05, () => { b.doos(.09, .95, .09, 0, 0, 0, GROEN); b.sneeuw(.16, .09, .16, 0, .95, 0); if (i < 4) for (const y of [.3, .7]) b.doos(1.02, .07, .05, t * .51, y, 0, GROEN); }); }
  for (const q of [-1.35, -.95, -.35, 0, .35, .95, 1.35]) boog(OVERWEG - 1, OVERWEG + 1, q - .16, q + .16, 0, .17, q % .7 ? '#8a5f44' : '#7b5238');
  for (const [s, q, t] of [[OVERWEG - 1.35, 1.95, 1], [OVERWEG + 1.35, -1.95, -1]]) op(s, q, 0, () => { b.cil(.07, .09, 2.5, 0, 0, 0, '#f6ece0', 8); for (const r of [.8, -.8]) b.doos(.06, .16, 1.2, 0, 2.2, 0, r > 0 ? ROOD : '#f6ece0', { rx: r }); b.sneeuw(.2, .1, .2, 0, 2.5, 0); });
  raakvlak('station', D, 7, W, m0.x, 0, m0.z, A, { r: 2.7 }); { const p = plek(0, 3.4); raakvlak('station', HALF * 2, PERRON, 4.6, p.x, 0, p.z, A); }

  // ---- losse delen: borden met klok, wielen en stangen, deuren en het sein
  { const c = document.createElement('canvas'); c.width = c.height = 1024; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const G = c.getContext('2d'); let oud = '';
    const bord = (x, y, w, hh, tekst, m) => { G.fillStyle = '#5a1420'; G.fillRect(x, y, w, hh); for (let q = 0; q < 5; q++) { G.fillStyle = q % 2 ? '#ffffff0a' : '#0000001c'; G.fillRect(x, y + q * hh / 5, w, hh / 5); } G.strokeStyle = GOUD; G.lineWidth = hh * .04; G.strokeRect(x + hh * .07, y + hh * .07, w - hh * .14, hh * .86); G.lineWidth = hh * .014; G.strokeRect(x + hh * .14, y + hh * .14, w - hh * .28, hh * .72); do { G.font = `600 ${m}px "Grenze Gotisch","Alegreya Sans",serif`; m -= 3; } while (G.measureText(tekst).width > w - hh * .5); G.fillStyle = '#ffedc4'; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText(tekst, x + w / 2, y + hh * .53); };
    const teken = () => { bord(0, 0, 1024, 256, 'Kerstdorp', 210); // vertrekbord
      G.fillStyle = '#f7efdd'; G.fillRect(512, 256, 512, 512); G.strokeStyle = '#6b4630'; G.lineWidth = 14; G.strokeRect(522, 266, 492, 492); G.fillStyle = '#8b1e2d'; G.fillRect(540, 284, 456, 92); G.fillStyle = '#fff3dc'; G.textAlign = 'center'; G.textBaseline = 'middle'; G.font = '700 62px "Alegreya Sans",Arial,sans-serif'; G.fillText('Vertrek', 768, 332); G.textAlign = 'left'; G.fillStyle = '#3a2a35'; ['Noordpool', 'Speelgoedstad', 'Rendierdal', 'Sterrenberg'].forEach((n, i) => { G.font = '700 44px "Alegreya Sans",Arial,sans-serif'; G.fillText(n, 560, 430 + i * 84); G.fillStyle = '#c9b89a'; G.fillRect(560, 462 + i * 84, 416, 3); G.fillStyle = '#3a2a35'; }); };
    S.klok = () => { const n = new Date(), m = n.getMinutes(), u = n.getHours() % 12 + m / 60, nu = `${n.getHours()}.${m}`; if (nu === oud) return; oud = nu; const X = 256, Y = 512, R = 250; G.fillStyle = '#fbf4e2'; G.fillRect(0, 256, 512, 512); G.fillStyle = '#2f2430'; for (let i = 0; i < 60; i++) { G.save(); G.translate(X, Y); G.rotate(i * PI / 30); i % 5 ? G.fillRect(-2, -R + 14, 4, 14) : G.fillRect(-6, -R + 14, 12, i % 15 ? 34 : 46); G.restore(); } for (const [a, l, w] of [[u / 12 * TAU, 138, 20], [m / 60 * TAU, 200, 13]]) { G.save(); G.translate(X, Y); G.rotate(a); G.beginPath(); G.roundRect(-w / 2, -l, w, l + 34, w / 2); G.fill(); G.restore(); } G.fillStyle = '#b3202f'; G.beginPath(); G.arc(X, Y, 17, 0, TAU); G.fill(); t.needsUpdate = true; };
    teken(); S.klok(); document.fonts?.load('600 120px "Grenze Gotisch"').then(() => { teken(); t.needsUpdate = true; }).catch(() => {});
    const vlak = (w, hh, [u0, v0, u1, v1], rond) => { const q = rond ? new THREE.CircleGeometry(w, 30) : new THREE.PlaneGeometry(w, hh), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, meng(u0, u1, uv.getX(i)), 1 - meng(v1, v0, uv.getY(i))); return q.toNonIndexed(); }, NAAM = [0, 0, 1, .25], KLOK = [0, .25, .5, .75], LIJST = [.5, .25, 1, .75], M = new THREE.Matrix4().makeRotationY(A + PI / 2).setPosition(m0.x, 0, m0.z), D_ = [];
    const zet = (q, x, y, z, ry) => { q.rotateY(ry); q.translate(x, y, z); q.applyMatrix4(M); D_.push(q); };
    for (const z of [-5.32, 5.32]) for (const s of [-1, 1]) zet(vlak(2.44, .61, NAAM), 4.0, 2.76, z + s * .04, s > 0 ? 0 : PI);
    for (const s of [-1, 1]) { zet(vlak(3, .75, NAAM), 0, 3.52, s * (D / 2 + .14), s > 0 ? 0 : PI); zet(vlak(.68, 0, KLOK, true), 0, 5.12, s * (D / 2 + .125), s > 0 ? 0 : PI); }
    zet(vlak(2.2, .55, NAAM), 2.99, 4.62, 0, PI / 2); zet(vlak(.51, 0, KLOK, true), 3.04, 5.65, 0, PI / 2); zet(vlak(.96, .96, LIJST), 2.36, 2.03, 2.72, PI / 2);
    const mm = new THREE.Mesh(k.mergeGeometries(D_), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .38, roughness: .7 })); scene.add(mm); S.borden = mm;
  }
  const inst = (geoB, n, mat, kleur) => { const m = new THREE.InstancedMesh(k.mergeGeometries(geoB.vast), mat, n), c = new THREE.Color(); if (kleur) for (let i = 0; i < n; i++) m.setColorAt(i, c.set(kleur(i))); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m; };
  { const w = new Bouw(); for (const s of [-1, 1]) { w.geo(new THREE.CylinderGeometry(1, 1, .1, 22, 1, true), '#23232b', 0, 0, s * .72, { rx: PI / 2 }); w.geo(new THREE.TorusGeometry(.9, .13, 6, 22), '#33333d', 0, 0, s * .74, { schaal: [1, 1, .5] }); w.geo(new THREE.CircleGeometry(.95, 20), '#17171d', 0, 0, s * .7, { ry: s > 0 ? 0 : PI }); for (let i = 0; i < 4; i++) w.geo(new THREE.BoxGeometry(1.8, .13, .05), '#c23340', 0, 0, s * .745, { rz: i * PI / 4 }); w.geo(new THREE.CylinderGeometry(.24, .24, .14, 10), GOUD, 0, 0, s * .76, { rx: PI / 2 }); } S.wielen = inst(w, trein.wielen.length, popMat); }
  { const w = new Bouw(); w.geo(new THREE.BoxGeometry(1, .09, .05), '#c9ced6'); w.geo(new THREE.CylinderGeometry(.075, .075, .08, 8), '#8d93a3', -.5, 0, 0, { rx: PI / 2 }); w.geo(new THREE.CylinderGeometry(.075, .075, .08, 8), '#8d93a3', .5, 0, 0, { rx: PI / 2 }); S.stangen = inst(w, 4, popMat); }
  { const w = new Bouw(), z = .03; w.doos(1.12, .95, .055, 0, 0, 0, '#fff'); w.doos(1.12, .12, .055, 0, 1.78, 0, '#fff'); for (const s of [-1, 1]) w.doos(.1, .95, .055, s * .51, .9, 0, '#fff'); w.doos(.92, .025, .06, 0, 1.32, 0, '#fff'); for (const s of [-1, 1]) { w.doos(.84, .6, .012, 0, .16, s * z, '#e6d8c0'); w.doos(.76, .52, .014, 0, .2, s * z, '#fff'); w.bol(.035, -.42, .98, s * .05, GOUD); } S.deuren = inst(w, 4, popMat, i => i < 2 ? '#a51c2c' : '#2f6b4d'); }
  { const w = new Bouw(); w.geo(new THREE.CylinderGeometry(.085, .085, .04, 14), '#fff', 0, 0, 0, { rz: PI / 2 }); S.sein = inst(w, 4, new THREE.MeshBasicMaterial({ vertexColors: true }), () => '#fff'); S.sein.frustumCulled = true; const m = new THREE.Matrix4(), e = new THREE.Euler(0, hoekS(11.1), 0); let i = 0; for (const s of [-1, 1]) for (const y of [3.14, 2.86]) S.sein.setMatrixAt(i++, m.makeRotationFromEuler(e).setPosition(plek(11.1 - .02 + s * .07, 1.75, y))); }
  const kl = new THREE.Color(); S.zetSein = groenLicht => { for (let i = 0; i < 4; i++) S.sein.setColorAt(i, kl.set(i % 2 === 0 ? (groenLicht ? '#3a0d0d' : '#ff3322') : groenLicht ? '#39ff7a' : '#0c2f18')); S.sein.instanceColor.needsUpdate = true; }; S.zetSein(false);
  // Wielen rollen precies over de rails, de stangen draaien mee
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), v0 = new THREE.Vector3(), sch = new THREE.Vector3(); S.weg = 0; let vorig = null;
  S.zetWielen = () => {
    if (vorig !== null && abs(trein.hoek - vorig) < .2) S.weg += (trein.hoek - vorig) * SPOOR; vorig = trein.hoek; trein.wielen.forEach((w, i) => { const G = trein.delen[w.d].g; mA.compose(G.position, G.quaternion, sch.set(1, 1, 1)); mB.compose(v0.set(w.x, w.r + .2, 0), q0.setFromEuler(e0.set(0, 0, -S.weg / w.r)), sch.set(w.r, w.r, 1)); S.wielen.setMatrixAt(i, mA.multiply(mB)); }); S.wielen.instanceMatrix.needsUpdate = true;
    const G = trein.delen[0].g, R = .27, y = .7; for (const s of [0, 1]) { const a = -S.weg / .5 + s * PI / 2, z = (s ? 1 : -1) * .84, cx = cos(a) * R, cy = sin(a) * R, L = 1.75, kx = -.3 + cx + Math.sqrt(L * L - cy * cy); mA.compose(G.position, G.quaternion, sch.set(1, 1, 1)); S.stangen.setMatrixAt(s, mB.compose(v0.set(-.9 + cx, y + cy, z), q0.identity(), sch.set(1.2, 1, 1)).premultiply(mA)); S.stangen.setMatrixAt(2 + s, mB.compose(v0.set((-.3 + cx + kx) / 2, y + cy / 2, z + (s ? .06 : -.06)), q0.setFromEuler(e0.set(0, 0, Math.atan2(-cy, kx + .3 - cx))), sch.set(L, .8, 1)).premultiply(mA)); } S.stangen.instanceMatrix.needsUpdate = true;
  };
  S.deurStand = [0, 0, 0]; S.zetDeuren = () => { // 0 en 1 = wagens, 2 = de hal
    for (const i of [0, 1]) { const G = trein.delen[trein.delen.length - 2 + i].g; mA.compose(G.position, G.quaternion, sch.set(1, 1, 1)); S.deuren.setMatrixAt(i, mB.compose(v0.set(-1.1 * glad(0, 1, S.deurStand[i]), VLOER - .02, .9), q0.identity(), sch.set(1, .98, 1)).premultiply(mA)); }
    for (const t of [-1, 1]) { const a = glad(0, 1, S.deurStand[2]) * 1.62, w = .94, p = new THREE.Vector3(t * .95, PERRON + .01, GEVEL + .12); /* scharnier */ mA.makeRotationY(A).setPosition(plek(0, 0)); mB.compose(v0.set(p.x - t * cos(a) * w / 2, p.y, p.z + sin(a) * w / 2), q0.setFromEuler(e0.set(0, t * a + (t > 0 ? 0 : PI), 0)), sch.set(w / 1.12, 2.43 / 1.9, 1)).premultiply(mA); S.deuren.setMatrixAt(t > 0 ? 2 : 3, mB); } S.deuren.instanceMatrix.needsUpdate = true;
  }; S.zetDeuren(); S.zetWielen();
  return S;
}
