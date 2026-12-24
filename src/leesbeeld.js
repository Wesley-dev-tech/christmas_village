// Het beeldje dat bij een verhaaltje uit het boek van opa elf komt zweven: een tekeningetje van lichtpuntjes. Bij elke nieuwe zin schuiven de puntjes naar het volgende beeldje
const K = { g: '#ffd35c', w: '#fff6e2', b: '#b87a45', n: '#d99a5e', z: '#5b7dff', r: '#ff4a4f', o: '#ff9a3d', e: '#4fd07a', p: '#ff9fb4', t: '#7fc4ff', c: '#d98a4a', y: '#ffe07a', d: '#7a52d8' };
const T = {
  ster: ['.....g.....', '.....g.....', '....gyg....', '....gyg....', 'gggggwggggg', '.ggywwwygg.', '..ggwwwgg..', '..gywwwyg..', '.ggyg.gygg.', '.gg.....gg.'],
  rendier: ['b.b.......b.b', 'b.bb.....bb.b', 'bbb.......bbb', '..bb.....bb..', '...bnnnnnb...', '.nnnnnnnnnnn.', '..nnznnnznn..', '...nnnnnnn...', '....nwwwn....', '....wwbww....', '.....www.....'],
  sneeuwman: ['...ddddd...', '...ddddd...', '...rrrrr...', '.ddddddddd.', '...wwwww...', '..ww.w.ww..', '..wwwoowww.', '...wwwww...', '..rrrrrrr..', '.wwwwrwwww.', '.wwww.wwww.', '.wwwwwwwww.', '..wwwwwww..'],
  hoed: ['...ddddd...', '...ddddd...', '...ddddd...', '...ddddd...', '...rrrrr...', '...ddddd...', 'ddddddddddd'],
  vogel: ['...tt......', '..tttt.....', '.ot.tt....t', '..ttttt..tt', '..ttrrttttt', '..trrrrttt.', '...rrrrtt..', '....rrr....', '....o.o....', '..bbbbbbb..', '...bbbbb...'],
  konijn: ['..ww...ww..', '..wp...pw..', '..wp...pw..', '..ww...ww..', '..wwwwwww..', '.wwwwwwwww.', '.ww.www.ww.', '.wwwwpwwww.', '..wwwwwww..', '...wwwww...'],
  wortel: ['.......e.e.', '......eee.e', '.......eee.', '.....ooee..', '....oooo...', '...oooo....', '..oooo.....', '..ooo......', '.oo........', '.o.........'],
  taart: ['....o.o....', '....e.e....', '..wwwwwww..', '..ccccccc..', '..cocococ..', '.wwwwwwwww.', '.ccccccccc.', '.cococococ.', '.ccccccccc.'],
  boompje: ['.......y...', '.......e...', '......eee..', '.....eeree.', '......eee..', '....eeeee..', '...eyeeeee.', '....eeeee..', '...eeeete..', '..ereeeeye.', '.eeeeeeeee.', '....bb.....', '...bb......'],
  vlok: ['.....w.....', '.t...w...t.', '..t..w..t..', '...t.w.t...', '....twt....', 'wwwwwwwwwww', '....twt....', '...t.w.t...', '..t..w..t..', '.t...w...t.', '.....w.....'],
  pakje: ['...rr.rr...', '..r..r..r..', '...rrrrr...', '.eeeereeee.', '.eeeereeee.', '.rrrrrrrrr.', '.eeeereeee.', '.eeeereeee.', '.eeeereeee.'],
  sok: ['..wwwww....', '..wwwww....', '..rrrrr....', '..eeeee....', '..rrrrr....', '..eeeee....', '..rrrrrr...', '..rrrrrwww.', '...rrrrrww.', '....rrrrr..'],
  trein: ['.ww..........', '...w.........', '..dd....rrrr.', '..dd....r..r.', '..dd.g..r..r.', '.rrrrrrrrrrr.', 'yrrrrrrrrrrr.', '.rrrrrrrrrrr.', '.gggggggggggg', '..tt.tt..tt..', '..tt.tt..tt..']
};
const EEN = Object.fromEntries(Object.entries(T).map(([n, R]) => [n, R.flatMap((r, j) => [...r].flatMap((q, i) => q === '.' ? [] : [[i - (r.length - 1) / 2, (R.length - 1) / 2 - j, K[q], 1]]))]));
// Twee beeldjes samen: [naam, opzij, omhoog, grootte]
const SAMEN = { 'rendier+ster': [['rendier', -1.6, -1.4, .92], ['ster', 5.8, 4.2, .52]], 'hoed+vogel': [['hoed', 0, -3.6, .85], ['vogel', .4, 3.4, .72]], 'konijn+wortel': [['konijn', -3.4, 0, .95], ['wortel', 5.2, -.8, .7]], 'boompje+vogel': [['boompje', -2.2, 0, .95], ['vogel', 5.4, -3.4, .56]], 'trein+ster': [['trein', -.6, -2.6, .95], ['ster', 4.6, 5.0, .5]] };
const LIJST = { ...EEN, ...Object.fromEntries(Object.entries(SAMEN).map(([n, D]) => [n, D.flatMap(([q, dx, dy, m]) => EEN[q].map(([x, y, kl]) => [x * m + dx, y * m + dy, kl, m]))])) }, MAX = Math.max(...Object.values(LIJST).map(L => L.length));
export const BEELDJES = Object.keys(LIJST);
// Hoe elk beeldje beweegt: [opzij, omhoog, draaien, scheef, grootte]
const { sin, abs } = Math, LEEFT = {
  rendier: t => [.05 * sin(t * 1.1), .1 * abs(sin(t * 2.2)), .05 * sin(t * 2.2), 0, 1], ster: t => [0, .04 * sin(t * 1.6), .16 * sin(t * 1.1), 0, 1 + .07 * sin(t * 3)], sneeuwman: t => [0, 0, .06 * sin(t * 1.5), .04 * sin(t * 1.5), 1], hoed: t => [.1 * sin(t * .9), .15 * abs(sin(t * 1.8)), .24 * sin(t * 1.8), 0, 1],
  vogel: t => [.03 * sin(t * 1.3), .05 * abs(sin(t * 3.4)), .06 * sin(t * 3.4), 0, 1], konijn: t => [.06 * sin(t * 1.4), .12 * abs(sin(t * 2.8)), 0, 0, 1], wortel: t => [0, .03 * sin(t * 2), .2 * sin(t * 2), 0, 1], taart: t => [0, 0, 0, 0, 1 + .05 * sin(t * 2.6)], boompje: t => [0, 0, 0, .14 * sin(t * 1.2), 1], vlok: t => [0, .05 * sin(t * .9), .7 * sin(t * .5), 0, 1],
  pakje: t => [0, .06 * abs(sin(t * 2.4)), .07 * sin(t * 7) * Math.max(0, sin(t * 1.1)), 0, 1], sok: t => [0, 0, .18 * sin(t * 1.6), 0, 1], trein: t => [.16 * sin(t * .9), .014 * abs(sin(t * 7)), 0, 0, 1], zacht: t => [.04 * sin(t * .9), .05 * sin(t * 1.7), .04 * sin(t * 1.2), 0, 1]
};

export function maakBeeldje(k, los, { x, z, ry, y }) { // het beeld zweeft groot boven de voorleesbank
  const { THREE, V3, schiet, willekeur, rustig } = k, M = new THREE.Matrix4(), W = new THREE.Matrix4(), kl = new THREE.Color(), v = new V3(), klem = (a, b, c) => Math.min(c, Math.max(b, a)), STAP = .098, MAAT = .044, HOOG = 3.0, NUL = new THREE.Matrix4().makeScale(0, 0, 0), S = [0, 0, 0, 0, 1];
  const mesh = los(q => q.geo(new THREE.IcosahedronGeometry(1, 1), '#fff', 0, 0, 0), MAX, () => '#ffffff'); mesh.material = k.lichtMat; mesh.receiveShadow = false; mesh.castShadow = false; mesh.visible = false;
  const P = Array.from({ length: MAX }, (_, i) => ({ x: 0, y: -.9, s: 0, wx: 0, wy: -.9, ws: 0, v: 2.6 + (i * 7 % 10) * .24, f: i * 1.7 })); let nu = null, leeg = true;
  function kies(naam) { const L = naam ? LIJST[naam] : []; nu = naam; P.forEach((p, i) => { const q = L[i]; if (q) { p.wx = q[0] * STAP; p.wy = q[1] * STAP; p.ws = q[3]; mesh.setColorAt(i, kl.set(q[2]).multiplyScalar(.62)); } else p.ws = 0; }); if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  const BOEK = [-.28, .82 - HOOG, .52]; // waar het boek ligt, gezien vanuit het midden van het beeldje
  return {
    get nu() { return nu; }, get leeg() { return leeg; },
    zet(t, dt, naam, aan) {
      const wil = aan ? naam : null; if (wil !== nu) { if (wil && leeg) for (const p of P) { p.x = BOEK[0]; p.y = BOEK[1]; p.s = 0; } kies(wil); if (!wil) for (const p of P) { p.wx = BOEK[0]; p.wy = BOEK[1]; } } if (!wil && leeg) return;
      const D = wil ? (LEEFT[wil] || LEEFT.zacht)(t) : [0, 0, 0, 0, 1]; for (let i = 0; i < 5; i++) S[i] += (D[i] * (rustig && i < 4 ? .25 : 1) - S[i]) * Math.min(1, dt * 5); const c = Math.cos(S[2]) * S[4], s_ = Math.sin(S[2]) * S[4];
      let som = 0; W.makeRotationY(ry + (rustig ? 0 : .1 * sin(t * .5))).setPosition(x + Math.sin(ry) * -.16, y + HOOG, z + Math.cos(ry) * -.16);
      for (let i = 0; i < MAX; i++) { const p = P[i], w = Math.min(1, dt * p.v); p.x += (p.wx - p.x) * w; p.y += (p.wy - p.y) * w; p.s += (p.ws - p.s) * Math.min(1, dt * 4); som += p.s; const s = p.s < .02 ? 0 : MAAT * p.s * (rustig ? 1 : 1 + .12 * sin(t * 2.6 + p.f)), ver = klem((abs(p.wx - p.x) + abs(p.wy - p.y)) * 1.2, 0, 1); if (s) { const px = p.x + p.y * S[3], h = klem((p.y - BOEK[1]) / -BOEK[1], 0, 1); M.makeScale(s, s, s).setPosition(px * c - p.y * s_ + S[0] * h, px * s_ + p.y * c + S[1] * h, BOEK[2] * (1 - h) + .16 * ver * sin(p.f)); M.premultiply(W); mesh.setMatrixAt(i, M); } else mesh.setMatrixAt(i, NUL); }
      leeg = !wil && som < .3; mesh.visible = !leeg; mesh.instanceMatrix.needsUpdate = true;
      if (wil && !rustig && Math.random() < dt * 6) { v.set(BOEK[0] + willekeur(-.12, .12), BOEK[1], BOEK[2]).applyMatrix4(W); schiet(v, willekeur(-.05, .3) * Math.cos(ry), willekeur(.6, 1.1), -willekeur(-.05, .3) * Math.sin(ry), Math.random() < .5 ? '#ffe9a8' : '#ffffff', willekeur(1, 1.6), .04, 1); }
    }
  };
}
