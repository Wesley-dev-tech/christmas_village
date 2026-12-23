// Service worker: het dorp werkt ook zonder internet.
// Eigen code komt eerst van het netwerk, zodat een update meteen zichtbaar is. De rest komt uit de cache.
importScripts('src/aftelklok.js'); // de kalender: welke showmuziek hoort bij vandaag
const CACHE = 'kerstdorp-9';
const BESTANDEN = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'icon.svg',
  'fonts/alegreya-sans-500.woff2',
  'fonts/alegreya-sans-700.woff2',
  'fonts/grenze-gotisch-600.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'src/aftelklok.js',
  'src/duiven.js',
  'src/kerk.js',
  'src/kerkstal.js',
  'src/kerkfiguren.js',
  'src/kerkvolk.js',
  'src/kerkvorm.js',
  'kerk/stof.webp',
  'kerk/glas.webp',
  'kerk/licht.webp',
  'src/kermis.js',
  'src/koor.js',
  'src/koorklank.js',
  'src/mond.js',
  'src/main.js',
  'src/pwa.js',
  'src/scherm.js',
  'src/gang.js',
  'src/gelaat.js',
  'src/sjaal.js',
  'src/station.js',
  'src/verhalen.js',
  'src/volk.js',
  'boek/verhaal1.webp',
  'boek/verhaal2.webp',
  'boek/verhaal3.webp',
  'boek/verhaal4.webp',
  'boek/verhaal5.webp',
  'stem/brief1.mp3',
  'stem/brief2.mp3',
  'stem/brief3.mp3',
  'stem/brief/a1.mp3',
  'stem/brief/a2.mp3',
  'stem/brief/a3.mp3',
  'stem/brief/lieve.mp3',
  'stem/brief/open.mp3',
  'stem/brief/stil.mp3',
  'stem/brief/w1.mp3',
  'stem/brief/w2.mp3',
  'stem/brief/w3.mp3',
  'stem/brief/w4.mp3',
  'stem/brief/w5.mp3',
  'stem/brief/w6.mp3',
  'stem/cadeau.mp3',
  'stem/dans.mp3',
  'stem/foto.mp3',
  'stem/rij1.mp3',
  'stem/rij2.mp3',
  'stem/rij3.mp3',
  'stem/rij4.mp3',
  'stem/station1.mp3',
  'stem/station2.mp3',
  'stem/samen1.mp3',
  'stem/samen2.mp3',
  'stem/samen3.mp3',
  'stem/samen4.mp3',
  'stem/show.mp3',
  'stem/verhaal1.mp3',
  'stem/verhaal2.mp3',
  'stem/verhaal3.mp3',
  'stem/verhaal4.mp3',
  'stem/verhaal5.mp3',
  'stem/vlucht.mp3',
  'stem/vrouw1.mp3',
  'stem/vrouw2.mp3',
  'stem/vrouw3.mp3',
  'stem/volk/ballen.mp3',
  'stem/volk/bijna.mp3',
  'stem/volk/boom.mp3',
  'stem/volk/braadworst.mp3',
  'stem/volk/brr.mp3',
  'stem/volk/choco.mp3',
  'stem/volk/eend.mp3',
  'stem/volk/gezien.mp3',
  'stem/volk/gluhwein.mp3',
  'stem/volk/handgemaakt.mp3',
  'stem/volk/instappen.mp3',
  'stem/volk/joehoe.mp3',
  'stem/volk/joepie.mp3',
  'stem/volk/kerstE.mp3',
  'stem/volk/kerstM.mp3',
  'stem/volk/kerstV.mp3',
  'stem/volk/kerstbal.mp3',
  'stem/volk/nieuwM.mp3',
  'stem/volk/nieuwV.mp3',
  'stem/volk/oma.mp3',
  'stem/volk/pakjes.mp3',
  'stem/volk/rendieren.mp3',
  'stem/volk/rondje.mp3',
  'stem/volk/schaatsen.mp3',
  'stem/volk/sneeuwbal.mp3',
  'stem/volk/straks.mp3',
  'stem/volk/vasthouden.mp3',
  'stem/volk/wafels.mp3',
  'stem/volk/wafelsM.mp3',
  'stem/volk/zie.mp3',
  'stem/volk/zuurstok.mp3',
  'vendor/three/addons/controls/OrbitControls.js',
  'vendor/three/addons/geometries/RoundedBoxGeometry.js',
  'vendor/three/addons/utils/BufferGeometryUtils.js',
  'vendor/three/three.core.js',
  'vendor/three/three.module.js'
];
// De muziek van de show verschilt per periode: enkel die van nu en wat al eens gebruikt is, wordt bewaard. Zonder internet is show.mp3 de reserve
const SHOW = /\/stem\/show-[a-z]+\.mp3$/;
async function vul(c) {
  const oud = (await c.keys()).map(v => v.url), nu = new URL(`stem/${self.periode().geluid}.mp3`, self.registration.scope).href;
  await c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })));
  await Promise.all([...new Set([nu, ...oud])].filter(u => SHOW.test(u)).map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
}
const VAST = /\/(vendor|fonts|icons|stem|muziek)\//;
// De liedjes (samen zo'n 4 MB) horen niet bij de installatie: src/pwa.js laat ze nadien in alle rust ophalen, een voor een.
// Zo staat het dorp snel klaar, en mislukt een update nooit door een liedje
const LIEDJES = ['jingle', 'wish', 'dennenboom', 'stille', 'koor-jingle', 'koor-wish', 'koor-deck', 'koor-boom', 'kerknacht'].map(n => `muziek/${n}.mp3`);
async function haalLiedjes(opnieuw) {
  const c = await caches.open(CACHE);
  for (const l of LIEDJES) if (opnieuw || !await c.match(l)) try { const a = await fetch(l, { cache: 'no-cache' }); if (a.status === 200) await c.put(l, a); } catch { return; /* geen internet: volgende keer */ }
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(vul).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // enkel eigen oude caches opruimen: op github.io delen alle projecten dezelfde opslag
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('kerstdorp-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

// src/pwa.js vraagt dit als er een nieuwe versie online staat: alles opnieuw ophalen, of niets als er iets mislukt
self.addEventListener('message', e => {
  if (e.data === 'liedjes') e.waitUntil(haalLiedjes(false));
  if (e.data !== 'vernieuw') return;
  e.waitUntil(caches.open(CACHE).then(vul).then(() => { e.ports[0].postMessage('klaar'); return haalLiedjes(true); }, () => e.ports[0].postMessage('mislukt')));
});

const uitCache = async v => (await caches.open(CACHE)).match(v, { ignoreSearch: true });
async function vanNetwerk(v) {
  const a = await fetch(v, v.mode === 'navigate' ? {} : { cache: 'no-cache' });
  if (a.ok && a.status === 200) (await caches.open(CACHE)).put(v, a.clone());
  return a;
}
async function netwerkEerst(v) { // na drie seconden zonder antwoord nemen we de bewaarde versie
  const bewaard = await uitCache(v); if (!bewaard) return vanNetwerk(v);
  const net = vanNetwerk(v).then(a => a.ok ? a : bewaard).catch(() => bewaard);
  return Promise.race([net, new Promise(k => setTimeout(() => k(bewaard), 3000))]);
}
// Een speler vraagt een mp3 vaak in stukken (iPhone altijd). Uit de cache knippen we zelf het gevraagde stuk
async function stuk(v) {
  const a = await uitCache(v.url), r = /^bytes=(\d*)-(\d*)$/.exec(v.headers.get('range')); if (!a || !r || !(r[1] || r[2])) return fetch(v);
  const b = await a.blob(), van = r[1] ? +r[1] : Math.max(0, b.size - r[2]), tot = r[1] && r[2] ? Math.min(+r[2], b.size - 1) : b.size - 1;
  if (van > tot) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(van, tot + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': tot - van + 1, 'Content-Range': `bytes ${van}-${tot}/${b.size}` } });
}
self.addEventListener('fetch', e => {
  const v = e.request, u = new URL(v.url);
  if (v.method !== 'GET' || u.origin !== location.origin) return;
  if (v.headers.has('range')) { if (u.pathname.endsWith('.mp3')) e.respondWith(stuk(v)); return; }
  e.respondWith(VAST.test(u.pathname) ? uitCache(v).then(a => a || vanNetwerk(v)) : netwerkEerst(v));
});
