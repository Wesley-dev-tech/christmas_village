// De bovenste strook op een iPhone: iOS 26 legt daar een waas over. Het beeld neemt er de kleuren over van het stukje dorp er vlak onder, die live meebewegen.
// Naar boven toe wordt dat een kleur, en die krijgt ook de pagina zelf (--hemel): met de kleur van de pagina kleurt iOS zijn waas.
// Zo valt er niets te vervagen, en loopt het dorp zonder rand of kleurverschil door tot helemaal bovenaan. Alles gebeurt op de grafische kaart
import * as THREE from 'three';
const N = 40, BAND = 72, UITLOOP = 92; // het aantal kleuren naast elkaar, de strook waaruit ze komen en de zachte overgang, in px
// Eerst het gemiddelde, daarna telt vooral wat daar dichtbij ligt: zo wint de achtergrond (lucht, sneeuw) het van bomen, lampjes en vlokken
const DICHT = 'float D(vec3 c, vec3 m){ vec3 d = c - m; return exp(-dot(d, d) * 22.) + .002; } ';
const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function maakBovenlucht(renderer) {
  const mat = (frag, uniforms, meer = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 u; ${frag}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...meer });
  const doel = () => new THREE.WebGLRenderTarget(N, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), klein = doel(), zacht = doel();
  const U = { beeld: { value: null }, klein: { value: klein.texture }, zacht: { value: zacht.texture }, k: { value: 1 }, vol: { value: 1 } };
  const som = mat(`${DICHT}uniform sampler2D beeld; vec3 B(int i, int j){ return texture2D(beeld, vec2(u.x + ((float(i) + .5) / 12. - .5) / ${N}., (float(j) + .5) / 8.)).rgb; }
    void main(){ vec3 m = vec3(0.); vec4 s; for (int i = 0; i < 12; i++) for (int j = 0; j < 8; j++) m += B(i, j) / 96.; for (int k = 0; k < 2; k++) { s = vec4(0.); for (int i = 0; i < 12; i++) for (int j = 0; j < 8; j++) { vec3 c = B(i, j); s += vec4(c, 1.) * D(c, m); } m = s.rgb / s.w; } gl_FragColor = vec4(m, 1.); }`, U);
  const vaag = mat(`${DICHT}uniform sampler2D klein; uniform float k; vec3 Q(float x){ return texture2D(klein, vec2(clamp(x, 0., 1.), .5)).rgb; }
    void main(){ vec4 a = vec4(0.), s = vec4(0.); for (int i = -14; i <= 14; i++) { float x = float(i); a += vec4(Q(u.x + x / ${N}.), 1.) * exp(-x * x / 60.); } vec3 m = a.rgb / a.w; for (int i = -14; i <= 14; i++) { float x = float(i); vec3 c = Q(u.x + x / ${N}.); s += vec4(c, 1.) * exp(-x * x / 60.) * D(c, m); } gl_FragColor = vec4(s.rgb / s.w, k); }`, U, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // vol: welk deel van de strook helemaal effen is, de rest loopt zacht uit. Een beetje ruis voorkomt strepen in de kleur
  const strook = mat('uniform sampler2D zacht; uniform float vol; vec3 K(float x){ return texture2D(zacht, vec2(x, .5)).rgb; } void main(){ vec3 m = (K(.1) + K(.3) + K(.5) + K(.7) + K(.9)) / 5.; float a = 1. - smoothstep(vol, 1., 1. - u.y), r = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(mix(K(u.x), m, smoothstep(vol * 1.25, vol * .55, 1. - u.y)) + r / 255., a); }', U, { transparent: true });
  const cam = new THREE.Camera(), scene = new THREE.Scene(), vlak = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), som); vlak.frustumCulled = false; scene.add(vlak);
  const lees = new Uint16Array(N * 4), kleur = { bezig: false, wacht: 0, nu: null }, plek = new THREE.Vector2(), maat = new THREE.Vector2(), oudVak = new THREE.Vector4(); let tex = null, eerste = true;
  const doe = (m, naar) => { vlak.material = m; renderer.setRenderTarget(naar); renderer.render(scene, cam); };
  return (boven, pr) => {
    renderer.getDrawingBufferSize(maat); const W = maat.x, H = maat.y, z = Math.round(boven * pr), b = Math.round(BAND * pr), hoog = z + Math.round(UITLOOP * pr); if (z < 1 || hoog >= H) return;
    if (!tex || tex.image.width !== W || tex.image.height !== b) { tex?.dispose(); tex = new THREE.FramebufferTexture(W, b); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; U.beeld.value = tex; eerste = true; }
    const wis = renderer.autoClear; renderer.autoClear = false;
    renderer.copyFramebufferToTexture(tex, plek.set(0, H - z - b)); doe(som, klein); U.k.value = eerste ? 1 : .22; eerste = false; doe(vaag, zacht);
    renderer.setRenderTarget(null); renderer.getViewport(oudVak); renderer.setViewport(0, (H - hoog) / pr, W / pr, hoog / pr); U.vol.value = z / hoog; doe(strook, null); renderer.setViewport(oudVak); renderer.autoClear = wis;
    const t = performance.now(); if (kleur.bezig || t < kleur.wacht) return; kleur.bezig = true; kleur.wacht = t + 160; // de kleur ophalen zonder erop te wachten
    renderer.readRenderTargetPixelsAsync(zacht, 0, 0, N, 1, lees).then(() => {
      const c = [0, 1, 2].map(i => { let t = 0; for (const x of [.1, .3, .5, .7, .9]) t += THREE.DataUtils.fromHalfFloat(lees[Math.min(N - 1, Math.floor(x * N)) * 4 + i]); return Math.round(Math.min(1, Math.max(0, t / 5)) * 255); });
      const dicht = document.querySelector('dialog.laag[open]') ? [20, 20, 58].map((k, i) => Math.round(c[i] * .38 + k * .62)) : c; // achter een open venster is het beeld donkerder
      const stijl = document.documentElement.style; if (document.getElementById('laden')) return;
      if (!kleur.nu || stijl.getPropertyValue('--hemel') !== `rgb(${kleur.nu})` || dicht.some((v, i) => Math.abs(v - kleur.nu[i]) > 1)) { kleur.nu = dicht; stijl.setProperty('--hemel', `rgb(${dicht})`); }
    }).catch(() => {}).finally(() => { kleur.bezig = false; });
  };
}
