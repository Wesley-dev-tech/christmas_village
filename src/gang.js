// Lopen in de verhalen: paden rond alles wat in de weg staat, en een stappenplan waarin elke voet en elke hoef echt op zijn plaats blijft staan.
// Alles wordt vooraf uitgerekend, 60 keer per seconde. Tijdens de film vraagt een beeld enkel nog op: waar is hij op tijd t, en waar staan zijn voeten.

const { sin, cos, atan2, hypot, min, max, floor, ceil, abs, round, PI } = Math, TAU = PI * 2, HZ = 60;
const klem = (v, a, b) => v < a ? a : v > b ? b : v, meng = (a, b, t) => a + (b - a) * t, glad = (a, b, v) => { const t = klem((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, deel1 = x => x - floor(x);
export const draaiing = (a, b) => atan2(sin(b - a), cos(b - a)); // kortste weg van hoek a naar hoek b

/* ---------- Een pad van A naar B dat rond hindernissen buigt ---------- */
// hinder: lijst van [x, z, straal], of een functie van de tijd die [x, z] geeft met een eigen straal
function pad(x0, z0, x1, z1, via, hinder, straal, tijd) {
  const K = [[x0, z0], ...via, [x1, z1]], P = []; for (let i = 0; i + 1 < K.length; i++) { const [a, b] = K[i], [c, d] = K[i + 1], n = max(4, ceil(hypot(c - a, d - b) / .14)); for (let j = 0; j < n; j++) P.push([meng(a, c, j / n), meng(b, d, j / n)]); } P.push([x1, z1]);
  const N = P.length, vast = new Set(via.map((_, q) => { let b = 0, w = 1e9; P.forEach(([x, z], i) => { const e = hypot(x - via[q][0], z - via[q][1]); if (e < w) { w = e; b = i; } }); return b; }));
  const lijst = hinder.map(h => typeof h.x === 'function' ? h : { x: h[0], z: h[1], r: h[2] });
  // staat er iets vlak op de lijn, kies dan een kant
  for (const o of lijst) if (typeof o.x !== 'function') { const L = hypot(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / L, uz = (z1 - z0) / L, u = (o.x - x0) * ux + (o.z - z0) * uz, q = (o.x - x0) * uz - (o.z - z0) * ux, R = o.r + straal; if (u > 0 && u < L && abs(q) < R) { const kant = q > 0 ? 1 : -1; for (let i = 1; i < N - 1; i++) { const w = klem(1 - abs(((P[i][0] - x0) * ux + (P[i][1] - z0) * uz) - u) / (R * 1.5), 0, 1); P[i][0] -= uz * kant * w * (R - abs(q)); P[i][1] += ux * kant * w * (R - abs(q)); } } }
  for (const o of lijst) if (typeof o.x === 'function') o.op = P.map((_, i) => o.x(tijd(i / (N - 1)))); // waar is elke ander op het moment dat wij daar zijn: een keer opzoeken volstaat
  for (let it = 0; it < 90; it++) {
    for (let i = 1; i < N - 1; i++) if (!vast.has(i) || it > 30) { const f = vast.has(i) ? .15 : .5; P[i][0] += ((P[i - 1][0] + P[i + 1][0]) / 2 - P[i][0]) * f; P[i][1] += ((P[i - 1][1] + P[i + 1][1]) / 2 - P[i][1]) * f; }
    for (const o of lijst) { const beweegt = typeof o.x === 'function', R = o.r + straal; for (let i = 1; i < N - 1; i++) { let ox = o.x, oz = o.z; if (beweegt) { const q = o.op[i]; if (!q) continue; ox = q[0]; oz = q[1]; } const dx = P[i][0] - ox, dz = P[i][1] - oz, d = hypot(dx, dz) || .001; if (d < R) { P[i][0] = ox + dx / d * R; P[i][1] = oz + dz / d * R; } } }
  }
  const S = [0]; for (let i = 1; i < N; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S, L: S[N - 1] };
}
function opPad({ P, S, L }, s) { s = klem(s, 0, L); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } const u = S[b] > S[a] ? (s - S[a]) / (S[b] - S[a]) : 0; return [meng(P[a][0], P[b][0], u), meng(P[a][1], P[b][1], u)]; }

/* ---------- Het spoor van iemand door het hele verhaal ---------- */
// begin = [x, z, ry]. bewegingen, in volgorde van tijd:
//   { van, tot, x, z, ry, via, zij }   lopen; ry = waar hij aan het einde naartoe kijkt, zij = hij blijft onderweg naar ry kijken (zijwaarts of achteruit)
//   { van, tot, ry }                   draaien op de plaats
//   { van, tot, fn(t) -> [x, z, ry] }  vrije beweging, bijvoorbeeld meedansen in een kring
export function spoor(begin, bewegingen, { van: T0 = 0, tot: T1, duur = T1 - T0, straal = .22, hinder = [], versnel = .42 }) { // enkel het stuk van T0 tot T1 wordt uitgerekend, daarvoor en daarna staat hij stil
  bewegingen = bewegingen.map(b => ({ ...b, van: b.van - T0, tot: b.tot - T0 })); const N = ceil(duur * HZ) + 2, X = new Float32Array(N), Z = new Float32Array(N), R = new Float32Array(N), V = new Float32Array(N); let [x, z, ry] = begin, i0 = 0; const wens = new Float32Array(N), vastR = new Uint8Array(N);
  const vul = (a, b) => { for (let i = a; i < b; i++) { X[i] = x; Z[i] = z; wens[i] = ry; } };
  for (const b of bewegingen) {
    const a = klem(round(b.van * HZ), i0, N - 1), e = klem(max(a + 1, round(b.tot * HZ)), a + 1, N - 1), D = (e - a) / HZ; vul(i0, a);
    if (b.fn) { for (let i = a; i < e; i++) { const [fx, fz, fr] = b.fn(T0 + i / HZ); X[i] = fx; Z[i] = fz; wens[i] = fr; vastR[i] = 1; } const [fx, fz, fr] = b.fn(T0 + e / HZ); x = fx; z = fz; ry = fr; }
    else if (b.x === undefined) { for (let i = a; i < e; i++) { X[i] = x; Z[i] = z; wens[i] = b.ry; } ry = b.ry; }
    else {
      const vs = min(b.versnel ?? versnel, D * .4), w = u => glad(0, vs / D, u) * glad(1, 1 - (b.rem ?? vs) / D, u), W = [0], n = 80; for (let i = 0; i < n; i++) W.push(W[i] + w((i + .5) / n)); const f = u => { const q = klem(u, 0, 1) * n, j = min(n - 1, floor(q)); return meng(W[j], W[j + 1], q - j) / W[n]; };
      const inv = s => { let l = 0, r = 1; for (let i = 0; i < 12; i++) { const m = (l + r) / 2; f(m) < s ? l = m : r = m; } return T0 + b.van + l * D; }, p = pad(x, z, b.x, b.z, b.via || [], b.recht ? [] : hinder, straal, inv), eind = b.ry ?? atan2(p.P.at(-1)[0] - p.P.at(-2)[0], p.P.at(-1)[1] - p.P.at(-2)[1]);
      for (let i = a; i < e; i++) { const s = f((i - a) / (e - a)) * p.L, [px, pz] = opPad(p, s); X[i] = px; Z[i] = pz; if (b.zij) { wens[i] = meng(0, 1, 0) + (b.kijk ? b.kijk(T0 + i / HZ) : eind); } else { const [qx, qz] = opPad(p, max(0, s - .18)), [rx, rz] = opPad(p, min(p.L, s + .22)); wens[i] = p.L > .25 ? atan2(rx - qx, rz - qz) : eind; } }
      // op tijd beginnen draaien, en al half omgedraaid aankomen
      if (!b.zij && p.L > .25) { const vr = min(round(.3 * HZ), a - i0); for (let i = a - vr; i < a; i++) wens[i] = wens[a]; const na = round(min(.42, D * .3) * HZ); for (let i = e - na; i < e; i++) wens[i] = eind; }
      x = b.x; z = b.z; ry = eind;
    }
    i0 = e;
  }
  vul(i0, N);
  // niemand draait in een oogwenk om: een zachte veer op de kijkrichting
  let r = begin[2] ?? 0, vr = 0; const w = 11; for (let i = 0; i < N; i++) { const mis = draaiing(r, wens[i]), doel = klem(mis * w * w - vr * 2 * w * .95, -60, 60); vr = klem(vr + doel / HZ, -5.5, 5.5); r += vr / HZ; if (abs(mis) < 2e-4 && abs(vr) < 2e-3) { vr = 0; r = i ? R[i - 1] : r; } R[i] = r; }
  for (let i = 1; i < N - 1; i++) V[i] = hypot(X[i + 1] - X[i - 1], Z[i + 1] - Z[i - 1]) * HZ / 2;
  return { N, X, Z, R, V, duur, straal, T0 };
}
const op = (A, N, t) => { const q = klem(t * HZ, 0, N - 1.001), i = floor(q); return A[i] + (A[i + 1] - A[i]) * (q - i); };
export const plaats = (G, t) => [op(G.X, G.N, t - G.T0), op(G.Z, G.N, t - G.T0)], richting = (G, t) => op(G.R, G.N, t - G.T0), vaart = (G, t) => op(G.V, G.N, t - G.T0);

/* ---------- Stappenplan: welke voet staat waar, van wanneer tot wanneer ---------- */
// Mensen en elfen. cyclus = tijd van twee stappen, steun = welk deel daarvan een voet op de grond staat
// kwik: vluggere, kortere passen, zodat niemand diep door de knieen moet om zijn voeten bij te houden
const mensGang = (v, s, kwik) => { const q = v / Math.sqrt(s); return { cyclus: Math.sqrt(s) * (kwik ? meng(1.24, .57, glad(.25, 2.25, q)) : meng(1.3, .66, glad(.25, 2.6, q))), steun: meng(.63, .4, glad(1.5, 2.7, q)), hoog: s * (.05 + .05 * glad(1, 2.6, q)), fase: [0, .5] }; };
// Rendieren: stap in vier tellen (achter, voor, achter, voor aan elke kant), draf per diagonaal, galop met een zweefmoment
const dierGang = (v, s) => { const q = v / Math.sqrt(s), d = glad(1.0, 1.45, q), g = glad(2.6, 3.5, q); return { cyclus: Math.sqrt(s) * meng(meng(1.15, .56, glad(.2, 1.7, q)), .47, g), steun: meng(meng(.64, .46, d), .3, g), hoog: s * meng(meng(.09, .14, d), .17, g), fase: [0, meng(meng(.25, .5, d), .44, g), meng(.5, .1, g), meng(meng(.75, 1, d), .55, g)], draf: d * (1 - g), galop: g }; };
// spreid(t) = hoe ver de voeten voor en achter elkaar staan (0 = naast elkaar): wie duwt of trekt, zet zich schrap
export function stappen(G, { s = 1, dier = false, breed, spreid, sprongen = [], kwik } = {}) {
  const gang = dier ? dierGang : mensGang, L = dier ? [[-1, -.5], [-1, .46], [1, -.5], [1, .46]].map(([zij, l]) => ({ zij: zij * .15 * s, lang: l * s })) : [-1, 1].map(q => ({ zij: q * (breed ?? .092) * s, lang: 0, kant: q })), { N, X, Z, R, V } = G, n = L.length, ver_ = (b, i) => spreid && !dier ? b.kant * s * spreid(G.T0 + i / HZ) : b.lang;
  G.benen = L; G.dier = dier; G.s = s; G.kwik = kwik; const F = G.F = new Float32Array(N), ideaal = (b, i) => { i = klem(round(i), 0, N - 1); const c = cos(R[i]), q = sin(R[i]), l = ver_(b, i); return [X[i] + b.zij * c + l * q, Z[i] - b.zij * q + l * c, R[i]]; };
  for (const b of L) { const [x, z, r] = ideaal(b, 0); Object.assign(b, { x, z, r, land: 0, st: [] }); }
  const zet = (b, i, dur, na, hoog, soort = 0) => { const i1 = i + max(6, round(dur * HZ)), [x, z, r] = ideaal(b, i1 + na * HZ), a = hypot(x - b.x, z - b.z); if (a < .025 * s && abs(draaiing(b.r, r)) < .12) return false; b.st.push({ a: i / HZ, b: i1 / HZ, x0: b.x, z0: b.z, r0: b.r, x1: x, z1: z, r1: r, h: soort ? hoog : min(hoog, .03 * s + a * .16), soort }); b.x = x; b.z = z; b.r = r; b.land = i1; return true; };
  let f = 0, loopt = false, stil = 0; const vmin = .16 * Math.sqrt(s), SP = sprongen.map(q => ({ ...q, ia: round((q.van - G.T0) * HZ), ib: round((q.tot - G.T0) * HZ) }));
  for (let i = 0; i < N; i++) {
    const v = V[i], sp = SP.find(q => i >= q.ia - 8 && i <= q.ib + 6);
    if (sp) { loopt = false; if (i === sp.ia) L.forEach((b, j) => { b.land = 0; const voor = dier && j % 2, start = i + (voor ? 0 : 2), eind = sp.ib + (voor ? -1 : 2), [x, z, r] = ideaal(b, sp.ib + 10); b.st.push({ a: start / HZ, b: eind / HZ, x0: b.x, z0: b.z, r0: b.r, x1: x, z1: z, r1: r, h: 0, soort: 2 }); b.x = x; b.z = z; b.r = r; b.land = eind; }); F[i] = f; continue; }
    if (v > .004) stil = 0;
    if (v > vmin) {
      const g = gang(v, s, kwik), eerst = kwik && !loopt ? .6 : 1; if (!loopt) { loopt = true; let w = 0, e = -1; L.forEach((b, j) => { if (b.land > i) return; const [x, z] = ideaal(b, i + 20), d = hypot(x - b.x, z - b.z) + (dier && j % 2 ? 0 : .02); if (d > e) { e = d; w = j; } }); f = g.fase[w] + g.steun; }
      f += 1 / HZ / g.cyclus; const los = L.filter(b => b.land > i).length;
      L.forEach((b, j) => { if (b.land > i || i - b.land < 4) return; const u = deel1(f - g.fase[j]), c = cos(R[i]), q = sin(R[i]), l_ = ver_(b, i), ver = hypot(X[i] + b.zij * c + l_ * q - b.x, Z[i] - b.zij * q + l_ * c - b.z) > (dier ? .46 : .36) * s; // te ver achtergebleven: dan nu een stap
        if ((ver && u > .3 || u >= g.steun && u < g.steun + (1 - g.steun) * .6) && (g.steun < .5 || los < n / 2 + (dier ? 1 : 0))) zet(b, i, max(.62 * (1 - g.steun), 1 - max(u, g.steun)) * g.cyclus * eerst, g.steun * g.cyclus * .5 * eerst ** 2.6, g.hoog); });
    } else if (stil > 40 && R[i] === R[i - 1]) { F[i] = f; continue; } else { loopt = false; stil = v > .004 || abs(R[i] - (R[i - 1] ?? R[i])) > 1e-5 || L.some(b => b.land > i) ? 0 : stil + 1; if (!L.some(b => b.land > i)) { let w = null, e = .075; for (const b of L) { const [x, z, r] = ideaal(b, i + 12), d = hypot(x - b.x, z - b.z) / s + abs(draaiing(b.r, r)) * .2; if (d > e) { e = d; w = b; } } if (w) zet(w, i, dier ? .24 : .28, .12, dier ? .08 * s : .05 * s); } }
    F[i] = f;
  }
  for (const b of L) { for (const q of b.st) { q.a += G.T0; q.b += G.T0; } b.x0 = b.st[0]?.x0 ?? b.x; b.z0 = b.st[0]?.z0 ?? b.z; b.r0 = b.st[0]?.r0 ?? b.r; } return G;
}
// Waar is been j op tijd t? lucht = 0 op de grond, anders hoe ver de zwaai is; steun = hoe ver hij is in zijn tijd op de grond, rust = staat al even stil
const uit_ = { x: 0, z: 0, y: 0, r: 0, lucht: 0, steun: 0, rust: 1, soort: 0 };
export function been(G, j, t, uit = uit_) {
  const b = G.benen[j], S = b.st; let l = 0, r = S.length; while (l < r) { const m = (l + r) >> 1; S[m].a <= t ? l = m + 1 : r = m; } const p = S[l - 1], q = S[l];
  if (!p) { uit.x = b.x0; uit.z = b.z0; uit.r = b.r0; uit.y = uit.lucht = 0; } else if (t >= p.b) { uit.x = p.x1; uit.z = p.z1; uit.r = p.r1; uit.y = uit.lucht = 0; }
  else { const u = (t - p.a) / (p.b - p.a), e = u - sin(u * TAU) * .11; uit.x = meng(p.x0, p.x1, e); uit.z = meng(p.z0, p.z1, e); uit.r = p.r0 + draaiing(p.r0, p.r1) * glad(.1, .9, u); uit.y = p.h * sin(PI * u ** .85) ** 1.15; uit.lucht = max(.001, u); uit.soort = p.soort; }
  const van = p ? p.b : -9, tot = q ? q.a : 1e4; uit.steun = klem((t - van) / max(.05, min(tot - van, 1.4)), 0, 1); uit.naar = tot - t; uit.sinds = t - van; uit.rust = tot - van > 1.4 ? 1 : 0; return uit;
}
export const fase = (G, t) => op(G.F, G.N, t - G.T0);
export const gangVan = (G, t) => (G.dier ? dierGang : mensGang)(vaart(G, t), G.s, G.kwik);
