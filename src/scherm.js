// Als app op een iPhone: de volledige schermhoogte gebruiken, ook als iOS die te laag meet. Dit draait voor het eerste beeld, zodat er daarna niets verspringt
{
  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, iPhone = /iPhone/.test(navigator.userAgent);
  const wortel = document.documentElement, a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height), SLOT = 'kerstdorp-statusbalk-' + a;
  // iOS geeft de hoogte van de statusbalk soms pas door als het eerste beeld er al staat. Daarom vertrekken we van wat dit toestel de vorige keer opgaf, of van de hoogte die bij dit scherm hoort
  const STATUS = { 568: 20, 667: 20, 736: 20, 812: 50, 844: 47, 852: 59, 874: 62, 896: 48, 912: 68, 926: 47, 932: 59, 956: 62 };
  let status = STATUS[a] || 62; try { status = +localStorage.getItem(SLOT) || status; } catch { /* geen opslag */ }
  const veilig = () => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px)'; (document.body || wortel).append(e); const h = parseFloat(getComputedStyle(e).paddingTop) || 0; e.remove(); return h; };
  const meet = () => {
    const staand = innerHeight >= innerWidth, vol = Math.max(innerHeight, staand ? a : b), v = staand ? veilig() : 0;
    if (v >= 20 && v !== status) { if (v > status) wortel.style.setProperty('--status', v + 'px'); status = v; } if (v >= 20) try { localStorage.setItem(SLOT, v); } catch { /* geen opslag */ }
    wortel.style.setProperty('--vol', vol + 'px'); wortel.style.setProperty('--tekort', vol - innerHeight + 'px');
  };
  if (app && iPhone) {
    wortel.classList.add('app', 'waas'); wortel.style.setProperty('--status', status + 'px'); meet(); addEventListener('resize', meet);
    addEventListener('orientationchange', () => setTimeout(meet, 300)); addEventListener('pageshow', () => setTimeout(meet, 100));
  }
}
