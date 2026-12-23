// Het hoofd van de dorpelingen uit een stuk: schedel, kaak, kin, wangen en neus vloeien in elkaar over, zonder losse bolletjes.
// Elke vorm is een eivorm [y, z, straal x, y, z, x, zachtheid]; van binnenuit zoeken we langs elke richting waar het vel ligt.
const VORM = [[.165, 0, .1038, .1274, .1156, 0, 0], [.092, .018, .0764, .0681, .0813, 0, .03], [.0585, .05, .036, .026, .0425, 0, .045], [.122, .052, .036, .034, .046, .05, .04], [.163, .098, .0085, .034, .013, 0, .022], [.139, .1125, .0125, .0125, .0155, 0, .012], [.1355, .1075, .0085, .0082, .0105, .0115, .009]];
function afstand(x, y, z, tot = 7) { x = Math.abs(x); let d = 9; for (let v = 0; v < tot; v++) { const [cy, cz, rx, ry, rz, cx, k] = VORM[v]; const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz) || 1, e = k0 < 1e-3 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; if (!k) { d = e; continue; } const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * h * k / 6; } return d; }
export function gelaatVorm(THREE, nu, nv) {
  const C = [0, .128, .01], pos = [], nor = [], ix = [], PI = Math.PI;
  for (let j = 0; j <= nv; j++) { const w = j / nv * 2 - 1, el = (w - .16 * Math.sin(w * PI) / PI * 2 * .9) * PI / 2; for (let i = 0; i <= nu; i++) { const t = (i / nu * 2 - 1) * PI, a = t - .52 * Math.sin(t), X = Math.sin(a) * Math.cos(el), Y = Math.sin(el), Z = Math.cos(a) * Math.cos(el);
    let r = .2; for (let s = 0; s < 60; s++) { const d = afstand(C[0] + X * r, C[1] + Y * r, C[2] + Z * r); if (d < 5e-5) break; r -= d * .8; } const x = X * r, y = C[1] + Y * r, z = C[2] + Z * r, e = 6e-4, N = [7, 4].map(n => { const v = [(x < 0 ? -1 : 1) * (afstand(Math.abs(x) + e, y, z, n) - afstand(Math.abs(x) - e, y, z, n)), afstand(x, y + e, z, n) - afstand(x, y - e, z, n), afstand(x, y, z + e, n) - afstand(x, y, z - e, n)], l = Math.hypot(...v) || 1; return v.map(q => q / l); });
    const v = N[0].map((q, i) => q * .2 + N[1][i] * .8), l = Math.hypot(...v), [gx, gy, gz] = v; /* de neus krijgt zachte schaduw: zijn licht loopt over in dat van de wangen, zodat de onderkant nooit een zwarte vlek wordt */ pos.push(x, y, z); nor.push((Math.abs(x) < 1e-5 ? 0 : gx) / l, gy / l, gz / l); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (j) ix.push(a, a + 1, b + 1); if (j < nv - 1) ix.push(a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g;
}
// hoe diep het gelaat ligt op hoogte y, x opzij van het midden: zo ligt een mond er precies op
export function gelaatZ(x, y) { let z = .2; for (let s = 0; s < 80; s++) { const d = afstand(x, y, z); if (d < 2e-5) break; z -= d * .8; } return z; }
// warme blos op de wangen en een zweem op de neus; 0 = vol, 1 = gewone huid
export const gelaatBlos = (x, y, z) => { if (z < .02) return 1; const g = (dx, dy, r) => Math.exp(-(dx * dx + dy * dy) / (r * r)); return 1 - Math.min(1, .8 * g(Math.abs(x) - .056, (y - .118) * 1.15, .023) + .38 * g(x, y - .137, .013)); };
