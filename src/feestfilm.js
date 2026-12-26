// De shows achter de knop Feest zijn korte verhalen: per periode een eigen verhaal, opgebouwd uit opnames die elkaar op de maat opvolgen.
// Elke opname leent het licht, de schaatsers en het vuurwerk van de show op een vast moment (A), en voegt er zijn eigen regie aan toe. De klok is het geluid.
import { rekT, rekA } from './showklok.js';
<<<<<<< HEAD
export const VS = { slee: undefined, slede: null, spel: false, leeg: false, kerk: false, plaat: null, titel: false, knip: 0, spul: [], als: new Set(), camF: undefined, weg: [], keer: [], randStreng: false, wegSoort: null, ijs: undefined, dagijs: false, ijsIn: undefined, ijsPlan: null, bus: false, lichtjes: false, zwaai: false, staafjes: false, geenElfvuur: false, flMax: 420, t: 0, basis: null, opnlijst: null }; // stand van het verhaal, gelezen door main.js en elfenfeest.js
const wis = () => Object.assign(VS, { slee: undefined, slede: null, spel: false, leeg: false, kerk: false, plaat: null, titel: false, knip: 0, spul: [], als: new Set(), camF: undefined, weg: [], keer: [], randStreng: false, wegSoort: null, ijs: undefined, dagijs: false, ijsIn: undefined, ijsPlan: null, bus: false, lichtjes: false, zwaai: false, staafjes: false, geenElfvuur: false, flMax: 420, t: 0, basis: null, opnlijst: null });
=======
export const VS = { slee: undefined, slede: null, spel: false, leeg: false, kerk: false, plaat: null, titel: false, titelTekst: '', knip: 0, spul: [], als: new Set(), camF: undefined, weg: [], keer: [], randStreng: false, wegSoort: null, ijs: undefined, ijsIn: undefined, ijsPlan: null, bus: false, lichtjes: false, zwaai: false, staafjes: false, geenElfvuur: false, flMax: 420, t: 0, basis: null, opnlijst: null }; // stand van het verhaal, gelezen door main.js en elfenfeest.js
const wis = () => Object.assign(VS, { slee: undefined, slede: null, spel: false, leeg: false, kerk: false, plaat: null, titel: false, titelTekst: '', knip: 0, spul: [], als: new Set(), camF: undefined, weg: [], keer: [], randStreng: false, wegSoort: null, ijs: undefined, ijsIn: undefined, ijsPlan: null, bus: false, lichtjes: false, zwaai: false, staafjes: false, geenElfvuur: false, flMax: 420, t: 0, basis: null, opnlijst: null });
>>>>>>> test-nieuwjaar

export function maakFeestfilm({ k, X, THREE: T3, MAAK }) {
  const V3 = T3.Vector3, kst = k.show.stand, klem = (x, a, b) => x < a ? a : x > b ? b : x, glad = (a, b, x) => { const u = klem((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, mx = (a, b, u) => a + (b - a) * u, meng_ = mx, wil = (a, b) => a + Math.random() * (b - a), pak = l => l[Math.floor(Math.random() * l.length)];
  let S = null, basisS = null, sh = null, V = null;
  // ---- een zachte lichtbol, en de gloeiende pakjes van de kerstman
  let gt = null; const gloed = (s, kl = '#ffffff') => {
    if (!gt) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,225,160,.75)'); q.addColorStop(.45, 'rgba(255,180,80,.22)'); q.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); gt = new T3.CanvasTexture(c); }
    const m = new T3.Sprite(new T3.SpriteMaterial({ map: gt, color: kl, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false, toneMapped: false })); m.scale.setScalar(s); return m; };
  const maakPak = (kl, lint = '#ffe29a') => { const g = new T3.Group(), M = (c, e) => new T3.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: .6 }); g.add(new T3.Mesh(new T3.BoxGeometry(1, .86, 1), M(kl, .75))); for (const r of [0, Math.PI / 2]) { const l = new T3.Mesh(new T3.BoxGeometry(1.04, .9, .2), M(lint, 1)); l.rotation.y = r; g.add(l); } for (const s of [-1, 1]) { const q = new T3.Mesh(new T3.TorusGeometry(.17, .055, 8, 18), M(lint, 1)); q.position.set(s * .17, .56, 0); q.rotation.y = .35 * s; g.add(q); } const h = gloed(4.2, '#ffcf80'); g.add(h); g.halo = h; g.visible = false; k.scene.add(g); return g; };
  let pakjes_ = null; const pakjes = () => pakjes_ ||= ['#d8263a', '#2f9d67', '#3f8fdc', '#e06ab8', '#8a5bd8', '#f08a2e'].map(c => maakPak(c));
  const spat = (p, n = 150, kr = 9, kl = ['#fff3c4', '#ffd77a', '#ffb84a', '#ffffff']) => { for (let i = 0; i < n; i++) { const a = wil(0, Math.PI * 2), r = wil(.15, 1) * kr, vy = wil(.25, 1.25) * kr, w = i / n * .22, e = .05 + .03 * wil(0, 1); X.schiet(new V3(p.x + Math.sin(a) * r * e, p.y + vy * e, p.z + Math.cos(a) * r * e), Math.sin(a) * r, vy, Math.cos(a) * r, pak(kl), wil(.9, 2.1), wil(.18, .5), 0, w); } }; // niet alle vonken op hetzelfde punt en hetzelfde moment: dat gaf een korte, felle flits
  const flits = (p, i = 420, kl = '#ffd9a0') => { X.flits.color.set(kl); X.flits.position.copy(p); X.flits.intensity = i; };
  // een pakje valt van hoog en landt op tijd tl op plek [x, z]
  const valt = (g, t, tl, x, z, van = [0, 16, -6], y0 = null) => { const u = (t - (tl - 1.15)) / 1.15, gr = (y0 ?? k.hoogte(x, z)) + .55; if (u < 0 || t >= tl) { if (t >= tl && g.visible) g.visible = false; return null; } const e = u * u * .72 + u * .28; g.visible = true; g.position.set(x + van[0] * (1 - u), gr + van[1] * (1 - e), z + van[2] * (1 - u)); g.rotation.set(u * 2.2, u * 5, u * 1.3); g.scale.setScalar(1); g.halo.scale.setScalar(meng_(4.2, 2.1, glad(.72, .96, u)) + .3 * Math.sin(t * 20)); for (let i = 0; i < 4; i++) X.schiet(g.position.clone(), wil(-.7, .7), wil(.2, 1.4), wil(-.7, .7), pak(['#ffe6a6', '#ffc65a', '#fff4d8']), wil(.5, 1.1), wil(.18, .4), 0); return g.position; };
  // ---- een eigen vliegroute voor de slee
  const route = (P, op = 1) => { const c = new T3.CatmullRomCurve3(P.map(p => new V3(...p)), false, 'centripetal'), B = { punten: [], L: 0, show: true }; let v = null, l = 0; for (let i = 0; i <= 600; i++) { const p = c.getPoint(i / 600); if (v) l += p.distanceTo(v); B.punten.push({ p, op: typeof op === 'function' ? op(i / 600, p) : op, tempo: .5, l }); v = p; } B.L = l; return B; };
  const plekOp = (B, l) => { const P = B.punten; let i = 0; while (i < P.length - 2 && P[i + 1].l < l) i++; const u = klem((l - P[i].l) / ((P[i + 1].l - P[i].l) || 1), 0, 1); return [mx(P[i].p.x, P[i + 1].p.x, u), mx(P[i].p.y, P[i + 1].p.y, u), mx(P[i].p.z, P[i + 1].p.z, u)]; };
  const SPOOK = route([[0, -80, 0], [4, -80, 0], [8, -80, 0]], 0), slee = (B, l, v) => { VS.slee = { B, l: klem(l, 0, B.L), v }; }, geenSlee = () => { VS.slee = { B: SPOOK, l: 1, v: 0 }; };
  // ---- het licht van een opname: alles uit, of alles aan vanaf tijd T
  const donker = () => Object.assign(S, { boomUit: 0, uit: -99, boom: [1e3, 1e3 + 1], golf: [1e3, 1e3 + 1], op: [1e3, 1e3 + 1], start: 1e3, ster: 1e3, juich: [], sprong: [], roep: [], kerk: [[0, 0], [1e3, 0], [1e3 + 1, 0]], boek: [[1e9, () => {}]] });
  const licht = (T, o = {}) => Object.assign(S, { boomUit: 0, uit: -99, boom: [T - .02, T + .25], golf: [T - .02, T + .45], op: [T - .05, T + .3], start: T, ster: -99, juich: [[T, .05, 2.2], [T + 4, 0, 1.6], [T + 8, 0, 1.6]], sprong: [], roep: [], kerk: [[0, 0], [T - .01, 9], [T + 3.5, 8], [T + 7, 10], [T + 11, 11]], boek: [[1e9, () => {}]], ...o });
  // ---- het gezin uit de winter
  const gzWeg = () => { for (const m of k.gezin || []) m.F = undefined; }, gz = (i, F) => { k.gezin[i].F = { ry: 0, ...F }; };
  const loopt = (i, a, b, v, t, o = {}) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = klem(v * t, 0, L), u = s / L, rem = glad(0, .7, L - s), r = Math.atan2(b[0] - a[0], b[1] - a[1]); gz(i, { x: mx(a[0], b[0], u), z: mx(a[1], b[1], u), ry: r, weg: s + (o.fase || 0), loopt: rem, ...o }); };
  const pas = f => { const a = k.camera.aspect, q = .5625 / a; return klem(2 * Math.atan(Math.tan(f * Math.PI / 360) * (a < .5625 ? q : q ** .42)) * 180 / Math.PI, 18, 104); }; // de opnames zijn getekend voor een beeld van 9 op 16. Op een smaller scherm gaat de hoek open, zodat de breedte gelijk blijft; op een breed scherm een stuk dicht, zodat er niets bijkomt dat niet in beeld hoort
  const api = { pas, k, X, V3, T3, klem, glad, mx, wil, pak, gloed, get pakjes() { return pakjes(); }, spat, flits, valt, route, plekOp, slee, geenSlee, donker, licht, gzWeg, gz, loopt, get S() { return S; }, kst };

  const camVan = o => { const A0 = o.A, L = o.duur * (o.r || 1), t0 = rekT(A0), t1 = rekT(A0 + L); return w => { const u = klem((rekA(t0 + w * (t1 - t0)) - A0) / L, 0, 1); /* de klok van de show versnelt en vertraagt; de camera van een opname loopt altijd gelijk met het geluid */ const [d, p, f] = o.cam(u, u * o.duur); return [d, p, o.wijd ? f : pas(f)]; }; };
  const hC = new T3.PerspectiveCamera(), vast = new Map(); // onzichtbaar meekijken: wie staat er half in beeld
  const VERHALEN = {}; // elk verhaal wordt pas gemaakt als het nodig is, en blijft dan klaarstaan
  function verhaal(naam) {
    if (VERHALEN[naam]) return VERHALEN[naam]; const F = {}, r = MAAK[naam]({ F, k, X, VS, a: api }); let t = 0; const T0 = {}; for (const n of r.orde) { T0[n] = t; t += F[n].duur; } return VERHALEN[naam] = { naam, F, T0, duur: t, ...r };
  }
  const stappen = n => Math.max(2, Math.round(n));
  function begin(naam, warm) {
    const o = V.F[naam], t0 = V.T0[naam]; o.t0 = t0; sh?.o.voorbij?.(); VS.knip++; sh = { o, naam, t0 }; VS.t = t0; VS.flMax = o.flitsMax ?? (o.duur > 7 ? 200 : 420); VS.ijs = undefined; kst.ijsEigen = undefined; VS.ijsIn = undefined; VS.slee = undefined; VS.camF = undefined; VS.weg = o.weg || []; VS.keer = o.keer || []; /* wie in deze kringen [x, z, straal] met de rug naar de camera staat, draait zich om */ VS.wegSoort = o.wegSoort || ['kuiert', 'loopt']; VS.geenElfvuur = !!o.stilvuur || !!o.meer?.tekst || !!o.meer?.regie; /* staat er tekst in de lucht, dan vliegt er niets voor */ VS.bus = !!o.bus; VS.lichtjes = !!o.lichtjes; VS.kerk = !!o.kerk;
    X.nieuwBeeld(); X.RUIMTE_.clear(); if (pakjes_) for (const g of pakjes_) g.visible = false; X.pijlen.length = 0; X.flits.intensity = 0; k.uTijd.value += 9; k.cadeaus.length = 0; gzWeg(); if (o.sfeer) k.kiesSfeer(o.sfeer, true);
    S = kst.S = { ...basisS, van: typeof o.van === 'number' ? o.van : 0, rust: [], verhaal: true, dag: !!o.dag, sprong: [] };
    sh.zetS = () => { const A0 = X.rekT(o.A), A1 = X.rekT(o.A + o.duur * (o.r || 1)), cam = camVan(o); S.opnames = [{ t: A0, naam: o.naam || naam, ...o.meer, breed: cam, smal: cam }, { t: A1 + 1e-3, naam: 'aftellen na', breed: cam, smal: cam }]; S.rust = [A0]; if (VS.opnlijst) { S.opnames = VS.opnlijst(pas); S.rust = S.opnames.map(q => q.t); } };
    kst.nr = 0; if (!o.eigen && !o.dag) donker(); o.zet?.(t => X.rekT(o.A + t * (o.r || 1)), api); sh.zetS(); if (o.stilvuur) S.opnames[0].tekst = 1; // stil: geen vuurwerk voor het moment daar is
    kst.klok = o.A; const spoor_ = t => { if (o.trein !== undefined) k.trein.hoek = o.trein + t * (o.treinV || 0); }; /* ook tijdens het klaarzetten staat de trein al waar hij hoort */ spoor_(0); if (o.voor && !o.begin) o.voor(0, 1 / 30, api); k.werkBij(1 / 30); if (!V) return; /* overgeslagen, net op een beeldwissel */ X.pijlen.length = 0; X.flits.intensity = 0; o.begin?.(api); X.RAND.o = null;
    for (let i = -Math.ceil(stappen(warm) / 2); i < 0; i++) { const t = i / 15; kst.klok = o.A + Math.min(0, t); spoor_(t); o.voor?.(Math.min(0, t), 1 / 15, api); k.werkBij(1 / 15); if (!V) return; } // twee grote stappen in plaats van vier kleine: even ver in de tijd, half zoveel rekenwerk op de beeldwissel
  }
  return {
    VS, verhaal, T3,
    start(naam) { V = verhaal(naam); basisS = VS.basis = kst.S; sh = null; VS.staafjes = !!V.staafjes; V.start?.(); kst.film = { A: V.van || 0, V }; kst.klok = V.van || 0; /* de showklok begint waar de film begint: stond ze een beeld lang op nul, dan vuurde het draaiboek daar al de 0 van het aftellen af */ return V; },
    // tau = tijd in het verhaal. Bij een nieuwe opname staat alles klaar voor het eerste beeld getekend wordt
    naar(tau, dt, warm = 4) {
      if (!V) return; const L = V.orde; let i = 0; while (i < L.length - 1 && V.T0[L[i + 1]] <= tau + (V.van ? -V.van : 0) + 1e-4) i++; const u = tau - (V.van || 0);
      if (!sh || sh.naam !== L[i]) begin(L[i], warm); if (!sh) return; const o = sh.o, t = Math.max(0, u - sh.t0); kst.klok = o.A + t * (o.r || 1); VS.t = u; if (o.trein !== undefined) k.trein.hoek = o.trein + t * (o.treinV || 0); o.voor?.(t, dt, api);
    },
    get duur() { return V ? V.duur + (V.van || 0) : 0; },
    stop() { if (!V) return; for (const n of V.orde) V.F[n].voorbij?.(); V.stop?.(); if (pakjes_) for (const g of pakjes_) g.visible = false; gzWeg(); V = sh = S = null; kst.film = null; kst.ijsEigen = undefined; wis(); X.RUIMTE_.clear(); X.RAND.o = null; X.RAND.n = (X.RAND.n || 0) + 1; X.RAND.C = []; }
  };
}
