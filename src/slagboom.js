// Slagbomen aan de oversteekplaatsen: ze gaan dicht en knipperen als de trein eraan komt, en gaan weer open als hij voorbij is
import * as THREE from 'three';
const { sin, cos, PI, abs, atan2 } = Math, TAU = PI * 2, RODE = '#c4263a', CREME = '#f6ece0', IJZER = '#2c3a3a';
const TREIN = 26.6, NEUS = 2.7; // lengte van de trein, en hoever de neus voor trein.hoek uitsteekt

// een oversteek: a = hoek op het spoor, bomen = [meter naast het midden, meter van het spoor (plus = buiten), lengte van de arm]
export function maakSlagbomen({ Bouw, mergeGeometries, scene, dorp: b, SPOOR, trein, extra, strik, groen, popMat, oversteken, geluid, hoorbaar, open = () => false, camera }) {
  const armen = [], om = d => atan2(sin(d), cos(d));
  for (const o of oversteken) { o.dicht = 0; if (o.planken) for (const q of [-1.35, -.95, -.35, 0, .35, .95, 1.35]) { const n = 5, d = o.planken * 2 / n; for (let i = 0; i < n; i++) { const h = o.a + (-o.planken + (i + .5) * d) / SPOOR; b.doos(d * (1 + q / SPOOR) + .012, .17, .32, sin(h) * (SPOOR + q), 0, cos(h) * (SPOOR + q), q % .7 ? '#8a5f44' : '#7b5238', { ry: h }); } } // houten vloer tussen de sporen
    for (const [s, q, l, lamp = true] of o.bomen) {
    const h = o.a + s / SPOOR, x = sin(h) * (SPOOR + q), z = cos(h) * (SPOOR + q), kant = s > 0 ? -1 : 1; // de arm wijst naar het midden van de weg
    b.met(x, 0, z, o.a, () => {
      b.doos(.3, .1, .3, 0, 0, 0, '#8f8995'); b.doos(.2, .92, .2, 0, .08, 0, CREME); for (const y of [.3, .66]) b.doos(.212, .13, .212, 0, y, 0, RODE); b.doos(.26, .05, .26, 0, 1.0, 0, IJZER); b.sneeuw(.28, .09, .28, 0, 1.05, 0);
      const n = q > 0 ? 1 : -1; // naar de kant waar je staat te wachten
      if (lamp) { b.cil(.045, .06, 3.1, kant * -.42, 0, 0, CREME, 8); for (const y of [.35, .85]) b.cil(.056, .056, .24, kant * -.42, y, 0, RODE, 8);
        b.doos(.86, .5, .08, kant * -.42, 1.86, n * .07, IJZER); b.doos(.92, .06, .3, kant * -.42, 2.35, n * .16, IJZER); b.doos(.3, .26, .08, kant * -.42, 1.6, n * .07, IJZER); b.sneeuw(.96, .12, .36, kant * -.42, 2.4, n * .14); // het seinhuis met een luifel
        for (const t of [-.21, .21]) { b.geo(new THREE.CylinderGeometry(.18, .18, .06, 18), '#120c10', kant * -.42 + t, 2.1, n * .12, { rx: PI / 2 }); b.geo(new THREE.TorusGeometry(.175, .022, 6, 20), CREME, kant * -.42 + t, 2.1, n * .15); } b.geo(new THREE.CylinderGeometry(.09, .09, .05, 14), '#120c10', kant * -.42, 1.72, n * .12, { rx: PI / 2 });
      b.geo(new THREE.SphereGeometry(.3, 9, 4, 0, TAU, 0, PI / 2), '#f3f6fd', kant * -.15, -.04, 0, { schaal: [1.3, .4, 1] }); b.geo(new THREE.TorusGeometry(.14, .045, 5, 14), '#1f5a3f', kant * -.42, 1.3, n * .08); strik(b, kant * -.42, 1.17, n * .12, .7);
        if (o.kruis) for (const r of [.8, -.8]) b.doos(1.2, .16, .05, kant * -.42, 2.86, n * (.06 + (r > 0 ? .02 : 0)), r > 0 ? RODE : CREME, { rz: r }); }
    });
    armen.push({ o, x, z, ry: o.a + (kant < 0 ? PI : 0), l, n: q > 0 ? 1 : -1, kant, lamp });
  } }
  const w = new Bouw(); for (let i = 0; i < 6; i++) w.doos(1 / 6 + .002, .1, .05, (i + .5) / 6, -.05, 0, i % 2 ? CREME : RODE); // een arm van 1 meter: de schaal maakt hem op maat
  const v = new Bouw(); v.doos(.5, .13, .07, -.24, -.065, 0, IJZER); v.doos(.16, .24, .12, -.46, -.12, 0, IJZER); v.geo(new THREE.CylinderGeometry(.08, .08, .3, 10), IJZER, 0, 0, 0, { rx: PI / 2 });
  const arm = new THREE.InstancedMesh(mergeGeometries(w.vast), popMat, armen.length), tegen = new THREE.InstancedMesh(mergeGeometries(v.vast), popMat, armen.length), licht = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), armen.length * 4);
  const gloei = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#ffffff'); r.addColorStop(.25, '#9a9a9a'); r.addColorStop(.6, '#262626'); r.addColorStop(1, '#000000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() }), armen.length * 3); // de gloed rond een brandend sein
  for (const m of [arm, tegen, licht, gloei]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); } arm.receiveShadow = true;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), V = new THREE.Vector3(), AAN = new THREE.Color('#ff2015'), UIT = new THREE.Color('#2a090c'), VRIJ = new THREE.Color('#f4f8ff'), DOF = new THREE.Color('#3a3f4a'), ZWART = new THREE.Color('#000000'), ROODG = new THREE.Color('#d01408'), WITG = new THREE.Color('#8fa0c0'); let vorig = '', t = 0, tik = 0;
  function zet(dt) {
    t += dt; const vaart = abs(trein.snelheid * extra.trein) * SPOOR; let sleutel = '';
    for (const o of oversteken) {
      const neus = om(trein.hoek - o.a) * SPOOR + NEUS, staart = neus - TREIN; o.wil = neus > -(3.5 + vaart * 5.2) && staart < 1.6 || t < (o.tot || 0) ? 1 : 0; if (open()) o.wil = 0; /* in de nieuwjaarsfilm staan ze heel de tijd open: de trein staat dan ver weg, en het volk feest over de overweg */ // al dicht voor de trein er is
      o.dicht = Math.max(0, Math.min(1, o.dicht + (o.wil ? dt / 1.9 : -dt / 2.3))); sleutel += o.dicht.toFixed(3) + (o.wil || o.dicht > 0 ? Math.floor(t * 2.4) % 2 : 'w' + Math.floor(t * .75) % 2);
    }
    if (sleutel === vorig) return; vorig = sleutel;
    armen.forEach((A, i) => {
      const u = A.o.dicht, e = u * u * (3 - 2 * u), hoek = (1 - e) * 1.45, knipper = A.o.wil || u > 0 ? Math.floor(t * 2.4) % 2 : -1;
      Q.setFromEuler(E.set(0, A.ry, hoek)); P.set(A.x, 1.12, A.z); arm.setMatrixAt(i, M.compose(P, Q, S.set(A.l, 1, 1))); tegen.setMatrixAt(i, M.compose(P, Q, S.set(1, 1, 1)));
      const c = cos(A.o.a), s = sin(A.o.a), rij = (x, y, z) => V.set(A.x + x * c + z * s, y, A.z - x * s + z * c);
      const wit = knipper < 0 && Math.floor(t * .75) % 2 === 0, z = A.n * .17; // vrij: het witte licht knippert traag. Trein in aantocht: de rode lampen om beurten
      for (const j of [0, 1, 2]) { rij(A.kant * -.42 + [-.21, .21, 0][j], j === 2 ? 1.72 : 2.1, z); const k = +A.lamp * (j === 2 ? 1 : 2), brandt = j === 2 ? wit : knipper === j, n = j === 2 ? 3 : j; licht.setMatrixAt(i * 4 + n, M.compose(V, Q.setFromEuler(E.set(0, A.o.a, 0)), S.set(k, k, k * .45))); licht.setColorAt(i * 4 + n, j === 2 ? brandt ? VRIJ : DOF : brandt ? AAN : UIT); const g = +A.lamp * (j === 2 ? .6 : 1.15); rij(A.kant * -.42 + [-.21, .21, 0][j], j === 2 ? 1.72 : 2.1, z + A.n * .1); gloei.setMatrixAt(i * 3 + j, M.compose(V, Q, S.set(g, g, g))); gloei.setColorAt(i * 3 + j, brandt ? j === 2 ? WITG : ROODG : ZWART); }
      Q.setFromEuler(E.set(0, A.ry, hoek));
      V.set(A.l - .04, .05, 0).applyQuaternion(Q).add(P); licht.setMatrixAt(i * 4 + 2, M.makeScale(.7, .7, .7).setPosition(V)); licht.setColorAt(i * 4 + 2, knipper >= 0 ? AAN : UIT); // lampje op de punt
    });
    for (const m of [arm, tegen, licht, gloei]) m.instanceMatrix.needsUpdate = true; licht.instanceColor.needsUpdate = gloei.instanceColor.needsUpdate = true;
    const bel = oversteken.find(o => o.wil && o.dicht < .98 && Math.hypot(camera.position.x - sin(o.a) * SPOOR, camera.position.z - cos(o.a) * SPOOR) < 17); if (bel && t - tik > .42 && hoorbaar()) { tik = t; geluid('spoorbel'); }
  }
  const tikAan = nr => { const o = oversteken[nr]; if (o.wil || o.dicht > 0) return false; o.tot = t + 6; return true; }; // een tik: ze gaan even dicht, met de bel
  zet(1e-6); return { zet, oversteken, tik: tikAan };
}
