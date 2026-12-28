// Werken zonder internet, en altijd vanzelf de nieuwste versie
// Bij elke publicatie krijgt index.html een nieuwe datum van de server. Bij het openen, en telkens als de app
// terug op het scherm komt, vergelijken we die datum. Is ze veranderd, dan haalt de service worker alles
// op de achtergrond binnen. Open je het dorp en staat er een nieuwe versie klaar, dan wacht de app daar even op (scherm 'Het dorp wordt bijgewerkt')
// en toont ze meteen de nieuwe versie: je ziet dus nooit eerst nog de oude. Ben je al bezig in het dorp,
// dan wacht ze tot je terugkomt of het dorp opnieuw opent. Opnieuw installeren is dus nooit nodig.
const SLEUTEL = 'kerstdorp-versie';
const registratie = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => null) : Promise.resolve(null);
const vernieuw = async () => {
  const sw = (await registratie) && navigator.serviceWorker.controller; if (!sw) return true;
  return new Promise(klaar => { const k = new MessageChannel(); k.port1.onmessage = e => klaar(e.data === 'klaar'); setTimeout(() => klaar(false), 120000); sw.postMessage('vernieuw', [k.port2]); });
};
// Is de service worker zelf vernieuwd, dan heeft hij alles al bij: niet nog eens ophalen
let gewisseld = false; if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => { gewisseld = true; });
async function haalNieuw() {
  const r = await registratie; await r?.update().catch(() => {}); if (gewisseld) return true; const w = r?.installing || r?.waiting; if (!w) return vernieuw();
  return new Promise(klaar => { const t = setTimeout(() => klaar(false), 120000), kijk = () => { if (w.state === 'activated' || w.state === 'redundant') { clearTimeout(t); klaar(w.state === 'activated'); } }; w.addEventListener('statechange', kijk); kijk(); });
}
let bezocht = false, terug = false; for (const n of ['pointerdown', 'keydown', 'wheel']) addEventListener(n, () => { bezocht = true; terug = false; }, { passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) terug = true; });
// Bij het openen: staat er een nieuwe versie online, dan houdt dit scherm het dorp even dicht tot ze binnen is. Zo begint niemand nog in de oude versie.
// Enkel in de eerste seconden na het openen, nooit tijdens een show. Komt er 45 seconden niets meer binnen (traag of geen internet), dan gewoon verder met wat er is
// Het ziet eruit als het startscherm: dezelfde achtergrond en sneeuwbol, en de lichtjes gaan aan naarmate de nieuwe versie binnenkomt. De service worker meldt hoever hij is (zie vul in sw.js)
const START = performance.now(), BOL = document.querySelector('#laden .bol')?.cloneNode(true); let scherm = null, schermKlok = 0, deel = 0;
BOL?.querySelectorAll('script').forEach(q => q.remove()); { const q = BOL?.querySelector('img'); if (q) { q.decoding = 'sync'; q.src = window.bolBeeld || document.getElementById('bol')?.src || q.src; } } BOL?.querySelectorAll('[id]').forEach(q => q.removeAttribute('id')); BOL?.querySelectorAll('.aan').forEach(q => q.classList.remove('aan'));
function zetDeel(d) { deel = Math.max(deel, Math.min(1, d)); if (!scherm) return; const L = scherm.querySelectorAll('.licht i'); for (let i = 0; i < Math.floor(deel * L.length + 1e-6); i++) L[i].classList.add('aan'); scherm.querySelector('b.teller').textContent = `${Math.round(deel * 100)}%`; }
if ('serviceWorker' in navigator) { navigator.serviceWorker.addEventListener('message', e => { if (typeof e.data?.bijwerk !== 'number') return; zetDeel(e.data.bijwerk); if (scherm) { clearTimeout(schermKlok); schermKlok = setTimeout(sluitBijwerken, 45000); } }); navigator.serviceWorker.startMessages?.(); }
function toonBijwerken() {
  if (scherm || performance.now() - START > 8000 || window.kerstdorp?.show.stand.aan || window.kerstdorp?.show.stand.straks) return;
  scherm = document.createElement('div'); scherm.id = 'bijwerken'; scherm.setAttribute('role', 'status'); const p = document.createElement('p'), t = document.createElement('span'), b = document.createElement('b'); b.className = 'teller'; t.textContent = 'Het dorp wordt bijgewerkt'; p.append(t, b); if (BOL) scherm.append(BOL); scherm.append(p); zetDeel(0);
  for (const n of ['pointerdown', 'pointerup', 'click', 'touchstart', 'keydown', 'wheel']) scherm.addEventListener(n, e => { e.stopPropagation(); if (e.cancelable && n !== 'touchstart' && n !== 'wheel') e.preventDefault(); });
  document.body.append(scherm); schermKlok = setTimeout(sluitBijwerken, 45000);
}
function sluitBijwerken() { clearTimeout(schermKlok); scherm?.remove(); scherm = null; }
// De kerstshow, een verhaal, een foto of een brief nooit onderbreken: eerst uitspelen, dan herladen. Wie ze net zag, krijgt ze na het herladen niet opnieuw
async function herlaad() {
  const stand = () => window.kerstdorp?.show.stand; while (!scherm && (bezocht && !terug) || stand()?.aan || stand()?.straks || window.kerstdorp?.kman?.soort || document.querySelector('dialog[open]')) await new Promise(k => setTimeout(k, 1000));
  try { const vorige = +sessionStorage.getItem('kerstdorp-herladen'); if (vorige && Date.now() - vorige < 18e5) return sluitBijwerken(); sessionStorage.setItem('kerstdorp-herladen', Date.now()); } catch { return sluitBijwerken(); } // nooit twee keer kort na elkaar
  try { if (stand()?.gezien) sessionStorage.setItem('kerstdorp-gezien', '1'); } catch { /* opslag niet beschikbaar */ }
  location.reload();
}
// De liedjes komen pas na het opstarten in de cache, zodat ze de rest niet ophouden
setTimeout(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(r => r.active?.postMessage('liedjes')); }, 12000);
let bezig = false;
const thuis = /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname); // elders (een proefversie, een ingesloten venster) geeft de server soms bij elke vraag een andere datum: daar dus nooit vanzelf herladen
async function controleer() {
  if (bezig || document.hidden || !thuis) return; bezig = true;
  try {
    const a = await fetch('index.html', { method: 'HEAD', cache: 'no-store' }), nu = a.ok && (a.headers.get('last-modified') || a.headers.get('etag'));
    if (nu) {
      const vorige = localStorage.getItem(SLEUTEL);
      if (!vorige) localStorage.setItem(SLEUTEL, nu);
      else if (vorige !== nu) { toonBijwerken(); if (await haalNieuw()) { localStorage.setItem(SLEUTEL, nu); if (localStorage.getItem(SLEUTEL) === nu) await herlaad(); } sluitBijwerken(); }
    }
  } catch { sluitBijwerken(); /* geen internet: we blijven bij de bewaarde versie */ }
  bezig = false;
}
controleer();
document.addEventListener('visibilitychange', controleer); addEventListener('pageshow', e => { if (e.persisted) controleer(); }); addEventListener('online', controleer); setInterval(controleer, 30 * 60 * 1000);

// Safari op iPhone en iPad toont zelf geen installatieknop: daarom een keer een tip
const iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const alsApp = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
let getoond = false;
try { getoond = !!localStorage.getItem('kerstdorp-tip'); } catch { /* opslag niet beschikbaar */ }
if (iOS && !alsApp && !getoond) setTimeout(() => {
  const m = document.getElementById('melding');
  m.textContent = 'Tip: kies in Safari Deel en dan Zet op beginscherm. Zo wordt het dorp een app';
  m.classList.remove('weg'); setTimeout(() => m.classList.add('weg'), 7000);
  try { localStorage.setItem('kerstdorp-tip', '1'); } catch { /* geen probleem */ }
}, 14000);
