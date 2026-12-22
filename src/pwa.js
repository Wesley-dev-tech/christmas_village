// Installeren als app en werken zonder internet
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* de pagina werkt ook zonder */ });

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
