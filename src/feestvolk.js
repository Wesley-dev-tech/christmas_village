// Het volk op oudejaarsnacht. Iedereen heeft precies een glas vast, van voor het aftellen tot het einde: champagne, en kinderchampagne voor de kinderen.
// Na nul juicht en danst iedereen, en wie met twee staat, draait zich naar elkaar, klinkt op de tel, neemt een slok en valt de ander in de armen.
// Een paar is altijd hetzelfde paar. Ze staan even ver van hun gezamenlijke midden: zo raken de glazen elkaar echt, en gaan de armen om de ander heen en niet erdoor.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, atan2, hypot, abs, floor, exp, sqrt } = Math, RONDE = 8; // een ronde duurt acht tellen: klinken, slok, omhelzen, samen feesten
export function maakFeestvolk({ THREE, scene, VS, H, HAND, HEUP, grijp, blik, lacht, stapt, kshow, inZicht, camera, schiet, klem, glad, meng, hoogte, vlekMat }) {
  // ---- het glas: zelfde maten als de champagneglazen in de reportage, met weinig vlakken. De oorsprong is waar de hand het vasthoudt
  const N = 220, draai = (P, n = 10) => { const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * 1.2, y * 1.2)), n); g.deleteAttribute('uv'); return g; };
  const glas = new THREE.InstancedMesh(mergeGeometries([draai([[.0001, -.072], [.038, -.077], [.0062, -.07], [.0055, .018], [.018, .036], [.026, .066], [.0295, .11], [.0295, .15], [.027, .19]])]), new THREE.MeshBasicMaterial({ color: '#e4eeff', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), N);
  const sap = new THREE.InstancedMesh(draai([[.0001, .026], [.014, .037], [.0225, .066], [.0258, .11], [.0262, .15], [.0001, .15]]), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  for (const m of [sap, glas]) { m.frustumCulled = false; m.visible = false; m.count = 0; scene.add(m); } glas.renderOrder = 2; const kG = new THREE.Color('#ffa51c'), kR = new THREE.Color('#ff5a86'); sap.setColorAt(0, kG);
  const vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 16).rotateX(-PI / 2), vlekMat, 4); vlek.frustumCulled = false; vlek.visible = false; scene.add(vlek); // de schaduw onder het gezin: buiten het plein hebben ze er anders geen, en dan lijken ze te zweven
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), rond = a => atan2(sin(a), cos(a));
  const GLAS = new Set(['menigte', 'praat', 'koopt', 'verkoop', 'kijk', 'kind', 'koud', 'loopt', 'foto', 'gezin']), HB = [null, null]; // HB: naar welke kant een elleboog wijst, null = vanzelf
  const plek = m => m.soort === 'gezin' ? m.F ? [m.F.x, m.F.z] : null : m.fp ? [m.fp.x, m.fp.z] : m.menigte ? [m.x + m.g.hx * m.d, m.z + m.g.hz * m.d] : [m.x, m.z], richting = m => m.soort === 'gezin' ? m.F.ry : m.fp ? m.fp.ry : m.menigte ? m.ry : m.ry;
  const grond = m => m.menigte ? m.hoogte0 : m.F?.y ?? 0, vrij = (m, k) => !m.ding?.[k] && !(m.ding?.[0] === 'mok') && !(m.ding?.[0] === 'cadeau');
  const F = { aan: false, alles: false, HB, sap, glas,
    // wie met wie: iedereen van de menigte die naast elkaar staat, en wie op de markt samen staat. Wie een kind op de schouders heeft, houdt het vast en heeft geen glas
    begin(menigte, mensen) {
      F.aan = true; F.menigte = menigte; F.mensen = mensen; for (const m of [...menigte, ...mensen]) { m.fm = null; m.gk = -1; m.jong = !!m.kind || m.soort === 'kind'; }
      for (const m of [...menigte, ...mensen]) if (GLAS.has(m.soort) && !m.op && !m.draagt && !m.tour && !m.schaats && !m.buggy) m.gk = vrij(m, 0) ? 0 : vrij(m, 1) ? 1 : -1;
      for (const g of new Set(menigte.map(m => m.g))) { const L = g.leden.filter(m => m.gk >= 0).sort((a, b) => a.dx - b.dx); for (const gemengd of [0, 1]) for (let i = 0; i + 1 < L.length; i++) if (!L[i].fm && !L[i + 1].fm && (gemengd || !!L[i].jong === !!L[i + 1].jong)) F.paar(L[i], L[i + 1], (g.i * 3 + i) % RONDE); }
      for (const m of mensen) if (m.soort === 'praat' && m.maat && !m.fm && m.gk >= 0 && m.maat.gk >= 0) F.paar(m, m.maat, m.stijl % RONDE);
    },
    // a en b horen bij elkaar. klaar = ze staan al naar elkaar toe als de ronde begint. van = hoeveel tellen ze verschoven zijn, zij = naast elkaar met de arm om de schouder in plaats van borst tegen borst
    paar(a, b, van = 0, zij = a.jong !== b.jong || (van * 5 + (a.nr || 0)) % 3 === 0, klaar = false) {
      for (const [m, w] of [[a, b], [b, a]]) m.fm = { maat: w, van, zij, klaar, baas: m === a, tik: -1 };
      const p = plek(a), q = plek(b); if (!p || !q) return; const th = atan2(q[0] - p[0], q[1] - p[1]), ry = richting(a), l = rond(th + PI / 2 - ry), r = rond(th - PI / 2 - ry); a.fm.kijk = b.fm.kijk = abs(l) < abs(r) ? th + PI / 2 : th - PI / 2; // naast elkaar kijken ze samen naar het feest
      if (zij) for (const m of [a, b]) { const w = m.fm.maat, [mx, mz] = plek(m), [wx, wz] = plek(w), c = m.fm.kijk, x = (wx - mx) * cos(c) - (wz - mz) * sin(c), k = x > 0 ? 0 : 1; if (vrij(m, k)) m.gk = k; } /* het glas zit in de buitenste hand, de binnenste arm gaat om de ander */
      else { const k = vrij(a, 0) && vrij(b, 0) ? 0 : 1; a.gk = b.gk = k; }
    },
    los(m) { if (m.fm) m.fm.maat.fm = null; m.fm = null; },
    stop() { F.aan = false; glas.visible = sap.visible = vlek.visible = false; for (const L of [F.menigte, F.mensen]) for (const m of L || []) { m.fm = null; m.gk = -1; m.fp = null; } },
    // waar het paar in zijn ronde zit
    tel(m) { const f = m.fm; return ((kshow.A + f.van) % RONDE + RONDE) % RONDE; },
    // hoeveel van de houding voor het paar is (0 = juicht en danst gewoon mee)
    deel(m) { const f = m.fm; if (!F.aan || !f || kshow.A < 0 || m.randWeg || f.maat.randWeg || m.inWeg || f.maat.inWeg) return 0; const u = F.tel(m); return (f.klaar ? 1 : glad(0, .5, u)) * (1 - glad(5.6, 6.2, u)) * glad(0, .4, kshow.A); },
    // na de gewone houding: het glas in de hand, en alles wat een paar samen doet
    houding(m, t, vast = 0) {
      m.glas = -1; HB[0] = HB[1] = null; if (!F.aan || m.gk < 0) return; const k = m.gk, q = k ? 1 : -1, A = kshow.A, s = m.s, p = F.deel(m); m.glas = k; m.kip = 0;
      // alleen: voor nul staat het glas voor de borst en gaat het met het aftellen mee omhoog, na nul gaat het de lucht in op de maat
      { const n = floor(A), w = A - n, puls = exp(-w * 4) * glad(0, .12, w), beurt = .5 + .5 * sin(A * PI / 4 + m.f * 2.1), op = A < 0 ? .16 * glad(-10, -1, A) + .1 * puls * (A > -10 ? 1 : 0) : glad(0, .35, A) * (A < 2.2 ? 1 : meng(.28, 1, glad(.3, .62, beurt))), wieg = sin(A * PI + m.f * 6) * .05 * op;
        grijp(k, q * (meng(.17, .32, op) + .11 * sin(klem(op, 0, 1) * PI)) + wieg, /* onderweg naar boven blijft het glas naast het gezicht, nooit ervoor */ meng(1.17, 1.8, op) + .05 * op * abs(sin(A * PI)), meng(.29, .13, op), 1); m.palm[k] = 0; }
      if (p <= 0) return; const f = m.fm, w = f.maat, a = plek(m), b = plek(w); if (!a || !b) return; const u = F.tel(m), dx = b[0] - a[0], dz = b[1] - a[1], D0 = hypot(dx, dz) || 1, ux = dx / D0, uz = dz / D0, th = atan2(dx, dz), gem = (s + w.s) / 2, kind = m.jong !== w.jong;
      const klinkt = glad(.4, .96, u) * (1 - glad(1.1, 1.5, u)), drinkt = glad(1.45, 1.85, u) * (1 - glad(2.1, 2.45, u)), om = glad(2.55, 3.1, u) * (1 - glad(5.4, 5.95, u)), arm = f.zij ? om : glad(2.75, 3.2, u) * (1 - glad(5.1, 5.45, u)), open = glad(2.3, 2.7, u) * (1 - glad(5.55, 6, u)), D1 = kind ? .6 : .72 * gem, D2 = f.zij ? .43 * gem : .35 * gem, naast = f.zij ? glad(2.4, 3, u) * (1 - glad(5.4, 6, u)) : 0;
      const D = meng(meng(D0, D1, glad(.05, .7, u) * (1 - glad(5.4, 6.1, u))), D2, om), zwier = om * .02 * sin(A * PI + f.van), sch = (D0 - D) / 2;
      // de voeten: kleine pasjes naar elkaar toe en terug
      const gaat = om > .02 && om < .98 ? sin(om * PI) : 0; for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz', 'zij']) H[n] *= 1 - p;
      const doel = meng(th, f.zij ? th + rond(f.kijk - th) : th, naast); H.ry += rond(doel - H.ry) * p; if (gaat) stapt(m, sch / s, .36, gaat * .45, 0);
      const e = f.zij ? 0 : -q * .062 * om, fx = sin(th), fz = cos(th), lx = cos(th), lz = -sin(th); H.x += ux * sch * p + lx * e * s + (f.zij ? 0 : lx * zwier * (f.baas ? 1 : -1)); H.z += uz * sch * p + lz * e * s + (f.zij ? 0 : lz * zwier * (f.baas ? 1 : -1));
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, wy = grond(m), by = grond(w), bx = mx + ux * D / 2 - lx * e * w.s, bz = mz + uz * D / 2 - lz * e * w.s; // waar de ander nu staat
      const vrije = 1 - k; HAND[vrije].w *= 1 - p; H.a[vrije] = [-.06, .17, -.3];
      // ze kijken elkaar aan, tot ze elkaar vasthebben
      blik(m, bx, by + 1.6 * w.s - (m.menigte ? wy : 0), bz, p * (1 - om) * (1 - naast), 0); if (kind && !m.jong) H.buk += .22 * p * (1 - om) * glad(.2, .8, u);
      // het glas: voor de borst, naar het midden op de tel, en dan een slok
      const Y = by * .5 + wy * .5 + (kind ? 1.42 * Math.min(s, w.s) : 1.27 * gem), g = maatVan(m) * .036, hz = m.menigte ? .012 : .045, na = u > 1 ? .02 * sin((u - 1) * 50) * exp(-(u - 1) * 12) : 0, kx = mx - ux * (g + na), kz = mz - uz * (g + na);
      grijp(k, q * .15, 1.18, .29, p); F.naar(m, k, kx - ux * hz, Y - .02, kz - uz * hz, klinkt); m.kip = .1 * klinkt;
      { const L = .228 * maatVan(m) / s; grijp(k, q * .012, 1.45 + .092 * m.kop - L * .85 + (m.menigte ? .02 : 0), .115 * m.kop + (m.menigte ? .01 : -.045) + L * .52, drinkt); } m.kip -= .56 * drinkt; H.hx -= .16 * drinkt; if (om < .5) lacht(t, m, p * (1 - drinkt) * .5 * glad(1.1, 1.4, u));
      if (f.zij) { // naast elkaar: de binnenste arm achter de rug van de ander, op zijn schouder. Wie kleiner is, houdt de ander om het middel
        const groot = s > w.s + .001 || abs(s - w.s) < .001 && f.baas, kj = f.kijk, ax = -sin(kj), az = -cos(kj), h = groot ? kind ? 1.22 : 1.36 : 1.06; const v = kind && groot ? -.07 : .07, ac = kind && groot ? .22 : .19; F.naar(m, vrije, bx + ux * v * w.s + ax * ac * w.s, by + h * w.s, bz + uz * v * w.s + az * ac * w.s, om); if (om > .3) HB[vrije] = groot ? [(vrije ? 1 : -1) * .5, .1, -1] : [(vrije ? 1 : -1) * .3, -.6, -1];
        grijp(k, q * .26, meng(1.3, 1.74, .5 + .5 * sin(A * PI / 2 + f.van)), .17, om); H.lz += zwier * 1.6; H.hz += (vrije ? -1 : 1) * .1 * om; H.hx -= .14 * om;
      } else { // borst tegen borst: de arm met het glas over de schouder van de ander, de andere arm onder zijn arm door om zijn rug
        const h = (x, y, z, k_, w_) => F.naar(m, k_, H.x + lx * x * s + fx * z * s, wy + y * s, H.z + lz * x * s + fz * z * s, w_), d = D / s, u_ = (by + 1.335 * w.s - wy) / s - 1.335; // u_ = hoeveel hoger de schouder van de ander is
        grijp(k, q * .46, 1.5, .28, open); grijp(vrije, -q * .44, 1.1, .3, open); h(q * .225, 1.425 + u_, d + .15, k, arm); h(-q * .05, 1.17 + u_ * .6, d + .135, vrije, arm); // eerst de armen open, dan pas eromheen, en bij het loslaten omgekeerd: zo gaat er nooit een hand door de ander
        if (arm > .1) { HB[k] = [q * .9, 1, -.1]; HB[vrije] = [-q, -.35, 0]; } H.buk += .06 * om; H.hz += q * .13 * om; H.hx += .05 * om; H.hy += -q * .12 * om; m.kip *= 1 - om;
      }
      // het glas tikt: een klein vonkje op de tel
      if (f.baas && u >= 1 && u < 1.25 && f.tik !== floor(A) && camera.position.distanceToSquared(P.set(mx, Y, mz)) < 260) { f.tik = floor(A); P.set(mx, Y + .16, mz); for (let i = 0; i < 5; i++) schiet(P, sin(i * 1.26) * .5, .5 + .3 * cos(i * 2.2), cos(i * 1.26) * .5, i % 2 ? '#fff6dc' : '#ffd77a', .4, .05, 0); }
    },
    // een punt in de wereld, omgerekend naar het bovenlichaam zoals het nu staat
    naar(m, k, x, y, z, w) { if (w <= 0) return; const c = cos(H.ry), n = sin(H.ry), dx = (x - H.x) / m.s, dz = (z - H.z) / m.s, X = dx * c - dz * n, Z = dx * n + dz * c, Y = (y - H.y - (m.menigte ? m.hoogte0 : 0) - .04) / m.s - HEUP, cb = cos(H.buk), sb = sin(H.buk); grijp(k, X, HEUP + Y * cb + Z * sb, Z * cb - Y * sb, w); },
    // de glazen zelf, in een keer getekend. Enkel wie in beeld is
    teken() {
      if (!F.aan || camera.position.y > 40) { glas.visible = sap.visible = vlek.visible = false; return; } let n = 0, v = 0;
      for (const L of [F.menigte, F.mensen]) for (const m of L) { if (m.gk < 0 || m.glas < 0 || !m.glasM || m.randWeg || m.inWeg || m.schuil >= 1 || m.menigte && (m.zicht < .5 || VS.leeg) || n >= N || abs(m.px) > 1e5 || !F.alles && !inZicht(m.px, 1.2 + grond(m), m.pz, 1)) continue;
        const g = maatVan(m), w = m.menigte ? 0 : .02; P.set(0, m.menigte ? -.05 : -.07, m.menigte ? 0 : .012).applyMatrix4(m.glasM); M.compose(P, Q.setFromEuler(E.set(m.kip || 0, m.pr, 0, 'YXZ')), S.setScalar(g)).multiply(M2.makeTranslation(0, w, w)); glas.setMatrixAt(n, M); sap.setMatrixAt(n, M); sap.setColorAt(n, m.jong ? kR : kG); n++; }
      for (const m of F.mensen) if (m.soort === 'gezin' && m.F && !m.tour && !m.schaats && v < 4) { const h = (x, z) => hoogte(m.px + x, m.pz + z); vlek.setMatrixAt(v++, M.compose(P.set(m.px, h(0, 0) + .05, m.pz), Q.setFromUnitVectors(S.set(0, 1, 0), new THREE.Vector3(h(-.3, 0) - h(.3, 0), .6, h(0, -.3) - h(0, .3)).normalize()), S.setScalar(m.s))); } vlek.count = v; vlek.visible = v > 0; if (v) vlek.instanceMatrix.needsUpdate = true;
      glas.count = sap.count = n; glas.visible = sap.visible = n > 0; if (!n) return; glas.instanceMatrix.needsUpdate = sap.instanceMatrix.needsUpdate = sap.instanceColor.needsUpdate = true;
    } };
  const maatVan = m => m.jong ? .95 : 1.15;
  return F;
}
