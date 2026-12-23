// Bouwdoos en stof voor het interieur van de kerk. Elk punt heeft een kleur, een plek op een oppervlak (steen, eik, wol, ...) en vooraf berekend licht:
// kerk/licht.webp bevat per punt het licht van alle kaarsen, met schaduw en weerkaatsing (zie docs/kerklicht). Verandert er iets aan de vormen, dan moet dat licht opnieuw berekend worden
const TAU = Math.PI * 2, klem = (x, a, b) => Math.min(b, Math.max(a, x));
export const STOF = { muur: 0, steen: 1, eik: 2, marmer: 3, tapijt: 4, wol: 5, mos: 6, metaal: 7, schors: 8, glad: 9, letters: 10, glas: 11 };
const MAAT = [2, 1, 1, 1, .25, .35, .5, .4, .8, .5, 1, 1]; // zoveel meter past er in een tegel

// Grote vlakken in kleinere driehoeken knippen, zodat zacht licht en schaduw er mooi over verlopen. De regel hangt enkel af van de lengte van een zijde: buren passen altijd aan elkaar
export function fijn(THREE, g, s) {
  g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv?.array, uit = [], s2 = s * s, v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0], m = (a, b) => a.map((x, i) => (x + b[i]) / 2), l = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const knip = (a, b, c, d) => { const x = l(a, b), y = l(b, c), z = l(c, a), k = Math.max(x, y, z); if (d > 12 || k <= s2) { uit.push(a, b, c); return; } if (k === x) { const q = m(a, b); knip(a, q, c, d + 1); knip(q, b, c, d + 1); } else if (k === y) { const q = m(b, c); knip(a, b, q, d + 1); knip(a, q, c, d + 1); } else { const q = m(c, a); knip(a, b, q, d + 1); knip(q, b, c, d + 1); } };
  for (let i = 0; i < P.length / 3; i += 3) knip(v(i), v(i + 1), v(i + 2), 0);
  const M = new Map(), p = [], n = [], u = [], ix = []; for (const q of uit) { const k = q.map(x => Math.round(x * 2e3)).join(); let i = M.get(k); if (i === undefined) { M.set(k, i = p.length / 3); p.push(q[0], q[1], q[2]); const L = Math.hypot(q[3], q[4], q[5]) || 1; n.push(q[3] / L, q[4] / L, q[5] / L); u.push(q[6], q[7]); } ix.push(i); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); r.setIndex(ix); return r;
}

export function vormen(THREE, levend = false) {
  const pos = [], nor = [], kl = [], tx = [], spil = [], leef = [], idx = [], lin = new Map(), c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), V3 = THREE.Vector3, M4 = THREE.Matrix4; let m = null, st = [STOF.glad], fijnheid = 0, wie = null, grof = 1;
  const kleur = k => { if (Array.isArray(k)) return k; let r = lin.get(k); if (!r) { c.set(k); lin.set(k, r = [c.r, c.g, c.b]); } return r; }, tangent = (A, i) => A[Math.abs(i % A.length)];
  const S = {
    kleur, set grof(g) { grof = g; }, get grof() { return grof; }, get aantal() { return pos.length / 3; }, get stand() { return m; },
    met(M, fn) { const oud = m; m = m ? m.clone().multiply(M) : M; fn(); m = oud; },
    van(stof, fn, s) { const oud = st, f = fijnheid; st = [].concat(stof); if (s !== undefined) fijnheid = s; fn(); st = oud; fijnheid = f; }, // binnen fn is alles van deze stof: naam of [nr, schaal, draai]
    leeft(L, fn) { const oud = wie; wie = L && { nr: L.nr, kop: L.kop || 0, romp: L.romp ?? 1, p: m ? new V3(...L.p).applyMatrix4(m) : new V3(...L.p) }; fn(); wie = oud; }, // draait mee om punt p
    // r: gl = eigen licht (boven nul) of glans (onder nul), t = [stof, schaal, draai], uv = eigen plek op de kaart, tu = [a, b] gebruik de eigen uv van de vorm, s = fijnheid
    voeg(g, k, x = 0, y = 0, z = 0, r = {}) {
      const s = r.s ?? fijnheid; if (s) g = fijn(THREE, g, s); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v0 = pos.length / 3; if (m) nm.getNormalMatrix(m); const f = typeof k === 'function' ? k : null, vast = f ? null : kleur(k), T = r.t !== undefined ? [].concat(r.t) : st, laag = T[0], sch = (T[1] || 1) / MAAT[laag];
      let lang = 0, wx = 0, wy = 0; if (!r.uv && !r.tu) { g.computeBoundingBox(); const b = g.boundingBox, d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; lang = laag === STOF.muur ? 1 : d[1] >= d[0] && d[1] >= d[2] ? 1 : d[0] >= d[2] ? 0 : 2; if (T[2]) lang = T[2] - 1; if (laag !== STOF.muur) { const q = pos.length * .37 + x * 3.1 + z * 1.7 + y; wx = (q * .618) % 1; wy = (q * .377) % 1; } }
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const uu = U ? U.getX(i) : 0, uvv = U ? U.getY(i) : 0, q = f ? f(v.x, v.y, v.z, n.x, n.y, n.z, uu, uvv) : vast, kk = typeof q === 'string' ? kleur(q) : q, e = typeof r.gl === 'function' ? r.gl(v.x, v.y, v.z) : r.gl || 0; let a, b, l = laag;
        if (r.uv) { const t = r.uv(v.x, v.y, v.z, uu, uvv); a = t[0]; b = t[1]; } else if (r.tu) { a = uu * r.tu[0] * sch + wx; b = uvv * r.tu[1] * sch + wy; }
        else { const A = [v.x + x, v.y + y, v.z + z], ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), d = ay > ax && ay >= az ? 1 : ax > az ? 0 : 2; if (laag === STOF.muur) { a = d === 0 ? A[2] : A[0]; b = d === 1 ? A[2] : A[1]; } else { const o = [0, 1, 2].filter(j => j !== d); if (o[1] === lang) o.reverse(); a = A[o[0]]; b = A[o[1]]; } a = a * sch + wx; b = b * sch + wy; }
        v.x += x; v.y += y; v.z += z; if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); } pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); kl.push(kk[0], kk[1], kk[2], e); tx.push(a, b, l); if (levend) { spil.push(wie ? wie.p.x : 0, wie ? wie.p.y : 0, wie ? wie.p.z : 0); leef.push(wie ? wie.nr : 0, wie ? wie.kop : 0, wie ? wie.romp : 0); } }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(v0 + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(v0 + i); return S;
    },
    doos(w, h, d, x, y, z, k, r) { return S.voeg(new THREE.BoxGeometry(w, h, d), k, x, y + h / 2, z, r); }, // onderkant op y
    cil(r1, r2, h, x, y, z, k, seg = 12, r) { return S.voeg(new THREE.CylinderGeometry(r1, r2, h, seg, r?.h || 1), k, x, y + h / 2, z, r?.t || r?.tu ? r : { ...r, tu: [TAU * Math.max(r1, r2), h] }); },
    bol(s, x, y, z, k, a = 12, b = 9, r) { return S.voeg(new THREE.SphereGeometry(s, a, b), k, x, y, z, r); },
    // vlak uit een formule: f(u, v) geeft [x, y, z]. sluit = eerste en laatste kolom zijn dezelfde, om = andere kant buiten
    vlak(f, nu, nv, k, sluit = false, om = false, r = {}) {
      const rij = [], ex = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); rij.push(p[0], p[1], p[2]); ex.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; om ? ix.push(a, d, a + 1, a + 1, d, d + 1) : ix.push(a, a + 1, d, a + 1, d + 1, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rij, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ex, 2)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; if (sluit) for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), d = a + nu, x = N.getX(a) + N.getX(d), y = N.getY(a) + N.getY(d), z = N.getZ(a) + N.getZ(d), l = 1 / (Math.hypot(x, y, z) || 1); N.setXYZ(a, x * l, y * l, z * l); N.setXYZ(d, x * l, y * l, z * l); }
      return S.voeg(g, typeof k === 'function' ? (x, y, z, a, b, d, u, v_) => k(u, v_, x, y, z) : k, 0, 0, 0, { s: 0, ...r });
    },
    // buis langs punten; dik = getal of functie van u, groef = strengen, plat = afplatting
    buis(P, dik, k, { n = 10, m: M = 7, groef = 0, plat = 1, draai = 2, donker = .7, strengen = 4, ...r } = {}) {
      if (grof < 1) { n = Math.max(2, Math.round(n * grof)); M = Math.max(4, Math.round(M * (.35 + .65 * grof))); } const K = new THREE.CatmullRomCurve3(P.map(q => new V3(...q))), fr = K.computeFrenetFrames(n), q = new V3(), o = new V3(), lang = K.getLength(), basis = typeof k === 'function' ? null : kleur(k); let rm = 0; for (let i = 0; i <= 4; i++) rm = Math.max(rm, typeof dik === 'function' ? dik(i / 4) : dik);
      return S.vlak((a, u) => { const i = Math.round(u * n), h = a * TAU; K.getPointAt(u, o); let R = typeof dik === 'function' ? dik(u) : dik; R *= 1 + groef * Math.cos(h * strengen + u * draai); q.copy(fr.normals[i]).multiplyScalar(Math.cos(h) * R).addScaledVector(fr.binormals[i], Math.sin(h) * R * plat).add(o); return [q.x, q.y, q.z]; }, M, n, basis ? (a, u) => { const f = groef ? donker + (1 - donker) * (.5 + .5 * Math.cos(a * TAU * strengen + u * draai)) : 1; return [basis[0] * f, basis[1] * f, basis[2] * f]; } : k, true, false, { tu: [TAU * rm, lang], ...r });
    },
    stok(a, b, r1, k, r2 = r1, seg = 7, r) { const A = new V3(...a), d = new V3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r2, r1, l, seg, r?.h || 1); g.applyMatrix4(new M4().compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1))); return S.voeg(g, k, 0, 0, 0, { tu: [TAU * r1, l], s: 0, ...r }); },
    klaar() {
      const N = pos.length / 3, g = new THREE.BufferGeometry(), I8 = new Int8Array(N * 4), K16 = new Uint16Array(N * 4); for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) { I8[i * 4 + j] = Math.round(nor[i * 3 + j] * 127); K16[i * 4 + j] = Math.round(Math.sqrt(klem(kl[i * 4 + j] / 2, 0, 1)) * 65535); } K16[i * 4 + 3] = Math.round(klem((kl[i * 4 + 3] + 2) / 8, 0, 1) * 65535); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normaal', new THREE.BufferAttribute(I8, 4, true)); g.setAttribute('kl', new THREE.BufferAttribute(K16, 4, true)); g.setAttribute('tx', new THREE.Float32BufferAttribute(tx, 3)); const L = new Uint8Array(N * 4).fill(110); for (let i = 3; i < L.length; i += 4) L[i] = 40; g.setAttribute('licht', new THREE.BufferAttribute(L, 4, true)); const R = new Int8Array(N * 4); for (let i = 0; i < N; i++) R[i * 4 + 1] = 127; g.setAttribute('richting', new THREE.BufferAttribute(R, 4, true));
      if (levend) { g.setAttribute('spil', new THREE.Float32BufferAttribute(spil, 3)); g.setAttribute('leef', new THREE.Float32BufferAttribute(leef, 3)); } g.setIndex(N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingSphere(); if (globalThis.__kerkbak) S.ruw = { pos: new Float32Array(pos), nor: new Float32Array(nor), kl: new Float32Array(kl), tx: new Float32Array(tx), idx: new Uint32Array(idx) }; for (const A of [pos, nor, kl, tx, spil, leef, idx]) A.length = 0; return g;
    }
  };
  return S;
}

/* ---------- De stof: gebakken licht, reliëf, glans, en gekleurd licht door de ramen ---------- */
export const ZONWEG = [.62, -.6, -.3]; // zo valt het licht door de ramen links naar binnen
export function kerkStof(THREE, { uTijd, RAMEN, raam, MUURX }) {
  const uStof = { value: null }, uGlasK = { value: null }, uKlaar = { value: 0 }, uGlas = { value: 1 }, uBuiten = { value: new THREE.Color() }, uStraal = { value: 0 }, uSterk = { value: 1 }, uPlek = { value: [] }, basis = { uTijd, uStof, uGlasK, uKlaar, uGlas, uBuiten, uStraal, uSterk, uPlek };
  const leeg = new THREE.DataArrayTexture(new Uint8Array(11 * 4).fill(128), 1, 1, 11); leeg.needsUpdate = true; uStof.value = leeg; const wit = new THREE.DataTexture(new Uint8Array([120, 110, 90, 255]), 1, 1); wit.needsUpdate = true; uGlasK.value = wit;
  const RAAMZ = RAMEN.map(z => z.toFixed(3)).join(','), W = new THREE.Vector3(...ZONWEG), GLSLRAAM = `const float RZ[5]=float[5](${RAAMZ}); const vec3 ZON=vec3(${W.x.toFixed(3)},${W.y.toFixed(3)},${W.z.toFixed(3)});
    vec3 door(vec3 p,float lod){ // welk stukje glas ligt tussen punt p en de zon? uitkomst = kleur
      float k=(p.x+${MUURX.toFixed(3)})/ZON.x; vec3 q=p-ZON*k; float v=(q.y-${raam.y.toFixed(3)})/${raam.h.toFixed(3)}; if(v<0.||v>1.||k<0.) return vec3(0.); for(int i=0;i<5;i++){ float u=(q.z-RZ[i])/${raam.b.toFixed(3)}+.5; if(u>0.&&u<1.){ float b=(v-1.+${(raam.b / 2 / raam.h).toFixed(4)})*${raam.h.toFixed(3)}, rand=smoothstep(0.,.05+k*.012,min(u,1.-u))*smoothstep(0.,.02+k*.004,v); if(b>0.) rand*=1.-smoothstep(${(raam.b / 2).toFixed(3)}-.07-k*.015,${(raam.b / 2).toFixed(3)},length(vec2((u-.5)*${raam.b.toFixed(3)},b)));
        vec2 t=vec2((float((i+3)%4)+1.-u)*.25,(i<1?1.:0.)*.5+v*.5); t.y=i==0?.5+v*.5:v*.5; return textureLod(uGlasK,t,lod).rgb*rand; } } return vec3(0.); }`;
  const vs = levend => `attribute vec4 normaal,kl,licht,richting; attribute vec3 tx; ${levend ? 'attribute vec3 spil,leef; uniform float uTijd;' : ''} varying vec3 vP,vN,vK,vO,vT,vE,vD; varying float vG,vW;
    ${levend ? 'mat3 dr(float a,float b,float c){ float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c); return mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb)*mat3(cc,sc,0.,-sc,cc,0.,0.,0.,1.); }' : ''}
    void main(){ vec3 p=position, n=normaal.xyz; ${levend ? `if(leef.x>.5){ float i=leef.x, t=uTijd, w=leef.y, s=leef.z; float kijk=sin(t*.23+i*2.3)*.5+sin(t*.11+i*4.1)*.5; kijk=sign(kijk)*smoothstep(.12,.55,abs(kijk)); // af en toe kijkt iemand even opzij, en dan weer naar de stal
      if(w>0.){ mat3 R=dr(kijk*.30*w+.02*sin(t*.7+i),(.035*sin(t*.41+i*1.7)+.05*max(0.,sin(t*.17+i*3.)))*w,.035*w*sin(t*.31+i*2.)); p=spil+R*(p-spil); n=R*n; } else if(w<0.){ mat3 R=dr(0.,.05*w*sin(t*.9+i)+.03*w*sin(t*2.1+i*2.),0.); p=spil+R*(p-spil); n=R*n; }
      float a=sin(t*1.35+i*1.9); p.y+=.0045*a*s; p.xz+=vec2(.006*sin(t*.37+i*1.3),.004*sin(t*.29+i*2.7))*s; if(w==0.) p+=n*.0035*a*s; }` : ''}
      vP=p; vN=n; vK=kl.rgb*kl.rgb*2.; vG=kl.w*8.-2.; vT=tx; vE=licht.rgb*licht.rgb*8.; vW=licht.a*licht.a; vD=richting.xyz; vec4 w4=modelMatrix*vec4(p,1.); vO=cameraPosition-w4.xyz; gl_Position=projectionMatrix*viewMatrix*w4; }`;
  const fs = `precision highp sampler2DArray; varying vec3 vP,vN,vK,vO,vT,vE,vD; varying float vG,vW; uniform float uTijd,uGlas,uStraal,uSterk; uniform vec3 uBuiten; uniform vec4 uPlek[8]; uniform sampler2DArray uStof; uniform sampler2D uGlasK; ${GLSLRAAM}
    const float RUW[11]=float[11](1.6,.9,.5,.25,1.1,.7,1.2,.45,1.2,.25,0.); const float GLANS[11]=float[11](.03,.05,.17,.6,.02,.03,.03,1.,.06,.2,.1); const float FIJN[11]=float[11](14.,16.,34.,120.,8.,8.,8.,30.,10.,22.,20.);
    void main(){ float zacht=1.+.025*sin(uTijd*3.1+vP.z*1.3+vP.x)+.018*sin(uTijd*7.7+vP.z*2.1)+.012*sin(uTijd*12.3+vP.x*3.);
      if(vT.z>10.5){ vec3 g=texture2D(uGlasK,vT.xy).rgb; g=pow(g,vec3(1.12)); gl_FragColor=vec4(mix(vec3(dot(g,vec3(.3,.55,.15))),g,.86)*uGlas*uBuiten*1.7+g*vE*.10*zacht,1.); }
      else { int l=int(vT.z+.5); vec4 m=texture(uStof,vec3(vT.xy,float(l))); vec3 b=vK*(m.r*1.22);
        if(vG>.01) gl_FragColor=vec4(b*vG*zacht,1.); else { vec3 N0=normalize(vN), O=normalize(vO), N=N0; if(!gl_FrontFacing) N0=N=-N0;
          vec3 s=dFdx(vP), t=dFdy(vP); vec2 a=dFdx(vT.xy), c=dFdy(vT.xy); vec3 r1=cross(t,N0), r2=cross(N0,s); float d=dot(s,r1), ver=1.-smoothstep(3.,14.,length(vO)); vec2 h=(m.gb*2.-1.)*RUW[l]*(.35+.65*ver); vec3 T=(r1*a.x+r2*c.x), B=(r1*a.y+r2*c.y); float q=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20))*sign(d); N=normalize(N0-(T*h.x+B*h.y)*q);
          vec3 L=normalize(vD+N0*.02); float d0=max(dot(N0,L),0.), d1=dot(N,L), mv=clamp((max(d1,0.)+.3)/(d0+.3)+.25*(d1-d0),.25,2.2); vec3 E=vE*uSterk*zacht*mv; float lum=dot(E,vec3(.35,.5,.15)); E/=1.+.55*max(0.,lum-.35); /* vlak bij een kaars nooit uitgebeten */
          E+=uBuiten*vW*(.55+.45*mv); vec3 z=uStraal>.002?door(vP,3.2)*max(0.,dot(N,-ZON)):vec3(0.); E+=z*uBuiten*uStraal*.6; E/=1.+.5*max(0.,dot(E,vec3(.35,.5,.15))-.45);
          float gs=max(GLANS[l]*(.7+.6*m.a),vG<-.01?-vG*.9:0.), p=vG<-.01&&l!=3?38.:FIJN[l]; vec3 H=normalize(L+O), k=mix(vec3(1.),b*3.,(l==7||vG<-.45)?.85:0.); float fr=pow(1.-max(dot(N,O),0.),4.); vec3 g=k*vE*gs*(pow(max(dot(N,H),0.),p)*1.6+fr*.35);
          if(gs>.2){ vec3 R=reflect(-O,N); for(int i=0;i<8;i++){ vec3 e=uPlek[i].xyz-vP; float a2=inversesqrt(dot(e,e)); g+=k*vec3(1.,.66,.32)*uPlek[i].w*gs*pow(max(dot(R,e*a2),0.),p*2.2)*a2*a2*(.5+.5*min(1.,lum*2.)); } }
          gl_FragColor=vec4(b*E+g,1.); } }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const maak = levend => new THREE.ShaderMaterial({ uniforms: basis, vertexShader: vs(levend), fragmentShader: fs });
  // de plaatjes ophalen: oppervlakken (tint en hoogte), glas en licht. Lukt dat niet, dan blijft het interieur gewoon effen
  const beeld = n => new Promise((ok, nee) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nee; i.src = `kerk/${n}.webp`; });
  const pixels = (i, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, x, y, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }, adem = () => new Promise(r => setTimeout(r, 0));
  async function laad(meshes) {
    const [stof, glas, licht] = await Promise.all(['stof', 'glas', 'licht'].map(n => beeld(n).catch(() => null)));
    if (glas) { const t = new THREE.Texture(glas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; uGlasK.value = t; }
    if (stof) { const N = 512, n = 11, D = new Uint8Array(N * N * 4 * n); for (let l = 0; l < n; l++) { const p = pixels(stof, 0, l * N, N * 2, N), o = l * N * N * 4, H = (x, y) => p[(((y + N) % N) * N * 2 + ((x + N) % N) + N) * 4], k = l === 10 ? 0 : 5.5; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = o + (y * N + x) * 4; D[q] = p[(y * N * 2 + x) * 4]; D[q + 1] = klem(128 + (H(x + 1, y) - H(x - 1, y)) * k * .5, 0, 255); D[q + 2] = klem(128 + (H(x, y + 1) - H(x, y - 1)) * k * .5, 0, 255); D[q + 3] = H(x, y); } await adem(); }
      const t = new THREE.DataArrayTexture(D, N, N, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; uStof.value = t; }
    if (licht) { const W2 = licht.width, tot = meshes.reduce((a, q) => a + q.geometry.attributes.position.count, 0), p = pixels(licht, 0, 0, W2, licht.height), H2 = licht.height / 3, over = W2 * H2; if (over >= tot && over - tot < W2 && p[(over * 3 - 1) * 4] === tot % 251) { let o = 0; for (const q of meshes) { const A = q.geometry.attributes.licht, B = q.geometry.attributes.richting, N = A.count; for (let i = 0; i < N; i++) { const a = (o + i) * 4, b = a + over * 4, d = b + over * 4; A.array[i * 4] = p[a]; A.array[i * 4 + 1] = p[a + 1]; A.array[i * 4 + 2] = p[a + 2]; A.array[i * 4 + 3] = p[d]; for (let j = 0; j < 3; j++) B.array[i * 4 + j] = p[b + j] - 128; } A.needsUpdate = B.needsUpdate = true; o += N; await adem(); } uKlaar.value = 1; } }
    return !!(stof && glas && licht && uKlaar.value);
  }
  return { gewoon: maak(false), levend: maak(true), laad, u: basis, GLSLRAAM };
}
