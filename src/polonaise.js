// De polonaise: een slinger van mensen achter elkaar, handen op de schouders van wie voor hen loopt, die op de tel van de mars door het feest trekt (een stap per halve seconde).
// Voorop iemand met een arm in de lucht, achteraan een kind dat moet rennen, en onderweg sluit er nog iemand aan. De beweging golft vertraagd door de rij, zodat het nooit een soldatenrij wordt.
const { sin, cos, PI, atan2, hypot, min, max, floor, abs } = Math, klem = (x, a, b) => min(b, max(a, x)), glad = (a, b, x) => { const u = klem((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, meng = (a, b, u) => a + (b - a) * u, demp = (x, a, b, c, d) => glad(a, b, x) * (1 - glad(c, d, x));
export const PAS = .62; // meter tussen twee mensen in de rij
// een vloeiende weg door punten [x, z], gemeten in meters
export function weg(P) {
  const X = [], n = 24; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const u = k / n; X.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3))); } } X.push(P[P.length - 1]);
  const L = [0]; for (let i = 1; i < X.length; i++) L.push(L[i - 1] + hypot(X[i][0] - X[i - 1][0], X[i][1] - X[i - 1][1]));
  const op = s => { let i = 1; s = klem(s, 0, L[L.length - 1] - .001); let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= s ? a = m : b = m; } i = a; const f = (s - L[i]) / max(1e-6, L[i + 1] - L[i]); return [meng(X[i][0], X[i + 1][0], f), meng(X[i][1], X[i + 1][1], f)]; };
  return { lang: L[L.length - 1], op, kop: s => { const a = op(s - .25), b = op(s + .25); return atan2(b[0] - a[0], b[1] - a[1]); } };
}
// S = { weg, n, v: snelheid, s0: waar de eerste staat bij het begin, van: begin van het beeld, bij: [wanneer er iemand aansluit, plaats waar hij stond] }
export const plek = (S, j, A) => S.s0 + S.v * (A - S.van) - j * PAS;
// een polonaise maken: P = de weg, begin = hoe ver de eerste op die weg staat bij het begin van het beeld, bij = [wanneer er iemand aansluit, hoeveel meter hij naast de weg staat te klappen]
export function slinger({ P, n, v, van, begin, bij = null, wenkt = null }) { const w = weg(P), S = { weg: w, n, v, van, s0: begin * w.lang, bij, wenkt }, laan = []; for (let s = max(0, S.s0 - n * PAS - .5); s < w.lang; s += .5) laan.push([...w.op(s), .98]); S.laan = laan; return S; }
export function maakPolonaise({ H, stapt, staat, grijp, naar, lacht, kshow, hoogte, camera }) {
  // een kind dat aan de hand van zijn ouder meeloopt, rechts naast de rij: twee pasjes voor een van papa, en af en toe een huppel
  const aanDeHand = (m, t) => { const { S, j } = m.pol, A = kshow.A, o = m.vanOuder, s = plek(S, j, A), W = S.weg, [x, z] = W.op(s + .04), ry = W.kop(s), c = cos(ry), q = sin(ry), kant = S.kant ?? 1, sl = m.s, zij = .5 * kant, wieg = sin(PI * 4 * A), hup = max(0, sin(PI * 2 * A - .4)) ** 2;
    staat(m, t); for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz', 'zij']) H[n] = 0; m.glas = m.sk = -1; m.d = 0; m.hoogte0 = 0; H.x = x + c * zij; H.z = z - q * zij; H.ry = ry; m.gang.fase = .1; stapt(m, S.v * A / sl, S.v / 2 / sl, 1, 0); H.zij += .07 * wieg; H.hz = .07 * sin(PI * 2 * A); H.y = hoogte(H.x, H.z) + .035 * hup; m.vloer = hoogte(H.x, H.z); H.hy = -.35 * kant * (.5 + .5 * sin(A * 1.3)); H.hx = -.14;
    const bi = kant > 0 ? 0 : 1, bu = 1 - bi, g = handen(o, S, j, A, kant); naar(m, bi, ...g, 1); m.palm[bi] = 0; grijp(bu, (bu ? 1 : -1) * (.3 + .06 * wieg), 1.62 + .16 * hup, .08, 1); m.palm[bu] = 0; lacht(t, m, .9); },
    handen = (o, S, j, A, kant) => { const s = plek(S, j, A), [x, z] = S.weg.op(s + .02), ry = S.weg.kop(s), zij = .29 * kant, v = .06 * sin(PI * 2 * A); return [x + cos(ry) * zij + sin(ry) * v, .8 + .03 * cos(PI * 4 * A) + hoogte(x, z), z - sin(ry) * zij + cos(ry) * v]; };
  return (m, t) => {
    if (m.pol.hand) return aanDeHand(m, t); const { S, j } = m.pol, A = kshow.A, n = S.n, na = j * .045, s = plek(S, j, A), kind = m.kind, sl = m.s, W = S.weg; let [x, z] = W.op(s), ry = W.kop(s), los = 0;
    if (S.bij && j === n) { const u = glad(S.bij[0], S.bij[0] + 1.5, A), [bx, bz] = S.bijPlek, k0 = atan2(x - bx, z - bz); los = 1 - u; ry = meng(k0, k0 + atan2(sin(ry - k0), cos(ry - k0)), glad(.6, 1, u)); x = meng(bx, x, u); z = meng(bz, z, u); }
    const tel = A - na, c = cos(ry), q = sin(ry), wieg = sin(PI * 2 * tel) , maat = ((tel % 2) + 2) % 2, zwaai = demp(maat, 1.42, 1.62, 1.72, 1.98), kant = floor(tel / 2) & 1;
    staat(m, t); for (const n_ of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz', 'zij']) H[n_] = 0; m.glas = -1; m.sk = -1; m.d = 0; m.hoogte0 = 0; H.x = x + c * .05 * wieg; H.z = z - q * .05 * wieg; H.ry = ry;
    const ren = kind && !m.op ? 2 : 1; m.gang.fase = -na; stapt(m, S.v * A / sl, S.v / ren / sl, 1, 0); // de voet komt neer op de tel
    H.zij += .11 * wieg; H.lz += .035 * wieg; H.hz -= .08 * wieg; H.y = hoogte(x, z); m.vloer = H.y;
    if (zwaai > 0 && !m.samen) { const b = H.b[kant]; b[0] = meng(b[0], -.75, zwaai); b[1] = meng(b[1], .25, zwaai); b[2] = meng(b[2], .3, zwaai); H.buk -= .06 * zwaai; } // om de vier tellen een been opzij de lucht in, de ene keer links en de andere rechts
    H.hy = .45 * sin(A * .9 + j * 1.9) * (j ? 1 : .3); H.hx = -.06;
    if (!j) { grijp(1, .3, 1.86 + .07 * wieg, .05, 1); m.palm[1] = 0; if (S.wenkt) { const w = demp(A, ...S.wenkt) * .999, h = atan2(camera.position.x - x, camera.position.z - z) - ry, d = atan2(sin(h), cos(h)); H.romp += klem(d * .55, -.75, .75) * w; H.hy = meng(H.hy, klem(d - H.romp, -1.1, 1.1), w); H.hx = meng(H.hx, -.38, w); const zw = .5 - .5 * cos(2 * PI * A * 1), r = klem(d, -1, 1); grijp(0, -.34 * cos(r) + sin(r) * .4, meng(1.2, 1.76, zw), .44 * cos(r) + .2 * sin(r), w); } else grijp(0, -.36, 1.05, .16, 1); }
    else if (los < .4) { const [vx, vz] = W.op(s + PAS), vk = W.kop(s + PAS), v = S.leden[j - 1], hv = (v ? v.s : 1) * 1.4 + hoogte(vx, vz), laag = kind ? .72 : 1; for (const k of [0, 1]) { if (m.samen && k === ((S.kant ?? 1) > 0 ? 1 : 0)) { naar(m, k, ...handen(m, S, j, A, S.kant ?? 1), 1); m.palm[k] = 0; continue; } const zij = (k ? 1 : -1) * .17 * (v ? v.s : 1); if (k === 1 && !kind && j % 4 === 2 && zwaai > 0) { grijp(1, meng(.2, .5, zwaai), meng(1.4, 1.85, zwaai), .1, 1); continue; } naar(m, k, vx + cos(vk) * zij - sin(vk) * .05, hv * laag + (kind ? 0 : .02), vz - sin(vk) * zij - cos(vk) * .05, 1 - los); } }
    if (los > .02 && A < S.bij[0] + .4) { const o = .5 + .5 * cos(4 * PI * A); for (const k of [0, 1]) grijp(k, (k ? 1 : -1) * (.03 + .13 * o), 1.4, .34, los); } // wie straks aansluit, klapt eerst mee
    lacht(t, m, .7);
  };
}
