// Service worker: het dorp werkt ook zonder internet.
// Eigen code komt eerst van het netwerk, zodat een update meteen zichtbaar is. De rest komt uit de cache.
const CACHE = 'kerstdorp-6';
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
  'src/main.js',
  'src/pwa.js',
  'src/scherm.js',
  'stem/brief1.mp3',
  'stem/brief2.mp3',
  'stem/brief3.mp3',
  'stem/cadeau.mp3',
  'stem/dans.mp3',
  'stem/foto.mp3',
  'stem/lucht.mp3',
  'stem/reus.mp3',
  'stem/samen1.mp3',
  'stem/samen2.mp3',
  'stem/samen3.mp3',
  'stem/samen4.mp3',
  'stem/show.mp3',
  'stem/verhaal1.mp3',
  'stem/verhaal2.mp3',
  'stem/verhaal3.mp3',
  'stem/vlucht.mp3',
  'stem/vrouw1.mp3',
  'stem/vrouw2.mp3',
  'stem/vrouw3.mp3',
  'vendor/three/addons/controls/OrbitControls.js',
  'vendor/three/addons/geometries/RoundedBoxGeometry.js',
  'vendor/three/addons/utils/BufferGeometryUtils.js',
  'vendor/three/three.core.js',
  'vendor/three/three.module.js'
];
const VAST = /\/(vendor|fonts|icons|stem)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // enkel eigen oude caches opruimen: op github.io delen alle projecten dezelfde opslag
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('kerstdorp-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

// src/pwa.js vraagt dit als er een nieuwe versie online staat: alles opnieuw ophalen, of niets als er iets mislukt
self.addEventListener('message', e => {
  if (e.data !== 'vernieuw') return;
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })))).then(() => e.ports[0].postMessage('klaar'), () => e.ports[0].postMessage('mislukt')));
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
self.addEventListener('fetch', e => {
  const v = e.request, u = new URL(v.url);
  if (v.method !== 'GET' || u.origin !== location.origin || v.headers.has('range')) return;
  e.respondWith(VAST.test(u.pathname) ? uitCache(v).then(a => a || vanNetwerk(v)) : netwerkEerst(v));
});
