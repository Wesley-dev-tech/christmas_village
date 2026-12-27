// Het volk op oudejaarsnacht. Iedereen heeft precies een glas vast en in de andere hand een klein gekleurd lichtje, van voor het aftellen tot het einde: champagne, en kinderchampagne voor de kinderen.
// Elk lichtje kiest zelf zijn kleuren, maar wisselt enkel op een tel, en gloeit op de maat op. Voor nul gaan ze bij elke tel samen omhoog, telkens hoger en feller. Na nul zwaaien ze op de mars, 120 tellen per minuut, en springt en danst iedereen.
// Wie met twee staat, draait zich af en toe naar elkaar, klinkt op de tel, neemt een slok en feest dan verder. Een paar is altijd hetzelfde paar, en staat even ver van het gezamenlijke midden: zo raken de glazen elkaar echt.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, atan2, hypot, abs, floor, exp, max, min } = Math, RONDE = 8; // een ronde duurt acht seconden: klinken, een slok, en dan samen feesten
export function maakFeestvolk({ THREE, scene, VS, H, HAND, HEUP, grijp, blik, lacht, stapt, staat, slagen, vijver, uSchaal, kshow, rand, raakvlakken, figuren, inZicht, camera, scherm, schiet, klem, glad, meng, hoogte, vlekMat }) {
  // ---- het glas: zelfde maten als de champagneglazen in de reportage, met weinig vlakken. De oorsprong is waar de hand het vasthoudt
  const N = 460, draai = (P, n = 10) => { const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * 1.2, y * 1.2)), n); g.deleteAttribute('uv'); return g; };
  const glas = new THREE.InstancedMesh(mergeGeometries([draai([[.0001, -.072], [.038, -.077], [.0062, -.07], [.0055, .018], [.018, .036], [.026, .066], [.0295, .11], [.0295, .15], [.027, .19]])]), new THREE.MeshBasicMaterial({ color: '#e4eeff', transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), N);
  const sap = new THREE.InstancedMesh(draai([[.0001, .026], [.014, .037], [.0225, .066], [.0258, .11], [.0262, .15], [.0001, .15]]), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  for (const m of [sap, glas]) { m.frustumCulled = false; m.visible = false; m.count = 0; scene.add(m); } glas.renderOrder = 2; const kG = new THREE.Color('#ffa51c'), kR = new THREE.Color('#ff5a86'); sap.setColorAt(0, kG);
  const vlek = new THREE.InstancedMesh(new THREE.CircleGeometry(.36, 16).rotateX(-PI / 2), vlekMat, 4); vlek.frustumCulled = false; vlek.visible = false; scene.add(vlek); // de schaduw onder het gezin: buiten het plein hebben ze er anders geen, en dan lijken ze te zweven
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), rond = a => atan2(sin(a), cos(a));
  const GLAS = new Set(['menigte', 'praat', 'koopt', 'verkoop', 'kijk', 'kind', 'koud', 'loopt', 'foto', 'gezin']);
  const plek = m => m.soort === 'gezin' ? m.F ? [m.F.x, m.F.z] : null : m.fp ? [m.fp.x, m.fp.z] : m.menigte ? [m.x + m.g.hx * m.d, m.z + m.g.hz * m.d] : [m.x, m.z], richting = m => m.soort === 'gezin' ? m.F.ry : m.fp ? m.fp.ry : m.menigte ? m.ry : m.ry;
  const grond = m => m.menigte ? m.hoogte0 : m.F?.y ?? 0, vrij = (m, k) => !m.ding?.[k] && !(m.ding?.[0] === 'mok') && !(m.ding?.[0] === 'cadeau');
  // ---- de lichtjes: een punt per persoon, met een helder hart en een zachte gloed, net als de lampjes van de schaatsers 's nachts. Alles in een tekenopdracht
  const NS = 640, g_ = new THREE.BufferGeometry(), bij = (n, w) => { const q = new THREE.BufferAttribute(new Float32Array(NS * w), w); q.setUsage(THREE.DynamicDrawUsage); g_.setAttribute(n, q); return q; }, qP = bij('position', 3), qK = bij('kleurL', 4); g_.setDrawRange(0, 0);
  const staven = new THREE.Points(g_, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: { uSchaal },
    vertexShader: `attribute vec4 kleurL; uniform float uSchaal; varying vec3 vK; varying float vH; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); mv.z+=.06; float m=(.2+.2*kleurL.a)*uSchaal/-mv.z, s=clamp(m,uSchaal*.0075,uSchaal*.16); vK=kleurL.rgb*(.3+.8*kleurL.a); vH=.24*step(.02,kleurL.a); gl_Position=projectionMatrix*mv; gl_PointSize=kleurL.a<.01?0.:s; }`,
    fragmentShader: `varying vec3 vK; varying float vH; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float hart=smoothstep(vH,vH*.55,d), g=pow(1.-d,2.4); gl_FragColor=vec4(mix(vK*g*.95,mix(vK,vec3(1.),.45),hart),hart);
      #include <colorspace_fragment>
      }` })); staven.frustumCulled = false; staven.visible = false; staven.renderOrder = 3; scene.add(staven);
  const STAAF = ['#ff9d1c', '#1fb8ff', '#ff3f9e', '#8f5cff', '#1fe88c', '#ff4a24'].map(c => new THREE.Color(c)), kS = new THREE.Color();
  const VROEG = { 12: -18.6, 14: -17.8, 16: -17, 18: -16.2 }; // vier schaatsers rijden al van voor het eerste ijsbeeld aan de lege kant van de baan
  const veer = (A, op, uit) => { const d = A - Math.round(A); return d < 0 ? glad(-op, 0, d) : 1 - glad(0, uit, d); }; // een stoot die precies op de hele seconde bovenaan is
  // de puls van de lichtjes: na nul op elke tel van een halve seconde, met het zware accent op de eerste tel van de maat (twee seconden), en ervoor op elke tel van het aftellen
  const SLAG = [1, .42, .7, .42], pulsOp = A => { if (A < -10.3) return .25 * (.5 + .5 * cos(PI * A)); if (A < 0) return veer(A, .1, .75); const n = floor(A * 2 + .12), d = A - n / 2; return SLAG[((n % 4) + 4) % 4] * glad(-.06, .02, d) * exp(-max(0, d - .02) * 6.5); };
  // waar de lichtjes nu mee bezig zijn. Vier manieren, telkens vier seconden lang, en altijd samen of rij na rij: pompen op elke tel, samen zwaaien, in twee groepen naar elkaar toe zwaaien, en een golf van voor naar achter
  const WIJZE = [2, 0, 1, 0, 3, 2, 1, 3, 2, 0, 3, 1, 2, 0], zwier = (wijs, A, m) => { const tel = 2 * PI * A, z = cos(tel); if (wijs === 2) return [0, .72 + .28 * (.5 + .5 * cos(2 * tel))]; if (wijs === 3) return [.35 * z, .62 + .38 * (.5 + .5 * cos(PI * A - m.rij * PI / 2)) ** 2]; return [z * (wijs === 1 && m.groep_ % 2 ? -1 : 1), .95]; };
  const F = { aan: false, puls: 1, pulsOp, alles: false, sap, glas, staven, veer,
    // wie met wie: iedereen van de menigte die naast elkaar staat, en wie op de markt samen staat. Wie een kind op de schouders heeft, houdt het vast en heeft geen glas en geen staafje
    begin(menigte, mensen, gasten = F.gasten || []) {
      F.aan = true; F.rijders = gasten.filter(m => m.baan); F.gasten = gasten = gasten.filter(m => !m.baan); F.dragers = gasten.filter(m => m.draagt); F.gasten = gasten = gasten.filter(m => !m.draagt).concat(F.dragers); menigte = menigte.filter(m => !m.gast).concat(gasten.flatMap(m => m.draagt ? [m, m.draagt] : [m]), F.rijders); F.menigte = menigte; F.mensen = mensen; for (const m of [...menigte, ...mensen]) { m.fm = null; m.gk = -1; m.sk = -1; m.jong = !!m.kind || m.soort === 'kind'; m.groep_ ??= m.menigte ? m.g.i : (m.stijl || 0) + 3; m.rij ??= 0; }
      for (const m of [...menigte, ...mensen]) if (GLAS.has(m.soort) && !m.op && !m.draagt && !m.tour && !m.schaats && !m.buggy && !m.baan) m.gk = vrij(m, 0) ? 0 : vrij(m, 1) ? 1 : -1;
      for (const g of new Set(menigte.map(m => m.g))) { if (g.leden[0].gast) continue; const L = g.leden.filter(m => m.gk >= 0).sort((a, b) => a.dx - b.dx); for (const gemengd of [0, 1]) for (let i = 0; i + 1 < L.length; i++) if (!L[i].fm && !L[i + 1].fm && (gemengd || !!L[i].jong === !!L[i + 1].jong)) F.paar(L[i], L[i + 1], (g.i * 3 + i) % RONDE); }
      for (const m of mensen) if (m.soort === 'praat' && m.maat && !m.fm && m.gk >= 0 && m.maat.gk >= 0) F.paar(m, m.maat, m.stijl % RONDE);
    },
    // a en b horen bij elkaar. klaar = ze staan al naar elkaar toe als de ronde begint. van = hoeveel tellen ze verschoven zijn
    paar(a, b, van = 0, klaar = false) {
      for (const [m, w] of [[a, b], [b, a]]) m.fm = { maat: w, van, klaar, baas: m === a, tik: -1 };
b.groep_ = a.groep_;
      { const k = vrij(a, 0) && vrij(b, 0) ? 0 : 1; a.gk = b.gk = k; }
    },
    // de extra feestvierders krijgen in elk beeld een nieuwe plaats: P = [[x, z, richting], ...], twee na twee een paar dat samen klinkt
    zetGasten(P, E_ = []) {
      const G = F.gasten || []; const nd = (F.dragers || []).length, ng = G.length - nd; P = P.slice(0, ng); G.forEach((m, i) => { const p = i < ng ? P[i] : E_[i - ng]; F.los(m); if (m.draagt) { m.draagt.schuil = p ? 0 : 1; m.draagt.randN = -1; m.draagt.isWeg = false; m.draagt.px = m.draagt.pz = undefined; } m.randN = -1; m.isWeg = false; m.px = m.pz = undefined; if (!p) { m.schuil = 1; m.x = m.z = 1e6; return; } m.schuil = 0; m.x = p[0]; m.z = p[1]; m.ry = m.kr = p[2]; m.hoogte0 = m.vloer = hoogte(m.x, m.z); m.helt = [-Math.atan((hoogte(m.x, m.z + .3) - hoogte(m.x, m.z - .3)) / .6), Math.atan((hoogte(m.x + .3, m.z) - hoogte(m.x - .3, m.z)) / .6)]; /* op een helling ligt de schaduw mee schuin */ m.dta = 0; m.elleboog?.forEach(e => e.set(0, 0, 0)); m.rij = floor(m.z / 2.2) & 3; m.groep_ = 200 + (i >> 1); });
      for (let i = 0; i + 1 < min(P.length, ng); i += 2) if (P[i][3]) F.paar(G[i], G[i + 1], P[i][3] - 1);
    },
    // vul lege plekken in dit beeld: n paren in de vakken V = [[x0, x1, z0, z1], ...], enkel waar niemand of niets staat, en waar ze het hele beeld lang van kop tot teen te zien zijn. naar = [x, z] waar ze naar kijken, vrij = plekken die leeg blijven [x, z, straal]
    vul(n, V, naar, { ruim = .95, weg = [], dicht = 3.6, begin = [], van = 0, keer = 0, oog = null, kids = 20, schuift = false, enkel = null, poort = false } = {}) {
      F.hinder ||= raakvlakken.map(m => { const g = m.geometry.parameters || {}; return [m.position.x, m.position.z, (m.userData.r || hypot(g.width || 1, g.depth || 1) * .43) + .32]; }).filter(q => q[2] < 9); const L = figuren().filter(q => q[0] < 1e5 && q[1] < 1e5).concat(begin), P = begin.map((q, i) => [q[0], q[1], q[2], i % 2 ? 0 : 1 + (q[3] ?? (i * 3 + van)) % RONDE]), C = rand().C, zie = (x, z) => { const y = hoogte(x, z); let half = 0, ooit = false; for (let c = 0; c < C.length; c++) { const [M_, a, b] = C[c], e = M_.elements; let uit = false, in_ = true; for (const [Y, r] of [[0, .32], [2.3, .32]]) { const w = e[3] * x + e[7] * (y + Y) + e[11] * z + e[15]; if (w < .3) { uit = true; break; } const X = (e[0] * x + e[4] * (y + Y) + e[8] * z + e[12]) / w, Y_ = (e[1] * x + e[5] * (y + Y) + e[9] * z + e[13]) / w, d = r * a / w; if (abs(X) - d > 1.01 || Y > 0 && Y_ < -1.02) { uit = true; break; } if (w < dicht || abs(X) + d > .97 || Y_ < -.96) in_ = false; } if (uit) continue; if (in_) ooit = true; else if (!schuift || c === 0 || c === C.length - 1 || ++half > 3) return false; } return ooit; }; /* schuift: de camera beweegt opzij, dan mag iemand onderweg even door de rand, maar nooit in het eerste of het laatste beeld */
      const mag = (x, z) => (!enkel || enkel(x, z)) && abs(hypot(x, z) - 38) > 1.45 && zie(x, z) && F.hinder.every(q => poort && abs(q[0]) < .1 && q[2] > 2.5 ? !(abs(z - q[1]) < .75 && abs(x) > 2.2 && abs(x) < 4.8) /* onder de poort door kan je staan, enkel de pijlers niet */ : hypot(x - q[0], z - q[1]) > q[2]) && weg.every(q => hypot(x - q[0], z - q[1]) > q[2]) && L.every(q => hypot(x - q[0], z - q[1]) > ruim * .72); let zaad = 7; const lot = () => (zaad = zaad * 16807 % 2147483647) / 2147483647, som = V.reduce((s, v) => s + (v[1] - v[0]) * (v[3] - v[2]), 0);
      const E_ = []; for (let i = 0; i < 5000 && (P.length < n * 2 || E_.length < kids); i++) { let q = lot() * som, v = V[0]; for (const w of V) { v = w; q -= (w[1] - w[0]) * (w[3] - w[2]); if (q <= 0) break; } const x = meng(v[0], v[1], lot()), z = meng(v[2], v[3], lot()), ry = atan2(naar[0] - x, naar[1] - z) + (lot() - .5) * .5, dx = cos(ry) * .34, dz = -sin(ry) * .34; if (i % 9 === 0 && E_.length < kids) { if (mag(x, z)) { E_.push([x, z, ry]); L.push([x, z]); } continue; } if (P.length >= n * 2 || !mag(x - dx, z - dz) || !mag(x + dx, z + dz)) continue; if (keer && oog && lot() < keer) { const a = atan2(oog[0] - x, oog[1] - z) + (lot() - .5) * .9; P.push([x - dx, z - dz, a, 1 + (P.length * 3 / 2 + van) % RONDE], [x + dx, z + dz, a, 0]); L.push([x - dx, z - dz], [x + dx, z + dz]); continue; } /* een deel staat naar elkaar en naar ons gedraaid: zo zie je ook gezichten */ P.push([x - dx, z - dz, ry, 1 + (P.length * 3 / 2 + van) % RONDE], [x + dx, z + dz, ry, 0]); L.push([x - dx, z - dz], [x + dx, z + dz]); }
      F.zetGasten(P, E_); return P.length + E_.length * 2;
    },
    los(m) { if (m.fm) m.fm.maat.fm = null; m.fm = null; },
    stop() { F.aan = false; glas.visible = sap.visible = vlek.visible = staven.visible = false; for (const L of [F.menigte, F.mensen]) for (const m of L || []) { m.fm = null; m.gk = m.sk = -1; m.fp = null; } F.zetGasten([]); F.zetRijders(false); F.hinder = null; },
    // waar het paar in zijn ronde zit
    tel(m) { const f = m.fm; return ((kshow.A + f.van) % RONDE + RONDE) % RONDE; },
    // hoeveel van de houding voor het paar is (0 = juicht en danst gewoon mee)
    deel(m) { const f = m.fm; if (!F.aan || !f || kshow.A < 0 || m.randWeg || f.maat.randWeg || m.inWeg || f.maat.inWeg) return 0; const u = F.tel(m); return (f.klaar ? 1 : u > 6 ? glad(7.2, 8.6, u) : glad(-.8, .6, u)) * (1 - glad(2.6, 3.2, u)) * glad(0, .4, kshow.A); },
    // na de gewone houding: het glas in de hand, en alles wat een paar samen doet
    houding(m, t) {
      m.glas = m.sk = -1; if (F.aan && m.draagt) { // met een kind op de schouders: geen glas, wel mee wiegen en veren, en voorzichtig draaien
        const A = kshow.A, w = (A < 0 ? 1 - glad(-.5, -.25, A) : 1 - glad(54.3, 55, A)), zw = sin(PI * A * (A < 0 ? .5 : 1) + m.f), dub = A < 0 ? veer(A, .2, .5) * glad(-10.5, -9.9, A) : abs(sin(PI * A)); H.zij += .13 * zw * w; H.romp += .2 * zw * w; H.x += cos(H.ry) * .08 * zw * w; H.z -= sin(H.ry) * .08 * zw * w; H.y += .07 * dub * w; return; }
      if (!F.aan || m.gk < 0 || m.soort === 'gezin' && !m.F) return; const k = m.gk, q = k ? 1 : -1, A = kshow.A, s = m.s, p = F.deel(m); m.glas = k; m.kip = 0; if (vrij(m, 1 - k)) m.sk = 1 - k;
      // het glas: voor nul voor de borst, en het gaat met het aftellen mee omhoog. Na nul gaat het de lucht in op de maat
      { const beurt = .5 + .5 * sin(A * PI / 4 + m.f * 2.1), op = A < 0 ? .22 * glad(-10, -1, A) + (.14 + .3 * glad(-4.5, -2.5, A)) * veer(A, .16, .6) * glad(-10.3, -9.9, A) : glad(0, .3, A) * (A < 2.2 ? 1 : meng(.08, 1, glad(.3, .62, beurt))), wieg = sin(A * PI * 2) * .035 * op;
        grijp(k, q * (meng(.17, .32, op) + .11 * sin(klem(op, 0, 1) * PI)) + wieg, /* onderweg naar boven blijft het glas naast het gezicht, nooit ervoor */ meng(1.17, 1.8, op) + .04 * op * cos(A * PI * 4), meng(.29, .13, op), 1); m.palm[k] = 0; }
      if (A < 0) { // voor nul: wiegen, om zich heen kijken en naar de boom wijzen. Vanaf tien veert iedereen op elke tel, telkens hoger
        const w = 1 - glad(-.5, -.25, A), r_ = m.f * 1.7 + m.rij, tien = glad(-10.4, -9.8, A), zw = sin(PI * A / 2 + r_ * .35), kijkt = glad(.35, .75, sin(A * 1.15 + r_ * 2.3)), trap = klem((A + 11) / 10, .1, 1); H.zij += .1 * zw * w; H.romp += (.16 * zw + .3 * kijkt * (m.nr % 2 ? 1 : -1) * (1 - tien)) * w; H.hy += .65 * kijkt * (m.nr % 2 ? 1 : -1) * (1 - tien) * w; H.x += cos(H.ry) * .05 * zw * w; H.z -= sin(H.ry) * .05 * zw * w; H.y += ((m.jong ? .16 : .1) * trap * tien * veer(A, .16, .36) + .025 * abs(sin(PI * A + r_)) * (1 - tien)) * w; }
      if (A > 0) { // na nul staat niemand stil: springen, van links naar rechts dansen of veren op de maat. Per groepje iets anders, en om de vier seconden wisselen
        const w = (1 - p) * glad(0, .3, A) * (1 - glad(54.3, 55, A)), doet = (m.groep_ + floor(A / 4) * 2) % 3, u = m.f % 1 * .12, sp = abs(sin(PI * (A - u * .5))), dub = abs(sin(2 * PI * A)), zw = sin(PI * (A - u)); H.romp += .16 * sin(PI * A + m.f) * w;
        if (doet === 0) H.y += (m.jong ? .24 : .15) * sp * w; else if (doet === 1) { H.zij += .11 * zw * w; H.y += .035 * dub * w; const c = cos(H.ry), n_ = sin(H.ry); H.x += c * .07 * zw * w; H.z -= n_ * .07 * zw * w; } else { H.y += .06 * dub * w; H.buk += .06 * dub * w; H.hz += .1 * zw * w; } }
      if (p > 0) F.klinkt(m, t, p); if (m.sk >= 0) F.zwaait(m, A);
    },
    // het lichtje: hoe hoog, hoe schuin, en waarheen. De zwaai gaat voor iedereen langs dezelfde lijn, ook voor wie zich net naar zijn maat draait
    zwaait(m, A) {
      const k = m.sk, q = k ? 1 : -1, rb = richting(m), pr_ = F.deel(m), d = (H.ry - rb) * (1 - pr_), c = cos(d), n = sin(d); let zij, op; // zij = opzij, van -1 tot 1; op = 0 voor de borst, 1 recht boven de schouder
      if (A < -10.2) { const om = sin(A * .9 + m.rij * 1.3 + m.groep_); zij = .5 * sin(PI * A / 2 + m.rij * .4); op = .06 + .6 * glad(-.1, .7, om) + .06 * cos(PI * A); H.lz += .012 * zij; } // rustig wiegen
      else if (A < -.12) { const nr = Math.round(A), trap = klem((nr + 11) / 10, .1, 1); zij = .12 * (nr % 2 ? 1 : -1) * veer(A, .3, .9); op = .1 * glad(-10, -1, A) + (.48 + .52 * trap) * veer(A, .17, .62) * (nr > -.5 ? 0 : 1); }
      else { const i = max(0, floor(A / 4)), [z1, o1] = zwier(WIJZE[i % 14], A, m), [z0, o0] = i ? zwier(WIJZE[(i - 1) % 14], A, m) : [z1, o1], w = glad(0, .5, A - i * 4), in_ = glad(-.12, .02, A); zij = meng(z0, z1, w) * in_; op = meng(o0, o1, w) * in_; }
      const x = q * (meng(.2, .36, op) + .1 * sin(klem(op, 0, 1) * PI) + .1 * pr_), hx = .1 * zij * op; grijp(k, x + hx * c, meng(1.13, 1.84, op) - .02 * abs(zij) * op, meng(.29, .09, op) + hx * n, 1); m.palm[k] = 0;
      m.zwaaiNu = zij;
    },
    // de schaatsers van oudejaarsavond: tweeentwintig wachten er aan de rand van het ijs, en vanaf twaalf voor nul rijden er elke tel twee weg. Ze schuiven elk in hun eigen vak op de buitenbaan, zodat niemand een ander raakt. Bij nul is het ijs vol
    baan(i, A) { const N_ = 22, om = 2 * PI / N_, j = i % 11, van = VROEG[i] ?? -12 + (j * 2) % 11, d = A - van, psi = i * om, u = klem(d / 1.8, 0, 1); return { van, d, psi, a: psi + (d <= 0 ? 0 : d < 1.6 ? om * d * d / 3.2 : om * (d - .8)), R: meng(6.85, 6.25, u * u * (3 - 2 * u)), v: d <= 0 ? 0 : 6.25 * om * klem(d / 1.6, 0, 1) }; },
    schaatst(m, t) {
      const A = kshow.A, B = F.baan(m.baan - 1, A), rijdt = glad(.05, 1.1, B.v), s = m.s; m.glas = -1; m.d = 0; if (F.ijsLeeg) { m.zicht = 0; m.schuil = 1; m.sk = -1; H.x = H.z = 1e6; return; } m.zicht = 1; m.schuil = 0; m.sk = m.baan & 1;
      staat(m, t); H.x = vijver.x + sin(B.a) * B.R; H.z = vijver.z + cos(B.a) * B.R; H.y = .055; m.vloer = 0; m.hoogte0 = 0; const wacht = B.psi + PI, rij = B.a + PI / 2; H.ry = wacht + rond(rij - wacht) * glad(-.35, .5, B.d);
      if (rijdt > 0) { for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz']) H[n] *= 1 - rijdt; slagen(B.d * PI * .9 + m.f, .75 * rijdt, .35); H.zij = -.07 * rijdt; }
      const k = m.sk, q = k ? 1 : -1, pl = pulsOp(A), op = A < -10.2 ? .1 : A < 0 ? .25 + .6 * veer(A, .17, .62) : .7 + .3 * sin(PI * A + m.baan); grijp(k, q * meng(.24, .42, op), meng(1.12, 1.72, op) + .04 * pl, meng(.28, .08, op), 1); if (rijdt < .9) grijp(1 - k, -q * .2, 1.1, .26, 1 - rijdt); m.palm[k] = 0;
    },
    zetRijders(aan) { F.ijsLeeg = !aan; for (const m of F.rijders || []) { m.schuil = aan ? 0 : 1; m.randN = -1; m.isWeg = false; const B = F.baan(m.baan - 1, kshow.A); m.x = vijver.x + sin(B.a) * B.R; m.z = vijver.z + cos(B.a) * B.R; if (!aan) { m.x = m.z = 1e6; m.px = m.pz = undefined; } } },
    // alles wat een paar samen doet: naar elkaar draaien, klinken op de tel, een slok, en weer terug naar het feest
    klinkt(m, t, p) {
      const A = kshow.A, k = m.gk, q = k ? 1 : -1, s = m.s, f = m.fm, w = f.maat, a = plek(m), b = plek(w); if (!a || !b) return; const u = F.tel(m), dx = b[0] - a[0], dz = b[1] - a[1], D0 = hypot(dx, dz) || 1, ux = dx / D0, uz = dz / D0, th = atan2(dx, dz), gem = (s + w.s) / 2, kind = m.jong !== w.jong;
      const klinkt = glad(.4, .96, u) * (1 - glad(1.1, 1.5, u)), drinkt = glad(1.45, 1.85, u) * (1 - glad(2.1, 2.5, u)), D1 = kind ? .6 : .72 * gem, bij_ = glad(.05, .7, u) * (1 - glad(2.5, 3.15, u)), D = meng(D0, D1, bij_), sch = (D0 - D) / 2;
      for (const n of ['lz', 'romp', 'buk', 'hx', 'hy', 'hz', 'zij']) H[n] *= 1 - p; let open = 0; H.ry += rond(th - H.ry) * p; { const cx = camera.position.x - a[0], cz = camera.position.z - a[1], ver = hypot(cx, cz); if (ver < 12) { open = glad(12, 9, ver); H.ry += klem(rond(atan2(cx, cz) - th), -.75, .75) * p * open; } } /* dicht bij de camera staan ze een beetje open gedraaid: zo zie je hun gezicht en de glazen */ const gaat = sin(bij_ * PI) * glad(.03, .1, abs(D0 - D1)); if (gaat > .02) stapt(m, sch / s, .36, gaat * .45, 0); // kleine pasjes naar elkaar toe en terug
      H.x += ux * sch * p; H.z += uz * sch * p; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, wy = grond(m), by = grond(w), bx = mx + ux * D / 2, bz = mz + uz * D / 2; // waar de ander nu staat
      blik(m, bx, by + 1.6 * w.s - (m.menigte ? wy : 0), bz, p * (1 - .5 * open), 0); if (kind && !m.jong) H.buk += .22 * p * glad(.2, .8, u); if (m.sk < 0) { HAND[1 - k].w *= 1 - p; }
      // het glas: voor de borst, naar het midden op de tel, en dan een slok
      const Y = by * .5 + wy * .5 + (kind ? 1.42 * min(s, w.s) : 1.4 * gem), g = maatVan(m) * .036, hz = m.menigte ? .012 : .045, na = u > 1 ? .02 * sin((u - 1) * 50) * exp(-(u - 1) * 12) : 0, kx = mx - ux * (g + na), kz = mz - uz * (g + na);
      grijp(k, q * .15, 1.18, .29, p); F.naar(m, k, kx - ux * hz, Y - .02, kz - uz * hz, klinkt); m.kip = .1 * klinkt;
      { const L = .228 * maatVan(m) / s; grijp(k, q * .012, 1.45 + .092 * m.kop - L * .85 + (m.menigte ? .17 : 0), .115 * m.kop + (m.menigte ? .05 : -.045) + L * .52, drinkt); } m.kip -= .56 * drinkt; H.hx -= .16 * drinkt; lacht(t, m, p * (1 - drinkt) * .5 * glad(1.1, 1.4, u));
      // het glas tikt: een klein vonkje op de tel
      if (f.baas && u >= 1 && u < 1.25 && f.tik !== floor(A) && camera.position.distanceToSquared(P.set(mx, Y, mz)) < 260) { f.tik = floor(A); P.set(mx, Y + .16, mz); for (let i = 0; i < 5; i++) schiet(P, sin(i * 1.26) * .5, .5 + .3 * cos(i * 2.2), cos(i * 1.26) * .5, i % 2 ? '#fff6dc' : '#ffd77a', .4, .05, 0); }
    },
    // een punt in de wereld, omgerekend naar het bovenlichaam zoals het nu staat
    naar(m, k, x, y, z, w) { if (w <= 0) return; const c = cos(H.ry), n = sin(H.ry), dx = (x - H.x) / m.s, dz = (z - H.z) / m.s, X = dx * c - dz * n, Z = dx * n + dz * c, Y = (y - H.y - (m.menigte ? m.hoogte0 : 0) - .04) / m.s - HEUP, cb = cos(H.buk), sb = sin(H.buk); grijp(k, X, HEUP + Y * cb + Z * sb, Z * cb - Y * sb, w); },
    // de glazen zelf, in een keer getekend. Enkel wie in beeld is
    // de lichtjes: feller en kleuriger naarmate nul dichterbij komt, donker in de adem voor nul, en daarna vol aan tot het einde. Elk lichtje heeft zijn eigen plaats in de rij kleuren, zijn eigen volgorde en zijn eigen tel waarop het wisselt
    tekenLichtjes() {
      const A = kshow.A, O = kshow.S?.opbouw?.(A), I = O?.staf ?? 1, pl = pulsOp(A), tel = A < -10 ? 1 : A < 0 ? min(6, 2 + floor((A + 10) * .5)) : 6, slag = A < 0 ? A : A * 2; F.puls = A < 0 ? 1 : .8 + .45 * pl; let n = 0; const Pp = qP.array, Pk = qK.array;
      for (const L of [F.menigte, F.mensen]) for (const m of L) { if (n >= NS || m.sk < 0 || m.sk === undefined || !m.stafP || m.randWeg || m.inWeg || m.schuil >= 1 || m.menigte && (m.zicht < .5 || VS.leeg) || abs(m.px) > 1e5 || !F.alles && !inZicht(m.px, 1.6 + grond(m), m.pz, 1) || onderRand(m)) continue;
        const e = (m.lnr ??= floor(m.f * 997) % 12), g = slag + e % 4 + 40, b = floor(g / 4), w = glad(0, .3, g - b * 4), st = 1 + e % 5, c1 = STAAF[(e + b * st) % 6 % tel], c0 = STAAF[(e + (b - 1) * st) % 6 % tel], P = m.stafP, h = I * (.42 + .58 * pl); kS.copy(c0).lerp(c1, w); Pp[n * 3] = P.x; Pp[n * 3 + 1] = P.y + .05; Pp[n * 3 + 2] = P.z; Pk[n * 4] = kS.r; Pk[n * 4 + 1] = kS.g; Pk[n * 4 + 2] = kS.b; Pk[n * 4 + 3] = h; m.lichtNu = h; m.kleurNu = (e + b * st) % 6 % tel; n++; }
      g_.setDrawRange(0, n); staven.visible = n > 0; F.aantal = n; if (n) for (const q of [qP, qK]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; }
    },
    teken() {
      staven.visible = false; if (!F.aan) { glas.visible = sap.visible = vlek.visible = false; return; } F.tekenLichtjes(); if (camera.position.y > 40) { glas.visible = sap.visible = vlek.visible = false; return; } let n = 0, v = 0;
      for (const L of [F.menigte, F.mensen]) for (const m of L) { if (m.gk < 0 || m.glas < 0 || !m.glasM || m.randWeg || m.inWeg || m.schuil >= 1 || m.menigte && (m.zicht < .5 || VS.leeg) || n >= N || abs(m.px) > 1e5 || !F.alles && !inZicht(m.px, 1.2 + grond(m), m.pz, 1) || onderRand(m)) continue;
        const g = maatVan(m), w = m.menigte ? 0 : .02; P.set(0, m.menigte ? -.05 : -.07, m.menigte ? 0 : .012).applyMatrix4(m.glasM); M.compose(P, Q.setFromEuler(E.set(m.kip || 0, m.pr, 0, 'YXZ')), S.setScalar(g)).multiply(M2.makeTranslation(0, w, w)); glas.setMatrixAt(n, M); sap.setMatrixAt(n, M); sap.setColorAt(n, m.jong ? kR : kG); n++; }
      for (const m of F.mensen) if (m.soort === 'gezin' && m.F && !m.tour && !m.schaats && v < 4) { const h = (x, z) => hoogte(m.px + x, m.pz + z); vlek.setMatrixAt(v++, M.compose(P.set(m.px, h(0, 0) + .05, m.pz), Q.setFromUnitVectors(S.set(0, 1, 0), new THREE.Vector3(h(-.3, 0) - h(.3, 0), .6, h(0, -.3) - h(0, .3)).normalize()), S.setScalar(m.s))); } vlek.count = v; vlek.visible = v > 0; if (v) vlek.instanceMatrix.needsUpdate = true;
      glas.count = sap.count = n; glas.visible = sap.visible = n > 0; if (!n) return; glas.instanceMatrix.needsUpdate = sap.instanceMatrix.needsUpdate = sap.instanceColor.needsUpdate = true;
    } };
  const onderRand = m => abs(m.px - camera.position.x) + abs(m.pz - camera.position.z) < 9 && S.set(m.px, grond(m) + 1.5 * m.s, m.pz).project(camera).y < -1.02; // wie zelf onder de rand van het beeld staat, steekt er ook geen staafje of glas in
  const maatVan = m => m.jong ? .95 : 1.15;
  return F;
}
