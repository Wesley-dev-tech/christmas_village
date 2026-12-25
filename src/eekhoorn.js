import { VS } from './feestfilm.js';
// De eekhoorns van het elfendorp. Ze rennen in sprongen over de daken, het touw en de sneeuw, gaan rechtop zitten met een nootje, kijken rond en poetsen zich.
// Hun pad ligt precies op het dak, het touw of de sneeuw: de hoogte komt uit de vorm van het dak zelf, dus er zweeft er nooit een.
const { sin, cos, PI, hypot, atan2, abs, min, max, floor } = Math, TAU = PI * 2, klem = (x, a, b) => x < a ? a : x > b ? b : x, meng = (a, b, u) => a + (b - a) * u, glad = (a, b, x) => { const u = klem((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
// het dak van een elfenhuisje, uit dezelfde maten als in elfendorp.js: [straal onder, hoogte onder, straal boven, hoogte boven, aantal vlakken]
const DAK = [[2.02, 1.34, 1.5, 2.02, 20], [1.5, 1.98, .92, 2.74, 20], [.92, 2.7, .42, 3.4, 20], [.42, 3.36, .1, 3.92, 20], [1.66, 1.96, 1.05, 2.75, 14], [1.06, 2.69, .5, 3.47, 14], [.5, 3.43, .12, 4.01, 14]];
export function dakHoogte(x, z) { const r = hypot(x, z), a = atan2(x, z); let y = 0; for (const [r0, y0, r1, y1, n] of DAK) { const s = TAU / n, R = r * cos(((a % s) + s) % s - s / 2) / cos(s / 2); if (R <= r0 + .001 && R >= r1 - .001) y = max(y, y0 + (r0 - R) / (r0 - r1) * (y1 - y0)); } const q = r - 1.98; if (abs(q) < .1) y = max(y, 1.42 + Math.sqrt(.01 - q * q) * 1.1); return y; }

export function maakEekhoorns({ k, los, huizen, touw }) {
  const { THREE, V3, camera, hoogte, rustig } = k, HP = PI / 2, S = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b), ROOD = new THREE.Color('#b4571f'), ROOD2 = new THREE.Color('#8e3f14'), BUIK = new THREE.Color('#f7ead6'), PUNT = new THREE.Color('#d98a4a');
  // een vacht die van rug naar buik verkleurt: bol of buis met een kleur per punt
  const vacht = (q, g, fn) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(n * 3), K = new THREE.Color(); for (let i = 0; i < n; i++) { fn(K, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); c.set([K.r, K.g, K.b], i * 3); } const u = new THREE.BufferGeometry(); u.setAttribute('position', P); u.setAttribute('normal', N); u.setAttribute('color', new THREE.BufferAttribute(c, 3)); u.setAttribute('spil', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); u.userData.id = -1; q.vast.push(u); };
  const buis = (R, m = 14) => { const p = [], I = [], n = R.length; for (const [z, y, rx, ry] of R) for (let j = 0; j < m; j++) { const a = j / m * TAU; p.push(sin(a) * rx, y + cos(a) * ry, z); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const RUG = (K, x, y, z, nx, ny) => { K.copy(ROOD2).lerp(ROOD, glad(1, .2, ny)).lerp(BUIK, glad(-.3, -.62, ny)); };
  // de weg van elke eekhoorn: punten met de richting van de ondergrond erbij
  const Y = huizen.map(([x, z]) => hoogte(x, z));
  const spoor = (delen, rond = true) => {
    const P = []; for (const [soort, L, nr] of delen) {
      if (soort === 'touw') { const [A, B] = L; for (let i = 0; i <= 60; i++) { const u = i / 60; P.push(new V3(meng(A[0], B[0], u), meng(A[1], B[1], u) + .024, meng(A[2], B[2], u))); } continue; }
      const c = new THREE.CatmullRomCurve3(L.map(([a, b]) => soort === 'dak' ? new V3(sin(a) * b, 0, cos(a) * b) : new V3(a, 0, b)), rond && delen.length === 1, 'centripetal'), n = Math.ceil(c.getLength() / .025); for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); if (soort === 'dak') { const [hx, hz, ry] = huizen[nr], lx = p.x * cos(ry) - p.z * sin(ry), lz = p.x * sin(ry) + p.z * cos(ry); P.push(new V3(hx + p.x, Y[nr] + dakHoogte(lx, lz) + .004, hz + p.z)); } else P.push(new V3(p.x, hoogte(p.x, p.z) + .004, p.z)); }
    }
    const U = [P[0]]; let l = 0; const A = [0]; for (const p of P) { const d = p.distanceTo(U.at(-1)); if (d < .012) continue; l += d; U.push(p); A.push(l); } const dicht = U[0].distanceTo(U.at(-1)); l += dicht; const n = U.length;
    const N = U.map((p, i) => { const q = new V3(); for (const [soort, , nr] of delen) if (soort === 'dak') { const [hx, hz] = huizen[nr], dx = p.x - hx, dz = p.z - hz, r = hypot(dx, dz); if (r < 1.93) { q.set(dx / r * 1.18, .95, dz / r * 1.18).normalize(); break; } } if (!q.lengthSq()) q.set(0, 1, 0); return q; }), glN = N.map((_, i) => { const q = new V3(); for (let j = -9; j <= 9; j++) q.add(N[(i + j + n) % n]); return q.normalize(); });
    return { U, A, N: glN, L: l, n };
  };
  const punt = (R, s, p, nn) => { s = ((s % R.L) + R.L) % R.L; let a = 0, b = R.n - 1; while (a < b) { const m = a + b + 1 >> 1; if (R.A[m] <= s) a = m; else b = m - 1; } const c = (a + 1) % R.n, e = (c ? R.A[c] : R.L) - R.A[a], u = e > 1e-5 ? (s - R.A[a]) / e : 0; p.lerpVectors(R.U[a], R.U[c], u); if (nn) nn.lerpVectors(R.N[a], R.N[c], u).normalize(); return p; };
  const [ta, tb] = touw, LOOP = [
    spoor([['dak', [[-.6, 1.75], [-.1, 1.4], [.5, 1.05], [1.0, .85], [1.45, .8], [1.68, 1.2], [1.72, 1.6], [1.72, 1.96]], 1], ['touw', [ta, tb]], ['dak', [[-1.42, 1.96], [-1.35, 1.55], [-.9, 1.2], [-.3, .95], [.35, .85], [.9, 1.15], [.6, 1.6], [0, 1.8], [-.7, 1.82], [-1.42, 1.96]], 0], ['touw', [tb, ta]], ['dak', [[1.72, 1.96], [1.2, 1.78], [.5, 1.8], [-.1, 1.88], [-.6, 1.75]], 1]]),
    spoor([['dak', [[-.9, 1.8], [-.2, 1.42], [.5, 1.0], [1.2, 1.2], [1.65, 1.75], [.8, 1.84], [0, 1.88]], 2]]),
    spoor([['grond', [[-30.2, 59.5], [-29.4, 60.0], [-28.4, 59.7], [-27.9, 59.35], [-28.7, 59.3], [-29.5, 59.3]]]]),
    spoor([['grond', [[-5.1, 71.9], [-4.3, 71.6], [-3.6, 72.2], [-3.4, 73.1], [-4.1, 73.3], [-4.8, 72.7]]]]),
    spoor([['grond', [[-18.2, 56.2], [-17.4, 55.8], [-16.9, 56.8], [-17.5, 58.1], [-18.3, 57.4]]]])
  ];
  const E = [[0, 0, 1.2, '#ffffff'], [0, .8, 1.1, '#f3d9cc'], [1, .2, 1.18, '#ffffff'], [2, 0, 1.15, '#f0cfbf'], [2, 1.9, 1.05, '#ffffff'], [3, .5, 1.2, '#ffffff'], [4, 0, 1.15, '#ffe6d6'], [4, 2.4, 1.08, '#eec9b8']].map(([r, s, m, kl], i) => ({ R: LOOP[r], s, m, kl, i, z: 1, v: 0, rust: 1 + i * .9, nog: 0, f: i * 1.7, kijk: 0, noot: i % 3 !== 1 })), n = E.length;
  const kleur = i => E[i % n].kl, kl2 = i => E[floor(i / 2)].kl;

  /* ---- De vormen ---- */
  const romp = los(q => vacht(q, buis([[-.056, -.012, .006, .006], [-.044, -.008, .036, .038], [-.018, 0, .056, .058], [.022, .003, .058, .06], [.062, .001, .05, .052], [.1, .003, .043, .046], [.135, .008, .035, .037], [.16, .014, .024, .026], [.172, .017, .006, .006]]), RUG), n, kleur);
  const kop = los(q => {
    vacht(q, S(.043, 16, 12).scale(.94, .98, 1.12).translate(0, .024, .022), (K, x, y, z, nx, ny, nz) => K.copy(ROOD2).lerp(ROOD, glad(1, .1, ny)).lerp(BUIK, glad(-.25, -.6, ny))); vacht(q, buis([[.04, .014, .031, .029], [.058, .012, .026, .024], [.074, .01, .019, .017], [.087, .009, .012, .011], [.093, .009, .003, .003]], 12), (K, x, y, z, nx, ny) => K.copy(ROOD).lerp(BUIK, glad(.1, -.35, ny)));
    q.geo(S(.0072, 8, 6), '#2a1512', 0, .0135, .092, { schaal: [1.15, .85, .8] }); for (const s of [-1, 1]) {
      q.geo(S(.0145, 10, 8), '#f9eedd', s * .0312, .031, .04, { schaal: [.55, 1.05, 1.1] }); q.geo(S(.0112, 11, 9), '#0f0a0b', s * .0345, .031, .0415, { schaal: [.75, 1, 1] }); q.geo(S(.0032, 6, 5), '#ffffff', s * .0415, .0355, .0455); q.geo(S(.017, 9, 7), '#f7ead6', s * .0165, .004, .052, { schaal: [.95, .8, 1.2] });
      q.geo(new THREE.ConeGeometry(.0135, .042, 9), '#8e3f14', s * .0225, .076, .008, { rz: -s * .22, schaal: [1, 1, .55] }); q.geo(new THREE.ConeGeometry(.0085, .03, 7), '#e9b793', s * .0228, .073, .0125, { rz: -s * .22, schaal: [1, 1, .4] }); for (const [d, h, r] of [[-.004, .034, -.12], [0, .042, .05], [.004, .032, .24]]) q.geo(new THREE.ConeGeometry(.0042, h, 5), '#5e2810', s * (.0285 + d), .093 + h * .3, .006, { rz: -s * (.22 + r) }); } // pluimpjes op de oren
  }, n, kleur);
  const achter = los(q => { vacht(q, S(.04, 12, 10).scale(.62, 1.12, 1.18), (K, x, y, z, nx, ny) => K.copy(ROOD2).lerp(ROOD, glad(1, -.1, ny))); q.geo(new THREE.CapsuleGeometry(.0105, .052, 4, 8), '#a04c1c', 0, -.036, .02, { rx: HP }); q.geo(S(.0125, 8, 6), '#e0b089', 0, -.0375, .05, { schaal: [1, .6, 1.35] }); }, n * 2, kl2);
  const voor = los(q => { q.geo(new THREE.CapsuleGeometry(.0125, .04, 4, 8), '#b4571f', 0, -.02, 0); q.geo(new THREE.CapsuleGeometry(.0088, .024, 4, 8), '#a04c1c', 0, -.05, .006, { rx: -.25 }); q.geo(S(.0105, 8, 6), '#e0b089', 0, -.068, .013, { schaal: [.9, .7, 1.25] }); }, n * 2, kl2);
  const noot = los(q => { q.geo(S(.0165, 10, 8), '#b87a3a', 0, 0, 0, { schaal: [1, 1.2, 1] }); q.geo(S(.0175, 10, 5), '#6d4322', 0, .008, 0, { schaal: [1.05, .75, 1.05] }); q.geo(new THREE.CylinderGeometry(.002, .002, .011, 5), '#4a2c15', 0, .024, 0); }, n);
  const vlek = k.vlekMat ? new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(-HP), k.vlekMat, n) : null; if (vlek) { vlek.frustumCulled = false; romp.add(vlek); } for (const m of [romp, kop, achter]) m.castShadow = true;
  // de staart: een volle pluim die elk beeld buigt. Alle staarten samen zijn één vorm
  const NR = 19, NM = 12, TV = n * NR * NM, tp = new Float32Array(TV * 3), tn = new Float32Array(TV * 3), tk = new Float32Array(TV * 3), tI = [], ruw = new Float32Array(NR * NM), K_ = new THREE.Color();
  for (let i = 0; i < NR; i++) for (let j = 0; j < NM; j++) { const h = (sin(i * 12.99 + j * 78.23) * 43758.55 % 1 + 1) % 1; ruw[i * NM + j] = 1 + (j % 2 ? .17 : -.1) + (h - .5) * .24; }
  for (let e = 0; e < n; e++) { const c = new THREE.Color(E[e].kl); for (let i = 0; i < NR; i++) for (let j = 0; j < NM; j++) { const o = (e * NR + i) * NM + j; K_.copy(ROOD2).lerp(ROOD, .35 + .3 * sin(i * .9)).lerp(PUNT, (j % 2 ? .75 : .05) * glad(1, 7, i)).lerp(ROOD2, j % 2 ? 0 : .35 * (sin(i * 2.7) * .5 + .5)).multiply(c); tk.set([K_.r, K_.g, K_.b], o * 3); if (i < NR - 1) { const j1 = (j + 1) % NM, a = o, b = (e * NR + i) * NM + j1; tI.push(a, b, a + NM, b, b + NM, a + NM); } } }
  const tg = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(tp, 3), aN = new THREE.BufferAttribute(tn, 3); aP.setUsage(THREE.DynamicDrawUsage); aN.setUsage(THREE.DynamicDrawUsage); tg.setAttribute('position', aP); tg.setAttribute('normal', aN); tg.setAttribute('color', new THREE.BufferAttribute(tk, 3)); tg.setAttribute('spil', new THREE.BufferAttribute(new Float32Array(TV * 3), 3)); tg.setIndex(tI);
  const staart = new THREE.Mesh(tg, romp.material); staart.frustumCulled = false; staart.receiveShadow = staart.castShadow = true; romp.add(staart);

  /* ---- Het leven ---- */
  const B = new THREE.Matrix4(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), R_ = new THREE.Matrix4(), NUL = new THREE.Matrix4().makeScale(0, 0, 0), eu = new THREE.Euler(0, 0, 0, 'YXZ'), qu = new THREE.Quaternion(), een = new V3(1, 1, 1), sc = new V3(), p = new V3(), p2 = new V3(), nn = new V3(), tt = new V3(), xx = new V3(), v = new V3(), w = new V3(), OP = new V3(0, 1, 0);
  const lok = (x, y, z, rx, ry, rz) => T.compose(v.set(x, y, z), qu.setFromEuler(eu.set(rx, ry, rz)), een);
  function zet(t, dt) {
    dt = min(dt, .1); for (const e of E) { const maat = VS.t && e.ver_ < 5 ? .001 : e.m; /* in een verhaal zit er nooit een vlak voor de camera */
      const R = e.R; punt(R, e.s, p, nn); const ver = p.distanceTo(camera.position), schrik = ver < 2.6 && !rustig; e.ver_ = ver;
      if (e.nog <= 0) { e.v = max(0, e.v - dt * 7); if (e.v <= .02) { e.v = 0; e.rust -= dt * (schrik ? 6 : 1); if (e.rust <= 0) { e.nog = .7 + 1.9 * ((sin(e.f * 7.3) * .5 + .5)); for (const o of E) if (o !== e && o.R === R) { const voor_ = ((o.s - e.s) % R.L + R.L) % R.L; if (voor_ < e.nog + .5) e.nog = voor_ - .5; } if (e.nog < .35) { e.nog = 0; e.rust = 1; } e.f += 1; e.noot = !e.noot; e.rust = max(e.rust, 0) || 2.6 + 3.4 * (sin(e.f * 3.1) * .5 + .5); } } }
      else { const doel = (schrik ? 2.4 : 1.55) * glad(0, .3, e.nog + .05) + .12; e.v += klem(doel - e.v, -dt * 9, dt * 7); const d = min(e.nog, e.v * dt); e.s += d; e.nog -= d; if (e.nog < 1e-3) e.nog = 0; }
      const zit = e.v < .05 && e.nog <= 0; e.z = klem(e.z + (zit ? dt * 3.4 : -dt * 7), 0, 1); const z = glad(0, 1, e.z), l = 1 - z, fi = e.s / .34 * TAU, g = min(1, e.v / 1.1) * l * (rustig ? .4 : 1);
      punt(R, e.s, p, nn); punt(R, e.s + .07, p2); punt(R, e.s - .07, w); tt.subVectors(p2, w).normalize(); nn.lerp(OP, .15 + .5 * z).normalize(); if (e.tt) { e.tt.lerp(tt, min(1, dt * 14 + .02)); tt.copy(e.tt); } else e.tt = tt.clone(); xx.crossVectors(nn, tt).normalize(); tt.crossVectors(xx, nn).normalize();
      const hop = .055 * max(0, sin(fi)) * g; B.makeBasis(xx, nn, tt).scale(sc.setScalar(maat)).setPosition(p.addScaledVector(nn, hop * e.m)); const tel = t + e.f * 3, eet = z * (e.noot ? 1 : 0), poets = z * (e.noot ? 0 : glad(1.2, 1.6, tel % 5) * (1 - glad(3, 3.4, tel % 5))), adem = .012 * sin(t * 5 + e.i);
      const a = meng(-.05 - .3 * cos(fi) * g, -1.12 + adem - .1 * poets, z), hy = .05 + .002 * z; M.multiplyMatrices(B, lok(0, hy, -.03, a, 0, 0)); R_.copy(M); romp.setMatrixAt(e.i, M); // het lijf draait rond de heupen
      e.kijk += (((sin(tel * .8) + sin(tel * 1.9 + 2)) * .42) * z * (1 - .6 * eet) - e.kijk) * min(1, dt * 9); const knab = eet * sin(t * 21) * .035; M.multiplyMatrices(R_, lok(0, .012, .15, -a * .96 + .18 * eet + .3 * poets + knab + .12 * cos(fi) * g, e.kijk, .1 * sin(tel * .9) * z)); kop.setMatrixAt(e.i, M);
      for (const q of [0, 1]) { const s = q ? 1 : -1; M.multiplyMatrices(B, lok(s * .042, .047 + .003 * z, meng(-.028, -.012, z), .95 * sin(fi + q * .35) * g, s * .12 * z, 0)); achter.setMatrixAt(e.i * 2 + q, M);
        const rx = meng(.95 * sin(fi + 2.5 + q * .4) * g, -.62 * eet - (1.0 + .35 * sin(t * 15 + q)) * poets - .1 * (1 - eet - poets) * z, z); M.multiplyMatrices(R_, lok(s * meng(.026, .024, z), -.02, .118, rx, 0, -s * .3 * max(eet, poets))); voor.setMatrixAt(e.i * 2 + q, M); }
      if (eet > .02) { M.multiplyMatrices(R_, lok(0, -.062, .156, .9, 0, 0)).scale(sc.setScalar(max(.01, eet))); noot.setMatrixAt(e.i, M); } else noot.setMatrixAt(e.i, NUL);
      if (vlek) { M.makeBasis(xx, nn, tt).scale(sc.set(.1 * maat, 1, meng(.17, .125, z) * maat)); w.copy(p).addScaledVector(nn, -hop * e.m + .012); M.setPosition(w); vlek.setMatrixAt(e.i, M); }
      // de staart, in het vlak van lijf en rug: [achter, omhoog]
      { const ca = cos(a), sa = sin(a); let y = hy + (-.004 * ca - -.05 * sa), zz = -.03 + (-.05 * ca) + -.004 * sa, x = 0; const ZW = .16 * sin(t * 2.3 + e.i * 2) * z + .1 * sin(fi * .5) * g, tik = z * glad(.985, 1, sin(tel * 1.3)) * .5, stap = .0192; let o = e.i * NR * NM;
        for (let i = 0; i < NR; i++) { const u = i / (NR - 1), h1 = meng(.35, 1.72, glad(0, .42, u)) - 2.1 * glad(.6, 1, u) + tik * u, h2 = .3 + .28 * sin(u * PI) - .1 * u + .3 * sin(fi - u * 3.2) * g * u, h = meng(h2, h1, z), dz = -cos(h), dy = sin(h), br = (.012 + .038 * glad(0, .36, u) + .006 * sin(u * 9)) * (1 - .95 * glad(.72, 1, u) ** 1.9), dk = br * meng(.8, .92, z), dx = ZW * u;
          for (let j = 0; j < NM; j++, o++) { const b = j / NM * TAU, r = ruw[i * NM + j], ex = sin(b), ey = cos(b); v.set(x + dx * .12 + ex * br * r, y + ey * dk * r * -dz, zz + ey * dk * r * dy); v.applyMatrix4(B); tp[o * 3] = v.x; tp[o * 3 + 1] = v.y; tp[o * 3 + 2] = v.z; v.set(ex * .8, ey * -dz, ey * dy).transformDirection(B); tn[o * 3] = v.x; tn[o * 3 + 1] = v.y; tn[o * 3 + 2] = v.z; }
          y += dy * stap; zz += dz * stap; } }
    } aP.needsUpdate = aN.needsUpdate = true; if (vlek) vlek.instanceMatrix.needsUpdate = true;
  }
  return { zet, E, LOOP };
}
