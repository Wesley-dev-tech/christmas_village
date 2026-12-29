// Service worker: het dorp werkt ook zonder internet.
// Alles komt meteen uit de cache, dus het dorp opent zonder op het netwerk te wachten. Een nieuwe versie haalt src/pwa.js op de achtergrond binnen, altijd als een geheel.
importScripts('src/aftelklok.js'); // de kalender: welke showmuziek hoort bij vandaag
const CACHE = 'kerstdorp-34';
const BESTANDEN = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'icon.svg',
  'fonts/alegreya-sans-500.woff2',
  'fonts/alegreya-sans-700.woff2',
  'fonts/grenze-gotisch-600.woff2',
  'fonts/berkshire-swash-400.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'dorp.js',
  'beeld/sneeuwbol.webp',
  'beeld/nacht-staand.webp',
  'beeld/nacht-liggend.webp',
  'beeld/schemer-staand.webp',
  'beeld/schemer-liggend.webp',
  'beeld/sneeuwbol-schemer.webp',
  'beeld/dag-staand.webp',
  'beeld/dag-liggend.webp',
  'beeld/sneeuwbol-dag.webp',
  'src/dagdeel.js',
  'src/aftelklok.js',
  'kerk/stof.webp',
  'kerk/glas.webp',
  'kerk/licht.webp',
  'src/pwa.js',
  'src/scherm.js',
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
  'stem/lees/boompje.mp3',
  'stem/lees/hoed.mp3',
  'stem/lees/pakje.mp3',
  'stem/lees/rendier.mp3',
  'stem/lees/trein.mp3',
  'stem/lees/wortel.mp3',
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
  'stem/volk/elfenK.mp3',
  'stem/volk/gezien.mp3',
  'stem/volk/gluhwein.mp3',
  'stem/volk/handK.mp3',
  'stem/volk/handgemaakt.mp3',
  'stem/volk/hardM.mp3',
  'stem/volk/huisjeV.mp3',
  'stem/volk/instappen.mp3',
  'stem/volk/joehoe.mp3',
  'stem/volk/joepie.mp3',
  'stem/volk/kerstE.mp3',
  'stem/volk/kerstM.mp3',
  'stem/volk/kerstV.mp3',
  'stem/volk/kerstbal.mp3',
  'stem/volk/koekE.mp3',
  'stem/volk/mooiV.mp3',
  'stem/volk/nieuwM.mp3',
  'stem/volk/nieuwV.mp3',
  'stem/volk/oma.mp3',
  'stem/volk/pakjes.mp3',
  'stem/volk/raakE.mp3',
  'stem/volk/rendieren.mp3',
  'stem/volk/rondje.mp3',
  'stem/volk/schaatsen.mp3',
  'stem/volk/sleeE.mp3',
  'stem/volk/sneeuwbal.mp3',
  'stem/volk/straks.mp3',
  'stem/volk/vakwerkM.mp3',
  'stem/volk/vasthouden.mp3',
  'stem/volk/verfE.mp3',
  'stem/volk/wafels.mp3',
  'stem/volk/wafelsM.mp3',
  'stem/volk/welkomE.mp3',
  'stem/volk/binnenE.mp3',
  'stem/volk/glijE.mp3',
  'stem/volk/mutsE.mp3',
  'stem/volk/leesE.mp3',
  'stem/volk/marshK.mp3',
  'stem/volk/konijnK.mp3',
  'stem/volk/verhaalK.mp3',
  'stem/volk/zie.mp3',
  'stem/volk/champM.mp3',
  'stem/volk/champM2.mp3',
  'stem/volk/champM3.mp3',
  'stem/volk/champM4.mp3',
  'stem/volk/champNM.mp3',
  'stem/volk/kchaK.mp3',
  'stem/volk/kchaM.mp3',
  'stem/volk/kchaM2.mp3',
  'stem/volk/kchaM3.mp3',
  'stem/volk/kchaV.mp3',
  'stem/volk/kchaV2.mp3',
  'stem/volk/klinkK.mp3',
  'stem/volk/klinkM.mp3',
  'stem/volk/klinkV.mp3',
  'stem/volk/neusV.mp3',
  'stem/volk/rozeK.mp3',
  'stem/volk/zuurstok.mp3'
];
// De muziek van de show verschilt per periode: enkel die van nu en wat al eens gebruikt is, wordt bewaard. Zonder internet is show.mp3 de reserve
const SHOW = /\/stem\/(show-[a-z-]+|film-[a-z-]+|roep(-\d+)?)\.mp3$/;
async function vul(c) {
  const oud = (await c.keys()).map(v => v.url), nu = new URL(`stem/${self.periode().geluid}.mp3`, self.registration.scope).href;
  // eerst alles ophalen, dan pas bewaren: mislukt er een bestand, dan blijft de vorige versie heel. Onderweg hoort de app hoever het staat
  let af = 0, wacht = 0; const N = BESTANDEN.length, binnen = [], meld = async nu_ => { const t = Date.now(); if (!nu_ && t - wacht < 90) return; wacht = t; for (const k of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) k.postMessage({ bijwerk: af / N }); };
  const rij = BESTANDEN.slice(), haal = async () => { for (let b; (b = rij.shift());) { const v = new Request(b, { cache: 'reload' }), a = await fetch(v); if (!a.ok) throw new Error(b); binnen.push([v, new Response(await a.blob(), { status: a.status, statusText: a.statusText, headers: a.headers })]); af++; meld(); } };
  await Promise.all(Array.from({ length: 6 }, haal)); for (const [v, a] of binnen) await c.put(v, a); await meld(true);
  await Promise.all([...new Set([nu, ...oud])].filter(u => SHOW.test(u)).map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
}
// De liedjes (samen zo'n 4 MB) horen niet bij de installatie: src/pwa.js laat ze nadien in alle rust ophalen, een voor een.
// Zo staat het dorp snel klaar, en mislukt een update nooit door een liedje
const LIEDJES = ['jingle', 'wish', 'dennenboom', 'stille', 'koor-jingle', 'koor-wish', 'koor-deck', 'koor-boom', 'kerknacht'].map(n => `muziek/${n}.mp3`);
// Ook de zinnen per plek (268 korte opnames, samen zo'n 6 MB, zie src/zinnen.js) komen pas daarna binnen, een voor een. Intussen speelt elke zin gewoon van het netwerk
const ZINNEN = 'balV2 snoepV2 gluhM2 worstM2 houtM2 wafelM2 kbalV kbalM kbekV kbekM kbroV kbroM kworM kworM2 kworV ksnoV ksnoM khouV markM markV zienV boomK praatM praatM2 praatV praatV2 deugdV tasV warmM santeM koudM fboomM fijsM fijsV fsleeM fkindV fpoortV poseK selfM selfV tasM pakV gaanM waarK ijsV ijsM ijsM2 paardK mamaV daarV papaM beurtK treinV treinV2 treinM treinM2 raamK tsjoeK rijV rijV2 rijM rijK postK postK2 postV postM mikK mikK2 blikM2 supM supM2 eendV2 eendK eendK2 moedV moedV2 oliM oliV oliV2 radM wolkK hoogV hoogM durfM radV sleeK sleeM snelV snelK snelM vliegK zweefM zweefV spinV spinV2 spinK spinK2 deelV hapV bankV bankV2 bankM bankM2 bankK neusK reusK popM waarM puntV radK knusM vuurV vuurV2 draaiK vonkK houtM blokM gitM gitM2 zangV zangV2 mokM mokK mokK2 handM ketelK ketelK2 sleeV mijnK laterK maakK werkV rendV rendM aaiK aaiK2 aaiM aaiM2 aaiV aaiV2 voerK haardV haardK koekK koekK2 hapK hapK2 koekV koekV2 koekM koekM2 hoofdV ringK deurM reusM woontK haltM haltV vooraK dagV dagK dagM raakK gooiK mikV pasM eenV amaiV filmM duwK beurtK2 mutsK elfK mutsV zachtK zachtM bankhM bankhM2 teenK katK knetK erbijE vachtE eetE ladderE hangE opzijE zwaarE boordE veegE veegE2 bravoE klapE perrE ladenE rendE smakE spiegE machiE hamerE hamerE2 verfE2 vulE vulE2 sluitE sluitE2 strikE keurE keurE2 geefE breekE zaagE zaagE2 karE hooiE hooiE2 emmerE emmerE2 flesE flesE2 sokE sokE2 kijkE dansE rondE misE buikE hoedE popE voetE nogE breiE breiE2 breiE3 wolE panE haardE haardE2 staatE spiegelE vrijE kijkniE meetE meetE2 naaiE naaiE2 wortelE konijE knufE knufE2 melkE melkE2 hendE lijmE lijstE lijstE2 vangE bandE bandkE deegE niesE vormE vormE2 ovenE ovenE2 glazE pasM2 remM'.split(' ').map(n => `stem/volk/${n}.mp3`);
async function haalLiedjes(opnieuw) {
  const c = await caches.open(CACHE);
  for (const l of [...LIEDJES, ...ZINNEN]) if (opnieuw || !await c.match(l)) try { const a = await fetch(l, { cache: 'no-cache' }); if (a.status === 200) await c.put(l, a); } catch { return; /* geen internet: volgende keer */ }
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
  e.respondWith(uitCache(v).then(a => a || vanNetwerk(v)));
});
