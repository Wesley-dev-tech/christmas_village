// De bovenkant van het scherm op een iPhone. In een app op het beginscherm legt iOS 26 daar altijd een waas: bovenaan dicht, en zacht open tot 90 px. Uitzetten kan niet,
// maar hij krijgt de achtergrondkleur van de pagina. Die volgt daarom live de kleur van het beeld op die plaats (--hemel), zodat er geen lichte band over een donkere lucht ligt
import * as THREE from 'three';
const N = 16, VAN = 44, TOT = 92; // het aantal kleuren naast elkaar, en de strook waar de waas opengaat, in px
// Eerst het gemiddelde, daarna telt vooral wat daar dichtbij ligt: zo wint de achtergrond (lucht, sneeuw) het van bomen, lampjes en vlokken
const FRAG = `precision highp float; varying vec2 u; uniform sampler2D beeld; vec3 B(int i, int j){ return texture2D(beeld, vec2(u.x + ((float(i) + .5) / 12. - .5) / ${N}., (float(j) + .5) / 8.)).rgb; }
  void main(){ vec3 m = vec3(0.); vec4 s; for (int i = 0; i < 12; i++) for (int j = 0; j < 8; j++) m += B(i, j) / 96.; for (int k = 0; k < 2; k++) { s = vec4(0.); for (int i = 0; i < 12; i++) for (int j = 0; j < 8; j++) { vec3 c = B(i, j), d = c - m; s += vec4(c, 1.) * (exp(-dot(d, d) * 22.) + .002); } m = s.rgb / s.w; } gl_FragColor = vec4(m, 1.); }`;
const vooral = (rij, breed) => { let m = null; for (let k = 0; k < 4; k++) { const t = [0, 0, 0, 0]; for (const c of rij) { const w = m ? Math.exp(-c.reduce((s, v, i) => s + (v - m[i]) ** 2, 0) / breed) + .01 : 1; c.forEach((v, i) => t[i] += v * w); t[3] += w; } m = t.slice(0, 3).map(v => v / t[3]); } return m; };
export function maakBovenlucht(renderer) {
  const doel = new THREE.WebGLRenderTarget(N, 1, { depthBuffer: false }), beeld = { value: null }, lees = new Uint8Array(N * 4), plek = new THREE.Vector2(), maat = new THREE.Vector2();
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG, uniforms: { beeld }, depthTest: false, depthWrite: false, toneMapped: false }));
  const cam = new THREE.Camera(), scene = new THREE.Scene(); vlak.frustumCulled = false; scene.add(vlak); let tex = null, bezig = false, wacht = 0, nu = null;
  return pr => {
    const t = performance.now(); if (bezig || t < wacht) return; bezig = true; wacht = t + 150; renderer.getDrawingBufferSize(maat); const W = maat.x, b = Math.round((TOT - VAN) * pr);
    if (!tex || tex.image.width !== W || tex.image.height !== b) { tex?.dispose(); tex = new THREE.FramebufferTexture(W, b); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; beeld.value = tex; }
    renderer.copyFramebufferToTexture(tex, plek.set(0, maat.y - Math.round(TOT * pr))); renderer.setRenderTarget(doel); renderer.render(scene, cam); renderer.setRenderTarget(null);
    renderer.readRenderTargetPixelsAsync(doel, 0, 0, N, 1, lees).then(() => { // de kleur ophalen zonder erop te wachten
      const L = document.getElementById('laden'); if (L && !L.classList.contains('weg')) return; // de laadpagina heeft haar eigen kleur
      const c = vooral(Array.from({ length: N }, (_, x) => [...lees.subarray(x * 4, x * 4 + 3)]), 1800).map((v, i) => document.querySelector('dialog.laag[open]') ? v * .38 + [20, 20, 58][i] * .62 : v); // achter een open venster is het beeld donkerder
      if (nu && c.every((v, i) => Math.abs(v - nu[i]) < 1.5)) return; nu = c; document.documentElement.style.setProperty('--hemel', `rgb(${c.map(Math.round)})`);
    }).catch(() => {}).finally(() => { bezig = false; });
  };
}
