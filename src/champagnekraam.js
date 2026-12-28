// De champagnebar op de kerstmarkt: een houten chalet zoals de andere kramen, met een verlicht naambord, een sneeuwdak, een lichtslinger en een toog met een glazenpiramide, flessen met een gouden kraag in een emmer ijs, en roze kinderchampagne.
// Ze staat aan de andere kant van het kerkpad dan het koor, en is een kwartslag naar de zangers gedraaid: samen maken ze een pleintje voor de kerk.
// main.js geeft zijn bouwstenen door (k). Alle maten in de kraam: x = opzij, z = naar het volk toe, vanaf het midden van de vloer.
const R = Math.PI / 180, H = 162, STRAAL = 10.4, DRAAI = -15;
// hoek = graden op de ring rond de boom (0 = vooraan), h = hetzelfde in radialen, ry = waar de voorkant naar kijkt. toog = hoogte van het blad. verkoper = zijn plaats achter de toog, klant = waar het volk staat (in de maat van de kraam)
export const CHAMPAGNEPLEK = { hoek: H, h: H * R, R: STRAAL, x: Math.sin(H * R) * STRAAL, z: Math.cos(H * R) * STRAAL, ry: (H + 180 + DRAAI) * R, toog: 1.05, verkoper: [-.3, .08], klant: 1.5, breed: 3.7, diep: 3.5, hoog: 3.6, naam: 'Champagne' };
// van de maat van de kraam naar het dorp
export const bijBar = (a, d) => { const p = CHAMPAGNEPLEK, c = Math.cos(p.ry), s = Math.sin(p.ry); return [p.x + a * c + d * s, p.z - a * s + d * c]; };
export function maakChampagnekraam(k) {
  const { THREE, Bouw, lampjes, popMat, gloedMat, stok, kogel, rol, ring, groen, strik, sneeuwdek, ton, plat, sterVorm, lamp, LEG, PLANK, WIT, GOUD, hoogte } = k, P = CHAMPAGNEPLEK, TAU = Math.PI * 2, HP = Math.PI / 2;
  const groep = new THREE.Group(); groep.name = 'champagnekraam'; groep.position.set(P.x, hoogte(P.x, P.z), P.z); groep.rotation.y = P.ry;
  const b = new Bouw(), W = 1.62, ACHTER = -1.25, VOOR = .98, GOOT = 2.42, NOK = 3.32, OVER = 1.92, hoek = Math.atan2(NOK - GOOT, W + .12), L = OVER / Math.cos(hoek), pl = i => PLANK[(i * 7 + 4) % 5], ROZE = '#c4557c', ROOM = '#f6ece0', FLES = '#1d4a30', lichten = [];
  const lijn = (a, c, n, kl, door = 0) => { for (let i = 0; i <= n; i++) { const t = i / n; lichten.push({ p: new THREE.Vector3(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - door * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t), k: kl[i % kl.length] }); } };
  // ---- het chalet: vloer, wanden van liggende planken, en van binnen warm lamplicht
  b.doos(3.4, .08, 2.35, 0, 0, -.12, '#5f3d28');
  for (let i = 0; i < 8; i++) { const y = .08 + i * .295; for (const s of [-1, 1]) b.doos(.07, .285, VOOR - ACHTER, s * W, y, (VOOR + ACHTER) / 2, pl(i + (s > 0 ? 3 : 0)), { rz: s * .035 }); b.doos(W * 2, .285, .07, 0, y, ACHTER, pl(i + 1)); }
  for (let i = 0; i < 12; i++) b.doos(.262, 1.36, .02, -1.44 + i * .262, 1.05, ACHTER + .05, lamp(['#9a6236', '#8a552e', '#a56c3e'][(i * 5 + 1) % 3], .62 + (i % 3) * .05), {}, 'licht');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.doos(.02, .262, 1.2, s * (W - .05), 1.08 + i * .27, -.55, lamp('#9a6236', .46 + i * .04), {}, 'licht');
  for (const y of LEG) b.doos(3.05, .035, .24, 0, y - .035, -1.1, lamp('#b9804c', .8), {}, 'licht');
  for (const [x, z] of [[-W, VOOR], [W, VOOR], [-W, ACHTER], [W, ACHTER]]) { b.doos(.15, GOOT + .05, .15, x, 0, z, '#5f3a24'); b.doos(.2, .12, .2, x, 0, z, '#4a2d1c'); }
  for (let i = 0; i < 13; i++) b.doos(.238, .92, .06, -1.44 + i * .24, .06, 1.03, pl(i)); for (const y of [.16, .8]) b.doos(3.1, .09, .03, 0, y, 1.075, '#5f3a24');
  b.doos(3.44, .06, .68, 0, .99, .8, '#b98353'); b.doos(3.44, .035, .03, 0, 1.0, 1.15, GOUD); // het blad, met een gouden rand
  b.doos(3.3, .16, .13, 0, 2.3, VOOR, '#5f3a24'); for (const s of [-1, 1]) stok(b, [s * W, 1.95, VOOR], [s * (W - .38), 2.32, VOOR], .045, '#6b4530');
  for (let i = 0; i < 14; i++) { const x = -1.58 + (i + .5) * .2257, h = NOK - .06 - Math.abs(x) * Math.tan(hoek) - GOOT; if (h > .05) b.doos(.22, h, .05, x, GOOT, VOOR, pl(i + 2)); }
  b.vorm([[-W, GOOT], [W, GOOT], [0, NOK - .05]], .05, '#7b4d30', ACHTER - .03);
  // ---- het dak: leien, windveren, een dik pak sneeuw, ijspegels, groen en lampjes
  for (const s of [-1, 1]) {
    for (let r = 0; r < 6; r++) { const l = (r + .5) / 6 * L; b.geo(new THREE.BoxGeometry(L / 6 + .07, .05, 2.72), pl(r + 2), Math.cos(hoek) * l * s, NOK - Math.sin(hoek) * l + .03, -.13, { rz: -s * (hoek - .09) }); }
    for (const z of [1.24, -1.5]) b.geo(new THREE.BoxGeometry(L + .04, .17, .055), '#e9d9bd', s * Math.cos(hoek) * L / 2, NOK - Math.sin(hoek) * L / 2, z, { rz: -s * hoek });
    sneeuwdek(b, s, L * .97, 2.66, hoek, 0, NOK + .1, -.13, 41.3 + s);
    for (let i = 0; i < 11; i++) { const l = .1 + Math.abs(Math.sin(i * 2.3 + 24)) * .24; b.geo(new THREE.ConeGeometry(.032, l, 4), '#dbe9fb', s * OVER, NOK - Math.sin(hoek) * L - .02 - l / 2, -1.35 + i * .25, { rx: Math.PI }); }
    for (let i = 0; i < 6; i++) { const u = .22 + i * .14, l = .07 + Math.abs(Math.sin(i * 3.1 + 48)) * .14; b.geo(new THREE.ConeGeometry(.024, l, 4), '#e6f0fd', s * Math.cos(hoek) * L * u, NOK - Math.sin(hoek) * L * u - .08 - l / 2, 1.25, { rx: Math.PI }); }
    groen(b, [s * .1, NOK - .02, 1.3], [s * (OVER - .08), NOK - Math.sin(hoek) * L + .06, 1.3], 11); lijn([s * .12, NOK + .02, 1.4], [s * (OVER - .06), NOK - Math.sin(hoek) * L + .08, 1.4], 8, ['#ffdf9e', '#ffc873']);
  }
  b.geo(new THREE.CapsuleGeometry(.14, 2.42, 3, 8), WIT, 0, NOK + .17, -.13, { rx: HP, schaal: [1.35, 1, .8] });
  for (let i = 0; i < 10; i++) { const c = i % 2 ? ROOM : ROZE, x = -1.53 + i * .34; b.doos(.34, .035, .62, x, 2.36, 1.3, c, { rx: .14 }); b.doos(.34, .07, .025, x, 2.25, 1.6, c); for (const q of [0, 1]) b.geo(new THREE.CircleGeometry(.17, 6, Math.PI, Math.PI), c, x, 2.25, q ? 1.587 : 1.613, { ry: q * Math.PI, schaal: [1, .5, 1] }); }
  lijn([-1.65, 2.33, 1.65], [1.65, 2.33, 1.65], 13, ['#ffdf9e', '#ff9fc4', '#ffc873']); b.geo(new THREE.CapsuleGeometry(.05, 3.1, 2, 6), WIT, 0, 2.38, 1.12, { rz: HP, schaal: [1, 1, 1.5] });
  for (let i = 0; i < 3; i++) { groen(b, [-1.66 + i * 1.107, .97, 1.17], [-.553 + i * 1.107, .97, 1.17], 9, .16, .9); lijn([-1.6 + i * 1.107, .95, 1.27], [-.6 + i * 1.107, .95, 1.27], 5, ['#ffdf9e'], .16); } for (let i = 0; i < 4; i++) strik(b, -1.66 + i * 1.107, .95, 1.24, .95, ROZE);
  strik(b, 0, NOK - .02, 1.42, 1.35, GOUD); for (const s of [-1, 1]) { stok(b, [s * .8, 2.62, .2], [s * .8, 2.42, .2], .01, '#2b2a30'); rol(b, .03, .11, .1, s * .8, 2.33, .2, '#3a3a42', 'vast', {}, 8); kogel(b, .05, s * .8, 2.32, .2, '#ffe2a8', 'licht'); lichten.push({ p: new THREE.Vector3(s * .8, 2.31, .2), k: '#ffcf8a' }); }
  // ---- flessen en glazen. aan = in het lamplicht achteraan, dan geeft de kleur zelf licht
  const draai = (P_, n) => new THREE.LatheGeometry(P_.map(([x, y]) => new THREE.Vector2(x, y)), n), BUIK = draai([[.001, 0], [.047, 0], [.05, .02], [.05, .15], [.042, .2], [.02, .25], [.0185, .262]], 9), KRAAG = draai([[.0195, .25], [.021, .258], [.019, .335], [.026, .34], [.026, .362], [.001, .372]], 8), ETIKET = draai([[.0512, .05], [.0512, .13]], 9);
  const fles = (x, y, z, c, aan, r = {}, s = 1) => { const q = v => aan ? lamp(v, 1) : v, l = aan ? 'licht' : 'vast', o = { ...r, schaal: [s, s, s] }; b.geo(BUIK, q(c), x, y, z, o, l); b.geo(KRAAG, q('#f0c04e'), x, y, z, o, l); b.geo(ETIKET, q(c === FLES ? '#fff3d6' : '#ffe3ee'), x, y, z, o, l); };
  const COUPE = draai([[.001, 0], [.032, .003], [.0055, .012], [.0055, .075], [.03, .088], [.046, .112], [.0475, .135]], 9), DRANK = draai([[.001, .09], [.028, .092], [.0435, .114], [.045, .128], [.001, .13]], 9), coupe = (x, y, z, jong) => { b.geo(COUPE, '#dfe9f6', x, y, z); b.geo(DRANK, jong ? '#ff5f96' : '#ffb52e', x, y, z, {}, 'licht'); };
  const JONG = draai([[.001, 0], [.034, .003], [.008, .012], [.008, .04], [.036, .062], [.042, .1], [.036, .128]], 9), SAP = draai([[.001, .044], [.03, .058], [.0385, .1], [.034, .118], [.001, .12]], 9), roze = (x, y, z) => { b.geo(JONG, '#ffe3ee', x, y, z); b.geo(SAP, '#ff4f8c', x, y, z, { schaal: [1.06, 1, 1.06] }, 'licht'); };
  // het rek achteraan: groene flessen met een gouden kraag, roze flessen, en bovenaan de grote flessen en geschenkdozen
  for (let i = 0; i < 12; i++) fles(-1.32 + i * .24, LEG[0], -1.08, i % 4 === 3 ? '#e0608f' : '#2c7448', true); for (let i = 0; i < 12; i++) fles(-1.32 + i * .24, LEG[1], -1.08, i % 3 === 1 ? '#e0608f' : '#2c7448', true);
  for (let i = 0; i < 8; i++) { const x = -1.26 + i * .36; if (i % 2) { b.doos(.16, .3, .14, x, LEG[2], -1.08, lamp(i % 4 === 1 ? '#8b1e3d' : '#1f5a44', 1), {}, 'licht'); b.doos(.165, .03, .145, x, LEG[2] + .16, -1.078, lamp(GOUD, 1), {}, 'licht'); kogel(b, .035, x, LEG[2] + .32, -1.06, lamp(GOUD, 1), 'licht'); } else fles(x, LEG[2], -1.08, '#2c7448', true, {}, 1.12); }
  // op de toog links een piramide van gevulde glazen op een gouden schaal
  { const X = -1.08, Z = .82, y0 = P.toog; rol(b, .27, .25, .025, X, y0, Z, '#e2b24a', 'vast', {}, 18); let y = y0 + .025; for (const [n, a] of [[4, .097], [3, .097], [2, .097], [1, 0]]) { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) coupe(X + (i - (n - 1) / 2) * a, y, Z + (j - (n - 1) / 2) * a); y += .136; } }
  // rechts een emmer vol ijs met drie flessen, en daarnaast de roze kinderchampagne met roze glazen op een dienblad
  { const X = .62, Z = .84, y = P.toog; rol(b, .2, .145, .25, X, y, Z, '#cfd6e0', 'vast', {}, 16); ring(b, .2, .014, X, y + .25, Z, GOUD, 'vast', { rx: HP }, TAU, 16); ring(b, .165, .01, X, y + .09, Z, GOUD, 'vast', { rx: HP }, TAU, 16); for (const s of [-1, 1]) ring(b, .045, .012, X + s * .205, y + .19, Z, GOUD, 'vast', { ry: HP }, TAU, 9);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .045 + .125 * Math.sqrt(i / 16); b.doos(.06, .055, .06, X + Math.sin(a) * r, y + .225 + .02 * (i % 3), Z + Math.cos(a) * r, i % 3 ? '#eaf4ff' : '#cfe4fa', { ry: a, rx: .4 * (i % 2) }); } for (const [x, z, rx, rz] of [[-.07, -.03, -.12, .3], [.075, -.02, -.1, -.3], [0, .06, .24, .02]]) fles(X + x, y + .1, Z + z, FLES, false, { rx, rz }, 1.12); }
  { const X = 1.2, Z = .84, y = P.toog; b.doos(.5, .02, .4, X, y, Z, '#f3dbe4'); for (const s of [-1, 1]) { b.doos(.5, .045, .015, X, y, Z + s * .2, GOUD); b.doos(.015, .045, .4, X + s * .25, y, Z, GOUD); } for (let i = 0; i < 6; i++) roze(X - .16 + i % 3 * .16, y + .02, Z + .1 - (i > 2 ? .13 : 0)); fles(X - .1, y + .02, Z - .13, '#e86a97', false, {}, .95); fles(X + .1, y + .02, Z - .13, '#e86a97', false, {}, .95); }
  for (const [x, z] of [[.02, .98], [.13, 1.02], [.24, .96]]) coupe(x, P.toog, z); // en een paar glazen die klaarstaan
  // aan de balk hangen gouden sterren en roze ballen, naast de verkoper en nooit voor zijn gezicht
  [-1.38, -1.14, -.9, .9, 1.14, 1.38].forEach((x, i) => { const l = .1 + i % 2 * .12; stok(b, [x, 2.3, .92], [x, 2.16 - l, .92], .008, '#e9dcc0', 'vast', 3); if (i % 2) kogel(b, .085, x, 2.08 - l, .92, '#d9648c'); else plat(b, sterVorm(.12, .05), .025, GOUD, x, 2.06 - l, .91); });
  // naast de kraam een ton met een grote fles erop, en kisten met flessen
  ton(b, 2.02, -.45, .27, .74, .08); b.met(2.0, 0, .5, -.25, () => { b.doos(.52, .06, .42, 0, 0, 0, PLANK[1]); for (const w of [-1, 1]) for (let i = 0; i < 3; i++) { b.doos(.03, .1, .42, w * .25, .05 + i * .13, 0, PLANK[(i + 2) % 5]); b.doos(.52, .1, .03, 0, .05 + i * .13, w * .2, PLANK[(i + 1) % 5]); } for (let i = 0; i < 6; i++) fles(-.15 + i % 3 * .15, .16, -.09 + (i > 2 ? .18 : 0), i % 4 === 1 ? '#e86a97' : FLES, false, { rz: .05 * (i % 3 - 1) }, 1.05); });
  b.doos(2.02, .5, .05, 0, 2.49, VOOR + .055, '#3d2417');
  { const d = b.klaar(groep, true, popMat); d.licht.material = new THREE.MeshBasicMaterial({ vertexColors: true }); } // het lamplicht binnen blijft warm, ook als het feestlicht van kleur wisselt
  // ---- het naambord, in dezelfde stijl als dat van de andere kramen en van het kerstkoor
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const teken = () => { g.fillStyle = '#5a1420'; g.fillRect(0, 0, 1024, 200); for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#ffffff0a' : '#0000001c'; g.fillRect(0, q * 40, 1024, 40); } g.strokeStyle = '#e8b54a'; g.lineWidth = 9; g.strokeRect(14, 14, 996, 172); g.lineWidth = 3; g.strokeRect(28, 28, 968, 144); let m = 152; do { g.font = `600 ${m}px "Grenze Gotisch", "Alegreya Sans", serif`; m -= 4; } while (g.measureText(P.naam).width > 900); g.fillStyle = '#ffedc4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(P.naam, 512, 106); t.needsUpdate = true; };
    teken(); document.fonts?.load('600 120px "Grenze Gotisch"').then(teken).catch(() => {}); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.96, .383), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55, roughness: .6 })); m.position.set(0, 2.74, VOOR + .115); groep.add(m); }
  const lampen = lampjes(lichten, groep, .105); lampen.material.uniforms.uEigen.value = .65;
  { const q = new THREE.PlaneGeometry(7.6, 7.6).rotateX(-HP).translate(0, .09, 1.9); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(.4), 3)); groep.add(new THREE.Mesh(q, gloedMat)); } // het licht van de bar op de sneeuw
  return { groep, lampen, plek: P };
}
