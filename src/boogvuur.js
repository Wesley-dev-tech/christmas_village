// Al het grondvuurwerk van de nieuwjaarsfilm: de boog met de aftelklok, de daken, de toren, de kramen, de laan, de molen, rond het dorp en rond het ijs. Pas vanaf nul, nooit ervoor.
// Elk vuurpunt heeft een eigen partij uit de mars (lichtshow.js): hoge noot = hoge straal. Elke rij heeft haar eigen rol tegenover de andere: de boog en de daken spelen de melodie, de laan loopt op de tel, de kramen spelen de naslag, de toren de accenten.
// Op de boog komen daar vuurpotten met een staart bij, brede vonkenstoten, twee draaiende zonnetjes en een waterval achter het bord.
// Elke vonk wordt een keer gemaakt, met zijn plaats, snelheid en geboortetijd. De grafische kaart laat hem stijgen, vallen en doven. Alles hangt aan de filmtijd: hetzelfde moment geeft altijd hetzelfde beeld.
import { NT, NP, noot } from './lichtshow.js';
const { sin, cos, PI, exp, floor, min, max, abs, sqrt, round } = Math, klem = (x, a, b) => x < a ? a : x > b ? b : x, glad = (a, b, x) => { const u = klem((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const M = 11, STAP = 1 / 80, W = .9, G = 9, PLAATS = 9000; // vuurpunten op de boog, tijdstap waarin vonken ontstaan, luchtweerstand, zwaartekracht, en hoeveel vonken er tegelijk kunnen zijn
const lot = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
const SNEL = (() => { const top = v => { const t = Math.log(1 + v * W / G) / W; return (v + G / W) * (1 - exp(-W * t)) / W - G * t / W; }, L = []; let v = 0; for (let h = 0; h < 15; h += .05) { while (top(v) < h) v += .02; L.push(v); } return h => L[klem(round(h * 20), 0, L.length - 1)]; })(); // welke snelheid hoort bij welke hoogte
const trio = t => t >= 16 && t < 24, zig = (c, n) => { if (n < 1) return 0; const q = c % (2 * n); return q <= n ? q : 2 * n - q; }, NOOTH = t => klem((NP[max(0, noot(t + .01))] - 66) / 24, 0, 1);
const ACC = [[0, 1], [32, .95], [44, .9], [48, .8], [52, 1], [60, .85], [62, .85], [63, .9], [64, 1], [64.5, .9], [65, .95], [65.5, 1], [66, 1.1], [67, 1.12], [68, 1.15]];
// ---- een partij voor een rij van n vuurpunten: per punt een lijst [tijd, hoogte van 0 tot 1, hoe vlug het zakt]
const PATRONEN = ['golf', 'loop', 'schaar', 'omenom', 'vraag'];
function partij(n, rol, sch) {
  const P = [...Array(n)].map(() => []), bij = (t, i, h, uit = 4.4) => { if (i >= 0 && i < n) P[i].push([t, h, uit]); }, L = []; // de tijden waarop deze rij speelt
  if (rol === 'melodie') { for (const t of NT) if (t >= 0 && t < 64) L.push(t); } else for (let q = 0; q < 256; q++) { const t = q / 4; if (rol === 'loop' || rol === 'tel' && q % 2 === 0 || rol === 'naslag' && q % 2 === 1 || rol === 'accent' && q % 4 === 0) L.push(t); }
  let zin = -1, c = 0; for (const t of L) { const z = floor(t / 4), pt = PATRONEN[(z * 3 + sch + floor(z / 5)) % 5], p = NOOTH(t), k = trio(t) ? .66 : t >= 52 ? 1 : .9, h = (.36 + .58 * p) * k; if (z !== zin) { zin = z; c = 0; }
    if (pt === 'loop' || n < 3) bij(t, zig(c, n - 1), h);
    else if (pt === 'schaar') { const m = floor((n - 1) / 2), i = zig(c, m); bij(t, i, h); if (n - 1 - i !== i) bij(t + .03, n - 1 - i, h * .7); }
    else if (pt === 'golf') { const i = round(p * (n - 1)); bij(t, i, h * 1.05); bij(t + .08, i - 2, h * .6); bij(t + .08, i + 2, h * .5); }
    else if (pt === 'omenom') { const e = (n + 1) >> 1, i = (c * 3 % e) * 2 + (c & 1); bij(t, i, h); if (n > 6) bij(t, ((c * 3 + 2) % e) * 2 + (c & 1), h * .64); }
    else { const m = n >> 1, i = round(p * (m - 1)); bij(t, t % 2 < 1 ? i : n - 1 - i, h); if (m > 3) bij(t + .06, t % 2 < 1 ? (i + 2) % m : n - 1 - (i + 2) % m, h * .55); }
    c++; }
  if (sch < 9) for (let s = 0; s < 64; s++) for (let i = 0; i < n; i++) bij(s + (.7 * (s & 1 ? i : n - 1 - i) + .08 * lot(i + s)) / n, i, (.4 + .2 * lot(i * 3.7 + s)) * (trio(s) ? .34 : 1), 5.5); // daaronder loopt op elke hele seconde een lage golf door de rij, de ene keer naar links en de andere naar rechts
  for (const [t, kr] of ACC) for (let i = 0; i < n; i++) if (t < 60 || t >= 66 || (i * 7 + round(t * 2)) % 4 !== 0) bij(t + abs(i - (n - 1) / 2) * .04, i, kr * (.78 + .22 * lot(i * 3.1 + t + sch)), t === 68 ? 1.1 : t >= 66 ? 1.6 : t === 52 ? 1.5 : t < 60 ? 2.4 : 3);
  for (const l of P) l.sort((a, b) => a[0] - b[0]); return P;
}
// hoe hoog een punt nu staat, van 0 tot 1. Tussen de noten rust het op een lage, levende straal
const hoogte_ = (l, i, A) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; l[m][0] <= A ? a = m + 1 : b = m; } let h = 0; for (let q = max(0, a - 7); q < a; q++) { const [t, v, uit] = l[q], d = A - t; if (d < 3) h = max(h, v * glad(0, .035, d) * exp(-max(0, d - .07) * uit)); } return max(h, (trio(A) ? .08 : .2) + .035 * sin(A * (2.1 + .37 * i) + i * 2.4) + .02 * sin(A * 7.3 + i * 1.9)) * (1 - glad(68.9, 69.7, A)); };
const ROL = { boog: ['melodie', 0], dak: ['melodie', 2], laan: ['loop', 1], kraam: ['naslag', 3], toren: ['accent', 4], molen: ['tel', 1], ring: ['tel', 3], muur: ['naslag', 0], voet: ['tel', 4], rand: ['naslag', 2], waaier: ['tel', 9] }, KLAAR = new Map(), van = (soort, n) => { const s = soort + n; let q = KLAAR.get(s); if (!q) KLAAR.set(s, q = partij(n, ...(ROL[soort] || ROL.ring))); return q; };
export const vuurHoogte = (soort, i, n, A) => A < 0 ? 0 : hoogte_(van(soort, n)[i], i, A);
// ---- wat er op de boog nog bij komt
const KOMEET = [], STOOT = [];
{ for (let i = 0; i < M; i++) for (const e of van('boog', M)[i]) e[1] = min(1.15, e[1]); for (let s = 0; s < 64; s += .5) if (s > 2 && !trio(s) && s % 1) { const i = floor(lot(s * 7.3) * M); STOOT.push([s, i], [s + .02, (i + 5) % M]); }
  for (let s = 2; s < 64; s += 2) if (!trio(s) && !ACC.some(q => q[0] === s)) { const i = floor(s * 1.5) % 5; KOMEET.push([s, i, 5.2], [s + .25, M - 1 - i, 4.6]); } // op elke maat een vuurpot links, en het antwoord rechts
  for (const [t, kr] of ACC) { const L = t === 60 ? [4, 6] : t === 62 ? [2, 8] : t === 63 ? [0, 5, 10] : t === 64.5 || t === 65.5 ? [0, 2, 4, 6, 8, 10] : t >= 66 ? [...Array(M).keys()] : t === 48 ? [0, 2, 4, 6, 8, 10] : [1, 3, 5, 7, 9]; for (const i of L) KOMEET.push([t + abs(i - 5) * .035, i, (5.2 + 1.3 * lot(i * 5 + t)) * kr]); if (t) for (const i of [1, 5, 9]) STOOT.push([t, i]); }
  for (const L of [KOMEET, STOOT]) L.sort((a, b) => a[0] - b[0]); }
const WATERVAL = [[0, 2], [32, 34.6], [52, 55.4], [60, 69.2]], ZON = [[4, 8], [40, 44], [48, 50.5], [52, 56], [60, 68.8]], in_ = (L, A, op, uit) => { for (const [a, b] of L) if (A >= a && A < b) return glad(a - .01, a + op, A) * (1 - glad(b - uit, b, A)); return 0; };
export function maakBoogvuur({ T3, scene, renderer }) {
  const S = 16, data = new Float32Array(PLAATS * S).fill(-99), buf = new T3.InstancedInterleavedBuffer(data, S, 1); buf.setUsage(T3.DynamicDrawUsage); const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = PLAATS;
  [['p0', 0], ['v0', 4], ['k0', 8], ['e0', 12]].forEach(([n, o]) => g.setAttribute(n, new T3.InterleavedBufferAttribute(buf, 4, o))); // p0 = plaats en geboorte, v0 = snelheid en duur, k0 = kleur en soort, e0 = maat, bodem, helderheid, zwaartekracht
  const u = { uA: { value: 0 }, uPx: { value: .002 }, uVer: { value: 1 }, uL: { value: 1 } }, mat = new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, uniforms: u,
    vertexShader: `attribute vec4 p0,v0,k0,e0; uniform float uA,uPx,uVer,uL; varying vec2 vU; varying vec4 vK; varying float vS;
      vec3 baan(float a){ float e=(1.-exp(-${W}*a))/${W}; return p0.xyz+v0.xyz*e-vec3(0.,e0.w*(a-e)/${W},0.); }
      void main(){ float a=uA-p0.w; vU=position.xy; vS=k0.a; if(a<0.||a>v0.w){ gl_Position=vec4(2.,2.,2.,1.); vK=vec4(0.); return; } float u=a/v0.w; vec3 p=baan(a);
        if(k0.a>.5){ vec4 q=viewMatrix*vec4(p,1.); float m=e0.x*(k0.a>1.5?.45+1.1*u:1.); vU=vec2(position.x,position.y*2.-1.); q.xy+=vU*max(m,uPx*2.*-q.z); gl_Position=projectionMatrix*q; vK=vec4(k0.rgb,uL*e0.z*(k0.a>1.5?sin(3.14159*min(1.,u*1.4+.06))*(1.-u):1.-smoothstep(.7,1.,u))); return; }
        vec4 A=projectionMatrix*viewMatrix*vec4(p,1.), B=projectionMatrix*viewMatrix*vec4(baan(max(0.,a-.045-.05*u)),1.); if(A.w<2.6||B.w<2.6){ gl_Position=vec4(2.,2.,2.,1.); vK=vec4(0.); return; }
        float ver=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 l=(A.xy/A.w-B.xy/B.w)*vec2(ver,1.); float lang=length(l); l=lang>1e-5?l/lang:vec2(0.,1.); float br=max(e0.x*(1.-.45*u)*projectionMatrix[1][1]/A.w,uPx*uVer);
        vec4 P=mix(B,A,position.y); P.xy+=(vec2(-l.y,l.x)*position.x+l*(position.y*2.-1.))*br/vec2(ver,1.)*P.w; gl_Position=P;
        vec3 kl=mix(mix(vec3(1.,.9,.66),k0.rgb,smoothstep(.06,.34,u)),vec3(1.,.42,.1),smoothstep(.7,1.,u)); float tw=.72+.4*fract(p0.w*91.7+floor(uA*30.)*.37);
        vK=vec4(kl,uL*e0.z*(1.-smoothstep(.55,1.,u))*mix(1.,tw,smoothstep(.3,.6,u))*smoothstep(e0.y,e0.y+.7,p.y)*smoothstep(2.6,6.,A.w)); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vK; varying float vS; void main(){ float a; if(vS>.5){ float l=length(vU); if(l>1.) discard; a=vS>1.5?pow(1.-l,1.6):pow(1.-l,2.4)+.9*(1.-smoothstep(.1,.26,l)); } else a=pow(1.-abs(vU.x),1.4)*smoothstep(0.,.4,vU.y); gl_FragColor=vec4(vK.rgb*a*vK.a,1.);
      #include <colorspace_fragment>
      }` });
  const mesh = new T3.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; scene.add(mesh); let vol = true; mesh.onAfterRender = () => { vol = false; };
  // de vuurpunten op de boog: elk op zijn plaats op de kromming, waaierend naar buiten
  const PUNT = [...Array(M)].map((_, i) => { const a = (i - 5) / 5 * 1.27; return { x: sin(a) * 2.98, y: 4.12 + cos(a) * 2.98, z: 14.12, a: a * .5, h: 4.7, bodem: 3.1, dik: 1.25, soort: 'boog', idx: i, n: M }; }), pot = new T3.InstancedMesh(new T3.CylinderGeometry(.07, .09, .2, 8), new T3.MeshLambertMaterial({ color: '#2a2630' }), M); { const m = new T3.Matrix4(), q = new T3.Quaternion(), z = new T3.Vector3(0, 0, 1), een = new T3.Vector3(1, 1, 1); PUNT.forEach((p, i) => pot.setMatrixAt(i, m.compose(new T3.Vector3(p.x, p.y - .06, p.z), q.setFromAxisAngle(z, -p.a), een))); } pot.visible = false; scene.add(pot);
  const VAST = 48, c = new T3.Color(), c2 = new T3.Color(), KN = new Map(), rgb = h => { let q = KN.get(h); if (!q) KN.set(h, q = new T3.Color(h)); return q; }; let i_ = VAST, aantal = 0, laatst = -1e9, dicht = 1, sleutel = '';
  const zet = (n, x, y, z, t, vx, vy, vz, duur, k, soort, maat, bodem, licht, zw) => { const o = n * S; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = t; data[o + 4] = vx; data[o + 5] = vy; data[o + 6] = vz; data[o + 7] = duur; data[o + 8] = k.r; data[o + 9] = k.g; data[o + 10] = k.b; data[o + 11] = soort; data[o + 12] = maat; data[o + 13] = bodem; data[o + 14] = licht; data[o + 15] = zw; };
  const vonk = (...a) => { zet(i_, ...a); aantal++; if (++i_ >= PLAATS) i_ = VAST; };
  const straal = (P, h, t, n0, k, maat) => { const v = SNEL(h), n = lot(n0), wijd = (.045 + .17 * lot(n0 + .3) ** 2) * (P.breed ?? 1), rond = lot(n0 + .6) * 2 * PI, s = v * (.72 + .3 * sqrt(n)), hk = (P.a || 0) + sin(rond) * wijd, vz = P.soort === 'boog' ? -.35 * lot(n0 + .8) : cos(rond) * wijd * s; vonk(P.x, P.y, P.z, t, sin(hk) * s, cos(hk) * s, vz, min(2.3, (.5 + .75 * lot(n0 + .9)) * (2 * s / G) + .12), k, 0, maat, P.bodem, .72, G); };
  const pijl = (P, h, t, k) => { const bodem = P.bodem, dk = P.soort === 'boog' ? 1 : 1.9, groot = P.soort === 'boog' ? 1 : 1.8, v = SNEL(h), hk = (P.a || 0) * .55, vx = sin(hk) * v, vy = cos(hk) * v, T = Math.log(1 + v * W / G) / W * 1.02, n = lot(t * 3 + P.x); vonk(P.x, P.y, P.z, t, vx, vy, -.25, T, c2.copy(k).lerp(rgb('#fff3d0'), .55), 1, .17 * dk, bodem, .95, G); vonk(P.x, P.y, P.z, t, 0, .4, 0, .22, rgb('#ffe2a0'), 1, .55, bodem, .8, 0); // de kop, en de korte flits in de pot
    for (let j = 0; j < 26; j++) { const a = T * (j + .5) / 26, e = (1 - exp(-W * a)) / W, r = exp(-W * a), q = n * 77 + j; vonk(P.x + vx * e, P.y + vy * e - G * (a - e) / W, P.z - .25 * e, t + a, vx * r * .15 + (lot(q) - .5) * .9, vy * r * .1 - .5 * lot(q + .2), -.3 * lot(q + .4), .35 + .45 * lot(q + .7), k, 0, .03 * dk, bodem, .8, 3.5); }
    const e = (1 - exp(-W * T)) / W, y = P.y + vy * e - G * (T - e) / W; for (let j = 0; j < 16; j++) { const a = j / 16 * 2 * PI + n * 6, s = (1.5 + 1.1 * lot(n * 31 + j)) * groot; vonk(P.x + vx * e, y, P.z - .25 * e, t + T, cos(a) * s, sin(a) * s, -.3, .45 + .3 * lot(j + n * 9), k, 0, .03 * dk, bodem, .85, 4); } }; // bovenaan spat hij open
  const kleur = (P, K) => c.copy(rgb(P.koud ? '#dfe9ff' : K[P.idx % 4])).lerp(rgb(K[P.idx % 4]), P.koud ? .35 : 0), EIND = 69.6;
  return {
    PUNT,
    // A = filmtijd, K = de vier kleuren van de zin, boog = staat de boog met de aftelklok in beeld, L = de andere vuurpunten van dit beeld { x, y, z, h, bodem, soort, idx, n }, ver = hoe ver de camera staat (meter), sl = naam van het beeld
    beeld(A, K, boog, L, ver, sl) {
      pot.visible = boog; const P_ = boog ? PUNT.concat(L) : L; if (A < 0 || !P_.length) { mesh.visible = false; laatst = -1e9; return; } mesh.visible = true; u.uA.value = A; u.uPx.value = 1 / renderer.domElement.height; u.uVer.value = ver > 60 ? 1.5 : 1.15; dicht = ver > 60 ? .3 : ver > 34 ? .8 : 1; u.uL.value = ver > 60 ? .5 : ver > 34 ? .8 : 1;
      let alles = false; if (sl !== sleutel || A < laatst || A - laatst > 2) { sleutel = sl; laatst = max(-1e-6, A - 2); data.fill(-99); i_ = VAST; alles = true; } // een nieuw beeld begint met alle vonken die er op dat moment al zijn
      const n0 = floor(laatst / STAP + 1e-6) + 1, n1 = floor(A / STAP + 1e-6), start = i_; aantal = 0;
      for (let n = n0; n <= n1; n++) { const t = n * STAP; if (t > EIND) break;
        P_.forEach((P, i) => { if (P.vrij === false) return; if (P.soort === 'waaier') { for (const [q, v] of van('waaier', P.n)[P.idx]) if (v > .3 && q > t - STAP - 1e-7 && q <= t + 1e-7) pijl(P, P.h * min(1, .45 + .6 * v), q, kleur(P, K)); return; } /* vuurpotten op de grond: op zijn eigen noot schiet er een komeet uit */ const h = P.h * vuurHoogte(P.soort, P.idx, P.n, t); if (P.koud && h < .4) return; const m = floor((60 + 125 * min(3.6, h)) * (P.dik ?? 1) * dicht * STAP + lot(n * 1.37 + i * 5.1)); kleur(P, K); for (let j = 0; j < m; j++) straal(P, h, t - STAP * lot(n + j * .31 + i), n * 13.7 + i * 101.3 + j * 7.9, c, P.soort === 'boog' ? .027 : .032); if ((n + i * 5) % 26 === 0 && ver < 60) vonk(P.x, P.y + .2, P.z - .1, t, .25 * (lot(n + i) - .5) + .12, .5 + .25 * min(4, h), -.2, 1.5, c2.copy(c).lerp(rgb('#c8b8b0'), .6), 2, .5, P.bodem, .055, -.2); /* wat rook die het licht vangt */ });
        if (!boog) continue;
        const w = in_(WATERVAL, t, .1, .7); if (w > 0) { const m = floor(900 * w * dicht * STAP + lot(n * 2.11)); for (let j = 0; j < m; j++) { const q = n * 3.3 + j * 11.1, a = (lot(q) - .5) * 2.9; vonk(sin(a) * 2.62, 4.1 + cos(a) * 2.62, 13.86, t, (lot(q + .2) - .5) * .7, -.5 - 1.1 * lot(q + .4), -.25 * lot(q + .6), .75 + .45 * lot(q + .8), rgb('#ffcf7a'), 0, .026, 2.9, .8, 5.5); } } // de waterval valt achter het bord en dooft ruim boven de hoofden
        const z = in_(ZON, t, .3, .4); if (z > 0) for (const s of [-1, 1]) { const vaart = 9 + 5 * exp(-(t % .5) * 5), hk = s * t * 11, m = floor(300 * z * dicht * STAP * vaart / 11 + lot(n * 1.9 + s)); for (let j = 0; j < m; j++) { const q = n * 5.7 + j * 3.1 + s, a = hk + floor(lot(q) * 3) * 2.094 + (lot(q + .4) - .5) * .25, v = (2.6 + 1.5 * lot(q + .2)) * (.75 + .35 * exp(-(t % .5) * 5)); vonk(s * 3.45 + cos(a) * .26, 5 + sin(a) * .26, 14.1, t, -s * sin(a) * v + cos(a) * .7, s * cos(a) * v + sin(a) * .7, -.15, .22 + .2 * lot(q + .7), rgb(K[s > 0 ? 1 : 0]), 0, .027, 3.3, .85, 3); } }
        for (const [q, i, h] of KOMEET) if (q > t - STAP - 1e-7 && q <= t + 1e-7) pijl(PUNT[i], h, q, c.copy(rgb(K[(i + 1) % 4])));
        for (const [q, i] of STOOT) if (q > t - STAP - 1e-7 && q <= t + 1e-7) { const P = PUNT[i]; c.copy(rgb(K[(i + 2) % 4])); for (let j = 0; j < 70 * dicht; j++) { const e = q * 17 + j * 2.3 + i, a = P.a + (lot(e) - .5) * 1.7, v = 3.2 + 3.4 * lot(e + .3); vonk(P.x, P.y, P.z, q, sin(a) * v, cos(a) * v, -.5 * lot(e + .5), .32 + .4 * lot(e + .7), c, 0, .028, 3.1, .85, 7); } vonk(P.x, P.y + .1, P.z, q, 0, .3, 0, .16, rgb('#fff0c0'), 1, .6, 3.1, .7, 0); }
      }
      // de gloed in de mond van elke fontein leeft mee met haar straal
      for (let i = 0; i < VAST; i++) { const P = P_[i]; if (!P || P.vrij === false || P.soort === 'waaier' || A > EIND) { data[i * S + 3] = 1e6; continue; } const h = P.h * vuurHoogte(P.soort, P.idx, P.n, A), q = min(3.6, h); zet(i, P.x + sin(P.a || 0) * .1, P.y + .12, P.z, A, 0, 0, 0, 1, c2.copy(rgb('#ffdf9c')).lerp(kleur(P, K), .25), 1, .13 + .11 * q, -99, P.koud && h < .4 ? 0 : .3 + .16 * q, 0); }
      { const zn = boog && A < EIND ? in_(ZON, A, .3, .4) : 0; [-1, 1].forEach((s, j) => zet(VAST - 1 - j, s * 3.45, 5, 14.1, A, 0, 0, 0, 1, rgb('#ffe2a0'), 1, .34, -99, .75 * zn, 0)); }
      laatst = A; if (alles || start + aantal > PLAATS) vol = true; if (vol) buf.clearUpdateRanges(); else { buf.addUpdateRange(0, VAST * S); if (aantal) buf.addUpdateRange(start * S, aantal * S); } buf.needsUpdate = true; /* enkel de nieuwe vonken gaan naar de grafische kaart. Wat nog niet getekend is, blijft klaarstaan */
    },
    weg() { mesh.visible = pot.visible = false; laatst = -1e9; }
  };
}
