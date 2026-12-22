// Werken zonder internet, en altijd vanzelf de nieuwste versie
// Bij elke publicatie krijgt index.html een nieuwe datum van de server. Bij het openen, en telkens als de app
// terug op het scherm komt, vergelijken we die datum. Is ze veranderd, dan haalt de service worker alles
// opnieuw binnen en herlaadt de app een keer. Opnieuw installeren is dus nooit nodig.
const SLEUTEL = 'kerstdorp-versie';
const registratie = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => null) : Promise.resolve(null);
const vernieuw = async () => {
  const sw = (await registratie) && navigator.serviceWorker.controller; if (!sw) return true;
  return new Promise(klaar => { const k = new MessageChannel(); k.port1.onmessage = e => klaar(e.data === 'klaar'); setTimeout(() => klaar(true), 20000); sw.postMessage('vernieuw', [k.port2]); });
};
// De kerstshow, een verhaal, een foto of een brief nooit onderbreken: eerst uitspelen, dan herladen. Wie ze net zag, krijgt ze na het herladen niet opnieuw
async function herlaad() {
  const stand = () => window.kerstdorp?.show.stand; while (stand()?.aan || stand()?.straks || window.kerstdorp?.kman?.soort || document.querySelector('dialog[open]')) await new Promise(k => setTimeout(k, 1000));
  try { if (stand()?.gezien) sessionStorage.setItem('kerstdorp-gezien', '1'); } catch { /* opslag niet beschikbaar */ }
  location.reload();
}
// De liedjes komen pas na het opstarten in de cache, zodat ze de rest niet ophouden
setTimeout(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(r => r.active?.postMessage('liedjes')); }, 12000);
let bezig = false;
async function controleer() {
  if (bezig || document.hidden) return; bezig = true;
  try {
    (await registratie)?.update().catch(() => {});
    const a = await fetch('index.html', { method: 'HEAD', cache: 'no-store' }), nu = a.ok && (a.headers.get('last-modified') || a.headers.get('etag'));
    if (nu) {
      const vorige = localStorage.getItem(SLEUTEL);
      if (!vorige) localStorage.setItem(SLEUTEL, nu);
      else if (vorige !== nu && await vernieuw()) { localStorage.setItem(SLEUTEL, nu); if (localStorage.getItem(SLEUTEL) === nu) await herlaad(); }
    }
  } catch { /* geen internet: we blijven bij de bewaarde versie */ }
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
