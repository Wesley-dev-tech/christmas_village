// De koude fonteinen van de show: een strakke straal van fijne vonken uit een klein zwart potje, wit in het hart en goud naar buiten, die bovenaan openvalt.
// Per beeld worden de plekken gekozen: een fontein spuit enkel als ze het hele beeld lang volledig binnen het kader staat, dus nooit half aan de rand.
const NG_ = 18, N = 28, G = 9; // plaatsen (de nieuwjaarsfilm gebruikt ze alle 28, de andere shows achttien), en de zwaartekracht waarmee de vonken vallen
export function maakFonteinen({ THREE, groep, uTijd, uSchaal, slot, mobiel, hoogte }) {
  const per = mobiel ? 260 : 400, n = N * per, r = i => ((Math.sin(i * 91.7 + 4.3) * 43758.5453) % 1 + 1) % 1;
  const uB = { value: [...Array(N)].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uK = { value: new Float32Array(N) }, uV = { value: [...Array(N)].map(() => new THREE.Vector4(1, 1, 1, 0)) }, uH = { value: new Float32Array(N) };
  const g = new THREE.InstancedBufferGeometry(), z = new Float32Array(n * 4), w = new Float32Array(n); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n; i++) { z.set([r(i), r(i + .37), r(i + .71), i % per === 0 ? -1 : r(i + .13)], i * 4); w[i] = Math.floor(i / per); } // de eerste van elke fontein is de gloed
  g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 4)); g.setAttribute('w', new THREE.InstancedBufferAttribute(w, 1)); g.instanceCount = n;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTijd, uSchaal, uB, uK, uV, uH },
    vertexShader: `attribute vec4 z; attribute float w; uniform float uTijd,uSchaal; uniform vec4 uB[${N}]; uniform float uK[${N}]; uniform vec4 uV[${N}]; uniform float uH[${N}]; varying vec2 vU; varying vec4 vK; varying float vG;
      vec3 baan(vec4 b,vec3 d,float v,float a){ return b.xyz+d*v*a-vec3(0.,${(G / 2).toFixed(1)}*a*a,0.); }
      void main(){ int s=int(w+.5); vec4 b=uB[s]; float k=uK[s]; vU=position.xy; vG=0.; if(k<.03){ gl_Position=vec4(2.,2.,2.,1.); vK=vec4(0.); return; }
        float h=b.w*k, dik=step(1.5,uV[s].a), kl=uV[s].a-2.*dik; vec4 mv; vec2 kant; float br; // dik: een fontein die moet opvallen tussen de lampen, met vollere vonken en een fellere kern
        if(z.w<0.){ vG=1.; mv=modelViewMatrix*vec4(b.x,b.y+h*.34,b.z,1.); mv.xy+=vec2(position.x*h*(.3+.12*dik),(position.y-.5)*h*1.05); gl_Position=projectionMatrix*mv; vK=vec4(mix(vec3(1.,.58,.2),uV[s].rgb,kl),(.17+.13*dik)*k); return; }
        float v0=sqrt(${(2 * G).toFixed(1)}*h), T=1.55*v0/${G.toFixed(1)}, a=fract(uTijd/T+z.x)*T, v=v0*(.7+.3*sqrt(z.y)), hoek=z.z*6.2832, wijd=.012+.1*z.w*z.w; vec3 d=vec3(sin(hoek)*wijd,sqrt(1.-wijd*wijd),cos(hoek)*wijd); { float c=cos(uH[s]), n=sin(uH[s]); d.xy=vec2(d.x*c+d.y*n,d.y*c-d.x*n); }
        float u=a/T, duur=.045+.02*z.w; vec3 p=baan(b,d,v,a), q=baan(b,d,v,max(0.,a-duur)); if(p.y<b.y-.05){ gl_Position=vec4(2.,2.,2.,1.); vK=vec4(0.); return; }
        vec4 A=projectionMatrix*modelViewMatrix*vec4(p,1.), B=projectionMatrix*modelViewMatrix*vec4(q,1.); if(A.w<.1||B.w<.1){ gl_Position=vec4(2.,2.,2.,1.); vK=vec4(0.); return; }
        float ver=projectionMatrix[1][1]/projectionMatrix[0][0]; vec2 l=(A.xy/A.w-B.xy/B.w)*vec2(ver,1.); float lang=length(l); l=lang>1e-5?l/lang:vec2(0.,1.);
        br=max((.006+.008*z.y)*(1.+.9*dik)*projectionMatrix[1][1]/A.w,(h>9.?1.15:.62+.55*dik)/uSchaal); vec4 P=mix(B,A,position.y); P.xy+=(vec2(-l.y,l.x)*position.x+l*(position.y*2.-1.))*br/vec2(ver,1.)*P.w; gl_Position=P;
        float dooft=1.-smoothstep(.62+.25*z.y,.98,u); vK=vec4(mix(mix(vec3(1.,.86,.58),vec3(1.,.68,.24),smoothstep(.02,.34,u)),vec3(1.,.42,.1),smoothstep(.5,1.,u)),dooft*(.55+.45*k)*(.7+.6*fract(z.x*17.+floor(uTijd*24.)*.37))); vK.rgb=mix(vK.rgb,uV[s].rgb*(1.15-.1*dik),kl*smoothstep(.05,.45-.2*dik,u)); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vK; varying float vG; void main(){ float a; if(vG>.5){ vec2 q=vec2(vU.x,(vU.y-.5)*2.); a=pow(max(0.,1.-length(q)),2.6); } else a=pow(1.-abs(vU.x),1.5)*smoothstep(0.,.35,vU.y)*1.15; gl_FragColor=vec4(vK.rgb*a*vK.a,1.);${slot} }` });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; groep.add(m);
  // het potje, enkel waar de fontein op de grond staat, en het licht dat ze op de sneeuw gooit
  const pot = new THREE.InstancedMesh(new THREE.CylinderGeometry(.075, .1, .15, 10).translate(0, .075, 0), new THREE.MeshLambertMaterial({ color: '#2a2630' }), N), rand = new THREE.InstancedMesh(new THREE.TorusGeometry(.078, .014, 5, 14).rotateX(Math.PI / 2).translate(0, .15, 0), new THREE.MeshBasicMaterial({ color: '#ffd98a' }), N);
  const c = document.createElement('canvas'); c.width = c.height = 64; { const x = c.getContext('2d'), v = x.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(.3, '#777'); v.addColorStop(1, '#000'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); }
  const plas = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#3c2611', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), N);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), nul = new THREE.Matrix4().makeScale(0, 0, 0); for (const q of [pot, rand, plas]) { q.frustumCulled = false; for (let i = 0; i < N; i++) q.setMatrixAt(i, nul); groep.add(q); } plas.renderOrder = 4;
  const F = { N: NG_, NV: N, lijst: [], sinds: 9, G,
    zet(lijst) { F.lijst = lijst.slice(0, N); F.sinds = 0; for (let i = 0; i < N; i++) { const p = F.lijst[i], l = p?.laag; if (p) uB.value[i].set(p.x, p.y + (l ? .14 : 0), p.z, p.h); uK.value[i] = 0; uH.value[i] = p?.schuin || 0; if (l) p.vlak = [0, 1, 2, 3].every(q => Math.abs(hoogte(p.x + [1, -1, 0, 0][q] * 1.2, p.z + [0, 0, 1, -1][q] * 1.2) - hoogte(p.x, p.z)) < .07); } },
    beeld(dt, kracht, tel, dans = null) { // dans(p, i) = in de nieuwjaarsfilm: hoe hoog fontein i nu staat (0 tot 1), en haar kleur
      // zachte adem op de maat; bij een nieuw beeld schieten ze meteen omhoog
      F.sinds += dt; const op = Math.min(1, F.sinds / .3), s = op * op * (3 - 2 * op), puls = .86 + .14 * Math.cos(tel * Math.PI * 2);
      for (let i = 0; i < N; i++) { const p = F.lijst[i], doel = p && p.vrij !== false ? kracht : 0; if (p) p.k = (p.k ?? doel) + (doel - (p.k ?? doel)) * Math.min(1, dt * 7); if (!dans && uV.value[i].w) uV.value[i].w = 0; const k = p && dans ? p.k * s * dans(p, i, uV.value[i]) : p ? p.k * s * (i % 2 ? puls : 1.72 - puls) : 0; uK.value[i] = Math.min(1, k); { const toon = p?.laag && p.vrij !== false; if (toon) M.makeTranslation(p.x, hoogte(p.x, p.z) + .09, p.z); for (const q of [pot, rand]) q.setMatrixAt(i, toon ? M : nul); } if (p?.laag && p.vlak && k > .03) { const br = p.h * .75 * k; plas.setMatrixAt(i, M.compose(P.set(p.x, hoogte(p.x, p.z) + .11, p.z), Q, S.set(br, 1, br))); } else plas.setMatrixAt(i, nul); } for (const q of [pot, rand, plas]) q.instanceMatrix.needsUpdate = true; }
  }; return F;
}
