// Het feest in het elfendorp en op het sneeuwballenplein, tijdens de show: iedereen danst op de tel, en bij elke opname horen
// gouden fonteinen, sterretjes, lichtbundels en vuurwerk boven de daken. Alles volgt dezelfde muziekklok als het feest op het dorpsplein.
// Buiten de show doet deze module niets en kost ze niets. Geen snippers papier: enkel goud, licht en sneeuw.
import { PE } from './elfendorp.js';
import { FORT, fortPlek } from './elfensneeuw.js';
import { BUURT } from './elfenbuurt.js';
import { hPlek } from './halte.js';
import { TOCHT } from './showklok.js';
const { sin, cos, abs, floor, max, min, PI, atan2, hypot } = Math, TAU = PI * 2, HP = PI / 2;
const klem = (x, a, b) => min(b, max(a, x)), glad = (a, b, x) => { x = klem((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, meng = (a, b, t) => a + (b - a) * t;
const GOUD_ = ['#ffd27a', '#ffe7b0', '#fff6e0'], IJS_ = ['#ffffff', '#fff3d6', '#dcebff'];

// Waar de fonteinen staan: naast of achter wat je bekijkt, nooit ervoor. [x, hoogte boven de grond, z, kracht]
const [TX, TZ] = BUURT.toren, [VX, VZ] = BUURT.vuur, H_ = (s, q) => hPlek(s, q);
export const FONTEIN = {
  sneeuw: [[9.13, 2.98, 61.3, 3.2], [11.97, 2.98, 61.3, 3.2]],
  elf: [[-13.0, 3.9, 53.4, 4], [-8.3, 3.9, 53.4, 4]],
  boom: [[-13.0, 3.9, 53.4, 4], [-8.3, 3.9, 53.4, 4], [-15.8, .1, 58.6, 4.6], [-9.6, .1, 57.9, 4.6], [-16.2, .1, 64.4, 4.6]],
  laad: [[-13.6, .1, 40.2, 4.6], [-15.0, .1, 37.6, 4.6]],
  wei: [],
  huisjes: [[-30.9, .1, 55.0, 5.2], [-24.15, .1, 50.6, 5.2]],
  glij: [[TX - 1.4, 3.9, TZ - .95, 3], [TX - 1.4, 3.9, TZ + .95, 3]],
  koek: [], // op het dak, zie FBRON in main.js
  halte: [[...H_(-4.7, 3.1), 0], [...H_(3.2, 3.4), 0]].map(([x, z]) => [x, .7, z, 4.6])
};
// De lichtbundels komen van achter de daken: [x, z] van het midden, en hoe breed ze uit elkaar staan
const BUNDEL = { sneeuw: [3, 57, 9], elf: [-10.8, 47, 8], boom: [-19, 53, 10], laad: [-10, 34, 8], wei: [-33, 65, 9], huisjes: [-33, 49, 8], glij: [-20, 78, 8], koek: [-17, 70.6, 8], halte: [-34, 14, 9] };

export function leefFeest(k, h, D, groep) {
  const { THREE, V3, H, camera, hoogte, grijp, reik, blik, lacht, schiet, willekeur, kshow, uSlag, rustig } = k, P = new V3(), Q = new V3(), dop = { regie: '', naam: '', vorm: '', b0: 0, tel: -1, schuld: 0, ster: 0, kracht: 0 };
  const licht = () => k.tint();

  /* ---------- Lichtbundels: zachte kegels van licht die traag zwaaien en meeademen met de maat ---------- */
  const bundels = new THREE.Group(), NB = 4; bundels.visible = false; groep.add(bundels);
  { const g = new THREE.CylinderGeometry(2.5, .16, 26, 16, 5, true).translate(0, 13, 0);
    for (let i = 0; i < NB; i++) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 0 }, uK: { value: new THREE.Color() } },
      vertexShader: 'varying float vH,vR; void main(){ vH=position.y/26.; vec4 mv=modelViewMatrix*vec4(position,1.); vR=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz))); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vH,vR; uniform float uS; uniform vec3 uK; void main(){ float a=pow(vR,2.2)*pow(1.-vH,1.4)*smoothstep(0.,.05,vH)*uS*.13; gl_FragColor=vec4(uK*a,1.);\n#include <colorspace_fragment>\n gl_FragColor=vec4(gl_FragColor.rgb*smoothstep(0.,.1,a+.02),1.); }' });
      const b = new THREE.Mesh(g, m); b.frustumCulled = false; b.renderOrder = 5; bundels.add(b); } }

  /* ---------- Vonken: altijd goud of wit, met een zachte aanzwel op elke tel ---------- */
  const bron = (x, y, z, v, n) => { for (let i = 0; i < n; i++) { const a = willekeur(0, TAU), r = willekeur(0, .2) * v; schiet(P.set(x, y, z), sin(a) * r, v * willekeur(.7, 1.05), cos(a) * r, GOUD_[floor(Math.random() * 3)], willekeur(.75, 1.25), willekeur(.07, .13), 2, willekeur(0, .06)); } };
  const inBeeld = (u, v, d, uit) => { uit.set(u, v, .5).unproject(camera).sub(camera.position).normalize(); return uit.multiplyScalar(d).add(camera.position); };
  function sterretjes(n) { for (let i = 0; i < n; i++) { inBeeld(willekeur(-1, 1), willekeur(-.15, 1), willekeur(5, 15), P); if (P.y < hoogte(P.x, P.z) + .8) continue; schiet(P, willekeur(-.12, .12), willekeur(.25, .6), willekeur(-.12, .12), IJS_[floor(Math.random() * 3)], willekeur(.9, 1.7), willekeur(.05, .1), 0, willekeur(0, .45)); } }
  function vuurpijl(n) { // achter de daken, waar in deze opname lucht te zien is
    const kant = n % 2 ? 1 : -1; inBeeld(kant * willekeur(.25, .75), willekeur(.55, .82), 46, Q); if (Q.y < 11) return; const kl = licht()[n % 2], hex = '#' + kl.clone().lerp(new THREE.Color('#fff2d0'), .25).getHexString(), N = 110, x = Q.x, y = Q.y, z = Q.z, wacht = .5;
    for (let i = 0; i < 12; i++) { const u = i / 12; schiet(P.set(x, meng(y - 8, y, 1 - (1 - u) ** 1.8), z), willekeur(-.2, .2), willekeur(-.8, 0), willekeur(-.2, .2), '#ffe2a8', .5, .26, 2, wacht * u); }
    for (let i = 0; i < N; i++) { const c = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - c * c), a = i * 2.39996, v = 9.5 * willekeur(.92, 1.04); schiet(P.set(x, y, z), cos(a) * r * v, c * v, sin(a) * r * v, i % 4 ? hex : '#fff6e0', willekeur(1.2, 1.7), .55, i % 4 ? 0 : 2, wacht); }
  }
  /* de sneeuwkanonnen naast het scorebord: wolken poedersneeuw in een boog over het veld */
  const KANON = [{ x: 8.15, z: 62.35, ry: .62 }, { x: 13.15, z: 62.75, ry: -.62 }].map(q => ({ ...q, y: hoogte(q.x, q.z), t: -9 }));
  function kanon(i, kracht = 1) { const K = KANON[i]; if (!K) return; K.t = k.uTijd.value; const sx = sin(K.ry), cz = cos(K.ry); for (let j = 0; j < (rustig ? 14 : 64); j++) { const v = willekeur(3.4, 7.2) * kracht; schiet(P.set(K.x + sx * .52, K.y + 1.02, K.z + cz * .52), sx * v * .6 + willekeur(-.55, .55), v * .86 + willekeur(-.3, .3), cz * v * .6 + willekeur(-.55, .55), j % 3 ? '#ffffff' : '#e6f0ff', willekeur(1, 2), willekeur(.06, .15), 1, willekeur(0, .12)); } }

  /* ---------- Wie op de rand van het beeld zou staan, schuift opzij: helemaal in beeld of er helemaal buiten. Een keer per opname, op het moment van de knip ---------- */
  const plek = new Map(), CAM = [0, .5, 1].map(() => new THREE.PerspectiveCamera()), R1 = new V3(), R2 = new V3(), zij_ = new V3(), VER = [0]; for (let i = 1; i <= 24; i++) VER.push(i * .1, -i * .1);
  function opname(vorm, f, naam) { if (vorm === dop.vorm) return; dop.vorm = vorm; dop.naam = naam; plek.clear(); if (!vorm) return; CAM.forEach((c, i) => { const [d, p, hoek] = f(i / 2); c.fov = hoek; c.aspect = camera.aspect; c.near = .1; c.far = 200; c.position.set(...p); c.lookAt(...d); c.updateProjectionMatrix(); c.updateMatrixWorld(); }); zij_.setFromMatrixColumn(CAM[1].matrixWorld, 0).setY(0).normalize(); }
  const half = (x, z, l) => { const y = hoogte(x, z); for (const c of CAM) { R1.set(x, y + l, z).project(c); R2.set(x, y, z).project(c); if (R1.z > 1) continue; if (R2.z > 1) { R2.x = R1.x; R2.y = -4; } const lang = hypot((R2.x - R1.x) * c.aspect, R2.y - R1.y) / 2; if (lang < .1) continue; const br = lang * .56 / c.aspect, x0 = min(R1.x, R2.x) - br, x1 = max(R1.x, R2.x) + br; if (x1 < -1 || x0 > 1 || R1.y < -1 || R2.y > 1) continue; if (x0 < -1 || x1 > 1 || R2.y < -1.02) return true; } return false; };
  function rand(wie, x, z, l) { if (!dop.vorm) return [x, z]; let P_ = plek.get(wie); if (!P_) { P_ = [x, z]; for (const s of VER) { const a = x + zij_.x * s, b = z + zij_.z * s; if (half(a, b, l)) continue; let vrij = true; if (s) for (const q of plek.values()) if (hypot(q[0] - a, q[1] - b) < .72) { vrij = false; break; } if (vrij) { P_ = [a, b]; break; } } plek.set(wie, P_); } return P_; }

  const plein = (m, x, z, l) => rand(m, x, z, l); // liggend zou deze rij vlak onder de lens staan
  const actief = () => kshow.aan && !!D.regie;
  /* ---------- Elk beeld ---------- */
  function beurt(t, dt) {
    const aan = actief(); if (!aan) { if (dop.regie) { dop.regie = ''; bundels.visible = false; } return; }
    const s = uSlag.value, tel = floor(s + .001), R = dop.naam || D.regie; if (R !== dop.regie) { dop.regie = R; dop.b0 = Math.round(s); dop.tel = tel - 1; dop.nr = 0; dop.vuur = 0; dop.schuld = .3; }
    const golf = .5 + .5 * cos(s * TAU), m = kshow.m ?? 1, zacht = rustig ? .35 : 1; dop.kracht = m;
    const B = BUNDEL[R], [kA, kB] = licht(); bundels.visible = !!B; if (B) { const cx = B[0] - camera.position.x, cz = B[1] - camera.position.z, l = hypot(cx, cz) || 1, dx = cz / l, dz = -cx / l; bundels.children.forEach((b, i) => { const q = i - (NB - 1) / 2, x = B[0] + dx * q * B[2] / 2, z = B[1] + dz * q * B[2] / 2; b.position.set(x, hoogte(x, z), z); const zw = q * .2 + .16 * sin(s * PI / 4 + i * 1.3) * zacht; b.rotation.set(dz * zw, 0, -dx * zw); b.material.uniforms.uK.value.copy(i % 2 ? kA : kB); b.material.uniforms.uS.value = m * (.62 + .3 * golf * zacht); }); }
    if (!rustig && !kshow.S?.ronde2) { dop.schuld += dt * 150 * (.35 + .65 * golf); const n = min(30, floor(dop.schuld)); dop.schuld -= n; if (n) dop.keur = (dop.keur || 0) - dt; if (dop.keur <= 0 || dop.keurR !== R) { dop.keur = .2; dop.keurR = R; const L = k.figuren(); dop.vrij = (FONTEIN[R] || []).map(([x, y, z]) => y > 2 || k.zonderVolk(L, x, z)); } if (n) for (const [i, [x, y, z, v]] of (FONTEIN[R] || []).entries()) if (dop.vrij[i]) bron(x, hoogte(x, z) + y, z, v * (.82 + .3 * golf), n); }
    if (tel !== dop.tel) { dop.tel = tel; const nr = dop.nr++; sterretjes(rustig ? 2 : 9);
      if (!rustig && BUNDEL[R] && nr % 2 === 0) vuurpijl(dop.vuur++);
      if (R === 'sneeuw' && nr % 2 === (rustig ? 9 : 0)) kanon((nr / 2 | 0) % 2);
      if (R === 'wei') for (const r of D.REN || []) if (r.wang) for (let i = 0; i < 3; i++) schiet(P.copy(r.wang).setY(r.wang.y - .22 * r.s), willekeur(-.5, .5), willekeur(.2, .9), willekeur(-.5, .5), GOUD_[i], willekeur(.4, .7), .06, 2); // de belletjes rinkelen
      if (R === 'huisjes') for (let i = 0; i < 16; i++) schiet(P.set(VX + willekeur(-.15, .15), hoogte(VX, VZ) + 3.6, VZ + willekeur(-.15, .15)), willekeur(-.35, .35), willekeur(1.4, 3), willekeur(-.35, .35), i % 2 ? '#ffb45a' : '#ffe2a0', willekeur(.7, 1.2), .07, 2, willekeur(0, .1)); }
  }

  /* ---------- De elfen: bovenop de danspas van het plein. voor = de rij die vooraan danst, werkt = heeft zijn handen vol ---------- */
  function elf(e, factor, voor, werkt) {
    if (!actief()) return factor; const s = uSlag.value, z = sin(s * PI), op = abs(sin(s * PI)), b = s - dop.b0; if (rustig) return factor;
    if (werkt) { H.y -= .012 * (1 - op); H.lz += z * .055; e.zij = (e.zij || 0) + z * .022; H.hz -= z * .13; H.hx += .05 * (1 - op); return factor; }
    // eerst twee tellen opzij, dan omhoog met de armen, en een sprong op de zware tel; de rijen wisselen elkaar af
    const i = e.i ?? 0, f = (b + (voor % 2 ? 2 : 0)) % 4, hoog = glad(1.7, 2.1, f) * (1 - glad(3.75, 4, f)), stap = sin(s * HP) * .13;
    if (voor >= 0) { H.x += cos(H.ry) * stap; H.z -= sin(H.ry) * stap; }
    e.feest = hoog; H.y += op * (.035 + .1 * hoog); e.fz = z; e.fi = i; return min(3, 1 / max(.34, k.uDans.value)) * max(factor, .9);
  }
  function naDans(e) { // de armen in de lucht: na de gewone danspas, zodat die er vloeiend in overgaat
    const w = e.feest || 0; e.feest = 0; if (w < .01 || !actief()) return; for (const q of [0, 1]) { const g = q ? 1 : -1; k.elf.wil(q, w, [g * .2 + e.fz * .07, 1.27 + g * e.fz * .02, .05], [-g * .3, 0, 1], [g * .12 + e.fz * .3, 1, 0], 0, [g * .9, -.6, .1]); } H.hx -= .1 * w;
  }

  /* ---------- De bezoekers: wie zijn handen vrij heeft danst voluit, wie iets vasthoudt deint mee ---------- */
  const DEINT = /^ed(vuur|muts|lees|konijn|fort|slier|koek)$/, EEN = { edvoer: 0, edaai: -1, edsup: 0 };
  function mens(m) { // geeft true als het feest de houding helemaal overneemt
    if (m.danst_) return true; // de rondedans rond de boom heeft zijn eigen passen op de maat
    if (!actief() || m.vlekWeg && m.taak !== 'edvuur' || !m.taak.startsWith('ed') || /^ed(lees|konijn|slier)$/.test(m.taak)) return false;
    const s = uSlag.value - (m.f % 1) * .05, z = sin(s * PI), op = abs(z), b = s - dop.b0, zit = m.taak === 'edvuur', w = rustig ? .3 : 1; H.lz += z * .05 * w; H.hz -= z * .09 * w; H.romp += z * .1 * w; H.hx += .05 * (1 - op) * w; lacht(k.uTijd.value, m, .75);
    if (DEINT.test(m.taak)) { if (!zit && m.taak !== 'edfort') H.y += op * .03 * w; return true; } if (!rustig) H.y += op * (m.kind ? .13 : .05);
    const vrij = j => !m.ding?.[j] && !(m.tel && m.gsm?.s > .5) && (EEN[m.taak] === undefined || EEN[m.taak] === j), bb = b + 64.5 + (m.stijl % 4) * .75, stijl = (m.stijl + floor(bb / 4)) % 4, over = glad(0, .5, bb % 4), W = over * (rustig ? .6 : 1);
    for (const j of [0, 1]) if (vrij(j)) { const g = j ? 1 : -1;
      if (stijl === 0) grijp(j, g * .33 + z * .1, 1.78, .1, W); // wiegen met de armen in de lucht
      else if (stijl === 1) { const o = .5 - .5 * cos(s * TAU); grijp(j, g * (.03 + .15 * o), 1.72, .2, W); } // boven het hoofd in de handen klappen, raak op de tel
      else if (stijl === 2) { const p = .5 + .5 * z * g; grijp(j, g * .3, meng(1.2, 1.84, p), meng(.26, .1, p), W); } // om beurten een vuist omhoog
      else grijp(j, g * .4, 1.62 + .12 * op, .1, W); // juichen
      if (m.palm) m.palm[j] = g * (stijl === 1 ? 0 : 1.2) * W; }
    if (m.taak === 'edsup') m.zwaai = 1; m.mondO = max(m.mondO || 0, .35 + .4 * op); return true;
  }
  // rendieren: de kop knikt op de tel, de kleintjes huppelen
  const ren = (r, i) => { if (!actief() || rustig) return [0, 0]; const s = uSlag.value + (i % 2 ? 1 : 0), op = abs(sin(s * PI)); return [.07 * cos(s * TAU), r.s < .7 ? .07 * op : .012 * op]; };
  return { opname, rand, plein, beurt, elf, naDans, mens, ren, kanon, KANON, actief, dop };
}
