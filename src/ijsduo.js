// Het rustpunt van de nieuwjaarsfilm: acht seconden kunstschaatsen door een paar, op echte snelheid en in een doorlopende lijn.
// 0 tot 2,2: ze komen hand in hand uit de diepte aangegleden, hij in haar spoor. 2,2 tot 4: zij draait haar pirouette, hij rijdt rond haar. 4 tot 6,3: samen vaart en een zweeflift. Daarna glijden ze uit naar de kijker.
// Alles staat in een vlak assenstelsel: x = rechts in beeld, n = naar de kijker toe, in meter vanaf het midden van de vijver.
const { sin, cos, atan, atan2, hypot, min, max, PI, floor, abs } = Math, TAU = PI * 2;
export const RICHTING = 1.3; // de hoek waaronder de camera staat
// natuurlijke kubische spline door [tijd, x, n]: plaats, snelheid en helling lopen vloeiend door
function lijn(K) {
  const N = K.length, t = K.map(q => q[0]), los = v => { const h = t.slice(1).map((a, i) => a - t[i]), a = Array(N).fill(0), c = Array(N).fill(0), d = Array(N).fill(0), M = Array(N).fill(0); let b = Array(N).fill(1); for (let i = 1; i < N - 1; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i]; d[i] = 6 * ((v[i + 1] - v[i]) / h[i] - (v[i] - v[i - 1]) / h[i - 1]); } for (let i = 1; i < N; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; } M[N - 1] = d[N - 1] / b[N - 1]; for (let i = N - 2; i >= 0; i--) M[i] = (d[i] - c[i] * M[i + 1]) / b[i]; return x => { let i = 0; while (i < N - 2 && x > t[i + 1]) i++; const u = t[i + 1] - x, w = x - t[i], H = h[i]; return (M[i] * u ** 3 + M[i + 1] * w ** 3) / (6 * H) + (v[i] / H - M[i] * H / 6) * u + (v[i + 1] / H - M[i + 1] * H / 6) * w; }; };
  const X = los(K.map(q => q[1])), Z = los(K.map(q => q[2])); return A => [X(A), Z(A)];
}
const klem = (x, a, b) => min(b, max(a, x)), glad = (a, b, x) => { const u = klem((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, meng = (a, b, u) => a + (b - a) * u, demp = (x, a, b, c, d) => glad(a, b, x) * (1 - glad(c, d, x));
const ZIJ0 = lijn([[-1.3, -4.1, -3.0], [-.8, -2.95, -3.15], [-.4, -1.95, -3.1], [0, -.85, -2.95], [.4, .2, -2.6], [.8, 1.0, -1.9], [1.2, 1.4, -.95], [1.6, 1.25, .05], [2, .65, .75], [2.35, -.1, .9], [2.65, -.52, .6], [2.95, -.55, .33], [3.3, -.48, .22], [3.7, -.44, .17], [4.1, -.4, .13]]), NA = .32;
const HIJ0 = lijn([...[-.9, -.5, -.1, .3, .7, 1.1, 1.5, 1.85].map(t => [t, ...ZIJ0(t - NA)]), [2.25, .84, .84], [2.55, .2, 1.32], [2.85, -.58, 1.36], [3.15, -1.27, .96], [3.45, -1.57, .24], [3.75, -1.32, -.42], [4.0, -.88, -.55], [4.2, -.62, -.24], [4.6, -.14, .38], [5, .45, 1.08], [5.4, .78, 1.95], [5.8, .55, 2.82], [6.2, .14, 3.5], [6.6, .02, 3.95], [7, 0, 4.2], [7.5, 0, 4.32], [8, 0, 4.36], [8.6, 0, 4.37]]);
export const STAPT = .02, VAN = -.8, TOT = 8.5, HEF = t => demp(t, 4.5, 5.1, 5.85, 6.35);
// de tabellen: plaats, kijkrichting (doorlopend geteld), snelheid, draaiing en afgelegde weg
const tabel = pl => {
  const N = Math.round((TOT - VAN) / STAPT) + 1, P = [], T = i => VAN + i * STAPT; for (let i = 0; i < N; i++) { const a = pl(T(i) - .03), b = pl(T(i) + .03), p = pl(T(i)); P.push({ x: p[0], n: p[1], v: hypot(b[0] - a[0], b[1] - a[1]) / .06, r: atan2(b[0] - a[0], b[1] - a[1]) }); }
  let vorig = P[0].r, laatst = 0; for (let i = 0; i < N; i++) { const q = P[i]; if (q.v < .7) continue; q.r = vorig + atan2(sin(q.r - vorig), cos(q.r - vorig)); for (let j = laatst + 1; j < i; j++) P[j].r = meng(P[laatst].r, q.r, glad(laatst, i, j)); vorig = q.r; laatst = i; }
  const eind = TAU * Math.round(vorig / TAU); for (let j = laatst + 1; j < N; j++) P[j].r = meng(vorig, eind, glad(laatst, laatst + 40, j)); for (let z = 0; z < 6; z++) { const R = P.map(q => q.r); for (let i = 1; i < N - 1; i++) P[i].r = (R[i - 1] + 2 * R[i] + R[i + 1]) / 4; }
  let s = 0; for (let i = 0; i < N; i++) { P[i].s = s += P[i].v * STAPT; P[i].dr = (P[min(N - 1, i + 2)].r - P[max(0, i - 2)].r) / (4 * STAPT); } for (let z = 0; z < 8; z++) { const R = P.map(q => q.dr); for (let i = 1; i < N - 1; i++) P[i].dr = (R[i - 1] + 2 * R[i] + R[i + 1]) / 4; } return P;
};
const lees = (P, t) => { const s = klem((t - VAN) / STAPT, 0, P.length - 1.001), i = floor(s), f = s - i, a = P[i], b = P[i + 1], o = {}; for (const n in a) o[n] = meng(a[n], b[n], f); return o; };
const M_ = tabel(HIJ0), voorop = t => meng(.48, .1, HEF(t)), los = t => glad(6.15, 7.35, t);
const plaats = (wie, t) => { // 0 = zij, 1 = hij
  const m = lees(M_, t), u = los(t) * .54; if (wie) return [m.x + u, m.n - .06 * los(t)]; const w = glad(3.95, 4.45, t), a = ZIJ0(min(t, 4.1)), f = voorop(t) * (1 - los(t)); return [meng(a[0], m.x + sin(m.r) * f - u, w), meng(a[1], m.n + cos(m.r) * f + .06 * los(t), w)]; };
const BANEN = [0, 1].map(wie => tabel(t => plaats(wie, t))), EIND = -TAU;
export const stand = (wie, t) => { const o = lees(BANEN[wie], t), d = o.r - EIND, w = glad(6.15, 6.6, t); o.r = EIND + d * (1 - .6 * w); return o; }; // bij het uitglijden draaien ze zich al naar de kijker
// de acht anderen rijden achteraan rustig een langgerekte ronde, elk in zijn eigen tempo van slaan
export const ander = (i, t) => { const L = 2, R = .85, C = 4 * L + TAU * R; let s = ((t * 1.7 + i * C / 8 + .12 * sin(i * 2.4 + t * .5)) % C + C) % C, x, n, r; if (s < 2 * L) { x = -L + s; n = R; r = PI / 2; } else if ((s -= 2 * L) < PI * R) { const a = s / R; x = L + sin(a) * R; n = cos(a) * R; r = PI / 2 + a; } else if ((s -= PI * R) < 2 * L) { x = L - s; n = -R; r = PI * 1.5; } else { const a = (s - 2 * L) / R; x = -L - sin(a) * R; n = -cos(a) * R; r = PI * 1.5 + a; } return { x, n: n - 4.65, r, bocht: abs(x) > L ? 1 : 0 }; };

// H, HAND, POSE en de rest komen uit main.js: hier staat enkel wat dit paar doet
export function maakIjsduo({ THREE, scene, H, HAND, POSE, mengPose, slagen, armen, eindHand, spinHoek, vijver, HEUP, rust }) {
  const ch = cos(RICHTING), sh = sin(RICHTING), wx = (x, n) => x * ch + n * sh, wz = (x, n) => n * ch - x * sh, D = { aan: false }, HIPS = 1.98;
  const punt = (k, x, y, n, w) => eindHand(k, wx(x, n), y, wz(x, n), w), naast = (q, zij, voor) => [q.x + cos(q.r) * zij + sin(q.r) * voor, q.n - sin(q.r) * zij + cos(q.r) * voor];
  // een langgerekte houding op een been: het vrije been gestrekt naar achter, borst open, blik vooruit
  const ZWEEF = [.62, 0, -.62, 0, 0, -.1, 1.45, -.1, .1, 1.5, -.1, 1.22, .05, .05, -.1, .2, .03], DIEP = [.5, 0, -.42, 0, 0, -.5, .9, -.25, -.5, .9, -.25, .95, .12, .05, -.72, 1.12, .03], OPEN = [-.06, 0, -.12, 0, 0, -.12, 1.5, -.1, -.12, 1.5, -.1, .5, .3, .2, -.02, .08, .03], VLIEG = [-.3, 0, -.72, 0, 0, .12, 1.52, -.08, .12, 1.52, -.08, .1, .06, .16, .26, .75, .1];
  D.houding = (m, r, t) => {
    const wie = r === 8 ? 0 : r === 4 ? 1 : -1; m.spin = m.uit = m.los = 0; t = klem(t, -.75, 8.4);
    if (wie < 0) { // de anderen: rustig hun ronde, ieder op zijn eigen slag
      const i = [0, 1, 2, 3, 5, 6, 7, 9].indexOf(r), q = ander(i, t), tempo = 2.1 + .35 * (i * .618 % 1); slagen(t * tempo + i * 2.4, .72 + .16 * sin(i * 3), q.bocht * .5); H.lz -= .2 * q.bocht; const w = .5 + .5 * sin(t * .9 + i * 1.7); armen(.55 * w, [-.1, 1.2 + .2 * sin(i * 5), -.2]); H.hy = .3 * sin(t * .7 + i * 2.1);
      H.x = vijver.x + wx(q.x, q.n); H.z = vijver.z + wz(q.x, q.n); H.ry = q.r + RICHTING; return; }
    const q = stand(wie, t), o = stand(1 - wie, t), hef = HEF(t), hand = 1 - glad(2.0, 2.3, t); let ry = q.r;
    // ---- de basis: lange slagen, elk in zijn eigen ritme, en leunen in de bocht
    const vaart = glad(.5, 2, q.v), fase = wie ? q.s * TAU / 4.7 + 2.5 : q.s * TAU / 4.1 + .4; slagen(fase, .95 * vaart * (1 - .75 * glad(6.2, 6.8, t)), klem(-q.dr / 2.2, -1, 1) * .7); mengPose(POSE.stil, (1 - vaart) * (t > 5 ? 1 : 0)); H.buk *= .8;
    H.lz -= klem(atan(q.v * q.dr / 9.8), -.5, .5) * .85 * (1 - hef * .5) * (wie ? 1 : 1 - glad(4.4, 4.7, t) * (1 - glad(6.3, 6.6, t)));
    if (wie === 0) {
      mengPose(ZWEEF, demp(t, .75, 1.2, 1.75, 2.15)); // een lange zweefstand in de grote bocht
      const u = klem((t - 2.45) / 1.75, 0, 1), spin = demp(t, 2.3, 2.6, 3.95, 4.2); // de pirouette: open beginnen, armen naar binnen, dan omhoog, en open uitkomen
      mengPose(OPEN, spin); mengPose(POSE.schroef, demp(t, 2.85, 3.2, 3.45, 3.75)); mengPose(POSE.schroefHoog, demp(t, 3.35, 3.65, 3.75, 4.05)); ry -= TAU * 4 * spinHoek(u); m.spin = spin * (.35 + .65 * demp(t, 2.8, 3.2, 3.8, 4.1));
      // de lift: ze veert door de knieen, komt los en zweeft als een vogel boven hem, armen open, blik naar voor
      const veer = demp(t, 4.25, 4.5, 4.52, 4.66) + .7 * demp(t, 6.28, 6.4, 6.42, 6.66); for (const k of [0, 1]) { H.b[k][0] = meng(H.b[k][0], -.42, veer); H.b[k][1] = meng(H.b[k][1], .86, veer); }
      if (hef > 0) { const g = glad(.12, .95, hef); mengPose(POSE.stil, glad(0, .2, hef)); mengPose(VLIEG, g); H.lx = 1.28 * g; H.b[1][1] += .1 * sin(t * 3) * g; m.los = glad(0, .25, hef); m.spin = .25 * g; const h = HEUP * m.s, y = meng(h, HIPS, hef); H.y = y - h * cos(H.lx); H.lift = sin(H.lx) * h; } else H.lift = 0;
    } else {
      mengPose(DIEP, demp(t, 1.35, 1.7, 1.95, 2.25) * .8); // hij zakt diep door in de bocht, zijn been gestrekt achter hem
      const rond = demp(t, 2.3, 2.7, 3.85, 4.15); H.a[0] = [meng(H.a[0][0], -.35, rond), meng(H.a[0][1], 1.25, rond), meng(H.a[0][2], -.3, rond)]; H.a[1] = [meng(H.a[1][0], .25, rond), meng(H.a[1][1], 1.15, rond), meng(H.a[1][2], -.2, rond)];
      { const d = atan2(o.x - q.x, o.n - q.n) - q.r, kijk = atan2(sin(d), cos(d)); H.romp += klem(kijk * .3, -.45, .45) * rond; H.hy = meng(H.hy, klem(kijk - H.romp, -1.1, 1.1), max(rond, .45 * hand)); H.hx = meng(H.hx, -.1, rond); } // hij kijkt de hele tijd naar haar
      const draag = max(hef, demp(t, 4.1, 4.4, 6.3, 6.6)); if (draag > 0) { const stap = .1 * sin(t * 2.1), kn = meng(.32, .16, hef) + .3 * demp(t, 4.3, 4.5, 4.52, 4.75) + .3 * demp(t, 6.0, 6.25, 6.3, 6.6); H.b[0] = [meng(H.b[0][0], -kn * .5 - .16 - stap, draag), meng(H.b[0][1], kn, draag), meng(H.b[0][2], .07, draag)]; H.b[1] = [meng(H.b[1][0], -kn * .5 + .22 + stap, draag), meng(H.b[1][1], kn, draag), meng(H.b[1][2], .07, draag)]; H.buk = meng(H.buk, .05, draag); H.romp *= 1 - draag; H.hx = meng(H.hx, -.45 * hef, draag); H.hy *= 1 - draag; }
    }
    // ---- handen: eerst hand in hand in haar spoor, dan zijn handen op haar heupen, en bij het uitglijden weer hand in hand
    const zijK = 1, hx = [.5, .5]; if (hand > 0) { const a = naast(stand(0, t), .3, -.3), b = naast(stand(1, t), .3, .3); punt(zijK, meng(a[0], b[0], hx[0]), 1.08 + .02 * sin(t * 3), meng(a[1], b[1], hx[0]), hand); }
    if (wie) { const g = demp(t, 4.12, 4.4, 6.3, 6.55), z = stand(0, t), hy = meng(HEUP * .93 + .12, HIPS - .06, hef); for (const k of [0, 1]) { const p = naast(z, (k ? 1 : -1) * .15, -.06 * (1 - hef)); punt(k, p[0], hy, p[1], g); } }
    { const w = demp(t, 6.5, 6.7, 6.72, 6.9) * 0; if (w > 0) punt(wie ? 0 : 1, (q.x + o.x) / 2, 1.05, (q.n + o.n) / 2, w); }
    const vX = q.x - (H.lift || 0) * (wie ? 0 : 1) * sin(ry), vN = q.n - (H.lift || 0) * (wie ? 0 : 1) * cos(ry); H.x = vijver.x + wx(vX, vN); H.z = vijver.z + wz(vX, vN); H.ry = ry + RICHTING; if (wie) D.spoor(t);
  };
  // het sleepspoor in het ijs: achter elke schaats een fijne, lichte lijn die langzaam vervaagt
  const NS = 56, LIJN = 4, g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(NS * 2 * LIJN * 3), 3), al = new THREE.BufferAttribute(new Float32Array(NS * 2 * LIJN), 1), I = []; for (let l = 0; l < LIJN; l++) for (let i = 0; i < NS - 1; i++) { const a = (l * NS + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setAttribute('position', pos); g.setAttribute('al', al); g.setIndex(I);
  const spoor = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float al; varying float vA; void main(){ vA=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float vA; void main(){ gl_FragColor=vec4(.9,.97,1.,vA);
    #include <colorspace_fragment>
    }` })); spoor.frustumCulled = false; spoor.visible = false; spoor.renderOrder = 1; scene.add(spoor); D.mesh = spoor;
  D.spoor = t => { spoor.visible = true; for (let l = 0; l < LIJN; l++) { const wie = l >> 1, z = l & 1 ? .07 : -.07; for (let i = 0; i < NS; i++) { const u = t - i * .034, q = stand(wie, max(VAN + .1, u)), op = wie ? 1 : (1 - (HEF(u) > .02 ? 1 : 0)), j = (l * NS + i) * 2, b = .012 + .006 * (l & 1); for (const s of [0, 1]) { const zz = z + (s ? b : -b), x = q.x + cos(q.r) * zz, n = q.n - sin(q.r) * zz; pos.setXYZ(j + s, vijver.x + wx(x, n), .088, vijver.z + wz(x, n)); al.setX(j + s, .75 * op * (1 - i / (NS - 1)) ** 1.3 * glad(.25, .9, q.v)); } } } pos.needsUpdate = al.needsUpdate = true; };
  return D;
}
