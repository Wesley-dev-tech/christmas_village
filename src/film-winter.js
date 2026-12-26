// Winter: sneeuwpret. Overdag vallen er dikke vlokken en speelt iedereen buiten, dan valt de schemer, en in het donker is het gezellig bij het vuur.
// Plaatsen: de weg naar het dorp, de glijbaan, de sleeheuvel, het sneeuwballengevecht, de rendierwei, de konijntjes, de halte, Word een elf, de elfenhuisjes, de verhaaltjes, de sneeuwman, het kampvuur, het koekjeshuis en de elfenboom
export default ({ F, k, X, VS, a: A_ }) => {
  const { V3, T3, klem, glad, mx } = A_, M = 1.6, a3 = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u), zacht = u => u * u * (3 - 2 * u), breed = () => k.camera.aspect > .8; // M = een maat
  const SH = (n, v = 0, w = 1, m) => u => { const s = k.kermis.shots[n][m || (breed() ? 'breed' : 'smal')], q = v + (w - v) * u; return typeof s === 'function' ? s(q) : [a3(s[1], s[4] ?? s[1], q), a3(s[0], s[3] ?? s[0], q), s[2]]; }; // de opnames die de kermis en het elfendorp zelf al hebben
  const tussen = (d0, p0, d1, p1, f) => u => { const e = zacht(u); return [a3(d0, d1, e), a3(p0, p1, e), f]; };
  // ---- dikke vlokken rond de camera. Ze vallen gewoon door als het beeld wisselt
  const BX = [26, 22, 26], NV = 2600, VL = new T3.BufferGeometry(); { const p = new Float32Array(NV * 3), w = new Float32Array(NV * 2); let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647; for (let j = 0; j < NV; j++) { p.set([r() * BX[0], r() * BX[1], r() * BX[2]], j * 3); w.set([r(), r()], j * 2); } VL.setAttribute('position', new T3.BufferAttribute(p, 3)); VL.setAttribute('w', new T3.BufferAttribute(w, 2)); }
  const vm = new T3.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, c: { value: new V3() }, h: { value: 1 }, a: { value: 1 }, kl: { value: new T3.Color('#ffffff') } },
    vertexShader: 'attribute vec2 w; uniform float t,h; uniform vec3 c; varying float v; void main(){ vec3 B=vec3(26.,22.,26.), q=position; q.y-=t*(1.5+w.x*.9); q.x+=t*(.35+.35*w.y)+sin(t*(.7+w.x)+w.y*40.)*.35; q.z+=t*.12+cos(t*(.6+w.y)+w.x*50.)*.3; q=mod(q-c,B)-B*.5+c; vec4 m=viewMatrix*vec4(q,1.); float d=-m.z; gl_Position=projectionMatrix*m; gl_PointSize=(.065+.075*w.x*w.x)*projectionMatrix[1][1]*h*.5/max(d,.5); vec3 e=abs(q-c)/(B*.5); v=smoothstep(3.6,5.,d)*(1.-smoothstep(.8,1.,max(e.x,max(e.y,e.z)))); }',
    fragmentShader: 'uniform float a; uniform vec3 kl; varying float v; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(kl,a*v*(1.-smoothstep(.45,1.,r))); if(gl_FragColor.a<.01) discard; }' });
  const vlok = new T3.Points(VL, vm); vlok.frustumCulled = false; vlok.renderOrder = 50; vlok.visible = false; k.scene.add(vlok);
  vlok.onBeforeRender = (R, s, cam) => { vm.uniforms.t.value = VS.t + 20; vm.uniforms.c.value.setFromMatrixPosition(cam.matrixWorld); vm.uniforms.h.value = R.getContext().drawingBufferHeight; vm.uniforms.kl.value.set('#ffffff').lerp(blauw, X.sfeerNu().ster * .35); vm.uniforms.a.value = 1 - .35 * X.sfeerNu().ster; vm.uniformsNeedUpdate = true; }; const blauw = new T3.Color('#a9c0f0');
  let oudSneeuw = 1;
  // per opname wat ruimer (f), hoger of lager (t, graden) of gedraaid (r), zodat niemand half in beeld staat: S op een staand beeld, L op een liggend
  const BIJ = { S: { verhaal: { f: 1.08, r: -2 }, glij: { f: 1.12, t: -7 }, wei: { t: 2 }, kampvuur: { r: 3 } }, L: { kinderen: { t: -4, f: 1.12 }, elf: { f: .92, r: -5 }, verhaal: { f: 1.02, r: 4 }, sneeuwman: { f: 1.25, t: -5 }, kampvuur: { f: 1.12, t: -3 }, koek: { r: -4, f: .95 }, boom: { t: 3, f: .95 }, glij: { f: .98, t: -6, r: 3 } } };
  const ruim = (n, c) => function (u, t) { const e = c.call(this, u, t), q = BIJ[breed() ? 'L' : 'S'][n]; if (!q) return e; const [d, p, f] = e, G = Math.PI / 180, x = d[0] - p[0], y = d[1] - p[1], z = d[2] - p[2], L = Math.hypot(x, z), a = Math.atan2(x, z) - (q.r || 0) * G, b = Math.atan2(y, L) + (q.t || 0) * G; return [[p[0] + Math.sin(a) * L, p[1] + Math.tan(b) * L, p[2] + Math.cos(a) * L], p, 2 * Math.atan(Math.tan(f * G / 2) * (q.f || 1)) / G]; };
  const orde = [], O = (naam, maten, o) => { orde.push(naam); o.cam = ruim(naam, o.cam); F[naam] = { dag: 1, wijd: 1, sfeer: 'dag', A: 20, duur: maten * M, naam: 'winter ' + naam, trein: 2.6, stilvuur: 1, ...o, voor(t, dt, a) { a.geenSlee(); o.voor?.call(this, t, dt, a); } }; };
  const wissel = (o, t, op, naar) => { if (!o.w && t >= op) { o.w = 1; k.kiesSfeer(naar, false); } }, begin0 = o => { o.w = 0; };
  // ---- overdag
  O('dorp', 4, { cam: u => { const e = zacht(u); return X.heelDorp(1 - .42 * e, .2 - .16 * u, .36, .34); } });
  O('kinderen', 2, { wijd: 0, cam: u => [[.35, 1.55, 30 - 1.5 * u], [.75 - .3 * u, 1.75 + .2 * u, 38.3 + .5 * u], 56], weg: [[0, 30, 4.4], [0, 35, 3.4], [.4, 25, 1.6]], voor(t, dt, a) { [[-.35, 26.6, -.05, 36, 2.55, 2], [.95, 25.9, 1.0, 36, 2.55, 3], [-1.35, 23.8, -1.1, 37, 1.5, 0], [1.5, 23.6, 1.45, 37, 1.5, 1]].forEach(([x, z, x1, z1, v, i]) => a.loopt(i, [x, z], [x1, z1], v, t + .25, { fase: i * .37, ...(i > 1 ? { juich: .9 } : i === 0 && t > 1.4 ? { wuif: 1 } : {}) })); } });
  O('glij', 2, { begin() { const b = k.kermis.elfdorp.buurt; for (const o of b.SLIERT) if (o.fase !== 'pad') Object.assign(o, { fase: 'pad', u: 1 + o.i * .7, v: 0, zit: 0, zij: 0, laan: -1 }); const S_ = b.wieG('edslier', 0); b.vertrek(S_, 0, 0); S_.T = .7; }, /* er glijdt altijd iemand naar beneden */ cam: SH('glij', 0, 1, 'smal'), weg: [[-12.2, 72.2, 1.5], [-9.9, 72, .8]] });
  O('heuvel', 2, { weg: [[30.2, 63.5, 1.9]], cam: SH('heuvel'), begin() { this.s0 = k.kermis.ZT.start + 1.6; }, voor(t) { VS.slede = this.s0 === undefined ? null : this.s0 + t; } });
  O('sneeuw', 2, { cam: SH('sneeuw') });
  O('fort', 2, { wijd: 0, cam: u => [[7.35, 1.5, 64.8], [10.9 - .3 * u, 2.3, 67.5 - .2 * u], 66] });
  O('wei', 2, { cam: SH('wei'), weg: [[-20.6, 60.2, 1.1], [-15.4, 61.6, 1.1], [-15.5, 63.2, 1.0], [-15.4, 64.8, 1.1], [-15.6, 66.4, 1.1]] });
  O('konijnen', 2, { wijd: 0, cam: u => [[-33, .7, 66.2], [-31.2 - .9 * u, 2.35, 61.7 + .2 * u], 54] });
  O('halte', 1, { trein: -1.12, treinV: .1, cam: SH('halte'), weg: [[-28.1, 25.3, .9]] });
  O('elf', 1, { wijd: 0, weg: [[-33.3, 56.5, 1], [-30.9, 58, 1], [-32.7, 60.8, .6], [-31.3, 62, .8], [-32.7, 55.1, .8], [-31.8, 57.2, .5]], cam: tussen([-33, 1.45, 59.1], [-27.3, 2.85, 60.75], [-33, 1.4, 59.1], [-27.9, 2.75, 60.5], 60) });
  O('huisjes', 1, { weg: [[-28.1, 57.2, .7]], cam: SH('huisjes') });
  O('verhaal', 1, { weg: [[-35.5, 55.9, .5], [-34.5, 56.5, .5], [-34.7, 55.6, .5], [-31.8, 57.2, .8], [-31, 53.7, .7]], wijd: 0, cam: tussen([-33.1, 1.3, 54.8], [-30.4, 2.8, 57.9], [-33.1, 1.3, 54.8], [-30.7, 2.6, 57.5], 62) });
  O('sneeuwman', 2, { weg: [[-7.4, 63.2, .9]], wijd: 0, cam: tussen([-5.0, 1.6, 63.8], [-8.6, 2.5, 64.6], [-5.0, 1.6, 63.8], [-8.4, 2.3, 64.2], 62) });
  // ---- mee op de slee, en ondertussen zakt de zon
  O('slee', 2, { weg: [[35.9, 47.9, .8], [36, 49, .8], [35.9, 50.5, .7]], wijd: 0, cam() { const s = k.kermis.SLEE[0]; return [[s.x, s.y + .75, s.z - .3], [s.x - 1.5, s.y + 1.75, s.z + 4.3], 60]; }, begin() { begin0(this); this.s0 = k.kermis.ZT.start + 1.1; }, voor(t) { VS.slede = this.s0 === undefined ? null : this.s0 + t; wissel(this, t, 1, 'schemer'); } });
  O('schemer', 2, { sfeer: 'schemer', cam: u => X.heelDorp(.34 + .1 * zacht(u), .34 - .1 * u, .3, .4) });
  O('kampvuur', 4, { get weg() { return breed() ? [[26.9, 59.5, .8]] : [[17.4, 63.4, .5], [17.4, 62.7, .5], [22.6, 60.7, .6]]; }, wijd: 0, sfeer: 'schemer', cam: u => { const e = zacht(u); return [[19.1 + .2 * e, 1.05, 62.8], [17.6 + .6 * e, 2.75 - .15 * e, 67.7 - .4 * e], 64]; }, begin() { begin0(this); }, voor(t) { wissel(this, t, 2.4, 'nacht'); } });
  // ---- in het donker
  O('koek', 2, { weg: [[-9.6, 62.6, 1], [-6.1, 64.2, 1], [-8.4, 63.6, .8]], sfeer: 'nacht', cam: SH('koek') });
  O('boom', 2, { sfeer: 'nacht', cam: SH('boom'), weg: [[-15.3, 64.7, 1], [-7.9, 65.8, .7]] });
  // de fonteinen schieten uit de sneeuw, paar na paar langs de helling omhoog
  const HELLING = [[30.0, 58.6], [34.5, 58.9], [29.4, 54.6], [35.2, 55.0], [29.3, 50.8], [35.9, 51.6]];
  O('fonteinen', 4, { dag: 0, stilvuur: 0, sfeer: 'nacht', A: 26, naam: 'de sleeheuvel', cam: SH('heuvel', .1, .9), meer: { lamp: [31.4, 6, 60, 28], tekst: 0, grond: () => HELLING.map(([x, z], i) => [x, z, .05, 3.6 - .3 * (i >> 1), F.fonteinen.T?.((i >> 1) * .8)]) }, weg: [[30.4, 63.2, 1.9], [34.5, 61.9, 1], ...HELLING.map(([x, z]) => [x, z, 1.25])], zet(T, a) { a.licht(-1, { juich: [[T(0), 0, 6]] }); this.T = T; } });
  const RING = [[-7.4, 31.2], [7.4, 31.2], [-13.5, 33.4], [13.5, 33.4], [-21, 29.2], [21, 29.2], [-29, 20.5], [29, 20.5], [-34, 9], [34, 9], [-35.4, -4], [35.4, -4], [-32.4, -16], [32.4, -16], [-24, -27], [24, -27]];
  O('slot', 11 / M, { dag: 0, stilvuur: 0, sfeer: 'nacht', A: 76.6, naam: 'groot slot', trein: 2.2, treinV: .09, flitsMax: 150, meer: { tekst: 1, salvo: 'dorp', salvoKl: [['#a9d0ff', '#f2f8ff'], ['#dfeaff', '#ffffff'], ['#ffd9a0', '#fff6e0']], grond: () => RING.map(([x, z], i) => [x, z, .1, 17, i > 1 ? F.slot.T?.(3.2) : undefined]) }, cam: u => { const e = zacht(klem(u * 1.7, 0, 1)); return X.heelDorp(.5 + .5 * e, -.1 + .14 * u, .36, .34); },
    zet(T, a) { a.licht(-1, { kerk: [[0, 0], [1, 11], [T(6.4), 9], [1e3, 9]], juich: [[T(.1), 0, 3], [T(6.4), 0, 5]] }); this.T = T; },
    begin() { this.n = 0; this.w = 0; const plan = this.plan = [], add = (t, vorm, x, y, kl, s) => plan.push([t, vorm, x, y, kl, s]); // elke knal zit ook in het geluid
      for (let i = 0; i < 8; i++) add(.8 + i * .6, ['goud', 'ring', 'chrysant', 'bol'][i % 4], [-.75, .7, -.2, .4, -.6, .8, 0, -.4][i], 33 + (i * 5) % 8, [7, 2, 6, 2, 7, 6, 2, 7][i], 1 + .1 * (i % 3));
      for (const [t, x] of [[6.4, -.8], [6.4, .8], [6.4, 0]]) add(t, 'goud', x, 38, 7, 1.4); },
    voor(t) { const T = this.T; if (!this.plan || t < 0) return; if (!this.w && t >= (breed() ? 3 : 0)) { this.w = 1; X.dronenOpScherm(X.smalBeeld() ? [['Welkom in', 'het kerstdorp']] : [['Welkom in het kerstdorp']], .9, .13, .25, 84, 1.1, ['#ffb638', '#ffe2a0'], T(breed() ? 3.2 : .1), T(5.2), T(10.9)); }
      while (this.n < this.plan.length && this.plan[this.n][0] <= t + 1) { const [q, vorm, x, y, kl, s] = this.plan[this.n++]; X.vuurOpScherm(T(q), vorm, x, y, X.VUURKLEUR[kl], s * (q < 3 ? 1.4 : 1), klem(q - t, .03, 1)); } } });
  for (const n of ['heuvel', 'slee']) F[n].voorbij = () => { VS.slede = null; };
  return { orde, start() { vlok.visible = true; oudSneeuw = X.zetSneeuw(2); }, stop() { vlok.visible = false; X.zetSneeuw(oudSneeuw); VS.slede = null; } };
};
