// Monden die echt praten: lippen, tanden en een tong in een vorm die meegaat met de klank.
// o = hoe ver open (0-1), b = hoe breed (1 = gewoon), l = lach (-1 pruilen, 1 lachen), r = hoe rond de lippen staan (0-1)
const klem = (x, a, b) => Math.min(b, Math.max(a, x)), meng = (a, b, t) => a + (b - a) * t;
export const KLANK = { a: [1, 1, 0], e: [.7, 1.08, 0], i: [.46, 1.16, 0], y: [.46, 1.1, 0], o: [.8, .74, .75], u: [.5, .64, 1], m: [.02, .98, 0], b: [.03, .98, 0], p: [.03, .96, .1], f: [.14, 1, 0], v: [.16, 1, 0], w: [.2, .9, .3], ' ': [.2, 1, 0] }, ANDERS = [.36, 1.02, 0];

/* Welke klank hoort bij dit moment? De letters van de zin worden verdeeld over de tijd waarin er geluid is */
export function maakKlanken(zinnen, teksten, mond, stap = 15) {
  return zinnen.map((z, i) => {
    const van = z.delen[0][0], tot = z.delen.at(-1)[1], n = Math.max(1, Math.ceil((tot - van) * stap)), som = new Float32Array(n + 1); let s = 0;
    for (let k = 0; k < n; k++) { const t = van + k / stap, in_ = z.delen.some(([a, b]) => t >= a && t < b); s += in_ ? .12 + (mond ? +(mond[Math.floor(t * stap)] ?? 0) / 9 : .5) : 0; som[k + 1] = s; }
    const letters = (teksten[i]?.[1] || 'a').toLowerCase().normalize('NFD').replace(/[^a-z ]+/g, ' ').replace(/ +/g, ' ').trim(); return { van, tot, som, s: s || 1, letters };
  });
}
export function klankOp(K, t, uit, stap = 15) {
  const k = klem((t - K.van) * stap, 0, K.som.length - 1.001), i = Math.floor(k), u = meng(K.som[i], K.som[i + 1], k - i) / K.s, p = klem(u * K.letters.length - .5, 0, K.letters.length - 1), j = Math.floor(p), A = KLANK[K.letters[j]] || ANDERS, B = KLANK[K.letters[Math.min(j + 1, K.letters.length - 1)]] || ANDERS, w = p - j;
  uit[0] = meng(A[0], B[0], w); uit[1] = meng(A[1], B[1], w); uit[2] = meng(A[2], B[2], w); return uit;
}

/* n monden in een mesh. spec per mond: x, y, z = midden, W = halve breedte, H = hoogte helemaal open, bocht = kromming van het gezicht opzij, dik = lippen, lip, onder = kleuren */
const K_ = 12, RIJ = [[0, .24, '#f6efe4'], [.24, .7, '#4a0f17'], [.7, 1, '#c9565f']], NV = (K_ + 1) * 2 * (RIJ.length + 2);
export function maakMonden(THREE, specs, mat) {
  const n = specs.length, pos = new Float32Array(n * NV * 3), nor = new Float32Array(n * NV * 3), kl = new Float32Array(n * NV * 3), ix = [], c = new THREE.Color(), g = new THREE.BufferGeometry();
  specs.forEach((s, m) => { let v = m * NV; const strook = kleur => { c.set(kleur); for (let i = 0; i <= K_; i++) { const a = v + i * 2; if (i < K_) ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); for (const q of [a, a + 1]) c.toArray(kl, q * 3); } v += (K_ + 1) * 2; }; RIJ.forEach(([, , k], i) => strook(s.binnen?.[i] || k)); strook(s.lip || '#b9525a'); strook(s.onder || s.lip || '#c8656b'); });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(kl, 3)); g.setAttribute('spil', new THREE.BufferAttribute(new Float32Array(n * NV * 3), 3)); g.setIndex(ix);
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; const bo = new Float32Array(K_ + 1), on = new Float32Array(K_ + 1), li = new Float32Array(K_ + 1), P = g.attributes.position, N = g.attributes.normal, weg = new Uint8Array(n).fill(1);
  const klaar = m => { for (const A of [P, N]) { A.addUpdateRange(m * NV * 3, NV * 3); A.needsUpdate = true; } };
  return { mesh, n,
    zet(m, M, o, b = 1, l = .4, r = 0) { // M = matrix van het hoofd
      const s = specs[m], e = M.elements; if (!o && !b || Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) < 1e-5) { if (!weg[m]) { pos.fill(0, m * NV * 3, (m + 1) * NV * 3); weg[m] = 1; klaar(m); } return; } weg[m] = 0;
      const W = s.W * b * (1 - .1 * o * (1 - r)), H = s.H * o, dik = s.dik ?? .0045, D = dik * (1 + .35 * r) * (1 - .22 * o), kies = .5 * (s.krul ?? 1);
      for (let i = 0; i <= K_; i++) { const u = i / K_ * 2 - 1, a = Math.abs(u), pr = meng((1 - a * a) * (1 + .25 * a * a), Math.sqrt(Math.max(0, 1 - u * u)), r), yc = s.W * (l * kies * (a * a - .3) * (1 - .5 * r)); bo[i] = yc + H * .2 * pr + .0004; on[i] = yc - H * .8 * pr * (1 - .12 * l * (1 - a)) - .0004; li[i] = D * Math.pow(Math.max(0, 1 - a ** 3.2), .6) + D * .1; }
      let v = m * NV; const punt = (i, y, z_) => { const x = (i / K_ * 2 - 1) * W, X = s.x + x, Y = s.y + y, Z = s.z + z_ * s.W - x * x * s.bocht - Math.max(0, -y) * (s.hel ?? .16), q = v++ * 3, nx = x * s.bocht * 2, ny = .38; pos[q] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; pos[q + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; pos[q + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14]; const a = e[0] * nx + e[4] * ny + e[8], b_ = e[1] * nx + e[5] * ny + e[9], c_ = e[2] * nx + e[6] * ny + e[10], L = 1 / (Math.hypot(a, b_, c_) || 1); nor[q] = a * L; nor[q + 1] = b_ * L; nor[q + 2] = c_ * L; };
      for (const [v0, v1] of RIJ) for (let i = 0; i <= K_; i++) { punt(i, meng(bo[i], on[i], v0), 0); punt(i, meng(bo[i], on[i], v1), 0); }
      const boog = i => { const u = Math.abs(i / K_ * 2 - 1); return li[i] * (1 + .22 * Math.exp(-((u - .28) ** 2) * 40) - .12 * Math.exp(-u * u * 60)); }; // de bovenlip heeft twee kleine toppen
      for (let i = 0; i <= K_; i++) { punt(i, bo[i] + boog(i), .03); punt(i, bo[i] - .0003, .07); } for (let i = 0; i <= K_; i++) { punt(i, on[i] + .0003, .08); punt(i, on[i] - li[i] * 1.25, .03); } klaar(m); }
  };
}

/* De mond van iemand volgt met een beetje traagheid: snel bij het praten, rustig bij een lach. doel = [o, b, l, r] */
export function volgMond(s, doel, dt, vlug) { const a = 1 - Math.exp(-dt * (vlug ? 26 : 7)), d = 1 - Math.exp(-dt * (vlug ? 17 : 6)); s[0] += (doel[0] - s[0]) * (doel[0] < s[0] && vlug ? 1 - Math.exp(-dt * 20) : a); for (let i = 1; i < 4; i++) s[i] += (doel[i] - s[i]) * d; return s; }
// uitdrukkingen voor wie niet praat: een lach met open mond, of een ronde 'oh'
export const LACH = (o, uit) => { uit[0] = .12 + .5 * klem(o, 0, 1); uit[1] = 1.16; uit[2] = 1; uit[3] = 0; return uit; }, OH = (o, uit) => { uit[0] = .25 + .55 * klem(o, 0, 1); uit[1] = .66; uit[2] = -.1; uit[3] = 1; return uit; }, DICHT = (l, uit) => { uit[0] = 0; uit[1] = .94 + .1 * l; uit[2] = l; uit[3] = 0; return uit; };
export const PRAAT = (v, k, blij, uit) => { const o = klem(v, 0, 1); uit[0] = klem(o * (.18 + 1.15 * k[0]), 0, 1); uit[1] = meng(1, k[1], .3 + .7 * o); uit[2] = .25 + .35 * blij; uit[3] = k[2] * glad(o); return uit; };
const glad = o => klem(o * 3, 0, 1);
