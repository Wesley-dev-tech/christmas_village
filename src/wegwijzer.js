// De handwijzers van het dorp: gedraaide houten palen met een lantaarn erop en dikke pijlen, elk precies in de richting van een van de plekken uit de knoppenbalk. Tik op een pijl en je vliegt erheen.
import { maakWarm } from './boomsier.js';
const { sin, cos, PI, min, max, atan2, floor } = Math, TAU = PI * 2, HP = PI / 2;
// dezelfde plekken en dezelfde namen als op de knoppen onderaan: [x, z van de plek, knop]
const DOEL = { Markt: [0, 0, 'markt'], Kerk: [0, -17, 'kerk'], IJsbaan: [-15, 23.5, 'vijver'], Kermis: [16, 57, 'kermis'], Elfendorp: [-12, 60, 'elfen'], Halte: [-32, 24.5, 'halte'], Station: [42, 4, 'station'] };
// [x, z, draai van de voet, pijlen van boven naar onder]: op vrije plekken naast de weg, buiten het beeld van de rondgang en weg van waar mensen wandelen
export const PALEN = [
  [2.6, 52.4, .3, ['Markt', 'Kermis', 'Elfendorp', 'Halte']], // het kruispunt tussen de kermis en het elfendorp
  [5.1, 33.9, 1.1, ['Markt', 'IJsbaan', 'Station', 'Kermis']], // het plein
  [6.4, 12.2, 2.2, ['Kerk', 'Station', 'IJsbaan', 'Kermis']], // aan de markt
  [27.9, -9.5, .7, ['Station', 'Markt', 'Kermis', 'Kerk']], // op weg naar het station
  [-28.4, 32.9, 1.9, ['Halte', 'IJsbaan', 'Markt', 'Elfendorp']], // op weg naar de halte
  [2.6, 75, 2.6, ['Markt', 'Elfendorp', 'Kermis', 'Halte']] // de weg naar het dorp
];
const TOP = 2.58, STAP = .34, LANG = 1.56, STAART = -.115, H = .27, hoogteVan = i => TOP - i * STAP; // hart van de pijlen
const KLEUR = { Markt: '#a01c2c', Kerk: '#1f4a78', IJsbaan: '#1f4a78', Kermis: '#a01c2c', Elfendorp: '#1d5a3a', Halte: '#1d5a3a', Station: '#a01c2c' };

export function maakWegwijzers({ THREE, Bouw, scene, hoogte, vastMat, raakvlak, lampjes, gloedPlekken, mergeGeometries, volg }) {
  let b, lampen, vlakken; const namen = Object.keys(DOEL), RIJ = 128, B = 768, KOL = 2, RIJEN = Math.ceil(namen.length / KOL) * 2, toeval = n => { const q = sin(n * 91.7 + 4.1) * 43758.5453; return q - floor(q); };
  // de vorm van een pijl: een zwaluwstaart achteraan en een punt vooraan. in_ = hoeveel kleiner
  const pijl = in_ => { const h = H / 2 - in_, v = new THREE.Shape(), a = -STAART + in_ * 1.6, z = LANG - in_ * 1.5; v.moveTo(a, -h); v.lineTo(z - .19, -h); v.lineTo(z, 0); v.lineTo(z - .19, h); v.lineTo(a, h); v.lineTo(a + .1, 0); v.closePath(); return v; };
  const dik = (v, d, rand) => new THREE.ExtrudeGeometry(v, { depth: d - 2 * rand, bevelEnabled: true, bevelThickness: rand, bevelSize: rand, bevelOffset: -rand, bevelSegments: 2, curveSegments: 2 }).translate(0, 0, -d / 2 + rand);
  const PLANK = dik(pijl(0), .085, .014), BOORD = dik(pijl(.022), .1, .004), VLAK = pijl(.036);
  const gezicht = (naam, k, m, voor) => { // het geschilderde vlak, aan beide kanten leesbaar
    const g = new THREE.ShapeGeometry(VLAK), p = g.attributes.position, uv = g.attributes.uv, nr = namen.indexOf(naam) * 2 + (voor ? 0 : 1), kol = nr % KOL, rij = floor(nr / KOL), L = LANG + STAART;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = voor ? (x + STAART) / L : 1 - (x + STAART) / L; uv.setXY(i, (kol + u) / KOL, 1 - (rij + .5 - y / H) / RIJEN); }
    if (!voor) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } g.translate(0, 0, voor ? .0525 : -.0525); g.computeVertexNormals(); g.applyMatrix4(m); vlakken.push(g);
  };
  const groepen = [false, true].map(ver => { b = new Bouw(); lampen = []; vlakken = []; const groep = new THREE.Group(); groep.name = 'wegwijzers'; // wat bij de kermis en het elfendorp staat, gaat samen met hen uit beeld
  PALEN.forEach(([x, z, ry, pijlen], nr) => { if (z > 44 !== ver) return;
    const y0 = hoogte(x, z) - .02, hoog = 3.02;
    b.met(x, y0, z, ry, () => {
      // de voet: een ring van keien in de sneeuw, met een pakje, een dennetje en een lantaarntje
      b.geo(new THREE.SphereGeometry(.56, 16, 6, 0, TAU, 0, HP), '#f2f6ff', 0, -.02, 0, { schaal: [1, .34, 1] });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, s = .1 + .035 * toeval(i + nr * 9); b.geo(new THREE.DodecahedronGeometry(s, 1), ['#8d8a96', '#7a7784', '#9a96a2'][i % 3], sin(a) * .47, .05, cos(a) * .47, { schaal: [1.15, .8, 1], ry: i }); b.geo(new THREE.SphereGeometry(s * .8, 7, 4, 0, TAU, 0, HP), '#f2f6ff', sin(a) * .47, .05 + s * .42, cos(a) * .47, { schaal: [1.1, .5, 1] }); }
      { const a = 2.3; b.met(sin(a) * .74, 0, cos(a) * .74, .5, () => { const k = ['#c22b3c', '#2f7d57', '#3f77ad', '#e0a63c'][nr % 4], l = nr % 4 === 3 ? '#c22b3c' : '#ffe2a0'; b.doos(.3, .24, .3, 0, 0, 0, k); b.doos(.31, .245, .06, 0, 0, 0, l); b.doos(.06, .245, .31, 0, 0, 0, l); for (const s of [-1, 1]) b.geo(new THREE.TorusGeometry(.055, .02, 6, 12), l, s * .055, .28, 0, { ry: .5, rz: s * .5 }); b.sneeuw(.24, .05, .2, .02, .235, .04); }); }
      { const a = -.7, q = .72; for (let i = 0; i < 3; i++) { b.geo(new THREE.ConeGeometry(.24 - i * .055, .3, 9), ['#1f5a3c', '#266848', '#2c7450'][i], sin(a) * q, .24 + i * .17, cos(a) * q); b.geo(new THREE.ConeGeometry(.17 - i * .045, .13, 9), '#f2f6ff', sin(a) * q, .33 + i * .17, cos(a) * q); } for (let i = 0; i < 7; i++) { const c = i * 2.4, t = i / 7, p = b.punt(sin(a) * q + sin(c) * .22 * (1 - t * .8), .16 + t * .5, cos(a) * q + cos(c) * .22 * (1 - t * .8)); lampen.push({ p, k: ['#ffd98a', '#ff6a5a', '#7fd0ff'][i % 3], f: i * 1.3 + nr }); } }
      // de paal: gedraaid hout met ringen, een dennenslinger errond en een grote strik
      b.cil(.13, .16, .34, 0, .06, 0, '#5a3826', 10); b.cil(.088, .1, hoog - .4, 0, .4, 0, '#8a5c3a', 10); for (const [y, r] of [[.4, .135], [hoog - .02, .12], [.5, .115]]) b.geo(new THREE.TorusGeometry(r, .022, 6, 14), y === .5 ? '#5a3723' : '#d9a336', 0, y, 0, { rx: HP });
      const onder = hoogteVan(pijlen.length - 1) - .24; for (let i = 0; i < 34; i++) { const t = i / 33, a = t * TAU * 2.6, y = .56 + (onder - .56) * t; b.geo(new THREE.ConeGeometry(.045, .17, 5), i % 2 ? '#1f5a3c' : '#2c7450', sin(a) * .115, y, cos(a) * .115, { ry: a, rx: 1.2 + (i % 3) * .45, rz: i }); if (i % 5 === 2) b.bol(.032, sin(a) * .155, y, cos(a) * .155, i % 2 ? '#c4263a' : '#e0a63c'); if (i % 4 === 0) lampen.push({ p: b.punt(sin(a) * .16, y + .03, cos(a) * .16), k: '#ffdf9a', f: i * .8 + nr }); }
      for (const kant of [0, PI]) b.met(0, hoog - .12, 0, kant + .6, () => b.met(0, 0, .11, 0, () => { for (const s of [-1, 1]) { b.geo(new THREE.SphereGeometry(.085, 9, 7), '#c4263a', s * .09, .035, 0, { schaal: [1.15, .72, .42], rz: s * .5 }); b.doos(.05, .2, .012, s * .045, -.2, 0, '#a81c30', { rz: s * .28 }); } b.bol(.033, 0, .02, .02, '#e0354a'); })); // de strik, aan twee kanten
      // de lantaarn bovenop, met een sneeuwmuts
      b.cil(.15, .11, .05, 0, hoog, 0, '#2c2a30', 6); b.cil(.115, .09, .24, 0, hoog + .05, 0, '#ffd48c', 6, {}, 'licht'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.cil(.009, .009, .25, sin(a) * .115, hoog + .045, cos(a) * .115, '#2c2a30', 5); } b.cil(.02, .19, .13, 0, hoog + .29, 0, '#2c2a30', 6); b.geo(new THREE.SphereGeometry(.185, 12, 6, 0, TAU, 0, HP), '#f2f6ff', 0, hoog + .32, 0, { schaal: [1, .62, 1] }); b.bol(.03, 0, hoog + .455, 0, '#d9a336');
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, q = toeval(k * 3 + nr * 17), l = .05 + .1 * q; b.geo(new THREE.ConeGeometry(.012 + .006 * q, l, 6), '#dcecff', sin(a) * .178, hoog + .3 - l / 2, cos(a) * .178, { rx: PI }); } // en aan het dakje
      lampen.push({ p: b.punt(0, hoog + .17, 0), k: '#ffc061', m: 2.2 });
    });
    // de pijlen wijzen echt naar hun doel
    pijlen.forEach((naam, i) => { const [dx, dz] = DOEL[naam], a = atan2(-(dz - z), dx - x), y = y0 + hoogteVan(i); b.met(x, y, z, a, () => {
      const kant = 0; b.met(0, 0, 0, 0, () => { b.geo(PLANK, ['#8a5a38', '#7b4d30', '#966443'][i % 3], 0, 0, kant); b.geo(BOORD, '#e0a63c', 0, 0, kant); const m = b.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, kant)); gezicht(naam, i, m, true); gezicht(naam, i, m, false); });
      for (const q of [-.045, .045]) b.bol(.013, .27, q * 1.5, kant + .056, '#d9a336'); b.doos(.24, .1, .05, .06, -.05, 0, '#5a3723'); // twee koperen nagels en de klos waarmee de pijl aan de paal zit
      b.sneeuw(LANG + STAART - .3, .055, .1, (LANG - STAART) / 2 - .06, H / 2 - .012, kant); b.geo(new THREE.SphereGeometry(.07, 8, 4, 0, TAU, 0, HP), '#f2f6ff', 0.34, H / 2, kant, { schaal: [1.7, .8, .8] }); b.geo(new THREE.SphereGeometry(.07, 8, 4, 0, TAU, 0, HP), '#f2f6ff', .92, H / 2 + .01, kant, { schaal: [2.6, .7, .8] });
      for (let k = 0; k < 9; k++) { const q = toeval(k + i * 11 + nr * 37), l = .07 + .17 * q * q, r = .013 + .012 * q, px = .06 + k * .148 + .05 * (toeval(k * 5 + i + nr) - .5), pz = k % 2 ? .03 : -.03; b.geo(new THREE.ConeGeometry(r, l, 7), k % 3 ? '#e4f1ff' : '#cfe4fb', px, -H / 2 - l / 2 + .006, kant + pz, { rx: PI }); b.geo(new THREE.SphereGeometry(r * 1.25, 7, 5), '#f2f6ff', px, -H / 2, kant + pz, { schaal: [1.6, .6, 1] }); } // ijspegels, lang en kort door elkaar
    }); });
    raakvlak('wegwijzer', 1.7, 3.6, 1.7, x, y0, z, 0, { nr, laag: 1 });
if (!ver) gloedPlekken.push([new THREE.Vector3(x, 0, z), 2.6, -1, y0 + .02, .55]);
  });
  b.klaar(groep, true, maakWarm(vastMat, .2)); lampjes(lampen, groep, .11); const m = new THREE.Mesh(mergeGeometries(vlakken)); m.receiveShadow = true; groep.add(m); scene.add(groep); groep.traverse(o => { if (o.isMesh) o.geometry.computeBoundingSphere(); }); return groep; });
  // de geschilderde namen: twee keer elk, een keer met de punt rechts en een keer links
  const c = document.createElement('canvas'); c.width = B * KOL * .75; c.height = RIJ * RIJEN * .75; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  g.scale(.75, .75); t.userData.vast = true; const teken = () => { namen.forEach((n, i) => { for (const v of [0, 1]) { const nr = i * 2 + v, x = nr % KOL * B, y = floor(nr / KOL) * RIJ, m = x + B * (v ? .55 : .45); g.save(); g.beginPath(); g.rect(x, y, B, RIJ); g.clip(); const verf = g.createLinearGradient(0, y, 0, y + RIJ), k = KLEUR[n]; verf.addColorStop(0, k); verf.addColorStop(1, new THREE.Color(k).multiplyScalar(.72).getStyle()); g.fillStyle = verf; g.fillRect(x, y, B, RIJ);
    g.globalAlpha = .1; g.strokeStyle = '#000'; for (let q = 0; q < 7; q++) { g.lineWidth = 1 + q % 3; g.beginPath(); g.moveTo(x, y + 12 + q * 17); g.bezierCurveTo(x + B * .3, y + 4 + q * 18, x + B * .6, y + 22 + q * 16, x + B, y + 10 + q * 17); g.stroke(); } g.globalAlpha = 1; // de nerf schemert door de verf
    let h = 92; do { h -= 2; g.font = `600 ${h}px "Grenze Gotisch", "Alegreya Sans", serif`; } while (g.measureText(n).width > B * .7); g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(n), ty = y + RIJ / 2 + (w.actualBoundingBoxAscent - w.actualBoundingBoxDescent) / 2; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(n, m + 2, ty + 4); g.fillStyle = '#ffedc4'; g.fillText(n, m, ty); g.restore(); } }); t.needsUpdate = true; };
  teken(); document.fonts?.load('600 92px "Grenze Gotisch"').then(teken).catch(() => {});
  const verf = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .36, roughness: .55 }); for (const q of groepen) q.children.at(-1).material = verf;
  return { groepen, weg: false /* even niet te zien, voor een beeld waarin ze half aan de rand zouden staan */, beurt() { groepen[0].visible = !this.weg; groepen[1].visible = !this.weg && (volg() ? volg().visible : true); },
    // waar gaat een tik naartoe: de pijl op die hoogte
    bij(nr, y) { const [x, z, , P] = PALEN[nr], i = Math.round((TOP - (y - hoogte(x, z))) / STAP), n = P[max(0, min(P.length - 1, i))], [, , knop] = DOEL[n]; return { naam: n, knop, x, z, y: hoogte(x, z) + hoogteVan(P.indexOf(n)) }; } };
}
