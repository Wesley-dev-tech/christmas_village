// De bovenste strook op een iPhone: iOS 26 legt daar een waas over. Het beeld neemt er de kleuren over van het stukje dorp er vlak onder, die live meebewegen.
// Zo valt er niets te vervagen, en loopt het dorp zonder rand of kleurverschil door tot helemaal bovenaan. Alles gebeurt op de grafische kaart
import * as THREE from 'three';
const N = 40, BAND = 72, UITLOOP = 92; // het aantal kleuren naast elkaar, de strook waaruit ze komen en de zachte overgang, in px
const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function maakBovenlucht(renderer) {
  const mat = (frag, uniforms, meer = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 u; ${frag}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...meer });
  const doel = () => new THREE.WebGLRenderTarget(N, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), klein = doel(), zacht = doel();
  const U = { beeld: { value: null }, klein: { value: klein.texture }, zacht: { value: zacht.texture }, k: { value: 1 }, vol: { value: 1 } };
  const som = mat(`uniform sampler2D beeld; void main(){ vec3 s = vec3(0.); for (int i = 0; i < 12; i++) for (int j = 0; j < 8; j++) s += texture2D(beeld, vec2(u.x + ((float(i) + .5) / 12. - .5) / ${N}., (float(j) + .5) / 8.)).rgb; gl_FragColor = vec4(s / 96., 1.); }`, U);
  const vaag = mat(`uniform sampler2D klein; uniform float k; void main(){ vec4 s = vec4(0.); for (int i = -14; i <= 14; i++) { float x = float(i), w = exp(-x * x / 60.); s += vec4(texture2D(klein, vec2(clamp(u.x + x / ${N}., 0., 1.), .5)).rgb, 1.) * w; } gl_FragColor = vec4(s.rgb / s.w, k); }`, U, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // vol: welk deel van de strook helemaal effen is, de rest loopt zacht uit. Een beetje ruis voorkomt strepen in de kleur
  const strook = mat('uniform sampler2D zacht; uniform float vol; void main(){ float a = 1. - smoothstep(vol, 1., 1. - u.y), r = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(texture2D(zacht, vec2(u.x, .5)).rgb + r / 255., a); }', U, { transparent: true });
  const cam = new THREE.Camera(), scene = new THREE.Scene(), vlak = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), som); vlak.frustumCulled = false; scene.add(vlak);
  const plek = new THREE.Vector2(), maat = new THREE.Vector2(), oudVak = new THREE.Vector4(); let tex = null, eerste = true;
  const doe = (m, naar) => { vlak.material = m; renderer.setRenderTarget(naar); renderer.render(scene, cam); };
  return (boven, pr) => {
    renderer.getDrawingBufferSize(maat); const W = maat.x, H = maat.y, z = Math.round(boven * pr), b = Math.round(BAND * pr), hoog = z + Math.round(UITLOOP * pr); if (z < 1 || hoog >= H) return;
    if (!tex || tex.image.width !== W || tex.image.height !== b) { tex?.dispose(); tex = new THREE.FramebufferTexture(W, b); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; U.beeld.value = tex; eerste = true; }
    const wis = renderer.autoClear; renderer.autoClear = false;
    renderer.copyFramebufferToTexture(tex, plek.set(0, H - z - b)); doe(som, klein); U.k.value = eerste ? 1 : .22; eerste = false; doe(vaag, zacht);
    renderer.setRenderTarget(null); renderer.getViewport(oudVak); renderer.setViewport(0, (H - hoog) / pr, W / pr, hoog / pr); U.vol.value = z / hoog; doe(strook, null); renderer.setViewport(oudVak); renderer.autoClear = wis;
  };
}
