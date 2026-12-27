// Het volk op oudejaarsnacht. Iedereen heeft precies een glas vast en in de andere hand een lichtstaafje, van voor het aftellen tot het einde: champagne, en kinderchampagne voor de kinderen.
// Voor nul gaan de staafjes bij elke tel samen omhoog, telkens hoger en feller. Na nul zwaaien ze op de maat van de mars, 120 tellen per minuut, en juicht en danst iedereen.
// Wie met twee staat, draait zich af en toe naar elkaar, klinkt op de tel, neemt een slok en feest dan verder. Een paar is altijd hetzelfde paar, en staat even ver van het gezamenlijke midden: zo raken de glazen elkaar echt.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, atan2, hypot, abs, floor, exp, max, min } = Math, RONDE = 8; // een ronde duurt acht seconden: klinken, een slok, en dan samen feesten
export function maakFeestvolk({ THREE, scene, VS, H, HAND, HEUP, grijp, blik, lacht, stapt, kshow, rand, raakvlakken, figuren, inZicht, camera, scherm, schiet, klem, glad, meng, hoogte, vlekMat }) {
  // ---- het glas: zelfde maten als de champagneglazen in de reportage, met weinig vlakken. De oorsprong is waar de hand het vasthoudt
  const N = 260, draai = (P, n = 10) => { const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * 1.2, y * 1.2)), n); g.deleteAttribute('uv'); return g; };
  const glas = new THREE.InstancedMesh(mergeGeometries([draai([[.0001, -.072], [.038, -.077], [.0062, -.07], [.0055, .018], [.018, .036], [.026, .066], [.0295, .11], [.0295, .15], [.027, .19]])]), new THREE.MeshBasicMaterial({ color: '#e4eeff', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), N);
  const sap = new THREE.InstancedMesh(draai([[.0001, .026], [.014, .037], [.0225, .066], [.0258, .11], [.0262, .15], [.0001, .15]]), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  for (const m of [sap, glas]) { m.frustumCulled = false; m.visible = false; m.count = 0; scene.add(m); } glas.renderOrder = 2; const kG = new THREE.Color('#ffa51c'), kR = new THREE.Color('#ff5a86'); sap.setColorAt(0, kG);
  const vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 16).rotateX(-PI / 2), vlekMat, 4); vlek.frustumCulled = false; vlek.visible = false; scene.add(vlek); // de schaduw onder het gezin: buiten het plein hebben ze er anders geen, en dan lijken ze te zweven
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), rond = a => atan2(sin(a), cos(a));
  const GLAS = new Set(['menigte', 'praat', 'koopt', 'verkoop', 'kijk', 'kind', 'koud', 'loopt', 'foto', 'gezin']);
  const plek = m => m.soort === 'gezin' ? m.F ? [m.F.x, m.F.z] : null : m.fp ? [m.fp.x, m.fp.z] : m.menigte ? [m.x + m.g.hx * m.d, m.z + m.g.hz * m.d] : [m.x, m.z], richting = m => m.soort === 'gezin' ? m.F.ry : m.fp ? m.fp.ry : m.menigte ? m.ry : m.ry;
  const grond = m => m.menigte ? m.hoogte0 : m.F?.y ?? 0, vrij = (m, k) => !m.ding?.[k] && !(m.ding?.[0] === 'mok') && !(m.ding?.[0] === 'cadeau');
  // ---- de lichtstaafjes: allemaal in een keer getekend. Elk staafje is een vlakje dat naar de camera draait, met een helder hart en een smalle gloed: geen lamp en geen groot doorzichtig vlak
  const NS = 330, g_ = new THREE.InstancedBufferGeometry(), sA = new Float32Array(NS * 3), sB = new Float32Array(NS * 3), sK = new Float32Array(NS * 4), bij = (n, a, w) => { const q = new THREE.InstancedBufferAttribute(a, w); q.setUsage(THREE.DynamicDrawUsage); g_.setAttribute(n, q); return q; }; g_.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g_.setIndex([0, 1, 2, 0, 2, 3]);
  const qA = bij('van', sA, 3), qB = bij('naar', sB, 3), qK = bij('kleurS', sK, 4), uPx = { value: .001 }; g_.instanceCount = 0;
  const staven = new THREE.Mesh(g_, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { uPx },
    vertexShader: `attribute vec3 van,naar; attribute vec4 kleurS; uniform float uPx; varying vec2 vP; varying vec4 vK; varying float vL,vS;
      void main(){ vec3 a=(viewMatrix*vec4(van,1.)).xyz, b=(viewMatrix*vec4(naar,1.)).xyz, d=b-a; float l=length(d); d/=l; float s=max(1.,-a.z*uPx/.021), h=(.03+.055*kleurS.a)*s; vec3 z=cross(d,normalize(a)); float n=length(z); z=n>1e-3?z/n:vec3(1.,0.,0.);
        float y=mix(-h,l+h,position.y); vec3 p=a+d*y+z*position.x*h; p.z+=.03; vP=vec2(position.x*h,y); vL=l; vS=s; vK=kleurS; gl_Position=projectionMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 vP; varying vec4 vK; varying float vL,vS; void main(){ float d=length(vec2(vP.x,vP.y-clamp(vP.y,0.,vL)))/vS, hart=smoothstep(.024,.016,d), q=max(0.,1.-d/(.03+.055*vK.a)); vec3 k=mix(vK.rgb,vec3(1.),.5*smoothstep(.015,.0,d))*hart*max(.1,vK.a)+vK.rgb*q*q*.6*vK.a*(1.-hart); gl_FragColor=vec4(k,hart);
      #include <colorspace_fragment>
      }` })); staven.frustumCulled = false; staven.visible = false; staven.renderOrder = 3; scene.add(staven);
  const STAAF = ['#ffa51c', '#1fb8ff', '#ff3f9e', '#8f5cff', '#1fe88c', '#ff4a24'].map(c => new THREE.Color(c)), kS = new THREE.Color(), LANG = .36;
  const veer = (A, op, uit) => { const d = A - Math.round(A); return d < 0 ? glad(-op, 0, d) : 1 - glad(0, uit, d); }; // een stoot die precies op de hele seconde bovenaan is
  // waar de staafjes nu mee bezig zijn. Vier manieren, telkens vier seconden lang, en altijd samen of rij na rij: pompen op elke tel, samen zwaaien, in twee groepen naar elkaar toe zwaaien, en een golf van voor naar achter
  const WIJZE = [2, 0, 1, 0, 3, 2, 1, 3, 2, 0, 3, 1, 2, 0], zwier = (wijs, A, m) => { const tel = 2 * PI * A, z = cos(tel); if (wijs === 2) return [0, .72 + .28 * (.5 + .5 * cos(2 * tel))]; if (wijs === 3) return [.35 * z, .62 + .38 * (.5 + .5 * cos(PI * A - m.rij * PI / 2)) ** 2]; return [z * (wijs === 1 && m.groep_ % 2 ? -1 : 1), .95]; };
  const F = { aan: false, alles: false, sap, glas, staven, veer,
    // wie met wie: iedereen van de menigte die naast elkaar staat, en wie op de markt samen staat. Wie een kind op de schouders heeft, houdt het vast en heeft geen glas en geen staafje
    begin(menigte, mensen, gasten = F.gasten || []) {
      F.aan = true; F.gasten = gasten; menigte = menigte.filter(m => !m.gast).concat(gasten); F.menigte = menigte; F.mensen = mensen; for (const m of [...menigte, ...mensen]) { m.fm = null; m.gk = -1; m.sk = -1; m.jong = !!m.kind || m.soort === 'kind'; m.groep_ ??= m.menigte ? m.g.i : (m.stijl || 0) + 3; m.rij ??= 0; }
      for (const m of [...menigte, ...mensen]) if (GLAS.has(m.soort) && !m.op && !m.draagt && !m.tour && !m.schaats && !m.buggy) m.gk = vrij(m, 0) ? 0 : vrij(m, 1) ? 1 : -1;
      for (const g of new Set(menigte.map(m => m.g))) { const L = g.leden.filter(m => m.gk >= 0).sort((a, b) => a.dx - b.dx); for (const gemengd of [0, 1]) for (let i = 0; i + 1 < L.length; i++) if (!L[i].fm && !L[i + 1].fm && (gemengd || !!L[i].jong === !!L[i + 1].jong)) F.paar(L[i], L[i + 1], (g.i * 3 + i) % RONDE); }
      for (const m of mensen) if (m.soort === 'praat' && m.maat && !m.fm && m.gk >= 0 && m.maat.gk >= 0) F.paar(m, m.maat, m.stijl % RONDE);
    },
    // a en b horen bij elkaar. klaar = ze staan al naar elkaar toe als de ronde begint. van = hoeveel tellen ze verschoven zijn
    paar(a, b, van = 0, klaar = false) {
      for (const [m, w] of [[a, b], [b, a]]) m.fm = { maat: w, van, klaar, baas: m === a, tik: -1 };
b.groep_ = a.groep_;
      { const k = vrij(a, 0) && vrij(b, 0) ? 0 : 1; a.gk = b.gk = k; }
    },
    // de extra feestvierders krijgen in elk beeld een nieuwe plaats: P = [[x, z, richting], ...], twee na twee een paar dat samen klinkt
    zetGasten(P, naar) {
      const G = F.gasten || []; G.forEach((m, i) => { const p = P[i]; F.los(m); m.randN = -1; m.isWeg = false; m.px = m.pz = undefined; if (!p) { m.schuil = 1; m.x = m.z = 1e6; return; } m.schuil = 0; m.x = p[0]; m.z = p[1]; m.ry = m.kr = p[2]; m.hoogte0 = m.vloer = hoogte(m.x, m.z); m.helt = [-Math.atan((hoogte(m.x, m.z + .3) - hoogte(m.x, m.z - .3)) / .6), Math.atan((hoogte(m.x + .3, m.z) - hoogte(m.x - .3, m.z)) / .6)]; /* op een helling ligt de schaduw mee schuin */ m.dta = 0; m.elleboog?.forEach(e => e.set(0, 0, 0)); m.rij = floor(m.z / 2.2) & 3; m.groep_ = 200 + (i >> 1); });
      for (let i = 0; i + 1 < min(P.length, G.length); i += 2) if (P[i][3]) F.paar(G[i], G[i + 1], P[i][3] - 1);
    },
    // vul lege plekken in dit beeld: n paren in de vakken V = [[x0, x1, z0, z1], ...], enkel waar niemand of niets staat, en waar ze het hele beeld lang van kop tot teen te zien zijn. naar = [x, z] waar ze naar kijken, vrij = plekken die leeg blijven [x, z, straal]
    vul(n, V, naar, { ruim = .95, weg = [], dicht = 3.6, begin = [], van = 0 } = {}) {
      F.hinder ||= raakvlakken.map(m => { const g = m.geometry.parameters || {}; return [m.position.x, m.position.z, (m.userData.r || hypot(g.width || 1, g.depth || 1) * .43) + .32]; }).filter(q => q[2] < 9); const L = figuren().filter(q => q[0] < 1e5 && q[1] < 1e5).concat(begin), P = begin.map((q, i) => [...q, i % 2 ? 0 : 1 + (i * 3 + van) % RONDE]), C = rand().C, zie = (x, z) => { const y = hoogte(x, z); return C.every(([M_, a, b]) => { const e = M_.elements; for (const [Y, r] of [[0, .32], [2.3, .32]]) { const w = e[3] * x + e[7] * (y + Y) + e[11] * z + e[15]; if (w < dicht) return false; const X = (e[0] * x + e[4] * (y + Y) + e[8] * z + e[12]) / w, Y_ = (e[1] * x + e[5] * (y + Y) + e[9] * z + e[13]) / w; if (abs(X) + r * a / w > .97 || Y_ < -.96) return false; } return true; }); };
      const mag = (x, z) => F.hinder.every(q => hypot(x - q[0], z - q[1]) > q[2]) && weg.every(q => hypot(x - q[0], z - q[1]) > q[2]) && L.every(q => hypot(x - q[0], z - q[1]) > ruim * .72) && zie(x, z); let zaad = 7; const lot = () => (zaad = zaad * 16807 % 2147483647) / 2147483647, som = V.reduce((s, v) => s + (v[1] - v[0]) * (v[3] - v[2]), 0);
      for (let i = 0; i < 1600 && P.length < n * 2; i++) { let q = lot() * som, v = V[0]; for (const w of V) { v = w; q -= (w[1] - w[0]) * (w[3] - w[2]); if (q <= 0) break; } const x = meng(v[0], v[1], lot()), z = meng(v[2], v[3], lot()), ry = atan2(naar[0] - x, naar[1] - z) + (lot() - .5) * .5, dx = cos(ry) * .34, dz = -sin(ry) * .34; if (!mag(x - dx, z - dz) || !mag(x + dx, z + dz)) continue; P.push([x - dx, z - dz, ry, 1 + (P.length * 3 / 2 + van) % RONDE], [x + dx, z + dz, ry, 0]); L.push([x - dx, z - dz], [x + dx, z + dz]); }
      F.zetGasten(P); return P.length;
    },
    los(m) { if (m.fm) m.fm.maat.fm = null; m.fm = null; },
    stop() { F.aan = false; glas.visible = sap.visible = vlek.visible = staven.visible = false; for (const L of [F.menigte, F.mensen]) for (const m of L || []) { m.fm = null; m.gk = m.sk = -1; m.fp = null; } F.zetGasten([]); F.hinder = null; },
    // waar het paar in zijn ronde zit
    tel(m) { const f = m.fm; return ((kshow.A + f.van) % RONDE + RONDE) % RONDE; },
    // hoeveel van de houding voor het paar is (0 = juicht en danst gewoon mee)
    deel(m) { const f = m.fm; if (!F.aan || !f || kshow.A < 0 || m.randWeg || f.maat.randWeg || m.inWeg || f.maat.inWeg) return 0; const u = F.tel(m); return (f.klaar ? 1 : glad(0, .5, u)) * (1 - glad(2.6, 3.2, u)) * glad(0, .4, kshow.A); },
    // na de gewone houding: het glas in de hand, en alles wat een paar samen doet
    houding(m, t) {
      m.glas = m.sk = -1; if (!F.aan || m.gk < 0 || m.soort === 'gezin' && !m.F) return; const k = m.gk, q = k ? 1 : -1, A = kshow.A, s = m.s, p = F.deel(m); m.glas = k; m.kip = 0; if (vrij(m, 1 - k)) m.sk = 1 - k;
      // het glas: voor nul voor de borst, en het gaat met het aftellen mee omhoog. Na nul gaat het de lucht in op de maat
      { const beurt = .5 + .5 * sin(A * PI / 4 + m.f * 2.1), op = A < 0 ? .22 * glad(-10, -1, A) + .14 * veer(A, .16, .6) * glad(-10.3, -9.9, A) : glad(0, .3, A) * (A < 2.2 ? 1 : meng(.3, 1, glad(.3, .62, beurt))), wieg = sin(A * PI * 2) * .035 * op;
        grijp(k, q * (meng(.17, .32, op) + .11 * sin(klem(op, 0, 1) * PI)) + wieg, /* onderweg naar boven blijft het glas naast het gezicht, nooit ervoor */ meng(1.17, 1.8, op) + .04 * op * cos(A * PI * 4), meng(.29, .13, op), 1); m.palm[k] = 0; }
      if (p > 0) F.klinkt(m, t, p); if (m.sk >= 0) F.zwaait(m, A);
    },
    // het lichtstaafje: hoe hoog, hoe schuin, en waarheen. De zwaai gaat voor iedereen langs dezelfde lijn, ook voor wie zich net naar zijn maat draait
    zwaait(m, A) {
      const k = m.sk, q = k ? 1 : -1, rb = richting(m), d = H.ry - rb, c = cos(d), n = sin(d); let zij, op; // zij = opzij, van -1 tot 1; op = 0 voor de borst, 1 recht boven de schouder
      if (A < -10.2) { zij = .3 * sin(PI * A / 2); op = .04 + .05 * (.5 + .5 * cos(PI * A)); H.lz += .012 * zij; } // rustig wiegen
      else if (A < -.12) { const nr = Math.round(A), trap = klem((nr + 11) / 10, .1, 1); zij = .12 * (nr % 2 ? 1 : -1) * veer(A, .3, .9); op = .1 * glad(-10, -1, A) + (.48 + .52 * trap) * veer(A, .17, .62) * (nr > -.5 ? 0 : 1); }
      else { const i = max(0, floor(A / 4)), [z1, o1] = zwier(WIJZE[i % 14], A, m), [z0, o0] = i ? zwier(WIJZE[(i - 1) % 14], A, m) : [z1, o1], w = glad(0, .5, A - i * 4), in_ = glad(-.12, .02, A); zij = meng(z0, z1, w) * in_; op = meng(o0, o1, w) * in_; }
      const x = q * (meng(.2, .36, op) + .1 * sin(klem(op, 0, 1) * PI)), hx = .1 * zij * op; grijp(k, x + hx * c, meng(1.13, 1.86, op) - .02 * abs(zij) * op, meng(.29, .09, op) + hx * n, 1); m.palm[k] = 0;
      const sch = .62 * zij * glad(0, .5, op + .15), naar = meng(.34, .06, op), rx = cos(rb) * sch + cos(H.ry) * q * .16 + sin(H.ry) * naar, rz = -sin(rb) * sch - sin(H.ry) * q * .16 + cos(H.ry) * naar, l = hypot(rx, 1, rz); (m.stafD ||= new THREE.Vector3()).set(rx / l, 1 / l, rz / l); m.zwaaiNu = zij;
    },
    // alles wat een paar samen doet: naar elkaar draaien, klinken op de tel, een slok, en weer terug naar het feest
    klinkt(m, t, p) {
      const A = kshow.A, k = m.gk, q = k ? 1 : -1, s = m.s, f = m.fm, w = f.maat, a = plek(m), b = plek(w); if (!a || !b) return; const u = F.tel(m), dx = b[0] - a[0], dz = b[1] - a[1], D0 = hypot(dx, dz) || 1, ux = dx / D0, uz = dz / D0, th = atan2(dx, dz), gem = (s + w.s) / 2, kind = m.jong !== w.jong;
      const klinkt = glad(.4, .96, u) * (1 - glad(1.1, 1.5, u)), drinkt = glad(1.45, 1.85, u) * (1 - glad(2.1, 2.5, u)), D1 = kind ? .6 : .72 * gem, bij_ = glad(.05, .7, u) * (1 - glad(2.5, 3.15, u)), D = meng(D0, D1, bij_), sch = (D0 - D) / 2;
      for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz', 'zij']) H[n] *= 1 - p; H.ry += rond(th - H.ry) * p; const gaat = sin(bij_ * PI) * glad(.03, .1, abs(D0 - D1)); if (gaat > .02) stapt(m, sch / s, .36, gaat * .45, 0); // kleine pasjes naar elkaar toe en terug
      H.x += ux * sch * p; H.z += uz * sch * p; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, wy = grond(m), by = grond(w), bx = mx + ux * D / 2, bz = mz + uz * D / 2; // waar de ander nu staat
      blik(m, bx, by + 1.6 * w.s - (m.menigte ? wy : 0), bz, p, 0); if (kind && !m.jong) H.buk += .22 * p * glad(.2, .8, u); if (m.sk < 0) { HAND[1 - k].w *= 1 - p; }
      // het glas: voor de borst, naar het midden op de tel, en dan een slok
      const Y = by * .5 + wy * .5 + (kind ? 1.42 * min(s, w.s) : 1.27 * gem), g = maatVan(m) * .036, hz = m.menigte ? .012 : .045, na = u > 1 ? .02 * sin((u - 1) * 50) * exp(-(u - 1) * 12) : 0, kx = mx - ux * (g + na), kz = mz - uz * (g + na);
      grijp(k, q * .15, 1.18, .29, p); F.naar(m, k, kx - ux * hz, Y - .02, kz - uz * hz, klinkt); m.kip = .1 * klinkt;
      { const L = .228 * maatVan(m) / s; grijp(k, q * .012, 1.45 + .092 * m.kop - L * .85 + (m.menigte ? .02 : 0), .115 * m.kop + (m.menigte ? .01 : -.045) + L * .52, drinkt); } m.kip -= .56 * drinkt; H.hx -= .16 * drinkt; lacht(t, m, p * (1 - drinkt) * .5 * glad(1.1, 1.4, u));
      // het glas tikt: een klein vonkje op de tel
      if (f.baas && u >= 1 && u < 1.25 && f.tik !== floor(A) && camera.position.distanceToSquared(P.set(mx, Y, mz)) < 260) { f.tik = floor(A); P.set(mx, Y + .16, mz); for (let i = 0; i < 5; i++) schiet(P, sin(i * 1.26) * .5, .5 + .3 * cos(i * 2.2), cos(i * 1.26) * .5, i % 2 ? '#fff6dc' : '#ffd77a', .4, .05, 0); }
    },
    // een punt in de wereld, omgerekend naar het bovenlichaam zoals het nu staat
    naar(m, k, x, y, z, w) { if (w <= 0) return; const c = cos(H.ry), n = sin(H.ry), dx = (x - H.x) / m.s, dz = (z - H.z) / m.s, X = dx * c - dz * n, Z = dx * n + dz * c, Y = (y - H.y - (m.menigte ? m.hoogte0 : 0) - .04) / m.s - HEUP, cb = cos(H.buk), sb = sin(H.buk); grijp(k, X, HEUP + Y * cb + Z * sb, Z * cb - Y * sb, w); },
    // de glazen zelf, in een keer getekend. Enkel wie in beeld is
    // de staafjes: feller en kleuriger naarmate nul dichterbij komt, donker in de adem voor nul, en daarna vol aan tot het einde. staf komt uit de opbouw van het licht
    tekenStaven() {
      const A = kshow.A, O = kshow.S?.opbouw?.(A), I = O?.staf ?? 1; let n = 0; uPx.value = 2 * Math.tan(camera.fov * PI / 360) / max(1, scherm.h) * 1.15; const nr = floor(A), kl = A < -10 ? 1 : A < 0 ? 1 + (nr + 10) * 5 / 9 : 6, tel = min(6, floor(kl + 1e-6)), was = A < -10 || A >= 0 ? tel : max(1, floor(1 + (nr + 9) * 5 / 9 + 1e-6)), w = glad(0, .3, A - nr);
      for (const L of [F.menigte, F.mensen]) for (const m of L) { if (n >= NS || m.sk < 0 || !m.stafP || !m.stafD || m.randWeg || m.inWeg || m.schuil >= 1 || m.menigte && (m.zicht < .5 || VS.leeg) || abs(m.px) > 1e5 || !F.alles && !inZicht(m.px, 1.6 + grond(m), m.pz, 1) || onderRand(m)) continue;
        const i = m.groep_ % 6, l = LANG * (m.jong ? .82 : 1), P = m.stafP, D = m.stafD, o = n * 3; kS.copy(STAAF[i % was]).lerp(STAAF[i % tel], w); sA[o] = P.x - D.x * .06; sA[o + 1] = P.y - D.y * .06; sA[o + 2] = P.z - D.z * .06; sB[o] = P.x + D.x * l; sB[o + 1] = P.y + D.y * l; sB[o + 2] = P.z + D.z * l; sK.set([kS.r, kS.g, kS.b, I], n * 4); n++; }
      g_.instanceCount = n; staven.visible = n > 0; if (n) for (const q of [qA, qB, qK]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; }
    },
    teken() {
      staven.visible = false; if (!F.aan) { glas.visible = sap.visible = vlek.visible = false; return; } F.tekenStaven(); if (camera.position.y > 40) { glas.visible = sap.visible = vlek.visible = false; return; } let n = 0, v = 0;
      for (const L of [F.menigte, F.mensen]) for (const m of L) { if (m.gk < 0 || m.glas < 0 || !m.glasM || m.randWeg || m.inWeg || m.schuil >= 1 || m.menigte && (m.zicht < .5 || VS.leeg) || n >= N || abs(m.px) > 1e5 || !F.alles && !inZicht(m.px, 1.2 + grond(m), m.pz, 1) || onderRand(m)) continue;
        const g = maatVan(m), w = m.menigte ? 0 : .02; P.set(0, m.menigte ? -.05 : -.07, m.menigte ? 0 : .012).applyMatrix4(m.glasM); M.compose(P, Q.setFromEuler(E.set(m.kip || 0, m.pr, 0, 'YXZ')), S.setScalar(g)).multiply(M2.makeTranslation(0, w, w)); glas.setMatrixAt(n, M); sap.setMatrixAt(n, M); sap.setColorAt(n, m.jong ? kR : kG); n++; }
      for (const m of F.mensen) if (m.soort === 'gezin' && m.F && !m.tour && !m.schaats && v < 4) { const h = (x, z) => hoogte(m.px + x, m.pz + z); vlek.setMatrixAt(v++, M.compose(P.set(m.px, h(0, 0) + .05, m.pz), Q.setFromUnitVectors(S.set(0, 1, 0), new THREE.Vector3(h(-.3, 0) - h(.3, 0), .6, h(0, -.3) - h(0, .3)).normalize()), S.setScalar(m.s))); } vlek.count = v; vlek.visible = v > 0; if (v) vlek.instanceMatrix.needsUpdate = true;
      glas.count = sap.count = n; glas.visible = sap.visible = n > 0; if (!n) return; glas.instanceMatrix.needsUpdate = sap.instanceMatrix.needsUpdate = sap.instanceColor.needsUpdate = true;
    } };
  const onderRand = m => abs(m.px - camera.position.x) + abs(m.pz - camera.position.z) < 9 && S.set(m.px, grond(m) + 1.5 * m.s, m.pz).project(camera).y < -1.02; // wie zelf onder de rand van het beeld staat, steekt er ook geen staafje of glas in
  const maatVan = m => m.jong ? .95 : 1.15;
  return F;
}
