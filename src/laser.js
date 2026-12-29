// De lichtshow op oudejaarsavond: dunne lasers vanachter de daken, vanaf de poort en vanachter het publiek.
// Ze beginnen met enkele stralen en worden er elke tel meer. Op nul knallen ze open, en tijdens het vuurwerk en de finale dansen ze op volle kracht verder.
// Alles beweegt vloeiend en de puls volgt de tel, een per seconde: nergens geflikker.
const { sin, cos, PI, exp, abs, floor, min, max } = Math, klem = (x, a, b) => x < a ? a : x > b ? b : x, glad = (a, b, x) => { const u = klem((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, meng = (a, b, u) => a + (b - a) * u;
const PALET = ['#2f7dff', '#19e0ff', '#b04bff', '#ff3fa8', '#19e0ff', '#32ff8c', '#b04bff', '#2f7dff', '#ff9a1f', '#ff5a24', '#ff2f3a']; // per tel een andere kleur, warm op het einde
export function maakLasers({ THREE, scene, uTijd, uSchaal, hoogte }) {
  const B = []; // [x, y, z, groep, plaats van -1 tot 1]
  for (let i = 0; i < 24; i++) { const u = (i / 23) * 2 - 1; B.push([u * 27, .5, -27 - (i % 2) * 3, 0, u]); }
  for (let i = 0; i < 16; i++) { const s = i < 8 ? -1 : 1, q = i % 8 / 7; B.push([s * 2.75, hoogte(s * 2.75, 14.2) + 4.6, 14.2, 1, s * (.12 + .88 * q)]); }
  for (let i = 0; i < 18; i++) { const u = (i / 17) * 2 - 1; B.push([u * 26, .06, 48.5, 2, u]); }
  const N = B.length, NT = N + 146 /* de extra plaatsen zijn voor de spots, de lampen naar het publiek en de boog boven het ijs */, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const van = new Float32Array(NT * 3), naar = new Float32Array(NT * 3), kl = new Float32Array(NT * 4), vorm = new Float32Array(NT * 2); B.forEach((b, i) => van.set([b[0], b[3] === 1 ? b[1] : hoogte(b[0], b[2]) + b[1], b[2]], i * 3));
  const A = (n, a, k) => { const q = new THREE.InstancedBufferAttribute(a, k); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }, van0 = van.slice(), aVan = A('van', van, 3), aNaar = A('naar', naar, 3), aKl = A('kl', kl, 4), aVorm = A('vorm', vorm, 2); g.instanceCount = N;
  const uDun = { value: 1 }, uLang = { value: 0 }, uLet = { value: new THREE.Vector4(0, 0, 1, 1) }, uLetA = { value: 0 }, uLetM = { value: null }, uVak = { value: new THREE.Vector4(0, 9, 1, 1) }, uVakA = { value: 0 };
  const L_ = { value: 0 }; const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uRecht: L_, uTijd, uSchaal, uVak, uVakA, uDun, uLang, uLet, uLetA, uLetM },
    vertexShader: `attribute vec3 van,naar; attribute vec4 kl; attribute vec2 vorm; uniform float uSchaal,uDun; varying vec2 vB; varying vec2 vS; varying vec2 vU; varying vec4 vK; varying vec3 vW; varying vec4 vC; varying float vD,vL;
      void main(){ vL=length(naar-van); vB=vec2(position.x,1.); vU=position.xy; vK=kl; vS=vorm; if(kl.a<.004){ gl_Position=vec4(2.,2.,2.,1.); vW=vec3(0.); vC=vec4(0.,0.,0.,1.); vD=1.; return; }
        if(vorm.y<0.){ vec4 q=viewMatrix*vec4(van,1.); q.xyz*=1.-.5/max(1.,length(q.xyz)); q.xy+=vec2(position.x,position.y*2.-1.)*(vorm.x+.018*-q.z); vU=vec2(position.x,position.y*2.-1.); vW=van; vD=1.; gl_Position=projectionMatrix*q; vC=gl_Position; return; } // een lamp die naar het publiek kijkt: een ronde gloed
        vec3 a=(viewMatrix*vec4(van,1.)).xyz, b=(viewMatrix*vec4(naar,1.)).xyz; float n=-.4, ua=0., ub=1.; // het stuk achter de camera valt weg
        if(a.z>n&&b.z>n){ gl_Position=vec4(2.,2.,2.,1.); vC=vec4(0.,0.,0.,1.); vW=vec3(0.); vD=1.; return; }
        if(a.z>n) ua=(n-a.z)/(b.z-a.z); if(b.z>n) ub=(n-a.z)/(b.z-a.z); float u=mix(ua,ub,position.y); vec3 p=mix(a,b,u), d=normalize(b-a), z=cross(d,normalize(p)); float l=length(z); z=l>1e-4?z/l:vec3(1.,0.,0.);
        float br=vorm.y>0.?max(mix(vorm.x,vorm.y,u),1.6*-p.z/uSchaal):max(.34,2.6*-p.z/uSchaal)*uDun; p+=z*position.x*br; vB=vec2(position.x*br,br); vU.y=u; vW=mix(van,naar,u); vD=smoothstep(3.,14.,-p.z); gl_Position=projectionMatrix*vec4(p,1.); vC=gl_Position; }`,
    fragmentShader: `uniform float uRecht; varying vec2 vB; varying vec2 vS; varying vec2 vU; varying vec4 vK; varying vec3 vW; varying vec4 vC; varying float vD,vL; uniform float uTijd,uVakA,uDun,uLang,uLetA; uniform vec4 uVak,uLet; uniform sampler2D uLetM;
      void main(){ if(vS.y<0.){ float l=length(vU); if(l>1.) discard; float r=1.-l; gl_FragColor=vec4((vK.rgb*r*r*.55+mix(vK.rgb,vec3(1.),.6)*(1.-smoothstep(.12,.3,l))*.9)*vK.a,1.);
        #include <colorspace_fragment>
        return; }
        float x=abs(mix(vU.x,vB.x/max(vB.y,1e-5),uRecht)), /* recht: de plaats in de bundel per beeldpunt uitgerekend. Zonder dat smeert een bundel die sterk verbreedt scheef uit over zijn twee driehoeken, met een harde rand */ kern=smoothstep(.2,.04,x), gloed=pow(1.-x,3.)*.34, m=vU.y*vL, u=mix(vU.y,min(1.,m/62.),uLang), ver=mix(pow(1.-vU.y,1.25)*smoothstep(1.,.72,vU.y),exp(-m/52.)*smoothstep(1.,.8,vU.y),uLang)*(1.+2.2*exp(-u*26.)); if(vS.y>0.){ float q=1.-x*x; kern=0.; gloed=q*q*(.42+.8*exp(-u*9.)); } /* uLang: een straal loopt door tot ver buiten beeld en dunt enkel uit met de afstand, nergens een rand */
        float damp=.78+.22*sin(vW.x*.33+vW.y*.27+uTijd*.55)*sin(vW.z*.29-vW.y*.19-uTijd*.4); vec2 q=(vC.xy/vC.w-uVak.xy)/uVak.zw; float vrij=mix(1.,smoothstep(.75,1.35,length(q)),uVakA); if(uLetA>.01){ vec2 l=(vC.xy/vC.w-uLet.xy)/uLet.zw; if(max(abs(l.x),abs(l.y))<1.) vrij*=1.-.9*uLetA*texture2D(uLetM,l*.5+.5).r; } // achter de letters in de lucht dooft een straal zacht, precies in hun vorm
        vec3 k=(mix(vK.rgb,vec3(1.),mix(.16,.45,step(.9,uDun)))*kern*.85+vK.rgb*gloed)*ver*damp*vK.a*vrij*vD; gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m);
  const kA = new THREE.Color(), kB = new THREE.Color(), pal = PALET.map(k => new THREE.Color(k)), L = { mesh: m, kleur: new THREE.Color(), op: 0, puls: 0, groot: 0, uVak, uVakA, n: N, regie: null, adem: 1 }; let verzet = false;
  // de figuren: elk geeft [zijwaarts, naar voren] in radialen, vanaf recht omhoog
  const FIG = [
    (b, i, t) => [.42 * sin(t * .55 + i * .7), .1],
    (b, i, t) => [b[4] * (.5 + .32 * sin(t * .9)), .06],
    (b, i, t) => [(i % 2 ? 1 : -1) * (.36 + .22 * sin(t * .8)) , .05],
    (b, i, t) => [.55 * sin(i * .5 - t * 1.7), .12],
    (b, i, t) => [-b[4] * (.62 + .2 * sin(t * 1.1)), .08]
  ];
  const VOLG = [1, 3, 2, 4, 1, 2, 3, 4, 1, 2]; // van tien tot een telkens een andere figuur
  const VOLG_ = [1, 3, 0, 4, 2], PAL_ = [0, 8, 3, 1, 9, 2, 5, 7].map(i => pal[i]); // na nul: om de vier seconden een andere figuur en een andere kleur
  L.zet = (T, kracht, rustig, cijfers, vol = 0, sinds = 0) => {
    vlek.visible = false; uLang.value = 0; g.instanceCount = N; if (L.regie?.fans) return waaiers(L.regie, kracht * (T >= 0 ? vol : 1), rustig); if (verzet) { van.set(van0); aVan.needsUpdate = true; vorm.fill(0); aVorm.needsUpdate = true; verzet = false; }
    if (L.regie) return waaier(L.regie, kracht * (T >= 0 ? vol : 1), rustig);
    if (T >= 0) return naNul(kracht * vol, rustig, cijfers, max(0, sinds));
    const op = glad(-20.5, -16, T) * .2 + glad(-16, -10.4, T) * .28 + glad(-10.4, -1, T) * .52; L.op = T < -20.5 ? 0 : op * kracht * L.adem; m.visible = L.op > .004; if (!m.visible) { L.puls = 0; return; }
    const tel = T + 10, stap = T < -10 ? floor((T + 28) / 4) : floor(tel), na_ = T >= -10 && T < 0 ? glad(.55, 1, tel - floor(tel)) : 0, in_ = T < -10 ? glad(0, 1.6, (T + 28) / 4 % 1 * 4) : glad(0, .42, tel - floor(tel)), fig = s => T < -10 ? FIG[((s % 3) + 3) % 3] : FIG[VOLG[klem(s, 0, 9)]], nu = fig(stap), oud = T >= -10 && stap === 0 ? FIG[(floor(18 / 4)) % 3] : fig(stap - 1);
    const kl_ = s => pal[T < -10 ? ((s % 3) + 3) % 3 : klem(s, 0, 9) + 1], w = T >= -10 && T < 0 ? tel - floor(tel) : 9; kA.copy(T >= -10 && stap === 0 ? pal[1] : kl_(stap - 1)).lerp(kl_(stap), in_); if (L.vooraf) { if (T >= -10) kA.copy(kl_(stap)).lerp(kl_(min(9, stap + 1)), na_); else { const f = (T + 28) / 4; kA.copy(kl_(stap)).lerp(T < -12.01 ? kl_(stap + 1) : pal[1], glad(.86, 1, f - floor(f))); } } /* de kleur loopt over naar de volgende VOOR de tel valt: na een beeldwissel blijft ze dus staan */ kB.copy(kA).lerp(kl_(stap + 2), L.vooraf ? .3 : .55); L.kleur.copy(kA); L.puls = rustig ? 0 : glad(0, .1, w) * exp(-w * 3.4);
    const samen = glad(-1.15, -.12, T), tt = rustig ? T * .3 : T;
    B.forEach((b, i) => {
      const rang = ((i * 7) % N) / N, aan = glad(rang * .92, rang * .92 + .1, op * 1.02), [z0, v0] = oud(b, i, tt), [z1, v1] = nu(b, i, tt); let zij = meng(z0, z1, in_), voor = meng(v0, v1, in_); const j = i * 3;
      if (b[3] === 1) { zij = b[4] * 1.05 + zij * .3; voor = .12; } // vanaf de poort waaieren ze open boven het bord
      if (b[3] === 2) voor = -voor; // vanachter het publiek hellen ze weg van het plein
      const punt = [0, 36, b[3] === 2 ? 60 : -16]; let dx = sin(zij) * cos(voor), dy = cos(zij) * cos(voor), dz = sin(voor);
      if (samen) { let px = punt[0] - van[j], py = punt[1] - van[j + 1], pz = punt[2] - van[j + 2]; const l = Math.hypot(px, py, pz); px /= l; py /= l; pz /= l; dx = meng(dx, px, samen); dy = meng(dy, py, samen); dz = meng(dz, pz, samen); const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n; }
      const lang = 74; naar[j] = van[j] + dx * lang; naar[j + 1] = van[j + 1] + dy * lang; naar[j + 2] = van[j + 2] + dz * lang; const c = i % 3 === 1 ? kB : kA, q = i * 4; kl[q] = c.r; kl[q + 1] = c.g; kl[q + 2] = c.b; kl[q + 3] = aan * kracht * L.adem * (rustig ? .6 : 1) * (.8 + .75 * L.puls);
    });
    aNaar.needsUpdate = aKl.needsUpdate = true; uVakA.value = cijfers;
  };
  function naNul(sterk, rustig, cijfers, na) { // openknallen vanuit een punt, en dan blijven dansen
    L.op = sterk; m.visible = sterk > .004; if (!m.visible) { L.puls = 0; return; } const stap = floor(na / 4), in_ = glad(0, 1.1, na % 4), fig = s => FIG[VOLG_[s % 5]], nu = fig(stap), oud = fig(max(0, stap - 1)), w = na % 1, open = 1 - exp(-na * 3.4), los = glad(1, 2.6, na), tt = rustig ? na * .3 : na * 1.15;
    kA.copy(PAL_[max(0, stap - 1) % 8]).lerp(PAL_[stap % 8], in_); kB.copy(PAL_[(max(0, stap - 1) + 3) % 8]).lerp(PAL_[(stap + 3) % 8], in_); L.kleur.copy(kA); L.puls = rustig ? 0 : .7 * glad(0, .14, w) * exp(-w * 3);
    B.forEach((b, i) => {
      const [z0, v0] = oud(b, i, tt), [z1, v1] = nu(b, i, tt), j = i * 3; let zij = meng(z0, z1, in_), voor = meng(v0, v1, in_); if (b[3] === 1) { zij = b[4] * 1.05 + zij * .35; voor = .12; } if (b[3] === 2) voor = -voor;
      let px = -van[j], py = 36 - van[j + 1], pz = (b[3] === 2 ? 60 : -16) - van[j + 2]; const l = Math.hypot(px, py, pz), h = b[4] * 1.35; px = meng(px / l, sin(h), open); py = meng(py / l, cos(h), open); pz = meng(pz / l, .1, open);
      let dx = meng(px, sin(zij) * cos(voor), los), dy = meng(py, cos(zij) * cos(voor), los), dz = meng(pz, sin(voor), los); const n = Math.hypot(dx, dy, dz) / (74 + 46 * L.groot); naar[j] = van[j] + dx / n; naar[j + 1] = van[j + 1] + dy / n; naar[j + 2] = van[j + 2] + dz / n;
      const c = i % 3 === 1 ? kB : kA, q = i * 4; kl[q] = c.r; kl[q + 1] = c.g; kl[q + 2] = c.b; kl[q + 3] = sterk * (rustig ? .6 : 1) * (.9 + .6 * L.puls + .8 * exp(-na * 3)) * (1 + 1.3 * L.groot) * (b[3] === 2 ? .5 + .5 * exp(-na * 5) : 1);
    });
    aNaar.needsUpdate = aKl.needsUpdate = true; uVakA.value = cijfers * (1 - .3 * L.groot);
  }
  L.dun = v => { uDun.value = v; }; L.recht = v => { L_.value = v; }; // recht: enkel in de nieuwjaarsfilm
  L.letters = (tex, x, y, hb, hh, k) => { uLetA.value = tex ? k : 0; if (tex) { uLetM.value = tex; uLet.value.set(x, y, hb, hh); } }; // de letters in de lucht: hun plaats op het scherm en hun vorm
  const VER = 150, lang_ = (j, r) => { if (!L.lang) return 1; const x = naar[j] - van[j], y = naar[j + 1] - van[j + 1], z = naar[j + 2] - van[j + 2], l = Math.hypot(x, y, z); if (y < 5 || l >= VER) return 1; const f = 1 + (VER / l - 1) * r; naar[j] = van[j] + x * f; naar[j + 1] = van[j + 1] + y * f; naar[j + 2] = van[j + 2] + z * f; return f; }; // wat omhoog schijnt, loopt door tot buiten het beeld
  // de plekken waar een zoeklicht de grond raakt: een zachte lichtvlek op de sneeuw
  const doek = document.createElement('canvas'); doek.width = doek.height = 64; { const x = doek.getContext('2d'), v = x.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(.45, '#8a8a8a'); v.addColorStop(1, '#000'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); }
  const vlek = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(doek), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 30), vM = new THREE.Matrix4(); vlek.count = 0; vlek.frustumCulled = false; vlek.visible = false; vlek.renderOrder = 4; vlek.setColorAt(0, new THREE.Color()); scene.add(vlek);
  // In de verre beelden: een enkele waaier achter de huizen, netjes van links naar rechts opengevouwen, zodat er nooit twee stralen kruisen.
  // R = { k: sterkte, open: hoe ver de buitenste stralen overhellen, hoog: tot waar ze reiken, a en b: de kleuren om de drie stralen }
  function waaier(R, sterk, rustig) {
    L.op = sterk * R.k; L.puls = 0; m.visible = L.op > .004; if (!m.visible) return; kA.set(R.a); kB.set(R.b || R.a); L.kleur.copy(kA);
    B.forEach((b, i) => { const j = i * 3, q = i * 4; if (b[3]) { kl[q + 3] = 0; return; } const h = b[4] * R.open, c = min(i, 23 - i) % 3 === 1 ? kB : kA, lang = R.hoog / cos(h);
      naar[j] = van[j] + sin(h) * lang; naar[j + 1] = van[j + 1] + R.hoog; naar[j + 2] = van[j + 2]; kl[q] = c.r; kl[q + 1] = c.g; kl[q + 2] = c.b; kl[q + 3] = L.op * (rustig ? .6 : 1); });
    aNaar.needsUpdate = aKl.needsUpdate = true; uVakA.value = 0; // de stralen eindigen ruim onder de tekst
  }
  // Meer waaiers tegelijk, elk op zijn eigen plaats en in zijn eigen kleur: achter een molen, achter het dorp, vanaf de poort. Binnen een waaier kruisen de stralen nooit.
  // fans = [{ n: hoeveel stralen, van, tot: het begin en het einde van de rij waar ze staan, open: hoe ver de buitenste overhellen, hoog: tot waar ze reiken, k: sterkte, a en b: de kleuren om de drie stralen, golf: een lichtgolf van binnen naar buiten }]
  function waaiers(R, sterk, rustig) {
    L.op = sterk * (R.k ?? 1); L.puls = 0; m.visible = L.op > .004; if (!m.visible) return; let i = 0, nv = 0; L.gloed = R.gloed ?? 1; uLang.value = L.lang ? 1 : 0; g.instanceCount = NT; vorm.fill(0); verzet = true; kA.set(R.fans[0].a || '#2f7dff'); L.kleur.copy(kA);
    for (const f of R.fans) { if (f.bundels) { // spots met een brede bundel: [van, naar, straal onderaan, straal bovenaan, sterkte, kleur]. Een negatieve straal bovenaan is een lamp die naar het publiek kijkt
        for (const [a, b, r0, r1, k, c_, plas, eindig = 0, pk = 1] of f.bundels) { if (i >= NT || k < .004) continue; const j = i * 3, o = i * 4; van.set(a, j); naar.set(b, j); { const f_ = r1 < 0 || plas ? 1 : lang_(j, 1 - eindig); vorm[i * 2] = r0; vorm[i * 2 + 1] = r1 > 0 ? r0 + (r1 - r0) * min(f_, 2) : r1; } kA.set(c_); kA.toArray(kl, o); kl[o + 3] = L.op * k * (rustig ? .6 : 1); i++; if (plas && nv < 30) { vlek.setMatrixAt(nv, vM.makeScale(plas, 1, plas).setPosition(b[0], b[1] + .04, b[2])); vlek.setColorAt(nv, kB.copy(kA).multiplyScalar(pk * k * L.op * .55)); nv++; } } continue; }
      if (f.spots) { let n = nv; for (const [a, b, c_] of f.spots) { if (i >= NT || n >= 30) break; const j = i * 3, o = i * 4, y = hoogte(b[0], b[1]); van.set(a, j); naar.set([b[0], y + .1, b[1]], j); kA.set(c_); kA.toArray(kl, o); kl[o + 3] = L.op * f.k; i++; vlek.setMatrixAt(n, vM.makeScale(f.r, 1, f.r).setPosition(b[0], y + .13, b[1])); vlek.setColorAt(n, kB.copy(kA).multiplyScalar(f.k * L.op * .3)); n++; } nv = n; continue; }
      if (f.stralen) { // losse stralen, elk met zijn eigen plaats, stand, sterkte en kleur: zo komen ze er een voor een bij
        for (const [x, y, z, dx, dz, hoek, hoog, k, kleur] of f.stralen) { if (i >= NT) break; const j = i * 3, o = i * 4, zij = Math.tan(hoek) * hoog; van[j] = x; van[j + 1] = y; van[j + 2] = z; naar[j] = x + dx * zij; naar[j + 1] = y + hoog; naar[j + 2] = z + dz * zij; lang_(j, 1); kA.set(kleur); kl[o] = kA.r; kl[o + 1] = kA.g; kl[o + 2] = kA.b; kl[o + 3] = L.op * k * (rustig ? .6 : 1); i++; } continue; }
      let lx = f.tot[0] - f.van[0], lz = f.tot[2] - f.van[2]; const l = Math.hypot(lx, lz) || 1; lx /= l; lz /= l; kA.set(f.a); kB.set(f.b || f.a);
      for (let q = 0; q < f.n && i < NT; q++, i++) { const u = f.n > 1 ? q / (f.n - 1) * 2 - 1 : 0, w = (u + 1) / 2, j = i * 3, o = i * 4, h = u * f.open + (f.zwenk || 0), c = min(q, f.n - 1 - q) % 3 === 1 ? kB : kA, zij = Math.tan(h) * f.hoog, x = meng(f.van[0], f.tot[0], w), z = meng(f.van[2], f.tot[2], w), y = meng(f.van[1], f.tot[1], w);
        van[j] = x; van[j + 1] = y; van[j + 2] = z; naar[j] = x + lx * zij; naar[j + 1] = y + f.hoog; naar[j + 2] = z + lz * zij; kl[o] = c.r; kl[o + 1] = c.g; kl[o + 2] = c.b; kl[o + 3] = L.op * (f.k ?? 1) * (rustig ? .6 : 1) * (f.golf === undefined ? 1 : .72 + .28 * cos((abs(u) * 1.2 - f.golf) * 2 * PI)); } }
    for (; i < NT; i++) kl[i * 4 + 3] = 0; vlek.count = nv; vlek.visible = nv > 0; if (nv) vlek.instanceMatrix.needsUpdate = vlek.instanceColor.needsUpdate = true; kA.set(R.fans[0].a || '#2f7dff'); aVorm.needsUpdate = aVan.needsUpdate = aNaar.needsUpdate = aKl.needsUpdate = true; uVakA.value = R.vak ? R.vak[4] : 0; if (R.vak) uVak.value.set(R.vak[0], R.vak[1], R.vak[2], R.vak[3]); /* vak: een stuk van het beeld waar de stralen plaats maken */
  }
  return L;
}

// Het bord op de boog in de laatste tellen: een nachthemel met fonkelende sterren die elke tel talrijker worden, met de tekst of het cijfer ervoor
export function maakBordvuur({ THREE, breed, hoog, tekst }) {
  const uT = { value: 0 }, uN = { value: 0 }, uP = { value: 0 }, uA = { value: 0 };
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { uT, uN, uP, uA, uM: { value: tekst }, uD: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT,uN,uP,uA,uD; uniform sampler2D uM; const float V=${(breed / hoog).toFixed(3)};
      float r(float n){ return fract(sin(n*91.345+4.7)*43758.5453); }
      vec3 ster(vec2 p){ const float M=.165; vec2 c=floor(p/M); vec3 k=vec3(0.); for(float a=-1.;a<2.;a++) for(float b=-1.;b<2.;b++){ vec2 q=c+vec2(a,b); float n=q.x*7.31+q.y*41.7, aan=smoothstep(0.,.05,uN-r(n+9.)); if(aan<=0.) continue; vec2 d=p-(q+vec2(.2+.6*r(n+1.),.2+.6*r(n+2.)))*M; float g=.55+.6*r(n+3.), t=.5+.5*sin(uT*(2.2+2.6*r(n+4.))+r(n+5.)*6.28), h=(.35+.65*t*t)*aan;
        k+=mix(vec3(1.,.8,.38),vec3(.82,.92,1.),step(.62,r(n+6.)))*h*(exp(-dot(d,d)*5200./g)+.55*exp(-abs(d.x)*150./g-abs(d.y)*26./g)+.55*exp(-abs(d.y)*150./g-abs(d.x)*26./g)); } return k; } // fonkelende sterren, elke tel meer. Geen vuurwerk: dat mag pas vanaf nul
      void main(){ vec2 p=vec2((vU.x-.5)*V,vU.y-.5); vec3 k=mix(vec3(.012,.018,.075),vec3(.05,.045,.2),1.-vU.y); k+=ster(p);
        vec4 t=texture2D(uM,vU); k=mix(k,t.rgb/max(t.a,.001)*(1.+.35*uP),t.a); vec2 b=abs(p)-vec2(V*.5,.5)+.028; float rand=max(b.x,b.y); k=mix(k,vec3(.82,.46,.07)*(1.+.8*uP),smoothstep(-.014,-.006,rand)*smoothstep(.014,.006,rand)); gl_FragColor=vec4(k*uD,uA);
        #include <colorspace_fragment>
      }` });
  const maak = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(breed, hoog), mat); m.visible = false; return m; };
  return { mat, maak, uT, uN, uP, uA };
}
