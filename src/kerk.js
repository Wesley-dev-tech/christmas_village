// De kerk: deuren die echt opengaan, een warm interieur met kerststal, de torenklok die het uur slaat en de duiven op de rand.
// Alles staat in een groep op de plaats van de toren (0,0,-17.5): voor = +z, het schip ligt op z -2.6 tot -16.2. De beweging hangt enkel af van dt, dus ze klopt ook als een film de tijd per beeld vooruit stapt
import { kerkStal } from './kerkstal.js';
const TAU = Math.PI * 2, klem = (x, a, b) => Math.min(b, Math.max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const POORT = { b: 2.2, h: 3.6 }, HAL = { b: 2.9, h: 4.6 }, VLOER = .2; // de opening in de gevel en de hal erachter, gemeten vanaf de vloer
const VLEUGEL = Math.PI * .545; // zo ver draait een deur open: tegen de zijmuur van de hal
const SLAG = { aanloop: .5, om: 1.7 }; // seconden: de klok komt eerst in beweging, en slaat dan om de 1,7 s
const DUIVEN = 10, VLIEG = 17;

/* ---------- Buitenkant: het dorp bouwt de kerk met deze stukken, zodat er een echte opening in zit ---------- */
const boogPunten = (b, h, y0 = 0, n = 14) => { const r = b / 2, L = [[-r, y0]]; for (let i = 0; i <= n; i++) { const a = Math.PI - i / n * Math.PI; L.push([Math.cos(a) * r, y0 + h - r + Math.sin(a) * r]); } L.push([r, y0]); return L; }; // van links onder over de boog naar rechts onder
export function kerkGevel(THREE, b, steen, donker) {
  const V2 = THREE.Vector2, vorm = (L, gaten = []) => { const s = new THREE.Shape(L.map(p => new V2(...p))); s.holes = gaten.map(g => new THREE.Path(g.map(p => new V2(...p)))); return new THREE.ShapeGeometry(s); };
  const rh = (b_, y0, y1) => [[-b_, y0], [b_, y0], [b_, y1], [-b_, y1]], galm = [-.95, .95].map(x => boogPunten(1.1, 2.8, 10.35, 10).map(([u, y]) => [u + x, y]));
  const vlak = (g, k, hoog, voet, z, ry = 0, x = 0) => { b.geo(g, k, 0, 0, 0); const q = b.vast.at(-1), P = q.attributes.position, C = q.attributes.color; for (let i = 0; i < P.count; i++) { const f = voet + (1 - voet) * klem(P.getY(i) / hoog, 0, 1); C.setXYZ(i, C.getX(i) * f, C.getY(i) * f, C.getZ(i) * f); } };
  const kant = (ry, z, fn) => b.met(0, 0, 0, ry, () => b.met(0, 0, z, 0, fn));
  const boogRing = (r0, r1, d, z, k, x = 0, y0 = VLOER, h0 = POORT.h) => { const a = boogPunten(r0 * 2, h0 + r0 - POORT.b / 2, 0), c = boogPunten(r1 * 2, h0 + r1 - POORT.b / 2, 0).reverse(), s = new THREE.Shape([...a, ...c].map(p => new V2(...p))); b.geo(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), k, x, y0, z); };
  return {
    toren() { // vier muren met galmgaten, vooraan de poort en achteraan de doorgang naar het schip
      for (let i = 0; i < 4; i++) kant(i * Math.PI / 2, 2.5, () => vlak(vorm(rh(2.5, 0, 14), [...galm, ...(i === 0 ? [boogPunten(POORT.b, POORT.h + VLOER)] : i === 2 ? [boogPunten(3.2, 5.1)] : [])]), steen, 14, .75));
      for (const s of [-1, 1]) { b.doos(.35, .7, 5.54, s * 2.595, 0, 0, donker); b.doos(1.4, .7, .35, s * 2.07, 0, 2.595, donker); }
      for (let i = 0; i < 4; i++) b.met(0, 0, 0, i * Math.PI / 2, () => { // de rand onder de galmgaten waar de duiven zitten, met een dun laagje sneeuw
        b.doos(5.56, .09, .5, 0, 10, 2.53, '#aaa0a4'); b.sneeuw(3.8, .05, .3, 0, 10.075, 2.62);
        for (const x of [-.95, .95]) { const a = boogPunten(1.1, 2.8, 10.35, 10), c = boogPunten(1.36, 3.02, 10.26, 10).reverse(); b.geo(new THREE.ExtrudeGeometry(new THREE.Shape([...a, ...c].map(p => new V2(...p))), { depth: .06, bevelEnabled: false }), '#efe6dc', x, 0, 2.5); b.doos(1.3, .12, .16, x, 10.24, 2.52, '#efe6dc'); for (let l = 0; l < 4; l++) b.doos(1.12, .03, .1, x, 10.62 + l * .5, 2.44, '#5a4c56', { rx: .5 }); }
      });
      { const g = new THREE.BoxGeometry(4.7, 3.5, 4.7).translate(0, 11.85, 0), I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; b.geo(g, '#a8672c', 0, 0, 0, {}, 'licht'); } // de klokkenkamer: warm verlicht, van binnen gezien
      // het portaal: twee bogen in elkaar, zuiltjes ernaast en een trede met sneeuw
      boogRing(1.1, 1.3, .13, 2.48, '#efe6dc'); boogRing(1.3, 1.5, .2, 2.48, '#d3c8c0'); boogRing(1.5, 1.58, .25, 2.48, '#efe6dc');
      for (const s of [-1, 1]) { b.cil(.075, .075, 2.1, s * 1.2, .42, 2.66, '#e4dad0', 10); b.cil(.075, .12, .1, s * 1.2, .32, 2.66, '#cfc4bc', 10); b.doos(.26, .14, .22, s * 1.2, .2, 2.64, '#cfc4bc'); b.cil(.13, .08, .16, s * 1.2, 2.5, 2.65, '#efe6dc', 10); }
      for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; b.geo(new THREE.SphereGeometry(.15, 8, 6), '#f2f6ff', Math.cos(a) * 1.62, 2.7 + Math.sin(a) * 1.62, 2.62, { schaal: [1.5, .5, .8], rz: a - Math.PI / 2 }); }
      b.doos(3.4, .2, 1.4, 0, 0, 3, '#a9a4b0'); // even groot als vroeger: er loopt iemand vlak langs
    },
    schip() { // achterwand, zijwanden en de twee stukken gevel naast de toren
      const w = 4.1, d = 6.8, z = -9.4; b.met(0, 0, z, 0, () => {
        for (const s of [1, -1]) kant(s * Math.PI / 2, w, () => vlak(vorm(rh(d, 0, 6)), steen, 6, .75)); kant(Math.PI, d, () => vlak(vorm(rh(w, 0, 6)), steen, 6, .75)); kant(0, d, () => vlak(vorm(rh(w, 0, 6), [boogPunten(3.2, 5.1)]), steen, 6, .75));
        for (const s of [-1, 1]) { b.doos(.3, .6, 14, s * 4.15, 0, 0, donker); b.doos(1.9, .6, .3, s * 3.35, 0, 6.85, donker); } b.doos(8.6, .6, .3, 0, 0, -6.85, donker); for (const ry of [0, Math.PI]) kant(ry, 6.75, () => b.geo(vorm([[-4.1, 6], [4.1, 6], [0, 10.4]]), steen, 0, 0, 0)); // geveltoppen, onder open: daar zit het houten dak
      });
    }
  };
}

/* ---------- Binnenkant en alles wat beweegt ---------- */
export function maakKerk(o) {
  const { THREE, scene, camera, uTijd, stuiter, sfeer } = o, V3 = THREE.Vector3, C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const root = new THREE.Group(); root.position.set(0, 0, -17.5); scene.add(root); const binnen = new THREE.Group(); binnen.visible = false; root.add(binnen);

  /* Deurvleugels: planken, ijzeren scharnieren, nagels, een ring en een halve krans. Het scharnier zit op x = +-1.1 */
  const uOpen = { value: 0 }, deurMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  deurMat.onBeforeCompile = s => { s.uniforms.uOpen = uOpen; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOpen;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.42)*uOpen*(.34+.4*max(0.,normal.z));'); }; deurMat.customProgramCacheKey = () => 'kerkdeur';
  const vleugels = [-1, 1].map(s => {
    const S = stapel(THREE), r = POORT.b / 2 - .012, hB = POORT.h - POORT.b / 2, top = x => hB + Math.sqrt(Math.max(0, r * r - x * x)), hout = ['#74302a', '#6a2a26', '#7c362e', '#652724']; // x = afstand tot het midden van de poort, de vleugel zelf loopt van x 0 (midden) tot r (scharnier)
    const X = x => s * (x - POORT.b / 2); // plaats ten opzichte van het scharnier
    const N = 5; for (let i = 0; i < N; i++) { const a = i / N * r + .006, c = (i + 1) / N * r - .006, L = [[a, 0], [c, 0]]; for (let k = 0; k <= 5; k++) { const x = meng(c, a, k / 5); L.push([x, top(x)]); } const v = new THREE.Shape(L.map(([x, y]) => new THREE.Vector2(X(x), y))); S.voeg(new THREE.ExtrudeGeometry(v, { depth: .085, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 1 }), (x, y) => { const f = .78 + .22 * klem(y / 1.2, 0, 1) + .07 * Math.sin(y * 9 + i * 2.1) * Math.sin(y * 3.7 + i); return C(hout[i % 4]).map(q => q * f); }, 0, 0, -.045); }
    S.doos(.02, hB + r * .92, .07, X(.0) + s * -.004, 0, 0, '#3b1618'); // sluitnaad
    for (const z of [.052, -.06]) for (const y of [.62, 1.62, 2.55]) { // scharnieren met krul
      const L = .82, q = Math.sign(z), x0 = X(r); for (let i = 0; i < 8; i++) { const u = i / 8; S.doos(L / 8 + .004, .1 * (1 - .5 * u), .014, x0 - s * (u + .0625) * L, y - .05 * (1 - .5 * u), z, '#2a2830', { gl: -.5 }); }
      for (const t of [-1, 1]) S.voeg(new THREE.TorusGeometry(.055, .011, 5, 14, Math.PI * 1.5).rotateZ(t > 0 ? -1.2 : 1.2 - Math.PI * 1.5), '#2a2830', x0 - s * (L * .82), y + t * .072, z, {}); S.voeg(new THREE.ConeGeometry(.035, .11, 6).rotateZ(s * Math.PI / 2), '#2a2830', x0 - s * (L + .04), y, z);
      for (let i = 0; i < 5; i++) S.bol(.017, x0 - s * (.08 + i * .16), y, z + q * .009, '#5a5866', 6, 5);
    }
    for (const q of [1, -1]) { S.voeg(new THREE.CylinderGeometry(.06, .06, .02, 14).rotateX(Math.PI / 2), '#3a3740', X(.16), 1.12, q * .062); S.voeg(new THREE.TorusGeometry(.075, .013, 6, 18), '#8f7a4a', X(.16), 1.04, q * .085); }
    for (let i = 0; i < 4; i++) for (const y of [.18, .95, 1.95]) S.bol(.014, X(.1 + i * .27), y, .054, '#4a4854', 6, 5);
    { // halve krans, met rode besjes, gouden balletjes en een halve strik onderaan: dicht vormen ze samen een ronde krans
      const cy = 2.36, R = .46; for (let i = 0; i < 46; i++) { const a = (i + .5) / 46 * Math.PI, x = Math.sin(a) * R, y = cy + Math.cos(a) * R, h = i * 2.4; for (const k of [0, 1]) { const g = new THREE.ConeGeometry(.045, .2, 5).rotateX(Math.sin(h + k * 2) * .9 + .9 * (k ? 1 : -1)).rotateZ(-a - Math.PI / 2 + Math.cos(h * 1.3 + k) * .75), d = Math.sin(h * 1.7) * .05; const xx = Math.max(.035, x + Math.sin(a) * d); S.voeg(g, ['#1f5a3c', '#2a6d49', '#184a31'][(i + k) % 3], X(xx), y + Math.cos(a) * d, .11 + .02 * k); } if (i % 5 === 2) S.bol(.034, X(x + .02), y, .185, i % 10 === 2 ? '#d8263a' : '#e8b54a', 8, 6); }
      S.voeg(new THREE.SphereGeometry(.1, 10, 8).scale(1.1, .72, .4), '#c81f34', X(.12), cy - R - .02, .2); S.voeg(new THREE.BoxGeometry(.07, .3, .02).rotateZ(s * .28), '#c81f34', X(.1), cy - R - .2, .19); S.voeg(new THREE.SphereGeometry(.045, 8, 6).scale(.7, 1, .7), '#e8465a', X(.035), cy - R - .02, .225); }
    const m = new THREE.Mesh(S.klaar(false), deurMat); m.receiveShadow = true; const g = new THREE.Group(); g.position.set(s * POORT.b / 2, VLOER + .005, 2.24); g.add(m); root.add(g); g.kant = s; return g;
  });

  /* Warm licht dat naar buiten valt: op de trede, op de sneeuw en rond de poort */
  const lichtMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), schijn = (() => {
    const p = [], k = [], ix = [], rij = (y, z0, z1, b0, b1, s0, s1, n = 10) => { const m = 14, v = p.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, z = meng(z0, z1, u), b = meng(b0, b1, u); for (let j = 0; j <= m; j++) { const q = j / m * 2 - 1, f = Math.cos(q * Math.PI / 2) ** 1.6 * meng(s0, s1, u) * (1 - glad(.55, 1, u) * (s1 < .05 ? 1 : 0)); p.push(q * b, y, z); k.push(1 * f, .5 * f, .17 * f); if (i < n && j < m) { const a = v + i * (m + 1) + j; ix.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); } } } };
    rij(.215, 2.5, 3.69, 1.25, 1.55, .85, .7, 4); rij(.13, 3.72, 11.4, 1.5, 3.9, .75, .0, 14);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, lichtMat); m.visible = false; root.add(m); return m; })();

  /* De klok achter de galmgaten */
  const klokMat = new THREE.MeshBasicMaterial({ vertexColors: true }), klok = new THREE.Group(), klepel = new THREE.Group(); {
    const S = stapel(THREE), brons = (x, y, z, nx, ny, nz) => { const l = .3 + .7 * Math.max(0, .55 + .45 * Math.abs(nz) + .2 * ny) * (.8 + .2 * Math.sin(y * 40)); return C('#8a5a26').map(q => q * l); };
    const P = [[.0, 0], [.2, -.02], [.27, -.1], [.3, -.3], [.36, -.6], [.47, -.86], [.62, -1.02], [.66, -1.1], [.6, -1.11], [.5, -.98], [0, -.4]].map(p => new THREE.Vector2(...p)).reverse(); S.voeg(new THREE.LatheGeometry(P, 32), brons, 0, -.22, 0);
    S.voeg(new THREE.TorusGeometry(.12, .035, 6, 14), '#4a3016', 0, -.16, 0); klok.add(new THREE.Mesh(S.klaar(false), klokMat)); const K = stapel(THREE); K.cil(.025, .035, 1, 0, -1.28, 0, '#2c2026', 8); K.bol(.1, 0, -1.3, 0, '#2c2026', 10, 8); klepel.add(new THREE.Mesh(K.klaar(false), klokMat)); klok.add(klepel);
    const B = stapel(THREE); B.doos(4.6, .2, .24, 0, 12.98, 0, '#4a2f20'); B.doos(.2, .2, 4.6, 0, 13.12, 0, '#4a2f20'); root.add(new THREE.Mesh(B.klaar(false), klokMat)); klok.position.set(0, 13, 0); root.add(klok); }
  const slag = { n: 0, t: 1e9, klank: false };
  const klokHoek = () => { if (slag.t > 1e8) return 0; const eind = SLAG.aanloop + (slag.n - 1) * SLAG.om, A = .5 * glad(0, SLAG.aanloop + .15, slag.t) * Math.exp(-Math.max(0, slag.t - eind) / 2.4); return A * Math.cos(Math.PI * (slag.t - SLAG.aanloop) / SLAG.om); };
  function zetKlokT(dt) {
    if (slag.t > 1e8) return; slag.t += dt; const eind = SLAG.aanloop + (slag.n - 1) * SLAG.om; if (slag.t > eind + 14) { slag.t = 1e9; klok.rotation.set(0, 0, 0); klepel.rotation.set(0, 0, 0); return; }
    const h = klokHoek(); klok.rotation.x = h; const s = slag.t; slag.t -= .22; klepel.rotation.x = (klokHoek() - h) * 1.1; slag.t = s; // de klepel komt altijd net iets later
    if (slag.vers && slag.t >= SLAG.aanloop) { slag.vers = false; if (duif.t > 1e8) duif.t = slag.t - SLAG.aanloop; } // bij de eerste slag vliegen de duiven op
  }

  /* Duiven: een lijf en per kant twee stukken vleugel. Elke baan is een vaste formule van de tijd */
  const duif = { t: 1e9, rust: 0 }, duifMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, emissive: '#a9aec4', emissiveIntensity: .5 }); duifMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=diffuseColor.rgb;'); }; duifMat.customProgramCacheKey = () => 'duif';
  const vogels = (() => {
    const L = stapel(THREE), wit = (x, y, z, nx, ny) => { const f = .84 + .16 * glad(-.6, .5, ny); return [f, f, f * 1.01]; };
    L.voeg(L.slang([[0, .012, -.19, .012, .012], [0, .006, -.15, .035, .022], [0, 0, -.07, .062, .055], [0, 0, .03, .08, .078], [0, .02, .1, .066, .07], [0, .058, .148, .042, .046], [0, .095, .172, .037, .04], [0, .108, .2, .035, .034], [0, .102, .228, .018, .018], [0, .1, .238, .004, .004]], 26, 12, { zij: [1, 0, 0] }), wit);
    { const g = new THREE.BufferGeometry(), p = [], ix = []; for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; p.push(u * .035, .012, -.13, u * .085, .016 - .01 * u * u, -.33 + .02 * u * u - (i % 2) * .008); if (i < 6) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); L.voeg(g, (x, y, z) => { const f = meng(.8, .95, glad(-.33, -.2, z)); return [f, f, f]; }); } // staart
    L.voeg(new THREE.ConeGeometry(.011, .04, 6).rotateX(Math.PI / 2 + .25), '#d98f7a', 0, .095, .25); const PO = stapel(THREE); for (const s of [-1, 1]) { L.bol(.0085, s * .031, .114, .205, '#241a1e', 6, 5); PO.cil(.006, .006, .07, s * .03, -.135, .0, '#d98f7a', 5); for (const h of [-.5, 0, .5]) PO.voeg(new THREE.CylinderGeometry(.004, .004, .05, 4).rotateX(Math.PI / 2).translate(0, 0, .02).rotateY(h), '#d98f7a', s * .03, -.133, 0); }
    const vleugel = (s, buiten) => { const g = new THREE.BufferGeometry(), p = [], k = [], ix = [], n = 8, l = buiten ? .27 : .2; for (let i = 0; i <= n; i++) { const u = i / n, x = u * l, voor = buiten ? .085 - .16 * u ** 1.6 : .07 + .018 * Math.sin(u * 3.1), achter = buiten ? meng(-.12, -.115, u) - .05 * u * (1 - u) + (i % 2 ? .02 * u : 0) : -.1 - .02 * Math.sin(u * 3) + (i % 2 ? .008 : 0), smal = buiten && i === n ? 1 : 0; for (let j = 0; j <= 3; j++) { const w = j / 3; p.push(s * x, .022 * Math.sin(w * Math.PI) * (1 - .5 * u), meng(voor, smal ? voor - .035 : achter, w)); const f = .98 - .16 * w * (buiten ? .6 + .4 * u : .7) - (i % 2 ? .035 : 0); k.push(f, f, f * 1.01); if (i < n && j < 3) { const a = i * 4 + j; s > 0 ? ix.push(a, a + 1, a + 4, a + 4, a + 1, a + 5) : ix.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } } }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const maak = g => { const m = new THREE.InstancedMesh(g, duifMat, DUIVEN); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; root.add(m); return m; };
    return { lijf: maak(L.klaar(false)), poot: maak(PO.klaar(false)), deel: [-1, 1].map(s => ({ s, in: maak(vleugel(s, false)), uit: maak(vleugel(s, true)) })) };
  })();
  const PLEKKEN = [[0, -1.72, .95], [0, -1.18, -1.15], [0, -.28, 1.25], [0, .3, -1.05], [0, 1.45, 1.1], [1, -1.5, -1.2], [1, -.2, 1.0], [1, 1.2, 1.3], [3, .6, -1.1], [3, 1.6, 1.0]].map(([kant, x, kijk], i) => { // kant 0 = voor, 1 = rechts, 3 = links
    const a = kant * Math.PI / 2, r = 2.68, px = Math.cos(a) * x + Math.sin(a) * r, pz = -Math.sin(a) * x + Math.cos(a) * r, w = n => Math.abs(Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
    return { p: new V3(px, 10.3, pz), ry: a + kijk, a: Math.atan2(px, pz), r: Math.hypot(px, pz), R: 7 + 2.6 * w(1), H: 3.4 + 4 * w(2), weg: .04 + .62 * w(3), T: VLIEG - 1.2 + 2.4 * w(4), f: w(5) * TAU, F: 4.1 + .7 * w(6), s: 1.26 + .14 * w(7), ronden: 2 }; });
  const vP = [new V3(), new V3(), new V3()], vV = new V3(), vA = new V3(), M = new THREE.Matrix4(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), sch = new V3();
  function duifPlek(d, t, uit) { // van de rand omhoog, twee ronden rond de toren, en terug op dezelfde plek
    if (t <= 0 || t >= d.T) return uit.copy(d.p); const op = glad(0, 2.3, t), neer = 1 - glad(d.T - 3.4, d.T, t), e = op * neer, x = t / d.T, k = .17, s = x < k ? x * x / (2 * k) : x > 1 - k ? 1 - k - (1 - x) ** 2 / (2 * k) : x - k / 2, a = d.a + TAU * d.ronden * s / (1 - k);
    const R = d.r + (d.R - d.r) * e + e * (.8 * Math.sin(t * .7 + d.f) + .5 * Math.sin(t * 1.23 + d.f * 2)), y = d.p.y + d.H * Math.pow(e, 1.25) + e * (.7 * Math.sin(t * .53 + d.f * 1.7) + .25 * Math.sin(t * 1.7 + d.f)) + .35 * Math.sin(Math.PI * klem(t / .7, 0, 1)) * (1 - e); return uit.set(Math.sin(a) * R, y, Math.cos(a) * R);
  }
  function zetDuiven(dt) {
    const g = duif; g.rust += dt; if (g.t < 1e8) { g.t += dt; if (g.t > VLIEG + 4) g.t = 1e9; } const ver = camera.position.distanceTo(root.position), aan = ver < 120; vogels.lijf.visible = vogels.poot.visible = aan; for (const v of vogels.deel) v.in.visible = v.uit.visible = aan; if (!aan) return;
    PLEKKEN.forEach((d, i) => {
      const t = g.t - d.weg, vliegt = g.t < 1e8 && t > 0 && t < d.T; let w, slaat = 0, glijdt = 0, fase = 0, intrek = 0; E.set(0, 0, 0);
      if (vliegt) {
        duifPlek(d, t, vP[1]); duifPlek(d, t - .06, vP[0]); duifPlek(d, t + .06, vP[2]); vV.subVectors(vP[2], vP[0]).divideScalar(.12); vA.copy(vP[2]).add(vP[0]).addScaledVector(vP[1], -2).divideScalar(.0036); const v = Math.hypot(vV.x, vV.z), koers = Math.atan2(vV.x, vV.z), los = glad(.1, .9, t) * (1 - glad(d.T - .7, d.T - .05, t)), dwars = v > .1 ? (vA.x * vV.z - vA.z * vV.x) / v : 0;
        let dh = koers - d.ry; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const land = glad(d.T - 1.5, d.T - .35, t) * (1 - glad(d.T - .25, d.T, t)); E.y = d.ry + dh * los; E.x = -klem(Math.atan2(vV.y, Math.max(2, v)), -.5, .8) * los * .75 - .62 * land - .3 * (1 - glad(.2, 1, t)) * glad(0, .1, t); E.z = -klem(Math.atan2(dwars, 9.8), -.75, .75) * los;
        w = glad(0, .22, t) * (1 - glad(d.T - .28, d.T, t)); const ritme = (t * .42 + d.f) % 1, zweef = glad(.5, .58, ritme) * (1 - glad(.93, 1, ritme)) * glad(2.6, 3.4, t) * (1 - glad(d.T - 3.6, d.T - 2.6, t)) * (1 - glad(.6, 2, vV.y)); intrek = glad(.4, 1.1, t) * (1 - glad(d.T - 1.6, d.T - .7, t)); slaat = w * (1 - zweef) * (1 + .25 * land + .2 * (1 - glad(.6, 1.6, t))); glijdt = zweef; fase = TAU * d.F * t; vP[1].y += .02 * Math.sin(fase + 2.4) * slaat;
      } else { // zitten: af en toe een ander kantje op kijken, een buiging, een schud met de vleugels
        const q = g.rust * .11 + d.f, n = Math.floor(q), u = q - n, h = k => Math.abs(Math.sin((n + k) * 7.13 + i * 3.1) * 991.7) % 1 - .5, na = g.t < 1e8 && t >= d.T ? glad(0, 1.5, t - d.T) : 1; vP[1].copy(d.p); E.y = d.ry + na * .5 * meng(h(0), h(1), glad(.86, .93, u)); vP[1].y += .025 * Math.sin(glad(.86, .93, u) * Math.PI); const buig = h(2) > .1 ? glad(.3, .34, u) * (1 - glad(.4, .45, u)) : 0; E.x = .06 * Math.sin(g.rust * .9 + d.f) * .3 + buig * .4 * Math.abs(Math.sin((u - .3) * 45)) + .05; w = h(3) > .3 ? .2 * glad(.6, .62, u) * (1 - glad(.65, .68, u)) : 0; slaat = w * .8; fase = g.rust * 34;
      }
      sch.setScalar(d.s); M.compose(vP[1], Q.setFromEuler(E), sch); vogels.lijf.setMatrixAt(i, M); { const p = 1 - .75 * intrek; vogels.poot.setMatrixAt(i, M1.makeScale(1, p, 1).setPosition(0, -.02 * intrek, -.05 * intrek).premultiply(M)); } // in de vlucht trekken ze hun pootjes in
      for (const { s, in: a, uit: b } of vogels.deel) { // gevouwen: het binnenstuk naar achteren langs het lijf, het buitenstuk er weer overheen
        const op = Math.sin(fase) * .82 * slaat + .2 * glijdt + .12 * w, op2 = Math.sin(fase - 1.05) * .75 * slaat + .06 * glijdt - .1 * w; E.set(meng(-.16, 0, w), s * meng(1.36, .03, w), s * meng(-1.36, op, w), 'ZYX'); M2.compose(vV.set(s * meng(.064, .05, w), meng(.03, .04, w), meng(.085, .035, w)), Q.setFromEuler(E), vA.set(meng(.92, 1, w), 1, meng(.78, 1, w))).premultiply(M); a.setMatrixAt(i, M2);
        E.set(0, s * meng(.1, .1 + .16 * glijdt, w), s * meng(-.06, op2, w), 'ZYX'); M1.compose(vV.set(s * meng(.13, .195, w), meng(.006, .002, w), meng(.012, 0, w)), Q.setFromEuler(E), vA.set(meng(.62, 1, w), 1, meng(.62, 1, w))).premultiply(M2); b.setMatrixAt(i, M1); }
      E.order = 'YXZ';
    });
    vogels.lijf.instanceMatrix.needsUpdate = vogels.poot.instanceMatrix.needsUpdate = true; for (const v of vogels.deel) v.in.instanceMatrix.needsUpdate = v.uit.instanceMatrix.needsUpdate = true;
  }

  /* Interieur en kerststal: pas bouwen in rustige ogenblikken na het laden, zie kerkstal.js */
  const bouw = kerkStal({ THREE, stapel, boogPunten, POORT, HAL, VLOER, uTijd, C, klem, meng, glad, TAU }); let af = false;
  function bouwStap() { if (af) return true; const f = bouw.taken.shift(); f?.(); if (bouw.taken.length) return false; af = true; for (const m of bouw.meshes) binnen.add(m); K.klaar?.(binnen.children); return true; }
  const bouwAlles = () => { while (!bouwStap()) { /* alles in een keer, als iemand er nu al naartoe gaat */ } };

  /* De deur */
  const deur = { s: 0, doel: 0, vast: false };
  function zetDeur(dt) {
    const d = deur; if (o.show()) { d.vast = false; d.doel = d.s = 0; } else if (!d.vast) d.doel = K.binnen || erin() ? 1 : 0;
    if (!d.vast) d.s = klem(d.s + klem(d.doel - d.s, -dt / 2.1, dt / 2.6), 0, 1); if (d.s > 0 && !af) bouwAlles();
    for (const g of vleugels) { const u = klem(d.s * 1.07 - (g.kant > 0 ? .07 : 0), 0, 1), e = u * u * (3 - 2 * u); g.rotation.y = -g.kant * VLEUGEL * e; }
    const open = glad(.03, .8, d.s), fl = 1 + .035 * Math.sin(uTijd.value * 7.3) + .025 * Math.sin(uTijd.value * 11.9 + 1); binnen.visible = d.s > 0; uOpen.value = open * fl; schijn.visible = d.s > .01; const S = sfeer(); lichtMat.color.setScalar(open * fl * meng(.28, .62, klem(S.punt, 0, 1))); if (binnen.visible) bouw.zet(S);
  }

  /* De wandeling: 0 = buiten voor de deur, 1 = in het portaal, 2 = in de middengang, 3 = bij de stal */
  const PAD = [[-.6, [0, 2.3, -7.2], [0, 2.9, -17]], [0, [0, 1.95, -10.1], [0, 2.35, -17.5]], [1, [0, 1.85, -16.3], [0, 2.05, -24]], [2, [0, 2.0, -24.6], [0, 1.72, -31.2]], [3, [0, 1.82, -27.75], [0, 1.34, -30.9]]], HALTE = [['Bij de deur', 1], ['Middengang', 2], ['Kerststal', 3]];
  const loop = { u: 0, doel: 0, v: 0, kijk: 0, hoog: 0, kv: 0, hv: 0, zoom: 1, auto: 0, sleep: null, vingers: new Map(), knijp: 0 };
  function pad(u, D = new V3(), P = new V3()) { u = klem(u, -.6, 3); let i = 0; while (i < PAD.length - 2 && u > PAD[i + 1][0]) i++; const [a, b] = [PAD[i], PAD[i + 1]], q = (u - a[0]) / (b[0] - a[0]), rij = k => PAD[klem(k, 0, PAD.length - 1)], h = b[0] - a[0], cub = (w, n) => { const va = (b[w][n] - rij(i - 1)[w][n]) / (b[0] - rij(i - 1)[0]) * h, vb = (rij(i + 2)[w][n] - a[w][n]) / (rij(i + 2)[0] - a[0]) * h, q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * a[w][n] + (q3 - 2 * q2 + q) * va + (3 * q2 - 2 * q3) * b[w][n] + (q3 - q2) * vb; }; P.set(cub(1, 0), cub(1, 1), cub(1, 2)); D.set(cub(2, 0), cub(2, 1), cub(2, 2)); return [D, P]; }
  const grensKijk = () => meng(.35, meng(1.9, 1.15, glad(2, 3, loop.u)), glad(1, 2, loop.u)), sfD = new V3(), sfP = new V3(), OP = new V3(0, 1, 0), dw = new V3();
  function plek() { const [d, p] = pad(loop.u, sfD, sfP); if (loop.kijk || loop.hoog) { d.sub(p).applyAxisAngle(OP, loop.kijk); dw.set(-d.z, 0, d.x).normalize(); d.applyAxisAngle(dw, loop.hoog).add(p); } return [d, p]; }
  const halte = () => { let b = 0; HALTE.forEach((h, i) => { if (Math.abs(h[1] - loop.doel) < Math.abs(HALTE[b][1] - loop.doel)) b = i; }); return b; };
  function zetLoop(dt) {
    const L = loop; if (!K.binnen || L.wacht) return; if (L.auto > 0) { L.auto += dt; const T = 9.5, u = klem((L.auto - .001) / T, 0, 1), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2; L.u = L.doel = 3 * meng(e, glad(0, 1, u), .5); if (u >= 1) L.auto = 0; }
    else { if (!L.sleep) { L.doel += L.v * dt; L.v *= Math.exp(-dt * 3); L.kijk += L.kv * dt; L.hoog += L.hv * dt; const w = Math.exp(-dt * 3.4); L.kv *= w; L.hv *= w; } L.doel = klem(L.doel, L.sleep ? .7 : 1, 3); const oud = L.u; L.u += (L.doel - L.u) * (1 - Math.exp(-dt * 3.2)); if (!L.sleep) { const weg = Math.abs(L.u - oud); L.kijk *= Math.exp(-weg * 2.2); L.hoog *= Math.exp(-weg * 2.2); } }
    const g = grensKijk(); L.kijk = klem(L.kijk, -g, g); L.hoog = klem(L.hoog, -.3, .75); const h = HALTE[halte()][0]; if (h !== L.naam) { L.naam = h; o.naam(h); }
  }

  const wP = new V3(), wD = new V3();
  /* De vlucht erheen (rond de boom, niet erdoor) en de weg naar buiten: achteruit door het portaal, en pas dan naar het volgende uitzicht */
  const erin = () => camera.position.z < -14.6 && camera.position.z > -34 && Math.abs(camera.position.x) < 4 && camera.position.y < 9, uVan = z => { let a = -.6, b = 3; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (pad(m, wD, wP)[1].z > z) a = m; else b = m; } return a; };
  function vertrek(naam, p0) { if (naam === 'binnen') { const c = p0.z > -7 && Math.abs(p0.x) < 26 ? new V3(p0.x < 0 ? -11 : 11, Math.min(9, p0.y), -3) : null; return { soort: 'in', c, T: klem(p0.distanceTo(pad(0)[1]) / 16, 1.9, 3.2) }; } if (!erin()) return null; const u0 = uVan(p0.z); return { soort: 'uit', u0, t: 0, T: .9 + .55 * u0 }; }
  function vlieg(v, dt, d, p, target) { // waar als de vlucht klaar is
    const k = v.kerk; if (k.soort === 'in') { v.t = Math.min(1, v.t + dt / k.T); const u = glad(0, 1, v.t); target.lerpVectors(v.d0, d, glad(0, .8, v.t)); if (k.c) { wP.lerpVectors(v.p0, k.c, u); wD.lerpVectors(k.c, p, u); camera.position.lerpVectors(wP, wD, u); } else camera.position.lerpVectors(v.p0, p, u); if (v.t >= 1) { loop.wacht = false; loop.auto = .001; return true; } return false; }
    k.t += dt; const a = klem(k.t / k.T, 0, 1), u = meng(k.u0, -.6, a * a * (2.2 - 1.2 * a)); pad(u, wD, wP); if (u < .45) v.t = Math.min(1, v.t + dt / 1.9); const m = glad(0, 1, v.t), h = 1 - glad(0, .35, a); if (h && (loop.kijk || loop.hoog)) { wD.sub(wP).applyAxisAngle(OP, loop.kijk * h).add(wP); } target.lerpVectors(wD, d, m); if (p.z > -4) { k.c ||= new V3(p.x < 0 ? -11 : 11, 7, -4); wD.lerpVectors(wP, k.c, m); wP.lerpVectors(k.c, p, m); camera.position.lerpVectors(wD, wP, m); } else camera.position.lerpVectors(wP, p, m); return v.t >= 1; // ook naar buiten toe: rond de boom
  }

  /* Bedienen: omhoog vegen = verder naar voren, opzij = rondkijken, knijpen = dichterbij */
  function pak(e) { loop.vingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), as: '', u0: loop.u }); loop.knijp = 0; loop.v = loop.kv = loop.hv = 0; }
  function beweeg(e) {
    const L = loop, p = L.vingers.get(e.pointerId); if (!p || !K.binnen) return; const nu = performance.now(), dt = Math.max(.008, (nu - p.t) / 1000), m = Math.min(o.scherm.w, o.scherm.h, 900);
    if (L.vingers.size === 2) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...L.vingers.values()], l = Math.hypot(a.x - b.x, a.y - b.y); if (L.knijp) L.zoom = klem(L.zoom * L.knijp / l, .4, 1.12); L.knijp = l; L.sleep = true; a.as = b.as = 'twee'; return; } if (p.as === 'twee') return;
    if (!p.as) { const a = Math.abs(e.clientX - p.x0), b = Math.abs(e.clientY - p.y0); if (Math.hypot(a, b) < 9) return; p.as = b > a * 1.25 ? 'loop' : 'kijk'; L.auto = 0; L.sleep = true; L.doel = L.u; p.x = e.clientX; p.y = e.clientY; p.t = nu; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.t = nu; if (p.as === 'loop') { const d = -dy / Math.min(o.scherm.h, 900) * 2.6; L.doel += d; L.v = meng(L.v, d / dt, .4); } else { const a = dx / m * 1.5, h = dy / m * 1.1; L.kijk += a; L.hoog += h; L.kv = meng(L.kv, a / dt, .4); L.hv = meng(L.hv, h / dt, .4); }
  }
  function los(e) { const L = loop, p = L.vingers.get(e.pointerId); if (!p) return; L.vingers.delete(e.pointerId); L.knijp = 0; if (L.vingers.size) return; L.sleep = null; if (performance.now() - p.t > 90 || p.as === 'twee') L.v = L.kv = L.hv = 0; L.v = klem(L.v, -2.4, 2.4); L.kv = klem(L.kv, -3, 3); L.hv = klem(L.hv, -2, 2); if (K.binnen && !L.wacht && L.doel < .86 && p.u0 > .94 && p.as === 'loop') uit(); }
  function wiel(e) { e.preventDefault(); const k = e.deltaMode === 1 ? 18 : 1, L = loop; L.auto = 0; if (e.ctrlKey) { L.zoom = klem(L.zoom * Math.exp(e.deltaY * .006), .4, 1.12); return; } if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) L.kijk -= e.deltaX * k * .0022; else L.doel = klem(L.doel + klem(e.deltaY * k, -160, 160) * .0022, 1, 3); }
  function toets(e) { const L = loop, t = e.key; if (t === 'Escape') return uit(); if (t === 'ArrowUp' || t === 'ArrowDown') { stap(t === 'ArrowUp' ? 1 : -1, true); e.preventDefault(); } else if (t === 'ArrowLeft' || t === 'ArrowRight') { L.auto = 0; L.kv = klem(L.kv + (t === 'ArrowLeft' ? 1 : -1) * 1.1, -2, 2); e.preventDefault(); } }
  function stap(n) { const L = loop, h = halte() + n; if (L.wacht) { if (n < 0) uit(); return; } L.auto = 0; L.v = 0; if (h < 0) return uit(); L.doel = HALTE[Math.min(h, 2)][1]; }
  function tik(straal) { // een tik naar de deur toe: naar buiten. Een tik naar voren: dichter bij de stal
    const r = straal.ray, L = loop; if (r.direction.z > .05) { const k = (-19.8 - r.origin.z) / r.direction.z, x = r.origin.x + r.direction.x * k, y = r.origin.y + r.direction.y * k; if (k > 0 && Math.abs(x) < 1.7 && y < 4.8 && y > 0) uit(); return; } if (Math.abs(r.direction.x) < .35 && halte() < 2 && !L.auto) stap(1);
  }
  addEventListener('pointermove', beweeg); for (const s of ['pointerup', 'pointercancel']) addEventListener(s, los);
  const ga = direct => { bouwAlles(); return o.gaNaar('binnen', direct); }, uit = direct => { if (K.binnen) o.gaNaar('kerk', direct); };

  const K = {
    root, vogels, PLEKKEN, binnen: false, deur, slag, duif, pad, plek, vlieg, vertrek, pak, wiel, toets, tik, stap, ga, uit, bouwStap, bouwAlles, loop, HALTE, SLAG, vleugels, bouw,
    /* cameraplekken voor de rondgang en de films: p = camera, d = kijkpunt, breed = 1 voor de brede beeldhoek */
    plekken: { buiten: { p: PAD[1][1], d: PAD[1][2], breed: 1 }, portaal: { p: PAD[2][1], d: PAD[2][2], breed: 1 }, gang: { p: PAD[3][1], d: PAD[3][2], breed: 1 }, stal: { p: PAD[4][1], d: PAD[4][2], breed: 1 }, kindje: { p: [.1, 1.72, -28.95], d: [0, 1.2, -30.7], breed: .6 }, toren: { p: [6.4, 5.4, -2.5], d: [0, 10.6, -17.5], breed: .3 } },
    zet(s) { if (s === null || s === undefined) { deur.vast = false; return; } deur.vast = s > 0; deur.s = deur.doel = klem(s, 0, 1); }, // stand van de deuren, 0 = dicht en 1 = open. Boven nul blijft die staan tot zet(0) of zet(null)
    slaan(n, klank) { slag.n = klem(Math.round(n), 1, 12); slag.t = 0; slag.vers = true; slag.klank = !!klank; return SLAG.aanloop + (slag.n - 1) * SLAG.om; }, // zonder geluid: dat start wie erom vraagt
    stopSlag() { if (slag.t < 1e8) { slag.n = Math.max(1, Math.min(slag.n, Math.floor((slag.t - SLAG.aanloop) / SLAG.om) + 1)); slag.klank = false; } },
    duiven(s) { duif.t = typeof s === 'number' ? s : s === false ? 1e9 : 0; return VLIEG + 3; }, // true = vlieg op, false = meteen weer op de rand, een getal = zoveel seconden na het opvliegen
    betreed(naam, direct) { // aangeroepen door gaNaar
      const was = K.binnen; K.binnen = naam === 'binnen'; if (K.binnen) { Object.assign(loop, { v: 0, kijk: 0, hoog: 0, kv: 0, hv: 0, zoom: 1, naam: HALTE[direct ? 2 : 0][0] }); o.naam(loop.naam); if (!was) { loop.auto = 0; loop.wacht = !direct; loop.u = loop.doel = direct ? 3 : 0; } if (direct) deur.s = 1; o.muziek(true); } else if (was) { loop.vingers.clear(); loop.sleep = null; loop.auto = 0; o.muziek(false); if (direct && !deur.vast) deur.s = 0; }
    },
    werk(dt) { // voor de camera beweegt
      const r = 1 + stuiter.value[15], w = 1 / Math.sqrt(r); root.scale.set(w, r, w); zetLoop(dt); zetKlokT(dt); zetDuiven(dt);
    },
    na: zetDeur // nadat de camera haar plaats kreeg
  };
  return K;
}

/* Een klokslag van EFFECT.klok, n keer achter elkaar. Een slag wordt een keer berekend, daarna is het enkel optellen */
let eenSlag = null;
export function klokSlagen(n, { leeg, toon, SR }) {
  if (!eenSlag) { eenSlag = leeg(5.2); for (const [f, v] of [[.5, .5], [1, 1], [1.19, .5], [1.5, .35], [2, .5], [2.74, .2], [4.1, .1]]) toon(eenSlag, 196 * f, 0, 3.6 / Math.sqrt(f), v * .3); }
  const b = leeg(SLAG.aanloop + (n - 1) * SLAG.om + 5.2); for (let i = 0; i < n; i++) { const s = Math.floor((SLAG.aanloop + i * SLAG.om) * SR); for (let k = 0, m = Math.min(eenSlag.length, b.length - s); k < m; k++) b[s + k] += eenSlag[k]; } return [b, .85];
}

/* ---------- Stapel: vormen met kleur per punt, samengevoegd tot een mesh ---------- */
export function stapel(THREE) {
  const pos = [], nor = [], kl = [], uv = [], gl = [], idx = [], lin = new Map(), c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), WIT = [.4375, .625] /* wit vakje op de kaart */; let m = null;
  const kleur = k => { if (Array.isArray(k)) return k; let r = lin.get(k); if (!r) { c.set(k); lin.set(k, r = [c.r, c.g, c.b]); } return r; };
  const S = {
    get aantal() { return pos.length / 3; }, get stand() { return m; }, kleur,
    met(M, fn) { const oud = m; m = m ? m.clone().multiply(M) : M; fn(); m = oud; },
    voeg(g, k, x = 0, y = 0, z = 0, r = {}) { // r: gl = eigen licht (boven nul) of glans (onder nul), uv = plek op de kaart
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v0 = pos.length / 3; if (m) nm.getNormalMatrix(m); const f = typeof k === 'function' ? k : null, vast = f ? null : kleur(k);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const q = f ? f(v.x, v.y, v.z, n.x, n.y, n.z, U ? U.getX(i) : 0, U ? U.getY(i) : 0) : vast, kk = typeof q === 'string' ? kleur(q) : q, t = r.uv ? r.uv(v.x, v.y, v.z, n.z, U ? U.getX(i) : 0, U ? U.getY(i) : 0) : WIT, e = typeof r.gl === 'function' ? r.gl(v.x, v.y, v.z) : r.gl || 0; v.x += x; v.y += y; v.z += z; if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); } pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); kl.push(kk[0], kk[1], kk[2]); uv.push(t[0], t[1]); gl.push(e); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(v0 + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(v0 + i); return S;
    },
    doos(w, h, d, x, y, z, k, r) { return S.voeg(new THREE.BoxGeometry(w, h, d), k, x, y + h / 2, z, r); }, // onderkant op y
    cil(r1, r2, h, x, y, z, k, seg = 12, r) { return S.voeg(new THREE.CylinderGeometry(r1, r2, h, seg), k, x, y + h / 2, z, r); },
    bol(s, x, y, z, k, a = 12, b = 9, r) { return S.voeg(new THREE.SphereGeometry(s, a, b), k, x, y, z, r); },
    // Slang: een vloeiende buis langs punten [x, y, z, straal opzij, straal voor]. plooi(t, a) vervormt de straal, open(t) laat vooraan een spleet open (mantel)
    slang(L, n = 20, r = 16, { plooi, open, zij = [1, 0, 0], binnen = false } = {}) {
      const X0 = new THREE.Vector3(...zij), T = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), rij = [], cr = (u, k) => { const w = klem(u * (L.length - 1), 0, L.length - 1.00001), i = Math.floor(w), q = w - i, g = j => L[klem(j, 0, L.length - 1)][k], a = g(i - 1), b = g(i), c_ = g(i + 1), d = g(i + 2), m0 = (c_ - a) / 2, m1 = (d - b) / 2, q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * b + (q3 - 2 * q2 + q) * m0 + (3 * q2 - 2 * q3) * c_ + (q3 - q2) * m1; };
      for (let i = 0; i <= n; i++) { const t = i / n, e = 1e-3; T.set(cr(Math.min(1, t + e), 0) - cr(Math.max(0, t - e), 0), cr(Math.min(1, t + e), 1) - cr(Math.max(0, t - e), 1), cr(Math.min(1, t + e), 2) - cr(Math.max(0, t - e), 2)).normalize(); X.copy(X0).addScaledVector(T, -X0.dot(T)).normalize(); Z.crossVectors(X, T); const o_ = open ? open(t) : 0, cx = cr(t, 0), cy = cr(t, 1), cz = cr(t, 2), rx = Math.max(0, cr(t, 3)), rz = Math.max(0, cr(t, 4));
        for (let j = 0; j <= r; j++) { const a = open ? Math.PI / 2 + o_ + (TAU - 2 * o_) * j / r : Math.PI / 2 + TAU * j / r, f = plooi ? plooi(t, a - Math.PI / 2) : 1, u = Math.cos(a) * rx * f, w = Math.sin(a) * rz * f; rij.push(cx + X.x * u + Z.x * w, cy + X.y * u + Z.y * w, cz + X.z * u + Z.z * w); } }
      return rooster(THREE, rij, n, r, !open, binnen);
    },
    klaar(eigen = true) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3)); if (eigen) { g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('gloed', new THREE.Float32BufferAttribute(gl, 1)); } g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingSphere(); pos.length = nor.length = kl.length = uv.length = gl.length = idx.length = 0; return g;
    }
  };
  return S;
}
// Rooster van (n+1) x (r+1) punten, met zachte normalen. dicht = de eerste en de laatste kolom vallen samen
export function rooster(THREE, rij, n, r, dicht, binnen) {
  const g = new THREE.BufferGeometry(), N = [], U = [], ix = [], p = (i, j) => (i * (r + 1) + j) * 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= r; j++) {
    const a = p(Math.max(0, i - 1), j), b = p(Math.min(n, i + 1), j), c = p(i, j > 0 ? j - 1 : dicht ? r - 1 : 0), d = p(i, j < r ? j + 1 : dicht ? 1 : r), tx = rij[b] - rij[a], ty = rij[b + 1] - rij[a + 1], tz = rij[b + 2] - rij[a + 2], ax = rij[d] - rij[c], ay = rij[d + 1] - rij[c + 1], az = rij[d + 2] - rij[c + 2]; let x = ty * az - tz * ay, y = tz * ax - tx * az, z = tx * ay - ty * ax, l = Math.hypot(x, y, z); if (l < 1e-9) { x = tx; y = ty; z = tz; l = Math.hypot(x, y, z) || 1; if (i === 0) l = -l; } if (binnen) l = -l; N.push(x / l, y / l, z / l); U.push(j / r, i / n);
    if (i < n && j < r) { const q = i * (r + 1) + j; binnen ? ix.push(q, q + 1, q + r + 1, q + 1, q + r + 2, q + r + 1) : ix.push(q, q + r + 1, q + 1, q + 1, q + r + 1, q + r + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rij, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return g;
}
